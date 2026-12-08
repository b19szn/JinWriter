import "server-only";
import { cache } from "react";
import { createHash } from "node:crypto";
import type { Sql, TransactionSql } from "postgres";
import { db } from "@/lib/db";
import {
  DEFAULT_PROGRAM,
  rateLabel,
  type AffiliateStatus,
  type CommissionStatus,
  type CommissionTerms,
  type PayoutStatus,
  type ProgramSettings,
} from "./shared";

// eslint-disable-next-line @typescript-eslint/no-empty-object-type
type Tx = TransactionSql<{}>;
// eslint-disable-next-line @typescript-eslint/no-empty-object-type
type SqlLike = Sql<{}> | Tx;

export const PROGRAM_KEY = "affiliate_program";
export const REF_COOKIE = "jw_ref";

// ── Program settings ────────────────────────────────────────────────────────

const int = (v: unknown, min: number, max: number, d: number) =>
  typeof v === "number" && Number.isFinite(v) ? Math.min(max, Math.max(min, Math.round(v))) : d;

export function normalizeTerms(raw: unknown, d: CommissionTerms = DEFAULT_PROGRAM.terms): CommissionTerms {
  const t = (raw ?? {}) as Record<string, unknown>;
  const type = t.type === "fixed" || t.type === "percent" ? t.type : d.type;
  return {
    type,
    value: int(t.value, 0, type === "percent" ? 10_000 : 1_000_000, d.value),
    recurring: t.recurring === "months" || t.recurring === "lifetime" || t.recurring === "once" ? t.recurring : d.recurring,
    months: int(t.months, 1, 120, d.months),
  };
}

export function normalizeProgram(raw: unknown): ProgramSettings {
  const r = (raw ?? {}) as Record<string, unknown>;
  const d = DEFAULT_PROGRAM;
  const methods = Array.isArray(r.payoutMethods)
    ? r.payoutMethods.filter((m): m is string => typeof m === "string" && !!m.trim()).map((m) => m.trim().slice(0, 40)).slice(0, 10)
    : d.payoutMethods;
  return {
    enabled: typeof r.enabled === "boolean" ? r.enabled : d.enabled,
    applicationsOpen: typeof r.applicationsOpen === "boolean" ? r.applicationsOpen : d.applicationsOpen,
    terms: normalizeTerms(r.terms),
    cookieDays: int(r.cookieDays, 1, 365, d.cookieDays),
    holdDays: int(r.holdDays, 0, 180, d.holdDays),
    autoApprove: typeof r.autoApprove === "boolean" ? r.autoApprove : d.autoApprove,
    minPayoutCents: int(r.minPayoutCents, 0, 100_000_00, d.minPayoutCents),
    payoutMethods: methods.length ? methods : d.payoutMethods,
    termsText: typeof r.termsText === "string" ? r.termsText.slice(0, 4000) : d.termsText,
  };
}

async function readProgram(sql: SqlLike): Promise<ProgramSettings> {
  const rows = await sql<{ value: unknown }[]>`select value from site_settings where key = ${PROGRAM_KEY}`;
  return normalizeProgram(rows[0]?.value);
}

export const getProgram = cache(async (): Promise<ProgramSettings> => {
  try {
    return await readProgram(db());
  } catch (err) {
    console.error("[affiliate] Could not read program settings", err);
    return DEFAULT_PROGRAM;
  }
});

// ── Affiliates ──────────────────────────────────────────────────────────────

export interface AffiliateRow {
  id: string;
  user_id: string;
  status: AffiliateStatus;
  custom_terms: boolean;
  commission_type: "percent" | "fixed";
  commission_value: number;
  recurring_mode: "once" | "months" | "lifetime";
  recurring_months: number;
  payout_method: string;
  payout_details: string;
  application_note: string;
  admin_note: string;
  approved_at: Date | null;
  created_at: Date;
}

export const customTerms = (a: AffiliateRow): CommissionTerms => ({
  type: a.commission_type,
  value: a.commission_value,
  recurring: a.recurring_mode,
  months: a.recurring_months,
});

export const effectiveTerms = (a: AffiliateRow, program: ProgramSettings): CommissionTerms =>
  a.custom_terms ? customTerms(a) : program.terms;

