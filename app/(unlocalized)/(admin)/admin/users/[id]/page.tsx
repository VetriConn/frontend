import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import AdminUserDetail from "@/components/pages/admin/AdminUserDetail";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Admin.people.meta");
  return {
    title: t("userTitle"),
    robots: { index: false, follow: false },
  };
}

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function AdminUserDetailPage({ params }: PageProps) {
  const { id } = await params;
  return <AdminUserDetail userId={id} />;
}
