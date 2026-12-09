import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";
import { GOOGLE_AUTHORIZE_URL, GOOGLE_CALLBACK_PATH, GOOGLE_FLOW_COOKIE, getGoogleConfig } from "@/lib/auth/google";
import { getCurrentUser } from "@/lib/auth/session";

// Step 1 of "Continue with Google": remember a random state, PKCE verifier and nonce in a
// short-lived cookie, then send the visitor to Google's consent screen.

/** Only same-site relative paths, so ?next= can't send people to another website. */
function safeNext(value: string | null): string {
  const next = value ?? "";
  return next.startsWith("/") && !next.startsWith("//") && !next.startsWith("/\\") ? next.slice(0, 500) : "/dashboard";
}

export async function GET(request: NextRequest) {
  const next = safeNext(request.nextUrl.searchParams.get("next"));
  if (await getCurrentUser()) redirect(next);

  const config = await getGoogleConfig();
  if (!config.enabled || !config.clientId || !config.clientSecret) redirect("/sign-in?error=google_unavailable");

  const state = randomBytes(24).toString("base64url");
  const nonce = randomBytes(24).toString("base64url");
  const verifier = randomBytes(48).toString("base64url");
  const challenge = createHash("sha256").update(verifier).digest("base64url");

  (await cookies()).set(GOOGLE_FLOW_COOKIE, Buffer.from(JSON.stringify({ state, nonce, verifier, next })).toString("base64url"), {
    httpOnly: true,
    secure: request.nextUrl.protocol === "https:",
    sameSite: "lax", // sent on Google's top-level redirect back to us
    path: "/auth/google",
    maxAge: 10 * 60,
  });

  const url = new URL(GOOGLE_AUTHORIZE_URL);
  url.searchParams.set("client_id", config.clientId);
  url.searchParams.set("redirect_uri", `${request.nextUrl.origin}${GOOGLE_CALLBACK_PATH}`);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("scope", "openid email profile");
  url.searchParams.set("state", state);
  url.searchParams.set("nonce", nonce);
  url.searchParams.set("code_challenge", challenge);
  url.searchParams.set("code_challenge_method", "S256");
  url.searchParams.set("prompt", "select_account");
  redirect(url.toString());
}
