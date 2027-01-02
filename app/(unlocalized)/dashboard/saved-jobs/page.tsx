"use client";

import { useState } from "react";
import Link from "next/link";
import { useFormatter, useTranslations } from "next-intl";
import {
  HiOutlineMapPin,
  HiOutlineClock,
  HiOutlineBuildingOffice2,
  HiOutlineCurrencyDollar,
  HiOutlineArrowTopRightOnSquare,
  HiOutlineBookmarkSlash,
  HiOutlineBookmark,
  HiOutlineMagnifyingGlass,
  HiOutlineTrash,
} from "react-icons/hi2";
import { useSavedJobs } from "@/hooks/useSavedJobs";
import { localizedJobPay } from "@/lib/job-display";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { localizedFieldLabel } from "@/lib/job-fields";
import { PANEL_SURFACE } from "@/components/ui/panelStyles";

// ─── Types ──────────────────────────────────────────────────────────────────────

interface SavedJob {
  id: string;
  role: string;
  company: string;
  location: string;
  jobType: string;
  salary: string;
}

// ─── Empty State ────────────────────────────────────────────────────────────────

function EmptyState() {
  const t = useTranslations("App.search.savedJobs");
  return (
    <div className={`${PANEL_SURFACE} p-16 flex flex-col items-center justify-center text-center`}>
      <div className="w-20 h-20 rounded-full bg-gray-100 flex items-center justify-center mb-6">
        <HiOutlineBookmark className="w-9 h-9 text-gray-400" />
      </div>
      <h3 className="text-xl font-bold text-gray-900 mb-3">
        {t("emptyTitle")}
      </h3>
      <p className="text-sm text-gray-600 max-w-95 leading-relaxed mb-8">
        {t("emptyBody")}
      </p>
      <Link
        href="/dashboard/find-jobs"
        className="inline-flex items-center justify-center gap-2 bg-primary hover:bg-primary-hover text-white px-8 py-3 rounded-xl font-bold transition-all shadow-lg shadow-primary/25"
      >
        <HiOutlineMagnifyingGlass className="text-base" />
        {t("browse")}
      </Link>
    </div>
  );
}

// ─── Saved Job Card (Mobile View) ───────────────────────────────────────────────

function SavedJobCard({
  job,
  onRemove,
}: {
  job: SavedJob;
  onRemove: (id: string) => Promise<void>;
}) {
  const t = useTranslations("App.search.savedJobs");
  const [showConfirmDelete, setShowConfirmDelete] = useState(false);

  return (
    <div className="bg-white rounded-lg border border-gray-200 p-4 w-full">
      <div className="space-y-3">
        {/* Position */}
        <div>
          <div className="text-sm font-medium text-gray-600 mb-1">{t("position")}</div>
          <div className="text-sm font-semibold text-gray-900">{job.role}</div>
        </div>

        {/* Company */}
        <div>
          <div className="text-sm font-medium text-gray-600 mb-1">{t("company")}</div>
          <div className="flex items-center gap-1.5 text-sm text-gray-900">
            <HiOutlineBuildingOffice2 className="w-4 h-4 text-gray-400" />
            {job.company}
          </div>
        </div>

        {/* Location */}
        <div>
          <div className="text-sm font-medium text-gray-600 mb-1">{t("location")}</div>
          <div className="flex items-center gap-1.5 text-sm text-gray-900">
            <HiOutlineMapPin className="w-4 h-4 text-gray-400" />
            {job.location}
          </div>
        </div>

        {/* Job Type */}
        <div>
          <div className="text-sm font-medium text-gray-600 mb-1">{t("type")}</div>
          <div className="flex items-center gap-1.5 text-sm text-gray-900">
            <HiOutlineClock className="w-4 h-4 text-gray-400" />
            {job.jobType}
          </div>
        </div>

        {/* Salary */}
        <div>
          <div className="text-sm font-medium text-gray-600 mb-1">{t("salary")}</div>
          <div className="flex items-center gap-1.5 text-sm text-gray-900">
            <HiOutlineCurrencyDollar className="w-4 h-4 text-gray-400" />
            {job.salary}
          </div>
        </div>

        {/* Saved Date. The value below it is gone: `savedDate` was built as
            the empty string for every job, so the date line it guarded had
            never rendered and the calendar icon was imported for nothing.
            The heading stays, because removing it is a change to what the
            page shows rather than a removal of something that could not
            show. It has nothing under it until the data model stores a
            saved-at timestamp, and that is a product decision, not this. */}
        <div>
          <div className="text-sm font-medium text-gray-600 mb-1">{t("saved")}</div>
        </div>
      </div>

      {/* Actions */}
      <div className="mt-4 pt-4 border-t border-gray-200 flex flex-col gap-2">
        <Link
          href={`/jobs/${job.id}`}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 min-h-[44px] bg-primary hover:bg-primary-hover text-white font-semibold text-sm rounded-lg transition-colors no-underline"
        >
          <HiOutlineArrowTopRightOnSquare className="w-4 h-4" />
          {t("applyNow")}
        </Link>

        {showConfirmDelete ? (
          <div className="flex items-center gap-2">
            <button
              onClick={() => onRemove(job.id)}
              className="flex-1 px-4 py-2 min-h-[44px] text-sm font-medium text-red-600 bg-red-50 border border-red-200 rounded-lg hover:bg-red-100 transition-colors"
            >
              {t("remove")}
            </button>
            <button
              onClick={() => setShowConfirmDelete(false)}
              className="flex-1 px-4 py-2 min-h-[44px] text-sm font-medium text-gray-600 bg-white border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
            >
              {t("cancel")}
            </button>
          </div>
        ) : (
          <button
            onClick={() => setShowConfirmDelete(true)}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 min-h-[44px] text-sm text-gray-600 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
          >
            <HiOutlineBookmarkSlash className="w-4 h-4" />
            {t("removeFromSaved")}
          </button>
        )}
      </div>
    </div>
  );
}

