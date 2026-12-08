import "server-only";
import type { TransactionSql } from "postgres";
import { randomBytes } from "node:crypto";
import { db } from "@/lib/db";
import { recordCommission, reverseCommission } from "@/lib/affiliate/server";

// eslint-disable-next-line @typescript-eslint/no-empty-object-type
type Tx = TransactionSql<{}>;

/** Extra days of access after a subscription period ends, so a late renewal webhook never locks anyone out. */
const SUBSCRIPTION_GRACE = "2 days";

export interface SubscriptionInfo {
  provider: "stripe" | "paddle";
  subscriptionId: string;
  customerId?: string | null;
  periodEnd: Date;
  status: string;
  cancelAtPeriodEnd: boolean;
}

export interface PaymentRow {
  id: string;
  ref: string;
  user_id: string | null;
  user_email: string;
  plan_id: string;
  interval: "month" | "year";
  provider: string;
  status: string;
  amount_cents: number;
  provider_ref: string | null;
  crypto_network: string | null;
  crypto_token: string | null;
  crypto_amount: string | null;
  crypto_units: string | null;
  crypto_address: string | null;
  crypto_start_block: string | null;
  tx_hash: string | null;
  checkout_url: string | null;
  manual_method: string | null;
  manual_reference: string | null;
  manual_note: string | null;
  admin_note: string | null;
  reviewed_at: Date | null;
  period_end: Date | null;
  expires_at: Date | null;
  paid_at: Date | null;
  refunded_cents: number;
  refunds: Record<string, number>;
  refunded_at: Date | null;
  affiliate_checked_at: Date | null;
  raw: Record<string, unknown>;
  created_at: Date;
  updated_at: Date;
}

const REF_ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ"; // no 0/O/1/I

export function newPaymentRef(): string {
  const bytes = randomBytes(6);
  return "JW-" + Array.from(bytes, (b) => REF_ALPHABET[b % REF_ALPHABET.length]).join("");
}

const intervalSql = (i: string) => (i === "year" ? "1 year" : "1 month");

export interface FulfillExtra {
  txHash?: string | null;
  providerRef?: string | null;
  subscription?: SubscriptionInfo;
  reviewedBy?: string | null;
  adminNote?: string | null;
  raw?: Record<string, unknown>;
}

/**
 * Marks a payment as paid and gives the user their plan. Safe to call many times
 * (webhook + return page + polling): only the first call changes anything.
 */
export async function fulfillPayment(paymentId: string, extra: FulfillExtra = {}): Promise<{ ok: boolean; already: boolean }> {
  return db().begin(async (sql) => {
    const [p] = await sql<PaymentRow[]>`select * from payments where id = ${paymentId} for update`;
    if (!p) return { ok: false, already: false };
    if (p.status === "paid") return { ok: true, already: true };

    let periodEnd: Date | null = null;
    if (p.user_id) {
      const [u] = await sql<{ id: string }[]>`select id from users where id = ${p.user_id} for update`;
      if (u) periodEnd = await grantPlan(sql, p, extra.subscription);
    }

    await sql`
      update payments set
        status = 'paid', paid_at = now(), updated_at = now(), period_end = ${periodEnd},
        tx_hash = coalesce(${extra.txHash ?? null}, tx_hash),
        provider_ref = coalesce(${extra.providerRef ?? null}, provider_ref),
        reviewed_by = coalesce(${extra.reviewedBy ?? null}, reviewed_by),
        reviewed_at = case when ${extra.reviewedBy ?? null}::uuid is null then reviewed_at else now() end,
        admin_note = coalesce(${extra.adminNote ?? null}, admin_note),
        raw = raw || ${sql.json((extra.raw ?? {}) as Parameters<typeof sql.json>[0])}
      where id = ${p.id}
    `;
    await recordCommission(sql, p.id);
    return { ok: true, already: false };
  });
}

