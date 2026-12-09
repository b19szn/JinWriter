import { timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { GOOGLE_CALLBACK_PATH, GOOGLE_FLOW_COOKIE, GOOGLE_TOKEN_URL, getGoogleConfig } from "@/lib/auth/google";
import { createSession } from "@/lib/auth/session";
import { getSiteSettings } from "@/lib/settings";
import { REF_COOKIE, resolveReferral } from "@/lib/affiliate/server";

// Step 2 of "Continue with Google": check the state, exchange the code (with the PKCE
// verifier) for an ID token straight from Google's token endpoint, then sign the person in,
// linking or creating their JinWriter account.
//
// The ID token arrives over a direct TLS connection to Google, so per OpenID Connect Core
// §3.1.3.7 its issuer, audience, expiry and nonce are checked rather than its signature.

interface Flow {
  state: string;
  nonce: string;
  verifier: string;
  next: string;
}

interface IdClaims {
  iss?: string;
  aud?: string;
  sub?: string;
  exp?: number;
  nonce?: string;
  email?: string;
  email_verified?: boolean | string;
  name?: string;
  given_name?: string;
}

const fail = (code: string): never => redirect(`/sign-in?error=${code}`);

function sameText(a: string, b: string): boolean {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

function readFlow(raw: string | undefined): Flow | null {
  if (!raw) return null;
  try {
    const f = JSON.parse(Buffer.from(raw, "base64url").toString("utf8"));
    return typeof f?.state === "string" && typeof f?.nonce === "string" && typeof f?.verifier === "string" && typeof f?.next === "string" ? f : null;
  } catch {
    return null;
  }
}

function decodeClaims(idToken: string): IdClaims | null {
  try {
    return JSON.parse(Buffer.from(idToken.split(".")[1] ?? "", "base64url").toString("utf8"));
  } catch {
    return null;
  }
}

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const store = await cookies();
  const flow = readFlow(store.get(GOOGLE_FLOW_COOKIE)?.value);
  store.delete({ name: GOOGLE_FLOW_COOKIE, path: "/auth/google" });

  if (params.get("error")) fail(params.get("error") === "access_denied" ? "google_cancelled" : "google_failed");
  const code = params.get("code");
  const state = params.get("state");
  if (!flow || !code || !state || !sameText(state, flow.state)) fail("google_expired");
  const f = flow as Flow;

  const config = await getGoogleConfig();
  if (!config.enabled || !config.clientId || !config.clientSecret) fail("google_unavailable");

  // ── Exchange the code for tokens ──
  let idToken = "";
  try {
    const res = await fetch(GOOGLE_TOKEN_URL, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded", Accept: "application/json" },
      body: new URLSearchParams({
        code: code as string,
        client_id: config.clientId,
        client_secret: config.clientSecret,
        redirect_uri: `${request.nextUrl.origin}${GOOGLE_CALLBACK_PATH}`,
        grant_type: "authorization_code",
        code_verifier: f.verifier,
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(15_000),
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok || typeof body?.id_token !== "string") {
      console.error("[google] Token exchange failed:", res.status, body?.error, body?.error_description);
    } else idToken = body.id_token;
  } catch (err) {
    console.error("[google] Token exchange error:", err);
  }
  if (!idToken) fail("google_failed");

  // ── Validate the ID token ──
  const c = decodeClaims(idToken);
  const now = Math.floor(Date.now() / 1000);
  if (
    !c ||
    (c.iss !== "https://accounts.google.com" && c.iss !== "accounts.google.com") ||
    c.aud !== config.clientId ||
    !c.sub ||
    typeof c.exp !== "number" ||
    c.exp < now - 60 ||
    typeof c.nonce !== "string" ||
    !sameText(c.nonce, f.nonce)
  ) {
    console.error("[google] Rejected ID token", { iss: c?.iss, audOk: c?.aud === config.clientId, exp: c?.exp });
    fail("google_failed");
  }
  const claims = c as IdClaims & { sub: string };
  const email = (claims.email ?? "").trim().toLowerCase();
  if (!email || (claims.email_verified !== true && claims.email_verified !== "true")) fail("google_unverified");
  const name = (claims.name || claims.given_name || email.split("@")[0]).trim().slice(0, 80) || "JinWriter user";

  // ── Find, link or create the account ──
  type Row = { id: string; suspended_at: Date | null; google_sub: string | null };
  let user: Row | undefined;
  [user] = await db()<Row[]>`select id, suspended_at, google_sub from users where google_sub = ${claims.sub}`;
  if (!user) {
    // Google has verified this address, so it's safe to link it to the account that uses it.
    [user] = await db()<Row[]>`select id, suspended_at, google_sub from users where email = ${email}`;
    if (user && user.google_sub && user.google_sub !== claims.sub) {
      console.error("[google] Email already linked to a different Google account");
      fail("google_failed");
    }
    if (user && !user.google_sub) {
      await db()`update users set google_sub = ${claims.sub}, failed_logins = 0, locked_until = null where id = ${user.id}`;
    }
  }

  if (!user) {
    if (!(await getSiteSettings()).signupsEnabled) fail("google_signups_closed");
    // Credit the affiliate whose link brought this person here, in the same insert as the account.
    const ref = await resolveReferral(store.get(REF_COOKIE)?.value);
    const rows = await db()<Row[]>`
      insert into users (email, name, password_hash, google_sub, referred_by, referred_link_id, referred_at)
      values (${email}, ${name}, null, ${claims.sub}, ${ref?.affiliateId ?? null}, ${ref?.linkId ?? null}, ${ref ? new Date() : null})
      on conflict (email) do nothing
      returning id, suspended_at, google_sub
    `;
    if (!rows[0]) fail("google_failed"); // created by a parallel request; trying again links it
    user = rows[0];
    store.delete(REF_COOKIE);
  }

  if (user!.suspended_at) fail("google_suspended");
  await createSession(user!.id);
  redirect(f.next);
}
