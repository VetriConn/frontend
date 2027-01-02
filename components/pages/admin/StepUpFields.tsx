"use client";

import { useId } from "react";
import { useTranslations } from "next-intl";
import { useUserProfile } from "@/hooks/useUserProfile";
import { ApiError } from "@/lib/api/client";

/**
 * The credential pair every step-up form collects, as controlled state the
 * owning dialog holds and resets on open/close.
 */
export interface StepUpFieldsValue {
  password: string;
  totp: string;
}

export const EMPTY_STEP_UP: StepUpFieldsValue = { password: "", totp: "" };

/** The shape the step-up API calls expect, from the fields' value. */
export function toStepUpCreds(value: StepUpFieldsValue): {
  password: string;
  totp_code?: string;
} {
  return {
    password: value.password,
    totp_code: value.totp.trim() || undefined,
  };
}

/**
 * Why the action behind a step-up dialog was refused, and what the refusal
 * is about. The dialog needs both: the sentence to show, and which of its
 * inputs to show it beside.
 */
export interface StepUpRefusal {
  /** The sentence to show. */
  message: string;
  /**
   * The request's own name for the input the sentence is about ("reason",
   * "email"), when the API named one. Null when it is about the credentials
   * or about nothing the admin typed.
   */
  field: string | null;
  /**
   * Whether it was the password or the code that was refused. Only then are
   * the two credential inputs marked invalid.
   */
  credentials: boolean;
}

/**
 * The refusals the API's step-up check writes, as the backend spells them:
 * requireStepUp in src/middleware/adminAccess.ts for a wrong password and a
 * missing or wrong code, which all open with the first, and
 * TOTP_REPLAYED_MESSAGE in src/services/twoFactorService.ts for a code that
 * was already used.
 */
const STEP_UP_FAILED = "Step-up authentication failed";
const CODE_ALREADY_USED =
  "That code has already been used. Wait for your authenticator app to show a new one, then try again.";

/**
 * Whether a refusal is the step-up check turning down the password or the
 * code.
 *
 * The status alone does not say. The same routes answer 403 for other
 * reasons once the credentials have been accepted ("You cannot suspend a
 * company you own"), and the error envelope carries no code to tell them
 * apart by, so the sentence is read as well. If the API rewords one, the
 * refusal is still shown in the dialog and only its tie to the two inputs
 * is lost.
 */
const isCredentialRefusal = (refused: ApiError): boolean =>
  refused.status === 403 &&
  (refused.message.startsWith(STEP_UP_FAILED) ||
    refused.message === CODE_ALREADY_USED);

/**
 * What a step-up dialog shows when the action behind it is refused.
 *
 * The sentence is the API's own when it gave one. A validation refusal
 * arrives as "Validation failed" with the reasons in `fieldErrors`, and the
 * one worth reading is the field's ("reason" is too long), so that is the
 * sentence and the field is named with it. Anything that never reached an
 * answer gets the caller's plain line and not the text of a network
 * exception.
 *
 * A conflict on the record (409), a bad body (400), a 403 that is about the
 * record and a network failure say nothing about the password, so only a
 * refusal by the step-up check itself sets `credentials`.
 */
export const stepUpRefusal = (
  caught: unknown,
  fallback: string,
): StepUpRefusal => {
  if (!(caught instanceof ApiError)) {
    return { message: fallback, field: null, credentials: false };
  }
  const [named] = caught.fieldErrors;
  return {
    message: named?.message ?? caught.message,
    field: named?.field ?? null,
    credentials: isCredentialRefusal(caught),
  };
};

/**
 * The refusal when it is about the request field `field`, for a dialog to
 * draw beside the input it has for that field. The dialog then hands
 * StepUpFields nothing, so the sentence is said once, where it applies.
 */
export const refusalAbout = (
  refusal: StepUpRefusal | null | undefined,
  field: string,
): StepUpRefusal | null => (refusal?.field === field ? refusal : null);

/**
 * A refusal, said inside the dialog that raised it and next to what it is
 * about.
 *
 * StepUpFields draws it above its own inputs, so a wrong password or a used
 * code reads the same wherever it happens, next to the fields the admin has
 * to retype. A toast in the corner of the screen is a long way from them,
 * and it is gone by the time the next code has come up. A dialog draws the
 * same alert under one of its own inputs when the refusal names that input.
 */
export const RefusalAlert = ({
  id,
  message,
}: {
  id: string;
  message: string;
}) => (
  <p
    id={id}
    role="alert"
    className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-900"
  >
    {message}
  </p>
);

/**
 * Password + (when the admin has 2FA) TOTP inputs for high-risk actions
 * (ADM-5). This pair used to be rewritten inside every dialog that needed
 * step-up, three copies drifting apart; the dialogs now share this one.
 *
 * The profile already knows whether this admin has 2FA, asking "if 2FA is
 * on" made them verify something we can check ourselves.
 *
 * `error` is why the last attempt was refused. The fields own it, and not
 * the dialog around them, so that the message and the inputs are tied
 * together in one place: while a refused password or code shows, each input
 * is marked invalid and described by it, the way CustomDropdown ties its own
 * error to its trigger. The alert is spoken once when it appears; a screen
 * reader user who then tabs back to "Your password" hears the reason again
 * from the field, where before it read as an ordinary, untroubled input.
 *
 * Any other refusal is still said here, and the inputs are left alone. An
 * invite to an address that already has an account is not a wrong password,
 * and a field announced as invalid sends the admin to retype the one thing
 * that was accepted.
 */
const StepUpFields = ({
  value,
  onChange,
  note,
  error,
}: {
  value: StepUpFieldsValue;
  onChange: (next: StepUpFieldsValue) => void;
  /** One-line explanation above the fields (e.g. "Confirm it's you…"). */
  note?: string;
  /** Why the last attempt was refused, from stepUpRefusal. */
  error?: StepUpRefusal | null;
}) => {
  const t = useTranslations("Admin.moderation.stepUp");
  const { userProfile } = useUserProfile();
  const twoFactorOn = !!userProfile?.two_factor_enabled;
  const errorId = useId();
  const refused = error?.credentials === true;

  return (
    <div className="space-y-3">
      {error && <RefusalAlert id={errorId} message={error.message} />}
      {note && <p className="text-[0.6875rem] text-gray-500">{note}</p>}
      <label className="block">
        <span className="text-xs font-semibold text-gray-700">
          {t("password")}
        </span>
        <input
          type="password"
          value={value.password}
          onChange={(e) => onChange({ ...value, password: e.target.value })}
          autoComplete="current-password"
          aria-invalid={refused ? true : undefined}
          aria-describedby={refused ? errorId : undefined}
          className="mt-1.5 w-full px-3 py-2.5 text-sm border border-gray-200 rounded-xl outline-none focus:border-primary focus:ring-2 focus:ring-primary/30"
        />
      </label>
      {twoFactorOn && (
        <label className="block">
          <span className="text-xs font-semibold text-gray-700">
            {t("code")}
          </span>
          <input
            type="text"
            inputMode="numeric"
            value={value.totp}
            onChange={(e) => onChange({ ...value, totp: e.target.value })}
            placeholder="123456"
            required
            autoComplete="one-time-code"
            aria-invalid={refused ? true : undefined}
            aria-describedby={refused ? errorId : undefined}
            className="mt-1.5 w-full px-3 py-2.5 text-sm border border-gray-200 rounded-xl outline-none focus:border-primary focus:ring-2 focus:ring-primary/30 tracking-widest"
          />
        </label>
      )}
    </div>
  );
};

export default StepUpFields;
