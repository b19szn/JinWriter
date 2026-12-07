"use server";

import type { TransactionSql } from "postgres";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getCurrentUser, type CurrentUser } from "@/lib/auth/session";
import { hashPassword } from "@/lib/auth/password";
import { writeAudit } from "@/lib/admin/audit";
import { UUID_RE } from "@/lib/admin/queries";
import { getSiteSettings, LIMITS, normalizeSettings, type SiteSettings } from "@/lib/settings";

/** What every admin action returns; shown to the admin as a toast. */
export interface ActionResult {
  ok: boolean;
  message: string;
  /** Changes on every call, so the UI can show the same message twice in a row. */
  at: number;
}

const ok = (message: string): ActionResult => ({ ok: true, message, at: Date.now() });
const fail = (message: string): ActionResult => ({ ok: false, message, at: Date.now() });

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Server actions can be called by anyone with a direct POST, so each one checks
 * admin rights itself (pages and layouts don't protect them).
 */
async function adminOrNull(): Promise<CurrentUser | null> {
  const user = await getCurrentUser();
  return user?.isAdmin ? user : null;
}

// eslint-disable-next-line @typescript-eslint/no-empty-object-type
type Tx = TransactionSql<{}>;

interface TargetUser {
  id: string;
  email: string;
  name: string;
  is_admin: boolean;
  suspended_at: Date | null;
}

/** Lock the target row for the rest of the transaction, so two admins can't race on it. */
async function lockUser(sql: Tx, id: string): Promise<TargetUser | null> {
  const rows = await sql<TargetUser[]>`
    select id, email, name, is_admin, suspended_at from users where id = ${id} for update
  `;
  return rows[0] ?? null;
}

/** True if someone other than `id` would still be an active admin. Locks admin rows to avoid races. */
async function hasOtherActiveAdmin(sql: Tx, id: string): Promise<boolean> {
  const rows = await sql`
    select id from users where is_admin and suspended_at is null and id <> ${id} for update
  `;
  return rows.length > 0;
}

function revalidateUser(id?: string) {
  revalidatePath("/admin", "layout");
  if (id) revalidatePath(`/admin/users/${id}`);
}

/**
 * Shared wrapper for actions on one user: checks admin rights and the id, runs the
 * change in a transaction with the target row locked, and turns errors into a toast.
 */
async function withTargetUser(
  form: FormData,
  run: (sql: Tx, admin: CurrentUser, target: TargetUser) => Promise<ActionResult>
): Promise<ActionResult> {
  const admin = await adminOrNull();
  if (!admin) return fail("You don't have permission to do that.");
  const id = String(form.get("userId") ?? "");
  if (!UUID_RE.test(id)) return fail("That user doesn't exist.");
  try {
    const result = await db().begin(async (sql) => {
      const target = await lockUser(sql, id);
      if (!target) return fail("That user no longer exists.");
      return run(sql, admin, target);
    });
    if (result.ok) revalidateUser(id);
    return result;
  } catch (err) {
    console.error("[admin] action failed", err);
    return fail("Something went wrong. Please try again.");
  }
}

const label = (t: TargetUser) => ({ id: t.id, label: t.email });

// ── User actions ────────────────────────────────────────────────────────────

export async function setAdminRole(_prev: ActionResult | undefined, form: FormData): Promise<ActionResult> {
  const makeAdmin = form.get("makeAdmin") === "true";
  return withTargetUser(form, async (sql, admin, target) => {
    if (target.is_admin === makeAdmin) return ok(`${target.email} is already ${makeAdmin ? "an admin" : "not an admin"}.`);
    if (!makeAdmin) {
      if (target.id === admin.id) return fail("You can't remove your own admin access.");
      if (!(await hasOtherActiveAdmin(sql, target.id))) return fail("There must always be at least one admin.");
    }
    if (makeAdmin && target.suspended_at) return fail("Restore this account before making it an admin.");
    await sql`update users set is_admin = ${makeAdmin} where id = ${target.id}`;
    await writeAudit(sql, admin, makeAdmin ? "user.make_admin" : "user.remove_admin", label(target));
    return ok(makeAdmin ? `${target.email} is now an admin.` : `${target.email} is no longer an admin.`);
  });
}

export async function setSuspended(_prev: ActionResult | undefined, form: FormData): Promise<ActionResult> {
  const suspend = form.get("suspend") === "true";
  return withTargetUser(form, async (sql, admin, target) => {
    if (Boolean(target.suspended_at) === suspend) {
      return ok(`${target.email} is already ${suspend ? "suspended" : "active"}.`);
    }
    if (suspend) {
      if (target.id === admin.id) return fail("You can't suspend your own account.");
      if (target.is_admin && !(await hasOtherActiveAdmin(sql, target.id))) {
        return fail("You can't suspend the only admin.");
      }
      await sql`update users set suspended_at = now() where id = ${target.id}`;
      const ended = await sql`delete from sessions where user_id = ${target.id}`;
      await writeAudit(sql, admin, "user.suspend", label(target), { sessionsEnded: ended.count });
      return ok(`${target.email} is suspended and has been signed out.`);
    }
    await sql`update users set suspended_at = null where id = ${target.id}`;
    await writeAudit(sql, admin, "user.unsuspend", label(target));
    return ok(`${target.email} can sign in again.`);
  });
}

export async function unlockUser(_prev: ActionResult | undefined, form: FormData): Promise<ActionResult> {
  return withTargetUser(form, async (sql, admin, target) => {
    await sql`update users set locked_until = null, failed_logins = 0 where id = ${target.id}`;
    await writeAudit(sql, admin, "user.unlock", label(target));
    return ok(`${target.email} can try signing in again.`);
  });
}

export async function signOutEverywhere(_prev: ActionResult | undefined, form: FormData): Promise<ActionResult> {
  let self = false;
  const result = await withTargetUser(form, async (sql, admin, target) => {
    self = target.id === admin.id;
    const ended = await sql`delete from sessions where user_id = ${target.id}`;
    await writeAudit(sql, admin, "user.sign_out_all", label(target), { sessionsEnded: ended.count });
    return ok(`Ended ${ended.count} session${ended.count === 1 ? "" : "s"} for ${target.email}.`);
  });
  // Redirect only after the transaction has committed (redirect() works by throwing).
  if (result.ok && self) redirect("/sign-in");
  return result;
}

export async function updateProfile(_prev: ActionResult | undefined, form: FormData): Promise<ActionResult> {
  const name = String(form.get("name") ?? "").trim();
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  if (!name || name.length > 80) return fail("Name must be between 1 and 80 characters.");
  if (!EMAIL_RE.test(email) || email.length > 254) return fail("Please enter a valid email address.");

  return withTargetUser(form, async (sql, admin, target) => {
    if (name === target.name && email === target.email) return ok("Nothing to change.");
    if (email !== target.email) {
      const taken = await sql`select 1 from users where email = ${email} and id <> ${target.id}`;
      if (taken.length) return fail("Another account already uses that email.");
    }
    await sql`update users set name = ${name}, email = ${email} where id = ${target.id}`;
    const changes: Record<string, unknown> = {};
    if (name !== target.name) changes.name = { from: target.name, to: name };
    if (email !== target.email) changes.email = { from: target.email, to: email };
    await writeAudit(sql, admin, "user.update_profile", { id: target.id, label: email }, changes);
    return ok("Profile saved.");
  });
}

export async function setPassword(_prev: ActionResult | undefined, form: FormData): Promise<ActionResult> {
  const password = String(form.get("password") ?? "");
  if (password.length < 8) return fail("Password must be at least 8 characters.");
  if (password.length > 200) return fail("Password is too long.");
  const hash = await hashPassword(password);

  let self = false;
  const result = await withTargetUser(form, async (sql, admin, target) => {
    self = target.id === admin.id;
    await sql`
      update users set password_hash = ${hash}, failed_logins = 0, locked_until = null where id = ${target.id}
    `;
    // A new password should end every existing sign-in (the password is never logged).
    const ended = await sql`delete from sessions where user_id = ${target.id}`;
    await writeAudit(sql, admin, "user.set_password", label(target), { sessionsEnded: ended.count });
    return ok(`New password set for ${target.email}. They've been signed out everywhere.`);
  });
  if (result.ok && self) redirect("/sign-in");
  return result;
}

export async function deleteUser(_prev: ActionResult | undefined, form: FormData): Promise<ActionResult> {
  const confirmEmail = String(form.get("confirm") ?? "").trim().toLowerCase();
  const result = await withTargetUser(form, async (sql, admin, target) => {
    if (target.id === admin.id) return fail("You can't delete your own account from here.");
    if (confirmEmail !== target.email) return fail("Type the user's email exactly to confirm.");
    if (target.is_admin && !(await hasOtherActiveAdmin(sql, target.id))) return fail("You can't delete the only admin.");
    await sql`delete from users where id = ${target.id}`; // sessions go with it (on delete cascade)
    await writeAudit(sql, admin, "user.delete", label(target), { name: target.name });
    return ok(`Deleted ${target.email}.`);
  });
  if (result.ok) redirect("/admin/users?deleted=1");
  return result;
}

// ── Sessions ────────────────────────────────────────────────────────────────

export async function revokeSession(_prev: ActionResult | undefined, form: FormData): Promise<ActionResult> {
  const admin = await adminOrNull();
  if (!admin) return fail("You don't have permission to do that.");
  const tokenHash = String(form.get("session") ?? "");
  if (!/^[0-9a-f]{64}$/.test(tokenHash)) return fail("That session doesn't exist.");
  try {
    const result = await db().begin(async (sql) => {
      const rows = await sql<{ user_id: string; email: string }[]>`
        delete from sessions s using users u
        where s.token_hash = ${tokenHash} and u.id = s.user_id
        returning s.user_id, u.email
      `;
      if (!rows[0]) return fail("That session has already ended.");
      await writeAudit(sql, admin, "session.revoke", { id: rows[0].user_id, label: rows[0].email });
      return ok(`Signed ${rows[0].email} out of that device.`);
    });
    revalidateUser();
    return result;
  } catch (err) {
    console.error("[admin] revokeSession failed", err);
    return fail("Something went wrong. Please try again.");
  }
}

export async function purgeExpiredSessions(): Promise<ActionResult> {
  const admin = await adminOrNull();
  if (!admin) return fail("You don't have permission to do that.");
  try {
    const count = await db().begin(async (sql) => {
      const res = await sql`delete from sessions where expires_at <= now()`;
      await writeAudit(sql, admin, "sessions.purge_expired", {}, { removed: res.count });
      return res.count;
    });
    revalidateUser();
    return ok(count ? `Removed ${count} expired session${count === 1 ? "" : "s"}.` : "No expired sessions to remove.");
  } catch (err) {
    console.error("[admin] purgeExpiredSessions failed", err);
    return fail("Something went wrong. Please try again.");
  }
}

// ── Site settings ───────────────────────────────────────────────────────────

export async function saveSettings(_prev: ActionResult | undefined, form: FormData): Promise<ActionResult> {
  const admin = await adminOrNull();
  if (!admin) return fail("You don't have permission to do that.");

  const maintenanceMessage = String(form.get("maintenanceMessage") ?? "").trim();
  const announcementText = String(form.get("announcementText") ?? "").trim();
  const announcementEnabled = form.get("announcementEnabled") === "on";
  if (maintenanceMessage.length > LIMITS.maintenanceMessage) {
    return fail(`Maintenance message must be ${LIMITS.maintenanceMessage} characters or fewer.`);
  }
  if (announcementText.length > LIMITS.announcementText) {
    return fail(`Announcement must be ${LIMITS.announcementText} characters or fewer.`);
  }
  if (announcementEnabled && !announcementText) return fail("Write the announcement text before turning it on.");

  const next: SiteSettings = normalizeSettings({
    signupsEnabled: form.get("signupsEnabled") === "on",
    maintenance: { enabled: form.get("maintenanceEnabled") === "on", message: maintenanceMessage },
    announcement: { enabled: announcementEnabled, text: announcementText, tone: form.get("announcementTone") },
  });

  try {
    const before = await getSiteSettings();
    const changed = (Object.keys(next) as (keyof SiteSettings)[]).filter(
      (k) => JSON.stringify(before[k]) !== JSON.stringify(next[k])
    );
    if (!changed.length) return ok("No changes to save.");

    await db().begin(async (sql) => {
      for (const key of changed) {
        await sql`
          insert into site_settings (key, value, updated_at, updated_by)
          values (${key}, ${sql.json(next[key])}, now(), ${admin.id})
          on conflict (key) do update set value = excluded.value, updated_at = now(), updated_by = excluded.updated_by
        `;
      }
      await writeAudit(
        sql,
        admin,
        "settings.update",
        {},
        Object.fromEntries(changed.map((k) => [k, { from: before[k], to: next[k] }]))
      );
    });
    // Settings affect the whole site (dashboard banner, sign-up page), not just the admin panel.
    revalidatePath("/", "layout");
    return ok("Settings saved. They're live now.");
  } catch (err) {
    console.error("[admin] saveSettings failed", err);
    return fail("Couldn't save settings. Please try again.");
  }
}
