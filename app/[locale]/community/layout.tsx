import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { buildPageMetadata } from "@/lib/seo";
import { resolveLocale } from "@/i18n/params";

type Props = {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const locale = await resolveLocale(params);
  const t = await getTranslations({ locale, namespace: "Metadata" });

  return buildPageMetadata({
    locale,
    title: t("communityTitle"),
    description: t("communityDescription"),
    path: "/community",
    keywords: [
      "veteran community Canada",
      "events for veterans",
      "news for veterans",
      "community for retirees",
    ],
  });
}

export default async function CommunityLayout({ children, params }: Props) {
  // R30: a page and its layout render independently, so both call this.
  setRequestLocale(await resolveLocale(params));
  return <>{children}</>;
}
