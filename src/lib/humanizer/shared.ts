// Humanizer types and options that are safe to import from client components.

export type HumanizeMode = "academic" | "research" | "general" | "simple" | "professional" | "casual";

export const MODES: { id: HumanizeMode; label: string; hint: string }[] = [
  { id: "academic", label: "Academic", hint: "Essays, assignments, theses. Formal, no slang." },
  { id: "research", label: "Research", hint: "Journal articles and reports. Keeps methods, data and terms exact." },
  { id: "general", label: "General", hint: "Articles, blogs, emails. Natural and clear." },
  { id: "simple", label: "Simple", hint: "Plain, easy English anyone can read." },
  { id: "professional", label: "Professional", hint: "Business writing. Clear and direct." },
  { id: "casual", label: "Casual", hint: "Relaxed and conversational." },
];

export const isMode = (v: unknown): v is HumanizeMode => MODES.some((m) => m.id === v);

/** Rewrite level, 1 (lightest touch) to 10 (deepest rewrite). */
export type HumanizeLevel = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10;

export const LEVELS: { level: HumanizeLevel; hint: string }[] = [
  { level: 1, hint: "Lightest touch. Swaps only the most AI-sounding words" },
  { level: 2, hint: "Light edits. Keeps nearly all of your wording" },
  { level: 3, hint: "Light rewrite of stock phrases and sentence openers" },
  { level: 4, hint: "Moderate rewrite of the weaker sentences" },
  { level: 5, hint: "Balanced rewrite that keeps your sentence structure" },
  { level: 6, hint: "Rewrites most sentences. Recommended for most text" },
  { level: 7, hint: "Thorough rewrite with a varied rhythm" },
  { level: 8, hint: "Heavy rewrite with strong variation" },
  { level: 9, hint: "Deep rewrite of every paragraph" },
  { level: 10, hint: "Maximum variation. The deepest rewrite" },
];

export const DEFAULT_LEVEL: HumanizeLevel = 6;
export const isLevel = (v: unknown): v is HumanizeLevel => typeof v === "number" && Number.isInteger(v) && v >= 1 && v <= 10;

/** A humanizer model as users see it: a white-labelled name, never the AI model behind it. */
export interface PublicHumanizerModel {
  id: string;
  name: string;
  tagline: string;
  /** On paid plans only, and this user is on Free. */
  locked: boolean;
}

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
