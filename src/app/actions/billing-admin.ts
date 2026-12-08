"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { getCurrentUser, type CurrentUser } from "@/lib/auth/session";
import { writeAudit } from "@/lib/admin/audit";
import { UUID_RE } from "@/lib/admin/queries";
import { seal } from "@/lib/billing/secretbox";
import {
  gatewayProblem,
  getGatewayFresh,
  normalizeConfig,
  SECRET_FIELDS,
  type GatewayConfigs,
} from "@/lib/billing/gateways";
import { looksLikeAddress, networkById } from "@/lib/billing/networks";
import { PROVIDERS, type ProviderId } from "@/lib/billing/shared";
import { fulfillPayment, recordRefund } from "@/lib/billing/fulfill";
import { getPayment, refreshPayment } from "@/lib/billing/reconcile";
import { chainCtx, verifySubmittedTx } from "@/lib/billing/crypto";
import { pingNetwork, tronToHex } from "@/lib/billing/providers/chain";
import { setupStripeWebhook, testStripe } from "@/lib/billing/providers/stripe";
import { setupPaddleWebhook, testPaddle } from "@/lib/billing/providers/paddle";
import { testCryptomus } from "@/lib/billing/providers/cryptomus";
import { errorMessage, siteUrl } from "@/lib/billing/http";

export interface ActionResult {
  ok: boolean;
  message: string;
  at: number;
}
const ok = (message: string): ActionResult => ({ ok: true, message, at: Date.now() });
const fail = (message: string): ActionResult => ({ ok: false, message, at: Date.now() });

async function adminOrNull(): Promise<CurrentUser | null> {
  const user = await getCurrentUser();
  return user?.isAdmin ? user : null;
}
const DENIED = () => fail("You don't have permission to do that.");

const providerParam = (form: FormData): ProviderId | null => {
  const v = String(form.get("gateway") ?? "");
  return (PROVIDERS as string[]).includes(v) ? (v as ProviderId) : null;
};

// ── Plans ───────────────────────────────────────────────────────────────────

const PLAN_ID_RE = /^[a-z][a-z0-9-]{1,30}$/;

/** "$19.99", "19.99" or "19" → 1999 cents. Null if blank; NaN if invalid. */
function dollarsToCents(v: FormDataEntryValue | null): number | null {
  const s = String(v ?? "").replace(/[$,\s]/g, "");
  if (!s) return null;
  if (!/^\d+(\.\d{1,2})?$/.test(s)) return Number.NaN;
  return Math.round(Number(s) * 100);
}
const intField = (v: FormDataEntryValue | null, min: number, max: number) => {
  const n = Number.parseInt(String(v ?? ""), 10);
  return Number.isFinite(n) && n >= min && n <= max ? n : null;
};

export async function savePlan(_prev: ActionResult | undefined, form: FormData): Promise<ActionResult> {
  const admin = await adminOrNull();
  if (!admin) return DENIED();
  const id = String(form.get("id") ?? "");
  const name = String(form.get("name") ?? "").trim().slice(0, 40);
  const description = String(form.get("description") ?? "").trim().slice(0, 200);
  const isFree = id === "free";
  const month = isFree ? 0 : dollarsToCents(form.get("priceMonth"));
  const year = isFree ? null : dollarsToCents(form.get("priceYear"));
  const humanize = intField(form.get("humanize"), 0, 1_000_000);
  const scans = intField(form.get("scans"), 0, 1_000_000);
  const writes = intField(form.get("writes"), 0, 1_000_000);
  const words = intField(form.get("words"), 1, 1_000_000);
  const sort = intField(form.get("sort"), 0, 1000) ?? 0;
  const features = String(form.get("features") ?? "")
    .split("\n")
    .map((f) => f.trim().slice(0, 80))
    .filter(Boolean)
    .slice(0, 15);
  const highlighted = form.get("highlighted") === "on";
  const active = isFree || form.get("active") === "on";

  if (!name) return fail("Give the plan a name.");
  if (month === null || Number.isNaN(month) || (!isFree && month < 50)) return fail("Enter a monthly price of at least $0.50.");
  if (year !== null && (Number.isNaN(year) || year < 50)) return fail("Enter a valid yearly price, or leave it blank for monthly only.");
  if (humanize === null || scans === null || writes === null || words === null) return fail("Daily limits and words per input must be whole numbers.");

  const rows = await db()<{ id: string }[]>`
    update plans set name = ${name}, description = ${description}, price_month_cents = ${month},
      price_year_cents = ${year}, humanize_per_day = ${humanize}, scans_per_day = ${scans}, writes_per_day = ${writes}, words_per_input = ${words},
      features = ${db().json(features)}, highlighted = ${highlighted}, active = ${active}, sort = ${sort}, updated_at = now()
    where id = ${id} returning id
  `;
  if (!rows.length) return fail("That plan no longer exists.");
  await writeAudit(db(), admin, "plan.update", { id, label: name }, {
    price_month: month / 100,
    price_year: year === null ? null : year / 100,
    humanize_per_day: humanize,
    scans_per_day: scans,
    writes_per_day: writes,
    words_per_input: words,
    active,
  });
  revalidatePath("/", "layout");
  return ok(`${name} saved.`);
}

