import AdminEngine from "@/components/admin/AdminEngine";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Engine Controls | JinWriter Admin",
};

export default function AdminEnginePage() {
  return <AdminEngine />;
}
