"use client";

import Link from "next/link";
import { useSignedIn } from "@/lib/auth/useSignedIn";
import { useState } from "react";
import { Check } from "lucide-react";
import { formatUsd, planBullets, type BillingInterval, type Plan } from "@/lib/billing/shared";

const checkoutHref = (plan: Plan, interval: BillingInterval) =>
  `/dashboard/billing/checkout?plan=${encodeURIComponent(plan.id)}&interval=${interval}`;

/**
 * Pricing cards. `mode="landing"` sends visitors to sign up (then on to checkout);
 * `mode="app"` goes straight to checkout for signed-in users.
 */
export default function PlanCards({
  plans,
  currentPlanId,
  mode = "app",
  signedIn: signedInProp,
}: {
  plans: Plan[];
  currentPlanId?: string;
  mode?: "app" | "landing";
  /** Omit on public (static) pages: it's then read from the browser's hint cookie. */
  signedIn?: boolean;
}) {
  const hinted = useSignedIn();
  const signedIn = signedInProp ?? (mode === "landing" ? hinted : true);
  const tone = mode;
  const hrefFor = (plan: Plan, interval: BillingInterval): string | null => {
    if (plan.price_month_cents === 0) return mode === "landing" ? (signedIn ? "/dashboard" : "/sign-up") : null;
    const target = checkoutHref(plan, interval);
    return signedIn ? target : `/sign-up?next=${encodeURIComponent(target)}`;
  };
  const ctaFor = (plan: Plan) =>
    plan.price_month_cents === 0
      ? mode === "landing"
        ? signedIn
          ? "Go to dashboard"
          : "Get started free"
        : "Free"
      : mode === "landing"
        ? `Start ${plan.name}`
        : `Choose ${plan.name}`;
  const visible = plans.filter((p) => p.active);
  const hasYearly = visible.some((p) => p.price_year_cents);
  const [interval, setInterval] = useState<BillingInterval>("month");

  // Biggest yearly saving, for the toggle label.
  const savings = visible
    .filter((p) => p.price_year_cents && p.price_month_cents)
    .map((p) => 1 - p.price_year_cents! / (p.price_month_cents * 12));
  const bestSaving = savings.length ? Math.round(Math.max(...savings) * 100) : 0;

  const cols = visible.length >= 4 ? "lg:grid-cols-4" : visible.length === 3 ? "lg:grid-cols-3" : "lg:grid-cols-2";

  return (
    <div className="space-y-8">
      {hasYearly && (
        <div className="flex justify-center">
          <div role="radiogroup" aria-label="Billing period" className="inline-flex rounded-full border border-stone-200 bg-white p-1 shadow-xs">
            {(["month", "year"] as const).map((i) => (
              <button
                key={i}
                type="button"
                role="radio"
                aria-checked={interval === i}
                onClick={() => setInterval(i)}
                className={`flex items-center gap-2 rounded-full px-4 py-1.5 text-[0.8125rem] font-medium transition-colors ${
                  interval === i ? "bg-ink-700 text-white" : "text-stone-600 hover:text-stone-900"
                }`}
              >
                {i === "month" ? "Monthly" : "Yearly"}
                {i === "year" && bestSaving > 0 && (
                  <span
                    className={`rounded-full px-1.5 py-px text-[0.65625rem] font-semibold ${
                      interval === i ? "bg-white/20 text-white" : "bg-emerald-100 text-emerald-800"
                    }`}
                  >
                    save up to {bestSaving}%
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className={`grid grid-cols-1 gap-5 md:grid-cols-2 ${cols}`}>
        {visible.map((plan) => {
          const yearly = interval === "year" && plan.price_year_cents ? plan.price_year_cents : null;
          const showInterval: BillingInterval = yearly ? "year" : "month";
          const price = yearly ?? plan.price_month_cents;
          const current = plan.id === currentPlanId;
          const href = hrefFor(plan, showInterval);
          const dark = plan.highlighted;
          return (
            <div
              key={plan.id}
              className={`relative flex flex-col rounded-xl border p-6 transition-shadow ${
                dark
                  ? "border-ink-800 bg-ink-700 text-white shadow-xl shadow-ink-900/15"
                  : "border-stone-200 bg-white text-stone-900 shadow-[0_1px_2px_rgba(28,25,23,0.04)] hover:shadow-md"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className={`font-sans text-[1.0625rem] font-semibold tracking-normal ${dark ? "text-white" : "text-stone-900"}`}>
                  {plan.name}
                </h3>
                {current ? (
                  <span className={`rounded-full px-2.5 py-0.5 text-[0.6875rem] font-semibold ${dark ? "bg-white/20 text-white" : "bg-emerald-100 text-emerald-800"}`}>
                    Current plan
                  </span>
                ) : (
                  dark && (
                    <span className="rounded-full border border-white/30 bg-white/15 px-2.5 py-0.5 text-[0.65625rem] font-semibold uppercase tracking-wider text-white">
                      Popular
                    </span>
                  )
                )}
              </div>
              <div className="mt-3 flex items-baseline gap-1">
                <span className={`font-heading text-[2.375rem] font-medium leading-none tabular-nums ${dark ? "text-white" : "text-stone-900"}`}>
                  {formatUsd(price)}
                </span>
                <span className={`text-[0.8125rem] ${dark ? "text-ink-100" : "text-stone-500"}`}>
                  {plan.price_month_cents === 0 ? "forever" : yearly ? "/year" : "/month"}
                </span>
              </div>
              {yearly ? (
                <p className={`mt-1 text-[0.75rem] ${dark ? "text-ink-100" : "text-emerald-700"}`}>
                  {formatUsd(Math.round(yearly / 12))}/month, billed yearly
                </p>
              ) : interval === "year" && plan.price_month_cents > 0 ? (
                <p className={`mt-1 text-[0.75rem] ${dark ? "text-ink-100" : "text-stone-500"}`}>Monthly billing only</p>
              ) : null}
              {plan.description && (
                <p className={`mt-3 text-[0.8125rem] leading-snug ${dark ? "text-ink-100" : "text-stone-600"}`}>{plan.description}</p>
              )}

              <ul className="mt-5 flex-1 space-y-2.5">
                {planBullets(plan).map((f) => (
                  <li key={f} className="flex items-start gap-2.5 text-[0.8125rem]">
                    <Check size={15} className={`mt-0.5 shrink-0 ${dark ? "text-emerald-300" : "text-emerald-600"}`} aria-hidden="true" />
                    <span className={dark ? "text-white/90" : "text-stone-700"}>{f}</span>
                  </li>
                ))}
              </ul>

              {href && !current ? (
                <Link
                  href={href}
                  className={`mt-6 flex h-10 items-center justify-center rounded-lg text-[0.84375rem] font-semibold transition-colors ${
                    dark
                      ? "bg-white text-ink-800 hover:bg-ink-50"
                      : tone === "landing" || plan.price_month_cents === 0
                        ? "border border-stone-300 bg-white text-stone-800 hover:bg-stone-50"
                        : "bg-ink-700 text-white hover:bg-ink-800"
                  }`}
                >
                  {ctaFor(plan)}
                </Link>
              ) : (
                <div
                  className={`mt-6 flex h-10 items-center justify-center rounded-lg text-[0.8125rem] font-medium ${
                    dark ? "bg-white/10 text-white/80" : "bg-stone-100 text-stone-500"
                  }`}
                >
                  {current ? "You're on this plan" : "Included"}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
