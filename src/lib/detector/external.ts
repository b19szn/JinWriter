import "server-only";
import { clamp, type ExternalKind, type Segment } from "./shared";

// Adapters for dedicated, trained AI-detection classifiers. These are the most accurate
// layer when the admin adds a key; each returns a 0–1 AI probability for the document and,
// where the API provides them, per-sentence scores mapped onto our own segments.

export interface ExternalResult {
  p: number;
  sentenceP: Map<number, number>;
}

export class ExternalError extends Error {}

const norm = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "");

/** Matches the vendor's sentences to our segments by their text, in order. */
function mapByText(segs: Segment[], theirs: { text: string; p: number }[]): Map<number, number> {
  const out = new Map<number, number>();
  const ours = segs.map((s) => norm(s.text));
  let from = 0;
  for (const t of theirs) {
    const key = norm(t.text);
    if (key.length < 4) continue;
    const i = ours.findIndex((o, k) => k >= from && !!o && (o.includes(key) || key.includes(o)));
    if (i < 0) continue;
    if (ours[i].includes(key) && ours[i] !== key) {
      // Several vendor sentences inside one of ours: keep the highest.
      out.set(i, Math.max(out.get(i) ?? 0, t.p));
      from = i;
    } else {
      // One vendor sentence covering one or more of ours: give each the same score.
      let k = i;
      while (k < ours.length && ours[k] && key.includes(ours[k])) out.set(k++, t.p);
      from = Math.max(k, i + 1);
    }
  }
  return out;
}

/** Maps vendor sentences given as character ranges onto our segments by overlap. */
function mapByOffsets(segs: Segment[], theirs: { start: number; end: number; p: number }[]): Map<number, number> {
  const out = new Map<number, number>();
  segs.forEach((s, i) => {
    let best = -1;
    let bestOverlap = 0;
    for (const t of theirs) {
      const overlap = Math.min(s.end, t.end) - Math.max(s.start, t.start);
      if (overlap > bestOverlap) {
        bestOverlap = overlap;
        best = t.p;
      }
    }
    if (best >= 0) out.set(i, best);
  });
  return out;
}

async function call(url: string, headers: Record<string, string>, body: unknown, signal?: AbortSignal) {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json", ...headers },
    body: JSON.stringify(body),
    cache: "no-store",
    signal: signal ? AbortSignal.any([signal, AbortSignal.timeout(45_000)]) : AbortSignal.timeout(45_000),
  });
  const text = await res.text();
  if (!res.ok) throw new ExternalError(`${res.status} ${text.slice(0, 300)}`);
  try {
    return JSON.parse(text);
  } catch {
    throw new ExternalError("Unreadable response");
  }
}

const n = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : null);

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Json = any;

export async function runExternal(kind: ExternalKind, apiKey: string, text: string, segs: Segment[], signal?: AbortSignal): Promise<ExternalResult | null> {
  if (kind === "none" || !apiKey) return null;

  if (kind === "sapling") {
    const j: Json = await call("https://api.sapling.ai/api/v1/aidetect", {}, { key: apiKey, text, sent_scores: true }, signal);
    const p = n(j?.score);
    if (p === null) throw new ExternalError("No score in response");
    const sents = Array.isArray(j.sentence_scores) ? j.sentence_scores : [];
    const withOffsets = sents.filter((s: Json) => n(s?.start) !== null && n(s?.end) !== null && n(s?.score) !== null);
    const sentenceP = withOffsets.length
      ? mapByOffsets(segs, withOffsets.map((s: Json) => ({ start: s.start, end: s.end, p: clamp(s.score, 0, 1) })))
      : mapByText(segs, sents.filter((s: Json) => typeof s?.sentence === "string" && n(s?.score) !== null).map((s: Json) => ({ text: s.sentence, p: clamp(s.score, 0, 1) })));
    return { p: clamp(p, 0, 1), sentenceP };
  }

  if (kind === "gptzero") {
    const j: Json = await call("https://api.gptzero.me/v2/predict/text", { "x-api-key": apiKey }, { document: text }, signal);
    const doc = j?.documents?.[0];
    if (!doc) throw new ExternalError("No document in response");
    const cp = doc.class_probabilities ?? {};
    let p: number | null = n(cp.ai) !== null ? (n(cp.ai) as number) + 0.5 * (n(cp.mixed) ?? 0) : null;
    p ??= n(doc.completely_generated_prob) ?? n(doc.average_generated_prob);
    if (p === null) throw new ExternalError("No probability in response");
    const sents = Array.isArray(doc.sentences) ? doc.sentences : [];
    const sentenceP = mapByText(
      segs,
      sents
        .map((s: Json) => ({ text: String(s?.sentence ?? ""), p: n(s?.generated_prob) ?? n(s?.class_probabilities?.ai) }))
        .filter((s: { p: number | null }) => s.p !== null) as { text: string; p: number }[]
    );
    return { p: clamp(p, 0, 1), sentenceP };
  }

  if (kind === "winston") {
    if (text.length < 300) return null; // the API refuses shorter text
    const j: Json = await call("https://api.gowinston.ai/v2/ai-content-detection", { Authorization: `Bearer ${apiKey}` }, { text, sentences: true, version: "latest" }, signal);
    const human = n(j?.score);
    if (human === null) throw new ExternalError("No score in response");
    // Winston scores are "how human" on 0–100.
    const sents = Array.isArray(j.sentences) ? j.sentences : [];
    const sentenceP = mapByText(
      segs,
      sents.filter((s: Json) => typeof s?.text === "string" && n(s?.score) !== null).map((s: Json) => ({ text: s.text, p: clamp(1 - s.score / 100, 0, 1) }))
    );
    return { p: clamp(1 - human / 100, 0, 1), sentenceP };
  }

  return null;
}
