import AdminFinancials from "@/components/admin/AdminFinancials";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Revenue & Plans | JinWriter Admin",
};

export default function AdminFinancialsPage() {
  return <AdminFinancials />;
}
