import AIWriterWorkspace from "@/components/ai-writer/AIWriterWorkspace";
import { requireUser } from "@/lib/auth/session";
import { getEntitlement } from "@/lib/billing/entitlements";
import { getPublicModels } from "@/lib/ai/models";

export default async function AIWriterPage() {
  const user = await requireUser();
  const { plan } = await getEntitlement(user.id);
  // Only public names and ids reach the browser; providers and real model ids stay on the server.
  const { models, defaultSlug } = await getPublicModels(plan.id);
  return <AIWriterWorkspace models={models} defaultSlug={defaultSlug} />;
}
