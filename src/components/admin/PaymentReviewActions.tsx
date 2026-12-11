"use client";

import { approvePayment, adminVerifyTx, checkPaymentNow, recordPaymentRefund, rejectPayment } from "@/app/actions/billing-admin";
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
          <p className="text-[0.78125rem] text-stone-500">
            {provider === "crypto" ? "Scan the blockchain for this payment now." : "Ask the provider for the latest status."}
          </p>
          <ActionButton action={checkPaymentNow} fields={fields} variant="secondary" size="sm">
            {provider === "crypto" ? "Check blockchain now" : "Check with provider"}
          </ActionButton>
        </div>
      )}

      {provider === "crypto" && (
        <AdminForm action={adminVerifyTx} fields={fields} className="space-y-2 border-t border-stone-100 pt-4">
          <label className="block text-[0.78125rem] text-stone-600" htmlFor="admin-tx">
            Verify by transaction hash
          </label>
          <input id="admin-tx" name="txHash" required placeholder="0x… / TxID" className={`${inputClass} font-mono text-[0.78125rem]`} />
          <p className="text-[0.71875rem] text-stone-500">Checked on-chain: it must send at least the order amount to the payment address.</p>
          <SubmitButton size="sm" variant="secondary">
            Verify &amp; complete
          </SubmitButton>
        </AdminForm>
      )}

      {canApprove && (
        <div className="space-y-2 border-t border-stone-100 pt-4">
          <p className="text-[0.78125rem] text-stone-500">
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
          <label className="block text-[0.78125rem] text-stone-600" htmlFor="reject-reason">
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

/** For a paid payment: record a refund or chargeback, which also takes back any affiliate commission on it. */
export function RefundForm({ paymentId, remainingCents }: { paymentId: string; remainingCents: number }) {
  if (remainingCents <= 0) return <p className="text-[0.84375rem] text-stone-600">This payment has been fully refunded.</p>;
  return (
    <AdminForm action={recordPaymentRefund} fields={{ paymentId }} className="space-y-2">
      <label className="block text-[0.78125rem] text-stone-600" htmlFor="refund-amount">
        Record a refund (USD)
      </label>
      <input
        id="refund-amount"
        name="amount"
        required
        inputMode="decimal"
        defaultValue={(remainingCents / 100).toFixed(2)}
        className={`${inputClass} tabular-nums`}
      />
      <p className="text-[0.71875rem] text-stone-500">
        Use this after refunding in your payment provider (Stripe and Paddle refunds are recorded automatically). The referring
        affiliate&apos;s commission is reduced by the same share. The customer&apos;s plan isn&apos;t changed.
      </p>
      <SubmitButton size="sm" variant="danger-outline">
        Record refund
      </SubmitButton>
    </AdminForm>
  );
}
