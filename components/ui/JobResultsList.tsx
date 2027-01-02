"use client";

import React from "react";
import { useFormatter, useTranslations } from "next-intl";
import { Job } from "@/types/job";
import { localizedJobPay } from "@/lib/job-display";
import { localizedFieldLabel } from "@/lib/job-fields";
import { JobResultCard } from "./JobResultCard";
import { useUserProfile } from "@/hooks/useUserProfile";
import { Skeleton } from "./Skeleton";
import { HiOutlineMagnifyingGlass } from "react-icons/hi2";
import { HiOutlineExclamationTriangle, HiOutlineArrowPath } from "react-icons/hi2";
import { PANEL_SURFACE } from "./panelStyles";

interface JobResultsListProps {
  jobs: Job[];
  /** Total matches across all pages; falls back to the page length. */
  totalCount?: number;
  isLoading: boolean;
  /**
   * A different query is on its way, over results still on screen.
   *
   * The count below sits in an aria-live region, so left alone it announces
   * the previous query's total as though it were the answer to the new one.
   */
  isRefreshing?: boolean;
  isError: boolean;
  onRetry?: () => void;
  onApply?: (id: string) => void;
}

// Skeleton component for job result cards
const JobResultCardSkeleton = () => (
  <div
    className={`${PANEL_SURFACE} p-6 flex flex-col md:flex-row md:items-start md:justify-between gap-4`}
    aria-hidden="true"
  >
    <div className="flex-1 min-w-0">
      {/* Title skeleton */}
      <Skeleton width="60%" height="24px" borderRadius="4px" className="mb-3" />
      {/* Meta info skeleton */}
      <div className="flex flex-wrap gap-x-4 gap-y-2 mb-3">
        <Skeleton width="100px" height="16px" borderRadius="4px" />
        <Skeleton width="80px" height="16px" borderRadius="4px" />
        <Skeleton width="70px" height="16px" borderRadius="4px" />
        <Skeleton width="90px" height="16px" borderRadius="4px" />
      </div>
      {/* Description skeleton */}
      <Skeleton width="100%" height="16px" borderRadius="4px" className="mb-1" />
      <Skeleton width="80%" height="16px" borderRadius="4px" />
    </div>
    {/* Button skeleton */}
    <div className="flex-shrink-0 md:self-center">
      <Skeleton width="100px" height="40px" borderRadius="8px" />
    </div>
  </div>
);

// Empty state component
const EmptyState = () => {
  const t = useTranslations("App.search.results");

  return (
  <div
    className="flex flex-col items-center justify-center py-16 px-8 text-center"
    role="status"
    aria-label={t("emptyLabel")}
  >
    <div className="mb-6" aria-hidden="true">
      <HiOutlineMagnifyingGlass className="w-16 h-16 text-gray-300" />
    </div>
    <h3 className="text-lg md:text-2xl font-semibold text-gray-700 mb-2">{t("emptyTitle")}</h3>
          <p className="text-sm md:text-base text-gray-500 max-w-md">
      {t("emptyBody")}
    </p>
  </div>
  );
};

// Error state component
const ErrorState = ({
  onRetry,
}: {
  onRetry?: () => void;
}) => {
  const t = useTranslations("App.search.results");

  return (
  <div
    className="flex flex-col items-center justify-center py-16 px-8 text-center"
    role="alert"
    aria-label={t("errorLabel")}
  >
    <div className="mb-6" aria-hidden="true">
      <HiOutlineExclamationTriangle className="text-5xl text-amber-500 opacity-80" />
    </div>
    <h3 className="text-lg md:text-2xl font-semibold text-gray-700 mb-2">
      {t("errorTitle")}
    </h3>
    <p className="text-gray-500 max-w-md mb-6">
      {t("errorBody")}
    </p>
    {onRetry && (
      <button
        onClick={onRetry}
        className="inline-flex items-center gap-2 bg-primary text-white py-3 px-6 rounded-lg text-sm font-medium hover:bg-primary-hover transition-colors"
      >
        <HiOutlineArrowPath className="text-sm" aria-hidden="true" />
        {t("retry")}
      </button>
    )}
  </div>
  );
};

export const JobResultsList = ({
  jobs,
  totalCount,
  isLoading,
  isRefreshing = false,
  isError,
  onRetry,
  onApply,
}: JobResultsListProps) => {
  const t = useTranslations("App.search.results");
  const tField = useTranslations("JobFields");
  const tJobs = useTranslations("Jobs");
  const format = useFormatter();
  // Read here rather than threaded from every caller: the card needs one
  // boolean, and this hook is cached app-wide on a single key.
  const { userProfile } = useUserProfile();
  const viewerId = userProfile?.id;

  // Show loading skeletons
  if (isLoading && jobs.length === 0) {
    return (
      <div className="space-y-4" aria-busy="true" aria-label={t("loading")}>
        {/* Results counter skeleton */}
        <div className="mb-4">
          <Skeleton width="120px" height="20px" borderRadius="4px" />
        </div>
        {/* Job card skeletons */}
        <div role="status" aria-label={t("loadingListings")}>
          <span className="sr-only">{t("loadingListingsText")}</span>
          {[...Array(6)].map((_, index) => (
            <JobResultCardSkeleton key={index} />
          ))}
        </div>
      </div>
    );
  }

  // Show error state
  if (isError) {
    return <ErrorState onRetry={onRetry} />;
  }

  // Show empty state
  if (jobs.length === 0) {
    return <EmptyState />;
  }

  return (
    <section
      className="space-y-4"
      aria-label={t("resultsLabel")}
    >
      {/* Results counter - aria-live for screen reader announcements.
          Held back while a new query is in flight: the number on hand belongs
          to the query before it, and stating it, out loud, to a screen reader
, as the result of the search just run is worse than saying nothing.
          The caller shows "Searching…" in its place. */}
      <div
        role="status"
        aria-live="polite"
        aria-atomic="true"
        className="text-sm text-gray-600 mb-4"
      >
        {isRefreshing
          ? ""
          : /* The count of MATCHES, not of rows on screen. This read
               jobs.length, which was the whole board back when the page
               fetched all of it and sliced in the browser - and would now say
               10 regardless. */
            t("count", { count: totalCount ?? jobs.length })}
      </div>

      {/* Job cards list */}
      <div className="space-y-4" role="list" aria-label={t("listLabel")}>
        {jobs.map((job, index) => (
          <div
            key={job.id}
            role="listitem"
            className="reveal-on-enter"
            style={{ "--reveal-index": index } as React.CSSProperties}
          >
            <JobResultCard
              id={job.id}
              title={job.role}
              company={job.company_name}
              location={job.location}
              // Null when the listing states no type: "Full-time" would be an
              // invented fact.
              jobType={localizedFieldLabel(tField, "jobType", job.job_type)}
              // An unpaid volunteer role says so; "" hides the row for a
              // listing that does not state its pay.
              salary={
                localizedJobPay(tJobs, format.number, job, "full") ?? ""
              }
              description={job.summary}
              responsibilities={job.responsibilities}
              isOwnPosting={!!job.poster_id && job.poster_id === viewerId}
              onApply={onApply}
            />
          </div>
        ))}
      </div>
    </section>
  );
};
