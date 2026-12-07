import PlanCards from "@/components/billing/PlanCards";
import type { Plan } from "@/lib/billing/shared";

/** Landing-page pricing. Plans and prices come from the database (edited in /admin/plans). */
export default function PricingSection({ plans, signedIn }: { plans: Plan[]; signedIn: boolean }) {
  return (
    <section className="relative py-24 lg:py-32 bg-white border-y border-stone-200/80" id="pricing">
      <div className="relative mx-auto max-w-7xl px-6 lg:px-10">
        <div className="text-center mb-12 space-y-2">
          <h2 className="text-[32px] sm:text-[40px] font-medium text-stone-900 leading-tight">Simple, Transparent Pricing</h2>
          <p className="text-[16px] text-stone-600 font-medium">
            Start free with limited usage. Upgrade when you need more daily volume.
          </p>
        </div>
        <PlanCards plans={plans} mode="landing" signedIn={signedIn} />
        <p className="mt-10 text-center text-[13px] text-stone-500">
          Secure checkout. Auto-renewing plans can be canceled any time from your billing page.
        </p>
      </div>
    </section>
  );
}
