import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { buildPageMetadata } from "@/lib/seo";
import { resolveLocale } from "@/i18n/params";

type Props = {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
};

/**
 * This layout exists only to carry the page's metadata. The /about page is a client
 * component, and a client component cannot export generateMetadata.
 */
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const locale = await resolveLocale(params);
  const t = await getTranslations({ locale, namespace: "Metadata" });

  return buildPageMetadata({
    locale,
    title: t("aboutTitle"),
    description: t("aboutDescription"),
    path: "/about",
    keywords: [
      "about Vetriconn",
      "veteran jobs Canada",
      "retiree employment mission",
      "Canadian workforce",
    ],
  });
}

export default async function AboutLayout({ children, params }: Props) {
  const locale = await resolveLocale(params);
  setRequestLocale(locale);

  return <>{children}</>;
}
