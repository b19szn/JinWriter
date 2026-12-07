import DashboardHome from "@/components/dashboard/DashboardHome";
import { requireUser } from "@/lib/auth/session";

export default async function DashboardPage() {
  await requireUser();
  return <DashboardHome />;
}
