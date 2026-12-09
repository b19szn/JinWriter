"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { burnPasswordCheck, hashPassword, verifyPassword } from "@/lib/auth/password";
import { createSession, deleteSession } from "@/lib/auth/session";
import { getSiteSettings } from "@/lib/settings";
import { resolveReferral, REF_COOKIE } from "@/lib/affiliate/server";

export interface AuthFormState {
  error?: string;
  email?: string;
  name?: string;
}

const MAX_FAILED = 5;
const LOCK_MINUTES = 15;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Only allow same-site relative paths, so ?next= can't send people to another website. */
function safeNext(value: FormDataEntryValue | null): string {
  const next = typeof value === "string" ? value : "";
  return next.startsWith("/") && !next.startsWith("//") && !next.startsWith("/\\") ? next : "/dashboard";
}

export async function signUp(_prev: AuthFormState | undefined, form: FormData): Promise<AuthFormState> {
  const name = String(form.get("name") ?? "").trim();
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const password = String(form.get("password") ?? "");

  if (!(await getSiteSettings()).signupsEnabled) {
    return { error: "New sign-ups are closed right now. Please check back later.", email, name };
  }
  if (!name || name.length > 80) return { error: "Please enter your name.", email, name };
  if (!EMAIL_RE.test(email) || email.length > 254) return { error: "Please enter a valid email address.", email, name };
  if (password.length < 8) return { error: "Password must be at least 8 characters.", email, name };
  if (password.length > 200) return { error: "Password is too long.", email, name };

  const passwordHash = await hashPassword(password);
  // Credit the affiliate whose link brought this person here, if any. Saved in the same insert as
  // the account, so a new customer can never end up without the credit they came with.
  const store = await cookies();
  const ref = await resolveReferral(store.get(REF_COOKIE)?.value);
  const rows = await db()<{ id: string }[]>`
    insert into users (email, name, password_hash, referred_by, referred_link_id, referred_at)
    values (${email}, ${name}, ${passwordHash}, ${ref?.affiliateId ?? null}, ${ref?.linkId ?? null}, ${ref ? new Date() : null})
    on conflict (email) do nothing
    returning id
  `;
  if (!rows[0]) return { error: "An account with this email already exists. Try signing in.", email, name };
  store.delete(REF_COOKIE);

  await createSession(rows[0].id);
  redirect(safeNext(form.get("next")));
}

export async function signIn(_prev: AuthFormState | undefined, form: FormData): Promise<AuthFormState> {
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const password = String(form.get("password") ?? "");
  const wrong = { error: "Incorrect email or password. If you signed up with Google, use Continue with Google.", email };

  if (!email || !password) return { error: "Enter your email and password.", email };

  const rows = await db()<
    { id: string; password_hash: string | null; locked_until: Date | null; suspended_at: Date | null }[]
  >`
    select id, password_hash, locked_until, suspended_at from users where email = ${email}
  `;
  const user = rows[0];
  // Accounts created with Google have no password: treat them like an unknown email, so this
  // can't reveal which addresses have accounts. The error mentions Google for those people.
  if (!user || !user.password_hash) {
    await burnPasswordCheck(password);
    return wrong;
  }
  if (user.locked_until && user.locked_until > new Date()) {
    return { error: `Too many failed attempts. Try again in ${LOCK_MINUTES} minutes.`, email };
  }

  if (!(await verifyPassword(password, user.password_hash))) {
    // Count the failure; after MAX_FAILED in a row, lock the account briefly.
    await db()`
      update users set
        failed_logins = case when failed_logins + 1 >= ${MAX_FAILED} then 0 else failed_logins + 1 end,
        locked_until  = case when failed_logins + 1 >= ${MAX_FAILED}
                             then now() + make_interval(mins => ${LOCK_MINUTES}) else locked_until end
      where id = ${user.id}
    `;
    return wrong;
  }

  // Checked only after the password, so this message can't be used to probe which emails exist.
  if (user.suspended_at) {
    return { error: "This account has been suspended. Contact support if you think this is a mistake.", email };
  }

  await db()`update users set failed_logins = 0, locked_until = null where id = ${user.id}`;
  await createSession(user.id);
  redirect(safeNext(form.get("next")));
}

export async function signOut(): Promise<void> {
  await deleteSession();
  redirect("/");
}
