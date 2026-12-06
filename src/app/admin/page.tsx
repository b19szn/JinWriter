import AdminOverview from "@/components/admin/AdminOverview";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Admin Overview | JinWriter",
  description: "System health, KPIs, and infrastructure status for JinWriter admin.",
};

export default function AdminPage() {
  return <AdminOverview />;
}
