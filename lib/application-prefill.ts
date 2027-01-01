import type { UserProfile } from "@/types/api";
import { EXPERIENCE_LEVEL_KEYS } from "@/lib/profile-options";

/**
 * What the application form can fill in on the applicant's behalf.
 *
 * Extracted from the form so it can be tested against, rather than a copy of
 * it being tested — a duplicated rule passes happily while the real one
 * drifts.
 */

export type PrefillProfile = Pick<
  UserProfile,
  | "full_name"
  | "email"
  | "phone_number"
  | "years_of_experience"
  | "job_title"
  // Résumés already on the profile, offered instead of a fresh upload.
  | "documents"
>;

/**
 * The résumés on a profile, newest first.
 *
 * Only ever offered as a choice — the application sends the document's ID and
 * the server resolves it against this account's own documents. A URL from a
 * client is an invitation to name somebody else's file.
 */
export function storedResumes(
  // Only the documents matter here; asking for the whole profile would make
  // this untestable without inventing a name and an email for every case.
  profile: Pick<PrefillProfile, "documents"> | null | undefined,
) {
  return (profile?.documents ?? [])
    .filter((doc) => !!doc._id && !!doc.url)
    .sort((a, b) => {
      const at = new Date(a.upload_date ?? 0).getTime();
      const bt = new Date(b.upload_date ?? 0).getTime();
      return bt - at;
    });
}

export interface PrefillableFields {
  fullName: string;
  email: string;
  phone: string;
  relevantExperience: string;
}

/**
 * A `t` scoped to the `JobApplyForm` namespace: `useTranslations` in the
 * form. The opener is one message there, so it is written in the language
 * the applicant is applying in.
 */
export type OpenerTranslator = (
  key: "experienceOpener",
  values: Record<string, string>,
) => string;

/**
 * An opening line, built from what the applicant has already told us.
 *
 * Facing an empty box is where applications get abandoned, and this audience
 * is often returning to work after a long gap. It is a complete, true
 * sentence rather than a fragment: if it is submitted unedited it still
 * reads as something a person wrote. It stops there, so the part that makes
 * the application theirs is theirs.
 *
 * Both facts or neither: "I have  of experience as a ." is worse than an
 * empty box.
 *
 * The words are the catalogue's. This used to build an English sentence
 * itself, so somebody applying in French opened the form on "I have 3 to 5
 * years of experience as a ..." in a box they were about to write French in,
 * and sent it to the employer if they did not notice.
 */
export function experienceOpener(
  t: OpenerTranslator,
  profile: PrefillProfile,
): string {
  const years = profile.years_of_experience?.trim();
  const role = profile.job_title?.trim();
  if (!years || !role) return "";
  const sentence = t("experienceOpener", {
    // One of the six spans a profile can state, under the name the
    // catalogues file it by. The message spells each one as it reads inside
    // a sentence. Anything else takes the message's last branch and is
    // printed from `years`, as stored.
    span: EXPERIENCE_LEVEL_KEYS[years] ?? "other",
    // The stored values are hyphenated ranges ("3-5 years"). A range is
    // written "3 to 5": a hyphen between two numbers is read aloud as
    // nothing.
    years: years.replace(/-/g, " to "),
    role,
  });
  // The space after the full stop is not copy, so it is not in the
  // catalogue, where a tidy editor would trim it. It leaves the cursor
  // ready for the specifics.
  return `${sentence} `;
}

/**
 * Fills only fields that are still empty.
 *
 * The form's initial state read the profile directly, which is undefined on
 * the first render because the profile is still in flight — so phone
 * initialised empty and stayed empty however long the answer took. Name and
 * email had the same hole; phone was the one that showed, being most often
 * blank and marked required.
 *
 * Emptiness is the whole guard. A restored draft and anything typed are the
 * applicant's own and are never ours to overwrite, and the draft loader races
 * this — so it has to be safe in either order, and re-running it is a no-op.
 */
export function prefillFromProfile(
  t: OpenerTranslator,
  current: PrefillableFields,
  profile: PrefillProfile | null | undefined,
): PrefillableFields {
  if (!profile) return current;

  const next = { ...current };
  if (!current.fullName.trim() && profile.full_name) {
    next.fullName = profile.full_name;
  }
  if (!current.email.trim() && profile.email) {
    next.email = profile.email;
  }
  if (!current.phone.trim() && profile.phone_number) {
    next.phone = profile.phone_number;
  }
  if (!current.relevantExperience.trim()) {
    const opener = experienceOpener(t, profile);
    if (opener) next.relevantExperience = opener;
  }
  return next;
}