export async function createPlan(_prev: ActionResult | undefined, form: FormData): Promise<ActionResult> {
  const admin = await adminOrNull();
  if (!admin) return DENIED();
  const name = String(form.get("name") ?? "").trim().slice(0, 40);
  const id = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  if (!name || !PLAN_ID_RE.test(id)) return fail("Enter a plan name using letters and numbers.");
  const rows = await db()`
    insert into plans (id, name, description, price_month_cents, humanize_per_day, scans_per_day, words_per_input, active, sort)
    values (${id}, ${name}, '', 1000, 50, 50, 5000, false, (select coalesce(max(sort), 0) + 1 from plans))
    on conflict (id) do nothing returning id
  `;
  if (!rows.length) return fail("A plan with that name already exists.");
  await writeAudit(db(), admin, "plan.create", { id, label: name });
  revalidatePath("/admin/plans");
  return ok(`${name} added. It's hidden until you set it up and turn it on.`);
}

// ── Gateways ────────────────────────────────────────────────────────────────

function validateConfig(id: ProviderId, config: GatewayConfigs[ProviderId]): string | null {
  if (id === "crypto") {
    const c = config as GatewayConfigs["crypto"];
    for (const [nid, n] of Object.entries(c.networks)) {
      const net = networkById(nid);
      if (!net || !n.address) continue;
      if (!looksLikeAddress(net.kind, n.address) || (net.kind === "tron" && !tronToHex(n.address))) {
        return `The ${net.name} address doesn't look right. Check it and try again.`;
      }
      if (n.rpcUrl && !/^https:\/\/\S+$/.test(n.rpcUrl)) return `The ${net.name} RPC URL must start with https://.`;
      if (n.enabled && !n.address) return `Add a wallet address for ${net.name}, or turn it off.`;
    }
    for (const [nid, n] of Object.entries(c.networks)) {
      if (n.enabled && !n.address) return `Add a wallet address for ${networkById(nid)?.name ?? nid}, or turn it off.`;
      if (n.enabled && !n.tokens.length) return `Pick at least one coin for ${networkById(nid)?.name ?? nid}.`;
    }
  }
  if (id === "manual") {
    const c = config as GatewayConfigs["manual"];
    if (c.methods.some((m) => !m.instructions)) return "Every payment method needs instructions.";
  }
  return null;
}

