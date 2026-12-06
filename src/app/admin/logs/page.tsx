import AdminLogs from "@/components/admin/AdminLogs";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Audit Logs | JinWriter Admin",
};

export default function AdminLogsPage() {
  return <AdminLogs />;
}
