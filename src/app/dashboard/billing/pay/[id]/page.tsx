import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, CheckCircle2, Clock, ExternalLink, XCircle } from "lucide-react";
import { requireUser } from "@/lib/auth/session";
import { UUID_RE } from "@/lib/admin/queries";
import { getPayment, refreshPayment } from "@/lib/billing/reconcile";
import { getGatewayFresh } from "@/lib/billing/gateways";
import { getPlan } from "@/lib/billing/plans";
import { networkById } from "@/lib/billing/networks";
import { siteUrl } from "@/lib/billing/http";
import { formatDate, formatDateTime } from "@/lib/admin/format";
import { formatUsd, STATUS_LABELS, type PaymentStatus } from "@/lib/billing/shared";
import { methodLabel, STATUS_TONE } from "@/lib/billing/display";
import { Badge } from "@/components/admin/ui";
import { cancelPayment, submitManualPayment } from "@/app/actions/billing";
import { ActionForm, Submit, field } from "@/components/billing/forms";
import CryptoPayPanel from "@/components/billing/CryptoPayPanel";
import PaddleCheckout from "@/components/billing/PaddleCheckout";
import PaymentPoller from "@/components/billing/PaymentPoller";

export const metadata = { title: "Payment | JinWriter" };

type SP = Promise<Record<string, string | string[] | undefined>>;