async function grantPlan(sql: Tx, p: PaymentRow, sub?: SubscriptionInfo): Promise<Date> {
  if (sub) {
    await upsertSubscription(sql, p.user_id!, p.plan_id, p.interval, sub);
    const source = `${sub.provider}:${sub.subscriptionId}`;
    await sql`
      update users set plan_id = ${p.plan_id}, plan_interval = ${p.interval}, plan_source = ${source},
        plan_expires_at = ${sub.periodEnd}::timestamptz + ${SUBSCRIPTION_GRACE}::interval
      where id = ${p.user_id}
    `;
    return sub.periodEnd;
  }
  // One-off payment: buying the same plan again extends it; a different plan starts now.
  const [row] = await sql<{ plan_expires_at: Date }[]>`
    update users set
      plan_expires_at = (case when plan_id = ${p.plan_id} and plan_expires_at > now() then plan_expires_at else now() end)
                        + ${intervalSql(p.interval)}::interval,
      plan_id = ${p.plan_id}, plan_interval = ${p.interval}, plan_source = ${`payment:${p.id}`}
    where id = ${p.user_id}
    returning plan_expires_at
  `;
  return row.plan_expires_at;
}

async function upsertSubscription(sql: Tx, userId: string, planId: string, interval: string, s: SubscriptionInfo) {
  await sql`
    insert into subscriptions (user_id, provider, provider_subscription_id, provider_customer_id, plan_id, interval,
                               status, cancel_at_period_end, current_period_end)
    values (${userId}, ${s.provider}, ${s.subscriptionId}, ${s.customerId ?? null}, ${planId}, ${interval},
            ${s.status}, ${s.cancelAtPeriodEnd}, ${s.periodEnd})
    on conflict (provider, provider_subscription_id) do update set
      status = excluded.status, cancel_at_period_end = excluded.cancel_at_period_end,
      current_period_end = excluded.current_period_end,
      provider_customer_id = coalesce(excluded.provider_customer_id, subscriptions.provider_customer_id),
      updated_at = now()
  `;
}

interface SubRow {
  id: string;
  user_id: string;
  plan_id: string;
  interval: string;
  provider: string;
  provider_subscription_id: string;
}

/** A renewal charge on an existing subscription: record it and extend access. */
export async function recordRenewal(r: {
  provider: "stripe" | "paddle";
  subscriptionId: string;
  providerRef: string;
  amountCents: number;
  periodEnd: Date;
  raw?: Record<string, unknown>;
}): Promise<"recorded" | "duplicate" | "unknown_subscription"> {
  return db().begin(async (sql) => {
    const [s] = await sql<SubRow[]>`
      select id, user_id, plan_id, interval, provider, provider_subscription_id from subscriptions
      where provider = ${r.provider} and provider_subscription_id = ${r.subscriptionId} for update
    `;
    if (!s) return "unknown_subscription";
    const [u] = await sql<{ email: string }[]>`select email from users where id = ${s.user_id} for update`;
    if (!u) return "unknown_subscription";
    const inserted = await sql`
      insert into payments (ref, user_id, user_email, plan_id, interval, provider, status, amount_cents, provider_ref,
                            period_end, paid_at, raw)
      values (${newPaymentRef()}, ${s.user_id}, ${u.email}, ${s.plan_id}, ${s.interval}, ${r.provider}, 'paid',
              ${r.amountCents}, ${r.providerRef}, ${r.periodEnd}, now(),
              ${sql.json({ renewal: true, ...(r.raw ?? {}) } as Parameters<typeof sql.json>[0])})
      on conflict do nothing
      returning id
    `;
    if (inserted.length) await recordCommission(sql, inserted[0].id as string);
    await sql`
      update subscriptions set current_period_end = greatest(current_period_end, ${r.periodEnd}), status = 'active', updated_at = now()
      where id = ${s.id}
    `;
    const source = `${s.provider}:${s.provider_subscription_id}`;
    // Extend access if this subscription is what the user is on (or they've fallen back to Free).
    await sql`
      update users set plan_id = ${s.plan_id}, plan_interval = ${s.interval}, plan_source = ${source},
        plan_expires_at = greatest(coalesce(plan_expires_at, now()), ${r.periodEnd}::timestamptz + ${SUBSCRIPTION_GRACE}::interval)
      where id = ${s.user_id}
        and (plan_source = ${source} or plan_id = 'free' or plan_expires_at is null or plan_expires_at < now())
    `;
    return inserted.length ? "recorded" : "duplicate";
  });
}

