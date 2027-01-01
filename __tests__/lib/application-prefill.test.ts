/**
 * The application form fills from the profile when the profile arrives.
 *
 * Its initial state read `userProfile?.phone_number`, which is undefined on
 * the first render because the profile is still in flight — so the field
 * initialised empty and stayed empty however long the answer took. Name and
 * email had the same hole; phone was the one that showed, being most often
 * blank and the field the form marks required.
 */

import { createTranslator } from "next-intl";
import en from "@/messages/en";
import fr from "@/messages/fr";
import {
  prefillFromProfile,
  experienceOpener,
  storedResumes,
  type OpenerTranslator,
  type PrefillableFields,
  type PrefillProfile,
} from "@/lib/application-prefill";
import { EXPERIENCE_LEVELS } from "@/lib/profile-options";

// next-intl's own translators over the catalogues the site ships, with an
// onError that throws, so a missing message cannot pass as its own key.
const onError = (error: Error) => {
  throw error;
};
const tEn: OpenerTranslator = createTranslator({
  locale: "en",
  messages: en,
  namespace: "JobApplyForm",
  onError,
});
const tFr: OpenerTranslator = createTranslator({
  locale: "fr",
  messages: fr,
  namespace: "JobApplyForm",
  onError,
});

const empty: PrefillableFields = {
  fullName: "",
  email: "",
  phone: "",
  relevantExperience: "",
};

const profile: PrefillProfile = {
  full_name: "Wisdom Adele",
  email: "a@example.com",
  phone_number: "+14165551234",
  years_of_experience: "3-5 years",
  job_title: "Customer Service Representative",
};

describe("prefillFromProfile", () => {
  it("fills the contact fields once the profile lands", () => {
    const out = prefillFromProfile(tEn, empty, profile);
    expect(out.phone).toBe("+14165551234");
    expect(out.fullName).toBe("Wisdom Adele");
    expect(out.email).toBe("a@example.com");
  });

  it("never overwrites what the applicant typed", () => {
    const typed = { ...empty, phone: "+15195550000", fullName: "Different Name" };
    const out = prefillFromProfile(tEn, typed, profile);
    expect(out.phone).toBe("+15195550000");
    expect(out.fullName).toBe("Different Name");
  });

  it("never overwrites a restored draft", () => {
    // The draft loader races this, so it has to be safe in either order.
    const draft = {
      ...empty,
      relevantExperience: "Twenty years on the floor at Canadian Tire.",
    };
    expect(prefillFromProfile(tEn, draft, profile).relevantExperience).toBe(
      "Twenty years on the floor at Canadian Tire.",
    );
  });

  it("is a no-op when run again", () => {
    const once = prefillFromProfile(tEn, empty, profile);
    expect(prefillFromProfile(tEn, once, profile)).toEqual(once);
  });

  it("does nothing before the profile arrives", () => {
    expect(prefillFromProfile(tEn, empty, null)).toEqual(empty);
    expect(prefillFromProfile(tEn, empty, undefined)).toEqual(empty);
  });

  it("ignores a field the profile does not have", () => {
    const out = prefillFromProfile(tEn, empty, { ...profile, phone_number: undefined });
    expect(out.phone).toBe("");
    expect(out.fullName).toBe("Wisdom Adele");
  });
});

