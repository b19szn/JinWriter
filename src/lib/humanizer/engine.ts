import "server-only";
import { db } from "@/lib/db";
import { modelExtra, providerConn, resolveAdminModel, type ModelRow, type ProviderRow } from "@/lib/ai/models";
import { streamChat, ProviderError } from "@/lib/ai/providers";
import { analyzeStylometry, TRIPLET } from "@/lib/detector/stylometry";
import { segment, wordsOf } from "@/lib/detector/shared";
import { getHumanizerConfig } from "./config";
import { protect, restore, sameNumbers } from "./protect";
import { feedbackNote, systemPrompt } from "./prompt";
import { detect } from "@/lib/detector/engine";
import type { HumanizeMode, HumanizeStrength } from "./shared";

// The humanizer pipeline:
//  1. Split the text into paragraphs. Headings, tables and very short lines are kept as they are.
//  2. Group paragraphs into chunks of about 300 words so the model sees enough context.
//  3. Lock citations, quotes, links, formulas and statistics behind placeholders (protect.ts).
//  4. Rewrite each chunk (several drafts in parallel), then check each draft: every placeholder
//     back exactly once, every number unchanged, same paragraph count, sensible length. A failed
//     check is retried once with a note about what went wrong; if no draft passes, the original
//     paragraphs are kept.
//  5. Score the drafts with the AI Detector's engines and keep the most human one. While it
//     still reads machine-like, rewrite it again with the detector's feedback.

const CHUNK_WORDS = 300;
// Rewrite passes per chunk (first rewrite included), and the detector score that is good enough.
const ROUNDS: Record<HumanizeStrength, number> = { light: 2, balanced: 4, strong: 5 };
// Drafts written in parallel each round; the detector picks the most human one.
const DRAFTS: Record<HumanizeStrength, number> = { light: 1, balanced: 2, strong: 3 };
const TARGET = 10;
const ROUND_BUDGET_MS = 200_000;
const CONCURRENCY = 3;

type Resolved = { model: ModelRow; provider: ProviderRow };

export class HumanizerUnavailable extends Error {}

interface Block {
  text: string;
  sep: string; // whitespace that followed this block in the original
  rewrite: boolean;
}

