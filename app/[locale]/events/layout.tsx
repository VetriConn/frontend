import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { buildPageMetadata } from "@/lib/seo";
import { resolveLocale } from "@/i18n/params";

type Props = {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
};

/**
 * Carries the events list's metadata, the way app/[locale]/jobs/layout.tsx
 * does for the board. A list page's canonical URL and description belong to
 * the route rather than to a particular set of filters, so they sit here and
 * the page itself only reads searchParams.
 */
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const locale = await resolveLocale(params);
  const t = await getTranslations({ locale, namespace: "Metadata" });

  return buildPageMetadata({
    locale,
    title: t("eventsTitle"),
    description: t("eventsDescription"),
    path: "/events",
    keywords: [
      "veteran events Canada",
      "career fairs for veterans",
      "events for retirees",
      "Remembrance Day events",
    ],
  });
}

export default async function EventsLayout({ children, params }: Props) {
  // R30: a page and its layout render independently, so both call this.
  setRequestLocale(await resolveLocale(params));
  return <>{children}</>;
}
