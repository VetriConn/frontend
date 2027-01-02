import type { Messages } from "@/messages/en";
import { isDrawerOpen } from "./anchors";

/**
 * The tour's step definitions.
 *
 * The words are under App.settings.tour.steps, keyed by step id. Two sentences a step at most, and every step names its
 * subject in words rather than relying on the spotlight, because the
 * highlight is not available to a screen reader and is not much use to
 * anyone reading at 125%.
 *
 * A step is dropped, not broken, when its anchor is absent: an account with no
 * company has no `nav-companies` element and simply sees a shorter tour with a
 * correct "n of m".
 */

export interface TourStep {
  /** Stable id: the React key, and the key of the step's words. */
  id: keyof Messages["App"]["settings"]["tour"]["steps"];
  /** `data-tour` anchor. Omit for a step that is centred on screen. */
  anchor?: string;
  /**
   * Only include this step when the nav is in its drawer layout.
   *
   * Used by the one step that asks the reader to open the menu, which would
   * be nonsense on a desktop bar where the items are already on screen.
   */
  drawerOnly?: boolean;
  /**
   * Hold this step until the reader does something, rather than showing Next.
   *
   * The tour advances by itself once the predicate passes. Only the open-the-
   * menu step uses it, and it is what replaced the tour clicking the drawer
   * open behind the reader's back.
   */
  waitFor?: () => boolean;
}

export const BASE_TOUR: TourStep[] = [
  {
    id: "welcome",
  },
  {
    id: "open-menu",
    anchor: "nav-menu-toggle",
    drawerOnly: true,
    waitFor: () => isDrawerOpen(),
  },
  {
    id: "find-jobs",
    anchor: "nav-find-jobs",
  },
  {
    id: "postings",
    anchor: "nav-postings",
  },
  {
    id: "inbox",
    anchor: "nav-inbox",
  },
  {
    id: "companies",
    anchor: "nav-companies",
  },
  {
    id: "account",
    anchor: "nav-account",
  },
];

/**
 * The company tour, shown on a first visit to the Companies page.
 *
 * Kept separate from the base tour rather than appended to it. Six steps is
 * already the limit of what people finish, and these three are only relevant
 * to an account that has a company, which most will not have on day one.
 */
export const COMPANY_TOUR: TourStep[] = [
  {
    id: "co-companies",
    anchor: "nav-companies",
  },
  {
    id: "co-postings",
    anchor: "nav-postings",
  },
  {
    id: "co-applicants",
    anchor: "nav-postings",
  },
];

/** Which tours exist. The key is what the API is told on completion. */
export const TOURS = {
  dashboard: BASE_TOUR,
  company: COMPANY_TOUR,
} as const;

export type TourId = keyof typeof TOURS;

