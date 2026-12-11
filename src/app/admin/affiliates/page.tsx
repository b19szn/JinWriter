import Link from "next/link";
import { ChevronRight, Handshake, MousePointerClick, UserPlus, Wallet, BadgeDollarSign } from "lucide-react";
import { requireAdmin } from "@/lib/auth/session";
import { getProgram, getProgramTotals, listAffiliatesAdmin, syncCommissions, type AdminAffiliateRow } from "@/lib/affiliate/server";
import { AFFILIATE_STATUS_LABELS, AFFILIATE_STATUSES, money, termsLabel, type AffiliateStatus } from "@/lib/affiliate/shared";
import { formatNumber } from "@/lib/admin/format";
import { Avatar, Badge, Card, EmptyState, PageHeader, StatCard, Time, param } from "@/components/admin/ui";
import { ActionButton } from "@/components/admin/actions-ui";
import { approveMatured } from "@/app/actions/affiliate-admin";
import { AddAffiliateForm } from "@/components/admin/AffiliateForms";
import AffiliateTabs, { STATUS_TONE } from "@/components/admin/AffiliateTabs";

export const metadata = { title: "Affiliates" };

type SP = Promise<Record<string, string | string[] | undefined>>;

const termsOf = (a: AdminAffiliateRow) =>
  termsLabel({ type: a.commission_type, value: a.commission_value, recurring: a.recurring_mode, months: a.recurring_months });

