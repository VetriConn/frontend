import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import AdminNotifications from "@/components/pages/admin/AdminNotifications";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Admin.content.meta");
  return { title: t("notifications"), robots: { index: false, follow: false } };
}

export default function AdminNotificationsPage() {
  return <AdminNotifications />;
}
