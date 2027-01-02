import useSWR from "swr";
import {
  adminListJobs,
  adminApproveJob,
  adminRejectJob,
  getJobById,
  type AdminJobRaw,
  adminJobCounts,
} from "@/lib/api/jobs";
import type { JobVocabulary } from "@/lib/job-fields";
import type { Messages } from "@/messages/en";

// ─── Types ───────────────────────────────────────────────────────────────────

export type AdminJobStatus = "pending" | "approved" | "rejected";

/** A key under Admin.moderation.jobDetail.fields. */
type PostingField = keyof Messages["Admin"]["moderation"]["jobDetail"]["fields"];

/** What the employer stored, for the screen to word in the reader's language. */
export type PostingValue =
  | { kind: "code"; vocabulary: JobVocabulary; code: string }
  | { kind: "codes"; vocabulary: JobVocabulary; codes: string[] }
  | { kind: "text"; text: string }
  | { kind: "date"; date: string }
  | { kind: "yes" };

interface PostingDetail {
  field: PostingField;
  value: PostingValue;
}

export interface AdminJob {
  id: string;
  role: string;
  company_name: string;
  company_logo?: string;
  location: string;
  /** The stored job type code. */
  employment_type?: string;
  compensation?: AdminJobRaw["compensation"];
  description: string;
  /** The Tasks list. Present on the public page and absent here until now. */
  responsibilities: string[];
  requirements: string[];
  /**
   * Everything else the employer submitted, carried through so the reviewer
   * sees at least what a candidate will. The inclusion claims especially:
   * "veteran-friendly" and "accessible" are promises this board makes on an
   * employer's behalf to the people least able to absorb a false one, and
   * they were being approved unseen.
   */
  details: PostingDetail[];
  /** What applicants are asked before they can apply. */
  screening: Array<{ question: string; type: string; required: boolean }>;
  submittedAt: string; // ISO
  approvedAt?: string;
  rejectedAt?: string;
  applications?: number;
  status: AdminJobStatus;
  rejection_reason?: string;
  /** __v the row was loaded at; decisions are preconditioned on it. */
  version?: number;
  /** Keyword scam signals from the backend detector, worth a close look. */
  scam_flags?: string[];
  employer: {
    id: string;
    verified: boolean;
  };
}

// ─── Mapping (raw lean job → view model) ─────────────────────────────────────

function deriveStatus(j: AdminJobRaw): AdminJobStatus {
  // moderation_status is the single verdict field (schema default "pending",
  // no pre-default documents exist); the old is_approved/rejected_at
  // fallback chain disagreed with the employer surface and is gone with it.
  return j.moderation_status ?? "pending";
}


/** A row only appears when the employer actually supplied it. */
function postingDetails(j: AdminJobRaw): PostingDetail[] {
  const rows: PostingDetail[] = [];
  const add = (field: PostingField, value: PostingValue | false) => {
    if (value) rows.push({ field, value });
  };
  const code = (vocabulary: JobVocabulary, value?: string): PostingValue | false =>
    !!value && { kind: "code", vocabulary, code: value };
  const codes = (vocabulary: JobVocabulary, values?: string[]): PostingValue | false =>
    !!values?.length && { kind: "codes", vocabulary, codes: values };
  const text = (value?: string): PostingValue | false =>
    !!value && { kind: "text", text: value };
  const date = (value?: string): PostingValue | false =>
    !!value && { kind: "date", date: value };
  const yes = (value?: boolean): PostingValue | false =>
    !!value && { kind: "yes" };

  add("category", code("industry", j.job_category));
  add("workArrangement", code("workArrangement", j.work_arrangement));
  add("experienceLevel", code("experienceLevel", j.experience_level));
  add("minQualification", code("minQualification", j.min_qualification));
  add("securityClearance", code("securityClearance", j.security_clearance));
  add("workSchedule", code("workSchedule", j.work_schedule));
  add("physicalDemands", code("physicalDemands", j.physical_demands));
  add("skills", text(j.skills));
  add("languages", codes("language", j.languages));
  add("benefits", codes("benefit", j.benefits));
  add("certifications", text((j.certifications ?? []).join(", ")));
  add("openings", text(j.openings ? String(j.openings) : undefined));
  add("deadline", date(j.application_deadline));
  add("start", date(j.start_date));

  // Claims, grouped last because they are what a reviewer is really deciding
  // about. The rest is description, these are undertakings.
  add("veteranFriendly", yes(j.veteran_friendly));
  add("openToReturners", yes(j.open_to_returners));
  add("accommodations", yes(j.accommodations_offered));
  add("accessible", yes(j.physically_accessible));
  add("visa", yes(j.visa_sponsorship));
  add("driversLicence", yes(j.requires_drivers_license));

  return rows;
}

