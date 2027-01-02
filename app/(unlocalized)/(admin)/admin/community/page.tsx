import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import CommunityModeration from "@/components/pages/admin/CommunityModeration";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Admin.moderation.metadata");
  return { title: t("community"), robots: { index: false, follow: false } };
}

export default function AdminCommunityPage() {
  return <CommunityModeration />;
}
