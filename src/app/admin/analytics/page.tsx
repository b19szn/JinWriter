import AdminAnalytics from "@/components/admin/AdminAnalytics";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Analytics | JinWriter Admin",
};

export default function AdminAnalyticsPage() {
  return <AdminAnalytics />;
}
