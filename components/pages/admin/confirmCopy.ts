import { useTranslations } from "next-intl";
import type { ConfirmDialogProps } from "./ConfirmDialog";
import type { StepUpDialogProps } from "./StepUpDialog";

/**
 * The words in the admin confirm dialogs, in one place.
 *
 * Three of these dialogs are raised from two screens each: a table or queue
 * row action, and the detail drawer's own button for the very same record.
 * Both have to ask the same question, because an admin who suspends a user
 * from the list and an admin who suspends that user from the drawer are
 * doing one thing, not two. They did ask the same question, letter for
 * letter, in two files at once. Nothing was holding them to it.
 *
 * What is shared here is the copy, not the component. ConfirmDialog is
 * already the one dialog and stays the one dialog: these are prop objects
 * the call sites spread into it. The words themselves are under
 * Admin.moderation.confirm; useConfirmCopy() reads them.
 *
 * The alternative, a small preset component per dialog, would have put six wrappers around one dialog and left the
 * next variant wanting a seventh. A record of words wants only another
 * entry, and an entry costs nothing to read past.
 *
 * Everything that is not a word stays at the call site. open, subject, busy,
 * onClose and onConfirm are wired to one screen's own state and would mean
 * nothing here.
 *
 * Not every confirm dialog is in this file. The two job dialogs are raised
 * from the same two-screen pairing and say genuinely different things from
 * each place, down to which side of the transaction they name: the drawer
 * tells the admin "The employer will be notified", the table says the reason
 * "is shown to the poster". That reads like a decision, or at least like one
 * somebody has to make on purpose, so it was left where it is.
 */
type ConfirmCopy = Pick<
  ConfirmDialogProps,
  | "title"
  | "description"
  | "confirmLabel"
  | "tone"
  | "reasonLabel"
  | "reasonPlaceholder"
>;

/** The words, and the two word-like switches, of a step-up prompt. */
type StepUpCopy = Pick<
  StepUpDialogProps,
  "title" | "description" | "confirmLabel" | "danger" | "requireReason"
>;

type ConfirmTranslator = ReturnType<
  typeof useTranslations<"Admin.moderation.confirm">
>;

