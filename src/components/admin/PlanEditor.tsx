"use client";

import { savePlan } from "@/app/actions/billing-admin";
import type { Plan } from "@/lib/billing/shared";
import { AdminForm, SubmitButton, inputClass } from "./actions-ui";

const dollars = (cents: number | null) => (cents === null ? "" : (cents / 100).toFixed(cents % 100 ? 2 : 0));

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-[0.78125rem] font-medium text-stone-700">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-[0.71875rem] text-stone-500">{hint}</span>}
    </label>
  );
}

export default function PlanEditor({ plan, subscribers }: { plan: Plan; subscribers: number }) {
  const free = plan.id === "free";
  return (
    <AdminForm action={savePlan} fields={{ id: plan.id }} className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Name">
          <input name="name" defaultValue={plan.name} required maxLength={40} className={inputClass} />
        </Field>
        <Field label="Short description">
          <input name="description" defaultValue={plan.description} maxLength={200} className={inputClass} />
        </Field>
      </div>

      {!free && (
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Monthly price (USD)">
            <div className="relative">
              <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[0.84375rem] text-stone-400">$</span>
              <input name="priceMonth" defaultValue={dollars(plan.price_month_cents)} required inputMode="decimal" className={`${inputClass} pl-7`} />
            </div>
          </Field>
          <Field label="Yearly price (USD)" hint="Leave empty to sell monthly only.">
            <div className="relative">
              <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[0.84375rem] text-stone-400">$</span>
              <input name="priceYear" defaultValue={dollars(plan.price_year_cents)} inputMode="decimal" placeholder="e.g. 200" className={`${inputClass} pl-7`} />
            </div>
          </Field>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Field label="Humanizations per day">
          <input name="humanize" type="number" min={0} defaultValue={plan.humanize_per_day} required className={inputClass} />
        </Field>
        <Field label="AI scans per day">
          <input name="scans" type="number" min={0} defaultValue={plan.scans_per_day} required className={inputClass} />
        </Field>
        <Field label="AI Writer messages per day">
          <input name="writes" type="number" min={0} defaultValue={plan.writes_per_day} required className={inputClass} />
        </Field>
        <Field label="Words per input">
          <input name="words" type="number" min={1} defaultValue={plan.words_per_input} required className={inputClass} />
        </Field>
      </div>

      <Field label="Extra features" hint="One per line. Daily limits and word count are listed automatically.">
        <textarea name="features" rows={4} defaultValue={plan.features.join("\n")} className={inputClass} />
      </Field>

      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        {!free && (
          <label className="flex items-center gap-2 text-[0.8125rem] text-stone-700">
            <input type="checkbox" name="active" defaultChecked={plan.active} className="h-4 w-4 accent-ink-700" />
            For sale
          </label>
        )}
        <label className="flex items-center gap-2 text-[0.8125rem] text-stone-700">
          <input type="checkbox" name="highlighted" defaultChecked={plan.highlighted} className="h-4 w-4 accent-ink-700" />
          Highlight as “Popular”
        </label>
        <label className="flex items-center gap-2 text-[0.8125rem] text-stone-700">
          Order
          <input name="sort" type="number" min={0} max={1000} defaultValue={plan.sort} className={`${inputClass} w-20`} />
        </label>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-stone-100 pt-4">
        <p className="text-[0.75rem] text-stone-500">
          {free
            ? "Everyone without a paid plan gets these limits."
            : `${subscribers} user${subscribers === 1 ? "" : "s"} on this plan. Price changes apply to new payments; current auto-renewing subscriptions keep their price.`}
        </p>
        <SubmitButton>Save {plan.name}</SubmitButton>
      </div>
    </AdminForm>
  );
}
