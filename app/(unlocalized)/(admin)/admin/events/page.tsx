import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import EventsManager from "@/components/pages/admin/EventsManager";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Admin.content.meta");
  return { title: t("events"), robots: { index: false, follow: false } };
}

export default function AdminEventsPage() {
  return <EventsManager />;
}
