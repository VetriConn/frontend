import type { Metadata } from "next";
import NewsManager from "@/components/pages/admin/NewsManager";

export const metadata: Metadata = {
  title: "News",
  robots: { index: false, follow: false },
};

export default function AdminNewsPage() {
  return <NewsManager />;
}
