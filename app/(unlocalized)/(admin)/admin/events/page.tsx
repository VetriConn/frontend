import type { Metadata } from "next";
import EventsManager from "@/components/pages/admin/EventsManager";

export const metadata: Metadata = {
  title: "Events",
  robots: { index: false, follow: false },
};

export default function AdminEventsPage() {
  return <EventsManager />;
}
