"use client";

import { FormEvent, useMemo, useState } from "react";
import { useTranslations } from "next-intl";
// next/navigation for the router: router.push("/signin") below is handed a
// locale-free path and the proxy resolves it, which is the behaviour we
// want for a redirect fired from a timer.
import { useRouter, useSearchParams } from "next/navigation";
import { Link } from "@/i18n/navigation";
import { AuthHeader } from "@/components/ui/AuthHeader";
import { AuthFooter } from "@/components/ui/AuthFooter";
import { PasswordField } from "@/components/ui/PasswordField";
import { useToaster } from "@/components/ui/Toaster";
import { resetPasswordWithToken } from "@/lib/api";
import { passwordProblemKey } from "@/lib/validation";

export function ResetPassword() {
  const t = useTranslations("Auth");
  const searchParams = useSearchParams();
  const router = useRouter();
  const token = useMemo(() => searchParams.get("token") || "", [searchParams]);

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [fieldError, setFieldError] = useState<string | null>(null);
  const { showToast } = useToaster();

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!token || isSubmitting) return;

    const brokenRule = passwordProblemKey(newPassword);
    if (brokenRule) {
      setFieldError(t(brokenRule));
      return;
    }

    if (newPassword !== confirmPassword) {
      setFieldError(t("pwMismatch"));
      return;
    }

    setFieldError(null);
    setIsSubmitting(true);

    try {
      const response = await resetPasswordWithToken(token, newPassword);

      if (!response.success) {
        throw new Error(response.message || t("resetFailedGeneric"));
      }

      setSuccess(true);
      showToast({
        type: "success",
        title: t("resetToastTitle"),
        description: t("resetToastBody"),
      });

      setTimeout(() => router.push("/signin"), 1800);
    } catch (err) {
      /* The API's own message is English-only; see the note in SignIn. */
      const message =
        err instanceof Error ? err.message : t("resetFailedGeneric");
      showToast({
        type: "error",
        title: t("resetFailedTitle"),
        description: message,
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FBFAF9] flex flex-col">
      <AuthHeader />

      <main id="main-content" className="flex-1 flex items-center justify-center px-4 py-10">
        <div className="w-full max-w-xl">
          <div className="bg-white rounded-2xl shadow-sm p-8 mobile:p-6">
            <h1 className="text-2xl md:text-4xl font-semibold text-gray-900 mb-2 text-center">
              {t("resetHeading")}
            </h1>
            <p className="text-gray-600 mb-8 text-center">{t("resetBody")}</p>

            {!token && (
              <div className="mb-6 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                {t("resetInvalidLink")}
              </div>
            )}

            {success ? (
              <div className="rounded-lg border border-green-200 bg-green-50 p-4 text-sm text-green-800 text-center">
                {t("resetSuccessInline")}
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <PasswordField
                  name="new-password"
                  label={t("newPasswordLabel")}
                  placeholder={t("newPasswordPlaceholder")}
                  value={newPassword}
                  onChange={setNewPassword}
                />

                <PasswordField
                  name="confirm-password"
                  label={t("confirmPasswordLabel")}
                  placeholder={t("confirmPasswordPlaceholder")}
                  value={confirmPassword}
                  onChange={setConfirmPassword}
                />

                {fieldError && (
                  <p className="text-sm text-primary">{fieldError}</p>
                )}

                <p className="text-xs text-gray-500 leading-relaxed">
                  Password must be at least 8 characters and include an
                  uppercase letter, a lowercase letter and a number.
                </p>

                <button
                  type="submit"
                  disabled={
                    isSubmitting || !token || !newPassword || !confirmPassword
                  }
                  className="w-full py-3 px-6 bg-primary text-white font-medium rounded-lg transition-all hover:bg-primary-hover disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {isSubmitting ? t("resetting") : t("resetSubmit")}
                </button>
              </form>
            )}

            <div className="mt-6 text-center">
              <Link
                href="/signin"
                className="text-primary hover:text-primary-hover hover:underline text-sm"
              >
                {t("backToSignIn")}
              </Link>
            </div>
          </div>
        </div>
      </main>

      <AuthFooter />
    </div>
  );
}
