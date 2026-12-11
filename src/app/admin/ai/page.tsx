import { AlertTriangle } from "lucide-react";
import { requireAdmin } from "@/lib/auth/session";
import { activeKeyId } from "@/lib/billing/secretbox";
import { getPlans } from "@/lib/billing/plans";
import { getAdminData } from "@/lib/ai/models";
import { PageHeader } from "@/components/admin/ui";
import AISettings from "@/components/admin/AISettings";
import DetectorSettings from "@/components/admin/DetectorSettings";
import HumanizerSettings from "@/components/admin/HumanizerSettings";
import { getHumanizerConfig } from "@/lib/humanizer/config";
import { getDetectorAdminView } from "@/lib/detector/config";

export const metadata = { title: "AI models" };

export default async function AdminAIPage() {
  await requireAdmin();
  const [{ providers, models }, plans, detector, humanizer] = await Promise.all([
    getAdminData(),
    getPlans(),
    getDetectorAdminView(),
    getHumanizerConfig(),
  ]);
  const live = models.filter((m) => m.enabled && providers.find((p) => p.id === m.providerId)?.enabled);

  return (
    <>
      <PageHeader
        title="AI models"
        description={
          live.length
            ? `AI Writer offers: ${live.map((m) => m.displayName).join(", ")}. Customers only ever see these names.`
            : "Connect a provider, then add a model with the name customers should see (for example “Jin 5.2”)."
        }
      />

      {activeKeyId() === "d" && (
        <div className="flex gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-[0.8125rem] text-amber-950">
          <AlertTriangle size={17} className="mt-px shrink-0 text-amber-600" aria-hidden="true" />
          <p>
            API keys are encrypted with a key derived from your database URL because <code>APP_SECRET</code> isn&apos;t set. For
            stronger protection, add a long random <code>APP_SECRET</code> environment variable, redeploy, and re-enter your keys.
          </p>
        </div>
      )}

      <AISettings providers={providers} models={models} plans={plans.map((p) => ({ id: p.id, name: p.name }))} />

      <HumanizerSettings models={humanizer.models} aiModels={models} />

      <DetectorSettings config={detector} models={models} />
    </>
  );
}
