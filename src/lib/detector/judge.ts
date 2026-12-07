import "server-only";
import { db } from "@/lib/db";
import { modelExtra, providerConn, type ModelRow, type ProviderRow } from "@/lib/ai/models";
import { streamChat, ProviderError } from "@/lib/ai/providers";
import type { ProviderKind } from "@/lib/ai/shared";
import { clamp, type Segment } from "./shared";

// The neural judge: one of the admin's AI models, asked to act as a forensic linguist and
// return calibrated JSON. Models are decent at spotting their own family's style, especially
// "humanized" text that fools simple statistics, so this complements the stylometry engine.

const MAX_JUDGE_SENTENCES = 160;
const MAX_JUDGE_CHARS = 16_000;

const SYSTEM = `You are a forensic linguist who specialises in telling AI-generated text from human writing. You are rigorous, sceptical and calibrated.

You will receive a text split into numbered sentences. Judge how likely it is that each sentence, and the text as a whole, was produced by a large language model (ChatGPT, Claude, Gemini, Llama and similar), including AI text that was lightly edited or run through a "humanizer" or paraphraser.

Evidence for AI: uniform sentence rhythm; generic, abstract claims without lived detail; stock vocabulary (delve, pivotal, tapestry, crucial, foster, landscape, seamless, robust); stock phrases ("it's important to note", "plays a crucial role", "in today's world"); formal transition openers (Furthermore, Moreover, Additionally, Overall); balanced "not only… but also" and rule-of-three lists; tidy summary conclusions; markdown-style bold lead-ins; overly even paragraph sizes; hedged, inoffensive tone; em-dash heavy cadence; synonym-swapped awkward wording typical of paraphrasing tools.
Evidence for human: specific personal experience, names, numbers and dates; uneven rhythm and fragments; humour, sarcasm, digressions, strong or idiosyncratic opinions; slang, typos, inconsistent punctuation or capitalisation; domain jargon used naturally; abrupt endings.

Formal or academic writing is NOT evidence of AI by itself. Non-native English is NOT evidence of AI. Be calibrated: use values near 50 when unsure, and reserve values below 10 or above 90 for clear cases.

Respond with ONLY a JSON object, no prose, no code fence:
{"ai_probability": <0-100 integer for the whole text>, "confidence": "low"|"medium"|"high", "reasons": [<2 to 5 short strings citing concrete evidence>], "sentences": [{"i": <sentence number>, "p": <0-100 AI probability>}, ...one entry for EVERY sentence]}`;

export interface JudgeResult {
  p: number; // 0–1
  sentenceP: Map<number, number>; // segment index → 0–1
  reasons: string[];
  modelName: string;
}

type Resolved = { model: ModelRow; provider: ProviderRow };

async function resolveJudge(judge: string): Promise<Resolved | null> {
  if (judge === "off") return null;
  const rows = await db()<(ModelRow & { p_name: string; p_kind: ProviderKind; p_base_url: string; p_secrets: string | null })[]>`
    select m.*, p.name as p_name, p.kind as p_kind, p.base_url as p_base_url, p.secrets as p_secrets
    from ai_models m join ai_providers p on p.id = m.provider_id
    where p.enabled and (${judge === "auto"} and m.enabled or m.id::text = ${judge})
    order by (m.id::text = ${judge}) desc, m.is_default desc, m.sort, m.created_at
    limit 1
  `;
  const r = rows[0];
  if (!r) return null;
  return {
    model: r,
    provider: { id: r.provider_id, name: r.p_name, kind: r.p_kind, base_url: r.p_base_url, secrets: r.p_secrets, enabled: true },
  };
}

/** Pulls the first JSON object out of a reply, tolerating code fences and stray prose. */
function parseJson(raw: string): Record<string, unknown> | null {
  const s = raw.indexOf("{");
  const e = raw.lastIndexOf("}");
  if (s < 0 || e <= s) return null;
  try {
    const v = JSON.parse(raw.slice(s, e + 1));
    return v && typeof v === "object" ? (v as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

const num = (v: unknown) => (typeof v === "number" ? v : typeof v === "string" ? Number(v) : NaN);

export async function runJudge(judge: string, segs: Segment[], userId: string, signal?: AbortSignal): Promise<JudgeResult | null> {
  const resolved = await resolveJudge(judge);
  if (!resolved) return null;
  const { model, provider } = resolved;
  const conn = providerConn(provider);
  if (!conn.apiKey && provider.kind !== "openai_compatible") throw new ProviderError("No API key saved for the judge's provider.");

  const lines: string[] = [];
  let chars = 0;
  for (let i = 0; i < segs.length && i < MAX_JUDGE_SENTENCES; i++) {
    const t = segs[i].text.replace(/\s+/g, " ");
    if (chars + t.length > MAX_JUDGE_CHARS) break;
    chars += t.length;
    lines.push(`[${i + 1}] ${t}`);
  }

  const started = Date.now();
  const tokens: { input?: number; output?: number } = {};
  let out = "";
  let status: "ok" | "error" = "ok";
  let error: string | null = null;
  try {
    for await (const ev of streamChat(conn, {
      model: model.upstream_model,
      system: SYSTEM,
      messages: [{ role: "user", content: `Analyse this text (${lines.length} sentences):\n\n${lines.join("\n")}` }],
      maxTokens: Math.max(2000, model.max_output_tokens),
      temperature: model.temperature === null ? null : 0,
      extra: modelExtra(model),
      signal,
    })) {
      if (ev.type === "text") out += ev.text;
      else if (ev.type === "usage") {
        if (ev.input !== undefined) tokens.input = ev.input;
        if (ev.output !== undefined) tokens.output = ev.output;
      }
    }
  } catch (err) {
    status = "error";
    error = (err instanceof Error ? err.message : String(err)).slice(0, 500);
    throw err;
  } finally {
    await db()`
      insert into ai_requests (user_id, model_id, model_name, status, input_tokens, output_tokens, duration_ms, error)
      values (${userId}, ${model.id}, ${`${model.display_name} (AI Detector)`}, ${status}, ${tokens.input ?? null},
              ${tokens.output ?? null}, ${Date.now() - started}, ${error})
    `.catch((e) => console.error("[detector] Could not log judge request", e));
  }

  const j = parseJson(out);
  const overall = num(j?.ai_probability);
  if (!j || !Number.isFinite(overall)) throw new ProviderError("The judge returned no usable verdict.");

  const sentenceP = new Map<number, number>();
  if (Array.isArray(j.sentences)) {
    for (const s of j.sentences as Record<string, unknown>[]) {
      const i = num(s?.i) - 1;
      const p = num(s?.p);
      if (Number.isInteger(i) && i >= 0 && i < lines.length && Number.isFinite(p)) sentenceP.set(i, clamp(p, 0, 100) / 100);
    }
  }
  const reasons = Array.isArray(j.reasons)
    ? (j.reasons as unknown[]).filter((r): r is string => typeof r === "string" && !!r.trim()).map((r) => r.trim().slice(0, 240)).slice(0, 5)
    : [];
  return { p: clamp(overall, 0, 100) / 100, sentenceP, reasons, modelName: model.display_name };
}
