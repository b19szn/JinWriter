import "server-only";
import { cache } from "react";
import { db } from "@/lib/db";
import { getPlans } from "./plans";
import { FALLBACK_FREE_PLAN, type BillingInterval, type Plan, type UsageKind } from "./shared";

export interface ActiveSubscription {
  id: string;
  provider: "stripe" | "paddle";
  provider_subscription_id: string;
  plan_id: string;
  interval: BillingInterval;
  status: string;
  cancel_at_period_end: boolean;
  current_period_end: Date | null;
}

export interface Entitlement {
  plan: Plan;
  /** True when the user is on a paid plan that hasn't run out. */
  paid: boolean;
  expiresAt: Date | null;
  interval: BillingInterval | null;
  source: string | null;
  /** The auto-renewing subscription the plan comes from, if any. */
  subscription: ActiveSubscription | null;
}

interface UserPlanRow {
  plan_id: string;
  plan_expires_at: Date | null;
  plan_interval: BillingInterval | null;
  plan_source: string | null;
}

/** The plan a user can use right now. Expired paid plans count as Free. */
export const getEntitlement = cache(async (userId: string): Promise<Entitlement> => {
  const plans = await getPlans();
  const free = plans.find((p) => p.id === "free") ?? FALLBACK_FREE_PLAN;
  try {
    const [u] = await db()<UserPlanRow[]>`
      select plan_id, plan_expires_at, plan_interval, plan_source from users where id = ${userId}
    `;
    const subs = await db()<ActiveSubscription[]>`
      select id, provider, provider_subscription_id, plan_id, interval, status, cancel_at_period_end, current_period_end
      from subscriptions
      where user_id = ${userId} and status in ('active', 'trialing', 'past_due')
      order by updated_at desc limit 1
    `;
    const subscription = subs[0] ?? null;
    const plan = u ? plans.find((p) => p.id === u.plan_id) : undefined;
    const live = Boolean(u && plan && u.plan_id !== "free" && (!u.plan_expires_at || u.plan_expires_at > new Date()));
    if (!u || !plan || !live) return { plan: free, paid: false, expiresAt: null, interval: null, source: null, subscription };
    return {
      plan,
      paid: true,
      expiresAt: u.plan_expires_at,
      interval: u.plan_interval,
      source: u.plan_source,
      subscription,
    };
  } catch (err) {
    console.error("[billing] Could not read the user's plan", err);
    return { plan: free, paid: false, expiresAt: null, interval: null, source: null, subscription: null };
  }
});

export const limitFor = (plan: Plan, kind: UsageKind) =>
  kind === "humanize" ? plan.humanize_per_day : kind === "write" ? plan.writes_per_day : plan.scans_per_day;

export interface UsageToday {
  humanize: number;
  scan: number;
  write: number;
}

export async function getUsageToday(userId: string): Promise<UsageToday> {
  try {
    const rows = await db()<{ kind: UsageKind; count: number }[]>`
      select kind, count from usage_daily where user_id = ${userId} and day = (now() at time zone 'utc')::date
    `;
    const out: UsageToday = { humanize: 0, scan: 0, write: 0 };
    for (const r of rows) if (r.kind in out) out[r.kind] = r.count;
    return out;
  } catch {
    return { humanize: 0, scan: 0, write: 0 };
  }
}