// ─── Page ───────────────────────────────────────────────────────────────────────

export default function SavedJobsPage() {
  const t = useTranslations("App.search.savedJobs");
  const tField = useTranslations("JobFields");
  const tJobs = useTranslations("Jobs");
  const format = useFormatter();
  const { savedJobs: data, isLoading, removeSavedJob } = useSavedJobs();

  // No `|| []` on `data`: useSavedJobs defaults the SWR result to an array
  // before it hands it over, so the fallback here never produced one.
  const savedJobs: SavedJob[] = data.map((job) => {
    // Shared rules from lib/job-display: salary_text first, so a scraped
    // listing shows its real "$18.50 hourly", and an unpaid volunteer role
    // reads "Volunteer, unpaid". "Competitive" is left for a listing that
    // states nothing about pay at all.
    const salary =
      localizedJobPay(tJobs, format.number, job) ?? t("competitive");

    return {
      id: job.id || job._id,
      role: job.role,
      company: job.company_name,
      location: job.location || "Canada",
      // The stored column, labelled; empty when the listing doesn't state
      // one. Every saved job used to claim "Flexible" here regardless.
      jobType: localizedFieldLabel(tField, "jobType", job.job_type) ?? "",
      salary,
    };
  });

  const handleRemove = async (id: string) => {
    await removeSavedJob(id);
  };

  if (isLoading) {
    return (
      <div className="w-full">
        <div className="h-8 w-48 bg-gray-200 rounded animate-shimmer mb-4" />
        <div className="h-4 w-72 bg-gray-200 rounded animate-shimmer mb-8" />
      </div>
    );
  }

  return (
    <AuthGuard>
      <div className="w-full">
        {/* Page Header */}
        <div className="flex items-start justify-between mb-2">
          <h1 className="font-lato text-xl md:text-3xl font-bold text-gray-900">
            {t("title")}
          </h1>
          {savedJobs.length > 0 && (
            <span className="text-sm text-gray-500 mt-2">
              {t("count", { count: savedJobs.length })}
            </span>
          )}
        </div>
        <p className="text-gray-600 text-sm mb-8 leading-relaxed">
          {t("intro")}
        </p>

        {/* Divider */}
        <div className="border-t border-gray-200 mb-8" />

        {/* Content */}
        {savedJobs.length === 0 ? (
          <EmptyState />
        ) : (
          <>
            {/* Desktop Table View */}
            {/* overflow-x-auto, not overflow-hidden: the cell padding and
                text are rem and the table's floor grows with them, so at 125%
                the last columns fall outside the card. Clipping made them
                unreachable; scrolling keeps them. rounded-xl still clips the
                corners. */}
            <div className={`${PANEL_SURFACE} hidden md:block overflow-x-auto`}>
              <table className="w-full">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-200">
                    <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">
                      {t("position")}
                    </th>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">
                      {t("company")}
                    </th>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">
                      {t("location")}
                    </th>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">
                      {t("type")}
                    </th>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">
                      {t("salary")}
                    </th>
                    <th className="px-4 py-3 text-right text-sm font-semibold text-gray-700">
                      {t("actions")}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {savedJobs.map((job) => (
                    <tr
                      key={job.id}
                      className="border-b border-gray-200 hover:bg-gray-50 transition-colors"
                    >
                      <td className="px-4 py-4">
                        <div className="text-sm font-semibold text-gray-900">
                          {job.role}
                        </div>
                      </td>
                      <td className="px-4 py-4">
                        <div className="flex items-center gap-1.5 text-sm text-gray-900">
                          <HiOutlineBuildingOffice2 className="w-4 h-4 text-gray-400" />
                          {job.company}
                        </div>
                      </td>
                      <td className="px-4 py-4">
                        <div className="flex items-center gap-1.5 text-sm text-gray-900">
                          <HiOutlineMapPin className="w-4 h-4 text-gray-400" />
                          {job.location}
                        </div>
                      </td>
                      <td className="px-4 py-4">
                        <div className="flex items-center gap-1.5 text-sm text-gray-900">
                          <HiOutlineClock className="w-4 h-4 text-gray-400" />
                          {job.jobType}
                        </div>
                      </td>
                      <td className="px-4 py-4">
                        <div className="flex items-center gap-1.5 text-sm text-gray-900">
                          <HiOutlineCurrencyDollar className="w-4 h-4 text-gray-400" />
                          {job.salary}
                        </div>
                      </td>
                      <td className="px-4 py-4">
                        <div className="flex items-center justify-end gap-2">
                          <Link
                            href={`/jobs/${job.id}`}
                            className="p-2 min-h-[44px] min-w-[44px] text-primary hover:text-primary-hover hover:bg-red-50 rounded-lg transition-colors inline-flex items-center justify-center"
                            aria-label={t("applyLabel")}
                          >
                            <HiOutlineArrowTopRightOnSquare className="w-4 h-4" />
                          </Link>
                          <button
                            onClick={() => handleRemove(job.id)}
                            className="p-2 min-h-[44px] min-w-[44px] text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                            aria-label={t("removeLabel")}
                          >
                            <HiOutlineTrash className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile Card View */}
            <div className="md:hidden space-y-4">
              {savedJobs.map((job) => (
                <SavedJobCard key={job.id} job={job} onRemove={handleRemove} />
              ))}
            </div>

            {/* Footer message */}
            <div className="mt-8 pt-6 border-t border-gray-200">
              <p className="text-sm text-gray-500 text-center">
                {t("footer")}
              </p>
            </div>
          </>
        )}
      </div>
    </AuthGuard>
  );
}
