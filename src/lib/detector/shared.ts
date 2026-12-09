// AI-detector types and helpers that are safe to import from client components.
// The engines themselves live in the other files of this folder and run on the server.

export type ExternalKind = "none" | "gptzero" | "sapling" | "winston";
export const EXTERNAL_KINDS: ExternalKind[] = ["none", "gptzero", "sapling", "winston"];

export const EXTERNAL_META: Record<ExternalKind, { title: string; keyHint: string }> = {
  none: { title: "None", keyHint: "" },
  gptzero: { title: "GPTZero API", keyHint: "app.gptzero.me → API → API key. Sent as the x-api-key header." },
  sapling: { title: "Sapling AI Detector", keyHint: "sapling.ai/user/settings → API key." },
  winston: { title: "Winston AI", keyHint: "app.gowinston.ai → API → token. Needs at least 300 characters of text." },
};

/** Admin view of the detector configuration (secrets never leave the server). */
export interface DetectorAdminView {
  /** "auto" = the AI Writer default model, "off" = no neural judge, otherwise an ai_models id. */
  judge: string;
  externalKind: ExternalKind;
  externalKey: { set: boolean; hint: string };
}

/** The public names of the engines. Customers never see which vendor is behind one. */
export const ENGINE_LABELS = {
  classifier: "Deep-learning classifier",
  stylometry: "Stylometric analysis",
  judge: "Neural forensic judge",
  external: "Reference classifier",
} as const;
export type EngineId = keyof typeof ENGINE_LABELS;

export type SignalDirection = "ai" | "human" | "neutral";

export interface DetectorSignal {
  id: string;
  label: string;
  /** Human-readable measured value, e.g. "0.21" or "3.4 per 100 words". */
  value: string;
  direction: SignalDirection;
  /** 0–1: how strongly this signal pushed the result. */
  strength: number;
  detail: string;
}

export interface EngineResult {
  id: EngineId;
  label: string;
  /** 0–100 AI probability from this engine, or null if it didn't run. */
  ai: number | null;
  status: "ok" | "error" | "skipped";
  note?: string;
}

export interface SentenceResult {
  start: number;
  end: number;
  /** 0–100 AI probability. */
  ai: number;
}

export type Verdict = "human" | "mostly_human" | "mixed" | "mostly_ai" | "ai";

export interface DetectionResult {
  /** 0–100 probability that the text was written by AI. */
  ai: number;
  human: number;
  verdict: Verdict;
  confidence: "low" | "medium" | "high";
  /** Share (0–100) of words that sit in sentences scored as AI. */
  aiShare: number;
  words: number;
  engines: EngineResult[];
  signals: DetectorSignal[];
  sentences: SentenceResult[];
  /** Reasons the neural judge gave, if it ran. */
  reasons: string[];
  /** Invisible characters (watermarks, zero-width spaces) found in the text. */
  hiddenChars: number;
  warnings: string[];
}

export const VERDICT_LABELS: Record<Verdict, string> = {
  human: "Human-written",
  mostly_human: "Likely human",
  mixed: "Mixed: AI and human",
  mostly_ai: "Likely AI-generated",
  ai: "AI-generated",
};

export function verdictFor(ai: number): Verdict {
  if (ai >= 85) return "ai";
  if (ai >= 62) return "mostly_ai";
  if (ai >= 38) return "mixed";
  if (ai >= 15) return "mostly_human";
  return "human";
}

export const MIN_WORDS = 25;
export const MAX_CHARS = 60_000;

// ── Segmentation ────────────────────────────────────────────────────────────

export interface Segment {
  start: number;
  end: number;
  text: string;
  paragraph: number;
}

const ABBREVIATIONS = new Set([
  "mr", "mrs", "ms", "dr", "prof", "sr", "jr", "st", "vs", "etc", "e.g", "i.e", "fig", "no", "vol", "inc", "ltd", "co",
  "jan", "feb", "mar", "apr", "jun", "jul", "aug", "sep", "sept", "oct", "nov", "dec", "approx", "dept", "est", "u.s", "u.k",
]);

/**
 * Splits text into sentences with exact character offsets into the original string, so the
 * browser can highlight the user's own text. Line breaks always end a sentence (headings,
 * list items), and common abbreviations and decimals don't.
 */
export function segment(text: string): Segment[] {
  const out: Segment[] = [];
  let paragraph = 0;
  const lineRe = /[^\n]+/g;
  let prevLineEnd = 0;
  let m: RegExpExecArray | null;
  while ((m = lineRe.exec(text))) {
    if (/\n\s*\n/.test(text.slice(prevLineEnd, m.index)) && out.length) paragraph++;
    prevLineEnd = m.index + m[0].length;
    const line = m[0];
    const base = m.index;
    let segStart = 0;
    const endRe = /[.!?]+["'”’)\]]*(?=\s+|$)/g;
    let e: RegExpExecArray | null;
    while ((e = endRe.exec(line))) {
      const stop = e.index + e[0].length;
      if (e[0].startsWith(".") && !e[0].startsWith("..")) {
        const before = line.slice(segStart, e.index).match(/([A-Za-z.]+)$/);
        const word = before?.[1]?.toLowerCase() ?? "";
        if (e[0] === "." && (ABBREVIATIONS.has(word) || /^[a-z]$/i.test(word))) continue;
        // Don't split before a lowercase continuation ("approx. five", "said "go." then").
        const next = line.slice(stop).trimStart()[0];
        if (next && /[a-z]/.test(next)) continue;
      }
      push(base + segStart, base + stop);
      segStart = stop;
    }
    push(base + segStart, base + line.length);
  }
  return out;

  function push(s: number, e: number) {
    while (s < e && /\s/.test(text[s])) s++;
    while (e > s && /\s/.test(text[e - 1])) e--;
    if (e > s && /[\p{L}\p{N}]/u.test(text.slice(s, e))) out.push({ start: s, end: e, text: text.slice(s, e), paragraph });
  }
}

export const wordsOf = (s: string) => s.match(/[\p{L}\p{N}]+(?:['’][\p{L}]+)*/gu) ?? [];

export const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
export const sigmoid = (z: number) => 1 / (1 + Math.exp(-z));
export const logit = (p: number) => {
  const q = clamp(p, 0.0001, 0.9999);
  return Math.log(q / (1 - q));
};
