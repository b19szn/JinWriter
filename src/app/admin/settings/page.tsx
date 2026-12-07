import { requireAdmin } from "@/lib/auth/session";
import { getSiteSettings } from "@/lib/settings";
import SettingsForm from "@/components/admin/SettingsForm";
import { PageHeader } from "@/components/admin/ui";

export const metadata = { title: "Site settings" };

export default async function AdminSettingsPage() {
  await requireAdmin();
  const settings = await getSiteSettings();

  return (
    <>
      <PageHeader
        title="Site settings"
        description="Switches that change JinWriter for everyone. Saved changes go live immediately and are recorded in the audit log."
      />
      <div className="max-w-3xl">
        <SettingsForm initial={settings} />
      </div>
    </>
  );
}
