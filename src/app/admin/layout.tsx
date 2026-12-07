import type { Metadata } from "next";
import AdminShell from "@/components/admin/AdminShell";
import { AdminToaster } from "@/components/admin/actions-ui";
import { requireAdmin } from "@/lib/auth/session";
import { getSiteSettings } from "@/lib/settings";
import { countAwaitingReview } from "@/lib/admin/billing-queries";
import { countAffiliateTodo } from "@/lib/affiliate/server";

export const metadata: Metadata = {
  title: { default: "Admin | JinWriter", template: "%s | JinWriter Admin" },
  robots: { index: false, follow: false },
};

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  // Keeps the admin shell from rendering for non-admins. Each admin page also calls
  // requireAdmin() itself, because layouts don't re-run on client navigation, and
  // every server action re-checks too.
  const admin = await requireAdmin();
  const [settings, paymentsToReview, affiliateTodo] = await Promise.all([getSiteSettings(), countAwaitingReview(), countAffiliateTodo()]);

  return (
    <AdminToaster>
      <AdminShell
        admin={{ name: admin.name, email: admin.email }}
        flags={{ maintenance: settings.maintenance.enabled, signupsClosed: !settings.signupsEnabled, paymentsToReview, affiliateTodo }}
      >
        {children}
      </AdminShell>
    </AdminToaster>
  );
}