export const getAffiliateByUser = cache(async (userId: string): Promise<AffiliateRow | null> => {
  try {
    const rows = await db()<AffiliateRow[]>`select * from affiliates where user_id = ${userId}`;
    return rows[0] ?? null;
  } catch {
    return null;
  }
});

export async function getAffiliate(id: string): Promise<(AffiliateRow & { name: string; email: string }) | null> {
  const rows = await db()<(AffiliateRow & { name: string; email: string })[]>`
    select a.*, u.name, u.email from affiliates a join users u on u.id = a.user_id where a.id = ${id}
  `;
  return rows[0] ?? null;
}

/** Moves commissions whose hold has ended to "Ready", when the program approves automatically. */
export async function releaseMatured(): Promise<void> {
  try {
    const program = await getProgram();
    if (!program.autoApprove) return;
    await db()`
      update affiliate_commissions set status = 'approved', updated_at = now()
      where status = 'pending' and available_at <= now()
    `;
  } catch (err) {
    console.error("[affiliate] Could not release commissions", err);
  }
}

// ── Tracking ────────────────────────────────────────────────────────────────

/** A salted hash of IP + browser, so repeat clicks can be counted once without storing the IP. */
export function visitorId(ip: string, ua: string): string {
  const salt = process.env.APP_SECRET ?? process.env.DATABASE_URL ?? "jinwriter";
  return createHash("sha256").update(`${salt}|aff|${ip}|${ua}`).digest("base64url").slice(0, 32);
}

export const BOT_RE = /bot|crawl|spider|slurp|preview|facebookexternalhit|embedly|whatsapp|telegram|discord|curl|wget|python|headless/i;

/**
 * Called just before a new account is created: returns the affiliate (and link) whose tracking
 * cookie this visitor carries, so the credit is saved in the same insert as the account itself.
 * Returns null on any problem, so sign-up never fails because of tracking.
 */
export async function resolveReferral(linkId: string | undefined): Promise<{ affiliateId: string; linkId: string } | null> {
  if (!linkId || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(linkId)) return null;
  try {
    const program = await getProgram();
    if (!program.enabled) return null;
    // The link may have been turned off since the click; the visitor still came from this affiliate.
    const [row] = await db()<{ affiliate_id: string; link_id: string }[]>`
      select l.affiliate_id, l.id as link_id from affiliate_links l join affiliates a on a.id = l.affiliate_id
      where l.id = ${linkId} and a.status = 'active'
    `;
    return row ? { affiliateId: row.affiliate_id, linkId: row.link_id } : null;
  } catch (err) {
    console.error("[affiliate] Could not resolve referral cookie", linkId, err);
    return null;
  }
}

// ── Commissions ─────────────────────────────────────────────────────────────

interface PaymentAffRow {
  payment_id: string;
  status: string;
  user_id: string | null;
  amount_cents: number;
  paid_at: Date | null;
  refunded_cents: number;
  referred_by: string | null;
  referred_at: Date | null;
  aff: AffiliateRow | null;
}

/**
 * Records the commission for a paid payment, if the customer was referred by an active
 * affiliate and the terms cover this payment. Runs inside the payment's transaction (in a
 * savepoint), so it happens exactly once and can never block the payment itself.
 *
 * Every decision (commission or not) is stamped on the payment as affiliate_checked_at. If anything
 * fails, the stamp is rolled back with the savepoint and retryUncheckedPayments() tries again later,
 * so a referred sale can't be lost to a temporary error.
 */
export async function recordCommission(sql: Tx, paymentId: string): Promise<void> {
  try {
    await sql.savepoint(async (sp) => {
      const [r] = await sp<PaymentAffRow[]>`
        select p.id as payment_id, p.status, p.user_id, p.amount_cents, p.paid_at, p.refunded_cents, u.referred_by, u.referred_at,
               case when a.id is null then null else row_to_json(a.*) end as aff
        from payments p
        left join users u on u.id = p.user_id
        left join affiliates a on a.id = u.referred_by
        where p.id = ${paymentId}
      `;
      if (!r || r.status !== "paid") return; // not paid (yet): nothing to decide
      await decideCommission(sp, r);
      // Recorded late (by the retry) on a payment that has since been refunded: take that part back too.
      if (r.refunded_cents > 0) await reverseCommission(sp, r.payment_id);
      await sp`update payments set affiliate_checked_at = now() where id = ${paymentId}`;
    });
  } catch (err) {
    console.error("[affiliate] Could not record commission for payment (will retry)", paymentId, err);
  }
}

