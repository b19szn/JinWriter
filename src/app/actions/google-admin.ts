"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth/session";
import { writeAudit } from "@/lib/admin/audit";
import { open, seal } from "@/lib/billing/secretbox";
import { GOOGLE_KEY, getGoogleStored } from "@/lib/auth/google";
import type { ActionResult } from "./admin";

const ok = (message: string): ActionResult => ({ ok: true, message, at: Date.now() });
const fail = (message: string): ActionResult => ({ ok: false, message, at: Date.now() });

export async function saveGoogleAuth(_prev: ActionResult | undefined, form: FormData): Promise<ActionResult> {
  const admin = await getCurrentUser();
  if (!admin?.isAdmin) return fail("You don't have permission to do that.");

  const enabled = form.get("enabled") === "1";
  const clientId = String(form.get("clientId") ?? "").trim();
  const newSecret = String(form.get("secret_clientSecret") ?? "").trim();
  const clearSecret = form.get("clear_clientSecret") === "1";

  if (clientId && !/^[\w.-]+\.apps\.googleusercontent\.com$/.test(clientId))
    return fail("That doesn't look like a Google Client ID. It ends with .apps.googleusercontent.com.");
  if (newSecret.length > 500) return fail("That client secret is too long.");

  const current = await getGoogleStored();
  const secrets = open(current.secrets);
  if (clearSecret) delete secrets.clientSecret;
  if (newSecret) secrets.clientSecret = newSecret;
  if (enabled && (!clientId || !secrets.clientSecret)) return fail("Add the Client ID and Client secret before turning Google sign-in on.");

  const value = { enabled, clientId, secrets: secrets.clientSecret ? seal(secrets) : null };
  await db()`
    insert into site_settings (key, value, updated_by) values (${GOOGLE_KEY}, ${db().json(value)}, ${admin.id})
    on conflict (key) do update set value = excluded.value, updated_at = now(), updated_by = excluded.updated_by
  `;
  await writeAudit(db(), admin, "auth.google_update", { label: "Google sign-in" }, {
    enabled,
    clientId: clientId ? "set" : "empty",
    ...(newSecret ? { secret: "updated" } : clearSecret ? { secret: "removed" } : {}),
  });
  revalidatePath("/admin/settings");
  revalidatePath("/sign-in");
  revalidatePath("/sign-up");
  return ok(enabled ? "Google sign-in is on." : "Google sign-in settings saved. It's off.");
}
