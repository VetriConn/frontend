import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { buildPageMetadata } from "@/lib/seo";
import { resolveLocale } from "@/i18n/params";

type Props = {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
};

/**
 * Carries the sign-up page's metadata.
 *
 * The page itself is "use client" (it lazy-loads the wizard), so it cannot
 * export generateMetadata. It had none at all before, which meant the one
 * page the site most wants found in search appeared as the bare site name
 * with the site-wide description.
 */
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const locale = await resolveLocale(params);
  const t = await getTranslations({ locale, namespace: "Metadata" });

  return buildPageMetadata({
    locale,
    title: t("signupTitle"),
    description: t("signupDescription"),
    path: "/signup",
  });
}

export default async function SignupLayout({ children, params }: Props) {
  setRequestLocale(await resolveLocale(params));
  return <>{children}</>;
}