async function decideCommission(sp: SqlLike, r: PaymentAffRow): Promise<void> {
  const aff = r.aff;
  if (!aff || !r.user_id || r.amount_cents <= 0) return;
  if (aff.status !== "active" || aff.user_id === r.user_id) return;
  const paidAt = r.paid_at ? new Date(r.paid_at) : new Date();
  // Only payments made after the customer was credited to this affiliate count.
  if (r.referred_at && paidAt.getTime() < new Date(r.referred_at).getTime() - 60_000) return;

  const program = await readProgram(sp);
  if (!program.enabled) return;
  const terms = effectiveTerms(aff, program);

  if (terms.recurring === "once") {
    const prior = await sp`
      select 1 from affiliate_commissions
      where affiliate_id = ${aff.id} and referred_user_id = ${r.user_id} and kind = 'sale' and status <> 'rejected' limit 1
    `;
    if (prior.length) return;
  } else if (terms.recurring === "months" && r.referred_at) {
    const until = new Date(r.referred_at);
    until.setUTCMonth(until.getUTCMonth() + terms.months);
    if (until < paidAt) return;
  }

  const amount = commissionFor(terms, r.amount_cents);
  if (amount <= 0) return;

  await sp`
    insert into affiliate_commissions (affiliate_id, payment_id, referred_user_id, kind, amount_cents, sale_cents,
                                       rate_label, status, available_at)
    values (${aff.id}, ${r.payment_id}, ${r.user_id}, 'sale', ${amount}, ${r.amount_cents}, ${rateLabel(terms)},
            'pending', now() + make_interval(days => ${program.holdDays}))
    on conflict (payment_id) do nothing
  `;
}

/** The affiliate's share of a sale, in cents. Half a cent rounds in the affiliate's favour. */
export function commissionFor(terms: CommissionTerms, saleCents: number): number {
  if (saleCents <= 0) return 0;
  return terms.type === "percent" ? Math.round((saleCents * terms.value) / 10_000) : Math.min(terms.value, saleCents);
}

/**
 * Safety net: paid payments whose commission decision never got saved (e.g. the database hiccuped
 * mid-payment) are decided now. Cheap when there's nothing to do; runs on affiliate and admin pages.
 */
export async function retryUncheckedPayments(limit = 50): Promise<void> {
  try {
    const ids = await db()<{ id: string }[]>`
      select id from payments where status = 'paid' and affiliate_checked_at is null
      order by paid_at nulls first limit ${limit}
    `;
    for (const { id } of ids) {
      await db().begin(async (sql) => {
        // Skip a payment another request is completing right now; it records its own commission.
        const [p] = await sql`select id from payments where id = ${id} and affiliate_checked_at is null for update skip locked`;
        if (p) await recordCommission(sql, id);
      });
    }
  } catch (err) {
    console.error("[affiliate] Could not retry unchecked payments", err);
  }
}

/** Keeps commissions up to date: records any missed ones, then releases those past their hold. */
export async function syncCommissions(): Promise<void> {
  await retryUncheckedPayments();
  await releaseMatured();
}

/**
 * Takes back the commission on a (partly) refunded or charged-back payment, in proportion to the
 * amount refunded. Safe to call again with a bigger refund: only the difference is taken back.
 * - Not yet paid out and fully refunded: the commission is rejected.
 * - Otherwise: a deduction is added, which comes out of the affiliate's next payout.
 */
