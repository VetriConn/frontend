"use client";

import { Suspense } from "react";
import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { AuthHeader } from "@/components/ui/AuthHeader";
import { AccountReadyPanel } from "@/components/pages/auth/AccountReadyPanel";
import { getApiUrl } from "@/lib/api-config";
import Link from "next/link";

function VerifyingSpinner() {
  const t = useTranslations("App.settings.emailVerification");

  return (
    <>
      <div className="w-16 h-16 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-6"></div>
      <h1 className="text-2xl font-bold text-gray-800 mb-2">
        {t("verifyingTitle")}
      </h1>
      <p className="text-gray-600">
        {t("verifyingBody")}
      </p>
    </>
  );
}

/** Why verification failed: our own reason, or the API's sentence. */
type Failure =
  | { reason: "failedBody" | "errored" | "noToken" }
  | { message: string };

function EmailVerificationContent() {
  const t = useTranslations("App.settings.emailVerification");
  const searchParams = useSearchParams();
  const [status, setStatus] = useState<"loading" | "success" | "error">(
    "loading",
  );
  const [failure, setFailure] = useState<Failure | null>(null);
  const token = searchParams.get("token");

  const verifyEmail = async (token: string) => {
    try {
      const response = await fetch(getApiUrl("/api/v1/auth/verify-email"), {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          // CSRF marker required on cookie-authenticated mutations (the SPA is
          // often signed in when it lands here after sign-up). This page uses a
          // raw fetch instead of apiFetch, so the header must be set explicitly.
          "X-Requested-With": "XMLHttpRequest",
        },
        body: JSON.stringify({ token }),
        credentials: "include",
      });

      const data = await response.json();

      if (response.ok && data.success) {
        setStatus("success");
        // The panel owns what happens next, countdown included. This used to
        // push to /auth/welcome after 2s while the copy on screen promised
        // the sign-in page — two different destinations, one of them named.
      } else {
        setStatus("error");
        setFailure(
          data.message ? { message: data.message } : { reason: "failedBody" },
        );
      }
    } catch {
      setStatus("error");
      setFailure({ reason: "errored" });
    }
  };

  useEffect(() => {
    if (!token) {
      setStatus("error");
      setFailure({ reason: "noToken" });
      return;
    }

    verifyEmail(token);
  }, [token]);


  return (
    <>
      {status === "loading" && <VerifyingSpinner />}

      {status === "success" && <AccountReadyPanel redirectAfter={5} />}

      {status === "error" && (
        <>
          <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-6">
            <svg
              className="w-10 h-10 text-red-500"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </div>
          <h1 className="text-2xl font-bold text-gray-800 mb-2">
            {t("failedTitle")}
          </h1>
          <p className="text-gray-600 mb-6">
            {failure &&
              ("message" in failure ? failure.message : t(failure.reason))}
          </p>
          <div className="flex gap-4 justify-center">
            <Link
              href="/signup"
              className="px-6 py-3 bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors font-medium"
            >
              {t("signUpAgain")}
            </Link>
            <Link
              href="/signin"
              className="px-6 py-3 bg-white text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors font-medium"
            >
              {t("goToSignIn")}
            </Link>
          </div>
        </>
      )}
    </>
  );
}

export default function EmailVerification() {
  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-br from-gray-50 to-gray-100">
      <AuthHeader />

      <div className="flex-1 flex items-center justify-center px-6">
        <div className="max-w-md w-full bg-white rounded-lg shadow-lg p-8 text-center">
          <Suspense fallback={<VerifyingSpinner />}>
            <EmailVerificationContent />
          </Suspense>
        </div>
      </div>
    </div>
  );
}