export async function saveGateway(_prev: ActionResult | undefined, form: FormData): Promise<ActionResult> {
  const admin = await adminOrNull();
  if (!admin) return DENIED();
  const id = providerParam(form);
  if (!id) return fail("Unknown gateway.");

  let rawConfig: unknown = {};
  try {
    rawConfig = JSON.parse(String(form.get("config") ?? "{}"));
  } catch {
    return fail("The settings couldn't be read. Reload the page and try again.");
  }
  const config = normalizeConfig(id, rawConfig);
  const problem = validateConfig(id, config);
  if (problem) return fail(problem);

  const current = await getGatewayFresh(id);
  const secrets = { ...current.secrets };
  const changedSecrets: string[] = [];
  for (const field of SECRET_FIELDS[id] as readonly string[]) {
    const v = String(form.get(`secret_${field}`) ?? "").trim();
    if (form.get(`clear_${field}`) === "1") {
      if (secrets[field]) changedSecrets.push(`${field} removed`);
      delete secrets[field];
    } else if (v) {
      if (v.length > 500) return fail("That key is too long.");
      secrets[field] = v;
      changedSecrets.push(`${field} updated`);
    }
  }
  // Paddle keys are tied to sandbox/live; warn early if they don't match.
  const mode = form.get("mode") === "live" ? "live" : "test";
  if (id === "paddle" && secrets.apiKey) {
    if (mode === "live" && secrets.apiKey.includes("_sdbx_")) return fail("That's a sandbox API key. Switch to Sandbox or use a live key.");
    if (mode === "test" && secrets.apiKey.includes("_live_")) return fail("That's a live API key. Switch to Live or use a sandbox key.");
  }
  const enabled = form.get("enabled") === "on";

  await db()`
    insert into payment_gateways (id, enabled, mode, config, secrets, updated_at, updated_by)
    values (${id}, ${enabled}, ${mode}, ${db().json(config as Parameters<ReturnType<typeof db>["json"]>[0])},
            ${Object.keys(secrets).length ? seal(secrets) : null}, now(), ${admin.id})
    on conflict (id) do update set enabled = excluded.enabled, mode = excluded.mode, config = excluded.config,
      secrets = excluded.secrets, updated_at = now(), updated_by = excluded.updated_by
  `;
  await writeAudit(db(), admin, "gateway.update", { id, label: id }, {
    enabled: { from: current.enabled, to: enabled },
    ...(current.mode !== mode ? { mode: { from: current.mode, to: mode } } : {}),
    ...(changedSecrets.length ? { keys: changedSecrets.join(", ") } : {}),
  });
  revalidatePath("/admin", "layout");
  revalidatePath("/dashboard/billing", "layout");

  const fresh = await getGatewayFresh(id);
  const issue = gatewayProblem(fresh);
  if (enabled && issue) return ok(`Saved, but customers can't use it yet: ${issue}`);
  return ok(enabled ? "Saved. Customers can use this gateway now." : "Saved. This gateway is turned off.");
}

export async function testGateway(_prev: ActionResult | undefined, form: FormData): Promise<ActionResult> {
  const admin = await adminOrNull();
  if (!admin) return DENIED();
  const id = providerParam(form);
  if (!id) return fail("Unknown gateway.");
  try {
    if (id === "stripe") return ok(`Connected to ${await testStripe(await getGatewayFresh("stripe"))}.`);
    if (id === "paddle") return ok(`Connected to ${await testPaddle(await getGatewayFresh("paddle"))}.`);
    if (id === "cryptomus") return ok(`Connected to ${await testCryptomus(await getGatewayFresh("cryptomus"))}.`);
    if (id === "crypto") {
      const nid = String(form.get("network") ?? "");
      const g = await getGatewayFresh("crypto");
      const c = chainCtx(g, nid);
      if (!c) return fail("Unknown network.");
      return ok(`${c.net.name} is reachable (${await pingNetwork(c)}).`);
    }
    return ok("Nothing to test for manual payments.");
  } catch (err) {
    return fail(`Connection failed: ${errorMessage(err)}`);
  }
}

