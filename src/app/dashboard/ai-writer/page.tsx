import AIWriterWorkspace from "@/components/ai-writer/AIWriterWorkspace";
import { requireUser } from "@/lib/auth/session";

export default async function AIWriterPage() {
  await requireUser();
  return <AIWriterWorkspace />;
}