/** A subscription changed at the provider (canceled, scheduled to cancel, period moved, past due). */
export async function syncSubscription(s: {
  provider: "stripe" | "paddle";
  subscriptionId: string;
  status: string;
  cancelAtPeriodEnd: boolean;
  periodEnd: Date | null;
}): Promise<boolean> {
  return db().begin(async (sql) => {
    const [row] = await sql<SubRow[]>`
      update subscriptions set status = ${s.status}, cancel_at_period_end = ${s.cancelAtPeriodEnd},
        current_period_end = coalesce(${s.periodEnd}, current_period_end), updated_at = now()
      where provider = ${s.provider} and provider_subscription_id = ${s.subscriptionId}
      returning id, user_id, plan_id, interval, provider, provider_subscription_id
    `;
    if (!row) return false;
    const source = `${s.provider}:${s.subscriptionId}`;
    if (s.status === "canceled") {
      // Ended (at period end, or immediately, e.g. after a refund): access stops now.
      await sql`
        update users set plan_expires_at = least(coalesce(plan_expires_at, now()), now())
        where id = ${row.user_id} and plan_source = ${source}
      `;
    } else if (s.periodEnd && (s.status === "active" || s.status === "trialing")) {
      await sql`
        update users set plan_expires_at = ${s.periodEnd}::timestamptz + ${SUBSCRIPTION_GRACE}::interval
        where id = ${row.user_id} and plan_source = ${source}
      `;
    }
    return true;
  });
}

/**
 * Records a refund or chargeback on a paid payment and takes back the affiliate's share of it.
 * `refundId` identifies the refund at the provider (e.g. "stripe:charge:ch_…", "paddle:adj_…"):
 * the same id sent again replaces its amount instead of adding to it, so retries can't double-count.
 * The payment's refunded total never exceeds what was paid. Plan access is not changed here.
 */
export async function recordRefund(
  paymentId: string,
  refundId: string,
  cents: number
): Promise<"recorded" | "not_paid" | "not_found"> {
  return db().begin(async (sql) => {
    const [p] = await sql<{ id: string; status: string; amount_cents: number; refunds: Record<string, number>; affiliate_checked_at: Date | null }[]>`
      select id, status, amount_cents, refunds, affiliate_checked_at from payments where id = ${paymentId} for update
    `;
    if (!p) return "not_found";
    if (p.status !== "paid") return "not_paid";
    const refunds = { ...(p.refunds ?? {}), [refundId]: Math.max(0, Math.round(cents)) };
    const total = Math.min(
      p.amount_cents,
      Object.values(refunds).reduce((n, v) => n + (Number.isFinite(v) ? Number(v) : 0), 0)
    );
    await sql`
      update payments set refunds = ${sql.json(refunds)}, refunded_cents = ${total},
        refunded_at = case when ${total} > 0 then coalesce(refunded_at, now()) else null end, updated_at = now()
      where id = ${p.id}
    `;
    // If the commission decision is still missing (a failed earlier attempt), make it first.
    if (!p.affiliate_checked_at) await recordCommission(sql, p.id);
    await reverseCommission(sql, p.id);
    return "recorded";
  });
}

/** Returns true if this webhook event is new (and records it), false if it was already handled. */
export async function claimEvent(provider: string, eventId: string): Promise<boolean> {
  const rows = await db()`
    insert into payment_events (provider, event_id) values (${provider}, ${eventId})
    on conflict do nothing returning event_id
  `;
  return rows.length > 0;
}

/** Forget an event so the provider's retry is processed again (call when handling failed). */
export async function releaseEvent(provider: string, eventId: string): Promise<void> {
  await db()`delete from payment_events where provider = ${provider} and event_id = ${eventId}`.catch(() => {});
}

/** Lazily mark unpaid orders past their deadline as expired. */
export async function expireStalePayments(): Promise<void> {
  await db()`
    update payments set status = 'expired', updated_at = now()
    where status = 'pending' and expires_at is not null and expires_at < now()
  `.catch((err) => console.error("[billing] expire failed", err));
}
