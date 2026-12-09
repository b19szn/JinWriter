import { headers } from "next/headers";
import { requireAdmin } from "@/lib/auth/session";
import { getSiteSettings } from "@/lib/settings";
import { GOOGLE_CALLBACK_PATH, getGoogleConfig, getGoogleStored } from "@/lib/auth/google";
import { open } from "@/lib/billing/secretbox";
import SettingsForm from "@/components/admin/SettingsForm";
import GoogleAuthSettings from "@/components/admin/GoogleAuthSettings";
import { PageHeader } from "@/components/admin/ui";

export const metadata = { title: "Site settings" };

export default async function AdminSettingsPage() {
  await requireAdmin();
  const [settings, stored, config, h] = await Promise.all([getSiteSettings(), getGoogleStored(), getGoogleConfig(), headers()]);
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  const origin = `${proto}://${host}`;
  const secret = open(stored.secrets).clientSecret ?? "";

  return (
    <>
      <PageHeader
        title="Site settings"
        description="Switches that change JinWriter for everyone. Saved changes go live immediately and are recorded in the audit log."
      />
      <div className="max-w-3xl space-y-6">
        <SettingsForm initial={settings} />
        <GoogleAuthSettings
          view={{
            enabled: config.enabled,
            clientId: stored.clientId,
            clientSecret: { set: Boolean(secret), hint: secret ? `…${secret.slice(-4)}` : "" },
            source: config.source,
            origin,
            redirectUri: `${origin}${GOOGLE_CALLBACK_PATH}`,
          }}
        />
      </div>
    </>
  );
}
