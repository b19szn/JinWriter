import DashboardHome, { type DashboardData } from "@/components/dashboard/DashboardHome";
import { requireUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { getEntitlement, getUsageToday } from "@/lib/billing/entitlements";
import { getPlans } from "@/lib/billing/plans";
import { getAffiliateByUser, getProgram } from "@/lib/affiliate/server";

export const metadata = { title: "Dashboard" };

const DAYS = 14;

export default async function DashboardPage() {
  const user = await requireUser();
  const [ent, today, plans, history, totals, aff, program] = await Promise.all([
    getEntitlement(user.id),
    getUsageToday(user.id),
    getPlans(),
    // One row per UTC day for the last two weeks, zero-filled, so the chart has no gaps.
    db()<{ day: string; humanize: number; scan: number; write: number }[]>`
      select to_char(d, 'YYYY-MM-DD') as day,
             coalesce(sum(u.count) filter (where u.kind = 'humanize'), 0)::int as humanize,
             coalesce(sum(u.count) filter (where u.kind = 'scan'), 0)::int     as scan,
             coalesce(sum(u.count) filter (where u.kind = 'write'), 0)::int    as write
      from generate_series((now() at time zone 'utc')::date - ${DAYS - 1}::int, (now() at time zone 'utc')::date, interval '1 day') d
      left join usage_daily u on u.user_id = ${user.id} and u.day = d::date
      group by d order by d
    `.catch(() => []),
    db()<{ kind: string; total: number }[]>`
      select kind, sum(count)::int as total from usage_daily where user_id = ${user.id} group by kind
    `.catch(() => []),
    getAffiliateByUser(user.id),
    getProgram(),
  ]);

  const total = (k: string) => totals.find((t) => t.kind === k)?.total ?? 0;
  // The cheapest paid plan, to show free users what upgrading gets them.
  const nextPlan = ent.paid ? null : plans.filter((p) => p.active && p.id !== "free" && p.price_month_cents > 0).sort((a, b) => a.price_month_cents - b.price_month_cents)[0];
  const now = new Date();
  const midnight = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1);

  const data: DashboardData = {
    firstName: user.name.split(" ")[0] ?? "",
    today: now.toISOString(),
    resetsInMinutes: Math.max(1, Math.round((midnight - now.getTime()) / 60_000)),
    plan: {
      name: ent.plan.name,
      paid: ent.paid,
      wordsPerInput: ent.plan.words_per_input,
      expiresAt: ent.expiresAt?.toISOString() ?? null,
      renews: Boolean(ent.subscription && !ent.subscription.cancel_at_period_end),
      renewsAt: ent.subscription?.current_period_end?.toISOString() ?? null,
    },
    usage: {
      humanize: { used: today.humanize, limit: ent.plan.humanize_per_day, total: total("humanize") },
      scan: { used: today.scan, limit: ent.plan.scans_per_day, total: total("scan") },
      write: { used: today.write, limit: ent.plan.writes_per_day, total: total("write") },
    },
    history,
    nextPlan: nextPlan
      ? {
          name: nextPlan.name,
          priceMonth: nextPlan.price_month_cents,
          humanize: nextPlan.humanize_per_day,
          scans: nextPlan.scans_per_day,
          writes: nextPlan.writes_per_day,
          words: nextPlan.words_per_input,
        }
      : null,
    affiliate: aff?.status === "active" ? "active" : !aff && program.applicationsOpen ? "open" : null,
  };

  return <DashboardHome data={data} />;
}
