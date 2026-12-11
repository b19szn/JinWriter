import PlanCards from "@/components/billing/PlanCards";
import type { Plan } from "@/lib/billing/shared";

/** Landing-page pricing. Plans and prices come from the database (edited in /admin/plans). */
export default function PricingSection({ plans }: { plans: Plan[] }) {
  return (
    <section className="relative py-24 lg:py-32 bg-white border-y border-stone-200/80" id="pricing">
      <div className="relative mx-auto max-w-7xl px-6 lg:px-10">
        <div className="text-center mb-12 space-y-2">
          <h2 className="text-[2rem] sm:text-[2.5rem] font-medium text-stone-900 leading-tight">Simple, Transparent Pricing</h2>
          <p className="text-[1rem] text-stone-600 font-medium">
            Start free with limited usage. Upgrade when you need more daily volume.
          </p>
        </div>
        <PlanCards plans={plans} mode="landing" />
        <p className="mt-10 text-center text-[0.8125rem] text-stone-500">
          Secure checkout. Auto-renewing plans can be canceled any time from your billing page.
        </p>
      </div>
    </section>
  );
}
