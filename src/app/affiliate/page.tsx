import Link from "next/link";
import { BadgeDollarSign, Clock, Handshake, MousePointerClick, Receipt, ShoppingCart, TrendingUp, UserPlus, Wallet } from "lucide-react";
import { requireUser } from "@/lib/auth/session";
import {
  effectiveTerms,
  getAffiliateByUser,
  getAffiliateStats,
  getDailyActivity,
  getProgram,
  listCommissions,
  listLinks,
  syncCommissions,
} from "@/lib/affiliate/server";
import { COMMISSION_STATUS_LABELS, maskEmail, money, pct, termsLabel } from "@/lib/affiliate/shared";
import { siteUrl } from "@/lib/billing/http";
import { formatNumber } from "@/lib/admin/format";
import { Badge, Card, EmptyState, StatCard, Time } from "@/components/admin/ui";
import { COMMISSION_TONE } from "@/components/admin/AffiliateTabs";
import SignupsChart from "@/components/admin/SignupsChart";
import { ApplyForm, CopyLink } from "@/components/affiliate/AffiliateForms";

export const metadata = { title: "Overview" };

function Gate({ icon: Icon, title, children }: { icon: typeof Handshake; title: string; children: React.ReactNode }) {
  return (
    <div className="mx-auto max-w-xl rounded-xl border border-stone-200 bg-white p-8 shadow-[0_1px_2px_rgba(28,25,23,0.04)]">
      <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-ink-50 text-ink-700">
        <Icon size={20} aria-hidden="true" />
      </span>
      <h1 className="mt-4 text-[1.625rem] font-medium leading-tight text-stone-900">{title}</h1>
      <div className="mt-3 space-y-4 text-[0.875rem] leading-relaxed text-stone-600">{children}</div>
    </div>
  );
}

