import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { fetchJson } from "../http";
import type { Gateway } from "../gateways";
import type { SubscriptionInfo } from "../fulfill";
import type { BillingInterval, Plan } from "../shared";

// Paddle Billing over plain HTTPS. Sandbox and live use different hosts and keys.
export const PADDLE_EVENTS = [
  "transaction.completed",
  "transaction.paid",
  "subscription.updated",
  "subscription.canceled",
  "subscription.past_due",
  "adjustment.created",
  "adjustment.updated",
];

type Json = Record<string, unknown>;

function base(g: Gateway<"paddle">): string {
  const override = process.env.NODE_ENV !== "production" && process.env.BILLING_TEST_PADDLE_API;
  if (override) return override;
  return g.mode === "live" ? "https://api.paddle.com" : "https://sandbox-api.paddle.com";
}

async function call<T = Json>(g: Gateway<"paddle">, method: "GET" | "POST" | "PATCH" | "DELETE", path: string, body?: Json): Promise<T> {
  if (!g.secrets.apiKey) throw new Error("Paddle API key is not set");
  const res = await fetchJson<{ data: T }>(`${base(g)}${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${g.secrets.apiKey}`,
      "Content-Type": "application/json",
      "Paddle-Version": "1",
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  return res?.data as T;
}

/** Creates a transaction with a custom (non-catalog) recurring price; Paddle.js opens it on our page. */
export async function createPaddleTransaction(
  g: Gateway<"paddle">,
  o: { paymentId: string; userId: string; plan: Plan; interval: BillingInterval; amountCents: number; customerId: string | null }
): Promise<{ id: string }> {
  const txn = await call<{ id: string }>(g, "POST", "/transactions", {
    items: [
      {
        quantity: 1,
        price: {
          description: `JinWriter ${o.plan.name} (${o.interval}ly)`,
          name: `${o.plan.name} – billed ${o.interval === "year" ? "yearly" : "monthly"}`,
          billing_cycle: { interval: o.interval, frequency: 1 },
          unit_price: { amount: String(o.amountCents), currency_code: "USD" },
          product: { name: `JinWriter ${o.plan.name}`, tax_category: "standard" },
        },
      },
    ],
    currency_code: "USD",
    custom_data: { payment_id: o.paymentId, user_id: o.userId, plan_id: o.plan.id, interval: o.interval },
    ...(o.customerId ? { customer_id: o.customerId } : {}),
  });
  return { id: txn.id };
}

export const paddleStatus = (s: unknown) => (s === "canceled" ? "canceled" : String(s ?? "active"));

export function paddleSubscriptionInfo(sub: Json): SubscriptionInfo | null {
  const period = sub.current_billing_period as Json | null;
  const end = period?.ends_at ? new Date(String(period.ends_at)) : null;
  if (!end || typeof sub.id !== "string") return null;
  const change = sub.scheduled_change as Json | null;
  return {
    provider: "paddle",
    subscriptionId: sub.id,
    customerId: (sub.customer_id as string) ?? null,
    periodEnd: end,
    status: paddleStatus(sub.status),
    cancelAtPeriodEnd: change?.action === "cancel",
  };
}

export async function getPaddleTransaction(g: Gateway<"paddle">, id: string): Promise<Json> {
  return call<Json>(g, "GET", `/transactions/${encodeURIComponent(id)}`);
}

export async function getPaddleSubscription(g: Gateway<"paddle">, id: string): Promise<Json> {
  return call<Json>(g, "GET", `/subscriptions/${encodeURIComponent(id)}`);
}

export const paddleTxnPaid = (t: Json) => t.status === "completed" || t.status === "paid";

/** Total charged on a transaction, in cents. */
export function paddleTxnAmount(t: Json): number {
  const details = t.details as Json | undefined;
  const totals = details?.totals as Json | undefined;
  const n = Number(totals?.grand_total ?? totals?.total ?? 0);
  return Number.isFinite(n) ? Math.round(n) : 0;
}

export async function cancelPaddleSubscription(g: Gateway<"paddle">, id: string) {
  return call<Json>(g, "POST", `/subscriptions/${encodeURIComponent(id)}/cancel`, { effective_from: "next_billing_period" });
}

/** Removes a scheduled cancellation, so the subscription keeps renewing. */
export async function resumePaddleSubscription(g: Gateway<"paddle">, id: string) {
  return call<Json>(g, "PATCH", `/subscriptions/${encodeURIComponent(id)}`, { scheduled_change: null });
}

export async function testPaddle(g: Gateway<"paddle">): Promise<string> {
  await call(g, "GET", "/event-types");
  return g.mode === "live" ? "Paddle (live)" : "Paddle (sandbox)";
}

export async function setupPaddleWebhook(g: Gateway<"paddle">, url: string): Promise<{ id: string; secret: string }> {
  if (g.secrets.webhookId) {
    await call(g, "DELETE", `/notification-settings/${encodeURIComponent(g.secrets.webhookId)}`).catch(() => {});
  }
  const ns = await call<{ id: string; endpoint_secret_key: string }>(g, "POST", "/notification-settings", {
    description: "JinWriter billing",
    type: "url",
    destination: url,
    subscribed_events: PADDLE_EVENTS,
    api_version: 1,
  });
  return { id: ns.id, secret: ns.endpoint_secret_key };
}

/** Verifies Paddle-Signature: "ts=…;h1=…", HMAC-SHA256 of "ts:body". */
export function verifyPaddleSignature(rawBody: string, header: string | null, secret: string, toleranceSecs = 300): boolean {
  if (!header || !secret) return false;
  let ts = "";
  const sigs: string[] = [];
  for (const part of header.split(";")) {
    const [k, v] = part.split("=", 2).map((s) => s.trim());
    if (k === "ts") ts = v;
    if (k === "h1" && v) sigs.push(v);
  }
  const t = Number(ts);
  if (!t || !sigs.length || Math.abs(Date.now() / 1000 - t) > toleranceSecs) return false;
  const expected = Buffer.from(createHmac("sha256", secret).update(`${ts}:${rawBody}`).digest("hex"));
  return sigs.some((s) => {
    const b = Buffer.from(s);
    return b.length === expected.length && timingSafeEqual(b, expected);
  });
}
