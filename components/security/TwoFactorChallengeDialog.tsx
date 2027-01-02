"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { errorSentence } from "@/lib/api/client";
import {
  HiOutlineShieldCheck,
  HiOutlineXMark,
  HiOutlineKey,
  HiOutlineDevicePhoneMobile,
} from "react-icons/hi2";
import { challengeTwoFactor, challengeTwoFactorRecovery } from "@/lib/api/two-factor";

interface TwoFactorChallengeDialogProps {
  open: boolean;
  /** Identifier the user is signing in with — shown in the header for context. */
  emailHint?: string;
  /** Sent back with the code (no-op in the mock — backend will validate). */
  onClose: () => void;
  onVerified: () => void;
}

const TwoFactorChallengeDialog = ({
  open,
  emailHint,
  onClose,
  onVerified,
}: TwoFactorChallengeDialogProps) => {
  // Rendered from one place, the sign-in screen, which is a translated page:
  // every word here comes from the Auth namespace. A message thrown by the
  // API is the backend's own wording and is shown as it arrived, as the
  // sign-in form does.
  const t = useTranslations("Auth");
  const [code, setCode] = useState("");
  const [isRecovery, setIsRecovery] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  // Reset state on open/close or mode switch
  useEffect(() => {
    if (open) {
      setCode("");
      setError("");
      setBusy(false);
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [open, isRecovery]);

  // Lock body scroll
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  // Close on Escape
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !busy) onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, busy, onClose]);

  if (!open) return null;

  const handleVerify = async () => {
    if (busy) return;
    setError("");

    const cleanCode = code.trim();
    if (isRecovery) {
      if (!/^[A-Z0-9-]{8,}$/i.test(cleanCode)) {
        setError(t("twoFactorRecoveryInvalid"));
        return;
      }
    } else {
      if (!/^\d{6}$/.test(cleanCode)) {
        setError(t("twoFactorCodeInvalid"));
        return;
      }
    }

    setBusy(true);
    try {
      /*
       * No token is passed here, and none is needed. The pending-2FA handoff
       * rides the express-session cookie the login response set, which is why
       * these two calls take only the code. A `partialSessionToken` prop used
       * to be threaded in from SignIn and discarded on this line: the server
       * never sent one, so it was always undefined.
       */
      if (isRecovery) {
        await challengeTwoFactorRecovery(cleanCode);
      } else {
        await challengeTwoFactor(cleanCode);
      }
      onVerified();
    } catch (err) {
      setError(errorSentence(err, t("twoFactorFailed")));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="2fa-challenge-title"
      className="fixed inset-0 z-[200] flex items-center justify-center p-4 animate-fadeIn"
    >
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-gray-900/60 backdrop-blur-sm transition-opacity"
        onClick={() => !busy && onClose()}
      />

      {/* Dialog container */}
      <div className="relative w-full max-w-md bg-white rounded-2xl shadow-2xl border border-gray-100 overflow-hidden transform transition-all scale-100 flex flex-col">
        
        {/* Header */}
        <div className="px-6 py-5 border-b border-gray-50 flex items-start gap-4">
          <div className="w-10 h-10 rounded-xl bg-red-50 text-red-600 flex items-center justify-center shrink-0 shadow-sm border border-red-100">
            {isRecovery ? (
              <HiOutlineKey className="w-5 h-5 animate-pulse" />
            ) : (
              <HiOutlineShieldCheck className="w-5 h-5" />
            )}
          </div>
          <div className="flex-1 min-w-0">
            <h2
              id="2fa-challenge-title"
              className="text-lg font-bold text-gray-900 leading-snug"
            >
              {isRecovery ? t("twoFactorRecoveryTitle") : t("twoFactorTitle")}
            </h2>
            <p className="text-xs text-gray-500 mt-1 truncate">
              {emailHint
                ? t("twoFactorSigningInAs", { email: emailHint })
                : t("twoFactorSubtitle")}
            </p>
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={onClose}
            className="shrink-0 p-1.5 rounded-lg text-gray-400 hover:bg-gray-50 hover:text-gray-700 transition-colors disabled:opacity-50"
            aria-label={t("twoFactorClose")}
          >
            <HiOutlineXMark className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <div className="px-6 py-6 space-y-5">
          <div className="space-y-2">
            <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider">
              {isRecovery ? t("twoFactorRecoveryLabel") : t("twoFactorCodeLabel")}
            </label>
            
            {isRecovery ? (
              <input
                ref={inputRef}
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/[^A-Za-z0-9-]/g, "").toUpperCase())}
                onKeyDown={(e) => e.key === "Enter" && handleVerify()}
                placeholder="XXXX-XXXX-XXXX"
                className="w-full text-center text-lg tracking-widest font-mono px-4 py-3.5 border border-gray-200 rounded-xl outline-none focus:border-red-500 focus:ring-4 focus:ring-red-50 transition-all placeholder:text-gray-300"
              />
            ) : (
              <input
                ref={inputRef}
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                onKeyDown={(e) => e.key === "Enter" && handleVerify()}
                inputMode="numeric"
                pattern="[0-9]*"
                maxLength={6}
                placeholder="000000"
                className="w-full text-center text-3xl tracking-[0.3em] font-mono px-4 py-3.5 border border-gray-200 rounded-xl outline-none focus:border-red-500 focus:ring-4 focus:ring-red-50 transition-all placeholder:text-gray-300 placeholder:tracking-normal"
              />
            )}
          </div>

          {error && (
            <div className="text-xs text-red-600 bg-red-50/50 border border-red-100 rounded-lg px-3.5 py-2.5 flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-red-600 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <p className="text-xs text-gray-500 leading-relaxed">
            {isRecovery ? t("twoFactorRecoveryHelp") : t("twoFactorCodeHelp")}
          </p>
        </div>

        {/* Footer & Toggles

            flex-wrap, so the toggle and the two buttons never have to fit
            side by side. As one row that could not wrap, its narrowest was
            the longest word of the toggle plus both buttons, and the panel
            clips what runs past it: in French ("Utiliser l'application
            d'authentification") that cut into Verify on a phone, and at the
            larger text sizes in English too. Where the row fits it is laid
            out exactly as before.

            When it wraps, the buttons take the line below and ml-auto keeps
            them on the right, where justify-between would have left a lone
            group on the left. The pair wraps in turn, for the narrowest
            phone at the largest text while "Verifying..." is showing. */}
        <div className="px-6 py-4 bg-gray-50/50 border-t border-gray-50 flex flex-wrap items-center justify-between gap-3 shrink-0">
          {/* text-left: on a line of its own the label may run to two lines,
              and a button centres its text. shrink-0 on the icons: a
              wrapping label squeezes an icon that is allowed to shrink. */}
          <button
            type="button"
            disabled={busy}
            onClick={() => {
              setIsRecovery(!isRecovery);
              setError("");
            }}
            className="text-xs font-semibold text-red-600 hover:text-red-700 transition-colors flex items-center gap-1.5 text-left"
          >
            {isRecovery ? (
              <>
                <HiOutlineDevicePhoneMobile className="w-4 h-4 shrink-0" />
                {t("twoFactorUseApp")}
              </>
            ) : (
              <>
                <HiOutlineKey className="w-4 h-4 shrink-0" />
                {t("twoFactorUseRecovery")}
              </>
            )}
          </button>

          <div className="flex flex-wrap justify-end gap-2 ml-auto">
            <button
              onClick={onClose}
              disabled={busy}
              className="px-4 py-2 border border-gray-200 bg-white hover:bg-gray-50 rounded-xl text-sm font-semibold text-gray-700 transition-colors disabled:opacity-50"
            >
              {t("twoFactorCancel")}
            </button>
            <button
              onClick={handleVerify}
              disabled={busy || code.length === 0}
              className="inline-flex items-center justify-center bg-red-600 hover:bg-red-700 active:bg-red-800 text-white px-5 py-2 rounded-xl text-sm font-semibold shadow-sm transition-all disabled:opacity-50 disabled:cursor-not-allowed disabled:bg-gray-300 disabled:shadow-none"
            >
              {busy ? t("twoFactorVerifying") : t("twoFactorVerify")}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TwoFactorChallengeDialog;
