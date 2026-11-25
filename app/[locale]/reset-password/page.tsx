import type { Metadata } from "next";
import { Suspense } from "react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ResetPassword } from "@/components/pages/auth/ResetPassword";
import { buildPageMetadata } from "@/lib/seo";
import { resolveLocale } from "@/i18n/params";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const locale = await resolveLocale(params);
  const t = await getTranslations({ locale, namespace: "Metadata" });

  return buildPageMetadata({
    locale,
    title: t("resetPasswordTitle"),
    description: t("resetPasswordDescription"),
    path: "/reset-password",
  });
}

export default async function ResetPasswordPage({ params }: Props) {
  setRequestLocale(await resolveLocale(params));

  // ResetPassword reads the token from useSearchParams, which needs a
  // Suspense boundary to keep this route statically rendered.
  return (
    <Suspense fallback={null}>
      <ResetPassword />
    </Suspense>
  );
}