describe("experienceOpener", () => {
  it("opens with a true sentence the applicant can continue", () => {
    expect(experienceOpener(tEn, profile)).toBe(
      "I have 3 to 5 years of experience as a Customer Service Representative. ",
    );
  });

  it("ends the sentence rather than trailing off", () => {
    // If it is submitted unedited it still has to read as something a person
    // wrote — and the trailing space leaves the cursor ready for specifics.
    expect(experienceOpener(tEn, profile).endsWith(". ")).toBe(true);
  });

  it("sets the range in an en dash, as the profile screen does", () => {
    expect(experienceOpener(tEn, profile)).toContain("3 to 5");
    expect(experienceOpener(tEn, profile)).not.toContain("3-5");
  });

  it("handles the open-ended range without mangling it", () => {
    expect(experienceOpener(tEn, { ...profile, years_of_experience: "20+ years" })).toContain(
      "20+ years",
    );
  });

  it("writes nothing when either half is missing", () => {
    // "I have  of experience as a ." is worse than an empty box.
    expect(experienceOpener(tEn, { ...profile, job_title: undefined })).toBe("");
    expect(experienceOpener(tEn, { ...profile, years_of_experience: undefined })).toBe("");
    expect(experienceOpener(tEn, { ...profile, job_title: "   " })).toBe("");
  });

  it("opens in French for somebody applying in French", () => {
    // The sentence is sent to the employer as the applicant's own words if
    // they leave it, so it is written in the language they are applying in.
    expect(
      experienceOpener(tFr, { ...profile, job_title: "Préposé à l'entretien" }),
    ).toBe("J'ai de 3 à 5 ans d'expérience comme Préposé à l'entretien. ");
    expect(
      experienceOpener(tFr, { ...profile, years_of_experience: "20+ years" }),
    ).toBe(
      "J'ai plus de 20 ans d'expérience comme Customer Service Representative. ",
    );
  });

  it("spells every span a profile can state, in both languages", () => {
    // Each span has its own branch in the message. One that lost its branch
    // would fall through to the last one, which prints the stored English
    // text ("3 to 5 years") into a French sentence, and would still read
    // correctly in English, so only the French half can catch it.
    const spans = EXPERIENCE_LEVELS.map((level) => level.value);
    expect(spans).toHaveLength(6);
    for (const span of spans) {
      const french = experienceOpener(tFr, {
        ...profile,
        years_of_experience: span,
      });
      expect(french).toMatch(/^J'ai (de \d+ à \d+ ans|plus de 20 ans) d'expérience comme /);
      expect(french).not.toMatch(/\byears?\b|\bto\b/);

      // The English sentence reads exactly as it did when it was built in
      // code: the stored span with its hyphen written as "to".
      expect(experienceOpener(tEn, { ...profile, years_of_experience: span })).toBe(
        `I have ${span.replace(/-/g, " to ")} of experience as a Customer Service Representative. `,
      );
    }
  });

  it("prints a span it does not know as the profile stores it", () => {
    expect(
      experienceOpener(tEn, { ...profile, years_of_experience: "About 30 years" }),
    ).toBe(
      "I have About 30 years of experience as a Customer Service Representative. ",
    );
  });
});

/**
 * Résumés already on the profile, offered instead of a fresh upload.
 *
 * The application sends the document's ID and the server resolves it against
 * that account's own documents (services/resumeSource) — never a URL, which
 * would be an invitation to name somebody else's file.
 */
describe("storedResumes", () => {
  const doc = (over: Record<string, unknown> = {}) => ({
    _id: "d1",
    name: "My CV.pdf",
    url: "https://res.cloudinary.com/x/cv.pdf",
    upload_date: "2026-01-01T00:00:00.000Z",
    ...over,
  });

  it("offers what the profile holds", () => {
    expect(storedResumes({ documents: [doc()] })).toHaveLength(1);
  });

  it("puts the most recent first, since that is the one they mean", () => {
    const older = doc({ _id: "old", upload_date: "2025-01-01T00:00:00.000Z" });
    const newer = doc({ _id: "new", upload_date: "2026-06-01T00:00:00.000Z" });
    expect(storedResumes({ documents: [older, newer] }).map((d) => d._id)).toEqual([
      "new",
      "old",
    ]);
  });

  it("skips anything that cannot actually be attached", () => {
    // No id means nothing to send; no url means nothing behind it. Either
    // would render a choice that silently fails on submit.
    const usable = storedResumes({
      documents: [doc(), doc({ _id: undefined }), doc({ url: "" })],
    });
    expect(usable).toHaveLength(1);
  });

  it("offers nothing when there is no profile yet", () => {
    expect(storedResumes(null)).toEqual([]);
    expect(storedResumes({})).toEqual([]);
  });
});
