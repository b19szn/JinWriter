import "server-only";
import { db } from "@/lib/db";
import type { PublicHumanizerModel } from "./shared";

export const HUMANIZER_KEY = "ai_humanizer";
export const MAX_HUMANIZER_MODELS = 4;

/**
 * A humanizer model: the white-labelled name users pick (e.g. "Jin 5.6") and the admin's
 * AI model that does the rewriting behind it. Users only ever see id, name and tagline.
 */
export interface HumanizerModel {
  /** Stable short id sent by the browser, e.g. "mini". */
  id: string;
  name: string;
  tagline: string;
  /** "auto" = the AI Writer default model, otherwise an ai_models id. */
  model: string;
  /** Only users on a paid plan may use it. */
  paidOnly: boolean;
  /** Run an extra polishing pass whenever a rewrite still reads machine-like. */
  thorough: boolean;
  enabled: boolean;
}

export interface HumanizerConfig {
  models: HumanizerModel[];
}

/** What a fresh install offers, using the AI model chosen in the older single-model setting. */
function defaults(legacyModel: string): HumanizerModel[] {
  return [
    { id: "mini", name: "Jin 5.2", tagline: "Fast, natural rewrites for everyday text", model: legacyModel, paidOnly: false, thorough: false, enabled: true },
    { id: "pro", name: "Jin 5.6", tagline: "Our most advanced model, built for strict detectors", model: legacyModel, paidOnly: true, thorough: true, enabled: true },
  ];
}

/** Names the first release shipped with, renamed if the admin never changed them. */
const RENAMED: Record<string, string> = { "Jin 5.2 Mini": "Jin 5.2", "Jin 5.2 Pro": "Jin 5.6" };

const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

/** Cleans a stored or submitted list. Returns null when nothing usable is in it. */
export function parseModels(v: unknown): HumanizerModel[] | null {
  if (!Array.isArray(v)) return null;
  const seen = new Set<string>();
  const out: HumanizerModel[] = [];
  for (const raw of v.slice(0, MAX_HUMANIZER_MODELS)) {
    if (!raw || typeof raw !== "object") continue;
    const r = raw as Record<string, unknown>;
    const id = str(r.id, 24).toLowerCase().replace(/[^a-z0-9-]/g, "");
    const name = str(r.name, 40);
    if (!id || !name || seen.has(id)) continue;
    seen.add(id);
    out.push({
      id,
      name,
      tagline: str(r.tagline, 90),
      model: str(r.model, 64) || "auto",
      paidOnly: r.paidOnly === true,
      thorough: r.thorough === true,
      enabled: r.enabled !== false,
    });
  }
  return out.length ? out : null;
}

export async function getHumanizerConfig(): Promise<HumanizerConfig> {
  try {
    const rows = await db()<{ value: unknown }[]>`select value from site_settings where key = ${HUMANIZER_KEY}`;
    const v = (rows[0]?.value ?? {}) as Record<string, unknown>;
    const legacy = typeof v.model === "string" && v.model ? v.model : "auto";
    const stored = parseModels(v.models)?.map((m) => (RENAMED[m.name] ? { ...m, name: RENAMED[m.name] } : m));
    return { models: stored ?? defaults(legacy) };
  } catch (err) {
    console.error("[humanizer] Could not read settings", err);
    return { models: defaults("auto") };
  }
}

/** The models a user sees in the picker, in admin order. */
export function publicModels(config: HumanizerConfig, paid: boolean): PublicHumanizerModel[] {
  return config.models
    .filter((m) => m.enabled)
    .map((m) => ({ id: m.id, name: m.name, tagline: m.tagline, locked: m.paidOnly && !paid }));
}

/** The model to preselect: the first one this user may use. */
export function defaultModelId(models: PublicHumanizerModel[]): string | null {
  return (models.find((m) => !m.locked) ?? models[0])?.id ?? null;
}
