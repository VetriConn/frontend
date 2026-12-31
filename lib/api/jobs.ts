/**
 * Jobs API Service
 * Job listing, search, applications, and saved jobs
 */

import {
  apiFetch,
  API_BASE_URL,
  ApiEnvelope,
  PaginatedApiEnvelope,
} from "./client";
import type { ApplicationItem, JobsResponse } from "@/types/api";
import type { ScreeningQuestion, PaymentType } from "@/lib/job-fields";

/** Per-source outcome of one scraper run. */
export interface ScraperSourceSummary {
  source: string;
  found: number;
  inserted: number;
  updated: number;
  skipped: number;
  /** Set when this source failed or was skipped ("paused"). */
  error?: string;
}

/** What POST /jobs/admin/scrape answers: one run across every source. */
interface ScraperRunSummary {
  startedAt: string;
  finishedAt: string;
  results: ScraperSourceSummary[];
  pruned: number;
}

/**
 * Run the job scraper now instead of waiting for the six-hourly cron.
 * Admin only. `pages` caps how many result pages each source walks.
 *
 * Returns the per-source results. A source that failed still comes back
 * inside a 200, with `error` set, so the caller has to look.
 */
export async function triggerJobScrape(
  pages?: number,
): Promise<ScraperSourceSummary[]> {
  const query = pages ? `?pages=${pages}` : "";
  const response = await apiFetch<ApiEnvelope<ScraperRunSummary>>(
    `${API_BASE_URL}/api/v1/jobs/admin/scrape${query}`,
    { method: "POST" },
  );
  return response.data?.results ?? [];
}

// ─── Admin job moderation ────────────────────────────────────────────────────

/** The raw job record the admin moderation endpoints return (lean docs). */
export interface AdminJobRaw {
  _id: string;
  id?: string;
  role: string;
  company_name: string;
  company_logo?: string;
  location?: string;
  job_type?: string;
  compensation?: {
    min?: number;
    max?: number;
    currency: string;
    basis?: PaymentType;
    text?: string;
  };
  description?: string;
  responsibilities?: string[];
  qualifications?: string[];
  /**
   * Everything else the employer filled in.
   *
   * The detail drawer reads the public job endpoint, so these have always
   * been on the wire — they were simply never declared here, and so never
   * reached the reviewer. The console showed strictly less than the public
   * job page it exists to vet.
   */
  job_category?: string;
  work_arrangement?: string;
  experience_level?: string;
  min_qualification?: string;
  security_clearance?: string;
  work_schedule?: string;
  physical_demands?: string;
  skills?: string;
  requires_drivers_license?: boolean;
  visa_sponsorship?: boolean;
  veteran_friendly?: boolean;
  accommodations_offered?: boolean;
  physically_accessible?: boolean;
  open_to_returners?: boolean;
  languages?: string[];
  benefits?: string[];
  certifications?: string[];
  openings?: number;
  application_deadline?: string;
  start_date?: string;
  screening_questions?: ScreeningQuestion[];
  status?: string;
  unpublished_reason?: string;
  moderation_status?: "pending" | "approved" | "rejected";
  __v?: number;
  approved_at?: string;
  rejected_at?: string;
  rejection_reason?: string;
  scam_flags?: string[];
  application_count?: number;
  createdAt?: string;
  poster_id?: string;
  company_id?: string;
  posted_as?: string;
}

/** List jobs for the review queue, filtered by moderation state. */
interface AdminJobCounts {
  pending: number;
  approved: number;
  rejected: number;
  total: number;
}

/** Moderation totals for the review page's summary cards. */
export async function adminJobCounts(): Promise<AdminJobCounts> {
  const response = await apiFetch<ApiEnvelope<AdminJobCounts>>(
    `${API_BASE_URL}/api/v1/jobs/admin/counts`,
    { method: "GET" },
  );
  return response.data ?? { pending: 0, approved: 0, rejected: 0, total: 0 };
}

