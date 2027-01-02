import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import AdminTeam from "@/components/pages/admin/AdminTeam";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Admin.people.meta");
  return {
    title: t("teamTitle"),
    robots: { index: false, follow: false },
  };
}

export default function AdminTeamPage() {
  return <AdminTeam />;
}
