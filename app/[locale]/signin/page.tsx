import type { Metadata } from "next";
import { Suspense } from "react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { SignIn } from "@/components/pages/auth/SignIn";
import { buildPageMetadata } from "@/lib/seo";
import { resolveLocale } from "@/i18n/params";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const locale = await resolveLocale(params);
  const t = await getTranslations({ locale, namespace: "Metadata" });

  return buildPageMetadata({
    locale,
    title: t("signinTitle"),
    description: t("signinDescription"),
    path: "/signin",
  });
}

export default async function SignInPage({ params }: Props) {
  const locale = await resolveLocale(params);
  setRequestLocale(locale);

  // SignIn reads the `redirect` param via useSearchParams, which needs a
  // Suspense boundary to keep this route statically rendered.
  //
  // The landmark is here because the screen has none of its own. Sign-up,
  // forgot-password and reset-password each render theirs inside the
  // component; this one never did, so "Skip to main content" pointed at an
  // id that was not on the page. The whole screen is the content (there is
  // no site navigation on it), so the landmark wraps all of it.
  return (
    <main id="main-content">
      <Suspense>
        <SignIn />
      </Suspense>
    </main>
  );
}
