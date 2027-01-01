/**
 * The chips a job card and the job page show, in the reader's language.
 *
 * The only chip rule there is. Both functions take a translator and go
 * through localizedFieldLabel, so the board and the job page cannot name an
 * industry, a job type or a work arrangement differently from each other, in
 * either language. Their English-only predecessors in lib/job-display, which
 * answered from the *_LABELS tables, lost their last caller when the job
 * page was translated and are gone; no dashboard or console screen shows
 * chips.
 */

import type { Job } from "@/types/job";
import {
  localizedFieldLabel,
  type JobFieldTranslator,
} from "@/lib/job-fields";

/**
 * A tag as a person should read it.
 *
 * Tags carry one vocabulary, industries, so a tag that is an industry code
 * takes its name from the catalogue. The classifier's slugs are lower case
 * and a stored tag may not be, hence the normalising. Anything else is
 * de-slugged rather than dropped.
 */
export function localizedTagLabel(t: JobFieldTranslator, tag: string): string {
  return localizedFieldLabel(t, "industry", tag.trim().toLowerCase()) ?? "";
}

/**
 * The chips for one job, from the structured columns: category, employment
 * shape, arrangement. The category column wins over the tags, which are the
 * same vocabulary on a row that has no category.
 *
 * Deduplicated on the name the reader sees, so the same word cannot render
 * twice on one card.
 */
export function localizedJobChipLabels(
  t: JobFieldTranslator,
  job: Pick<Job, "tags" | "job_category" | "job_type" | "work_arrangement">,
): string[] {
  const industryChips = job.job_category
    ? [localizedFieldLabel(t, "industry", job.job_category)]
    : (job.tags ?? []).map((tag) => localizedTagLabel(t, tag.name));

  const chips = [
    ...industryChips,
    localizedFieldLabel(t, "jobType", job.job_type),
    localizedFieldLabel(t, "workArrangement", job.work_arrangement),
  ].filter((chip): chip is string => Boolean(chip));

  return [...new Set(chips)];
}
