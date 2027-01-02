import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import UserManagement from "@/components/pages/admin/UserManagement";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Admin.people.meta");
  return {
    title: t("usersTitle"),
    robots: { index: false, follow: false },
  };
}

export default function AdminUsersPage() {
  return <UserManagement />;
}
