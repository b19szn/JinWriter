"use client";

import { useActionState, useState } from "react";
import { setSubscriptionRenewal, type FormState } from "@/app/actions/billing";
import { Notice, Submit, btn } from "./forms";

/**
 * Turn auto-renew off (with a confirmation step) or back on. The result message lives
 * here, above the forms, so it stays visible when the buttons swap after a change.
 */
export default function SubscriptionControls({ cancelAtPeriodEnd }: { cancelAtPeriodEnd: boolean }) {
  const [confirming, setConfirming] = useState(false);
  const [state, formAction] = useActionState(async (prev: FormState | undefined, form: FormData) => {
    const r = await setSubscriptionRenewal(prev, form);
    if (r.ok) setConfirming(false);
    return r;
  }, undefined);

  return (
    <div className="w-full space-y-3">
      {cancelAtPeriodEnd ? (
        <form action={formAction}>
          <input type="hidden" name="renew" value="true" />
          <Submit variant="secondary">Turn auto-renew back on</Submit>
        </form>
      ) : confirming ? (
        <form action={formAction} className="space-y-3 rounded-lg border border-stone-200 bg-stone-50 p-4">
          <input type="hidden" name="renew" value="false" />
          <p className="text-[0.84375rem] text-stone-700">
            Your plan stays active until the end of the current period, then you&apos;ll move to Free. You won&apos;t be charged
            again.
          </p>
          <div className="flex flex-wrap gap-2">
            <Submit variant="danger">Yes, cancel auto-renew</Submit>
            <button type="button" onClick={() => setConfirming(false)} className={btn("secondary")}>
              Keep it
            </button>
          </div>
        </form>
      ) : (
        <button type="button" onClick={() => setConfirming(true)} className={btn("secondary")}>
          Cancel auto-renew
        </button>
      )}
      <Notice state={state} />
    </div>
  );
}
