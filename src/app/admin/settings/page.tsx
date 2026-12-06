import AdminSettings from "@/components/admin/AdminSettings";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "System Settings | JinWriter Admin",
};

export default function AdminSettingsPage() {
  return <AdminSettings />;
}
