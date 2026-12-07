import "server-only";
import { db } from "@/lib/db";

export const HUMANIZER_KEY = "ai_humanizer";

export interface HumanizerConfig {
  /** "auto" = the AI Writer default model, otherwise an ai_models id. */
  model: string;
}

export async function getHumanizerConfig(): Promise<HumanizerConfig> {
  try {
    const rows = await db()<{ value: unknown }[]>`select value from site_settings where key = ${HUMANIZER_KEY}`;
    const v = (rows[0]?.value ?? {}) as Record<string, unknown>;
    return { model: typeof v.model === "string" && v.model ? v.model : "auto" };
  } catch (err) {
    console.error("[humanizer] Could not read settings", err);
    return { model: "auto" };
  }
}