/**
 * Admin job list. `approval` omitted returns every moderation state; the
 * endpoint already scopes to Vetriconn-posted jobs.
 */
export async function adminListJobs(
  approval?: "pending" | "approved" | "rejected",
  page = 1,
  limit = 20,
): Promise<{
  jobs: AdminJobRaw[];
  pagination?: PaginatedApiEnvelope<AdminJobRaw[]>["pagination"];
}> {
  const qs = new URLSearchParams();
  if (approval) qs.set("approval", approval);
  qs.set("page", String(page));
  qs.set("limit", String(limit));
  const response = await apiFetch<PaginatedApiEnvelope<AdminJobRaw[]>>(
    `${API_BASE_URL}/api/v1/jobs/admin/all?${qs.toString()}`,
    { method: "GET" },
  );
  return { jobs: response.data ?? [], pagination: response.pagination };
}

/** Approve a pending job (id is the Mongo _id). */
export async function adminApproveJob(
  id: string,
  expectedVersion?: number,
): Promise<void> {
  await apiFetch<ApiEnvelope<unknown>>(
    `${API_BASE_URL}/api/v1/jobs/admin/${id}/approve`,
    {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      // The document version this decision was made against. The backend
      // preconditions the write on it, so approving content that changed
      // since it was loaded 409s instead of landing unreviewed.
      body: JSON.stringify(
        typeof expectedVersion === "number"
          ? { expected_version: expectedVersion }
          : {},
      ),
    },
  );
}

/** Reject a pending job with a reason. */
export async function adminRejectJob(
  id: string,
  reason: string,
  expectedVersion?: number,
): Promise<void> {
  await apiFetch<ApiEnvelope<unknown>>(
    `${API_BASE_URL}/api/v1/jobs/admin/${id}/reject`,
    {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(
        typeof expectedVersion === "number"
          ? { reason, expected_version: expectedVersion }
          : { reason },
      ),
    },
  );
}

/** Approve several jobs at once. */
export async function adminBulkApproveJobs(ids: string[]): Promise<void> {
  await apiFetch<ApiEnvelope<unknown>>(
    `${API_BASE_URL}/api/v1/jobs/admin/bulk-approve`,
    {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jobIds: ids }),
    },
  );
}

/** Reject several jobs at once with a shared reason. */
export async function adminBulkRejectJobs(
  ids: string[],
  reason: string,
): Promise<void> {
  await apiFetch<ApiEnvelope<unknown>>(
    `${API_BASE_URL}/api/v1/jobs/admin/bulk-reject`,
    {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jobIds: ids, reason }),
    },
  );
}

// Fetch jobs from database
export interface JobsPage {
  jobs: JobsResponse[];
  /** Absent when the response carried no envelope. */
  pagination?: PaginationMeta;
  /**
   * The server found little for this search and is fetching more from its
   * sources in the background. The results shown are not the final answer.
   */
  searchingMore?: boolean;
}

export interface PaginationMeta {
  currentPage: number;
  totalPages: number;
  totalItems: number;
  itemsPerPage: number;
}

