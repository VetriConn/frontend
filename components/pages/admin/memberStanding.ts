import { mutate as globalMutate } from "swr";
import type { useTranslations } from "next-intl";
import { adminReinstateMember, adminSuspendMember } from "@/lib/api/admin";
import type { StepUpCreds } from "./StepUpDialog";
import { stepUpRefusal, type StepUpRefusal } from "./StepUpFields";

/**
 * What to show in the dialog when a standing change is refused: the API's
 * own sentence when it gave one (see stepUpRefusal), and otherwise a plain
 * line about the member.
 */
export const memberStandingError = (
  caught: unknown,
  t: ReturnType<typeof useTranslations<"Admin.people.standing">>,
): StepUpRefusal => stepUpRefusal(caught, t("updateFailed"));

/**
 * Suspend or reinstate a member from one set of step-up credentials, then
 * refresh every view of the member list.
 *
 * The member counterpart of companyStanding.ts, and here for the same reason:
 * the users table's row action and the member detail page's own button raise
 * the same StepUpDialog for the same record, and should not each pick the
 * credentials apart and call the API by hand.
 *
 * Both member routes are step-up protected, so the acting admin's password
 * (and their code, when they have 2FA) travels with every call. A wrong one
 * is thrown as an ApiError with status 403 and the API's own sentence, which
 * the dialog shows beside the field. Nothing is refreshed in that case,
 * because nothing changed.
 *
 * The refresh is global rather than a patch to one page: the list is
 * paginated and the member can sit on any page of it, the count cards are
 * aggregated on the server, and the detail page that raised the dialog holds
 * neither. Without it, going back to the list inside SWR's dedupe window
 * showed the old status. The keys are the ones hooks/useAdminUsers.ts
 * fetches under.
 */
export async function applyMemberStanding(
  userId: string,
  action: "suspend" | "reinstate",
  creds: StepUpCreds,
): Promise<void> {
  const auth = { password: creds.password, totp_code: creds.totp_code };
  if (action === "suspend") {
    await adminSuspendMember(userId, creds.reason ?? "", auth);
  } else {
    await adminReinstateMember(userId, creds.reason, auth);
  }
  await globalMutate(
    (key) =>
      key === "admin-member-counts" ||
      (Array.isArray(key) && key[0] === "admin-members"),
    undefined,
    { revalidate: true },
  );
}
