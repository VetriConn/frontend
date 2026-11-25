import { SignupFormData } from "@/types/signup";
import { HiCheckCircle } from "react-icons/hi2";
import { HiOutlineEnvelope } from "react-icons/hi2";
import { useState, useEffect, useCallback, useRef } from "react";
import { useTranslations } from "next-intl";
// next/link rather than the locale-aware one: the proxy resolves a bare
// "/#contact-section" to the reader's locale and keeps the fragment, and
// both links open in a new tab so a part-filled wizard is not thrown away.
import NextLink from "next/link";
import { useToaster } from "@/components/ui/Toaster";
import { useRouter, useSearchParams } from "next/navigation";
import { getApiUrl } from "@/lib/api-config";
import { RETURN_URL_PARAM, withReturnUrl } from "@/lib/auth-redirect";

interface CompletionStepProps {
  formData: SignupFormData;
  /**
   * Read-only handle for polling whether this registration has been verified.
   *
   * Null when the reader reloaded this page, since it is held in wizard state
   * and nowhere durable. Polling simply stops, and the "Already verified?
   * Continue to Sign In" link below carries them through by hand.
   */
  statusToken?: string | null;
  onResendEmail?: () => Promise<void>;
}

export function CompletionStep({
  formData,
  statusToken,
  onResendEmail,
}: CompletionStepProps) {
  const t = useTranslations("Signup");
  const { showToast } = useToaster();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isResending, setIsResending] = useState(false);

  // Someone who signed up to accept a company invite still has to sign in
  // afterwards — keep the invite as their destination through that hop.
  const rawReturnUrl = searchParams.get(RETURN_URL_PARAM);
  const signInHref = rawReturnUrl
    ? withReturnUrl("/signin", rawReturnUrl)
    : "/signin";
  const [timeRemaining, setTimeRemaining] = useState(0);
  const [resendAttempts, setResendAttempts] = useState(0);
  const [, setIsCheckingVerification] = useState(false);
  const [, setPollCount] = useState(0);
  const pollIntervalRef = useRef<NodeJS.Timeout | null>(null);
  
  const MAX_ATTEMPTS = 5;
  const POLL_INTERVAL = 3000; // 3 seconds
  const MAX_POLL_COUNT = 40; // 40 checks × 3s = 2 minutes

  // Exponential backoff: 60s, 120s, 300s (5m), 600s (10m), 900s (15m)
  const getWaitTime = (attempts: number): number => {
    const waitTimes = [60, 120, 300, 600, 900]; // in seconds
    return waitTimes[Math.min(attempts, waitTimes.length - 1)];
  };

  /**
   * Check if user's email has been verified
   * Industry standard: Poll backend to check verification status
   */
  const checkVerificationStatus = useCallback(async () => {
    /*
     * This used to poll /auth/check-verification?email=..., an endpoint that
     * does not exist. Every check 404'd into the silent catch below, so the
     * page never noticed a verification and sat there until the reader gave
     * up and used the link at the bottom.
     *
     * It is now keyed on an unguessable handle rather than the email address,
     * because an email-keyed endpoint answers "has this person signed up
     * here" to anyone who asks.
     */
    if (!statusToken) return false;

    try {
      setIsCheckingVerification(true);
      const response = await fetch(
        getApiUrl(`/api/v1/auth/registration-status/${encodeURIComponent(statusToken)}`),
        {
          method: "GET",
          credentials: "include",
        }
      );

      const data = await response.json();

      if (response.ok && data.success && data.data?.verified) {
        // User has verified! Auto-redirect to signin
        showToast({
          type: "success",
          title: t("verifiedTitle"),
          description: t("verifiedBody"),
        });
        
        // Clear polling interval
        if (pollIntervalRef.current) {
          clearInterval(pollIntervalRef.current);
          pollIntervalRef.current = null;
        }

        // Redirect after short delay
        setTimeout(() => {
          router.push(signInHref);
        }, 1500);

        return true;
      }

      return false;
    } catch (error) {
      // Silently fail - don't show errors for polling
      console.warn("Verification check failed:", error);
      return false;
    } finally {
      setIsCheckingVerification(false);
    }
  }, [statusToken, router, showToast]);

  /**
   * Start polling for verification status
   * Industry standard: Check every 3 seconds for up to 2 minutes
   */
  useEffect(() => {
    // Start polling after component mounts
    const startPolling = () => {
      pollIntervalRef.current = setInterval(async () => {
        setPollCount((prev) => {
          const newCount = prev + 1;
          
          // Stop polling after max attempts
          if (newCount >= MAX_POLL_COUNT) {
            if (pollIntervalRef.current) {
              clearInterval(pollIntervalRef.current);
              pollIntervalRef.current = null;
            }
            return prev;
          }

          return newCount;
        });

        await checkVerificationStatus();
      }, POLL_INTERVAL);
    };

    startPolling();

    // Cleanup on unmount
    return () => {
      if (pollIntervalRef.current) {
        clearInterval(pollIntervalRef.current);
        pollIntervalRef.current = null;
      }
    };
  }, [checkVerificationStatus]);

  // Start initial 1-minute timer on mount
  useEffect(() => {
    setTimeRemaining(60); // 1 minute initial cooldown
  }, []);

  // Countdown timer
  useEffect(() => {
    if (timeRemaining <= 0) return;

    const timer = setInterval(() => {
      setTimeRemaining((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [timeRemaining]);

  const handleResendEmail = async () => {
    if (!onResendEmail || timeRemaining > 0) return;

    // Check if max attempts reached
    if (resendAttempts >= MAX_ATTEMPTS) {
      showToast({
        type: "error",
        title: t("tooManyTitle"),
        description: t("tooManyBody"),
      });
      return;
    }

    setIsResending(true);
    try {
      await onResendEmail();

      const newAttempts = resendAttempts + 1;
      setResendAttempts(newAttempts);

      showToast({
        type: "success",
        title: t("resentTitle"),
        description: t("resentBody"),
      });

      // Apply exponential backoff - increase wait time with each attempt
      const nextWaitTime = getWaitTime(newAttempts);
      setTimeRemaining(nextWaitTime);
    } catch (error) {
      showToast({
        type: "error",
        title: t("resendFailedTitle"),
        description:
          error instanceof Error
            ? error.message
            : t("resendFailedBody"),
      });
    } finally {
      setIsResending(false);
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  return (
    <div className="space-y-6">
      {/* Email Icon */}
      <div className="flex justify-center">
        <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center">
          <HiOutlineEnvelope className="w-12 h-12 text-green-600" />
        </div>
      </div>

      {/* Heading */}
      <div className="text-center space-y-2">
        <h2 className="text-2xl font-bold text-gray-900">
          {t("verifyHeading")}
        </h2>
        <p className="text-gray-600">
          {/* Naming the address is worth the line: it is the last chance to
              notice a typo before waiting on mail that will never arrive.
              Two whole sentences rather than one with a conditional tail,
              because "to your email address" is not a grammatical
              substitution for a named address in French. */}
          {formData.email
            ? t.rich("verifySentTo", {
                email: formData.email,
                address: (chunks) => (
                  <span className="font-semibold text-gray-900">{chunks}</span>
                ),
              })
            : t("verifySentToFallback")}
        </p>
      </div>

      {/* Instructions */}
      <div className="bg-red-50 border border-red-200 rounded-lg p-4 space-y-3">
        <div className="flex items-start gap-3">
          <HiCheckCircle className="w-5 h-5 text-primary mt-0.5 flex-shrink-0" />
          <p className="text-sm text-gray-700">
            {t("verifyPoint1")}
          </p>
        </div>
        <div className="flex items-start gap-3">
          <HiCheckCircle className="w-5 h-5 text-primary mt-0.5 flex-shrink-0" />
          <p className="text-sm text-gray-700">
            {t("verifyPoint2")}
          </p>
        </div>
        <div className="flex items-start gap-3">
          <HiCheckCircle className="w-5 h-5 text-primary mt-0.5 flex-shrink-0" />
          <p className="text-sm text-gray-700">
            {t("verifyPoint3")}
          </p>
        </div>
        <div className="flex items-start gap-3">
          <HiCheckCircle className="w-5 h-5 text-primary mt-0.5 flex-shrink-0" />
          <p className="text-sm text-gray-700">
            {t("verifyPoint4")}
          </p>
        </div>
      </div>

      {/* Resend Email Section */}
      <div className="text-center space-y-3">
        <p className="text-sm text-gray-600">{t("notReceived")}</p>

        {resendAttempts >= MAX_ATTEMPTS ? (
          <div className="text-sm text-red-600">
            {/* The contact form is a section of the home page; /support has
                never been a route. */}
            {t.rich("maxAttempts", {
              support: (chunks) => (
                <NextLink
                  href="/#contact-section"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline hover:text-red-700"
                >
                  {chunks}
                </NextLink>
              ),
            })}
          </div>
        ) : timeRemaining > 0 ? (
          <div className="text-sm text-gray-500">
            {t.rich("resendAvailableIn", {
              time: () => (
                <span className="font-semibold text-primary">
                  {formatTime(timeRemaining)}
                </span>
              ),
            })}
            {resendAttempts > 0 && (
              <div className="text-xs text-gray-400 mt-1">
                {t("attempts", {
                  used: resendAttempts,
                  max: MAX_ATTEMPTS,
                })}
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-2">
            <button
              type="button"
              onClick={handleResendEmail}
              disabled={isResending}
              className="text-primary hover:text-primary/80 font-medium text-sm underline disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isResending ? t("resending") : t("resendVerification")}
            </button>
            {resendAttempts > 0 && (
              <div className="text-xs text-gray-400">
                {t("attempts", { used: resendAttempts, max: MAX_ATTEMPTS })}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Manual continue button as fallback */}
      <div className="text-center pt-2">
        <button
          type="button"
          onClick={() => router.push(signInHref)}
          className="text-sm text-gray-500 hover:text-gray-700 underline"
        >
          {t("alreadyVerified")}
        </button>
      </div>

      {/* Help Text */}
      <div className="text-center pt-4 border-t border-gray-200">
        <p className="text-xs text-gray-500">
          {t.rich("needHelp", {
            support: (chunks) => (
              <NextLink
                href="/#contact-section"
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary hover:underline"
              >
                {chunks}
              </NextLink>
            ),
          })}
        </p>
      </div>
    </div>
  );
}
