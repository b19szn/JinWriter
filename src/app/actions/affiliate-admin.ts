"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { getCurrentUser, type CurrentUser } from "@/lib/auth/session";
import { writeAudit } from "@/lib/admin/audit";
import { UUID_RE } from "@/lib/admin/queries";
import {
  createPayout,
  ensureDefaultLink,
  getAffiliate,
  normalizeProgram,
  PROGRAM_KEY,
} from "@/lib/affiliate/server";
import { AFFILIATE_STATUSES, CODE_RE, money, safePath, type AffiliateStatus } from "@/lib/affiliate/shared";
import type { ActionResult } from "./admin";

const ok = (message: string): ActionResult => ({ ok: true, message, at: Date.now() });
const fail = (message: string): ActionResult => ({ ok: false, message, at: Date.now() });

async function adminOrNull(): Promise<CurrentUser | null> {
  const user = await getCurrentUser();
  return user?.isAdmin ? user : null;
}
const DENIED = () => fail("You don't have permission to do that.");
const str = (form: FormData, k: string, max = 500) => String(form.get(k) ?? "").trim().slice(0, max);

/** "$12.50", "12.5", "-3" → cents. NaN when invalid. */
function toCents(v: string): number {
  const s = v.replace(/[$,\s]/g, "");
  if (!/^-?\d+(\.\d{1,2})?$/.test(s)) return Number.NaN;
  return Math.round(Number(s) * 100);
}

function revalidate(affiliateId?: string) {
  revalidatePath("/admin", "layout");
  if (affiliateId) revalidatePath(`/admin/affiliates/${affiliateId}`);
  revalidatePath("/affiliate", "layout");
}

async function loadAffiliate(form: FormData) {
  const id = str(form, "affiliateId", 40);
  return UUID_RE.test(id) ? getAffiliate(id) : null;
}

// ── Program ─────────────────────────────────────────────────────────────────

export async function saveProgram(_prev: ActionResult | undefined, form: FormData): Promise<ActionResult> {
  const admin = await adminOrNull();
  if (!admin) return DENIED();
  const type = str(form, "type") === "fixed" ? "fixed" : "percent";
  const rawValue = Number(str(form, "value"));
  const value = type === "percent" ? Math.round(rawValue * 100) : toCents(str(form, "value"));
  if (!Number.isFinite(value) || value <= 0 || (type === "percent" && value > 10_000)) {
    return fail(type === "percent" ? "Enter a commission between 0.01% and 100%." : "Enter a commission amount, e.g. 5.00.");
  }
  const minPayout = toCents(str(form, "minPayout") || "0");
  if (!Number.isFinite(minPayout) || minPayout < 0) return fail("Enter a valid minimum payout.");
  const methods = str(form, "payoutMethods", 2000)
    .split("\n")
    .map((m) => m.trim())
    .filter(Boolean);
  if (!methods.length) return fail("Add at least one payout method.");

  const program = normalizeProgram({
    enabled: form.get("enabled") === "on",
    applicationsOpen: form.get("applicationsOpen") === "on",
    autoApprove: form.get("autoApprove") === "on",
    terms: { type, value, recurring: str(form, "recurring"), months: Number(str(form, "months")) },
    cookieDays: Number(str(form, "cookieDays")),
    holdDays: Number(str(form, "holdDays")),
    minPayoutCents: minPayout,
    payoutMethods: methods,
    termsText: str(form, "termsText", 4000),
  });
  await db()`
    insert into site_settings (key, value, updated_at, updated_by)
    values (${PROGRAM_KEY}, ${db().json(program as unknown as Parameters<ReturnType<typeof db>["json"]>[0])}, now(), ${admin.id})
    on conflict (key) do update set value = excluded.value, updated_at = now(), updated_by = excluded.updated_by
  `;
  await writeAudit(db(), admin, "affiliate.program_update", { label: "Affiliate program" }, {
    enabled: program.enabled,
    applications: program.applicationsOpen,
    commission: program.terms,
    cookie_days: program.cookieDays,
    hold_days: program.holdDays,
    auto_approve: program.autoApprove,
    min_payout: program.minPayoutCents / 100,
  });
  revalidate();
  return ok("Program settings saved. New terms apply to future sales.");
}

