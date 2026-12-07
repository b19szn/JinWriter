// Settings types and constants that are safe to use in client components.
// (src/lib/settings.ts holds the server-only database code.)

export type AnnouncementTone = "info" | "success" | "warning";

/** Site-wide switches an admin controls from /admin/settings. */
export interface SiteSettings {
  /** When false, /sign-up shows a "closed" notice and the sign-up action refuses new accounts. */
  signupsEnabled: boolean;
  /** When on, signed-in non-admins see a maintenance screen instead of the dashboard. */
  maintenance: { enabled: boolean; message: string };
  /** A banner shown at the top of the dashboard for every signed-in user. */
  announcement: { enabled: boolean; text: string; tone: AnnouncementTone };
}

export const DEFAULT_SETTINGS: SiteSettings = {
  signupsEnabled: true,
  maintenance: {
    enabled: false,
    message: "We're making some improvements and will be back shortly. Thanks for your patience.",
  },
  announcement: { enabled: false, text: "", tone: "info" },
};

export const SETTING_KEYS = ["signupsEnabled", "maintenance", "announcement"] as const;
export type SettingKey = (typeof SETTING_KEYS)[number];

export const LIMITS = { maintenanceMessage: 300, announcementText: 200 } as const;
