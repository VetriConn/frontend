"use client";

import { useEffect, useId, useState } from "react";
import { useTranslations } from "next-intl";
import { useModalFocus } from "@/hooks/useModalFocus";
import { MAX_REASON_LENGTH } from "@/lib/api/admin";
import { HiOutlineShieldCheck } from "react-icons/hi2";
import StepUpFields, {
  EMPTY_STEP_UP,
  RefusalAlert,
  refusalAbout,
  toStepUpCreds,
  type StepUpFieldsValue,
  type StepUpRefusal,
} from "./StepUpFields";

export interface StepUpCreds {
  password: string;
  totp_code?: string;
  reason?: string;
}

export interface StepUpDialogProps {
  open: boolean;
  title: string;
  description?: string;
  confirmLabel: string;
  /** Show a required reason field (e.g. suspensions). */
  requireReason?: boolean;
  busy: boolean;
  danger?: boolean;
  /**
   * Why the last attempt was refused. StepUpFields shows it above the
   * password and code inputs, and ties it to them when it is the password
   * or the code that was refused. A wrong password is the usual one, and a
   * toast in the corner of the screen is a long way from the field the
   * admin has to retype. A refusal that names the reason is shown under the
   * reason.
   */
  error?: StepUpRefusal | null;
  onClose: () => void;
  onConfirm: (creds: StepUpCreds) => void;
}

/**
 * Re-authentication prompt for high-risk admin actions (ADM-5). The backend's
 * requireStepUp expects the admin's password and, if they have 2FA, a current
 * TOTP code, so we collect both here rather than letting the action 403.
 */
const StepUpDialog = ({
  open,
  title,
  description,
  confirmLabel,
  requireReason = false,
  busy,
  danger = false,
  error,
  onClose,
  onConfirm,
}: StepUpDialogProps) => {
  const t = useTranslations("Admin.moderation.stepUp");
  const tDialog = useTranslations("Shared.confirmDialog");
  const [creds, setCreds] = useState<StepUpFieldsValue>(EMPTY_STEP_UP);
  const [reason, setReason] = useState("");
  const reasonErrorId = useId();

  const panelRef = useModalFocus(open, onClose, { closeDisabled: busy });

  useEffect(() => {
    if (!open) {
      setCreds(EMPTY_STEP_UP);
      setReason("");
    }
  }, [open]);

  if (!open) return null;

  const reasonOk = !requireReason || reason.trim().length >= 3;
  const canSubmit = creds.password.length > 0 && reasonOk && !busy;
  // The API checks the body before the credentials, so a reason it will not
  // take is refused without a word about the password. That sentence goes
  // under the reason, and the credential inputs stay as they were.
  const reasonRefusal = requireReason ? refusalAbout(error, "reason") : null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="step-up-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 animate-fadeIn"
    >
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />
      <div
        ref={panelRef}
        className="relative w-full max-w-md bg-white rounded-2xl shadow-xl border border-gray-200 overflow-hidden"
      >
        <div className="px-5 py-4 border-b border-gray-100 flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary ring-1 ring-primary/15 flex items-center justify-center shrink-0">
            <HiOutlineShieldCheck className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h3 id="step-up-title" className="text-base font-semibold text-gray-900">{title}</h3>
            {description && (
              <p className="text-xs text-gray-500 mt-0.5">{description}</p>
            )}
          </div>
        </div>

        <div className="px-5 py-4 space-y-3">
          {requireReason && (
            <div className="space-y-1.5">
              <label className="block">
                <span className="text-xs font-semibold text-gray-700">
                  {t("reason")}
                </span>
                <textarea
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  rows={3}
                  maxLength={MAX_REASON_LENGTH}
                  placeholder={t("reasonPlaceholder")}
                  aria-invalid={reasonRefusal ? true : undefined}
                  aria-describedby={reasonRefusal ? reasonErrorId : undefined}
                  className="mt-1.5 w-full px-3 py-2.5 text-sm border border-gray-200 rounded-xl outline-none focus:border-primary focus:ring-2 focus:ring-primary/30 resize-none"
                />
              </label>
              {reasonRefusal && (
                <RefusalAlert
                  id={reasonErrorId}
                  message={reasonRefusal.message}
                />
              )}
            </div>
          )}
          <StepUpFields
            value={creds}
            onChange={setCreds}
            error={reasonRefusal ? null : error}
          />
        </div>

        <div className="px-5 py-3 bg-gray-50 border-t border-gray-100 flex items-center justify-end gap-2">
          <button
            onClick={onClose}
            disabled={busy}
            className="px-3.5 py-2 rounded-lg text-sm font-semibold text-gray-700 hover:bg-gray-100 disabled:opacity-50"
          >
            {tDialog("cancel")}
          </button>
          <button
            onClick={() =>
              onConfirm({
                ...toStepUpCreds(creds),
                reason: requireReason ? reason.trim() : undefined,
              })
            }
            disabled={!canSubmit}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-semibold text-white disabled:opacity-50 disabled:cursor-not-allowed ${
              danger
                ? "bg-rose-600 hover:bg-rose-700"
                : "bg-primary hover:bg-primary-hover"
            }`}
          >
            {busy ? t("verifying") : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};

export default StepUpDialog;