export const confirmCopy = (t: ConfirmTranslator) => ({
  /**
   * Suspending and reinstating are the same dialog wearing two faces, which is
   * why this one is a function while the others are plain objects. Five separate
   * ternaries on the same boolean were spelled out at both call sites; here
   * the boolean is read once.
   *
   * Unlike the rest of this file these are props for StepUpDialog, not for
   * ConfirmDialog. Both member routes re-check the acting admin's password, as
   * suspending a company or an admin always has, so the dialog that asks
   * "are you sure" also has to ask "is it you". It names the member because
   * the prompt has no separate subject line, and a row action in a table of
   * twenty people is exactly where an admin needs to see whose name is on it.
   */
  userStanding: (suspending: boolean, name: string): StepUpCopy =>
    suspending
      ? {
          title: t("userSuspend.title"),
          description: t("userSuspend.description", { name }),
          confirmLabel: t("userSuspend.confirm"),
          danger: true,
          requireReason: true,
        }
      : {
          title: t("userReinstate.title"),
          description: t("userReinstate.description", { name }),
          confirmLabel: t("userReinstate.confirm"),
          danger: false,
          // Reversing another admin's call is the case a second admin is most
          // likely to have to account for, and for a long time it was the one
          // action here that recorded nothing. Suspending asked why and
          // reinstating did not.
          requireReason: true,
        },

  removePost: {
    title: t("removePost.title"),
    description: t("removePost.description"),
    reasonLabel: t("removePost.reasonLabel"),
    reasonPlaceholder: t("removePost.reasonPlaceholder"),
    confirmLabel: t("removePost.confirm"),
  } satisfies ConfirmCopy,

  rejectCompany: {
    title: t("rejectCompany.title"),
    description: t("rejectCompany.description"),
    reasonLabel: t("rejectCompany.reasonLabel"),
    reasonPlaceholder: t("rejectCompany.reasonPlaceholder"),
    confirmLabel: t("rejectCompany.confirm"),
    tone: "danger",
  } satisfies ConfirmCopy,

  /*
   * The two job dialogs, settled.
   *
   * These were the one pair that genuinely disagreed rather than being copied.
   * The drawer said "Confirm rejection" where the table said "Reject Job", and
   * the two descriptions and placeholders were written separately and said
   * different things about the same action. Same for unpublish.
   *
   * The owner ruled that rejecting a job should say "Reject Job", which is also
   * the shape rejectCompany above already uses, so the table's wording
   * wins throughout rather than a new blend being invented. "Confirm rejection"
   * and "Confirm Unpublish" are retired.
   */
  rejectJob: {
    title: t("rejectJob.title"),
    description: t("rejectJob.description"),
    reasonLabel: t("rejectJob.reasonLabel"),
    reasonPlaceholder: t("rejectJob.reasonPlaceholder"),
    confirmLabel: t("rejectJob.confirm"),
    tone: "danger",
  } satisfies ConfirmCopy,

  unpublishJob: {
    title: t("unpublishJob.title"),
    description: t("unpublishJob.description"),
    reasonLabel: t("unpublishJob.reasonLabel"),
    reasonPlaceholder: t("unpublishJob.reasonPlaceholder"),
    confirmLabel: t("unpublishJob.confirm"),
    tone: "danger",
  } satisfies ConfirmCopy,

  /*
   * The two event dialogs.
   *
   * Cancelling and deleting an event are not two words for one action, which is
   * the whole reason both exist and both ask. Cancelling keeps the page
   * answering so a link somebody shared says the event is off; deleting takes
   * the page away, which is right for an event entered by mistake and wrong for
   * one anybody may already have seen. Each description says which it is, in
   * those terms, because the admin choosing between them is choosing between
   * those two outcomes and nothing else on the screen says so.
   *
   * Both collect a reason. Cancelling sends it on as cancellation_reason, which
   * the public page shows to a reader; deleting sends it to the audit log only,
   * since there is no page left to show it on. The placeholders are written to
   * make that difference obvious while the admin is typing.
   */
  cancelEvent: {
    title: t("cancelEvent.title"),
    description: t("cancelEvent.description"),
    reasonLabel: t("cancelEvent.reasonLabel"),
    reasonPlaceholder: t("cancelEvent.reasonPlaceholder"),
    confirmLabel: t("cancelEvent.confirm"),
    tone: "danger",
  } satisfies ConfirmCopy,

  deleteEvent: {
    title: t("deleteEvent.title"),
    description: t("deleteEvent.description"),
    reasonLabel: t("deleteEvent.reasonLabel"),
    reasonPlaceholder: t("deleteEvent.reasonPlaceholder"),
    confirmLabel: t("deleteEvent.confirm"),
    tone: "danger",
  } satisfies ConfirmCopy,

  /*
   * The two news dialogs.
   *
   * Hiding a headline is the only moderation action news has, and restoring it
   * is the reversal. Both ask why, which is the lesson userStandingConfirm at
   * the top of this file records: the trail could say why something came down
   * and never why it went back up. Here that asymmetry would bite harder than
   * usual, because the NEWS_VISIBILITY_CHANGED audit entry is the only trace
   * either direction leaves anywhere. The item itself is overwritten by the feed
   * on the next run and deleted by a TTL after six months.
   *
   * Neither reason reaches anybody outside the console. There is nobody to
   * notify: the words are a federal department's and the item is a link to their
   * page, so a hidden headline has no author waiting to hear why.
   */
  hideNews: {
    title: t("hideNews.title"),
    description: t("hideNews.description"),
    reasonLabel: t("hideNews.reasonLabel"),
    reasonPlaceholder: t("hideNews.reasonPlaceholder"),
    confirmLabel: t("hideNews.confirm"),
    tone: "danger",
  } satisfies ConfirmCopy,

  restoreNews: {
    title: t("restoreNews.title"),
    description: t("restoreNews.description"),
    reasonLabel: t("restoreNews.reasonLabel"),
    reasonPlaceholder: t("restoreNews.reasonPlaceholder"),
    confirmLabel: t("restoreNews.confirm"),
    tone: "neutral",
  } satisfies ConfirmCopy,
});

export const useConfirmCopy = () =>
  confirmCopy(useTranslations("Admin.moderation.confirm"));
