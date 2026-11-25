import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ForgotPassword } from "@/components/pages/auth/ForgotPassword";
import { buildPageMetadata } from "@/lib/seo";
import { resolveLocale } from "@/i18n/params";

type Props = { params: Promise<{ locale: string }> };

/**
 * This page carried no metadata before, so it inherited the site default
 * and appeared in search results as the bare site name. It has a title and
 * description now, in both languages.
 */
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const locale = await resolveLocale(params);
  const t = await getTranslations({ locale, namespace: "Metadata" });

  return buildPageMetadata({
    locale,
    title: t("forgotPasswordTitle"),
    description: t("forgotPasswordDescription"),
    path: "/forgot-password",
  });
}

export default async function ForgotPasswordPage({ params }: Props) {
  setRequestLocale(await resolveLocale(params));
  return <ForgotPassword />;
}
