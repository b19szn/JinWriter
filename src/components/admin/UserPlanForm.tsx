"use client";

import { useState } from "react";
import { setUserPlan } from "@/app/actions/billing-admin";
import { AdminForm, SubmitButton, inputClass } from "./actions-ui";

export default function UserPlanForm({
  userId,
  plans,
  currentPlanId,
  hasSubscription,
}: {
  userId: string;
  plans: { id: string; name: string }[];
  currentPlanId: string;
  hasSubscription: boolean;
}) {
  const [planId, setPlanId] = useState(currentPlanId);
  return (
    <AdminForm action={setUserPlan} fields={{ userId }} className="space-y-3">
      <label className="block">
        <span className="mb-1 block text-[0.78125rem] font-medium text-stone-700">Plan</span>
        <select name="planId" value={planId} onChange={(e) => setPlanId(e.target.value)} className={inputClass}>
          {plans.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
      </label>
      {planId !== "free" && (
        <label className="block">
          <span className="mb-1 block text-[0.78125rem] font-medium text-stone-700">Until (UTC)</span>
          <input type="date" name="until" className={inputClass} />
          <span className="mt-1 block text-[0.71875rem] text-stone-500">Leave empty for no end date.</span>
        </label>
      )}
      {hasSubscription && (
        <p className="rounded-lg bg-amber-50 px-3 py-2 text-[0.75rem] text-amber-900">
          This user has an auto-renewing subscription. Changing the plan here doesn&apos;t cancel it; cancel it in Stripe or Paddle
          to stop charges.
        </p>
      )}
      <SubmitButton size="sm">Save plan</SubmitButton>
    </AdminForm>
  );
}