export default async function PayPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: SP }) {
  const user = await requireUser();
  const { id } = await params;
  const sp = await searchParams;
  if (!UUID_RE.test(id)) notFound();

  let p = await getPayment(id);
  if (!p || p.user_id !== user.id) notFound();

  // Coming back from a provider (or opening an old crypto order): check right away.
  if (p.status === "pending" || (p.provider === "crypto" && p.status === "expired")) {
    await refreshPayment(p, { force: sp.return === "1" });
    p = (await getPayment(id)) ?? p;
  }

  const plan = await getPlan(p.plan_id);
  const status = p.status as PaymentStatus;
  const site = await siteUrl();
  const retryHref = `/dashboard/billing/checkout?plan=${p.plan_id}&interval=${p.interval}`;

  let body: React.ReactNode = null;

  if (status === "paid") {
    body = (
      <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-6">
        <div className="flex items-start gap-3">
          <CheckCircle2 size={22} className="mt-0.5 shrink-0 text-emerald-600" aria-hidden="true" />
          <div>
            <p className="text-[1rem] font-semibold text-emerald-950">Payment complete. You&apos;re on {plan?.name ?? p.plan_id}!</p>
            <p className="mt-1 text-[0.84375rem] text-emerald-900">
              {p.period_end ? `Your plan is active until ${formatDate(p.period_end)}${p.provider === "stripe" || p.provider === "paddle" ? " and renews automatically" : ""}.` : "Your plan is active."}
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <Link href="/dashboard" className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-ink-700 px-4 text-[0.84375rem] font-medium text-white hover:bg-ink-800">
                Start writing <ArrowRight size={14} />
              </Link>
              <Link href="/dashboard/billing" className="inline-flex h-9 items-center rounded-lg border border-emerald-300 bg-white px-4 text-[0.84375rem] font-medium text-emerald-900 hover:bg-emerald-50">
                Billing
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  } else if (p.provider === "crypto" && (status === "pending" || status === "expired")) {
    const net = networkById(p.crypto_network ?? "");
    const g = await getGatewayFresh("crypto");
    body = (
      <CryptoPayPanel
        paymentId={p.id}
        status={status}
        amount={p.crypto_amount ?? ""}
        token={p.crypto_token ?? ""}
        networkName={net?.name ?? p.crypto_network ?? ""}
        standard={net?.standard ?? ""}
        address={p.crypto_address ?? ""}
        expiresAt={p.expires_at ? p.expires_at.toISOString() : null}
        confirmations={g.config.networks[p.crypto_network ?? ""]?.confirmations ?? net?.defaultConfirmations ?? 1}
      />
    );
  } else if (status === "failed" || status === "expired" || status === "canceled") {
    body = (
      <div className="rounded-xl border border-stone-200 bg-white p-6">
        <div className="flex items-start gap-3">
          <XCircle size={22} className="mt-0.5 shrink-0 text-stone-400" aria-hidden="true" />
          <div>
            <p className="text-[1rem] font-semibold text-stone-900">
              {status === "failed" ? "This payment didn't go through" : status === "expired" ? "This payment expired" : "This payment was canceled"}
            </p>
            {p.admin_note && <p className="mt-1 text-[0.84375rem] text-stone-700">Note from our team: {p.admin_note}</p>}
            <p className="mt-1 text-[0.84375rem] text-stone-500">You haven&apos;t been charged for this order. You can start a new one any time.</p>
            <Link href={retryHref} className="mt-4 inline-flex h-9 items-center gap-1.5 rounded-lg bg-ink-700 px-4 text-[0.84375rem] font-medium text-white hover:bg-ink-800">
              Try again <ArrowRight size={14} />
            </Link>
          </div>
        </div>
      </div>
    );
  } else if (p.provider === "manual") {
    const g = await getGatewayFresh("manual");
    const m = g.config.methods.find((x) => x.name === p!.manual_method);
    body =
      status === "review" ? (
        <div className="space-y-4">
          <div className="flex gap-3 rounded-xl border border-ink-200 bg-ink-50 p-5">
            <Clock size={20} className="mt-0.5 shrink-0 text-ink-700" aria-hidden="true" />
            <div className="text-[0.84375rem] text-ink-950">
              <p className="font-semibold">We&apos;re checking your payment</p>
              <p className="mt-1">You&apos;ll get your plan as soon as it&apos;s confirmed, usually within a few hours. This page updates by itself.</p>
              <p className="mt-2 text-ink-800">
                Your reference: <span className="font-mono">{p.manual_reference}</span>
              </p>
            </div>
          </div>
          <PaymentPoller paymentId={p.id} status={status} everyMs={30000} label="Waiting for confirmation" />
        </div>
      ) : (
        <div className="space-y-5">
          <div className="rounded-xl border border-stone-200 bg-white p-5 shadow-[0_1px_2px_rgba(28,25,23,0.04)]">
            <p className="text-[0.75rem] font-medium uppercase tracking-wider text-stone-500">How to pay with {p.manual_method}</p>
            <p className="mt-2 whitespace-pre-line text-[0.875rem] leading-relaxed text-stone-800">{m?.instructions ?? "Instructions are no longer available. Please contact support."}</p>
            <dl className="mt-4 grid gap-3 border-t border-stone-100 pt-4 text-[0.84375rem] sm:grid-cols-2">
              <div>
                <dt className="text-stone-500">Amount</dt>
                <dd className="font-heading text-[1.375rem] text-stone-900">{formatUsd(p.amount_cents)} USD</dd>
              </div>
              <div>
                <dt className="text-stone-500">Payment reference (include it if you can)</dt>
                <dd className="font-mono text-[1.125rem] text-stone-900">{p.ref}</dd>
              </div>
            </dl>
          </div>
          <div className="rounded-xl border border-stone-200 bg-white p-5">
            <p className="text-[0.875rem] font-medium text-stone-900">After paying, tell us how to find it</p>
            <ActionForm action={submitManualPayment} hidden={{ paymentId: p.id }} className="mt-3 space-y-3">
              <label className="block">
                <span className="mb-1 block text-[0.78125rem] text-stone-600">Transaction ID or reference</span>
                <input name="reference" required minLength={3} maxLength={200} className={field} placeholder="e.g. TXN 8F3K2…" />
              </label>
              <label className="block">
                <span className="mb-1 block text-[0.78125rem] text-stone-600">Note (optional)</span>
                <textarea name="note" rows={2} maxLength={1000} className={field} placeholder="Sender name, account, time of payment…" />
              </label>
              <Submit>I&apos;ve paid</Submit>
            </ActionForm>
          </div>
        </div>
      );
  } else if (p.provider === "paddle" && p.provider_ref) {
    const g = await getGatewayFresh("paddle");
    body = (
      <div className="space-y-4 rounded-xl border border-stone-200 bg-white p-6">
        <p className="text-[0.875rem] text-stone-700">
          Complete your payment in the secure Paddle window. If it didn&apos;t open, use the button below.
        </p>
        <PaddleCheckout
          transactionId={p.provider_ref}
          clientToken={g.config.clientToken}
          sandbox={g.mode !== "live"}
          email={user.email}
          successUrl={`${site}/dashboard/billing/pay/${p.id}?return=1`}
        />
        <PaymentPoller paymentId={p.id} status={status} label="Waiting for Paddle to confirm" />
      </div>
    );
  } else {
    // Stripe or Cryptomus, waiting.
    const canceled = sp.canceled === "1";
    body = (
      <div className="space-y-4 rounded-xl border border-stone-200 bg-white p-6">
        <p className="text-[0.875rem] text-stone-700">
          {canceled
            ? "You left the checkout before paying. You can go back to it, or choose another way to pay."
            : sp.return === "1"
              ? "Thanks! We're confirming your payment with the provider. This usually takes a few seconds."
              : p.provider === "cryptomus"
                ? "Pay on the Cryptomus page. Crypto payments can take a few minutes to confirm; this page updates by itself."
                : "Complete your payment on the secure checkout page."}
        </p>
        <div className="flex flex-wrap gap-2">
          {p.checkout_url && (
            <a href={p.checkout_url} className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-ink-700 px-4 text-[0.84375rem] font-medium text-white hover:bg-ink-800">
              {canceled ? "Return to checkout" : "Open checkout"} <ExternalLink size={14} />
            </a>
          )}
          <Link href={retryHref} className="inline-flex h-9 items-center rounded-lg border border-stone-300 bg-white px-4 text-[0.84375rem] font-medium text-stone-800 hover:bg-stone-50">
            Choose another method
          </Link>
        </div>
        {!canceled && <PaymentPoller paymentId={p.id} status={status} />}
      </div>
    );
  }

  const cancellable = status === "pending" && p.provider !== "stripe";

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="mx-auto max-w-3xl space-y-6 px-6 py-10 lg:py-14">
        <Link href="/dashboard/billing" className="inline-flex items-center gap-1.5 text-[0.8125rem] text-stone-500 hover:text-stone-900">
          <ArrowLeft size={14} /> Billing
        </Link>

        <header className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-[0.78125rem] font-medium uppercase tracking-wider text-stone-500">Payment {p.ref}</p>
            <h1 className="mt-1 text-[1.75rem] font-medium leading-tight text-stone-900">
              {plan?.name ?? p.plan_id} · {formatUsd(p.amount_cents)}
              <span className="text-[1rem] text-stone-500"> / {p.interval}</span>
            </h1>
            <p className="mt-1 text-[0.8125rem] text-stone-500">
              {methodLabel(p)} · started {formatDateTime(p.created_at)}
            </p>
          </div>
          <Badge tone={STATUS_TONE[status]}>{STATUS_LABELS[status]}</Badge>
        </header>

        {body}

        {cancellable && (
          <ActionForm action={cancelPayment} hidden={{ paymentId: p.id }} className="flex flex-col items-start gap-2 pt-2">
            <Submit variant="secondary">Cancel this payment</Submit>
          </ActionForm>
        )}
      </div>
    </div>
  );
}
