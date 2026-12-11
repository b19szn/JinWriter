import Link from "next/link";
import { BadgeDollarSign } from "lucide-react";
import { requireActiveAffiliate } from "@/lib/affiliate/guard";
import { listCommissions, syncCommissions } from "@/lib/affiliate/server";
import { COMMISSION_STATUS_LABELS, maskEmail, money, type CommissionStatus } from "@/lib/affiliate/shared";
import { Badge, Card, EmptyState, PageHeader, Pagination, Time, pageParam, param } from "@/components/admin/ui";
import { COMMISSION_TONE } from "@/components/admin/AffiliateTabs";

export const metadata = { title: "Commissions" };

const PAGE_SIZE = 25;
const FILTERS: { key: CommissionStatus | ""; label: string }[] = [
  { key: "", label: "All" },
  { key: "pending", label: "On hold" },
  { key: "approved", label: "Ready" },
  { key: "paid", label: "Paid" },
  { key: "rejected", label: "Rejected" },
];

export default async function AffiliateCommissionsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const aff = await requireActiveAffiliate();
  await syncCommissions();
  const sp = await searchParams;
  const page = pageParam(sp.page);
  const status = (FILTERS.find((f) => f.key && f.key === param(sp.status))?.key || undefined) as CommissionStatus | undefined;
  const { rows, total } = await listCommissions(aff.id, { page, pageSize: PAGE_SIZE, status });

  return (
    <>
      <PageHeader
        title="Commissions"
        description="Every sale you earned from and your share of it. New commissions are on hold for a while in case of refunds, then become ready to pay."
      />
      <Card padded={false}>
        <div className="flex flex-wrap gap-2 border-b border-stone-100 px-5 py-3">
          {FILTERS.map((f) => (
            <Link
              key={f.label}
              href={f.key ? `/affiliate/commissions?status=${f.key}` : "/affiliate/commissions"}
              className={`rounded-full px-3 py-1 text-[0.78125rem] font-medium ${
                (status ?? "") === f.key ? "bg-ink-700 text-white" : "bg-stone-100 text-stone-700 hover:bg-stone-200"
              }`}
            >
              {f.label}
            </Link>
          ))}
        </div>
        {rows.length === 0 ? (
          <EmptyState icon={BadgeDollarSign} title="Nothing here yet">Commissions appear when someone you referred pays.</EmptyState>
        ) : (
          <>
            <ul className="divide-y divide-stone-100">
              {rows.map((c) => (
                <li key={c.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-5 py-3">
                  <div className="min-w-0 flex-1">
                    <p className="text-[0.84375rem] text-stone-900">
                      {c.kind === "sale" ? (
                        <>
                          {c.renewal ? "Renewal" : "Sale"} · {c.customer_email ? maskEmail(c.customer_email) : "customer"}{" "}
                          <span className="text-stone-500">
                            ({c.rate_label} of {money(c.sale_cents ?? 0)})
                          </span>
                        </>
                      ) : (
                        <>{c.amount_cents >= 0 ? "Bonus" : "Deduction"} · {c.note}</>
                      )}
                    </p>
                    <p className="text-[0.75rem] text-stone-500">
                      <Time value={c.created_at} />
                      {c.status === "pending" && (
                        <>
                          {" "}
                          · ready <Time value={c.available_at} />
                        </>
                      )}
                      {c.kind === "sale" && c.status === "rejected" && c.note && ` · ${c.note}`}
                      {c.kind === "sale" && c.status !== "rejected" && c.refunded_cents > 0 && (
                        <span className="text-rose-700"> · customer refunded {money(c.refunded_cents)}, {money(c.reversed_cents)} deducted</span>
                      )}
                    </p>
                  </div>
                  <Badge tone={COMMISSION_TONE[c.status]}>{c.payout_status === "requested" ? "Requested" : COMMISSION_STATUS_LABELS[c.status]}</Badge>
                  <span className={`w-24 text-right text-[0.875rem] font-medium tabular-nums ${c.status === "rejected" ? "text-stone-400 line-through" : c.amount_cents < 0 ? "text-rose-700" : "text-stone-900"}`}>
                    {money(c.amount_cents)}
                  </span>
                </li>
              ))}
            </ul>
            <div className="border-t border-stone-100">
              <Pagination page={page} pageSize={PAGE_SIZE} total={total} basePath="/affiliate/commissions" params={{ status }} />
            </div>
          </>
        )}
      </Card>
    </>
  );
}
