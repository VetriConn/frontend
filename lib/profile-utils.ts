/**
 * Profile Completion Utilities
 * Single source of truth for calculating profile completion.
 * Used by: useUserProfile hook, ProfileCompletionCard, CompleteProfileCard, ProfileHeader badge.
 */

import { UserProfile } from "@/types/api";

/** Each is also the key of its name under App.profile.completion.fields. */
export type CompletionField =
  | "full_name"
  | "picture"
  | "phone_number"
  | "location"
  | "bio"
  | "job_title"
  | "industry"
  | "years_of_experience"
  | "work_experience"
  | "education"
  | "skills";

export interface CompletionItem {
  field: CompletionField;
  /** Element ID on the profile page to scroll to */
  scrollTo: string;
}

export interface CompletionStatus {
  percentage: number;
  completed: number;
  total: number;
  completedSections: string[];
  incompleteSections: string[];
  items: (CompletionItem & { isComplete: boolean })[];
}

/**
 * The list of fields a user should complete.
 * Every field here helps us tailor job recommendations to the user.
 */
export const PROFILE_COMPLETION_FIELDS: CompletionItem[] = [
  { field: "full_name", scrollTo: "profile-header" },
  { field: "picture", scrollTo: "profile-header" },
  {
    field: "phone_number",
    scrollTo: "contact-info-card",
  },
  { field: "location", scrollTo: "contact-info-card" },
  { field: "bio", scrollTo: "profile-header" },
  {
    field: "job_title",
    scrollTo: "professional-info-card",
  },
  { field: "industry", scrollTo: "professional-info-card" },
  {
    field: "years_of_experience",
    scrollTo: "professional-info-card",
  },
  {
    field: "work_experience",
    scrollTo: "work-experience-card",
  },
  { field: "education", scrollTo: "education-card" },
  {
    field: "skills",
    scrollTo: "skills-card",
  },
];

/**
 * Check whether a single profile field is considered "filled".
 */
function isFieldFilled(profile: UserProfile, field: string): boolean {
  const value = profile[field as keyof UserProfile];
  if (
    field === "documents" ||
    field === "work_experience" ||
    field === "education" ||
    field === "skills"
  ) {
    return Array.isArray(value) && value.length > 0;
  }
  if (field === "picture") {
    // Picture must be a real URL, not empty
    if (typeof value !== "string") return false;
    return value.trim() !== "";
  }
  if (field === "location") {
    // location can be explicit or derived from city + country
    if (
      typeof profile.location === "string" &&
      profile.location.trim() !== ""
    ) {
      return true;
    }
    const city = profile.city || "";
    const country = profile.country || "";
    return city.trim() !== "" && country.trim() !== "";
  }
  if (typeof value === "string") {
    return value.trim() !== "";
  }
  return value !== undefined && value !== null;
}

/**
 * Calculate profile completion percentage and section status.
 *
 * @param profile - User profile object (from API or mapped)
 * @returns CompletionStatus with percentage, counts, and per-item status
 */
export function calculateProfileCompletion(
  profile: UserProfile,
): CompletionStatus {
  const completedSections: string[] = [];
  const incompleteSections: string[] = [];

  const items = PROFILE_COMPLETION_FIELDS.map((item) => {
    const isComplete = isFieldFilled(profile, item.field);
    if (isComplete) {
      completedSections.push(item.field);
    } else {
      incompleteSections.push(item.field);
    }
    return { ...item, isComplete };
  });

  const total = PROFILE_COMPLETION_FIELDS.length;
  const completed = completedSections.length;
  const percentage = Math.round((completed / total) * 100);

  return {
    percentage,
    completed,
    total,
    completedSections,
    incompleteSections,
    items,
  };
}
