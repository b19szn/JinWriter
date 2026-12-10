import "server-only";
import { cache } from "react";
import { cookies, headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { createHash, randomBytes } from "node:crypto";
import { db } from "@/lib/db";

export const SESSION_COOKIE = "jw_session";
/** Non-secret, JS-readable twin of the session cookie so static pages can show "signed in" UI. */
export const SIGNED_IN_HINT = "jw_in";
const SESSION_DAYS = 30;
/** Activity timestamps are refreshed at most this often, so page views don't each cost a write. */
const TOUCH_EVERY_MINUTES = 5;

export interface CurrentUser {
  id: string;
  email: string;
  name: string;
  isAdmin: boolean;
}

// The cookie holds a random token; the database stores only its SHA-256 hash,
// so a leaked database can't be used to hijack sessions.
const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

export async function createSession(userId: string): Promise<void> {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);
  const h = await headers();
  const userAgent = (h.get("user-agent") ?? "").slice(0, 400) || null;
  // Vercel and most proxies put the client address first in x-forwarded-for.
  const ip = (h.get("x-forwarded-for")?.split(",")[0] ?? h.get("x-real-ip") ?? "").trim().slice(0, 64) || null;
  await db()`
    insert into sessions (token_hash, user_id, expires_at, user_agent, ip)
    values (${hashToken(token)}, ${userId}, ${expiresAt}, ${userAgent}, ${ip})
  `;
  await db()`update users set last_seen_at = now() where id = ${userId}`;
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  });
  (await cookies()).set(SIGNED_IN_HINT, "1", { sameSite: "lax", path: "/", expires: expiresAt, secure: process.env.NODE_ENV === "production" });
}

/** Hash of this request's session token (as stored in sessions.token_hash), or null. */
export async function currentSessionHash(): Promise<string | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  return token ? hashToken(token) : null;
}

export async function deleteSession(): Promise<void> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (token) await db()`delete from sessions where token_hash = ${hashToken(token)}`;
  store.delete(SESSION_COOKIE);
  store.delete(SIGNED_IN_HINT);
}

/** The signed-in user for this request, or null. Checked against the database. */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const tokenHash = hashToken(token);
  const rows = await db()<
    { id: string; email: string; name: string; is_admin: boolean; stale: boolean }[]
  >`
    select u.id, u.email, u.name, u.is_admin,
           s.last_seen_at < now() - make_interval(mins => ${TOUCH_EVERY_MINUTES}) as stale
    from sessions s join users u on u.id = s.user_id
    where s.token_hash = ${tokenHash} and s.expires_at > now() and u.suspended_at is null
  `;
  const u = rows[0];
  if (!u) return null;
  if (u.stale) {
    // Best effort: an activity timestamp must never break a page load.
    await db()`
      with s as (update sessions set last_seen_at = now() where token_hash = ${tokenHash} returning user_id)
      update users set last_seen_at = now() where id = (select user_id from s)
    `.catch((err) => console.error("[session] Could not record activity", err));
  }
  return { id: u.id, email: u.email, name: u.name, isAdmin: u.is_admin };
});

/** Call at the top of every protected page. Redirects signed-out visitors to /sign-in. */
export async function requireUser(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/sign-in");
  return user;
}

/** Call at the top of every admin page. Non-admins get a 404, so the panel stays hidden. */
export async function requireAdmin(): Promise<CurrentUser> {
  const user = await requireUser();
  if (!user.isAdmin) notFound();
  return user;
}