export async function reverseCommission(sql: Tx, paymentId: string): Promise<void> {
  const [c] = await sql<{
    id: string;
    affiliate_id: string;
    amount_cents: number;
    sale_cents: number | null;
    reversed_cents: number;
    status: CommissionStatus;
    payout_id: string | null;
    refunded_cents: number;
    ref: string;
  }[]>`
    select c.id, c.affiliate_id, c.amount_cents, c.sale_cents, c.reversed_cents, c.status, c.payout_id, p.refunded_cents, p.ref
    from affiliate_commissions c join payments p on p.id = c.payment_id
    where c.payment_id = ${paymentId} and c.kind = 'sale'
    for update of c
  `;
  if (!c || c.status === "rejected" || c.amount_cents <= 0) return;
  const sale = c.sale_cents && c.sale_cents > 0 ? c.sale_cents : c.amount_cents;
  const refunded = Math.min(Math.max(c.refunded_cents, 0), sale);
  const target = refunded >= sale ? c.amount_cents : Math.round((c.amount_cents * refunded) / sale);
  const delta = target - c.reversed_cents;
  if (delta <= 0) return;

  const fullyRefunded = target >= c.amount_cents;
  const untouched = (c.status === "pending" || c.status === "approved") && !c.payout_id && c.reversed_cents === 0;
  if (fullyRefunded && untouched) {
    await sql`
      update affiliate_commissions set status = 'rejected', reversed_cents = ${target}, updated_at = now(),
        note = ${`Refunded (${c.ref})`}
      where id = ${c.id}
    `;
    return;
  }
  await sql`update affiliate_commissions set reversed_cents = ${target}, updated_at = now() where id = ${c.id}`;
  await sql`
    insert into affiliate_commissions (affiliate_id, kind, amount_cents, status, note)
    values (${c.affiliate_id}, 'adjustment', ${-delta}, 'approved',
            ${`${fullyRefunded ? "Refund" : "Partial refund"} of sale ${c.ref}`})
  `;
}

// ── Stats and lists ─────────────────────────────────────────────────────────

export interface AffiliateStats {
  clicks: number;
  clicks30: number;
  signups: number;
  signups30: number;
  customers: number;
  /** What customers you referred paid (after refunds), on sales that earned you commission. */
  salesCents: number;
  sales30Cents: number;
  salesCount: number;
  pendingCents: number;
  balanceCents: number; // approved, not yet in a payout (deductions included)
  requestedCents: number; // in an open payout request
  paidCents: number;
  earnedCents: number; // everything not rejected, after refund deductions
  earned30Cents: number;
}

export async function getAffiliateStats(affiliateId: string): Promise<AffiliateStats> {
  const [row] = await db()<AffiliateStats[]>`
    with sales as (
      select c.referred_user_id, c.created_at,
             greatest(coalesce(c.sale_cents, 0) - least(coalesce(p.refunded_cents, 0), coalesce(c.sale_cents, 0)), 0) as net
      from affiliate_commissions c left join payments p on p.id = c.payment_id
      where c.affiliate_id = ${affiliateId} and c.kind = 'sale' and c.status <> 'rejected'
    )
    select
      (select count(*)::int from affiliate_clicks where affiliate_id = ${affiliateId}) as clicks,
      (select count(*)::int from affiliate_clicks where affiliate_id = ${affiliateId} and created_at > now() - interval '30 days') as "clicks30",
      (select count(*)::int from users where referred_by = ${affiliateId}) as signups,
      (select count(*)::int from users where referred_by = ${affiliateId} and referred_at > now() - interval '30 days') as "signups30",
      (select count(distinct referred_user_id)::int from sales) as customers,
      (select count(*)::int from sales) as "salesCount",
      coalesce((select sum(net) from sales), 0)::int as "salesCents",
      coalesce((select sum(net) from sales where created_at > now() - interval '30 days'), 0)::int as "sales30Cents",
      coalesce((select sum(amount_cents) from affiliate_commissions where affiliate_id = ${affiliateId} and status = 'pending'), 0)::int as "pendingCents",
      coalesce((select sum(amount_cents) from affiliate_commissions where affiliate_id = ${affiliateId} and status = 'approved' and payout_id is null), 0)::int as "balanceCents",
      coalesce((select sum(c.amount_cents) from affiliate_commissions c join affiliate_payouts p on p.id = c.payout_id
                where c.affiliate_id = ${affiliateId} and p.status = 'requested'), 0)::int as "requestedCents",
      coalesce((select sum(amount_cents) from affiliate_commissions where affiliate_id = ${affiliateId} and status = 'paid'), 0)::int as "paidCents",
      coalesce((select sum(amount_cents) from affiliate_commissions where affiliate_id = ${affiliateId} and status <> 'rejected'), 0)::int as "earnedCents",
      coalesce((select sum(amount_cents) from affiliate_commissions where affiliate_id = ${affiliateId} and status <> 'rejected'
                and created_at > now() - interval '30 days'), 0)::int as "earned30Cents"
  `;
  return row;
}

