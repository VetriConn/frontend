import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import AdminSettingsPage from "@/components/pages/admin/AdminSettingsPage";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Admin.content.meta");
  return { title: t("settings"), robots: { index: false, follow: false } };
}

export default function AdminSettings() {
  return <AdminSettingsPage />;
}
