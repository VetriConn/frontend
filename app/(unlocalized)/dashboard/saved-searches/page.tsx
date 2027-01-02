"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import {
  HiOutlineMagnifyingGlass,
  HiOutlineTrash,
  HiOutlineBellAlert,
  HiOutlineBellSlash,
  HiOutlineArrowTopRightOnSquare,
  HiOutlineBookmarkSquare,
  HiOutlineCalendarDays,
  HiOutlineFunnel,
  HiOutlineMapPin,
  HiOutlineBriefcase,
  HiOutlineAcademicCap,
} from "react-icons/hi2";
import {
  useSavedSearches,
  buildSearchName,
  buildSearchUrl,
  type SavedSearch,
} from "@/hooks/useSavedSearches";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { PANEL_SURFACE } from "@/components/ui/panelStyles";
import { localizedFieldLabel } from "@/lib/job-fields";
import { isProvinceCode } from "@/lib/regions";

/**
 * The words for a search's stored codes. English shows them as they are, and
 * keeps the stored name; French names them, and rewords a name nobody typed.
 */
function useSearchWords(search: SavedSearch) {
  const t = useTranslations("App.search.savedSearches");
  const tField = useTranslations("JobFields");
  const tProvince = useTranslations("Provinces");
  const locale = useLocale();
  const { filters } = search;
  if (locale !== "fr") {
    return {
      name: search.name,
      location: filters.location,
      jobType: filters.jobType,
      level: filters.experienceLevel
        ? t("level", { level: filters.experienceLevel })
        : undefined,
    };
  }

  const location =
    filters.location && isProvinceCode(filters.location)
      ? tProvince(filters.location)
      : filters.location;
  const jobType =
    localizedFieldLabel(tField, "jobType", filters.jobType) ?? undefined;
  const experience = localizedFieldLabel(
    tField,
    "experienceLevel",
    filters.experienceLevel,
  );
  const level = experience ? t("level", { level: experience }) : undefined;
  const arrangement = localizedFieldLabel(
    tField,
    "workArrangement",
    filters.arrangement,
  );
  const parts = [
    filters.keyword && `« ${filters.keyword} »`,
    location && t("inLocation", { location }),
    jobType,
    level,
    arrangement,
  ].filter(Boolean);

  return {
    name:
      search.name === buildSearchName(filters)
        ? parts.join(" · ") || t("allJobsName")
        : search.name,
    location,
    jobType,
    level,
  };
}

// ─── Empty State ────────────────────────────────────────────────────────────────

function EmptyState() {
  const t = useTranslations("App.search.savedSearches");
  return (
    <div className={`${PANEL_SURFACE} p-16 flex flex-col items-center justify-center text-center`}>
      <div className="w-20 h-20 rounded-full bg-gray-100 flex items-center justify-center mb-6">
        <HiOutlineBookmarkSquare className="w-9 h-9 text-gray-400" />
      </div>
      <h3 className="text-xl font-bold text-gray-900 mb-3">
        {t("emptyTitle")}
      </h3>
      <p className="text-sm text-gray-600 max-w-[380px] leading-relaxed mb-8">
        {t("emptyBody")}
      </p>
      <Link
        href="/dashboard/find-jobs"
        className="inline-flex items-center gap-2 px-8 py-3 bg-primary hover:bg-primary-hover text-white font-semibold text-sm rounded-lg transition-colors no-underline"
      >
        <HiOutlineMagnifyingGlass className="w-4 h-4 md:w-5 md:h-5" />
        {t("searchJobs")}
      </Link>
    </div>
  );
}

// ─── Filter Badge ───────────────────────────────────────────────────────────────

function FilterBadge({
  icon,
  label,
}: {
  icon: React.ReactNode;
  label: string;
}) {
  return (
    <span className="inline-flex items-center gap-2 bg-gray-100 text-gray-600 rounded-full px-2.5 py-0.5 text-sm font-medium">
      {icon}
      {label}
    </span>
  );
}

// ─── Saved Search Card ──────────────────────────────────────────────────────────

