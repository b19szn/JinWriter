import "server-only";
import { cache } from "react";
import { db } from "@/lib/db";

import { DEFAULT_SETTINGS, type AnnouncementTone, type SettingKey, type SiteSettings } from "./settings-shared";

export * from "./settings-shared";

const TONES: AnnouncementTone[] = ["info", "success", "warning"];

/** Coerce whatever is stored into a valid shape, falling back to defaults field by field. */
function normalize(raw: Partial<Record<SettingKey, unknown>>): SiteSettings {
  const d = DEFAULT_SETTINGS;
  const m = (raw.maintenance ?? {}) as Record<string, unknown>;
  const a = (raw.announcement ?? {}) as Record<string, unknown>;
  return {
    signupsEnabled: typeof raw.signupsEnabled === "boolean" ? raw.signupsEnabled : d.signupsEnabled,
    maintenance: {
      enabled: typeof m.enabled === "boolean" ? m.enabled : d.maintenance.enabled,
      message: typeof m.message === "string" && m.message.trim() ? m.message : d.maintenance.message,
    },
    announcement: {
      enabled: typeof a.enabled === "boolean" ? a.enabled : d.announcement.enabled,
      text: typeof a.text === "string" ? a.text : d.announcement.text,
      tone: TONES.includes(a.tone as AnnouncementTone) ? (a.tone as AnnouncementTone) : d.announcement.tone,
    },
  };
}

/**
 * Current settings, read once per request. If the table can't be read (e.g. the
 * migration hasn't run yet), the site keeps working on the safe defaults.
 */
export const getSiteSettings = cache(async (): Promise<SiteSettings> => {
  try {
    const rows = await db()<{ key: string; value: unknown }[]>`select key, value from site_settings`;
    return normalize(Object.fromEntries(rows.map((r) => [r.key, r.value])));
  } catch (err) {
    console.error("[settings] Could not read site_settings; using defaults.", err);
    return DEFAULT_SETTINGS;
  }
});

export { normalize as normalizeSettings };
