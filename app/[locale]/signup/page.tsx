"use client";

import { Suspense } from "react";
import dynamic from "next/dynamic";
import { useTranslations } from "next-intl";

/**
 * What the screen shows while the wizard's code arrives. One component for
 * both waits below, and it reads the catalogue: the word under the spinner
 * was typed here twice, in English, on a page a French reader signs up on.
 */
function SignupLoading() {
  const t = useTranslations("Common");
  return (
    <div className="min-h-screen flex items-center justify-center bg-[#FBFAF9]">
      <div className="text-center">
        <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
        <p className="text-gray-600">{t("loading")}</p>
      </div>
    </div>
  );
}

// Lazy load SignupWizard for better code splitting
const SignupWizard = dynamic(
  () => import("@/components/pages/auth/signup/SignupWizard").then((mod) => ({ default: mod.SignupWizard })),
  { loading: () => <SignupLoading /> },
);

export default function SignUpPage() {
  return (
    <Suspense fallback={<SignupLoading />}>
      <SignupWizard />
    </Suspense>
  );
}