// ── Affiliates ──────────────────────────────────────────────────────────────

export async function addAffiliate(_prev: ActionResult | undefined, form: FormData): Promise<ActionResult> {
  const admin = await adminOrNull();
  if (!admin) return DENIED();
  const email = str(form, "email", 254).toLowerCase();
  const [user] = await db()<{ id: string; name: string; email: string }[]>`select id, name, email from users where email = ${email}`;
  if (!user) return fail("No account uses that email. Ask them to sign up first, then add them here.");
  const result = await db().begin(async (sql) => {
    const [existing] = await sql<{ id: string; status: AffiliateStatus }[]>`select id, status from affiliates where user_id = ${user.id}`;
    if (existing?.status === "active") return { id: existing.id, already: true };
    const [a] = await sql<{ id: string }[]>`
      insert into affiliates (user_id, status, approved_at) values (${user.id}, 'active', now())
      on conflict (user_id) do update set status = 'active', approved_at = coalesce(affiliates.approved_at, now()), updated_at = now()
      returning id
    `;
    await ensureDefaultLink(sql, a.id, user.name);
    await writeAudit(sql, admin, "affiliate.create", { id: a.id, label: user.email });
    return { id: a.id, already: false };
  });
  if (result.already) return fail(`${user.email} is already an active affiliate.`);
  revalidate(result.id);
  return ok(`${user.email} is now an affiliate. They'll find their dashboard at /affiliate.`);
}

export async function setAffiliateStatus(_prev: ActionResult | undefined, form: FormData): Promise<ActionResult> {
  const admin = await adminOrNull();
  if (!admin) return DENIED();
  const a = await loadAffiliate(form);
  if (!a) return fail("That affiliate no longer exists.");
  const status = str(form, "status") as AffiliateStatus;
  if (!AFFILIATE_STATUSES.includes(status)) return fail("Unknown status.");
  await db().begin(async (sql) => {
    await sql`
      update affiliates set status = ${status}, updated_at = now(),
        approved_at = case when ${status} = 'active' then coalesce(approved_at, now()) else approved_at end
      where id = ${a.id}
    `;
    if (status === "active") await ensureDefaultLink(sql, a.id, a.name);
    await writeAudit(sql, admin, "affiliate.status", { id: a.id, label: a.email }, { from: a.status, to: status });
  });
  revalidate(a.id);
  const msg: Record<AffiliateStatus, string> = {
    active: `${a.email} is active and can share links.`,
    suspended: `${a.email} is suspended. Their links stop tracking and they can't request payouts.`,
    rejected: `${a.email}'s application was rejected.`,
    pending: `${a.email} is back to “Applied”.`,
  };
  return ok(msg[status]);
}

export async function saveAffiliateTerms(_prev: ActionResult | undefined, form: FormData): Promise<ActionResult> {
  const admin = await adminOrNull();
  if (!admin) return DENIED();
  const a = await loadAffiliate(form);
  if (!a) return fail("That affiliate no longer exists.");
  const custom = form.get("customTerms") === "on";
  const type = str(form, "type") === "fixed" ? "fixed" : "percent";
  const value = type === "percent" ? Math.round(Number(str(form, "value")) * 100) : toCents(str(form, "value"));
  const recurring = ["once", "months", "lifetime"].includes(str(form, "recurring")) ? str(form, "recurring") : "once";
  const months = Number.parseInt(str(form, "months"), 10);
  if (custom) {
    if (!Number.isFinite(value) || value <= 0 || (type === "percent" && value > 10_000)) {
      return fail(type === "percent" ? "Enter a commission between 0.01% and 100%." : "Enter a commission amount, e.g. 5.00.");
    }
    if (recurring === "months" && (!Number.isFinite(months) || months < 1 || months > 120)) return fail("Months must be between 1 and 120.");
  }
  const adminNote = str(form, "adminNote", 2000);
  const payoutMethod = str(form, "payoutMethod", 40);
  const payoutDetails = str(form, "payoutDetails", 1000);
  await db()`
    update affiliates set custom_terms = ${custom},
      commission_type = ${custom ? type : a.commission_type}, commission_value = ${custom ? value : a.commission_value},
      recurring_mode = ${custom ? recurring : a.recurring_mode}, recurring_months = ${custom && Number.isFinite(months) ? months : a.recurring_months},
      admin_note = ${adminNote}, payout_method = ${payoutMethod}, payout_details = ${payoutDetails}, updated_at = now()
    where id = ${a.id}
  `;
  await writeAudit(db(), admin, "affiliate.terms", { id: a.id, label: a.email }, custom ? { type, value, recurring, months } : { terms: "program default" });
  revalidate(a.id);
  return ok("Saved. New terms apply to future sales.");
}