export interface LinkRow {
  id: string;
  code: string;
  label: string;
  destination: string;
  active: boolean;
  created_at: Date;
  clicks: number;
  signups: number;
  customers: number;
  sales_cents: number;
  earned_cents: number;
}

export async function listLinks(affiliateId: string): Promise<LinkRow[]> {
  return db()<LinkRow[]>`
    select l.id, l.code, l.label, l.destination, l.active, l.created_at,
      (select count(*)::int from affiliate_clicks c where c.link_id = l.id) as clicks,
      (select count(*)::int from users u where u.referred_link_id = l.id and u.referred_by = ${affiliateId}) as signups,
      (select count(distinct c.referred_user_id)::int from affiliate_commissions c join users u on u.id = c.referred_user_id
        where u.referred_link_id = l.id and c.affiliate_id = ${affiliateId} and c.kind = 'sale' and c.status <> 'rejected') as customers,
      coalesce((select sum(greatest(coalesce(c.sale_cents, 0) - least(coalesce(p.refunded_cents, 0), coalesce(c.sale_cents, 0)), 0))
        from affiliate_commissions c join users u on u.id = c.referred_user_id left join payments p on p.id = c.payment_id
        where u.referred_link_id = l.id and c.affiliate_id = ${affiliateId} and c.kind = 'sale' and c.status <> 'rejected'), 0)::int as sales_cents,
      coalesce((select sum(c.amount_cents - c.reversed_cents) from affiliate_commissions c join users u on u.id = c.referred_user_id
        where u.referred_link_id = l.id and c.affiliate_id = ${affiliateId} and c.kind = 'sale' and c.status <> 'rejected'), 0)::int as earned_cents
    from affiliate_links l where l.affiliate_id = ${affiliateId}
    order by l.created_at
  `;
}

export interface ReferralRow {
  id: string;
  email: string;
  referred_at: Date | null;
  link_code: string | null;
  plan_id: string;
  paid_plan: boolean;
  sales_cents: number;
  earned_cents: number;
}

export async function listReferrals(affiliateId: string, page = 1, pageSize = 25): Promise<{ rows: ReferralRow[]; total: number }> {
  const [rows, [{ total }]] = await Promise.all([
    db()<ReferralRow[]>`
      select u.id, u.email, u.referred_at, l.code as link_code, u.plan_id,
        (u.plan_id <> 'free' and (u.plan_expires_at is null or u.plan_expires_at > now())) as paid_plan,
        coalesce((select sum(greatest(coalesce(c.sale_cents, 0) - least(coalesce(p.refunded_cents, 0), coalesce(c.sale_cents, 0)), 0))
          from affiliate_commissions c left join payments p on p.id = c.payment_id
          where c.referred_user_id = u.id and c.affiliate_id = ${affiliateId} and c.kind = 'sale' and c.status <> 'rejected'), 0)::int as sales_cents,
        coalesce((select sum(c.amount_cents - c.reversed_cents) from affiliate_commissions c where c.referred_user_id = u.id and c.affiliate_id = ${affiliateId} and c.kind = 'sale' and c.status <> 'rejected'), 0)::int as earned_cents
      from users u left join affiliate_links l on l.id = u.referred_link_id
      where u.referred_by = ${affiliateId}
      order by u.referred_at desc nulls last
      limit ${pageSize} offset ${(page - 1) * pageSize}
    `,
    db()<{ total: number }[]>`select count(*)::int as total from users where referred_by = ${affiliateId}`,
  ]);
  return { rows, total };
}

