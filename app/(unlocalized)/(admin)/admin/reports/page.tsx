import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import ReportsQueue from "@/components/pages/admin/ReportsQueue";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Admin.moderation.metadata");
  return { title: t("reports"), robots: { index: false, follow: false } };
}

export default function AdminReportsPage() {
  return <ReportsQueue />;
}