export async function setupWebhook(_prev: ActionResult | undefined, form: FormData): Promise<ActionResult> {
  const admin = await adminOrNull();
  if (!admin) return DENIED();
  const id = providerParam(form);
  if (id !== "stripe" && id !== "paddle") return fail("This gateway doesn't need a webhook set up.");
  const site = await siteUrl();
  if (/\/\/(localhost|127\.|0\.0\.0\.0|\[::1\])/.test(site)) {
    return fail("Webhooks need a public address. Do this from the live site (e.g. https://jinwriter.com/admin/gateways).");
  }
  const url = `${site}/api/webhooks/${id}`;
  try {
    const g = await getGatewayFresh(id);
    const r = id === "stripe" ? await setupStripeWebhook(g as never, url) : await setupPaddleWebhook(g as never, url);
    const secrets = { ...g.secrets, webhookSecret: r.secret, webhookId: r.id };
    await db()`update payment_gateways set secrets = ${seal(secrets)}, updated_at = now(), updated_by = ${admin.id} where id = ${id}`;
    await writeAudit(db(), admin, "gateway.webhook", { id, label: id }, { url });
    revalidatePath("/admin/gateways");
    return ok(`Webhook created for ${url}.`);
  } catch (err) {
    return fail(`Couldn't create the webhook: ${errorMessage(err)}`);
  }
}

// ── Payments ────────────────────────────────────────────────────────────────

async function loadPayment(form: FormData) {
  const id = String(form.get("paymentId") ?? "");
  return UUID_RE.test(id) ? getPayment(id) : null;
}

function revalidatePayment(id: string, userId: string | null) {
  revalidatePath("/admin", "layout");
  revalidatePath(`/admin/payments/${id}`);
  if (userId) revalidatePath(`/admin/users/${userId}`);
}

export async function approvePayment(_prev: ActionResult | undefined, form: FormData): Promise<ActionResult> {
  const admin = await adminOrNull();
  if (!admin) return DENIED();
  const p = await loadPayment(form);
  if (!p) return fail("Payment not found.");
  if (p.status === "paid") return ok("This payment is already marked as paid.");
  if (p.provider === "stripe" || p.provider === "paddle") {
    return fail("Card subscriptions are confirmed by the provider. Use “Check with provider” instead.");
  }
  const note = String(form.get("note") ?? "").trim().slice(0, 500) || null;
  await fulfillPayment(p.id, { reviewedBy: admin.id, adminNote: note, raw: { approved_by: admin.email } });
  await writeAudit(db(), admin, "payment.approve", { id: p.id, label: `${p.ref} · ${p.user_email}` }, { provider: p.provider, plan: p.plan_id });
  revalidatePayment(p.id, p.user_id);
  return ok(`${p.ref} approved. ${p.user_email} now has the plan.`);
}

export async function rejectPayment(_prev: ActionResult | undefined, form: FormData): Promise<ActionResult> {
  const admin = await adminOrNull();
  if (!admin) return DENIED();
  const p = await loadPayment(form);
  if (!p) return fail("Payment not found.");
  const reason = String(form.get("reason") ?? "").trim().slice(0, 500);
  if (!reason) return fail("Add a short reason; the customer will see it.");
  const rows = await db()`
    update payments set status = 'failed', admin_note = ${reason}, reviewed_by = ${admin.id}, reviewed_at = now(), updated_at = now()
    where id = ${p.id} and status in ('pending', 'review', 'expired') returning id
  `;
  if (!rows.length) return fail("Only open payments can be rejected.");
  await writeAudit(db(), admin, "payment.reject", { id: p.id, label: `${p.ref} · ${p.user_email}` }, { reason });
  revalidatePayment(p.id, p.user_id);
  return ok(`${p.ref} rejected.`);
}

/**
 * Records a refund made outside the app (or one a webhook missed). The affiliate's share of the
 * refunded amount is taken back automatically. The customer's plan is not changed here.
 */