export async function deleteAffiliate(_prev: ActionResult | undefined, form: FormData): Promise<ActionResult> {
  const admin = await adminOrNull();
  if (!admin) return DENIED();
  const a = await loadAffiliate(form);
  if (!a) return fail("That affiliate no longer exists.");
  if (str(form, "confirm").toLowerCase() !== a.email.toLowerCase()) return fail("Type the affiliate's email to confirm.");
  await db().begin(async (sql) => {
    await sql`delete from affiliates where id = ${a.id}`;
    await writeAudit(sql, admin, "affiliate.delete", { id: a.id, label: a.email });
  });
  revalidate();
  return ok(`${a.email}'s affiliate account, links and commission history were deleted. Their user account is kept.`);
}

// ── Links ───────────────────────────────────────────────────────────────────

export async function adminCreateLink(_prev: ActionResult | undefined, form: FormData): Promise<ActionResult> {
  const admin = await adminOrNull();
  if (!admin) return DENIED();
  const a = await loadAffiliate(form);
  if (!a) return fail("That affiliate no longer exists.");
  const code = str(form, "code", 40).toLowerCase();
  if (!CODE_RE.test(code)) return fail("Link names use 3–32 lowercase letters, numbers and dashes.");
  const rows = await db()`
    insert into affiliate_links (affiliate_id, code, label, destination)
    values (${a.id}, ${code}, ${str(form, "label", 60)}, ${safePath(str(form, "destination", 200) || "/")})
    on conflict (code) do nothing returning id
  `;
  if (!rows.length) return fail("That link name is taken.");
  await writeAudit(db(), admin, "affiliate.link", { id: a.id, label: a.email }, { created: code });
  revalidate(a.id);
  return ok(`Link /r/${code} created.`);
}

export async function adminSetLink(_prev: ActionResult | undefined, form: FormData): Promise<ActionResult> {
  const admin = await adminOrNull();
  if (!admin) return DENIED();
  const linkId = str(form, "linkId", 40);
  const op = str(form, "op");
  if (!UUID_RE.test(linkId)) return fail("That link no longer exists.");
  const [l] = await db()<{ code: string; affiliate_id: string }[]>`select code, affiliate_id from affiliate_links where id = ${linkId}`;
  if (!l) return fail("That link no longer exists.");
  if (op === "delete") {
    await db()`delete from affiliate_links where id = ${linkId}`;
  } else {
    await db()`update affiliate_links set active = ${op === "enable"} where id = ${linkId}`;
  }
  await writeAudit(db(), admin, "affiliate.link", { id: l.affiliate_id, label: `/r/${l.code}` }, { [op]: l.code });
  revalidate(l.affiliate_id);
  return ok(op === "delete" ? `/r/${l.code} deleted. Customers it referred stay credited.` : `/r/${l.code} turned ${op === "enable" ? "on" : "off"}.`);
}

// ── Referrals ───────────────────────────────────────────────────────────────

