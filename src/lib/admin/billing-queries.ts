import "server-only";
import { db } from "@/lib/db";
import { likePattern } from "./queries";
import { expireStalePayments, type PaymentRow } from "@/lib/billing/fulfill";
import { PAYMENT_STATUSES, PROVIDERS, type PaymentStatus, type ProviderId } from "@/lib/billing/shared";

export interface PaymentListRow {
  id: string;
  ref: string;
  user_id: string | null;
  user_email: string;
  user_name: string | null;
  plan_id: string;
  plan_name: string | null;
  interval: string;
  provider: ProviderId;
  status: PaymentStatus;
  amount_cents: number;
  crypto_network: string | null;
  crypto_token: string | null;
  crypto_amount: string | null;
  manual_method: string | null;
  renewal: boolean;
  created_at: Date;
  paid_at: Date | null;
}

export async function listPayments(o: {
  status?: string;
  provider?: string;
  q?: string;
  userId?: string;
  page?: number;
  pageSize?: number;
}): Promise<{ rows: PaymentListRow[]; total: number }> {
  await expireStalePayments();
  const status = (PAYMENT_STATUSES as string[]).includes(o.status ?? "") ? o.status! : null;
  const provider = (PROVIDERS as string[]).includes(o.provider ?? "") ? o.provider! : null;
  const q = (o.q ?? "").trim();
  const pageSize = o.pageSize ?? 25;
  const offset = ((o.page ?? 1) - 1) * pageSize;
  const sql = db();
  const rows = await sql<(PaymentListRow & { total: number })[]>`
    select p.id, p.ref, p.user_id, p.user_email, u.name as user_name, p.plan_id, pl.name as plan_name, p.interval,
           p.provider, p.status, p.amount_cents, p.crypto_network, p.crypto_token, p.crypto_amount, p.manual_method,
           (p.raw->>'renewal') is not null as renewal, p.created_at, p.paid_at,
           count(*) over()::int as total
    from payments p
    left join users u on u.id = p.user_id
    left join plans pl on pl.id = p.plan_id
    where true
      ${status ? sql`and p.status = ${status}` : sql``}
      ${provider ? sql`and p.provider = ${provider}` : sql``}
      ${o.userId ? sql`and p.user_id = ${o.userId}` : sql``}
      ${q ? sql`and (p.user_email ilike ${likePattern(q)} or p.ref ilike ${likePattern(q)} or p.tx_hash ilike ${likePattern(q)}
                     or p.manual_reference ilike ${likePattern(q)} or p.provider_ref ilike ${likePattern(q)})` : sql``}
    order by p.created_at desc
    limit ${pageSize} offset ${offset}
  `;
  return { rows, total: rows[0]?.total ?? 0 };
}

export async function getPaymentCounts(): Promise<Record<PaymentStatus | "all", number>> {
  const rows = await db()<{ status: PaymentStatus; n: number }[]>`select status, count(*)::int as n from payments group by status`;
  const out = { all: 0, pending: 0, review: 0, paid: 0, failed: 0, expired: 0, canceled: 0 } as Record<PaymentStatus | "all", number>;
  for (const r of rows) {
    out[r.status] = r.n;
    out.all += r.n;
  }
  return out;
}

export interface BillingStats {
  revenue30: number;
  revenuePrev30: number;
  paid30: number;
  awaitingReview: number;
  payingUsers: number;
  activeSubscriptions: number;
}

export async function getBillingStats(): Promise<BillingStats> {
  const [r] = await db()<BillingStats[]>`
    select
      coalesce(sum(amount_cents) filter (where status = 'paid' and paid_at > now() - interval '30 days'), 0)::int as "revenue30",
      coalesce(sum(amount_cents) filter (where status = 'paid' and paid_at <= now() - interval '30 days'
                                          and paid_at > now() - interval '60 days'), 0)::int as "revenuePrev30",
      count(*) filter (where status = 'paid' and paid_at > now() - interval '30 days')::int as "paid30",
      count(*) filter (where status = 'review')::int as "awaitingReview",
      (select count(*)::int from users where plan_id <> 'free' and (plan_expires_at is null or plan_expires_at > now())) as "payingUsers",
      (select count(*)::int from subscriptions where status in ('active', 'trialing', 'past_due')) as "activeSubscriptions"
    from payments
  `;
  return r;
}

export async function countAwaitingReview(): Promise<number> {
  try {
    const [r] = await db()<{ n: number }[]>`select count(*)::int as n from payments where status = 'review'`;
    return r.n;
  } catch {
    return 0;
  }
}

export interface PaymentDetail extends PaymentRow {
  user_name: string | null;
  plan_name: string | null;
  reviewer_email: string | null;
}

export async function getPaymentDetail(id: string): Promise<PaymentDetail | null> {
  const rows = await db()<PaymentDetail[]>`
    select p.*, u.name as user_name, pl.name as plan_name, r.email as reviewer_email
    from payments p
    left join users u on u.id = p.user_id
    left join plans pl on pl.id = p.plan_id
    left join users r on r.id = p.reviewed_by
    where p.id = ${id}
  `;
  return rows[0] ?? null;
}

export interface SubscriptionRow {
  id: string;
  provider: "stripe" | "paddle";
  provider_subscription_id: string;
  plan_id: string;
  interval: string;
  status: string;
  cancel_at_period_end: boolean;
  current_period_end: Date | null;
  created_at: Date;
}

export async function getUserSubscriptions(userId: string): Promise<SubscriptionRow[]> {
  return db()<SubscriptionRow[]>`
    select id, provider, provider_subscription_id, plan_id, interval, status, cancel_at_period_end, current_period_end, created_at
    from subscriptions where user_id = ${userId} order by created_at desc limit 10
  `;
}

export interface UserPlanInfo {
  plan_id: string;
  plan_expires_at: Date | null;
  plan_interval: string | null;
  plan_source: string | null;
}

export async function getUserPlanInfo(userId: string): Promise<UserPlanInfo | null> {
  const rows = await db()<UserPlanInfo[]>`select plan_id, plan_expires_at, plan_interval, plan_source from users where id = ${userId}`;
  return rows[0] ?? null;
}