export function toAdminJob(j: AdminJobRaw): AdminJob {
  return {
    id: j._id,
    role: j.role,
    company_name: j.company_name,
    company_logo: j.company_logo,
    location: j.location || "Canada",
    employment_type: j.job_type,
    compensation: j.compensation,
    description: j.description || "",
    responsibilities: j.responsibilities ?? [],
    requirements: j.qualifications ?? [],
    details: postingDetails(j),
    screening: (j.screening_questions ?? []).map((q) => ({
      question: q.question,
      type: q.type,
      required: q.required ?? false,
    })),
    submittedAt: j.createdAt || "",
    approvedAt: j.approved_at,
    rejectedAt: j.rejected_at,
    applications: j.application_count,
    status: deriveStatus(j),
    rejection_reason: j.rejection_reason,
    version: j.__v,
    scam_flags: j.scam_flags,
    // No per-poster verification flag on the job; a company posting is the
    // closest "vetted" signal we have here.
    employer: {
      id: j.poster_id || j.company_id || "",
      verified: j.posted_as === "company",
    },
  };
}

// ─── Hooks ───────────────────────────────────────────────────────────────────

export function useAdminJobQueue(
  status: AdminJobStatus | "all",
  page = 1,
  limit = 20,
  /** False on the External tab, where this queue is not what is on screen. */
  enabled = true,
) {
  const { data, error, isLoading, mutate } = useSWR(
    enabled ? ["admin-jobs", status, page, limit] : null,
    async () => {
      // "all" omits the approval filter, returning every moderation state.
      const res = await adminListJobs(
        status === "all" ? undefined : status,
        page,
        limit,
      );
      return { jobs: res.jobs.map(toAdminJob), pagination: res.pagination };
    },
  );

  return {
    jobs: data?.jobs ?? [],
    pagination: data?.pagination,
    isLoading,
    isError: !!error,
    mutate,
  };
}

export function useAdminJob(id: string) {
  const { data, error, isLoading, mutate } = useSWR<AdminJob | null>(
    id ? ["admin-job", id] : null,
    async () => toAdminJob((await getJobById(id)) as unknown as AdminJobRaw),
  );
  return {
    job: data ?? null,
    isLoading,
    isError: !!error,
    mutate,
  };
}

// ─── Mutations ───────────────────────────────────────────────────────────────

export async function approveAdminJob(
  id: string,
  expectedVersion?: number,
): Promise<void> {
  await adminApproveJob(id, expectedVersion);
}

export async function rejectAdminJob(
  id: string,
  reason: string,
  expectedVersion?: number,
): Promise<void> {
  await adminRejectJob(id, reason, expectedVersion);
}

/**
 * Take a live (approved) listing down. The backend expresses this as a reject
 * with a reason, it moves the job out of the published set and back into the
 * moderated states.
 */
export async function unpublishAdminJob(
  id: string,
  reason: string,
  expectedVersion?: number,
): Promise<void> {
  await adminRejectJob(id, reason, expectedVersion);
}

/** Moderation counts for the jobs page's summary cards, one shared fetch. */
export function useAdminJobCounts() {
  const { data: counts, mutate } = useSWR("admin-job-counts", adminJobCounts);
  return { counts, mutate };
}
