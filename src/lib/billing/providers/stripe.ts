import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { fetchJson, formEncode } from "../http";
import type { Gateway } from "../gateways";
import type { SubscriptionInfo } from "../fulfill";
import type { BillingInterval, Plan } from "../shared";

// Stripe over plain HTTPS (no SDK). Requests and webhooks are pinned to one API version.
export const STRIPE_API_VERSION = "2025-03-31.basil";
export const STRIPE_EVENTS = [
  "checkout.session.completed",
  "checkout.session.async_payment_succeeded",
  "invoice.paid",
  "customer.subscription.updated",
  "customer.subscription.deleted",
  "charge.refunded",
  "charge.dispute.created",
];

// Lets local tests point at a mock server; ignored in production builds.
const API =
  (process.env.NODE_ENV !== "production" && process.env.BILLING_TEST_STRIPE_API) || "https://api.stripe.com";

type Json = Record<string, unknown>;

async function call<T = Json>(g: Gateway<"stripe">, method: "GET" | "POST", path: string, params: Json = {}): Promise<T> {
  const key = g.secrets.secretKey;
  if (!key) throw new Error("Stripe secret key is not set");
  const body = formEncode(params);
  const url = method === "GET" && body.size ? `${API}${path}?${body}` : `${API}${path}`;
  return fetchJson<T>(url, {
    method,
    headers: {
      Authorization: `Bearer ${key}`,
      "Stripe-Version": STRIPE_API_VERSION,
      ...(method === "POST" ? { "Content-Type": "application/x-www-form-urlencoded" } : {}),
    },
    body: method === "POST" ? body.toString() : undefined,
  });
}

export async function createStripeCheckout(
  g: Gateway<"stripe">,
  o: {
    paymentId: string;
    userId: string;
    email: string;
    plan: Plan;
    interval: BillingInterval;
    amountCents: number;
    customerId: string | null;
    successUrl: string;
    cancelUrl: string;
  }
): Promise<{ id: string; url: string }> {
  const meta = { payment_id: o.paymentId, user_id: o.userId, plan_id: o.plan.id, interval: o.interval };
  const session = await call<{ id: string; url: string }>(g, "POST", "/v1/checkout/sessions", {
    mode: "subscription",
    line_items: [
      {
        quantity: 1,
        price_data: {
          currency: "usd",
          unit_amount: o.amountCents,
          recurring: { interval: o.interval },
          product_data: { name: `JinWriter ${o.plan.name}` },
        },
      },
    ],
    client_reference_id: o.paymentId,
    ...(o.customerId ? { customer: o.customerId } : { customer_email: o.email }),
    metadata: meta,
    subscription_data: { metadata: meta },
    success_url: o.successUrl,
    cancel_url: o.cancelUrl,
  });
  return { id: session.id, url: session.url };
}

const toDate = (secs: unknown) => (typeof secs === "number" ? new Date(secs * 1000) : null);

/** Period end lives on the subscription item since API 2025-03-31; older payloads have it at the top. */
export function stripePeriodEnd(sub: Json): Date | null {
  const items = (sub.items as { data?: Json[] } | undefined)?.data ?? [];
  const ends = items.map((i) => i.current_period_end).filter((v): v is number => typeof v === "number");
  if (ends.length) return toDate(Math.max(...ends));
  return toDate(sub.current_period_end);
}

export const stripeStatus = (s: unknown) =>
  s === "canceled" || s === "incomplete_expired" || s === "unpaid" ? "canceled" : String(s ?? "active");

export function stripeSubscriptionInfo(sub: Json): SubscriptionInfo | null {
  const periodEnd = stripePeriodEnd(sub);
  if (!periodEnd || typeof sub.id !== "string") return null;
  return {
    provider: "stripe",
    subscriptionId: sub.id,
    customerId: typeof sub.customer === "string" ? sub.customer : ((sub.customer as Json | null)?.id as string) ?? null,
    periodEnd,
    status: stripeStatus(sub.status),
    cancelAtPeriodEnd: sub.cancel_at_period_end === true || typeof sub.cancel_at === "number",
  };
}

/** Looks up a Checkout Session; `paid` is true once the first payment went through. */
export async function getStripeSession(g: Gateway<"stripe">, sessionId: string) {
  const s = await call<Json>(g, "GET", `/v1/checkout/sessions/${encodeURIComponent(sessionId)}`, { expand: ["subscription"] });
  const sub = s.subscription && typeof s.subscription === "object" ? (s.subscription as Json) : null;
  return {
    paid: s.status === "complete" && (s.payment_status === "paid" || s.payment_status === "no_payment_required"),
    expired: s.status === "expired",
    paymentId: (s.client_reference_id as string) ?? ((s.metadata as Json | undefined)?.payment_id as string) ?? null,
    subscription: sub ? stripeSubscriptionInfo(sub) : null,
    raw: { session_id: s.id, customer: s.customer, amount_total: s.amount_total, invoice: typeof s.invoice === "string" ? s.invoice : null },
  };
}

