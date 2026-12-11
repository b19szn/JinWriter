import { Users } from "lucide-react";
import { requireActiveAffiliate } from "@/lib/affiliate/guard";
import { listReferrals } from "@/lib/affiliate/server";
import { maskEmail, money } from "@/lib/affiliate/shared";
import { Badge, Card, EmptyState, PageHeader, Pagination, Time, pageParam } from "@/components/admin/ui";

export const metadata = { title: "Referrals" };

const PAGE_SIZE = 25;

export default async function AffiliateReferralsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const aff = await requireActiveAffiliate();
  const page = pageParam((await searchParams).page);
  const { rows, total } = await listReferrals(aff.id, page, PAGE_SIZE);

  return (
    <>
      <PageHeader title="Referrals" description="People who signed up through your links, what they paid, and your share. Emails are partly hidden for their privacy." />
      <Card padded={false}>
        {rows.length === 0 ? (
          <EmptyState icon={Users} title="No sign-ups yet">When someone signs up through one of your links, they&apos;ll appear here.</EmptyState>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-left text-[0.84375rem]">
                <thead>
                  <tr className="border-b border-stone-100 text-[0.71875rem] font-medium uppercase tracking-wider text-stone-500">
                    <th className="px-5 py-2.5 font-medium">Customer</th>
                    <th className="px-3 py-2.5 font-medium">Joined</th>
                    <th className="px-3 py-2.5 font-medium">Link</th>
                    <th className="px-3 py-2.5 font-medium">Plan</th>
                    <th className="px-3 py-2.5 text-right font-medium">Sales</th>
                    <th className="px-3 py-2.5 text-right font-medium">You earned</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {rows.map((r) => (
                    <tr key={r.id}>
                      <td className="px-5 py-3 font-medium text-stone-900">{maskEmail(r.email)}</td>
                      <td className="px-3 py-3 text-stone-600">
                        <Time value={r.referred_at} />
                      </td>
                      <td className="px-3 py-3 font-mono text-[0.78125rem] text-stone-600">{r.link_code ?? "—"}</td>
                      <td className="px-3 py-3">{r.paid_plan ? <Badge tone="green">Paying</Badge> : <Badge>Free</Badge>}</td>
                      <td className="px-3 py-3 text-right tabular-nums text-stone-600">{money(r.sales_cents)}</td>
                      <td className="px-3 py-3 text-right tabular-nums font-medium text-stone-900">{money(r.earned_cents)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="border-t border-stone-100">
              <Pagination page={page} pageSize={PAGE_SIZE} total={total} basePath="/affiliate/referrals" params={{}} />
            </div>
          </>
        )}
      </Card>
    </>
  );
}
