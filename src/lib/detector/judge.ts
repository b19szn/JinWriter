import "server-only";
import { db } from "@/lib/db";
import { modelExtra, providerConn, resolveAdminModel } from "@/lib/ai/models";
import { streamChat, ProviderError } from "@/lib/ai/providers";
import { clamp, type Segment } from "./shared";

// The neural judge: one of the admin's AI models, asked to act as a forensic linguist and
// return calibrated JSON. Models are decent at spotting their own family's style, especially
// "humanized" text that fools simple statistics, so this complements the stylometry engine.

const MAX_JUDGE_SENTENCES = 160;
const MAX_JUDGE_CHARS = 16_000;

const SYSTEM = `You are a forensic linguist who specialises in telling AI-generated text from human writing. You are rigorous, sceptical and calibrated.

You will receive a text split into numbered sentences. Judge how likely it is that each sentence, and the text as a whole, was produced by a large language model (ChatGPT, Claude, Gemini, Llama and similar), including AI text that was lightly edited or run through a "humanizer" or paraphraser.

Evidence for AI: uniform sentence rhythm; generic, abstract claims without lived detail; stock vocabulary (delve, pivotal, tapestry, crucial, foster, landscape, seamless, robust); stock phrases ("it's important to note", "plays a crucial role", "in today's world"); formal transition openers (Furthermore, Moreover, Additionally, Overall); balanced "not only… but also" and rule-of-three lists; tidy summary conclusions; markdown-style bold lead-ins; template academic phrasing ("This study investigates", "These findings highlight the importance of", "Future research should explore", "plays a key role", "sheds light on") and generic implications or recommendations tacked on at the end; overly even paragraph sizes; hedged, inoffensive tone; em-dash heavy cadence; synonym-swapped awkward wording typical of paraphrasing tools.
Evidence for human: specific personal experience, names, numbers and dates; uneven rhythm and fragments; humour, sarcasm, digressions, strong or idiosyncratic opinions; slang, typos, inconsistent punctuation or capitalisation; domain jargon used naturally; abrupt endings.

These are NOT evidence of AI, because human essays, papers, textbooks, legal and historical writing have them all the time: formal or academic register; abstract argument without anecdotes, names or dates; an impersonal tone; correct grammar; long sentences; old-fashioned style. Non-native English is NOT evidence of AI either. Judge only by the specific fingerprints of modern language models listed above. Formal text that has few of those fingerprints should get a low score, even if it is abstract and polished. Text that is clearly a careful human rewrite (uneven rhythm, natural connectors, plain wording, none of the stock vocabulary or phrasing) should also score low.

Be calibrated: use values near 50 when unsure, and reserve values below 10 or above 90 for clear cases.

Respond with ONLY a JSON object, no prose, no code fence:
{"ai_probability": <0-100 integer for the whole text>, "confidence": "low"|"medium"|"high", "reasons": [<2 to 5 short strings citing concrete evidence>], "sentences": [{"i": <sentence number>, "p": <0-100 AI probability>}, ...one entry for EVERY sentence]}`;

export interface JudgeResult {
  p: number; // 0–1
  sentenceP: Map<number, number>; // segment index → 0–1
  reasons: string[];
  modelName: string;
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
  const resolved = await resolveAdminModel(judge);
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
    // Temperature 0 keeps verdicts steady from scan to scan. Some models (OpenAI's reasoning
    // models called directly) only accept their default temperature, so fall back to it.
    const run = async (temperature: number | null) => {
      for await (const ev of streamChat(conn, {
        model: model.upstream_model,
        system: SYSTEM,
        messages: [{ role: "user", content: `Analyse this text (${lines.length} sentences):\n\n${lines.join("\n")}` }],
        maxTokens: Math.max(2000, model.max_output_tokens),
        temperature,
        extra: modelExtra(model),
        signal,
      })) {
        if (ev.type === "text") out += ev.text;
        else if (ev.type === "usage") {
          if (ev.input !== undefined) tokens.input = ev.input;
          if (ev.output !== undefined) tokens.output = ev.output;
        }
      }
    };
    try {
      await run(0);
    } catch (err) {
      if (!(err instanceof ProviderError && err.status === 400 && /temperature/i.test(err.message)) || out) throw err;
      await run(null);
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