export async function getJobs(options?: {
  page?: number;
  limit?: number;
  location?: string;
  search?: string;
  jobType?: string;
  experience?: string;
  arrangement?: string;
  /** "true" for unpaid volunteer roles only, "false" to leave them out. */
  volunteer?: "true" | "false";
}): Promise<JobsPage> {
  const {
    page = 1,
    limit = 10,
    location,
    search,
    jobType,
    experience,
    arrangement,
    volunteer,
  } = options || {};

  // Build query parameters
  const queryParams = new URLSearchParams({
    page: page.toString(),
    limit: limit.toString(),
  });

  if (location) {
    queryParams.append("location", location);
  }

  if (search) {
    queryParams.append("search", search);
  }

  // Paid and unpaid roles share the board and are told apart by
  // compensation.basis. The backend takes the flag as a string, not a boolean.
  if (volunteer) {
    queryParams.append("volunteer", volunteer);
  }

  // Both narrow in the database now — they used to be applied in the browser,
  // which is why this had to fetch the whole board.
  if (jobType) {
    queryParams.append("jobType", jobType);
  }

  if (experience) {
    queryParams.append("experience", experience);
  }

  if (arrangement) {
    queryParams.append("arrangement", arrangement);
  }

  const data = await apiFetch<
    JobsResponse[] | PaginatedApiEnvelope<JobsResponse[]>
  >(`${API_BASE_URL}/api/v1/jobs?${queryParams}`, {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
    },
    // Server-side (/jobs SSR) this lets Next cache each results page briefly,
    // matching the backend's own edge-cache design; the board changes on a
    // 6-hour scrape and human moderation, so 60s staleness is invisible.
    // In the browser fetch ignores the `next` key entirely.
    next: { revalidate: 60 },
  });

  // Backend wraps jobs in { success, data, pagination }. The pagination block
  // was being discarded, so callers could only ever know how many rows they
  // had received — never how many exist, which is what page controls need.
  if (Array.isArray(data)) return { jobs: data };
  if (data && typeof data === "object" && "data" in data) {
    const payload = data.data;
    if (Array.isArray(payload)) {
      return {
        jobs: payload,
        pagination: (data as PaginatedApiEnvelope<JobsResponse[]>).pagination,
        searchingMore:
          (data as { searching_more?: boolean }).searching_more === true,
      };
    }
  }
  return { jobs: [] };
}

// Fetch single job by ID
export async function getJobById(jobId: string): Promise<JobsResponse> {
  const response = await apiFetch<ApiEnvelope<JobsResponse>>(
    `${API_BASE_URL}/api/v1/jobs/${jobId}`,
    {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
      },
      // Server-side this lets Next cache each detail page for five minutes -
      // the SEO-critical surface was fully dynamic, so every view AND every
      // crawler hit paid live backend latency, cold starts included. In the
      // browser fetch ignores the `next` key.
      next: { revalidate: 300 },
    },
  );

  return response.data;
}

// Submit job application
export async function submitJobApplication(
  jobId: string,
  formData: FormData,
): Promise<{ message: string; applicationId?: string }> {
  if (!formData.get("jobId")) {
    formData.append("jobId", jobId);
  }

  const response = await apiFetch<
    ApiEnvelope<{
      application: {
        id: string;
      };
    }>
  >(`${API_BASE_URL}/api/v1/applications`, {
    method: "POST",
    body: formData,
  });

  return {
    message: response.message,
    applicationId: response.data?.application?.id,
  };
}

export async function getMyApplications(): Promise<ApplicationItem[]> {
  const response = await apiFetch<
    ApiEnvelope<{
      applications: ApplicationItem[];
    }>
  >(`${API_BASE_URL}/api/v1/applications`, {
    method: "GET",
  });

  return response.data?.applications || [];
}

/** Withdraw a submitted application (only while the employer hasn't decided). */
export async function withdrawApplication(applicationId: string): Promise<void> {
  await apiFetch<ApiEnvelope<unknown>>(
    `${API_BASE_URL}/api/v1/applications/${applicationId}/withdraw`,
    { method: "PATCH" },
  );
}

// Save a job
export async function saveJob(jobId: string): Promise<{ message: string }> {
  const response = await apiFetch<ApiEnvelope<{ jobId: string }>>(
    `${API_BASE_URL}/api/v1/auth/saved-jobs`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ jobId }),
    },
  );

  return { message: response.message };
}

// Unsave a job
export async function unsaveJob(jobId: string): Promise<{ message: string }> {
  const response = await apiFetch<ApiEnvelope<{ jobId: string }>>(
    `${API_BASE_URL}/api/v1/auth/saved-jobs/${jobId}`,
    {
      method: "DELETE",
    },
  );

  return { message: response.message };
}

