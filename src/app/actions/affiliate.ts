"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { getCurrentUser, type CurrentUser } from "@/lib/auth/session";
import { createPayout, getProgram, randomCode, type AffiliateRow } from "@/lib/affiliate/server";
import { CODE_RE, money, safePath } from "@/lib/affiliate/shared";
import type { ActionResult } from "./admin";

const ok = (message: string): ActionResult => ({ ok: true, message, at: Date.now() });
const fail = (message: string): ActionResult => ({ ok: false, message, at: Date.now() });

const MAX_LINKS = 50;
/** Codes nobody may claim, so links can't impersonate the site. */
const RESERVED = new Set(["admin", "jinwriter", "official", "support", "help", "billing", "pricing", "signup", "login", "api", "www"]);

async function me(): Promise<{ user: CurrentUser | null; aff: AffiliateRow | null }> {
  const user = await getCurrentUser();
  if (!user) return { user: null, aff: null };
  const rows = await db()<AffiliateRow[]>`select * from affiliates where user_id = ${user.id}`;
  return { user, aff: rows[0] ?? null };
}

async function activeAffiliate(): Promise<{ user: CurrentUser; aff: AffiliateRow } | null> {
  const { user, aff } = await me();
  if (!user || !aff || aff.status !== "active") return null;
  return { user, aff };
}

const DENIED = () => fail("Your affiliate account isn't active.");

function revalidate() {
  revalidatePath("/affiliate", "layout");
}

// ── Joining ─────────────────────────────────────────────────────────────────

export async function applyAffiliate(_prev: ActionResult | undefined, form: FormData): Promise<ActionResult> {
  const { user, aff } = await me();
  if (!user) return fail("Please sign in again.");
  const program = await getProgram();
  if (!program.applicationsOpen) return fail("The affiliate program isn't taking applications right now.");
  if (aff) return fail(aff.status === "rejected" ? "Your application wasn't approved. Contact support if you think that's a mistake." : "You've already applied.");
  const note = String(form.get("note") ?? "").trim().slice(0, 1000);
  if (note.length < 10) return fail("Tell us a little about where you'll promote JinWriter.");
  if (form.get("agree") !== "on") return fail("Please accept the program terms.");
  await db()`
    insert into affiliates (user_id, status, application_note) values (${user.id}, 'pending', ${note})
    on conflict (user_id) do nothing
  `;
  revalidate();
  return ok("Thanks! We'll review your application soon.");
}

// ── Links ───────────────────────────────────────────────────────────────────

function validateCode(code: string): string | null {
  if (!CODE_RE.test(code)) return "Link names use 3–32 lowercase letters, numbers and dashes.";
  if (RESERVED.has(code)) return "That link name is reserved. Try another.";
  return null;
}

export async function createLink(_prev: ActionResult | undefined, form: FormData): Promise<ActionResult> {
  const ctx = await activeAffiliate();
  if (!ctx) return DENIED();
  const label = String(form.get("label") ?? "").trim().slice(0, 60);
  const destination = safePath(String(form.get("destination") ?? "/").trim() || "/");
  let code = String(form.get("code") ?? "").trim().toLowerCase();
  if (code) {
    const problem = validateCode(code);
    if (problem) return fail(problem);
  }
  const [{ n }] = await db()<{ n: number }[]>`select count(*)::int as n from affiliate_links where affiliate_id = ${ctx.aff.id}`;
  if (n >= MAX_LINKS) return fail(`You can have up to ${MAX_LINKS} links. Turn off or reuse an old one.`);

  for (let attempt = 0; attempt < 3; attempt++) {
    const c = code || randomCode(8);
    const rows = await db()`
      insert into affiliate_links (affiliate_id, code, label, destination)
      values (${ctx.aff.id}, ${c}, ${label}, ${destination})
      on conflict (code) do nothing returning id
    `;
    if (rows.length) {
      revalidate();
      return ok("Link created. Copy it and start sharing.");
    }
    if (code) return fail("That link name is taken. Try another.");
    code = "";
  }
  return fail("Couldn't create the link. Please try again.");
}

