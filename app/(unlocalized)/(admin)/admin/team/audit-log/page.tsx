import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import AuditLog from "@/components/pages/admin/AuditLog";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Admin.people.meta");
  return {
    title: t("auditTitle"),
    robots: { index: false, follow: false },
  };
}

export default function AdminAuditLogPage() {
  return <AuditLog />;
}