export interface CommissionRow {
  id: string;
  kind: "sale" | "adjustment";
  amount_cents: number;
  sale_cents: number | null;
  rate_label: string;
  status: CommissionStatus;
  available_at: Date;
  note: string;
  created_at: Date;
  payout_id: string | null;
  payout_status: PayoutStatus | null;
  customer_email: string | null;
  plan_id: string | null;
  payment_ref: string | null;
  renewal: boolean;
  reversed_cents: number;
  refunded_cents: number;
}

export async function listCommissions(
  affiliateId: string,
  opts: { page?: number; pageSize?: number; status?: CommissionStatus } = {}
): Promise<{ rows: CommissionRow[]; total: number }> {
  const page = opts.page ?? 1;
  const pageSize = opts.pageSize ?? 25;
  const status = opts.status ?? null;
  const [rows, [{ total }]] = await Promise.all([
    db()<CommissionRow[]>`
      select c.id, c.kind, c.amount_cents, c.sale_cents, c.rate_label, c.status, c.available_at, c.note, c.created_at,
             c.payout_id, po.status as payout_status, u.email as customer_email, p.plan_id, p.ref as payment_ref,
             coalesce((p.raw->>'renewal')::boolean, false) as renewal, c.reversed_cents, coalesce(p.refunded_cents, 0)::int as refunded_cents
      from affiliate_commissions c
      left join users u on u.id = c.referred_user_id
      left join payments p on p.id = c.payment_id
      left join affiliate_payouts po on po.id = c.payout_id
      where c.affiliate_id = ${affiliateId} and (${status}::text is null or c.status = ${status})
      order by c.created_at desc
      limit ${pageSize} offset ${(page - 1) * pageSize}
    `,
    db()<{ total: number }[]>`
      select count(*)::int as total from affiliate_commissions
      where affiliate_id = ${affiliateId} and (${status}::text is null or status = ${status})
    `,
  ]);
  return { rows, total };
}

export interface PayoutRow {
  id: string;
  amount_cents: number;
  status: PayoutStatus;
  method: string;
  details: string;
  reference: string;
  admin_note: string;
  requested_at: Date;
  processed_at: Date | null;
  commissions: number;
}

export async function listPayouts(affiliateId: string, limit = 50): Promise<PayoutRow[]> {
  return db()<PayoutRow[]>`
    select p.*, (select count(*)::int from affiliate_commissions c where c.payout_id = p.id) as commissions
    from affiliate_payouts p where p.affiliate_id = ${affiliateId}
    order by p.requested_at desc limit ${limit}
  `;
}

export interface DailyActivity {
  day: string;
  clicks: number;
  signups: number;
  sales_cents: number;
  earned_cents: number;
}

/** Daily clicks, sign-ups, sales and earnings for the last `days` days (UTC), oldest first. */
export async function getDailyActivity(affiliateId: string, days = 30): Promise<DailyActivity[]> {
  return db()<DailyActivity[]>`
    select to_char(d.t at time zone 'utc', 'YYYY-MM-DD') as day,
      (select count(*)::int from affiliate_clicks c where c.affiliate_id = ${affiliateId}
         and c.created_at >= d.t and c.created_at < d.t + interval '1 day') as clicks,
      (select count(*)::int from users u where u.referred_by = ${affiliateId}
         and u.referred_at >= d.t and u.referred_at < d.t + interval '1 day') as signups,
      coalesce((select sum(greatest(coalesce(c.sale_cents, 0) - least(coalesce(p.refunded_cents, 0), coalesce(c.sale_cents, 0)), 0))
         from affiliate_commissions c left join payments p on p.id = c.payment_id
         where c.affiliate_id = ${affiliateId} and c.kind = 'sale' and c.status <> 'rejected'
           and c.created_at >= d.t and c.created_at < d.t + interval '1 day'), 0)::int as sales_cents,
      coalesce((select sum(greatest(c.amount_cents - c.reversed_cents, 0)) from affiliate_commissions c where c.affiliate_id = ${affiliateId}
         and c.kind = 'sale' and c.status <> 'rejected' and c.created_at >= d.t and c.created_at < d.t + interval '1 day'), 0)::int as earned_cents
    -- Each day starts at UTC midnight, whatever the database session's time zone is.
    from (select g at time zone 'utc' as t
          from generate_series(((now() at time zone 'utc')::date - ${days - 1}::int)::timestamp, (now() at time zone 'utc')::date::timestamp, interval '1 day') g) d
    order by d.t
  `;
}