function SavedSearchCard({
  search,
  onDelete,
  onToggleAlert,
  onRun,
}: {
  search: SavedSearch;
  onDelete: (id: string) => void;
  onToggleAlert: (id: string) => void;
  onRun: (search: SavedSearch) => void;
}) {
  const t = useTranslations("App.search.savedSearches");
  const format = useFormatter();
  const words = useSearchWords(search);
  const [showConfirmDelete, setShowConfirmDelete] = useState(false);
  const { filters } = search;

  const createdDate = format.dateTime(new Date(search.createdAt), {
    month: "short",
    day: "numeric",
    year: "numeric",
  });

  return (
    <div className={`${PANEL_SURFACE} p-6 transition-shadow hover:shadow-sm`}>
      <div className="flex items-start justify-between gap-4 mobile:flex-col">
        {/* Search Info */}
        <div className="flex-1 min-w-0">
          <h3 className="text-lg font-bold text-gray-900 mb-2">
            {words.name}
          </h3>

          {/* Filter tags */}
          <div className="flex flex-wrap gap-2 mb-3">
            {filters.keyword && (
              <FilterBadge
                icon={<HiOutlineMagnifyingGlass className="w-3 h-3" />}
                label={filters.keyword}
              />
            )}
            {filters.location && (
              <FilterBadge
                icon={<HiOutlineMapPin className="w-3 h-3" />}
                label={words.location ?? filters.location}
              />
            )}
            {filters.jobType && (
              <FilterBadge
                icon={<HiOutlineBriefcase className="w-3 h-3" />}
                label={words.jobType ?? filters.jobType}
              />
            )}
            {filters.experienceLevel && (
              <FilterBadge
                icon={<HiOutlineAcademicCap className="w-3 h-3" />}
                label={words.level ?? filters.experienceLevel}
              />
            )}
            {!filters.keyword &&
              !filters.location &&
              !filters.jobType &&
              !filters.experienceLevel && (
                <FilterBadge
                  icon={<HiOutlineFunnel className="w-3 h-3" />}
                  label={t("allJobs")}
                />
              )}
          </div>

          {/* Alert status */}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-gray-500">
            <span className="inline-flex items-center gap-2">
              <HiOutlineCalendarDays className="w-4 h-4 md:w-5 md:h-5" />
              {t("savedOn", { date: createdDate })}
            </span>
            {search.alertEnabled && (
              <span className="inline-flex items-center gap-2 text-emerald-600 font-medium">
                <HiOutlineBellAlert className="w-4 h-4 md:w-5 md:h-5" />
                {t("alertsOnStatus")}
              </span>
            )}
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-col gap-2 shrink-0 mobile:flex-row mobile:w-full mobile:flex-wrap">
          <button
            onClick={() => onRun(search)}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-primary hover:bg-primary-hover text-white font-semibold text-sm rounded-lg transition-colors cursor-pointer"
          >
            <HiOutlineArrowTopRightOnSquare className="w-4 h-4 md:w-5 md:h-5" />
            {t("run")}
          </button>
          <button
            onClick={() => onToggleAlert(search.id)}
            className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg border transition-colors cursor-pointer ${
              search.alertEnabled
                ? "bg-emerald-50 border-emerald-200 text-emerald-700 hover:bg-emerald-100"
                : "bg-white border-gray-200 text-gray-700 hover:bg-gray-50"
            }`}
          >
            {search.alertEnabled ? (
              <>
                <HiOutlineBellSlash className="w-4 h-4 md:w-5 md:h-5" />
                {t("alertsOn")}
              </>
            ) : (
              <>
                <HiOutlineBellAlert className="w-4 h-4 md:w-5 md:h-5" />
                {t("enableAlerts")}
              </>
            )}
          </button>
          {showConfirmDelete ? (
            <div className="flex items-center gap-2">
              <button
                onClick={() => onDelete(search.id)}
                className="px-3 py-2 text-sm font-medium text-red-600 bg-red-50 border border-red-200 rounded-lg hover:bg-red-100 transition-colors cursor-pointer"
              >
                {t("confirm")}
              </button>
              <button
                onClick={() => setShowConfirmDelete(false)}
                className="px-3 py-2 text-sm font-medium text-gray-600 bg-white border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors cursor-pointer"
              >
                {t("cancel")}
              </button>
            </div>
          ) : (
            <button
              onClick={() => setShowConfirmDelete(true)}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm text-gray-600 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
            >
              <HiOutlineTrash className="w-4 h-4 md:w-5 md:h-5" />
              {t("delete")}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Page ───────────────────────────────────────────────────────────────────────

export default function SavedSearchesPage() {
  const t = useTranslations("App.search.savedSearches");
  const router = useRouter();
  const { searches, isLoaded, removeSearch, toggleAlert, updateLastRun } =
    useSavedSearches();

  const handleRun = (search: SavedSearch) => {
    updateLastRun(search.id);
    router.push(buildSearchUrl(search.filters));
  };

  if (!isLoaded) {
    return (
      <div className="w-full">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-gray-200 rounded w-1/3" />
          <div className="h-4 bg-gray-200 rounded w-1/2" />
          <div className="h-40 bg-gray-200 rounded-xl" />
          <div className="h-40 bg-gray-200 rounded-xl" />
        </div>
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
          {searches.length > 0 && (
            <span className="text-sm text-gray-500 mt-2">
              {t("count", { count: searches.length })}
            </span>
          )}
        </div>
        <p className="text-gray-600 text-sm mb-8 leading-relaxed">
          {t("intro")}
        </p>

        {/* Divider */}
        <div className="border-t border-gray-200 mb-8" />

        {/* Content */}
        {searches.length === 0 ? (
          <EmptyState />
        ) : (
          <>
            <div className="space-y-4">
              {searches.map((search) => (
                <SavedSearchCard
                  key={search.id}
                  search={search}
                  onDelete={removeSearch}
                  onToggleAlert={toggleAlert}
                  onRun={handleRun}
                />
              ))}
            </div>

            {/* Info banner */}
            <div className="mt-8 bg-red-50 border border-red-100 rounded-xl p-5">
              <div className="flex gap-3">
                <HiOutlineBellAlert className="w-5 h-5 md:w-6 md:h-6 text-red-500 shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-medium text-red-800 mb-1">
                    {t("aboutTitle")}
                  </p>
                  <p className="text-sm text-red-600 leading-relaxed">
                    {t("aboutBody")}
                  </p>
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </AuthGuard>
  );
}
