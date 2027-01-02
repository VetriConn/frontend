"use client";

import { useEffect, useState } from "react";
import clsx from "clsx";
import { useTranslations } from "next-intl";
import { useModalFocus } from "@/hooks/useModalFocus";
import StepUpFields, {
  EMPTY_STEP_UP,
  toStepUpCreds,
  type StepUpFieldsValue,
  type StepUpRefusal,
} from "./StepUpFields";
import { HiOutlineAdjustmentsHorizontal } from "react-icons/hi2";
import {
  ADMIN_ROLES,
  type AdminMemberRole,
} from "@/hooks/useAdminTeam";
import type { AdminStepUp } from "@/lib/api/admin";

interface ChangeAdminRoleDialogProps {
  open: boolean;
  busy: boolean;
  memberName: string;
  currentRole: AdminMemberRole;
  /** Roles the caller isn't allowed to move this member to (e.g. demoting the
   *  last super admin). Rendered disabled. */
  lockedRoles?: AdminMemberRole[];
  /** Why the last attempt was refused, shown above the credentials. */
  error?: StepUpRefusal | null;
  onClose: () => void;
  onConfirm: (role: AdminMemberRole, creds: AdminStepUp) => void;
}

/**
 * Change an admin's tier. Combines the role picker with the step-up prompt
 * (ADM-5) the backend requires for role changes, so the action lands in one
 * confirmed submission rather than a role edit that then 403s.
 */
const ChangeAdminRoleDialog = ({
  open,
  busy,
  memberName,
  currentRole,
  lockedRoles = [],
  error,
  onClose,
  onConfirm,
}: ChangeAdminRoleDialogProps) => {
  const t = useTranslations("Admin.people.roleDialog");
  const tRoles = useTranslations("Admin.people.roles");
  const [role, setRole] = useState<AdminMemberRole>(currentRole);
  const [creds, setCreds] = useState<StepUpFieldsValue>(EMPTY_STEP_UP);

  const panelRef = useModalFocus(open, onClose, { closeDisabled: busy });

  useEffect(() => {
    if (open) {
      setRole(currentRole);
      setCreds(EMPTY_STEP_UP);
    }
  }, [open, currentRole]);

  if (!open) return null;

  const changed = role !== currentRole;
  const canSubmit = changed && creds.password.length > 0 && !busy;

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 animate-fadeIn"
    >
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />
      <div
        ref={panelRef}
        className="relative w-full max-w-md bg-white rounded-2xl shadow-xl border border-gray-200 overflow-hidden"
      >
        <div className="px-5 py-4 border-b border-gray-100 flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary ring-1 ring-primary/15 flex items-center justify-center shrink-0">
            <HiOutlineAdjustmentsHorizontal className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h3 className="text-base font-semibold text-gray-900">{t("title")}</h3>
            <p className="text-xs text-gray-500 mt-0.5 truncate">{memberName}</p>
          </div>
        </div>

        <div className="px-5 py-4 space-y-4 max-h-[60vh] overflow-y-auto">
          <fieldset>
            <legend className="text-xs font-semibold text-gray-700">{t("role")}</legend>
            <div className="mt-1.5 grid grid-cols-1 gap-2">
              {ADMIN_ROLES.map((r) => {
                const locked = lockedRoles.includes(r);
                return (
                  <button
                    key={r}
                    type="button"
                    onClick={() => !locked && setRole(r)}
                    disabled={locked}
                    className={clsx(
                      "text-left px-3.5 py-3 rounded-xl border transition-colors",
                      locked
                        ? "border-gray-100 bg-gray-50/50 cursor-not-allowed opacity-60"
                        : role === r
                          ? "border-primary bg-primary/5 ring-2 ring-primary/15"
                          : "border-gray-200 hover:border-gray-300",
                    )}
                  >
                    <p className="text-sm font-semibold text-gray-900">
                      {tRoles(`${r}.name`)}
                      {r === currentRole && (
                        <span className="ml-1.5 text-[0.6875rem] font-medium text-gray-400">
                          {t("current")}
                        </span>
                      )}
                    </p>
                    <p className="text-xs text-gray-500 mt-0.5">
                      {tRoles(`${r}.description`)}
                    </p>
                  </button>
                );
              })}
            </div>
          </fieldset>

          <div className="pt-4 border-t border-gray-100 space-y-3">
            <StepUpFields
              value={creds}
              onChange={setCreds}
              note={t("stepUpNote")}
              error={error}
            />
          </div>
        </div>

        <div className="px-5 py-3 bg-gray-50 border-t border-gray-100 flex items-center justify-end gap-2">
          <button
            onClick={onClose}
            disabled={busy}
            className="px-3.5 py-2 rounded-lg text-sm font-semibold text-gray-700 hover:bg-gray-100 disabled:opacity-50"
          >
            {t("cancel")}
          </button>
          <button
            onClick={() =>
              onConfirm(role, toStepUpCreds(creds))
            }
            disabled={!canSubmit}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-semibold text-white bg-primary hover:bg-primary-hover disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {busy ? t("saving") : t("update")}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ChangeAdminRoleDialog;
