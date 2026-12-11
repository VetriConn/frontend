/**
 * The job-seeking side of an account: application drafts, saved searches and
 * the application tracker.
 *
 * Messaging used to live here too, split from an employer twin. Both sides are
 * one surface now — see ./messages.
 */

import { API_BASE_URL, apiFetch, ApiEnvelope, PaginatedApiEnvelope } from "./client";

export interface ApplicationDraftResponse {
  _id: string;
  user_id: string;
  job_id: string;
  job_title: string;
  company_name: string;
  location: string;
  relevant_experience: string;
  selected_skills: string[];
  earliest_start_date: string;
  preferred_schedule: string;
  work_location_preference: string;
  additional_info: string;
  cover_letter?: string;
  portfolio_url?: string;
  personal_website?: string;
  resume_document_id?: string;
  screening_answers?: Record<string, string[]>;
  createdAt: string;
  updatedAt: string;
}

export async function getDrafts(): Promise<ApplicationDraftResponse[]> {
  const response = await apiFetch<
    ApiEnvelope<{ drafts: ApplicationDraftResponse[] }>
  >(`${API_BASE_URL}/api/v1/application-drafts`, { method: "GET" });

  return response.data?.drafts || [];
}

export async function getDraft(
  jobId: string,
): Promise<ApplicationDraftResponse | null> {
  try {
    const response = await apiFetch<
      ApiEnvelope<{ draft: ApplicationDraftResponse }>
    >(`${API_BASE_URL}/api/v1/application-drafts/${jobId}`, {
      method: "GET",
    });
    return response.data?.draft || null;
  } catch {
    // 404 means no draft exists for this job
    return null;
  }
}

export async function upsertDraft(
  jobId: string,
  data: {
    job_title?: string;
    company_name?: string;
    location?: string;
    relevant_experience?: string;
    selected_skills?: string[];
    earliest_start_date?: string;
    preferred_schedule?: string;
    work_location_preference?: string;
    additional_info?: string;
    cover_letter?: string;
    portfolio_url?: string;
    personal_website?: string;
    resume_document_id?: string;
    screening_answers?: Record<string, string[]>;
  },
): Promise<ApplicationDraftResponse> {
  const response = await apiFetch<
    ApiEnvelope<{ draft: ApplicationDraftResponse }>
  >(`${API_BASE_URL}/api/v1/application-drafts/${jobId}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });

  if (!response.data?.draft) {
    throw new Error("Draft not returned by server");
  }

  return response.data.draft;
}

export async function deleteDraft(jobId: string): Promise<void> {
  await apiFetch<ApiEnvelope<never>>(
    `${API_BASE_URL}/api/v1/application-drafts/${jobId}`,
    { method: "DELETE" },
  );
}

// ── Saved Searches ──────────────────────────────────────────────────────────

export interface SavedSearchResponse {
  _id: string;
  user_id: string;
  name: string;
  filters: {
    keyword: string;
    location: string;
    job_type: string;
    experience_level: string;
    work_arrangement: string;
  };
  alert_enabled: boolean;
  last_run_at?: string;
  createdAt: string;
  updatedAt: string;
}

export async function getSavedSearches(): Promise<SavedSearchResponse[]> {
  const response = await apiFetch<
    ApiEnvelope<{ searches: SavedSearchResponse[] }>
  >(`${API_BASE_URL}/api/v1/saved-searches`, { method: "GET" });

  return response.data?.searches || [];
}

export async function createSavedSearch(
  name: string,
  filters: {
    keyword?: string;
    location?: string;
    jobType?: string;
    experienceLevel?: string;
    arrangement?: string;
  },
): Promise<SavedSearchResponse> {
  const response = await apiFetch<
    ApiEnvelope<{ search: SavedSearchResponse }>
  >(`${API_BASE_URL}/api/v1/saved-searches`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name, filters }),
  });

  if (!response.data?.search) {
    throw new Error("Search not returned by server");
  }

  return response.data.search;
}

export async function updateSavedSearch(
  id: string,
  data: { name?: string; alertEnabled?: boolean },
): Promise<SavedSearchResponse> {
  const response = await apiFetch<
    ApiEnvelope<{ search: SavedSearchResponse }>
  >(`${API_BASE_URL}/api/v1/saved-searches/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });

  if (!response.data?.search) {
    throw new Error("Search not returned by server");
  }

  return response.data.search;
}

export async function deleteSavedSearch(id: string): Promise<void> {
  await apiFetch<ApiEnvelope<never>>(
    `${API_BASE_URL}/api/v1/saved-searches/${id}`,
    { method: "DELETE" },
  );
}

export async function runSavedSearch(id: string): Promise<SavedSearchResponse> {
  const response = await apiFetch<
    ApiEnvelope<{ search: SavedSearchResponse }>
  >(`${API_BASE_URL}/api/v1/saved-searches/${id}/run`, {
    method: "POST",
  });

  if (!response.data?.search) {
    throw new Error("Search not returned by server");
  }

  return response.data.search;
}

// ── Application Tracker ─────────────────────────────────────────────────────

export interface TrackerEntryResponse {
  _id: string;
  user_id: string;
  source: "vetriconn" | "external";
  application_id?: string;
  job_id?: string;
  job_title: string;
  company_name: string;
  location: string;
  status: "saved" | "applied" | "viewed" | "interview" | "offer" | "rejected" | "withdrawn";
  notes: string;
  url?: string;
  applied_at?: string;
  createdAt: string;
  updatedAt: string;
}

export async function getTrackerEntries(options?: {
  page?: number;
  limit?: number;
}): Promise<{ entries: TrackerEntryResponse[]; total: number }> {
  const { page = 1, limit = 50 } = options || {};
  const params = new URLSearchParams({
    page: page.toString(),
    limit: limit.toString(),
  });

  const response = await apiFetch<
    PaginatedApiEnvelope<TrackerEntryResponse[]>
  >(`${API_BASE_URL}/api/v1/application-tracker?${params}`, {
    method: "GET",
  });

  return {
    entries: response.data || [],
    total: response.pagination?.totalItems || 0,
  };
}

export async function createTrackerEntry(data: {
  job_title: string;
  company_name: string;
  location?: string;
  status?: string;
  notes?: string;
  url?: string;
  applied_at?: string;
}): Promise<TrackerEntryResponse> {
  const response = await apiFetch<
    ApiEnvelope<{ entry: TrackerEntryResponse }>
  >(`${API_BASE_URL}/api/v1/application-tracker`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });

  if (!response.data?.entry) {
    throw new Error("Tracker entry not returned by server");
  }

  return response.data.entry;
}

export async function updateTrackerEntry(
  id: string,
  data: { status?: string; notes?: string },
): Promise<TrackerEntryResponse> {
  const response = await apiFetch<
    ApiEnvelope<{ entry: TrackerEntryResponse }>
  >(`${API_BASE_URL}/api/v1/application-tracker/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });

  if (!response.data?.entry) {
    throw new Error("Tracker entry not returned by server");
  }

  return response.data.entry;
}

export async function deleteTrackerEntry(id: string): Promise<void> {
  await apiFetch<ApiEnvelope<never>>(
    `${API_BASE_URL}/api/v1/application-tracker/${id}`,
    { method: "DELETE" },
  );
}
