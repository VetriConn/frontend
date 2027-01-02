"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import {
  HiOutlineShieldExclamation,
  HiOutlineXMark,
  HiOutlineEye,
  HiOutlineEyeSlash,
} from "react-icons/hi2";
import { errorSentence } from "@/lib/api/client";
import { disableTwoFactor } from "@/lib/api/two-factor";
import { useToaster } from "@/components/ui/Toaster";

interface DisableTwoFactorDialogProps {
  open: boolean;
  onClose: () => void;
  onDisabled: () => void;
}

const CODE_LENGTH = 6;

const DisableTwoFactorDialog = ({
  open,
  onClose,
  onDisabled,
}: DisableTwoFactorDialogProps) => {
  const t = useTranslations("App.settings");
  const { showToast } = useToaster();
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) {
      setPassword("");
      setShowPassword(false);
      setCode("");
      setBusy(false);
      setError("");
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  if (!open) return null;

  const handleConfirm = async () => {
    if (busy) return;
    if (!password) {
      setError(t("twoStepDisable.passwordMissing"));
      return;
    }
    if (code.length !== CODE_LENGTH) {
      setError(t("twoStepDisable.codeMissing"));
      return;
    }
    setBusy(true);
    setError("");
    try {
      await disableTwoFactor(password, code);
      onDisabled();
      showToast({
        type: "success",
        title: t("twoStepDisable.successTitle"),
        description: t("twoStepDisable.successBody"),
      });
      onClose();
    } catch (err) {
      setError(
        errorSentence(err, t("twoStepDisable.failed")),
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-[200] flex items-center justify-center p-4 animate-fadeIn"
    >
      <div
        className="absolute inset-0 bg-black/60"
        onClick={() => !busy && onClose()}
      />
      <div className="relative w-full max-w-md bg-white rounded-2xl shadow-xl border border-gray-200 overflow-hidden">
        <div className="px-5 md:px-6 py-4 border-b border-gray-100 flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-600 ring-1 ring-rose-100 flex items-center justify-center shrink-0">
            <HiOutlineShieldExclamation className="w-5 h-5" />
          </div>
          <div className="flex-1 min-w-0">
            <h2 className="text-base font-semibold text-gray-900">
              {t("twoStepDisable.title")}
            </h2>
            <p className="text-xs text-gray-500 mt-0.5">
              {t("twoStepDisable.subtitle")}
            </p>
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={onClose}
            className="shrink-0 p-1.5 rounded-lg text-gray-400 hover:bg-gray-100 hover:text-gray-700 disabled:opacity-50"
            aria-label={t("close")}
          >
            <HiOutlineXMark className="w-5 h-5" />
          </button>
        </div>

        <div className="px-5 md:px-6 py-5 space-y-3">
          <div className="rounded-xl bg-amber-50 border border-amber-100 p-3.5 text-sm text-amber-900">
            {t("twoStepDisable.warning")}
          </div>
          <label className="block">
            <span className="text-xs font-semibold text-gray-700">
              {t("twoStepDisable.password")}
            </span>
            <div className="mt-1.5 relative">
              <input
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                className="w-full pl-3.5 pr-10 py-2.5 text-sm border border-gray-200 rounded-xl outline-none focus:border-primary focus:ring-2 focus:ring-primary/10"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? t("hidePassword") : t("showPassword")}
                className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded-md text-gray-400 hover:text-gray-700"
              >
                {showPassword ? (
                  <HiOutlineEyeSlash className="w-4 h-4" />
                ) : (
                  <HiOutlineEye className="w-4 h-4" />
                )}
              </button>
            </div>
          </label>
          <label className="block">
            <span className="text-xs font-semibold text-gray-700">
              {t("twoStepDisable.code")}
            </span>
            <input
              value={code}
              onChange={(e) =>
                setCode(e.target.value.replace(/\D/g, "").slice(0, CODE_LENGTH))
              }
              inputMode="numeric"
              autoComplete="one-time-code"
              placeholder="000000"
              className="mt-1.5 w-full text-center text-lg tracking-[0.4em] font-mono px-3.5 py-2.5 border border-gray-200 rounded-xl outline-none focus:border-primary focus:ring-2 focus:ring-primary/10"
            />
          </label>
          {error && <p className="text-xs text-rose-600">{error}</p>}
        </div>

        <div className="px-5 md:px-6 py-3 bg-gray-50 border-t border-gray-100 flex items-center justify-end gap-2">
          <button
            onClick={onClose}
            disabled={busy}
            className="px-3.5 py-2 rounded-lg text-sm font-semibold text-gray-700 hover:bg-gray-100 disabled:opacity-50"
          >
            {t("cancel")}
          </button>
          <button
            onClick={handleConfirm}
            disabled={
              busy || password.length === 0 || code.length !== CODE_LENGTH
            }
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-semibold bg-rose-600 text-white hover:bg-rose-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {busy
              ? t("twoStepDisable.working")
              : t("twoStepDisable.submit")}
          </button>
        </div>
      </div>
    </div>
  );
};

export default DisableTwoFactorDialog;
