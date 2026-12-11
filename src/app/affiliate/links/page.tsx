import { Link2 } from "lucide-react";
import { requireActiveAffiliate } from "@/lib/affiliate/guard";
import { getProgram, listLinks } from "@/lib/affiliate/server";
import { DESTINATIONS, money } from "@/lib/affiliate/shared";
import { siteUrl } from "@/lib/billing/http";
import { formatNumber } from "@/lib/admin/format";
import { Badge, Card, EmptyState, PageHeader } from "@/components/admin/ui";
import { CopyLink, CreateLinkForm, EditLink } from "@/components/affiliate/AffiliateForms";

export const metadata = { title: "Links" };

export default async function AffiliateLinksPage() {
  const aff = await requireActiveAffiliate();
  const [links, site, program] = await Promise.all([listLinks(aff.id), siteUrl(), getProgram()]);

  return (
    <>
      <PageHeader
        title="Links"
        description={`Make a link for each place you share, so you can see which works best. Anyone who signs up within ${program.cookieDays} days of clicking is credited to you. You can add ?utm_source=… to any link.`}
        actions={<CreateLinkForm />}
      />
      <Card padded={false}>
        {links.length === 0 ? (
          <EmptyState icon={Link2} title="No links yet">Create your first link to start sharing.</EmptyState>
        ) : (
          <ul className="divide-y divide-stone-100">
            {links.map((l) => (
              <li key={l.id} className="space-y-3 px-5 py-4">
                <div className="flex flex-wrap items-center gap-3">
                  <div className="min-w-[240px] flex-1">
                    <CopyLink url={`${site}/r/${l.code}`} compact />
                  </div>
                  {!l.active && <Badge>Off</Badge>}
                  <EditLink link={l} />
                </div>
                <p className="text-[0.78125rem] text-stone-500">
                  {l.label && <span className="font-medium text-stone-700">{l.label} · </span>}
                  Sends to {DESTINATIONS.find((d) => d.path === l.destination)?.label ?? l.destination}
                </p>
                <dl className="grid grid-cols-2 gap-3 text-[0.78125rem] sm:grid-cols-5">
                  {[
                    ["Clicks", formatNumber(l.clicks)],
                    ["Sign-ups", formatNumber(l.signups)],
                    ["Paying customers", formatNumber(l.customers)],
                    ["Sales generated", money(l.sales_cents)],
                    ["You earned", money(l.earned_cents)],
                  ].map(([k, v]) => (
                    <div key={k} className="rounded-lg bg-stone-50 px-3 py-2">
                      <dt className="text-stone-500">{k}</dt>
                      <dd className="text-[0.875rem] font-medium tabular-nums text-stone-900">{v}</dd>
                    </div>
                  ))}
                </dl>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </>
  );
}
