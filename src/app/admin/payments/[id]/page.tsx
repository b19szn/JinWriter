import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ExternalLink } from "lucide-react";
import { requireAdmin } from "@/lib/auth/session";
import { UUID_RE } from "@/lib/admin/queries";
import { getPaymentDetail } from "@/lib/admin/billing-queries";
import { formatDateTime } from "@/lib/admin/format";
import { networkById } from "@/lib/billing/networks";
import { formatUsd, networkLabel, STATUS_LABELS, type PaymentStatus } from "@/lib/billing/shared";
import { methodLabel, STATUS_TONE } from "@/lib/billing/display";
import { Badge, Card, PageHeader, Time } from "@/components/admin/ui";
import PaymentReviewActions, { RefundForm } from "@/components/admin/PaymentReviewActions";

export const metadata = { title: "Payment" };

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-1 py-2.5 sm:grid-cols-3 sm:gap-4">
      <dt className="text-[0.78125rem] text-stone-500">{label}</dt>
      <dd className="min-w-0 break-words text-[0.84375rem] text-stone-900 sm:col-span-2">{children}</dd>
    </div>
  );
}

export default async function AdminPaymentPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  if (!UUID_RE.test(id)) notFound();
  const p = await getPaymentDetail(id);
  if (!p) notFound();

  const status = p.status as PaymentStatus;
  const net = p.crypto_network ? networkById(p.crypto_network) : null;
  const open = status !== "paid" && status !== "canceled";
  const renewal = Boolean(p.raw?.renewal);

  return (
    <>
      <Link href="/admin/payments" className="inline-flex items-center gap-1.5 text-[0.8125rem] text-stone-500 hover:text-stone-900">
        <ArrowLeft size={14} /> Payments
      </Link>
      <PageHeader
        title={`${formatUsd(p.amount_cents)} · ${p.plan_name ?? p.plan_id}`}
        description={
          <span className="flex flex-wrap items-center gap-2">
            <span className="font-mono">{p.ref}</span>
            <span>·</span>
            <span>{methodLabel(p)}</span>
            <Badge tone={STATUS_TONE[status]}>{STATUS_LABELS[status]}</Badge>
            {renewal && <Badge>Renewal</Badge>}
          </span>
        }
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <Card title="Details" className="lg:col-span-2">
          <dl className="divide-y divide-stone-100">
            <Row label="Customer">
              {p.user_id ? (
                <Link href={`/admin/users/${p.user_id}`} className="font-medium text-ink-700 hover:underline">
                  {p.user_name ? `${p.user_name} · ` : ""}
                  {p.user_email}
                </Link>
              ) : (
                <span>
                  {p.user_email} <span className="text-stone-400">(account deleted)</span>
                </span>
              )}
            </Row>
            <Row label="Plan">
              {p.plan_name ?? p.plan_id}, {p.interval === "year" ? "1 year" : "1 month"}
            </Row>
            <Row label="Amount">{formatUsd(p.amount_cents)} USD</Row>
            <Row label="Created">{formatDateTime(p.created_at)}</Row>
            {p.expires_at && open && (
              <Row label="Pay by">
                {formatDateTime(p.expires_at)} (<Time value={p.expires_at} />)
              </Row>
            )}
            {p.paid_at && <Row label="Paid">{formatDateTime(p.paid_at)}</Row>}
            {p.refunded_cents > 0 && (
              <Row label="Refunded">
                <span className="font-medium text-rose-700">{formatUsd(p.refunded_cents)}</span>
                {p.refunded_at && <span className="text-stone-500"> · {formatDateTime(p.refunded_at)}</span>}
              </Row>
            )}
            {p.period_end && <Row label="Plan access until">{formatDateTime(p.period_end)}</Row>}

            {p.provider === "crypto" && (
              <>
                <Row label="Network">{net ? networkLabel(net.name, net.standard) : p.crypto_network}</Row>
                <Row label="Exact amount">
                  <span className="font-mono">
                    {p.crypto_amount} {p.crypto_token}
                  </span>
                </Row>
                <Row label="To address">
                  <span className="font-mono text-[0.78125rem]">{p.crypto_address}</span>
                </Row>
              </>
            )}
            {p.tx_hash && (
              <Row label="Transaction">
                {net ? (
                  <a href={`${net.explorerTx}${p.tx_hash}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-mono text-[0.78125rem] text-ink-700 hover:underline">
                    {p.tx_hash} <ExternalLink size={12} />
                  </a>
                ) : (
                  <span className="font-mono text-[0.78125rem]">{p.tx_hash}</span>
                )}
              </Row>
            )}
            {p.provider_ref && (
              <Row label={`${p.provider === "stripe" ? "Stripe" : p.provider === "paddle" ? "Paddle" : "Cryptomus"} reference`}>
                <span className="font-mono text-[0.78125rem]">{p.provider_ref}</span>
              </Row>
            )}
            {p.provider === "manual" && (
              <>
                <Row label="Customer's reference">
                  {p.manual_reference ? <span className="font-mono">{p.manual_reference}</span> : <span className="text-stone-400">Not submitted yet</span>}
                </Row>
                {p.manual_note && <Row label="Customer's note">{p.manual_note}</Row>}
              </>
            )}
            {p.admin_note && <Row label="Admin note">{p.admin_note}</Row>}
            {p.reviewed_at && (
              <Row label="Reviewed">
                {formatDateTime(p.reviewed_at)}
                {p.reviewer_email ? ` by ${p.reviewer_email}` : ""}
              </Row>
            )}
          </dl>
          {Object.keys(p.raw ?? {}).length > 0 && (
            <details className="mt-4 rounded-lg border border-stone-200">
              <summary className="cursor-pointer px-3 py-2 text-[0.78125rem] font-medium text-stone-600">Technical details</summary>
              <pre className="max-h-72 overflow-auto border-t border-stone-100 bg-stone-50 p-3 text-[0.71875rem] leading-relaxed text-stone-700">
                {JSON.stringify(p.raw, null, 2)}
              </pre>
            </details>
          )}
        </Card>

        <Card title="Actions" description={open ? "Changes are recorded in the audit log." : undefined}>
          {open ? (
            <PaymentReviewActions paymentId={p.id} provider={p.provider} status={status} />
          ) : status === "paid" ? (
            <div className="space-y-4">
              <p className="text-[0.84375rem] text-stone-600">This payment is complete. To change the customer&apos;s plan, open their profile.</p>
              <div className="border-t border-stone-100 pt-4">
                <RefundForm paymentId={p.id} remainingCents={p.amount_cents - p.refunded_cents} />
              </div>
            </div>
          ) : (
            <p className="text-[0.84375rem] text-stone-600">This payment was canceled by the customer.</p>
          )}
        </Card>
      </div>
    </>
  );
}