/** Credit a customer to an affiliate by hand (or remove the credit). Takes a link name or affiliate email. */
export async function setReferrer(_prev: ActionResult | undefined, form: FormData): Promise<ActionResult> {
  const admin = await adminOrNull();
  if (!admin) return DENIED();
  const userId = str(form, "userId", 40);
  const who = str(form, "affiliate", 254).toLowerCase();
  if (!UUID_RE.test(userId)) return fail("That user doesn't exist.");
  let affiliateId: string | null = null;
  let linkId: string | null = null;
  if (who) {
    const [hit] = await db()<{ affiliate_id: string; link_id: string | null; user_id: string }[]>`
      select a.id as affiliate_id, l.id as link_id, a.user_id from affiliates a
      left join affiliate_links l on l.affiliate_id = a.id and l.code = ${who}
      join users u on u.id = a.user_id
      where l.id is not null or u.email = ${who}
      limit 1
    `;
    if (!hit) return fail("No affiliate has that link name or email.");
    if (hit.user_id === userId) return fail("An affiliate can't refer themselves.");
    affiliateId = hit.affiliate_id;
    linkId = hit.link_id;
  }
  const rows = await db()<{ email: string }[]>`
    update users set referred_by = ${affiliateId}, referred_link_id = ${linkId},
      referred_at = case when ${affiliateId}::uuid is null then null else coalesce(referred_at, now()) end
    where id = ${userId} returning email
  `;
  if (!rows.length) return fail("That user doesn't exist.");
  await writeAudit(db(), admin, "affiliate.referrer", { id: userId, label: rows[0].email }, { affiliate: who || null });
  revalidate(affiliateId ?? undefined);
  revalidatePath(`/admin/users/${userId}`);
  return ok(affiliateId ? `${rows[0].email}'s future payments now earn commission for that affiliate.` : `${rows[0].email} is no longer credited to an affiliate.`);
}

// ── Commissions ─────────────────────────────────────────────────────────────

export async function setCommissionStatus(_prev: ActionResult | undefined, form: FormData): Promise<ActionResult> {
  const admin = await adminOrNull();
  if (!admin) return DENIED();
  const id = str(form, "commissionId", 40);
  const to = str(form, "status");
  if (!UUID_RE.test(id) || !["approved", "rejected", "pending"].includes(to)) return fail("Unknown commission.");
  const note = str(form, "note", 300);
  const rows = await db()<{ affiliate_id: string; amount_cents: number }[]>`
    update affiliate_commissions set status = ${to}, updated_at = now(), note = case when ${note} = '' then note else ${note} end
    where id = ${id} and payout_id is null and status in ('pending', 'approved', 'rejected')
    returning affiliate_id, amount_cents
  `;
  if (!rows.length) return fail("Paid commissions, or ones in a payout request, can't be changed.");
  await writeAudit(db(), admin, "affiliate.commission", { id: rows[0].affiliate_id, label: money(rows[0].amount_cents) }, { commission: id, status: to });
  revalidate(rows[0].affiliate_id);
  return ok(to === "approved" ? "Commission approved." : to === "rejected" ? "Commission rejected." : "Commission put back on hold.");
}

/** Approves every commission whose hold period has ended (optionally for one affiliate). */
export async function approveMatured(_prev: ActionResult | undefined, form: FormData): Promise<ActionResult> {
  const admin = await adminOrNull();
  if (!admin) return DENIED();
  const affiliateId = str(form, "affiliateId", 40) || null;
  if (affiliateId && !UUID_RE.test(affiliateId)) return fail("Unknown affiliate.");
  const rows = await db()`
    update affiliate_commissions set status = 'approved', updated_at = now()
    where status = 'pending' and available_at <= now() and (${affiliateId}::uuid is null or affiliate_id = ${affiliateId})
    returning id
  `;
  if (!rows.length) return ok("Nothing is past its hold period right now.");
  await writeAudit(db(), admin, "affiliate.commission", { id: affiliateId, label: "Bulk approve" }, { approved: rows.length });
  revalidate(affiliateId ?? undefined);
  return ok(`${rows.length} commission${rows.length === 1 ? "" : "s"} approved.`);
}

export async function addAdjustment(_prev: ActionResult | undefined, form: FormData): Promise<ActionResult> {
  const admin = await adminOrNull();
  if (!admin) return DENIED();
  const a = await loadAffiliate(form);
  if (!a) return fail("That affiliate no longer exists.");
  const amount = toCents(str(form, "amount"));
  const note = str(form, "note", 300);
  if (!Number.isFinite(amount) || amount === 0 || Math.abs(amount) > 100_000_00) return fail("Enter an amount, e.g. 25 for a bonus or -10 for a deduction.");
  if (!note) return fail("Add a short reason; the affiliate will see it.");
  await db()`
    insert into affiliate_commissions (affiliate_id, kind, amount_cents, status, note)
    values (${a.id}, 'adjustment', ${amount}, 'approved', ${note})
  `;
  await writeAudit(db(), admin, "affiliate.adjustment", { id: a.id, label: a.email }, { amount: amount / 100, note });
  revalidate(a.id);
  return ok(`${amount > 0 ? "Bonus" : "Deduction"} of ${money(Math.abs(amount))} added.`);
}

