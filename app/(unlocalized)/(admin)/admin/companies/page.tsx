import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import CompanyReviewQueue from "@/components/pages/admin/CompanyReviewQueue";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Admin.moderation.metadata");
  return { title: t("companies"), robots: { index: false, follow: false } };
}

export default function AdminCompaniesPage() {
  // The table reads a deep-link query param, so it needs a Suspense boundary.
  return (
    <Suspense>
      <CompanyReviewQueue />
    </Suspense>
  );
}
