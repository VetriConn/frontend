import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import AdminCommunityPostDetail from "@/components/pages/admin/AdminCommunityPostDetail";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Admin.moderation.metadata");
  return { title: t("communityPost"), robots: { index: false, follow: false } };
}

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function AdminCommunityPostDetailPage({
  params,
}: PageProps) {
  const { id } = await params;
  return <AdminCommunityPostDetail postId={id} />;
}