// ── Payouts ─────────────────────────────────────────────────────────────────

export async function markPayoutPaid(_prev: ActionResult | undefined, form: FormData): Promise<ActionResult> {
  const admin = await adminOrNull();
  if (!admin) return DENIED();
  const id = str(form, "payoutId", 40);
  if (!UUID_RE.test(id)) return fail("Unknown payout.");
  const reference = str(form, "reference", 200);
  const note = str(form, "note", 500);
  const r = await db().begin(async (sql) => {
    const [p] = await sql<{ affiliate_id: string; amount_cents: number }[]>`
      update affiliate_payouts set status = 'paid', reference = ${reference}, admin_note = ${note}, processed_at = now(), processed_by = ${admin.id}
      where id = ${id} and status = 'requested' returning affiliate_id, amount_cents
    `;
    if (!p) return null;
    await sql`update affiliate_commissions set status = 'paid', updated_at = now() where payout_id = ${id}`;
    await writeAudit(sql, admin, "affiliate.payout_paid", { id: p.affiliate_id, label: money(p.amount_cents) }, { payout: id, reference });
    return p;
  });
  if (!r) return fail("Only requested payouts can be marked as paid.");
  revalidate(r.affiliate_id);
  return ok(`Payout of ${money(r.amount_cents)} marked as paid.`);
}

export async function rejectPayout(_prev: ActionResult | undefined, form: FormData): Promise<ActionResult> {
  const admin = await adminOrNull();
  if (!admin) return DENIED();
  const id = str(form, "payoutId", 40);
  const note = str(form, "note", 500);
  if (!UUID_RE.test(id)) return fail("Unknown payout.");
  if (!note) return fail("Add a short reason; the affiliate will see it.");
  const r = await db().begin(async (sql) => {
    const [p] = await sql<{ affiliate_id: string; amount_cents: number }[]>`
      update affiliate_payouts set status = 'rejected', admin_note = ${note}, processed_at = now(), processed_by = ${admin.id}
      where id = ${id} and status = 'requested' returning affiliate_id, amount_cents
    `;
    if (!p) return null;
    // The commissions go back into the affiliate's balance.
    await sql`update affiliate_commissions set payout_id = null, updated_at = now() where payout_id = ${id}`;
    await writeAudit(sql, admin, "affiliate.payout_rejected", { id: p.affiliate_id, label: money(p.amount_cents) }, { payout: id, reason: note });
    return p;
  });
  if (!r) return fail("Only requested payouts can be rejected.");
  revalidate(r.affiliate_id);
  return ok("Payout rejected. The amount is back in the affiliate's balance.");
}

/** Pay an affiliate's whole available balance now, without waiting for a request. */
export async function payNow(_prev: ActionResult | undefined, form: FormData): Promise<ActionResult> {
  const admin = await adminOrNull();
  if (!admin) return DENIED();
  const a = await loadAffiliate(form);
  if (!a) return fail("That affiliate no longer exists.");
  const reference = str(form, "reference", 200);
  const r = await db().begin(async (sql) => {
    const open = await sql`select 1 from affiliate_payouts where affiliate_id = ${a.id} and status = 'requested' limit 1`;
    if (open.length) return "open" as const;
    const p = await createPayout(sql, a, { status: "paid", reference, adminId: admin.id, note: "Paid by admin" });
    if (p) await writeAudit(sql, admin, "affiliate.payout_paid", { id: a.id, label: money(p.amount) }, { payout: p.id, reference, direct: true });
    return p;
  });
  if (r === "open") return fail("This affiliate has an open payout request. Mark that as paid instead.");
  if (!r) return fail("There's no approved balance to pay.");
  revalidate(a.id);
  return ok(`Recorded a payout of ${money(r.amount)} to ${a.email}.`);
}
