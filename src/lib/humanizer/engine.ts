import "server-only";
import { db } from "@/lib/db";
import { modelExtra, providerConn, resolveAdminModel, type ModelRow, type ProviderRow } from "@/lib/ai/models";
import { streamChat, ProviderError } from "@/lib/ai/providers";
import { analyzeStylometry } from "@/lib/detector/stylometry";
import { wordsOf } from "@/lib/detector/shared";
import { protect, restore, sameNumbers } from "./protect";
import { systemPrompt } from "./prompt";
import type { HumanizeLevel, HumanizeMode } from "./shared";

// The humanizer pipeline:
//  1. Split the text into paragraphs. Headings, tables and very short lines are kept as they are.
//  2. Group paragraphs into chunks of about 300 words so the model sees enough context.
//  3. Lock citations, quotes, links, formulas and statistics behind placeholders (protect.ts).
//  4. Rewrite each chunk, then check it: every placeholder back exactly once, every number
//     unchanged, same paragraph count, sensible length. A failed check is retried once with a
//     note about what went wrong; if it fails again, the original paragraphs are kept.
//  5. If a rewrite still reads machine-like to the built-in detector, rewrite it again and keep
//     whichever version reads more human. Higher levels and "thorough" models try harder.

const CHUNK_WORDS = 300;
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

const paragraphsOf = (s: string) => s.split(/\n[ \t]*\n\s*/).map((p) => p.trim()).filter(Boolean);

async function callModel(r: Resolved, label: string, system: string, input: string, userId: string, signal?: AbortSignal): Promise<string> {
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
      values (${userId}, ${model.id}, ${`${model.display_name} (Humanizer · ${label})`}, ${error ? "error" : "ok"}, ${tokens.input ?? null},
              ${tokens.output ?? null}, ${Date.now() - started}, ${error})
    `.catch((e) => console.error("[humanizer] Could not log request", e));
  }
}

/** One attempt: rewrite, restore, validate. Returns the restored paragraphs or a reason it failed. */
async function attempt(
  r: Resolved,
  label: string,
  masked: string,
  tokens: string[],
  original: string,
  paragraphs: number,
  mode: HumanizeMode,
  level: HumanizeLevel,
  userId: string,
  signal: AbortSignal | undefined,
  note?: string
): Promise<{ ok: true; paras: string[] } | { ok: false; why: string }> {
  const raw = await callModel(r, label, systemPrompt(mode, level, paragraphs, note), masked, userId, signal);
  const cleaned = tidy(raw);
  if (!cleaned) return { ok: false, why: "The previous answer was empty." };
  const restored = restore(cleaned, tokens);
  if (restored === null) return { ok: false, why: "The previous answer lost or changed some [[P#]] placeholders. Every placeholder must appear exactly once, unchanged." };
  if (!sameNumbers(original, restored)) return { ok: false, why: "The previous answer changed, added or removed a number. Keep every number exactly as written, in digits." };
  const paras = paragraphsOf(restored);
  if (paras.length !== paragraphs) return { ok: false, why: `The previous answer had ${paras.length} paragraphs instead of ${paragraphs}. Keep exactly ${paragraphs}, separated by blank lines.` };
  const ratio = wordsOf(restored).length / Math.max(1, wordsOf(original).length);
  const [lo, hi] = lengthBounds(level);
  if (ratio < lo) return { ok: false, why: "The previous answer was much shorter than the original, so content was probably lost. Keep every idea." };
  if (ratio > hi) return { ok: false, why: "The previous answer was much longer than the original. Don't add anything new." };
  return { ok: true, paras };
}

/** How far the rewrite's length may drift from the original before it counts as lost or added content. */
const lengthBounds = (level: HumanizeLevel): [number, number] => (level <= 3 ? [0.75, 1.35] : level >= 9 ? [0.55, 1.7] : [0.6, 1.6]);

/**
 * When a rewrite still reads machine-like, how many extra passes to try and above which AI
 * probability. Levels 1–3 promise light edits, so they never get one.
 */
function polishPlan(level: HumanizeLevel, thorough: boolean): { passes: number; above: number } {
  if (level <= 3) return { passes: 0, above: 1 };
  const above = thorough ? 0.35 : level >= 8 ? 0.5 : 0.6;
  return { passes: thorough || level >= 9 ? 2 : 1, above };
}

export interface HumanizeOptions {
  /** The admin's AI model: "auto" = the AI Writer default, otherwise an ai_models id. */
  model: string;
  /** The humanizer model's public name, for the request log. */
  label: string;
  thorough: boolean;
}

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
  level: HumanizeLevel,
  opts: HumanizeOptions,
  userId: string,
  onProgress: (done: number, total: number) => void,
  signal?: AbortSignal
): Promise<HumanizeResult> {
  const resolved = await resolveAdminModel(opts.model);
  if (!resolved) throw new HumanizerUnavailable("No AI model is set up for the humanizer.");
  const { label } = opts;
  const polish = polishPlan(level, opts.thorough);

  const text = input.replace(/\r\n?/g, "\n");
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

    let best: string[] | null = null;
    let res = await attempt(resolved, label, masked, tokens, original, idx.length, mode, level, userId, signal);
    if (!res.ok) res = await attempt(resolved, label, masked, tokens, original, idx.length, mode, level, userId, signal, res.why);

    if (res.ok) {
      best = res.paras;
      // Extra passes while the rewrite still reads machine-like; keep the most human version.
      if (wordsOf(original).length >= 40) {
        let p = analyzeStylometry(best.join("\n\n")).p;
        for (let pass = 0; pass < polish.passes && p > polish.above; pass++) {
          const again = protect(best.join("\n\n"));
          const next = await attempt(
            resolved, label, again.masked, again.tokens, original, idx.length, mode, level, userId, signal,
            "This draft still reads as machine-written: sentence rhythm is too even and the wording too generic. Rewrite it further, varying sentence length and structure much more, while keeping the meaning exactly."
          ).catch(() => null);
          if (!next?.ok) break;
          const pNext = analyzeStylometry(next.paras.join("\n\n")).p;
          if (pNext >= p) break;
          best = next.paras;
          p = pNext;
        }
      }
    }

    if (best) idx.forEach((i, k) => (out[i] = best![k]));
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
  return {
    text: result,
    before: Math.round(analyzeStylometry(text).p * 100),
    after: Math.round(analyzeStylometry(result).p * 100),
    kept,
    total,
  };
}
