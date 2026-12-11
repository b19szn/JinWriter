import Link from "next/link";
import { Wallet } from "lucide-react";
import { requireAdmin } from "@/lib/auth/session";
import { getProgramTotals, listPayoutQueue } from "@/lib/affiliate/server";
import { money, PAYOUT_STATUS_LABELS, type PayoutStatus } from "@/lib/affiliate/shared";
import { Badge, Card, EmptyState, PageHeader, Time, param } from "@/components/admin/ui";
import { PayoutProcessForm } from "@/components/admin/AffiliateForms";
import AffiliateTabs, { PAYOUT_TONE } from "@/components/admin/AffiliateTabs";

export const metadata = { title: "Affiliate payouts" };

type SP = Promise<Record<string, string | string[] | undefined>>;
const FILTERS: { key: PayoutStatus | "all"; label: string }[] = [
  { key: "requested", label: "To pay" },
  { key: "paid", label: "Paid" },
  { key: "rejected", label: "Rejected" },
  { key: "all", label: "All" },
];

export default async function AdminAffiliatePayoutsPage({ searchParams }: { searchParams: SP }) {
  await requireAdmin();
  const f = param((await searchParams).status);
  const status = (FILTERS.find((x) => x.key === f)?.key ?? "requested") as PayoutStatus | "all";
  const [rows, totals] = await Promise.all([listPayoutQueue(status === "all" ? null : status), getProgramTotals()]);

  return (
    <>
      <PageHeader
        title="Affiliates"
        description="Send the money with the affiliate's chosen method, then mark the request as paid with the transfer reference."
      />
      <AffiliateTabs active="payouts" counts={{ payouts: totals.payoutRequests }} />

      <Card padded={false}>
        <div className="flex flex-wrap gap-2 border-b border-stone-100 px-5 py-3">
          {FILTERS.map((x) => (
            <Link
              key={x.key}
              href={x.key === "requested" ? "/admin/affiliates/payouts" : `/admin/affiliates/payouts?status=${x.key}`}
              className={`rounded-full px-3 py-1 text-[0.78125rem] font-medium ${status === x.key ? "bg-ink-700 text-white" : "bg-stone-100 text-stone-700 hover:bg-stone-200"}`}
            >
              {x.label}
              {x.key === "requested" && totals.payoutRequests > 0 && ` (${totals.payoutRequests})`}
            </Link>
          ))}
        </div>
        {rows.length === 0 ? (
          <EmptyState icon={Wallet} title={status === "requested" ? "No payout requests" : "Nothing here"}>
            {status === "requested" ? "Affiliates request payouts from their dashboard once they reach the minimum." : undefined}
          </EmptyState>
        ) : (
          <ul className="divide-y divide-stone-100">
            {rows.map((p) => (
              <li key={p.id} className="flex flex-wrap items-start gap-x-6 gap-y-3 px-5 py-4">
                <div className="min-w-[220px] flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[1.0625rem] font-semibold tabular-nums text-stone-900">{money(p.amount_cents)}</span>
                    <Badge tone={PAYOUT_TONE[p.status]}>{PAYOUT_STATUS_LABELS[p.status]}</Badge>
                  </div>
                  <p className="mt-1 text-[0.8125rem] text-stone-600">
                    <Link href={`/admin/affiliates/${p.affiliate_id}`} className="font-medium text-stone-900 hover:underline">
                      {p.name}
                    </Link>{" "}
                    · {p.email}
                  </p>
                  <p className="mt-0.5 text-[0.78125rem] text-stone-500">
                    Requested <Time value={p.requested_at} /> · {p.commissions} commission{p.commissions === 1 ? "" : "s"}
                    {p.processed_at && (
                      <>
                        {" "}
                        · {p.status === "paid" ? "paid" : "rejected"} <Time value={p.processed_at} />
                      </>
                    )}
                  </p>
                </div>
                <div className="min-w-[220px] flex-1 rounded-lg bg-stone-50 px-3 py-2 text-[0.78125rem]">
                  <p className="font-medium text-stone-800">{p.method || "No method set"}</p>
                  <p className="mt-0.5 whitespace-pre-wrap break-all font-mono text-[0.75rem] text-stone-600">{p.details || "—"}</p>
                  {p.reference && <p className="mt-1 text-stone-500">Ref: {p.reference}</p>}
                  {p.admin_note && <p className="mt-1 text-stone-500">Note: {p.admin_note}</p>}
                </div>
                {p.status === "requested" && (
                  <div className="w-full sm:w-auto">
                    <PayoutProcessForm payoutId={p.id} />
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </Card>
    </>
  );
}
