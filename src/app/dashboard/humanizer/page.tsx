import HumanizerWorkspace from "@/components/humanizer/HumanizerWorkspace";
import { requireUser } from "@/lib/auth/session";
import { getEntitlement } from "@/lib/billing/entitlements";
import { defaultModelId, getHumanizerConfig, publicModels } from "@/lib/humanizer/config";

export default async function HumanizerPage() {
  const user = await requireUser();
  const [config, ent] = await Promise.all([getHumanizerConfig(), getEntitlement(user.id)]);
  const models = publicModels(config, ent.paid);
  return <HumanizerWorkspace models={models} defaultModel={defaultModelId(models)} />;
}