function splitBlocks(text: string): Block[] {
  const parts = text.split(/(\n[ \t]*\n\s*)/);
  const blocks: Block[] = [];
  for (let i = 0; i < parts.length; i += 2) {
    const t = parts[i];
    const sep = parts[i + 1] ?? "";
    const lines = t.trim().split("\n");
    const words = wordsOf(t).length;
    const heading = lines.length === 1 && (/^\s*#{1,6}\s/.test(t) || (words < 14 && !/[.!?:;]["'”’)]*\s*$/.test(t.trim())));
    const table = lines.filter((l) => /^\s*\|/.test(l)).length >= 2;
    const code = /^\s*```/.test(t);
    blocks.push({ text: t, sep, rewrite: words >= 8 && !heading && !table && !code });
  }
  return blocks;
}

/** Groups consecutive rewritable blocks into chunks of roughly CHUNK_WORDS words. */
function chunk(blocks: Block[]): number[][] {
  const chunks: number[][] = [];
  let cur: number[] = [];
  let words = 0;
  const flush = () => {
    if (cur.length) chunks.push(cur);
    cur = [];
    words = 0;
  };
  blocks.forEach((b, i) => {
    if (!b.rewrite) return flush();
    const w = wordsOf(b.text).length;
    if (cur.length && words + w > CHUNK_WORDS) flush();
    cur.push(i);
    words += w;
  });
  flush();
  return chunks;
}

// Small, meaning-safe substitutions applied to the model's output.
const CLEANUPS: [RegExp, string | ((m: string) => string)][] = [
  [/\butiliz(e|es|ed|ing)\b/gi, (m) => keepCase(m, { utilize: "use", utilizes: "uses", utilized: "used", utilizing: "using" }[m.toLowerCase()] ?? m)],
  [/\butilization\b/gi, (m) => keepCase(m, "use")],
  [/\bin order to\b/gi, (m) => keepCase(m, "to")],
  [/\ba (?:myriad|plethora) of\b/gi, (m) => keepCase(m, "many")],
  // Words models overuse, with plain equivalents that don't change the meaning.
  [/\bcrucial\b/gi, (m) => keepCase(m, "key")],
  [/\bpivotal\b/gi, (m) => keepCase(m, "central")],
  [/\bunderscor(e|es|ed|ing)\b/gi, (m) => keepCase(m, { underscore: "show", underscores: "shows", underscored: "showed", underscoring: "showing" }[m.toLowerCase()] ?? m)],
  [/\bfoster(s|ed|ing)?\b/gi, (m) => keepCase(m, { foster: "encourage", fosters: "encourages", fostered: "encouraged", fostering: "encouraging" }[m.toLowerCase()] ?? m)],
  [/\bbolster(s|ed|ing)?\b/gi, (m) => keepCase(m, { bolster: "strengthen", bolsters: "strengthens", bolstered: "strengthened", bolstering: "strengthening" }[m.toLowerCase()] ?? m)],
  [/\bdelv(e|es|ed|ing) into\b/gi, (m) => keepCase(m, { "delve into": "look into", "delves into": "looks into", "delved into": "looked into", "delving into": "looking into" }[m.toLowerCase()] ?? m)],
  // Formal transition openers: drop them and let the sentence stand on its own.
  [/(^|[.!?]["'”’)]?\s+)(?:Furthermore|Moreover|Additionally|In addition|Ultimately|Overall|Notably|Consequently|In conclusion|In summary),\s+([a-z])/gm, (m) => m.replace(/(?:Furthermore|Moreover|Additionally|In addition|Ultimately|Overall|Notably|Consequently|In conclusion|In summary),\s+([a-z])/, (_x, c: string) => c.toUpperCase())],
  // Paired dashes become commas; a single dash becomes a comma.
  [/\s*—\s*/g, ", "],
];
const keepCase = (orig: string, rep: string) => (orig[0] === orig[0].toUpperCase() ? rep[0].toUpperCase() + rep.slice(1) : rep);

function tidy(s: string): string {
  let out = s.trim();
  out = out.replace(/^```[a-z]*\n?|\n?```$/g, "").trim();
  // Drop a chatty preamble line such as "Here is the rewritten text:".
  out = out.replace(/^(?:here(?:'s| is)|sure|certainly|below is)[^\n]{0,80}:\s*\n+/i, "");
  for (const [re, rep] of CLEANUPS) out = out.replace(re, rep as never);
  return out.replace(/ ,/g, ",").replace(/,\s*,/g, ",").replace(/,\s*\./g, ".").replace(/[ \t]{2,}/g, " ");
}

/** Share (0–1) of the draft's three-word sequences copied from the original. */
function copiedShare(original: string, draft: string): number {
  const grams = (t: string) => {
    const w = wordsOf(t.toLowerCase());
    const out: string[] = [];
    for (let i = 0; i + 2 < w.length; i++) out.push(`${w[i]} ${w[i + 1]} ${w[i + 2]}`);
    return out;
  };
  const src = new Set(grams(original));
  const g = grams(draft);
  return g.length ? g.filter((x) => src.has(x)).length / g.length : 0;
}
const paragraphsOf = (s: string) => s.split(/\n[ \t]*\n\s*/).map((p) => p.trim()).filter(Boolean);

async function callModel(r: Resolved, system: string, input: string, userId: string, signal?: AbortSignal): Promise<string> {
  const { model, provider } = r;
  const conn = providerConn(provider);
  if (!conn.apiKey && provider.kind !== "openai_compatible") throw new HumanizerUnavailable("No API key saved for the humanizer's provider.");
  const started = Date.now();
  const tokens: { input?: number; output?: number } = {};
  let out = "";
  let error: string | null = null;
  try {
    for await (const ev of streamChat(conn, {
      model: model.upstream_model,
      system,
      messages: [{ role: "user", content: input }],
      maxTokens: model.max_output_tokens,
      temperature: model.temperature,
      extra: modelExtra(model),
      signal,
    })) {
      if (ev.type === "text") out += ev.text;
      else if (ev.type === "usage") {
        if (ev.input !== undefined) tokens.input = ev.input;
        if (ev.output !== undefined) tokens.output = ev.output;
      }
    }
    return out;
  } catch (err) {
    error = (err instanceof Error ? err.message : String(err)).slice(0, 500);
    throw err;
  } finally {
    await db()`
      insert into ai_requests (user_id, model_id, model_name, status, input_tokens, output_tokens, duration_ms, error)
      values (${userId}, ${model.id}, ${`${model.display_name} (Humanizer)`}, ${error ? "error" : "ok"}, ${tokens.input ?? null},
              ${tokens.output ?? null}, ${Date.now() - started}, ${error})
    `.catch((e) => console.error("[humanizer] Could not log request", e));
  }
}

/** One attempt: rewrite, restore, validate. Returns the restored paragraphs or a reason it failed. */
async function attempt(
  r: Resolved,
  masked: string,
  tokens: string[],
  original: string,
  paragraphs: number,
  mode: HumanizeMode,
  strength: HumanizeStrength,
  userId: string,
  signal: AbortSignal | undefined,
  note?: string
): Promise<{ ok: true; paras: string[]; copied: number } | { ok: false; why: string }> {
  const raw = await callModel(r, systemPrompt(mode, strength, paragraphs, note), masked, userId, signal);
  const cleaned = tidy(raw);
  if (!cleaned) return { ok: false, why: "The previous answer was empty." };
  const restored = restore(cleaned, tokens);
  if (restored === null) return { ok: false, why: "The previous answer lost or changed some [[P#]] placeholders. Every placeholder must appear exactly once, unchanged." };
  if (!sameNumbers(original, restored)) return { ok: false, why: "The previous answer changed, added or removed a number. Keep every number exactly as written, in digits." };
  const paras = paragraphsOf(restored);
  if (paras.length !== paragraphs) return { ok: false, why: `The previous answer had ${paras.length} paragraphs instead of ${paragraphs}. Keep exactly ${paragraphs}, separated by blank lines.` };
  const ratio = wordsOf(restored).length / Math.max(1, wordsOf(original).length);
  const [lo, hi] = strength === "light" ? [0.75, 1.35] : [0.6, 1.6];
  if (ratio < lo) return { ok: false, why: "The previous answer was much shorter than the original, so content was probably lost. Keep every idea." };
  if (ratio > hi) return { ok: false, why: "The previous answer was much longer than the original. Don't add anything new." };
  return { ok: true, paras, copied: copiedShare(original, restored) };
}

interface DraftScore {
  ai: number;
  reasons: string[];
  flagged: string[];
  /** Concrete, measurable fixes: lists of three to break up, sentence lengths to vary. */
  fixes: string[];
}

/** Measurable style problems in a draft, phrased as instructions the model can act on. */
function concreteFixes(text: string): string[] {
  const fixes: string[] = [];
  const triplets = [...new Set(text.match(TRIPLET) ?? [])].slice(0, 6);
  if (triplets.length)
    fixes.push(`Restructure these lists of three so they are no longer "X, Y, and Z" series (keep every item): ${triplets.map((t) => `"${t}"`).join("; ")}.`);
  const lengths = segment(text).map((s) => wordsOf(s.text).length).filter((n) => n >= 3);
  if (lengths.length >= 3) {
    const short = lengths.filter((n) => n <= 8).length;
    const long = lengths.filter((n) => n >= 30).length;
    if (short < 2 || long < 1)
      fixes.push(`Sentence lengths in words were: ${lengths.join(", ")}. That is too even. Include at least ${Math.max(2, Math.round(lengths.length / 5))} sentences of 8 words or fewer and at least one of 30 words or more, by splitting or merging existing sentences only (never add a new statement).`);
  }
  return fixes;
}

/** Scores a draft with stylometry and the AI judge (not the paid external classifier). */
async function scoreDraft(text: string, userId: string, signal?: AbortSignal): Promise<DraftScore | null> {
  try {
    const r = await detect(text, userId, signal, { external: false });
    const flagged = r.sentences
      .map((s) => ({ ai: s.ai, t: text.slice(s.start, s.end).replace(/\s+/g, " ").trim() }))
      .filter((s) => s.ai >= 50 && wordsOf(s.t).length >= 4)
      .sort((a, b) => b.ai - a.ai)
      .slice(0, 6)
      .map((s) => s.t);
    const styleReasons = r.signals.filter((g) => g.direction === "ai").slice(0, 3).map((g) => `${g.label}: ${g.detail}`);
    return { ai: r.ai, reasons: [...r.reasons, ...styleReasons].slice(0, 7), flagged, fixes: concreteFixes(text) };
  } catch (err) {
    if (signal?.aborted) throw err;
    console.error("[humanizer] Could not score a draft:", err);
    return null;
  }
}

/** The full AI Detector score (0–100), falling back to stylometry if the detector fails. */
async function fullScore(text: string, userId: string, signal?: AbortSignal): Promise<number> {
  try {
    return (await detect(text, userId, signal)).ai;
  } catch {
    return Math.round(analyzeStylometry(text).p * 100);
  }
}

/** Shows a sentence the way the model sees it: protected pieces replaced by their placeholders. */
const maskLike = (sentence: string, tokens: string[]) =>
  tokens.reduce((s, tok, i) => s.split(tok.replace(/\s+/g, " ")).join(`[[P${i + 1}]]`), sentence);

export interface HumanizeResult {
  text: string;
  before: number;
  after: number;
  kept: number;
  total: number;
}

export async function humanize(
  input: string,
  mode: HumanizeMode,
  strength: HumanizeStrength,
  userId: string,
  onProgress: (done: number, total: number) => void,
  signal?: AbortSignal
): Promise<HumanizeResult> {
  const config = await getHumanizerConfig();
  const resolved = await resolveAdminModel(config.model);
  if (!resolved) throw new HumanizerUnavailable("No AI model is set up for the humanizer.");

  const text = input.replace(/\r\n?/g, "\n");
  // Scored while the rewrite runs (fullScore never rejects).
  // Extra feedback rounds stop once this passes, so long documents finish within the route limit.
  const deadline = Date.now() + ROUND_BUDGET_MS;
  const beforeP = fullScore(text, userId, signal);
  const blocks = splitBlocks(text);
  const chunks = chunk(blocks);
  const out = blocks.map((b) => b.text);
  let kept = 0;
  let done = 0;
  onProgress(0, chunks.length);

  const runChunk = async (idx: number[]) => {
    const originalParas = idx.map((i) => blocks[i].text.trim());
    const original = originalParas.join("\n\n");
    const { masked, tokens } = protect(original);

    const words = wordsOf(original).length;
    // One safe draft: rewrite, and if a check fails, retry once with the reason.
    const draft = async (src: { masked: string; tokens: string[] }, note?: string) => {
      let r = await attempt(resolved, src.masked, src.tokens, original, idx.length, mode, strength, userId, signal, note);
      if (!r.ok) r = await attempt(resolved, src.masked, src.tokens, original, idx.length, mode, strength, userId, signal, note ? `${r.why}\n${note}` : r.why);
      return r.ok ? r : null;
    };
    // Several drafts in parallel, each scored by the detector; returns the lowest-scoring one.
    // Very short chunks give the detector too little to go on, so they get one unscored draft.
    const scored = words >= 40;
    const round = async (src: { masked: string; tokens: string[] }, n: number, note?: string) => {
      const drafts = await Promise.all(
        Array.from({ length: n }, async () => {
          const d = await draft(src, note).catch((err) => {
            if (err instanceof HumanizerUnavailable || signal?.aborted) throw err;
            failure ??= err;
            return null;
          });
          if (!d) return null;
          const score = scored ? await scoreDraft(d.paras.join("\n\n"), userId, signal) : null;
          return { paras: d.paras, copied: d.copied, score };
        })
      );
      const ok = drafts.filter((d): d is NonNullable<typeof d> => d !== null);
      ok.sort((x, y) => (x.score?.ai ?? 101) - (y.score?.ai ?? 101) || x.copied - y.copied);
      return ok[0] ?? null;
    };

    const n = scored ? DRAFTS[strength] : 1;
    // A provider error that left no usable draft is rethrown, so an outage is reported
    // instead of silently returning the original text.
    let failure: unknown = null;
    let best = await round({ masked, tokens }, n);
    if (!best && failure) throw failure;

    // Detector-guided passes: rewrite the best draft again with the detector's reasons and the
    // most machine-like sentences as feedback, keeping whichever draft scores lowest.
    for (let r = 1; r < ROUNDS[strength] && best?.score && best.score.ai > TARGET && Date.now() < deadline; r++) {
      if (signal?.aborted) break;
      const text = best.paras.join("\n\n");
      const cur = protect(text);
      const note = feedbackNote(best.score.ai, best.score.reasons, best.score.flagged.map((f) => maskLike(f, cur.tokens)), best.copied, best.score.fixes);
      const next = await round(cur, n, note);
      if (next?.score && next.score.ai < best.score.ai) best = next;
    }

    if (best) idx.forEach((i, k) => (out[i] = best!.paras[k]));
    else kept += idx.length;
    onProgress(++done, chunks.length);
  };

  // Run chunks a few at a time.
  const queue = [...chunks];
  let firstError: unknown = null;
  await Promise.all(
    Array.from({ length: Math.min(CONCURRENCY, queue.length) }, async () => {
      for (let c = queue.shift(); c; c = queue.shift()) {
        if (signal?.aborted) return;
        try {
          await runChunk(c);
        } catch (err) {
          if (err instanceof HumanizerUnavailable) throw err;
          firstError ??= err;
          kept += c.length;
          onProgress(++done, chunks.length);
        }
      }
    })
  );
  const total = chunks.reduce((n, c) => n + c.length, 0);
  // If nothing at all could be rewritten because the provider failed, report it.
  if (firstError && kept === total) throw firstError instanceof Error ? firstError : new ProviderError(String(firstError));

  const result = blocks.map((b, i) => out[i] + b.sep).join("");
  // Scored by the full AI Detector so the numbers match what users see when they scan.
  const [before, after] = await Promise.all([beforeP, fullScore(result, userId, signal)]);
  return {
    text: result,
    before,
    after,
    kept,
    total,
  };
}
