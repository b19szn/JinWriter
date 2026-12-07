"use client";

import { approvePayment, adminVerifyTx, checkPaymentNow, rejectPayment } from "@/app/actions/billing-admin";
import { ActionButton, AdminForm, SubmitButton, inputClass } from "./actions-ui";

/** Review tools for one open payment, depending on how it was paid. */
export default function PaymentReviewActions({
  paymentId,
  provider,
  status,
}: {
  paymentId: string;
  provider: string;
  status: string;
}) {
  const fields = { paymentId };
  const card = provider === "stripe" || provider === "paddle";
  const canApprove = !card;
  const canReject = status === "pending" || status === "review" || status === "expired";

  return (
    <div className="space-y-5">
      {provider !== "manual" && (
        <div className="space-y-2">
          <p className="text-[12.5px] text-stone-500">
            {provider === "crypto" ? "Scan the blockchain for this payment now." : "Ask the provider for the latest status."}
          </p>
          <ActionButton action={checkPaymentNow} fields={fields} variant="secondary" size="sm">
            {provider === "crypto" ? "Check blockchain now" : "Check with provider"}
          </ActionButton>
        </div>
      )}

      {provider === "crypto" && (
        <AdminForm action={adminVerifyTx} fields={fields} className="space-y-2 border-t border-stone-100 pt-4">
          <label className="block text-[12.5px] text-stone-600" htmlFor="admin-tx">
            Verify by transaction hash
          </label>
          <input id="admin-tx" name="txHash" required placeholder="0x… / TxID" className={`${inputClass} font-mono text-[12.5px]`} />
          <p className="text-[11.5px] text-stone-500">Checked on-chain: it must send at least the order amount to the payment address.</p>
          <SubmitButton size="sm" variant="secondary">
            Verify &amp; complete
          </SubmitButton>
        </AdminForm>
      )}

      {canApprove && (
        <div className="space-y-2 border-t border-stone-100 pt-4">
          <p className="text-[12.5px] text-stone-500">
            {provider === "manual"
              ? "Approve once you've found the money in your account."
              : "Approve manually only if you've confirmed the money arrived."}
          </p>
          <ActionButton
            action={approvePayment}
            fields={fields}
            variant="primary"
            size="sm"
            confirm={{
              title: "Approve this payment?",
              body: "The customer gets the plan right away. This can't be undone here (you can change their plan from their profile).",
              confirmLabel: "Approve payment",
            }}
          >
            Approve payment
          </ActionButton>
        </div>
      )}

      {canReject && !card && (
        <AdminForm action={rejectPayment} fields={fields} className="space-y-2 border-t border-stone-100 pt-4">
          <label className="block text-[12.5px] text-stone-600" htmlFor="reject-reason">
            Reject with a reason (shown to the customer)
          </label>
          <input id="reject-reason" name="reason" required maxLength={500} placeholder="e.g. No payment found with this reference" className={inputClass} />
          <SubmitButton size="sm" variant="danger-outline">
            Reject payment
          </SubmitButton>
        </AdminForm>
      )}
    </div>
  );
}
