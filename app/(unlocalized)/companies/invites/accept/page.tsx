import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import AcceptCompanyInvite from "@/components/pages/companies/AcceptCompanyInvite";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("App.companies.meta");
  return {
    title: t("acceptInvite"),
    robots: { index: false, follow: false },
  };
}

/**
 * Destination for company hiring-team invite emails, which link here as
 * `/companies/invites/accept?token=…` — a query param, not a path segment.
 */
export default function AcceptCompanyInvitePage() {
  return (
    <Suspense>
      <AcceptCompanyInvite />
    </Suspense>
  );
}
