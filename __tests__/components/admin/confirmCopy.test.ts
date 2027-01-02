/**
 * The admin confirm dialogs, and the one thing that went wrong with them.
 *
 * Several admin screens come in pairs, a table and a detail drawer, and each
 * pair renders the same dialog. Three pairs were byte-identical copies. The
 * job pair was not: it had been written twice independently and the two said
 * different things, so rejecting a job from the table and from the drawer
 * read differently.
 *
 * That is the failure this file guards. Not "is the wording nice", which no
 * test can judge, but "does the same action say the same thing", which is
 * exactly what a shared module makes checkable.
 */
import { createTranslator } from "next-intl";
import { confirmCopy } from "@/components/pages/admin/confirmCopy";
import en from "@/messages/en";
import fr from "@/messages/fr";

const copyIn = (locale: "en" | "fr") =>
  confirmCopy(
    createTranslator({
      locale,
      messages: locale === "fr" ? fr : en,
      namespace: "Admin.moderation.confirm",
    }),
  );

const {
  rejectJob: REJECT_JOB_CONFIRM,
  unpublishJob: UNPUBLISH_JOB_CONFIRM,
  rejectCompany: REJECT_COMPANY_CONFIRM,
  removePost: REMOVE_POST_CONFIRM,
  hideNews: HIDE_NEWS_CONFIRM,
  restoreNews: RESTORE_NEWS_CONFIRM,
  userStanding: userStandingConfirm,
} = copyIn("en");

/** Whoever the member dialog is about. It names them, so it needs a name. */
const MEMBER = "Jordan Tremblay";

const ALL = [
  REJECT_JOB_CONFIRM,
  UNPUBLISH_JOB_CONFIRM,
  REJECT_COMPANY_CONFIRM,
  REMOVE_POST_CONFIRM,
  HIDE_NEWS_CONFIRM,
  RESTORE_NEWS_CONFIRM,
  userStandingConfirm(true, MEMBER),
  userStandingConfirm(false, MEMBER),
];

describe("confirm dialog copy", () => {
  it("gives every dialog a title and a confirm label", () => {
    for (const copy of ALL) {
      expect(copy.title?.trim()).toBeTruthy();
      expect(copy.confirmLabel?.trim()).toBeTruthy();
    }
  });

  it("uses no dashes, since these strings are read aloud", () => {
    for (const copy of ALL) {
      expect(JSON.stringify(copy)).not.toMatch(/[–—]/);
    }
  });

  it("names the action on the button rather than saying Confirm", () => {
    // The owner's ruling: rejecting a job says "Reject Job". "Confirm
    // rejection" and "Confirm Unpublish" were the outliers and are retired.
    expect(REJECT_JOB_CONFIRM.confirmLabel).toBe("Reject Job");
    expect(UNPUBLISH_JOB_CONFIRM.confirmLabel).toBe("Unpublish");
    expect(REJECT_COMPANY_CONFIRM.confirmLabel).toBe("Reject Company");
  });

  it("marks the destructive ones as destructive", () => {
    expect(REJECT_JOB_CONFIRM.tone).toBe("danger");
    expect(UNPUBLISH_JOB_CONFIRM.tone).toBe("danger");
    expect(REJECT_COMPANY_CONFIRM.tone).toBe("danger");
  });

  it("asks for a reason wherever one is shown to the person affected", () => {
    for (const copy of [
      REJECT_JOB_CONFIRM,
      UNPUBLISH_JOB_CONFIRM,
      REJECT_COMPANY_CONFIRM,
      REMOVE_POST_CONFIRM,
    ]) {
      expect(copy.reasonLabel?.trim()).toBeTruthy();
      expect(copy.reasonPlaceholder?.trim()).toBeTruthy();
    }
  });

  it("says something different for suspend and reinstate", () => {
    // One boolean drove five parallel ternaries written out twice. If the two
    // branches ever collapse to the same text, the factory has lost its point.
    const suspend = userStandingConfirm(true, MEMBER);
    const reinstate = userStandingConfirm(false, MEMBER);
    expect(suspend.title).not.toBe(reinstate.title);
    expect(suspend.confirmLabel).not.toBe(reinstate.confirmLabel);
  });

  it("treats suspending as destructive and reinstating as not", () => {
    expect(userStandingConfirm(true, MEMBER).danger).toBe(true);
    expect(userStandingConfirm(false, MEMBER).danger).toBe(false);
  });

  it("names the member in both halves, since the prompt has no subject line", () => {
    // Raised from a row in a table of twenty people. The name in the dialog
    // is the only thing that says which row was pressed.
    expect(userStandingConfirm(true, MEMBER).description).toContain(MEMBER);
    expect(userStandingConfirm(false, MEMBER).description).toContain(MEMBER);
  });
});

describe("confirm dialog copy in French", () => {
  it("names the action, and the member, in French", () => {
    const french = copyIn("fr");
    expect(french.rejectJob.title).toBe("Refuser cette offre d'emploi?");
    expect(french.rejectJob.confirmLabel).toBe("Refuser l'offre");
    expect(french.userStanding(true, MEMBER).description).toContain(MEMBER);
    expect(french.userStanding(false, MEMBER).confirmLabel).toBe(
      "Rétablir l'accès",
    );
    expect(JSON.stringify(french.cancelEvent)).not.toMatch(/[–—]|Cancel/);
  });
});

/**
 * Reversing another admin's call has to be accountable too.
 *
 * Suspending asked why from the start; reinstating asked nothing, so the
 * trail could say why somebody lost access and never why they got it back.
 * That asymmetry ran the whole length of the admin surface and it is the
 * thing most likely to creep back, because a reinstate reads as the harmless
 * half of the pair.
 */
describe("reversals record a reason", () => {
  it("reinstating a user asks why, exactly as suspending does", () => {
    // The member dialog is a step-up prompt, whose reason field is switched
    // on rather than labelled, so that switch is what has to stay on.
    expect(userStandingConfirm(false, MEMBER).requireReason).toBe(true);
  });

  it("and both halves of the pair ask", () => {
    for (const suspending of [true, false]) {
      expect(userStandingConfirm(suspending, MEMBER).requireReason).toBe(true);
    }
  });

  it("the reinstate copy tells the user the reason reaches them", () => {
    expect(userStandingConfirm(false, MEMBER).description).toMatch(
      /data export/i,
    );
  });

  it("restoring a headline asks why, exactly as hiding does", () => {
    // Same asymmetry, one surface along. Here it would bite harder: the audit
    // entry is the only record either direction leaves, since the item itself
    // is overwritten by the next feed run.
    expect(RESTORE_NEWS_CONFIRM.reasonLabel).toBeTruthy();
    expect(RESTORE_NEWS_CONFIRM.reasonPlaceholder).toBeTruthy();
    expect(HIDE_NEWS_CONFIRM.reasonLabel).toBeTruthy();
  });

  it("treats restoring a headline as non-destructive", () => {
    expect(HIDE_NEWS_CONFIRM.tone).toBe("danger");
    expect(RESTORE_NEWS_CONFIRM.tone).not.toBe("danger");
  });
});
