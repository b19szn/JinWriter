"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { currentSessionHash, getCurrentUser } from "@/lib/auth/session";
import type { FormState } from "@/app/actions/billing";

// Self-service account actions for the signed-in user (the Account page). Every action checks the
// session itself: server actions are public endpoints, so the page being protected isn't enough.

const ok = (message: string): FormState => ({ ok: true, message, at: Date.now() });
const fail = (message: string): FormState => ({ ok: false, message, at: Date.now() });

async function me() {
  const user = await getCurrentUser();
  if (!user) throw new Error("Not signed in");
  return user;
}

export async function updateName(_prev: FormState | undefined, form: FormData): Promise<FormState> {
  const user = await me();
  const name = String(form.get("name") ?? "").trim().replace(/\s+/g, " ");
  if (!name) return fail("Please enter your name.");
  if (name.length > 80) return fail("Your name can be at most 80 characters.");
  await db()`update users set name = ${name} where id = ${user.id}`;
  revalidatePath("/dashboard", "layout");
  return ok("Your name has been updated.");
}

export async function changePassword(_prev: FormState | undefined, form: FormData): Promise<FormState> {
  const user = await me();
  const current = String(form.get("current") ?? "");
  const next = String(form.get("password") ?? "");
  const confirm = String(form.get("confirm") ?? "");

  const [row] = await db()<{ password_hash: string | null }[]>`select password_hash from users where id = ${user.id}`;
  const hasPassword = !!row?.password_hash;
  if (hasPassword && !current) return fail("Enter your current password.");
  if (next.length < 8) return fail("Your new password must be at least 8 characters.");
  if (next.length > 200) return fail("Your new password is too long.");
  if (next !== confirm) return fail("The two new passwords don't match.");
  if (hasPassword && !(await verifyPassword(current, row.password_hash!))) return fail("Your current password is incorrect.");

  await db()`update users set password_hash = ${await hashPassword(next)}, failed_logins = 0, locked_until = null where id = ${user.id}`;
  // Anyone else signed in with the old password loses access; this device stays signed in.
  const keep = await currentSessionHash();
  const ended = await db()`delete from sessions where user_id = ${user.id} and token_hash <> ${keep ?? ""}`;
  revalidatePath("/dashboard/account");
  const others = ended.count ? ` You were signed out on ${ended.count} other device${ended.count === 1 ? "" : "s"}.` : "";
  return ok(`${hasPassword ? "Your password has been changed." : "Your password is set. You can now also sign in with your email."}${others}`);
}

export async function signOutDevice(_prev: FormState | undefined, form: FormData): Promise<FormState> {
  const user = await me();
  const session = String(form.get("session") ?? "");
  if (session === (await currentSessionHash())) return fail("To sign out of this device, use Sign out in the menu.");
  const res = await db()`delete from sessions where token_hash = ${session} and user_id = ${user.id}`;
  revalidatePath("/dashboard/account");
  return res.count ? ok("That device has been signed out.") : fail("That device was already signed out.");
}

export async function signOutOtherDevices(): Promise<FormState> {
  const user = await me();
  const keep = await currentSessionHash();
  const res = await db()`delete from sessions where user_id = ${user.id} and token_hash <> ${keep ?? ""}`;
  revalidatePath("/dashboard/account");
  return res.count
    ? ok(`Signed out on ${res.count} other device${res.count === 1 ? "" : "s"}.`)
    : ok("You weren't signed in anywhere else.");
}
