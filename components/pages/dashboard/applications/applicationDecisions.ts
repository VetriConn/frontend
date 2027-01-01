/**
 * What an employer may do to an application's status, and when the screen
 * asks before doing it.
 *
 * The server owns the rule. This mirrors it so the applicants menu never
 * offers a move the API will refuse:
 *
 *  - from pending or reviewed, any status may be set;
 *  - accepted and rejected may be swapped for each other;
 *  - accepted or rejected may NOT go back to pending or reviewed. The API
 *    answers 409 "A decided application cannot go back to pending or
 *    reviewed".
 *
 * A decision is something the applicant has been told. Any status could be
 * set from any other, so an application went reviewed, accepted, rejected,
 * pending, each change notifying the applicant, and ended on "pending" after
 * an acceptance. Swapping one decision for the other is still allowed,
 * because a wrong click has to be correctable, but it asks first.
 */

import type { ApplicationItem } from "@/types/api";

/** The statuses an employer sets from the applicants list. */
export const EMPLOYER_STATUSES = ["reviewed", "accepted", "rejected"] as const;

export type EmployerStatus = (typeof EMPLOYER_STATUSES)[number];

/** A status the applicant has been told as the outcome. */
export type ApplicationDecision = "accepted" | "rejected";

export function isDecision(status: string): status is ApplicationDecision {
  return status === "accepted" || status === "rejected";
}

/** The statuses an application can be moved to from where it stands. */
export function availableStatuses(
  current: ApplicationItem["status"],
): EmployerStatus[] {
  if (current === "accepted") return ["rejected"];
  if (current === "rejected") return ["accepted"];
  return EMPLOYER_STATUSES.filter((status) => status !== current);
}

/**
 * True when a move swaps one decision for the other. The applicant has
 * already been told the first one, so the screen confirms before sending a
 * second.
 */
export function reversesDecision(
  current: ApplicationItem["status"],
  next: EmployerStatus,
): next is ApplicationDecision {
  return isDecision(current) && isDecision(next) && current !== next;
}