export async function getStripeCharge(g: Gateway<"stripe">, id: string): Promise<Json> {
  return call<Json>(g, "GET", `/v1/charges/${encodeURIComponent(id)}`);
}

/**
 * Where a charge's money belongs in our records: the invoice it paid (and, for a subscription's
 * first invoice, the Checkout Session that created it). Older API versions put `invoice` on the
 * charge; newer ones link them through invoice payments.
 */
export async function stripeChargeRefs(g: Gateway<"stripe">, charge: Json): Promise<{ invoiceId: string | null; sessionIds: string[] }> {
  let invoiceId = typeof charge.invoice === "string" ? charge.invoice : null;
  const pi = typeof charge.payment_intent === "string" ? charge.payment_intent : null;
  if (!invoiceId && pi) {
    const list = await call<{ data?: Json[] }>(g, "GET", "/v1/invoice_payments", {
      payment: { type: "payment_intent", payment_intent: pi },
      limit: 1,
    }).catch(() => ({ data: [] as Json[] }));
    const inv = list.data?.[0]?.invoice;
    invoiceId = typeof inv === "string" ? inv : inv && typeof inv === "object" ? String((inv as Json).id) : null;
  }
  const sessionIds: string[] = [];
  if (invoiceId) {
    const inv = await call<Json>(g, "GET", `/v1/invoices/${encodeURIComponent(invoiceId)}`).catch(() => null);
    const subId = inv ? invoiceSubscriptionId(inv) : null;
    if (inv?.billing_reason === "subscription_create" && subId) {
      const sessions = await call<{ data?: Json[] }>(g, "GET", "/v1/checkout/sessions", { subscription: subId, limit: 3 }).catch(() => ({ data: [] as Json[] }));
      for (const s of sessions.data ?? []) if (typeof s.id === "string") sessionIds.push(s.id);
    }
  }
  return { invoiceId, sessionIds };
}

export async function getStripeSubscription(g: Gateway<"stripe">, id: string): Promise<Json> {
  return call<Json>(g, "GET", `/v1/subscriptions/${encodeURIComponent(id)}`);
}

/** The subscription an invoice belongs to (moved under `parent` in API 2025-03-31). */
export function invoiceSubscriptionId(inv: Json): string | null {
  const parent = inv.parent as Json | undefined;
  const details = parent?.subscription_details as Json | undefined;
  const v = details?.subscription ?? inv.subscription;
  if (typeof v === "string") return v;
  if (v && typeof v === "object" && typeof (v as Json).id === "string") return (v as Json).id as string;
  return null;
}

export async function setStripeCancelAtPeriodEnd(g: Gateway<"stripe">, subId: string, cancel: boolean) {
  return call<Json>(g, "POST", `/v1/subscriptions/${encodeURIComponent(subId)}`, { cancel_at_period_end: cancel });
}

/** Checks the key works; returns the account's display name. */
export async function testStripe(g: Gateway<"stripe">): Promise<string> {
  const acct = await call<Json>(g, "GET", "/v1/account");
  const settings = acct.settings as Json | undefined;
  const dash = settings?.dashboard as Json | undefined;
  const profile = acct.business_profile as Json | undefined;
  return String(dash?.display_name ?? profile?.name ?? acct.email ?? acct.id ?? "Stripe account");
}

/** Creates (or replaces) the webhook endpoint and returns its signing secret. */
export async function setupStripeWebhook(g: Gateway<"stripe">, url: string): Promise<{ id: string; secret: string }> {
  if (g.secrets.webhookId) {
    await call(g, "POST", `/v1/webhook_endpoints/${encodeURIComponent(g.secrets.webhookId)}`, { disabled: true }).catch(() => {});
    await fetchJson(`${API}/v1/webhook_endpoints/${encodeURIComponent(g.secrets.webhookId)}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${g.secrets.secretKey}`, "Stripe-Version": STRIPE_API_VERSION },
    }).catch(() => {});
  }
  const ep = await call<{ id: string; secret: string }>(g, "POST", "/v1/webhook_endpoints", {
    url,
    enabled_events: STRIPE_EVENTS,
    api_version: STRIPE_API_VERSION,
    description: "JinWriter billing",
  });
  return { id: ep.id, secret: ep.secret };
}

/** Verifies the Stripe-Signature header (HMAC-SHA256 of "t.body", 5-minute tolerance). */
export function verifyStripeSignature(rawBody: string, header: string | null, secret: string, toleranceSecs = 300): boolean {
  if (!header || !secret) return false;
  let t = "";
  const sigs: string[] = [];
  for (const part of header.split(",")) {
    const [k, v] = part.split("=", 2).map((s) => s.trim());
    if (k === "t") t = v;
    if (k === "v1" && v) sigs.push(v);
  }
  const ts = Number(t);
  if (!ts || !sigs.length || Math.abs(Date.now() / 1000 - ts) > toleranceSecs) return false;
  const expected = Buffer.from(createHmac("sha256", secret).update(`${t}.${rawBody}`).digest("hex"));
  return sigs.some((s) => {
    const b = Buffer.from(s);
    return b.length === expected.length && timingSafeEqual(b, expected);
  });
}