export async function updateLink(_prev: ActionResult | undefined, form: FormData): Promise<ActionResult> {
  const ctx = await activeAffiliate();
  if (!ctx) return DENIED();
  const id = String(form.get("id") ?? "");
  const label = String(form.get("label") ?? "").trim().slice(0, 60);
  const destination = safePath(String(form.get("destination") ?? "/").trim() || "/");
  const active = form.get("active") === "on";
  const rows = await db()`
    update affiliate_links set label = ${label}, destination = ${destination}, active = ${active}
    where id::text = ${id} and affiliate_id = ${ctx.aff.id} returning id
  `;
  if (!rows.length) return fail("That link no longer exists.");
  revalidate();
  return ok(active ? "Link saved." : "Link saved and turned off. It now sends visitors to the home page without tracking.");
}

// ── Payouts ─────────────────────────────────────────────────────────────────

export async function savePayoutDetails(_prev: ActionResult | undefined, form: FormData): Promise<ActionResult> {
  const ctx = await activeAffiliate();
  if (!ctx) return DENIED();
  const program = await getProgram();
  const method = String(form.get("method") ?? "");
  const details = String(form.get("details") ?? "").trim().slice(0, 1000);
  if (!program.payoutMethods.includes(method)) return fail("Choose a payout method.");
  if (details.length < 4) return fail("Enter where we should send your money (email, account or wallet address).");
  await db()`update affiliates set payout_method = ${method}, payout_details = ${details}, updated_at = now() where id = ${ctx.aff.id}`;
  revalidate();
  return ok("Payout details saved.");
}

export async function requestPayout(): Promise<ActionResult> {
  const ctx = await activeAffiliate();
  if (!ctx) return DENIED();
  const program = await getProgram();
  if (!ctx.aff.payout_method || !ctx.aff.payout_details) return fail("Add your payout details first.");
  const result = await db().begin(async (sql) => {
    const open = await sql`select 1 from affiliate_payouts where affiliate_id = ${ctx.aff.id} and status = 'requested' limit 1`;
    if (open.length) return "open" as const;
    const [{ balance }] = await sql<{ balance: number }[]>`
      select coalesce(sum(amount_cents), 0)::int as balance from affiliate_commissions
      where affiliate_id = ${ctx.aff.id} and status = 'approved' and payout_id is null
    `;
    if (balance <= 0 || balance < program.minPayoutCents) return { low: balance } as const;
    return createPayout(sql, ctx.aff, { status: "requested" });
  });
  if (result === "open") return fail("You already have a payout request being processed.");
  if (result && "low" in result) {
    return fail(`The minimum payout is ${money(program.minPayoutCents)}. Your available balance is ${money(Math.max(0, result.low))}.`);
  }
  if (!result) return fail("There's nothing ready to pay out yet.");
  revalidate();
  revalidatePath("/admin", "layout");
  return ok(`Payout of ${money(result.amount)} requested. We'll send it to your ${ctx.aff.payout_method} soon.`);
}

export async function cancelPayoutRequest(_prev: ActionResult | undefined, form: FormData): Promise<ActionResult> {
  const ctx = await activeAffiliate();
  if (!ctx) return DENIED();
  const id = String(form.get("id") ?? "");
  const done = await db().begin(async (sql) => {
    const rows = await sql`
      delete from affiliate_payouts where id::text = ${id} and affiliate_id = ${ctx.aff.id} and status = 'requested' returning id
    `;
    // Commissions drop out of the payout via "on delete set null" and become available again.
    return rows.length > 0;
  });
  if (!done) return fail("That request can't be canceled any more.");
  revalidate();
  revalidatePath("/admin", "layout");
  return ok("Payout request canceled. The money is back in your balance.");
}
