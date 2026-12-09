import "server-only";
import { db } from "@/lib/db";
import { open } from "@/lib/billing/secretbox";

// "Sign in with Google" over OpenID Connect (authorization-code flow with PKCE).
// The admin pastes the OAuth client from Google Cloud into Admin → Site settings; the values
// are stored in site_settings with the secret encrypted. GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET
// environment variables work as a fallback when nothing is saved there.

export const GOOGLE_KEY = "google_auth";
export const GOOGLE_CALLBACK_PATH = "/auth/google/callback";
export const GOOGLE_FLOW_COOKIE = "jw_google_flow";

export const GOOGLE_AUTHORIZE_URL = "https://accounts.google.com/o/oauth2/v2/auth";
export const GOOGLE_TOKEN_URL = "https://oauth2.googleapis.com/token";

export interface GoogleStored {
  enabled: boolean;
  clientId: string;
  /** Sealed { clientSecret }. */
  secrets: string | null;
}

export interface GoogleConfig {
  enabled: boolean;
  clientId: string;
  clientSecret: string;
  source: "admin" | "env" | "none";
}

export function normalizeGoogle(raw: unknown): GoogleStored {
  const r = (raw ?? {}) as Record<string, unknown>;
  return {
    enabled: r.enabled === true,
    clientId: typeof r.clientId === "string" ? r.clientId.trim() : "",
    secrets: typeof r.secrets === "string" ? r.secrets : null,
  };
}

export async function getGoogleStored(): Promise<GoogleStored> {
  try {
    const rows = await db()<{ value: unknown }[]>`select value from site_settings where key = ${GOOGLE_KEY}`;
    return normalizeGoogle(rows[0]?.value);
  } catch (err) {
    console.error("[google] Could not read settings", err);
    return normalizeGoogle(null);
  }
}

/** The working configuration: admin settings first, environment variables as a fallback. */
export async function getGoogleConfig(): Promise<GoogleConfig> {
  const s = await getGoogleStored();
  const secret = open(s.secrets).clientSecret ?? "";
  if (s.clientId && secret) return { enabled: s.enabled, clientId: s.clientId, clientSecret: secret, source: "admin" };
  const envId = process.env.GOOGLE_CLIENT_ID?.trim() ?? "";
  const envSecret = process.env.GOOGLE_CLIENT_SECRET?.trim() ?? "";
  if (envId && envSecret) return { enabled: s.enabled || !s.clientId, clientId: envId, clientSecret: envSecret, source: "env" };
  return { enabled: false, clientId: s.clientId, clientSecret: "", source: "none" };
}

/** Whether to show the "Continue with Google" button. */
export async function googleSignInAvailable(): Promise<boolean> {
  const c = await getGoogleConfig();
  return c.enabled && !!c.clientId && !!c.clientSecret;
}

/** Messages for ?error= codes the callback sends back to the sign-in page. */
export const GOOGLE_ERRORS: Record<string, string> = {
  google_unavailable: "Google sign-in isn't available right now. Please use your email and password.",
  google_cancelled: "Google sign-in was cancelled.",
  google_expired: "That Google sign-in took too long or was opened in another browser. Please try again.",
  google_failed: "We couldn't sign you in with Google. Please try again.",
  google_unverified: "Your Google account's email address isn't verified, so it can't be used to sign in here.",
  google_signups_closed: "New sign-ups are closed right now, and there's no JinWriter account for that Google email.",
  google_suspended: "This account has been suspended. Contact support if you think this is a mistake.",
};
