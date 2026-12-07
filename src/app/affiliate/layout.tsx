import type { Metadata } from "next";
import { requireUser } from "@/lib/auth/session";
import { getAffiliateByUser } from "@/lib/affiliate/server";
import { AdminToaster } from "@/components/admin/actions-ui";
import AffiliateShell from "@/components/affiliate/AffiliateShell";

export const metadata: Metadata = {
  title: { default: "Affiliate dashboard | JinWriter", template: "%s | JinWriter Affiliate" },
  robots: { index: false, follow: false },
};

export default async function AffiliateLayout({ children }: { children: React.ReactNode }) {
  // Chrome only. Each page checks access itself, because layouts don't re-run on client navigation.
  const user = await requireUser();
  const aff = await getAffiliateByUser(user.id);
  return (
    <AdminToaster>
      <AffiliateShell user={{ name: user.name, email: user.email }} active={aff?.status === "active"}>
        {children}
      </AffiliateShell>
    </AdminToaster>
  );
}
