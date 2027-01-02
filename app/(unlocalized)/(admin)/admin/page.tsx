import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import AdminDashboard from "@/components/pages/admin/AdminDashboard";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Admin.moderation.metadata");
  return { title: t("dashboard"), robots: { index: false, follow: false } };
}

export default function AdminDashboardPage() {
  return <AdminDashboard />;
}
