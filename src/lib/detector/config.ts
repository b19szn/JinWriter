import "server-only";
import { db } from "@/lib/db";
import { open } from "@/lib/billing/secretbox";
import { EXTERNAL_KINDS, type DetectorAdminView, type ExternalKind } from "./shared";

export const DETECTOR_KEY = "ai_detector";

export interface DetectorConfig {
  judge: string; // "auto" | "off" | ai_models.id
  externalKind: ExternalKind;
  /** Sealed { apiKey } for the external classifier. */
  externalSecrets: string | null;
}

export const DEFAULT_DETECTOR: DetectorConfig = { judge: "auto", externalKind: "none", externalSecrets: null };

export function normalizeDetector(raw: unknown): DetectorConfig {
  const r = (raw ?? {}) as Record<string, unknown>;
  return {
    judge: typeof r.judge === "string" && r.judge ? r.judge : DEFAULT_DETECTOR.judge,
    externalKind: EXTERNAL_KINDS.includes(r.externalKind as ExternalKind) ? (r.externalKind as ExternalKind) : "none",
    externalSecrets: typeof r.externalSecrets === "string" ? r.externalSecrets : null,
  };
}

export async function getDetectorConfig(): Promise<DetectorConfig> {
  try {
    const rows = await db()<{ value: unknown }[]>`select value from site_settings where key = ${DETECTOR_KEY}`;
    return normalizeDetector(rows[0]?.value);
  } catch (err) {
    console.error("[detector] Could not read settings", err);
    return DEFAULT_DETECTOR;
  }
}

export async function getDetectorAdminView(): Promise<DetectorAdminView> {
  const c = await getDetectorConfig();
  const key = open(c.externalSecrets).apiKey ?? "";
  return {
    judge: c.judge,
    externalKind: c.externalKind,
    externalKey: { set: Boolean(key), hint: key ? (key.length > 8 ? `…${key.slice(-4)}` : "set") : "" },
  };
}
