// Humanizer types and options that are safe to import from client components.

export type HumanizeMode = "academic" | "research" | "general" | "simple" | "professional" | "casual";
export type HumanizeStrength = "light" | "balanced" | "strong";

export const MODES: { id: HumanizeMode; label: string; hint: string }[] = [
  { id: "academic", label: "Academic", hint: "Essays, assignments, theses. Formal, no slang." },
  { id: "research", label: "Research paper", hint: "Journal articles and reports. Keeps methods, data and terms exact." },
  { id: "general", label: "General", hint: "Articles, blogs, emails. Natural and clear." },
  { id: "simple", label: "Simple", hint: "Plain, easy English anyone can read." },
  { id: "professional", label: "Professional", hint: "Business writing. Clear and direct." },
  { id: "casual", label: "Casual", hint: "Relaxed and conversational." },
];

export const STRENGTHS: { id: HumanizeStrength; label: string; hint: string }[] = [
  { id: "light", label: "Light", hint: "Small edits. Keeps most of your wording." },
  { id: "balanced", label: "Balanced", hint: "Rewrites each sentence. Recommended." },
  { id: "strong", label: "Strong", hint: "Deep rewrite of every paragraph." },
];

export const isMode = (v: unknown): v is HumanizeMode => MODES.some((m) => m.id === v);
export const isStrength = (v: unknown): v is HumanizeStrength => STRENGTHS.some((s) => s.id === v);

export const HUMANIZE_MIN_WORDS = 15;
export const HUMANIZE_MAX_CHARS = 60_000;

/** Lines streamed by /api/humanize (newline-delimited JSON). */
export type HumanizeStreamLine =
  | { t: "progress"; done: number; total: number }
  | {
      t: "done";
      text: string;
      /** Quick built-in estimate of AI probability (0–100) before and after. */
      before: number;
      after: number;
      /** Paragraphs kept as they were because a safe rewrite wasn't possible. */
      kept: number;
      total: number;
    }
  | { t: "error"; v: string; upgrade?: boolean };
