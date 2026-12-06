import AdminApiKeys from "@/components/admin/AdminApiKeys";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "API Keys & Extensions | JinWriter Admin",
};

export default function AdminApiKeysPage() {
  return <AdminApiKeys />;
}
