import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { buildPageMetadata } from "@/lib/seo";
import { resolveLocale } from "@/i18n/params";

type Props = {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
};

/**
 * This layout exists only to carry the page's metadata. The job board page is a client
 * component, and a client component cannot export generateMetadata.
 */
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const locale = await resolveLocale(params);
  const t = await getTranslations({ locale, namespace: "Metadata" });

  return buildPageMetadata({
    locale,
    title: t("jobsTitle"),
    description: t("jobsDescription"),
    path: "/jobs",
    keywords: [
      "veteran jobs Canada",
      "retiree jobs",
      "senior employment",
      "part-time jobs veterans",
    ],
  });
}

export default async function JobsLayout({ children, params }: Props) {
  const locale = await resolveLocale(params);
  setRequestLocale(locale);

  return <>{children}</>;
}
