import HumanizerWorkspace from "@/components/humanizer/HumanizerWorkspace";
import { requireUser } from "@/lib/auth/session";

export default async function HumanizerPage() {
  await requireUser();
  return <HumanizerWorkspace />;
}
