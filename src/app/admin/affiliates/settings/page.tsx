import { requireAdmin } from "@/lib/auth/session";
import { getProgram, getProgramTotals } from "@/lib/affiliate/server";
import { siteUrl } from "@/lib/billing/http";
import { PageHeader } from "@/components/admin/ui";
import { ProgramForm } from "@/components/admin/AffiliateForms";
import AffiliateTabs from "@/components/admin/AffiliateTabs";

export const metadata = { title: "Affiliate program settings" };

export default async function AdminAffiliateSettingsPage() {
  await requireAdmin();
  const [program, totals, site] = await Promise.all([getProgram(), getProgramTotals(), siteUrl()]);
  return (
    <>
      <PageHeader
        title="Affiliates"
        description={`Affiliate links look like ${site}/r/name. Affiliates manage everything at ${site}/affiliate.`}
      />
      <AffiliateTabs active="settings" counts={{ payouts: totals.payoutRequests }} />
      <div className="max-w-3xl">
        <ProgramForm program={program} />
      </div>
    </>
  );
}
