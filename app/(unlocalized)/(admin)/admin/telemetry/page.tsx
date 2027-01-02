import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import AdminTelemetry from "@/components/pages/admin/AdminTelemetry";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Admin.content.meta");
  return { title: t("telemetry"), robots: { index: false, follow: false } };
}

export default function AdminTelemetryPage() {
  return <AdminTelemetry />;
}
