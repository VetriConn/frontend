import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import NewsManager from "@/components/pages/admin/NewsManager";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Admin.content.meta");
  return { title: t("news"), robots: { index: false, follow: false } };
}

export default function AdminNewsPage() {
  return <NewsManager />;
}
