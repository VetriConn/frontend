"use client";

import { useEffect, useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import {
  HiOutlineShieldCheck,
  HiOutlineXMark,
  HiOutlineClipboardDocument,
  HiOutlineCheckCircle,
  HiOutlineExclamationTriangle,
  HiOutlineArrowLeft,
} from "react-icons/hi2";
import { errorSentence } from "@/lib/api/client";
import {
  startTwoFactorSetup,
  verifyTwoFactorSetup,
  type TwoFactorSetupResponse,
} from "@/lib/api/two-factor";
import { useToaster } from "@/components/ui/Toaster";

type Step = "loading" | "scan" | "verify" | "recovery" | "done";

interface TwoFactorSetupDialogProps {
  open: boolean;
  onClose: () => void;
  /** Called when the user completes enrollment. */
  onEnrolled: () => void;
}

const TwoFactorSetupDialog = ({
  open,
  onClose,
  onEnrolled,
}: TwoFactorSetupDialogProps) => {
  const t = useTranslations("App.settings");
  const { showToast } = useToaster();

  const [step, setStep] = useState<Step>("loading");
  const [setup, setSetup] = useState<TwoFactorSetupResponse | null>(null);
  const [code, setCode] = useState("");
  const [verifyError, setVerifyError] = useState("");
  const [busy, setBusy] = useState(false);
  const [secretCopied, setSecretCopied] = useState(false);
  const [recoveryCopied, setRecoveryCopied] = useState(false);
  const [setupLoadError, setSetupLoadError] = useState<Error | null>(null);

  // Reset on open / close
  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setStep("loading");
    setSetup(null);
    setCode("");
    setVerifyError("");
    setSecretCopied(false);
    setRecoveryCopied(false);
    setSetupLoadError(null);
    setBusy(false);

    startTwoFactorSetup()
      .then((data) => {
        if (cancelled) return;
        setSetup(data);
        setStep("scan");
      })
      .catch((err: Error) => {
        if (cancelled) return;
        setSetupLoadError(err);
      });

    return () => {
      cancelled = true;
    };
  }, [open]);

  // Lock body scroll
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  // Close on Escape (only when nothing critical is busy and we're not on the
  // recovery-codes step — that step explicitly requires acknowledgement).
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (busy) return;
      if (step === "recovery") return;
      onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, busy, step, onClose]);

  const recoveryCodesText = useMemo(
    () => (setup ? setup.recoveryCodes.join("\n") : ""),
    [setup],
  );

  const handleCopySecret = async () => {
    if (!setup) return;
    try {
      await navigator.clipboard.writeText(setup.secret);
      setSecretCopied(true);
      setTimeout(() => setSecretCopied(false), 1500);
    } catch {
      showToast({ type: "error", title: t("twoStepSetup.copyFailed") });
    }
  };

  const handleCopyRecoveryCodes = async () => {
    try {
      await navigator.clipboard.writeText(recoveryCodesText);
      setRecoveryCopied(true);
      setTimeout(() => setRecoveryCopied(false), 1500);
    } catch {
      showToast({ type: "error", title: t("twoStepSetup.copyFailed") });
    }
  };

  const handleDownloadCodes = () => {
    if (!setup) return;
    const blob = new Blob([recoveryCodesText], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `vetriconn-recovery-codes.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleVerify = async () => {
    if (busy) return;
    setVerifyError("");
    if (!/^\d{6}$/.test(code)) {
      setVerifyError(t("twoStepSetup.codeMissing"));
      return;
    }
    setBusy(true);
    try {
      const recoveryCodes = await verifyTwoFactorSetup(code);
      setSetup((prev) => prev ? { ...prev, recoveryCodes } : null);
      setStep("recovery");
    } catch (err) {
      setVerifyError(
        errorSentence(err, t("twoStepSetup.verifyFailed"),
        ),
      );
    } finally {
      setBusy(false);
    }
  };

  const handleFinish = () => {
    setStep("done");
    onEnrolled();
    showToast({
      type: "success",
      title: t("twoStepSetup.successTitle"),
      description: t("twoStepSetup.successBody"),
    });
    onClose();
  };

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="2fa-setup-title"
      className="fixed inset-0 z-[200] flex items-center justify-center p-4 animate-fadeIn"
    >
      <div
        className="absolute inset-0 bg-black/60"
        onClick={() => {
          if (busy || step === "recovery") return;
          onClose();
        }}
      />
      <div className="relative w-full max-w-md bg-white rounded-2xl shadow-xl border border-gray-200 overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-5 md:px-6 py-4 border-b border-gray-100 flex items-start gap-3 shrink-0">
          <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary ring-1 ring-primary/15 flex items-center justify-center shrink-0">
            <HiOutlineShieldCheck className="w-5 h-5" />
          </div>
          <div className="min-w-0 flex-1">
            <h2
              id="2fa-setup-title"
              className="text-base font-semibold text-gray-900"
            >
              {t("twoStepSetup.title")}
            </h2>
            <p className="text-xs text-gray-500 mt-0.5">
              {step === "scan" && t("twoStepSetup.stepScan")}
              {step === "verify" && t("twoStepSetup.stepVerify")}
              {step === "recovery" && t("twoStepSetup.stepRecovery")}
              {step === "loading" && t("twoStepSetup.preparing")}
              {step === "done" && t("twoStepSetup.allSet")}
            </p>
          </div>
          <button
            type="button"
            disabled={busy || step === "recovery"}
            onClick={onClose}
            className="shrink-0 p-1.5 rounded-lg text-gray-400 hover:bg-gray-100 hover:text-gray-700 disabled:opacity-50"
            aria-label={t("close")}
          >
            <HiOutlineXMark className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 md:px-6 py-5">
          {/* Loading / load error */}
          {step === "loading" && (
            <div className="space-y-3">
              <div className="h-44 w-44 mx-auto bg-gray-100 rounded-xl animate-shimmer" />
              <div className="h-4 w-3/4 mx-auto bg-gray-100 rounded animate-shimmer" />
              <div className="h-4 w-1/2 mx-auto bg-gray-100 rounded animate-shimmer" />
            </div>
          )}
          {setupLoadError && (
            <div className="rounded-xl bg-rose-50 border border-rose-100 p-3.5 text-sm text-rose-700">
              {errorSentence(setupLoadError, t("twoStepSetup.startFailed"),
              ) || t("twoStepSetup.startFailed")}
            </div>
          )}

          {/* Step: scan */}
          {step === "scan" && setup && (
            <div className="space-y-4">
              <p className="text-sm text-gray-600">
                {t("twoStepSetup.scanBody")}
              </p>
              <div className="rounded-xl border border-gray-200 bg-gray-50 p-4 flex items-center justify-center">
                {/* Using a regular img is fine — this is a data URL. */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={setup.qrCodeDataUrl}
                  alt={t("twoStepSetup.qrAlt")}
                  className="w-44 h-44"
                />
              </div>
              <div className="rounded-xl bg-gray-50 border border-gray-100 px-3.5 py-3">
                <p className="text-[0.6875rem] font-semibold text-gray-500 uppercase tracking-wide">
                  {t("twoStepSetup.manualKey")}
                </p>
                <div className="mt-1 flex items-center gap-2">
                  <code className="flex-1 text-xs font-mono text-gray-900 tracking-wider break-all">
                    {setup.secret}
                  </code>
                  <button
                    onClick={handleCopySecret}
                    className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold border border-gray-200 bg-white hover:bg-gray-50"
                  >
                    <HiOutlineClipboardDocument className="w-3.5 h-3.5" />
                    {secretCopied
                      ? t("twoStepSetup.copied")
                      : t("twoStepSetup.copy")}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Step: verify */}
          {step === "verify" && (
            <div className="space-y-4">
              <p className="text-sm text-gray-600">
                {t("twoStepSetup.verifyBody")}
              </p>
              <input
                value={code}
                onChange={(e) =>
                  setCode(e.target.value.replace(/\D/g, "").slice(0, 6))
                }
                inputMode="numeric"
                autoComplete="one-time-code"
                placeholder="000000"
                className="w-full text-center text-2xl tracking-[0.5em] font-mono px-3.5 py-3 border border-gray-200 rounded-xl outline-none focus:border-primary focus:ring-2 focus:ring-primary/10"
              />
              {verifyError && (
                <p className="text-xs text-rose-600">{verifyError}</p>
              )}
              <p className="text-[0.6875rem] text-gray-500">
                {t("twoStepSetup.refreshHint")}
              </p>
            </div>
          )}

          {/* Step: recovery */}
          {step === "recovery" && setup && (
            <div className="space-y-4">
              <div className="rounded-xl bg-amber-50 border border-amber-100 p-3.5 flex gap-2.5">
                <HiOutlineExclamationTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-semibold text-amber-900">
                    {t("twoStepSetup.saveTitle")}
                  </p>
                  <p className="text-xs text-amber-800 mt-0.5">
                    {t("twoStepSetup.saveBody")}
                  </p>
                </div>
              </div>
              <div className="rounded-xl border border-gray-200 bg-gray-50 px-3.5 py-3">
                <ul className="grid grid-cols-2 gap-x-3 gap-y-1 text-sm font-mono text-gray-900">
                  {setup.recoveryCodes.map((c) => (
                    <li key={c} className="tracking-wider">
                      {c}
                    </li>
                  ))}
                </ul>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={handleCopyRecoveryCodes}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold border border-gray-200 bg-white hover:bg-gray-50"
                >
                  <HiOutlineClipboardDocument className="w-3.5 h-3.5" />
                  {recoveryCopied
                    ? t("twoStepSetup.copied")
                    : t("twoStepSetup.copyAll")}
                </button>
                <button
                  onClick={handleDownloadCodes}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold border border-gray-200 bg-white hover:bg-gray-50"
                >
                  {t("twoStepSetup.download")}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 md:px-6 py-3 bg-gray-50 border-t border-gray-100 flex items-center justify-between gap-2 shrink-0">
          {step === "scan" && (
            <>
              <button
                onClick={onClose}
                className="px-3.5 py-2 rounded-lg text-sm font-semibold text-gray-700 hover:bg-gray-100"
              >
                {t("cancel")}
              </button>
              <button
                onClick={() => setStep("verify")}
                disabled={!setup}
                className="inline-flex items-center gap-2 bg-primary text-white px-3.5 py-2 rounded-lg text-sm font-semibold hover:bg-primary-hover disabled:opacity-50"
              >
                {t("twoStepSetup.scanned")}
              </button>
            </>
          )}
          {step === "verify" && (
            <>
              <button
                onClick={() => setStep("scan")}
                disabled={busy}
                className="inline-flex items-center gap-1 px-3.5 py-2 rounded-lg text-sm font-semibold text-gray-700 hover:bg-gray-100 disabled:opacity-50"
              >
                <HiOutlineArrowLeft className="w-4 h-4" />
                {t("twoStepSetup.back")}
              </button>
              <button
                onClick={handleVerify}
                disabled={busy || code.length !== 6}
                className="inline-flex items-center gap-2 bg-primary text-white px-3.5 py-2 rounded-lg text-sm font-semibold hover:bg-primary-hover disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {busy
                  ? t("twoStepSetup.verifying")
                  : t("twoStepSetup.verify")}
              </button>
            </>
          )}
          {step === "recovery" && (
            <>
              <span className="text-[0.6875rem] text-gray-500">
                {t("twoStepSetup.storeHint")}
              </span>
              <button
                onClick={handleFinish}
                className="inline-flex items-center gap-2 bg-primary text-white px-3.5 py-2 rounded-lg text-sm font-semibold hover:bg-primary-hover"
              >
                <HiOutlineCheckCircle className="w-4 h-4" />
                {t("twoStepSetup.done")}
              </button>
            </>
          )}
          {step === "loading" && (
            <button
              onClick={onClose}
              className="px-3.5 py-2 rounded-lg text-sm font-semibold text-gray-700 hover:bg-gray-100"
            >
              {t("cancel")}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

// (No unused exports — clsx is used implicitly through className concatenation.)

export default TwoFactorSetupDialog;
