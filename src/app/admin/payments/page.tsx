import Link from "next/link";
import { BadgeDollarSign, ChevronRight, Clock, Receipt, RefreshCcw, Search, Users } from "lucide-react";
import { requireAdmin } from "@/lib/auth/session";
import { getBillingStats, getPaymentCounts, listPayments } from "@/lib/admin/billing-queries";
import { formatNumber } from "@/lib/admin/format";
import { formatUsd, PAYMENT_STATUSES, PROVIDER_LABELS, PROVIDERS, STATUS_LABELS } from "@/lib/billing/shared";
import { methodLabel, STATUS_TONE } from "@/lib/billing/display";
import { Badge, Card, EmptyState, PageHeader, Pagination, StatCard, Time, pageParam, param } from "@/components/admin/ui";

export const metadata = { title: "Payments" };

const PAGE_SIZE = 25;
type SP = Promise<Record<string, string | string[] | undefined>>;

export default async function AdminPaymentsPage({ searchParams }: { searchParams: SP }) {
  await requireAdmin();
  const sp = await searchParams;
  const status = (PAYMENT_STATUSES as string[]).includes(param(sp.status)) ? param(sp.status) : "";
  const provider = (PROVIDERS as string[]).includes(param(sp.provider)) ? param(sp.provider) : "";
  const q = param(sp.q).slice(0, 100);
  const page = pageParam(sp.page);

  const [{ rows, total }, counts, stats] = await Promise.all([
    listPayments({ status, provider, q, page, pageSize: PAGE_SIZE }),
    getPaymentCounts(),
    getBillingStats(),
  ]);

  const change =
    stats.revenuePrev30 > 0 ? Math.round(((stats.revenue30 - stats.revenuePrev30) / stats.revenuePrev30) * 100) : null;

  const chip = (value: string, label: string, n: number) => {
    const params = new URLSearchParams();
    if (value) params.set("status", value);
    if (provider) params.set("provider", provider);
    if (q) params.set("q", q);
    const active = status === value;
    return (
      <Link
        key={value || "all"}
        href={`/admin/payments${params.size ? `?${params}` : ""}`}
        aria-current={active ? "true" : undefined}
        className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[0.78125rem] font-medium transition-colors ${
          active ? "bg-ink-700 text-white" : "bg-stone-100 text-stone-700 hover:bg-stone-200"
        }`}
      >
        {label}
        <span className={`tabular-nums ${active ? "text-white/75" : "text-stone-500"}`}>{n}</span>
      </Link>
    );
  };

  return (
    <>
      <PageHeader title="Payments" description="Every payment and renewal across all gateways. Open one to review, approve or check it." />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Revenue (30 days)"
          value={formatUsd(stats.revenue30)}
          icon={BadgeDollarSign}
          accent="emerald"
          hint={
            change === null ? (
              `${formatNumber(stats.paid30)} paid payments`
            ) : (
              <span>
                <span className={`font-medium ${change >= 0 ? "text-emerald-700" : "text-rose-700"}`}>
                  {change >= 0 ? "▲" : "▼"} {Math.abs(change)}%
                </span>{" "}
                vs previous 30 days
              </span>
            )
          }
        />
        <StatCard
          label="Paying users"
          value={formatNumber(stats.payingUsers)}
          icon={Users}
          accent="ink"
          href="/admin/users"
          hint="On a paid plan right now"
        />
        <StatCard
          label="Auto-renewing"
          value={formatNumber(stats.activeSubscriptions)}
          icon={RefreshCcw}
          accent="sky"
          hint="Stripe & Paddle subscriptions"
        />
        <StatCard
          label="Awaiting review"
          value={formatNumber(stats.awaitingReview)}
          icon={Clock}
          accent={stats.awaitingReview ? "amber" : "violet"}
          href="/admin/payments?status=review"
          hint={stats.awaitingReview ? "Manual payments to check" : "Nothing to review"}
        />
      </div>

      <Card padded={false}>
        <div className="flex flex-col gap-3 border-b border-stone-100 px-5 py-4 lg:flex-row lg:items-center lg:justify-between">
          <nav aria-label="Filter by status" className="flex flex-wrap gap-1.5">
            {chip("", "All", counts.all)}
            {chip("review", "Awaiting review", counts.review)}
            {chip("pending", "Waiting", counts.pending)}
            {chip("paid", "Paid", counts.paid)}
            {chip("failed", "Failed", counts.failed)}
            {chip("expired", "Expired", counts.expired)}
          </nav>
          <form className="flex gap-2" action="/admin/payments">
            {status && <input type="hidden" name="status" value={status} />}
            <select
              name="provider"
              defaultValue={provider}
              aria-label="Gateway"
              className="h-9 rounded-lg border border-stone-300 bg-white px-2 text-[0.8125rem] text-stone-800"
            >
              <option value="">All gateways</option>
              {PROVIDERS.map((p) => (
                <option key={p} value={p}>
                  {PROVIDER_LABELS[p]}
                </option>
              ))}
            </select>
            <label className="relative">
              <span className="sr-only">Search payments</span>
              <Search size={15} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-stone-400" />
              <input
                name="q"
                defaultValue={q}
                placeholder="Email, ref, tx hash…"
                className="h-9 w-52 rounded-lg border border-stone-300 bg-white pl-8 pr-3 text-[0.8125rem] focus:border-ink-500 focus:outline-none focus:ring-2 focus:ring-ink-200"
              />
            </label>
            <button className="h-9 rounded-lg bg-ink-700 px-3 text-[0.8125rem] font-medium text-white hover:bg-ink-800">Go</button>
          </form>
        </div>

        {rows.length === 0 ? (
          <EmptyState icon={Receipt} title={status || provider || q ? "No payments match" : "No payments yet"}>
            {status || provider || q
              ? "Try a different filter or search."
              : "Payments appear here once customers start checking out. Turn on a gateway in Payment gateways."}
          </EmptyState>
        ) : (
          <>
            <div className="hidden md:block">
              <table className="w-full text-left text-[0.84375rem]">
                <thead>
                  <tr className="border-b border-stone-100 text-[0.71875rem] font-medium uppercase tracking-wider text-stone-500">
                    <th className="px-5 py-2.5 font-medium">Customer</th>
                    <th className="px-3 py-2.5 font-medium">Plan</th>
                    <th className="px-3 py-2.5 font-medium">Method</th>
                    <th className="px-3 py-2.5 text-right font-medium">Amount</th>
                    <th className="px-3 py-2.5 font-medium">Status</th>
                    <th className="px-3 py-2.5 font-medium">Created</th>
                    <th className="w-10" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {rows.map((p) => (
                    <tr key={p.id} className="group relative hover:bg-stone-50">
                      <td className="px-5 py-3">
                        <Link href={`/admin/payments/${p.id}`} className="block after:absolute after:inset-0">
                          <span className="block truncate font-medium text-stone-900">{p.user_email}</span>
                          <span className="block font-mono text-[0.71875rem] text-stone-500">{p.ref}</span>
                        </Link>
                      </td>
                      <td className="px-3 py-3 text-stone-700">
                        {p.plan_name ?? p.plan_id}
                        <span className="text-stone-400"> · {p.interval === "year" ? "yearly" : "monthly"}</span>
                        {p.renewal && <span className="block text-[0.71875rem] text-stone-500">Renewal</span>}
                      </td>
                      <td className="max-w-[200px] truncate px-3 py-3 text-stone-600">{methodLabel(p)}</td>
                      <td className="px-3 py-3 text-right font-medium tabular-nums text-stone-900">{formatUsd(p.amount_cents)}</td>
                      <td className="px-3 py-3">
                        <Badge tone={STATUS_TONE[p.status]}>{STATUS_LABELS[p.status]}</Badge>
                      </td>
                      <td className="px-3 py-3 text-stone-600">
                        <Time value={p.created_at} />
                      </td>
                      <td className="pr-4 text-stone-300 group-hover:text-stone-500">
                        <ChevronRight size={16} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <ul className="divide-y divide-stone-100 md:hidden">
              {rows.map((p) => (
                <li key={p.id}>
                  <Link href={`/admin/payments/${p.id}`} className="flex items-center gap-3 px-4 py-3 hover:bg-stone-50">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[0.84375rem] font-medium text-stone-900">{p.user_email}</p>
                      <p className="truncate text-[0.75rem] text-stone-500">
                        {p.plan_name ?? p.plan_id} · {methodLabel(p)}
                      </p>
                      <div className="mt-1.5 flex items-center gap-2 text-[0.71875rem] text-stone-500">
                        <Badge tone={STATUS_TONE[p.status]}>{STATUS_LABELS[p.status]}</Badge>
                        <Time value={p.created_at} />
                      </div>
                    </div>
                    <span className="text-[0.84375rem] font-medium tabular-nums text-stone-900">{formatUsd(p.amount_cents)}</span>
                    <ChevronRight size={16} className="shrink-0 text-stone-300" />
                  </Link>
                </li>
              ))}
            </ul>
            <div className="border-t border-stone-100">
              <Pagination
                page={page}
                pageSize={PAGE_SIZE}
                total={total}
                basePath="/admin/payments"
                params={{ status: status || undefined, provider: provider || undefined, q: q || undefined }}
              />
            </div>
          </>
        )}
      </Card>
    </>
  );
}
