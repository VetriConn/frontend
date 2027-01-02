import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import AcceptInviteForm from "@/components/pages/admin/AcceptInviteForm";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Admin.people.meta");
  return {
    title: t("inviteTitle"),
    robots: { index: false, follow: false },
  };
}

interface PageProps {
  params: Promise<{ token: string }>;
}

export default async function AcceptAdminInvitePage({ params }: PageProps) {
  const { token } = await params;
  return <AcceptInviteForm token={token} />;
}
