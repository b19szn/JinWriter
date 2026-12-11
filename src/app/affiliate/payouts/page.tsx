import { Wallet } from "lucide-react";
import { requireActiveAffiliate } from "@/lib/affiliate/guard";
import { getAffiliateStats, getProgram, listPayouts, syncCommissions } from "@/lib/affiliate/server";
import { money, PAYOUT_STATUS_LABELS } from "@/lib/affiliate/shared";
import { cancelPayoutRequest } from "@/app/actions/affiliate";
import { ActionButton } from "@/components/admin/actions-ui";
import { Badge, Card, EmptyState, PageHeader, Time } from "@/components/admin/ui";
import { PAYOUT_TONE } from "@/components/admin/AffiliateTabs";
import { PayoutDetailsForm, RequestPayoutButton } from "@/components/affiliate/AffiliateForms";

export const metadata = { title: "Payouts" };

export default async function AffiliatePayoutsPage() {
  const aff = await requireActiveAffiliate();
  await syncCommissions();
  const [stats, payouts, program] = await Promise.all([getAffiliateStats(aff.id), listPayouts(aff.id), getProgram()]);
  const open = payouts.find((p) => p.status === "requested");

  return (
    <>
      <PageHeader title="Payouts" description={`Request a payout once ${money(program.minPayoutCents)} is ready. We pay with the method you choose below.`} />

      <div className="grid gap-6 lg:grid-cols-5">
        <div className="space-y-6 lg:col-span-3">
          <Card>
            <dl className="grid grid-cols-3 gap-4">
              {[
                ["Ready to pay", stats.balanceCents],
                ["On hold", stats.pendingCents],
                ["Paid so far", stats.paidCents],
              ].map(([k, v]) => (
                <div key={k as string}>
                  <dt className="text-[0.75rem] text-stone-500">{k}</dt>
                  <dd className="mt-1 text-[1.375rem] font-medium tabular-nums text-stone-900">{money(v as number)}</dd>
                </div>
              ))}
            </dl>
            <div className="mt-5 border-t border-stone-100 pt-4">
              {open ? (
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="text-[0.84375rem] text-stone-700">
                    Your request for <strong>{money(open.amount_cents)}</strong> is being processed (sent <Time value={open.requested_at} />).
                  </p>
                  <ActionButton action={cancelPayoutRequest} fields={{ id: open.id }} size="sm" variant="ghost">
                    Cancel request
                  </ActionButton>
                </div>
              ) : (
                <RequestPayoutButton balance={stats.balanceCents} min={program.minPayoutCents} ready={!!aff.payout_method && !!aff.payout_details} />
              )}
            </div>
          </Card>

          <Card title="History" padded={false}>
            {payouts.length === 0 ? (
              <EmptyState icon={Wallet} title="No payouts yet" />
            ) : (
              <ul className="divide-y divide-stone-100">
                {payouts.map((p) => (
                  <li key={p.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-5 py-3">
                    <div className="min-w-0 flex-1">
                      <p className="text-[0.84375rem] text-stone-900">
                        {p.method || "Payout"} <span className="text-stone-500">· {p.commissions} commission{p.commissions === 1 ? "" : "s"}</span>
                      </p>
                      <p className="text-[0.75rem] text-stone-500">
                        <Time value={p.processed_at ?? p.requested_at} />
                        {p.reference && ` · ref ${p.reference}`}
                        {p.status === "rejected" && p.admin_note && ` · ${p.admin_note}`}
                      </p>
                    </div>
                    <Badge tone={PAYOUT_TONE[p.status]}>{PAYOUT_STATUS_LABELS[p.status]}</Badge>
                    <span className="w-24 text-right text-[0.875rem] font-medium tabular-nums text-stone-900">{money(p.amount_cents)}</span>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>

        <div className="lg:col-span-2">
          <Card title="Payout details" description="Where we send your money. Only you and JinWriter admins can see this.">
            <PayoutDetailsForm methods={program.payoutMethods} method={aff.payout_method} details={aff.payout_details} />
          </Card>
        </div>
      </div>
    </>
  );
}