// ── Admin overview ──────────────────────────────────────────────────────────

export interface AdminAffiliateRow {
  id: string;
  user_id: string;
  name: string;
  email: string;
  status: AffiliateStatus;
  custom_terms: boolean;
  commission_type: "percent" | "fixed";
  commission_value: number;
  recurring_mode: "once" | "months" | "lifetime";
  recurring_months: number;
  created_at: Date;
  clicks: number;
  signups: number;
  customers: number;
  sales_cents: number;
  earned_cents: number;
  balance_cents: number;
  requested_cents: number;
}

export async function listAffiliatesAdmin(opts: { status?: AffiliateStatus | null; q?: string }): Promise<AdminAffiliateRow[]> {
  const status = opts.status ?? null;
  const q = opts.q ? `%${opts.q.replace(/[\\%_]/g, (c) => `\\${c}`)}%` : null;
  return db()<AdminAffiliateRow[]>`
    select a.id, a.user_id, u.name, u.email, a.status, a.custom_terms, a.commission_type, a.commission_value,
      a.recurring_mode, a.recurring_months, a.created_at,
      (select count(*)::int from affiliate_clicks c where c.affiliate_id = a.id) as clicks,
      (select count(*)::int from users r where r.referred_by = a.id) as signups,
      (select count(distinct referred_user_id)::int from affiliate_commissions c where c.affiliate_id = a.id and c.kind = 'sale' and c.status <> 'rejected') as customers,
      coalesce((select sum(sale_cents) from affiliate_commissions c where c.affiliate_id = a.id and c.kind = 'sale' and c.status <> 'rejected'), 0)::int as sales_cents,
      coalesce((select sum(amount_cents) from affiliate_commissions c where c.affiliate_id = a.id and c.status <> 'rejected'), 0)::int as earned_cents,
      coalesce((select sum(amount_cents) from affiliate_commissions c where c.affiliate_id = a.id and c.status = 'approved' and c.payout_id is null), 0)::int as balance_cents,
      coalesce((select sum(p.amount_cents) from affiliate_payouts p where p.affiliate_id = a.id and p.status = 'requested'), 0)::int as requested_cents
    from affiliates a join users u on u.id = a.user_id
    where (${status}::text is null or a.status = ${status})
      and (${q}::text is null or u.email ilike ${q} or u.name ilike ${q})
    order by case a.status when 'pending' then 0 when 'active' then 1 else 2 end, a.created_at desc
  `;
}

export interface ProgramTotals {
  affiliates: number;
  applications: number;
  clicks30: number;
  signups30: number;
  sales30Cents: number;
  commission30Cents: number;
  owedCents: number; // pending + approved, not paid
  awaitingApproval: number; // past hold but not approved (manual mode)
  payoutRequests: number;
  payoutRequestedCents: number;
}

export async function getProgramTotals(): Promise<ProgramTotals> {
  const [row] = await db()<ProgramTotals[]>`
    select
      (select count(*)::int from affiliates where status = 'active') as affiliates,
      (select count(*)::int from affiliates where status = 'pending') as applications,
      (select count(*)::int from affiliate_clicks where created_at > now() - interval '30 days') as "clicks30",
      (select count(*)::int from users where referred_by is not null and referred_at > now() - interval '30 days') as "signups30",
      coalesce((select sum(sale_cents) from affiliate_commissions where kind = 'sale' and status <> 'rejected' and created_at > now() - interval '30 days'), 0)::int as "sales30Cents",
      coalesce((select sum(amount_cents) from affiliate_commissions where status <> 'rejected' and created_at > now() - interval '30 days'), 0)::int as "commission30Cents",
      coalesce((select sum(amount_cents) from affiliate_commissions where status in ('pending', 'approved')), 0)::int as "owedCents",
      (select count(*)::int from affiliate_commissions where status = 'pending' and available_at <= now()) as "awaitingApproval",
      (select count(*)::int from affiliate_payouts where status = 'requested') as "payoutRequests",
      coalesce((select sum(amount_cents) from affiliate_payouts where status = 'requested'), 0)::int as "payoutRequestedCents"
  `;
  return row;
}