export async function recordPaymentRefund(_prev: ActionResult | undefined, form: FormData): Promise<ActionResult> {
  const admin = await adminOrNull();
  if (!admin) return DENIED();
  const p = await loadPayment(form);
  if (!p) return fail("Payment not found.");
  if (p.status !== "paid") return fail("Only paid payments can be refunded.");
  const raw = String(form.get("amount") ?? "").replace(/[$,\s]/g, "");
  if (!/^\d+(\.\d{1,2})?$/.test(raw)) return fail("Enter the refunded amount, e.g. 20 or 9.99.");
  const cents = Math.round(Number(raw) * 100);
  const already = p.refunded_cents ?? 0;
  if (cents <= 0) return fail("Enter an amount above zero.");
  if (already + cents > p.amount_cents) return fail(`At most ${formatCents(p.amount_cents - already)} can still be refunded.`);
  const r = await recordRefund(p.id, `admin:${Date.now()}:${admin.id}`, cents);
  if (r !== "recorded") return fail("Only paid payments can be refunded.");
  await writeAudit(db(), admin, "payment.refund", { id: p.id, label: `${p.ref} · ${p.user_email}` }, { amount: cents / 100 });
  revalidatePayment(p.id, p.user_id);
  revalidatePath("/affiliate", "layout");
  return ok(`Refund of ${formatCents(cents)} recorded on ${p.ref}. Any affiliate commission was adjusted.`);
}

const formatCents = (c: number) => `$${(c / 100).toFixed(2)}`;

export async function adminVerifyTx(_prev: ActionResult | undefined, form: FormData): Promise<ActionResult> {
  const admin = await adminOrNull();
  if (!admin) return DENIED();
  const p = await loadPayment(form);
  if (!p) return fail("Payment not found.");
  const r = await verifySubmittedTx(p, String(form.get("txHash") ?? ""), { admin: true });
  if (r.ok) {
    await writeAudit(db(), admin, "payment.verify_tx", { id: p.id, label: `${p.ref} · ${p.user_email}` }, { tx: String(form.get("txHash") ?? "").slice(0, 100) });
    revalidatePayment(p.id, p.user_id);
  }
  return r.ok ? ok(r.message) : fail(r.message);
}

export async function checkPaymentNow(_prev: ActionResult | undefined, form: FormData): Promise<ActionResult> {
  const admin = await adminOrNull();
  if (!admin) return DENIED();
  const p = await loadPayment(form);
  if (!p) return fail("Payment not found.");
  const r = await refreshPayment(p, { force: true });
  const fresh = await getPayment(p.id);
  revalidatePayment(p.id, p.user_id);
  if (r.error) return fail(`Check failed: ${r.error}`);
  return ok(fresh?.status === "paid" ? "Paid. The plan is active." : `Checked. Status: ${fresh?.status ?? p.status}.`);
}

// ── Users ───────────────────────────────────────────────────────────────────

export async function setUserPlan(_prev: ActionResult | undefined, form: FormData): Promise<ActionResult> {
  const admin = await adminOrNull();
  if (!admin) return DENIED();
  const userId = String(form.get("userId") ?? "");
  const planId = String(form.get("planId") ?? "");
  const until = String(form.get("until") ?? "").trim();
  if (!UUID_RE.test(userId)) return fail("That user doesn't exist.");
  const [plan] = await db()<{ id: string; name: string }[]>`select id, name from plans where id = ${planId}`;
  if (!plan) return fail("Choose a plan.");

  let expires: Date | null = null;
  if (plan.id !== "free" && until) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(until)) return fail("Pick a valid end date.");
    expires = new Date(`${until}T23:59:59Z`);
    if (Number.isNaN(expires.getTime()) || expires < new Date()) return fail("The end date must be in the future.");
  }
  const rows = await db()<{ email: string }[]>`
    update users set plan_id = ${plan.id}, plan_expires_at = ${expires}, plan_interval = null,
      plan_source = ${plan.id === "free" ? null : "admin"}
    where id = ${userId} returning email
  `;
  if (!rows.length) return fail("That user no longer exists.");
  await writeAudit(db(), admin, "user.set_plan", { id: userId, label: rows[0].email }, {
    plan: plan.id,
    until: expires ? until : plan.id === "free" ? null : "no end date",
  });
  revalidatePath(`/admin/users/${userId}`);
  revalidatePath("/admin", "layout");
  return ok(
    plan.id === "free"
      ? `${rows[0].email} is now on Free.`
      : `${rows[0].email} is now on ${plan.name}${expires ? ` until ${until}` : " with no end date"}.`
  );
}
