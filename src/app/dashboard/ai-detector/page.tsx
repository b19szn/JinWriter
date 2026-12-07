import AIDetectorWorkspace from "@/components/ai-detector/AIDetectorWorkspace";
import { requireUser } from "@/lib/auth/session";

export default async function AIDetectorPage() {
  await requireUser();
  return <AIDetectorWorkspace />;
}
