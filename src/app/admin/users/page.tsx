import AdminUsers from "@/components/admin/AdminUsers";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "User Management | JinWriter Admin",
};

export default function AdminUsersPage() {
  return <AdminUsers />;
}
