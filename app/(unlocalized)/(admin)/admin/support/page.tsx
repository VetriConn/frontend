import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import SupportTickets from "@/components/pages/admin/SupportTickets";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Admin.content.meta");
  return { title: t("support"), robots: { index: false, follow: false } };
}

export default function AdminSupportPage() {
  return <SupportTickets />;
}
