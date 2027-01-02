import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import CompanyApplicationForm from "@/components/pages/companies/CompanyApplicationForm";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("App.companies.meta");
  return {
    title: t("apply"),
    robots: { index: false, follow: false },
  };
}

export default function CompanyApplyPage() {
  return <CompanyApplicationForm />;
}
