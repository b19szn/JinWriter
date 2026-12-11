"use client";

import { useEffect, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { AlertTriangle, Check, Copy, Timer } from "lucide-react";
import { submitCryptoTx } from "@/app/actions/billing";
import { networkLabel } from "@/lib/billing/shared";
import { ActionForm, Submit, field } from "./forms";
import PaymentPoller from "./PaymentPoller";

function CopyField({ label, value, mono = true, big = false }: { label: string; value: string; mono?: boolean; big?: boolean }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {}
  };
  return (
    <div>
      <p className="text-[0.75rem] font-medium uppercase tracking-wider text-stone-500">{label}</p>
      <div className="mt-1 flex items-center gap-2 rounded-lg border border-stone-200 bg-stone-50 px-3 py-2">
        <span className={`min-w-0 flex-1 break-all text-stone-900 ${mono ? "font-mono" : ""} ${big ? "text-[1.25rem] font-semibold" : "text-[0.84375rem]"}`}>
          {value}
        </span>
        <button
          type="button"
          onClick={copy}
          className="inline-flex shrink-0 items-center gap-1 rounded-md border border-stone-200 bg-white px-2 py-1 text-[0.75rem] font-medium text-stone-700 hover:bg-stone-100"
          aria-label={`Copy ${label.toLowerCase()}`}
        >
          {copied ? <Check size={13} className="text-emerald-600" /> : <Copy size={13} />}
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
    </div>
  );
}

function Countdown({ until }: { until: string }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  const left = Math.max(0, new Date(until).getTime() - now);
  const m = Math.floor(left / 60000);
  const s = Math.floor((left % 60000) / 1000);
  return (
    <span className="inline-flex items-center gap-1.5 tabular-nums">
      <Timer size={14} aria-hidden="true" />
      {left > 0 ? `${m}:${String(s).padStart(2, "0")} left to pay` : "Time's up"}
    </span>
  );
}

export default function CryptoPayPanel({
  paymentId,
  status,
  amount,
  token,
  networkName,
  standard,
  address,
  expiresAt,
  confirmations,
}: {
  paymentId: string;
  status: "pending" | "expired";
  amount: string;
  token: string;
  networkName: string;
  standard: string;
  address: string;
  expiresAt: string | null;
  confirmations: number;
}) {
  // Controlled so a failed check (React resets forms after actions) keeps the pasted hash.
  const [txHash, setTxHash] = useState("");
  const expired = status === "expired";
  return (
    <div className="space-y-5">
      {expired ? (
        <div className="flex gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-[0.84375rem] text-amber-900">
          <AlertTriangle size={18} className="mt-px shrink-0" aria-hidden="true" />
          <p>
            This order has expired. If you already sent the payment, paste the transaction hash below and we&apos;ll confirm it.
            Otherwise, start a new order.
          </p>
        </div>
      ) : (
        <div className="grid gap-6 rounded-xl border border-stone-200 bg-white p-5 shadow-[0_1px_2px_rgba(28,25,23,0.04)] sm:grid-cols-[auto_1fr]">
          <div className="mx-auto flex flex-col items-center gap-2">
            <div className="rounded-lg border border-stone-200 bg-white p-3">
              <QRCodeSVG value={address} size={168} level="M" aria-label="Wallet address QR code" />
            </div>
            <span className="text-[0.71875rem] text-stone-500">Scan for the address</span>
          </div>
          <div className="min-w-0 space-y-4">
            <CopyField label={`Send exactly (${token})`} value={amount} big />
            <CopyField label={`To this ${networkName} address`} value={address} />
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[0.78125rem] text-stone-600">
              <span className="rounded-full bg-ink-50 px-2.5 py-0.5 font-medium text-ink-800">
                {token} · {networkLabel(networkName, standard)}
              </span>
              {expiresAt && <Countdown until={expiresAt} />}
            </div>
          </div>
        </div>
      )}

      {!expired && (
        <ul className="space-y-1.5 rounded-xl border border-stone-200 bg-stone-50 p-4 text-[0.8125rem] text-stone-700">
          <li>
            • Send the <strong>exact amount</strong>, including the last decimals. That&apos;s how we match your payment.
          </li>
          <li>
            • Use the <strong>{networkName}</strong> network only. If your exchange takes a fee from the amount, add it on top.
          </li>
          <li>• Your plan activates automatically after {confirmations} confirmation{confirmations === 1 ? "" : "s"}. You can close this page.</li>
        </ul>
      )}

      {!expired && <PaymentPoller paymentId={paymentId} status={status} everyMs={10000} label="Watching the blockchain for your payment" />}

      <details className="group rounded-xl border border-stone-200 bg-white" open={expired}>
        <summary className="cursor-pointer list-none px-4 py-3 text-[0.84375rem] font-medium text-stone-800 marker:hidden">
          Already paid? Confirm with your transaction hash
        </summary>
        <div className="border-t border-stone-100 p-4">
          <ActionForm action={submitCryptoTx} hidden={{ paymentId }}>
            <label className="block">
              <span className="mb-1 block text-[0.78125rem] text-stone-600">Transaction hash (TxID)</span>
              <input
                name="txHash"
                value={txHash}
                onChange={(e) => setTxHash(e.target.value)}
                required
                autoComplete="off" spellCheck={false} placeholder="0x… or TxID" className={`${field} font-mono text-[0.8125rem]`} />
            </label>
            <Submit variant="secondary" pendingText="Checking the blockchain…">
              Verify payment
            </Submit>
          </ActionForm>
        </div>
      </details>
    </div>
  );
}
