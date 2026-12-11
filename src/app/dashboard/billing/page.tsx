import Link from "next/link";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { ArrowRight, CalendarClock, CreditCard, Receipt, RefreshCcw, Sparkles } from "lucide-react";
import { requireUser } from "@/lib/auth/session";
import { getPlans } from "@/lib/billing/plans";
import { getEntitlement, getUsageToday } from "@/lib/billing/entitlements";
import { listPayments } from "@/lib/admin/billing-queries";
import { formatDate } from "@/lib/admin/format";
import { formatUsd, STATUS_LABELS } from "@/lib/billing/shared";
import { methodLabel, STATUS_TONE } from "@/lib/billing/display";
import { Badge, Time } from "@/components/admin/ui";
import PlanCards from "@/components/billing/PlanCards";
import SubscriptionControls from "@/components/billing/SubscriptionControls";

export const metadata = { title: "Plans & billing | JinWriter" };

/** Whole days from now until `d` (rounded up). */
function daysUntil(d: Date): number {
  return Math.ceil((d.getTime() - new Date().getTime()) / 86_400_000);
}

function UsageMeter({ label, used, limit }: { label: string; used: number; limit: number }) {
  const pct = limit > 0 ? Math.min(100, Math.round((used / limit) * 100)) : 100;
  const full = used >= limit;
  return (
    <div>
      <div className="flex items-baseline justify-between text-[0.8125rem]">
        <span className="text-stone-600">{label}</span>
        <span className="tabular-nums text-stone-900">
          <span className="font-semibold">{used.toLocaleString("en-US")}</span>
          <span className="text-stone-400"> / {limit.toLocaleString("en-US")}</span>
        </span>
      </div>
      <div
        className="mt-1.5 h-2 overflow-hidden rounded-full bg-stone-100"
        role="progressbar"
        aria-label={label}
        aria-valuenow={used}
        aria-valuemin={0}
        aria-valuemax={limit}
      >
        <div className={`h-full rounded-full ${full ? "bg-rose-500" : "bg-ink-600"}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

export default async function BillingPage({ searchParams }: { searchParams: Promise<{ _ptxn?: string }> }) {
  const user = await requireUser();
  // Paddle's "default payment link" lands here with ?_ptxn=txn_…: send it to that payment's page.
  const { _ptxn } = await searchParams;
  if (_ptxn && /^txn_[a-z0-9]+$/.test(_ptxn)) {
    const [match] = await db()<{ id: string }[]>`
      select id from payments where provider = 'paddle' and provider_ref = ${_ptxn} and user_id = ${user.id}
    `;
    if (match) redirect(`/dashboard/billing/pay/${match.id}`);
  }
  const [plans, ent, usage, history] = await Promise.all([
    getPlans(),
    getEntitlement(user.id),
    getUsageToday(user.id),
    listPayments({ userId: user.id, pageSize: 20 }),
  ]);
  const open = history.rows.filter((p) => p.status === "pending" || p.status === "review");
  const sub = ent.subscription;
  const daysLeft = ent.expiresAt ? daysUntil(ent.expiresAt) : null;
  const renewable = ent.paid && !sub && ent.interval && ent.plan.active;

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="mx-auto max-w-5xl space-y-10 px-6 py-10 lg:py-14">
        <header>
          <h1 className="text-[2rem] font-medium leading-tight text-stone-900">Plans &amp; billing</h1>
          <p className="mt-2 text-[0.9375rem] text-stone-500">Your plan, today&apos;s usage, and payments.</p>
        </header>

        {/* Current plan */}
        <section className="grid gap-5 lg:grid-cols-5">
          <div className="rounded-xl border border-stone-200 bg-white p-6 shadow-[0_1px_2px_rgba(28,25,23,0.04)] lg:col-span-3">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-[0.78125rem] font-medium uppercase tracking-wider text-stone-500">Current plan</p>
                <p className="mt-1 font-heading text-[1.875rem] font-medium leading-tight text-stone-900">{ent.plan.name}</p>
              </div>
              {ent.paid ? (
                sub ? (
                  sub.cancel_at_period_end ? <Badge tone="amber">Ends at period end</Badge> : <Badge tone="green">Auto-renews</Badge>
                ) : (
                  <Badge tone={daysLeft !== null && daysLeft <= 5 ? "amber" : "ink"}>Prepaid</Badge>
                )
              ) : (
                <Badge>Free</Badge>
              )}
            </div>

            <div className="mt-4 space-y-1.5 text-[0.84375rem] text-stone-600">
              {sub && sub.current_period_end ? (
                <p className="flex items-center gap-2">
                  {sub.cancel_at_period_end ? <CalendarClock size={15} aria-hidden="true" /> : <RefreshCcw size={15} aria-hidden="true" />}
                  {sub.cancel_at_period_end ? "Access ends" : "Renews"} on <strong className="font-medium text-stone-900">{formatDate(sub.current_period_end)}</strong>
                  <span className="text-stone-400">· {sub.provider === "stripe" ? "Card (Stripe)" : "Paddle"}</span>
                </p>
              ) : ent.paid && ent.expiresAt ? (
                <p className="flex items-center gap-2">
                  <CalendarClock size={15} aria-hidden="true" />
                  Active until <strong className="font-medium text-stone-900">{formatDate(ent.expiresAt)}</strong>
                  {daysLeft !== null && <span className="text-stone-400">· {daysLeft} day{daysLeft === 1 ? "" : "s"} left</span>}
                </p>
              ) : ent.paid ? (
                <p className="flex items-center gap-2">
                  <Sparkles size={15} aria-hidden="true" /> No end date
                </p>
              ) : (
                <p>Upgrade for more daily uses and longer texts.</p>
              )}
              {sub?.status === "past_due" && (
                <p className="rounded-lg bg-amber-50 px-3 py-2 text-amber-900">
                  Your last renewal payment failed. Update your card with {sub.provider === "stripe" ? "Stripe" : "Paddle"} to keep your plan.
                </p>
              )}
            </div>

            <div className="mt-5 flex flex-wrap gap-2">
              {sub && <SubscriptionControls cancelAtPeriodEnd={sub.cancel_at_period_end} />}
              {renewable && (
                <Link
                  href={`/dashboard/billing/checkout?plan=${ent.plan.id}&interval=${ent.interval}`}
                  className={`inline-flex h-9 items-center gap-1.5 rounded-lg px-3.5 text-[0.8125rem] font-medium ${
                    daysLeft !== null && daysLeft <= 5 ? "bg-ink-700 text-white hover:bg-ink-800" : "border border-stone-300 bg-white text-stone-800 hover:bg-stone-50"
                  }`}
                >
                  Extend {ent.plan.name} <ArrowRight size={14} />
                </Link>
              )}
            </div>
            {renewable && daysLeft !== null && daysLeft <= 5 && (
              <p className="mt-3 text-[0.78125rem] text-amber-800">
                Your plan doesn&apos;t renew automatically. Extend it before it ends to keep your limits.
              </p>
            )}
          </div>

          <div className="rounded-xl border border-stone-200 bg-white p-6 shadow-[0_1px_2px_rgba(28,25,23,0.04)] lg:col-span-2">
            <p className="text-[0.78125rem] font-medium uppercase tracking-wider text-stone-500">Today&apos;s usage</p>
            <div className="mt-4 space-y-4">
              <UsageMeter label="Humanizations" used={usage.humanize} limit={ent.plan.humanize_per_day} />
              <UsageMeter label="AI scans" used={usage.scan} limit={ent.plan.scans_per_day} />
              <UsageMeter label="AI Writer messages" used={usage.write} limit={ent.plan.writes_per_day} />
            </div>
            <p className="mt-4 text-[0.78125rem] text-stone-500">
              Up to {ent.plan.words_per_input.toLocaleString("en-US")} words per input. Resets daily at midnight UTC.
            </p>
          </div>
        </section>

        {/* Open payments */}
        {open.length > 0 && (
          <section className="space-y-3">
            <h2 className="font-sans text-[0.9375rem] font-semibold tracking-normal text-stone-900">Open payments</h2>
            <ul className="space-y-2">
              {open.map((p) => (
                <li key={p.id}>
                  <Link
                    href={`/dashboard/billing/pay/${p.id}`}
                    className="flex flex-wrap items-center gap-3 rounded-xl border border-amber-200 bg-amber-50/60 px-4 py-3 hover:bg-amber-50"
                  >
                    <CreditCard size={16} className="text-amber-700" aria-hidden="true" />
                    <span className="text-[0.84375rem] font-medium text-stone-900">
                      {p.plan_name ?? p.plan_id} · {formatUsd(p.amount_cents)}
                    </span>
                    <span className="text-[0.78125rem] text-stone-500">{methodLabel(p)}</span>
                    <Badge tone={STATUS_TONE[p.status]}>{STATUS_LABELS[p.status]}</Badge>
                    <span className="ml-auto inline-flex items-center gap-1 text-[0.8125rem] font-medium text-ink-700">
                      {p.status === "review" ? "View" : "Continue"} <ArrowRight size={14} />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* Plans */}
        <section id="plans" className="space-y-5 scroll-mt-6">
          <div>
            <h2 className="text-[1.5rem] font-medium text-stone-900">{ent.paid ? "Change plan" : "Upgrade"}</h2>
            <p className="mt-1 text-[0.875rem] text-stone-500">Pick a plan, then choose how to pay.</p>
          </div>
          <PlanCards plans={plans} currentPlanId={ent.plan.id} />
        </section>

        {/* History */}
        <section className="space-y-3">
          <h2 className="font-sans text-[0.9375rem] font-semibold tracking-normal text-stone-900">Payment history</h2>
          {history.rows.length === 0 ? (
            <div className="flex items-center gap-3 rounded-xl border border-dashed border-stone-300 px-5 py-6 text-[0.84375rem] text-stone-500">
              <Receipt size={18} aria-hidden="true" /> No payments yet.
            </div>
          ) : (
            <div className="overflow-hidden rounded-xl border border-stone-200 bg-white">
              <ul className="divide-y divide-stone-100">
                {history.rows.map((p) => (
                  <li key={p.id}>
                    <Link href={`/dashboard/billing/pay/${p.id}`} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-5 py-3 hover:bg-stone-50">
                      <span className="w-28 text-[0.8125rem] text-stone-500">
                        <Time value={p.created_at} />
                      </span>
                      <span className="min-w-0 flex-1 text-[0.84375rem] text-stone-900">
                        {p.plan_name ?? p.plan_id} · {p.interval === "year" ? "1 year" : "1 month"}
                        {p.renewal && <span className="text-stone-400"> · renewal</span>}
                        <span className="block text-[0.75rem] text-stone-500 sm:inline sm:before:content-['_·_']">
                          {methodLabel(p)} · {p.ref}
                        </span>
                      </span>
                      <span className="text-[0.84375rem] font-medium tabular-nums text-stone-900">{formatUsd(p.amount_cents)}</span>
                      <Badge tone={STATUS_TONE[p.status]}>{STATUS_LABELS[p.status]}</Badge>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
