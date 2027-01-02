import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import JobsTable from "@/components/pages/admin/JobsTable";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Admin.moderation.metadata");
  return { title: t("jobs"), robots: { index: false, follow: false } };
}

export default function AdminJobsPage() {
  // The table reads a deep-link query param, so it needs a Suspense boundary.
  return (
    <Suspense>
      <JobsTable />
    </Suspense>
  );
}
