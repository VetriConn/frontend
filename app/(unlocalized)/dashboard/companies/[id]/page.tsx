import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import CompanyWorkspace from "@/components/pages/companies/CompanyWorkspace";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("App.companies.meta");
  return {
    title: t("manage"),
    robots: { index: false, follow: false },
  };
}

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function CompanyPage({ params }: PageProps) {
  const { id } = await params;
  return <CompanyWorkspace companyId={id} />;
}
