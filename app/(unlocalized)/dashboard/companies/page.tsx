import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import MyCompanies from "@/components/pages/companies/MyCompanies";
import CompanyTourAutoStart from "@/components/tour/CompanyTourAutoStart";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("App.companies.meta");
  return {
    title: t("list"),
    robots: { index: false, follow: false },
  };
}

export default function CompaniesPage() {
  return (
    <>
      <MyCompanies />
      {/* Runs the company tour on a first visit. The TourProvider it needs is
          already in the dashboard layout. */}
      <CompanyTourAutoStart />
    </>
  );
}
