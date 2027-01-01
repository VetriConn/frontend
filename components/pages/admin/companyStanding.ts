import {
  adminSuspendCompany,
  adminReinstateCompany,
  type Company,
} from "@/lib/api/companies";
import type { StepUpCreds } from "./StepUpDialog";
import { stepUpRefusal, type StepUpRefusal } from "./StepUpFields";

/**
 * What to show in the dialog when a standing change is refused: the API's
 * own sentence when it gave one (see stepUpRefusal), and otherwise a plain
 * line about the company.
 */
export const companyStandingError = (caught: unknown): StepUpRefusal =>
  stepUpRefusal(
    caught,
    "Couldn't update the company. Check your connection and try again.",
  );

/**
 * Suspend or reinstate a company from one set of step-up credentials.
 *
 * The queue's row action and the drawer's own button raise the same
 * StepUpDialog for the same record, and each was picking the credentials
 * apart and calling the API by hand, in fifteen identical lines.
 *
 * Both calls carry the same three things: the admin's password, their code
 * when they have 2FA, and the reason they typed. The reason used to be sent
 * on a suspension only. The dialog requires one for a reinstatement as well,
 * and it was collected and then thrown away here, so the audit entry for
 * letting a company back in never said why.
 */
export const applyCompanyStanding = (
  companyId: string,
  action: "suspend" | "reinstate",
  creds: StepUpCreds,
): Promise<Company> => {
  const change = {
    reason: creds.reason,
    password: creds.password,
    totp_code: creds.totp_code,
  };
  return action === "suspend"
    ? adminSuspendCompany(companyId, change)
    : adminReinstateCompany(companyId, change);
};