export default async function AffiliateHome() {
  const user = await requireUser();
  const [aff, program] = await Promise.all([getAffiliateByUser(user.id), getProgram()]);

  if (!aff) {
    return program.applicationsOpen ? (
      <Gate icon={Handshake} title="Become a JinWriter affiliate">
        <p>
          Earn <strong className="text-stone-900">{termsLabel(program.terms)}</strong> for every customer you refer. Share your
          link, and we credit you for anyone who signs up within {program.cookieDays} days of clicking it.
        </p>
        <ApplyForm terms={program.termsText} />
      </Gate>
    ) : (
      <Gate icon={Handshake} title="The affiliate program is invite-only">
        <p>We&apos;re not taking applications right now. If we&apos;ve invited you, ask us to activate your account.</p>
        <Link href="/dashboard" className="inline-block font-medium text-ink-700 hover:underline">
          Back to JinWriter
        </Link>
      </Gate>
    );
  }
  if (aff.status === "pending") {
    return (
      <Gate icon={Clock} title="Your application is being reviewed">
        <p>Thanks for applying. We&apos;ll activate your affiliate dashboard as soon as it&apos;s approved.</p>
      </Gate>
    );
  }
  if (aff.status !== "active") {
    return (
      <Gate icon={Handshake} title={aff.status === "rejected" ? "Your application wasn't approved" : "Your affiliate account is paused"}>
        <p>
          {aff.status === "rejected"
            ? "Thanks for your interest. Your application wasn't approved this time."
            : "Your links aren't tracking right now and payouts are on hold. Contact support if you have questions."}
        </p>
      </Gate>
    );
  }

  await syncCommissions();
  const [stats, links, activity, recent, site] = await Promise.all([
    getAffiliateStats(aff.id),
    listLinks(aff.id),
    getDailyActivity(aff.id, 30),
    listCommissions(aff.id, { pageSize: 6 }),
    siteUrl(),
  ]);
  const main = links.find((l) => l.active);
  const terms = effectiveTerms(aff, program);
  const share = terms.type === "percent" ? `${terms.value / 100}%` : money(terms.value);
  const signupRate = stats.clicks ? pct(stats.signups / stats.clicks) : "—";
  const buyRate = stats.signups ? pct(stats.customers / stats.signups) : "—";

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[1.75rem] font-medium leading-tight text-stone-900 sm:text-[2rem]">Hi {user.name.split(" ")[0]}</h1>
          <p className="mt-1.5 text-[0.875rem] text-stone-500">You earn {termsLabel(terms)}.</p>
        </div>
      </div>

      {!program.enabled && (
        <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-[0.84375rem] text-amber-950">
          The affiliate program is paused. Links still work, but new clicks and sales aren&apos;t being tracked right now.
        </p>
      )}

      {main && (
        <Card title="Your link" description={`Share it anywhere. Anyone who signs up within ${program.cookieDays} days of clicking is your customer, and you earn on their payments.`}>
          <div className="flex flex-wrap items-center gap-3">
            <div className="min-w-0 flex-1">
              <CopyLink url={`${site}/r/${main.code}`} />
            </div>
            <Link href="/affiliate/links" className="text-[0.8125rem] font-medium text-ink-700 hover:underline">
              Make more links
            </Link>
          </div>
        </Card>
      )}

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard
          label="Sales you generated"
          value={money(stats.salesCents)}
          icon={ShoppingCart}
          accent="sky"
          hint={`${money(stats.sales30Cents)} in the last 30 days`}
        />
        <StatCard
          label={terms.type === "percent" ? `Your earnings (${share})` : "Your earnings"}
          value={money(stats.earnedCents)}
          icon={BadgeDollarSign}
          accent="emerald"
          href="/affiliate/commissions"
          hint={`${money(stats.earned30Cents)} in the last 30 days`}
        />
        <StatCard
          label="Ready to pay"
          value={money(stats.balanceCents)}
          icon={Wallet}
          accent="amber"
          href="/affiliate/payouts"
          hint={`${money(stats.pendingCents)} on hold${stats.requestedCents ? ` · ${money(stats.requestedCents)} requested` : ""}`}
        />
        <StatCard label="Paid to you" value={money(stats.paidCents)} icon={Receipt} href="/affiliate/payouts" hint="All payouts sent so far" />
      </div>

      <Card title="Your funnel" description="All time. Clicks are unique visitors per day.">
        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            { k: "Clicks", v: formatNumber(stats.clicks), sub: `${formatNumber(stats.clicks30)} in 30 days`, Icon: MousePointerClick },
            { k: "Sign-ups", v: formatNumber(stats.signups), sub: `${signupRate} of clicks`, Icon: UserPlus },
            { k: "Paying customers", v: formatNumber(stats.customers), sub: `${buyRate} of sign-ups`, Icon: TrendingUp },
            { k: "Sales", v: formatNumber(stats.salesCount), sub: "Payments incl. renewals", Icon: ShoppingCart },
          ].map(({ k, v, sub, Icon }) => (
            <div key={k} className="rounded-lg bg-stone-50 px-4 py-3">
              <dt className="flex items-center gap-1.5 text-[0.78125rem] text-stone-500">
                <Icon size={13} aria-hidden="true" /> {k}
              </dt>
              <dd className="mt-1 text-[1.375rem] font-medium tabular-nums text-stone-900">{v}</dd>
              <dd className="text-[0.75rem] text-stone-500">{sub}</dd>
            </div>
          ))}
        </dl>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Your earnings" description="Commission from sales per day, last 30 days (UTC).">
          <SignupsChart data={activity.map((d) => ({ day: d.day, count: d.earned_cents }))} unit={{ one: "earned", many: "earned", title: "Earnings" }} money />
        </Card>
        <Card title="Sales you generated" description="What your customers paid per day, last 30 days (UTC).">
          <SignupsChart data={activity.map((d) => ({ day: d.day, count: d.sales_cents }))} unit={{ one: "in sales", many: "in sales", title: "Sales" }} money />
        </Card>
        <Card title="Clicks" description="Unique visitors per day, last 30 days (UTC).">
          <SignupsChart data={activity.map((d) => ({ day: d.day, count: d.clicks }))} unit={{ one: "click", many: "clicks", title: "Clicks" }} />
        </Card>
        <Card title="Sign-ups" description="New accounts from your links, last 30 days (UTC).">
          <SignupsChart data={activity.map((d) => ({ day: d.day, count: d.signups }))} />
        </Card>
      </div>

      <Card
        title="Latest sales"
        padded={false}
        action={
          <Link href="/affiliate/commissions" className="text-[0.8125rem] font-medium text-ink-700 hover:underline">
            See all
          </Link>
        }
      >
        {recent.rows.length === 0 ? (
          <EmptyState icon={ShoppingCart} title="No sales yet">When someone you referred pays, the sale and your share appear here.</EmptyState>
        ) : (
          <ul className="divide-y divide-stone-100">
            {recent.rows.map((c) => (
              <li key={c.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-5 py-3">
                <div className="min-w-0 flex-1">
                  <p className="text-[0.84375rem] text-stone-900">
                    {c.kind === "sale" ? (
                      <>
                        {c.renewal ? "Renewal" : "Sale"} of {money(c.sale_cents ?? 0)} · {c.customer_email ? maskEmail(c.customer_email) : "customer"}
                      </>
                    ) : (
                      <>{c.amount_cents >= 0 ? "Bonus" : "Deduction"} · {c.note}</>
                    )}
                  </p>
                  <p className="text-[0.75rem] text-stone-500">
                    <Time value={c.created_at} />
                  </p>
                </div>
                <Badge tone={COMMISSION_TONE[c.status]}>{c.payout_status === "requested" ? "Requested" : COMMISSION_STATUS_LABELS[c.status]}</Badge>
                <span
                  className={`w-24 text-right text-[0.875rem] font-medium tabular-nums ${
                    c.status === "rejected" ? "text-stone-400 line-through" : c.amount_cents < 0 ? "text-rose-700" : "text-emerald-700"
                  }`}
                >
                  {c.amount_cents >= 0 && c.status !== "rejected" ? "+" : ""}
                  {money(c.amount_cents)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card title="How it works">
        <ol className="grid gap-4 text-[0.84375rem] text-stone-600 sm:grid-cols-3">
          <li>
            <p className="font-medium text-stone-900">1. Share your links</p>
            <p className="mt-1">Clicks are counted once per visitor per day.</p>
          </li>
          <li>
            <p className="font-medium text-stone-900">2. Earn on sales</p>
            <p className="mt-1">
              When someone you referred pays, you earn {termsLabel(terms)}. It&apos;s held for {program.holdDays} days in case of refunds.
            </p>
          </li>
          <li>
            <p className="font-medium text-stone-900">3. Get paid</p>
            <p className="mt-1">Request a payout once {money(program.minPayoutCents)} is ready.</p>
          </li>
        </ol>
        {program.termsText && <p className="mt-4 whitespace-pre-wrap border-t border-stone-100 pt-4 text-[0.78125rem] text-stone-500">{program.termsText}</p>}
      </Card>
    </>
  );
}
