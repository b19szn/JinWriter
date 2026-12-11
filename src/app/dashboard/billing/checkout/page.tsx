import Link from "next/link";
import { notFound } from "next/navigation";
import { AlertTriangle, ArrowLeft, Check, Info } from "lucide-react";
import { requireUser } from "@/lib/auth/session";
import { getPlan } from "@/lib/billing/plans";
import { getEntitlement } from "@/lib/billing/entitlements";
import { getUsableGateways, GATEWAY_META, type GatewayConfigs } from "@/lib/billing/gateways";
import { networkById } from "@/lib/billing/networks";
import { formatDate } from "@/lib/admin/format";
import { formatUsd, planBullets, planPrice, type BillingInterval } from "@/lib/billing/shared";
import CheckoutForm, { type MethodOption } from "@/components/billing/CheckoutForm";

export const metadata = { title: "Checkout | JinWriter" };

type SP = Promise<Record<string, string | string[] | undefined>>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

export default async function CheckoutPage({ searchParams }: { searchParams: SP }) {
  const user = await requireUser();
  const sp = await searchParams;
  const plan = await getPlan(one(sp.plan));
  if (!plan || !plan.active || plan.price_month_cents === 0) notFound();
  const interval: BillingInterval = one(sp.interval) === "year" && plan.price_year_cents ? "year" : "month";
  const amount = planPrice(plan, interval)!;

  const [ent, gateways] = await Promise.all([getEntitlement(user.id), getUsableGateways()]);

  const methods: MethodOption[] = [];
  for (const g of gateways) {
    const meta = GATEWAY_META[g.id];
    if (g.id === "manual") {
      for (const m of (g.config as GatewayConfigs["manual"]).methods.filter((x) => x.enabled)) {
        methods.push({ value: `manual:${m.id}`, kind: "manual", title: m.name, subtitle: "Activated after we confirm your payment" });
      }
    } else if (g.id === "crypto") {
      const c = g.config as GatewayConfigs["crypto"];
      const networks = Object.entries(c.networks)
        .filter(([, n]) => n.enabled && n.address && n.tokens.length)
        .map(([id, n]) => {
          const net = networkById(id)!;
          return { id, name: net.name, standard: net.standard, tokens: n.tokens };
        });
      if (networks.length) methods.push({ value: "crypto", kind: "crypto", title: meta.checkoutLabel, subtitle: meta.blurb, networks });
    } else {
      methods.push({ value: g.id, kind: g.id, title: meta.checkoutLabel, subtitle: meta.blurb });
    }
  }

  const sub = ent.subscription;
  const blocked = Boolean(sub && !sub.cancel_at_period_end);
  const samePlan = ent.paid && ent.plan.id === plan.id;

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="mx-auto max-w-4xl space-y-8 px-6 py-10 lg:py-14">
        <Link href="/dashboard/billing#plans" className="inline-flex items-center gap-1.5 text-[0.8125rem] text-stone-500 hover:text-stone-900">
          <ArrowLeft size={14} /> All plans
        </Link>

        <div className="grid gap-6 lg:grid-cols-5">
          {/* Order summary */}
          <aside className="h-fit rounded-xl border border-stone-200 bg-white p-6 shadow-[0_1px_2px_rgba(28,25,23,0.04)] lg:order-last lg:col-span-2">
            <p className="text-[0.78125rem] font-medium uppercase tracking-wider text-stone-500">Order summary</p>
            <p className="mt-2 font-heading text-[1.625rem] font-medium text-stone-900">{plan.name}</p>
            <p className="mt-1 text-[0.875rem] text-stone-600">
              <span className="font-semibold text-stone-900">{formatUsd(amount)}</span> per {interval}
            </p>
            {plan.price_year_cents && (
              <div className="mt-3 inline-flex rounded-full border border-stone-200 p-0.5 text-[0.78125rem]">
                {(["month", "year"] as const).map((i) => (
                  <Link
                    key={i}
                    href={`/dashboard/billing/checkout?plan=${plan.id}&interval=${i}`}
                    replace
                    className={`rounded-full px-3 py-1 ${interval === i ? "bg-ink-700 text-white" : "text-stone-600 hover:text-stone-900"}`}
                  >
                    {i === "month" ? "Monthly" : "Yearly"}
                  </Link>
                ))}
              </div>
            )}
            <ul className="mt-5 space-y-2 border-t border-stone-100 pt-4">
              {planBullets(plan).map((f) => (
                <li key={f} className="flex items-start gap-2 text-[0.8125rem] text-stone-700">
                  <Check size={14} className="mt-0.5 shrink-0 text-emerald-600" aria-hidden="true" /> {f}
                </li>
              ))}
            </ul>
          </aside>

          {/* Payment */}
          <section className="space-y-5 lg:col-span-3">
            <div>
              <h1 className="text-[1.75rem] font-medium leading-tight text-stone-900">How would you like to pay?</h1>
              <p className="mt-1.5 text-[0.875rem] text-stone-500">Card payments renew automatically. Crypto and manual payments cover one {interval}.</p>
            </div>

            {blocked ? (
              <div className="flex gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-[0.84375rem] text-amber-900">
                <AlertTriangle size={18} className="mt-px shrink-0" aria-hidden="true" />
                <div>
                  <p className="font-medium">You already have an auto-renewing {ent.plan.name} subscription.</p>
                  <p className="mt-1">
                    To switch plans, first{" "}
                    <Link href="/dashboard/billing" className="font-medium underline underline-offset-2">
                      cancel auto-renew
                    </Link>
                    . You keep your current plan until the period ends.
                  </p>
                </div>
              </div>
            ) : methods.length === 0 ? (
              <div className="flex gap-3 rounded-xl border border-stone-200 bg-white p-5 text-[0.84375rem] text-stone-700">
                <Info size={18} className="mt-px shrink-0 text-stone-400" aria-hidden="true" />
                <p>Online payments aren&apos;t available yet. Please check back soon or contact support.</p>
              </div>
            ) : (
              <>
                {ent.paid && !sub && (
                  <div className="flex gap-3 rounded-xl border border-ink-200 bg-ink-50 p-4 text-[0.8125rem] text-ink-900">
                    <Info size={17} className="mt-px shrink-0" aria-hidden="true" />
                    <p>
                      {samePlan
                        ? `With crypto or manual payment, this adds one ${interval} to your current plan${ent.expiresAt ? ` (now until ${formatDate(ent.expiresAt)})` : ""}. A card subscription starts today instead.`
                        : `Your ${ent.plan.name} plan${ent.expiresAt ? ` (until ${formatDate(ent.expiresAt)})` : ""} will be replaced by ${plan.name} as soon as this payment completes.`}
                    </p>
                  </div>
                )}
                <CheckoutForm planId={plan.id} interval={interval} amountLabel={formatUsd(amount)} methods={methods} />
              </>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
