import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { buildPageMetadata } from "@/lib/seo";
import { resolveLocale } from "@/i18n/params";

type Props = {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
};

/**
 * Carries the news list's metadata, the way app/[locale]/events/layout.tsx and
 * app/[locale]/jobs/layout.tsx do. A list page's canonical URL and description
 * belong to the route rather than to a particular topic filter, so they sit
 * here and the page itself only reads searchParams.
 */
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const locale = await resolveLocale(params);
  const t = await getTranslations({ locale, namespace: "Metadata" });

  return buildPageMetadata({
    locale,
    title: t("newsTitle"),
    description: t("newsDescription"),
    path: "/news",
    keywords: [
      "veterans news Canada",
      "Veterans Affairs Canada announcements",
      "National Defence news",
      "news for seniors Canada",
    ],
  });
}

export default async function NewsLayout({ children, params }: Props) {
  // R30: a page and its layout render independently, so both call this.
  setRequestLocale(await resolveLocale(params));
  return <>{children}</>;
}