export default async function AdminAffiliatesPage({ searchParams }: { searchParams: SP }) {
  await requireAdmin();
  await syncCommissions();
  const sp = await searchParams;
  const status = (AFFILIATE_STATUSES as string[]).includes(param(sp.status)) ? (param(sp.status) as AffiliateStatus) : null;
  const q = param(sp.q).slice(0, 100);
  const [rows, totals, program] = await Promise.all([listAffiliatesAdmin({ status, q }), getProgramTotals(), getProgram()]);

  const filters: { key: AffiliateStatus | null; label: string }[] = [
    { key: null, label: "All" },
    ...AFFILIATE_STATUSES.map((s) => ({ key: s, label: AFFILIATE_STATUS_LABELS[s] })),
  ];

  return (
    <>
      <PageHeader
        title="Affiliates"
        description={
          program.enabled
            ? `Default commission: ${termsLabel(program.terms)}. ${program.applicationsOpen ? "Applications are open." : "Invite only."}`
            : "The program is off: links redirect but nothing is tracked."
        }
        actions={<AddAffiliateForm />}
      />
      <AffiliateTabs active="list" counts={{ payouts: totals.payoutRequests }} />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Active affiliates" value={formatNumber(totals.affiliates)} icon={Handshake} hint={totals.applications ? `${totals.applications} waiting for review` : "No applications waiting"} />
        <StatCard label="Clicks · 30 days" value={formatNumber(totals.clicks30)} icon={MousePointerClick} accent="sky" hint={`${formatNumber(totals.signups30)} sign-ups`} />
        <StatCard label="Referred sales · 30 days" value={money(totals.sales30Cents)} icon={BadgeDollarSign} accent="emerald" hint={`${money(totals.commission30Cents)} commission`} />
        <StatCard
          label="Owed to affiliates"
          value={money(totals.owedCents)}
          icon={Wallet}
          accent="amber"
          href={totals.payoutRequests ? "/admin/affiliates/payouts" : undefined}
          hint={totals.payoutRequests ? `${totals.payoutRequests} payout request${totals.payoutRequests === 1 ? "" : "s"} (${money(totals.payoutRequestedCents)})` : "On hold or ready to pay"}
        />
      </div>

      {!program.autoApprove && totals.awaitingApproval > 0 && (
        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-[0.84375rem] text-amber-950">
          <p className="flex-1">
            {totals.awaitingApproval} commission{totals.awaitingApproval === 1 ? " has" : "s have"} finished the hold period and {totals.awaitingApproval === 1 ? "needs" : "need"} your approval.
          </p>
          <ActionButton action={approveMatured} size="sm" variant="primary">
            Approve all
          </ActionButton>
        </div>
      )}

      <Card padded={false}>
        <div className="flex flex-wrap items-center gap-2 border-b border-stone-100 px-5 py-3">
          {filters.map((f) => (
            <Link
              key={f.label}
              href={f.key ? `/admin/affiliates?status=${f.key}` : "/admin/affiliates"}
              className={`rounded-full px-3 py-1 text-[0.78125rem] font-medium ${
                status === f.key ? "bg-ink-700 text-white" : "bg-stone-100 text-stone-700 hover:bg-stone-200"
              }`}
            >
              {f.label}
              {f.key === "pending" && totals.applications > 0 && ` (${totals.applications})`}
            </Link>
          ))}
          <form className="ml-auto" action="/admin/affiliates">
            {status && <input type="hidden" name="status" value={status} />}
            <input name="q" defaultValue={q} placeholder="Search name or email" aria-label="Search affiliates" className="h-8 w-52 rounded-lg border border-stone-300 px-3 text-[0.8125rem] focus:border-ink-500 focus:outline-none" />
          </form>
        </div>

        {rows.length === 0 ? (
          <EmptyState icon={Handshake} title={q || status ? "No affiliates match" : "No affiliates yet"}>
            {q || status ? "Try another filter." : "Add someone by their account email above, or turn on applications in Program settings."}
          </EmptyState>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px] text-left text-[0.84375rem]">
              <thead>
                <tr className="border-b border-stone-100 text-[0.71875rem] font-medium uppercase tracking-wider text-stone-500">
                  <th className="px-5 py-2.5 font-medium">Affiliate</th>
                  <th className="px-3 py-2.5 font-medium">Status</th>
                  <th className="px-3 py-2.5 font-medium">Commission</th>
                  <th className="px-3 py-2.5 text-right font-medium">Clicks</th>
                  <th className="px-3 py-2.5 text-right font-medium">Sign-ups</th>
                  <th className="px-3 py-2.5 text-right font-medium">Customers</th>
                  <th className="px-3 py-2.5 text-right font-medium">Sales</th>
                  <th className="px-3 py-2.5 text-right font-medium">Earned</th>
                  <th className="px-3 py-2.5 text-right font-medium">To pay</th>
                  <th className="w-10" />
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {rows.map((a) => (
                  <tr key={a.id} className="group relative hover:bg-stone-50">
                    <td className="px-5 py-3">
                      <Link href={`/admin/affiliates/${a.id}`} className="flex items-center gap-3 after:absolute after:inset-0">
                        <Avatar name={a.name} email={a.email} />
                        <span className="min-w-0">
                          <span className="block truncate font-medium text-stone-900">{a.name}</span>
                          <span className="block truncate text-[0.78125rem] text-stone-500">
                            {a.email} · joined <Time value={a.created_at} />
                          </span>
                        </span>
                      </Link>
                    </td>
                    <td className="px-3 py-3">
                      <Badge tone={STATUS_TONE[a.status]}>{AFFILIATE_STATUS_LABELS[a.status]}</Badge>
                    </td>
                    <td className="max-w-[200px] px-3 py-3 text-[0.78125rem] text-stone-600">{a.custom_terms ? termsOf(a) : <span className="text-stone-400">Program default</span>}</td>
                    <td className="px-3 py-3 text-right tabular-nums text-stone-600">{formatNumber(a.clicks)}</td>
                    <td className="px-3 py-3 text-right tabular-nums text-stone-600">{formatNumber(a.signups)}</td>
                    <td className="px-3 py-3 text-right tabular-nums text-stone-600">{formatNumber(a.customers)}</td>
                    <td className="px-3 py-3 text-right tabular-nums text-stone-600">{money(a.sales_cents)}</td>
                    <td className="px-3 py-3 text-right tabular-nums text-stone-900">{money(a.earned_cents)}</td>
                    <td className="px-3 py-3 text-right tabular-nums">
                      {a.requested_cents > 0 ? (
                        <span className="font-medium text-amber-700">{money(a.requested_cents)} requested</span>
                      ) : (
                        <span className="text-stone-600">{money(a.balance_cents)}</span>
                      )}
                    </td>
                    <td className="pr-4 text-stone-300 group-hover:text-stone-500">
                      <ChevronRight size={16} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <p className="flex items-center gap-1.5 text-[0.78125rem] text-stone-500">
        <UserPlus size={14} /> To add someone, they need a JinWriter account. You can also credit any customer to an affiliate from their user page.
      </p>
    </>
  );
}