export async function getSavedJobs(): Promise<JobsResponse[]> {
  // The default request took page 1 of 10 and discarded the pagination
  // meta, silently hiding every saved job past the tenth. A person's saved
  // list is small; fetch it whole (100/page, following pages just in case).
  const all: JobsResponse[] = [];
  let page = 1;
  let totalPages = 1;
  do {
    const response = await apiFetch<
      PaginatedApiEnvelope<{
        jobs: JobsResponse[];
      }>
    >(`${API_BASE_URL}/api/v1/auth/saved-jobs?page=${page}&limit=100`, {
      method: "GET",
    });
    all.push(...(response.data?.jobs || []));
    totalPages = response.pagination?.totalPages ?? 1;
    page += 1;
  } while (page <= totalPages);
  return all;
}

export async function getRecommendedJobs(): Promise<JobsResponse[]> {
  const response = await apiFetch<
    ApiEnvelope<{
      jobs: JobsResponse[];
    }>
  >(`${API_BASE_URL}/api/v1/jobs/recommended`, {
    method: "GET",
  });

  return response.data?.jobs || [];
}

// ─── Public landing-page stats (GET /api/v1/jobs/stats) ──────────────────────

interface PublicStats {
  openJobs: number;
  employers: number;
  provinces: number;
}

/** Headline numbers for the marketing page. Public, cached at the edge. */
export async function getPublicStats(): Promise<PublicStats | null> {
  try {
    const res = await apiFetch<ApiEnvelope<PublicStats>>(
      `${API_BASE_URL}/api/v1/jobs/stats`,
      { method: "GET" },
    );
    return res.data ?? null;
  } catch {
    // A marketing flourish must never break the page it decorates.
    return null;
  }
}

// ─── External (scraped) listings ─────────────────────────────────────────────

/**
 * A scraped listing as the external-jobs table renders it.
 *
 * Deliberately not AdminJobRaw: that type carries the moderation fields the
 * review queue needs, and these rows are not reviewed. What matters here is
 * provenance — where it came from and when it was last seen — because the
 * only decisions available are "open the source" and "delete".
 */
export interface ExternalJob {
  _id: string;
  id?: string;
  role: string;
  company_name?: string;
  location?: string;
  job_type?: string;
  compensation?: {
    min?: number;
    max?: number;
    currency: string;
    basis?: PaymentType;
    text?: string;
  };
  external_url?: string;
  source_name?: string;
  /** Stamped on every re-sight; absent means no run has seen it since insert. */
  last_scraped_at?: string;
  createdAt?: string;
  status?: string;
  moderation_status?: "pending" | "approved" | "rejected";
  unpublished_reason?: string;
  never_refreshed?: boolean;
}

export async function adminListExternalJobs(
  page = 1,
  limit = 20,
  q?: string,
): Promise<{
  jobs: ExternalJob[];
  pagination?: PaginatedApiEnvelope<ExternalJob[]>["pagination"];
}> {
  const qs = new URLSearchParams({ page: String(page), limit: String(limit) });
  if (q?.trim()) qs.set("q", q.trim());
  const response = await apiFetch<PaginatedApiEnvelope<ExternalJob[]>>(
    `${API_BASE_URL}/api/v1/jobs/admin/external?${qs.toString()}`,
    { method: "GET" },
  );
  return { jobs: response.data || [], pagination: response.pagination };
}

/** Removes the listing and anything pointing at it. Not reversible. */
export async function adminDeleteExternalJob(
  id: string,
  reason?: string,
): Promise<void> {
  // A body on a DELETE is unusual, and it is what the route's schema expects:
  // the reason is optional there and defaults to an empty object, so sending
  // nothing still works for any caller that has none.
  await apiFetch(`${API_BASE_URL}/api/v1/jobs/admin/external/${id}`, {
    method: "DELETE",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(reason ? { reason } : {}),
  });
}