/** Badge count for the admin sidebar: applications + payout requests. */
export async function countAffiliateTodo(): Promise<number> {
  try {
    const [r] = await db()<{ n: number }[]>`
      select ((select count(*) from affiliates where status = 'pending') + (select count(*) from affiliate_payouts where status = 'requested'))::int as n
    `;
    return r.n;
  } catch {
    return 0;
  }
}

export interface PayoutQueueRow extends PayoutRow {
  affiliate_id: string;
  name: string;
  email: string;
}

export async function listPayoutQueue(status: PayoutStatus | null, limit = 100): Promise<PayoutQueueRow[]> {
  return db()<PayoutQueueRow[]>`
    select p.*, u.name, u.email,
      (select count(*)::int from affiliate_commissions c where c.payout_id = p.id) as commissions
    from affiliate_payouts p join affiliates a on a.id = p.affiliate_id join users u on u.id = a.user_id
    where (${status}::text is null or p.status = ${status})
    order by case p.status when 'requested' then 0 else 1 end, p.requested_at desc
    limit ${limit}
  `;
}

// ── Management helpers (used by both affiliate and admin actions) ───────────

const CODE_CHARS = "abcdefghjkmnpqrstuvwxyz23456789";
export const randomCode = (len = 7) => {
  const bytes = new Uint8Array(len);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => CODE_CHARS[b % CODE_CHARS.length]).join("");
};

/** Gives an affiliate their first link if they have none, named after them when that code is free. */
export async function ensureDefaultLink(sql: SqlLike, affiliateId: string, name: string): Promise<void> {
  const [{ n }] = await sql<{ n: number }[]>`select count(*)::int as n from affiliate_links where affiliate_id = ${affiliateId}`;
  if (n > 0) return;
  const base = name
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "")
    .slice(0, 16);
  const candidates = [base.length >= 3 ? base : "", base.length >= 3 ? `${base}${randomCode(3)}` : "", randomCode(8)].filter(Boolean);
  for (const code of candidates) {
    const rows = await sql`
      insert into affiliate_links (affiliate_id, code, label) values (${affiliateId}, ${code}, 'Main link')
      on conflict (code) do nothing returning id
    `;
    if (rows.length) return;
  }
}

/** Puts every "Ready" commission into a new payout. Returns null if there's nothing to pay. */
export async function createPayout(
  sql: Tx,
  affiliate: Pick<AffiliateRow, "id" | "payout_method" | "payout_details">,
  opts: { status: "requested" | "paid"; reference?: string; note?: string; adminId?: string | null }
): Promise<{ id: string; amount: number } | null> {
  await sql`select id from affiliates where id = ${affiliate.id} for update`;
  const paid = opts.status === "paid";
  const [p] = await sql<{ id: string }[]>`
    insert into affiliate_payouts (affiliate_id, amount_cents, status, method, details, reference, admin_note, processed_at, processed_by)
    values (${affiliate.id}, 0, ${opts.status}, ${affiliate.payout_method}, ${affiliate.payout_details},
            ${opts.reference ?? ""}, ${opts.note ?? ""}, ${paid ? new Date() : null}, ${opts.adminId ?? null})
    returning id
  `;
  // Claim the commissions first and total what was actually claimed, so the amount always matches.
  const claimed = await sql<{ amount_cents: number }[]>`
    update affiliate_commissions set payout_id = ${p.id}, updated_at = now(), status = ${paid ? "paid" : "approved"}
    where affiliate_id = ${affiliate.id} and status = 'approved' and payout_id is null
    returning amount_cents
  `;
  const total = claimed.reduce((n, c) => n + c.amount_cents, 0);
  if (total <= 0) {
    // Nothing (or only deductions) to pay: undo.
    await sql`update affiliate_commissions set payout_id = null, status = 'approved' where payout_id = ${p.id}`;
    await sql`delete from affiliate_payouts where id = ${p.id}`;
    return null;
  }
  await sql`update affiliate_payouts set amount_cents = ${total} where id = ${p.id}`;
  return { id: p.id, amount: total };
}
