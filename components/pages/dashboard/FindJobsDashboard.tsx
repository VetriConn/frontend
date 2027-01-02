"use client";
import React, { useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useUserProfile } from "@/hooks/useUserProfile";
import {
  EXPERIENCE_LEVELS,
  WORK_ARRANGEMENTS,
  localizedFieldLabel,
} from "@/lib/job-fields";
import { localizedRegionOptions } from "@/lib/regions";
import { pickGreeting } from "@/lib/greeting";
import { CustomDropdown } from "@/components/ui/CustomDropdown";
import { HiMagnifyingGlass } from "react-icons/hi2";
import { CardSkeleton } from "@/components/ui/Skeleton";

// Dynamically import profile cards for better optimization
const CompleteProfileCard = dynamic(
  () =>
    import("@/components/ui/ProfileCompletionCards").then(
      (mod) => mod.CompleteProfileCard,
    ),
  {
    ssr: false,
    loading: () => (
      <CardSkeleton className="p-5 mb-6 h-[100px]" />
    ),
  },
);

const ReadyToApplyCard = dynamic(
  () =>
    import("@/components/ui/ProfileCompletionCards").then(
      (mod) => mod.ReadyToApplyCard,
    ),
  {
    ssr: false,
    loading: () => (
      <CardSkeleton className="p-6 mb-6 h-[150px]" />
    ),
  },
);

// Dynamically import RecommendedJobs component (fetches its own data)
const RecommendedJobs = dynamic(
  () => import("@/components/ui/RecommendedJobs"),
  {
    ssr: false,
    loading: () => (
      <div className="bg-gray-100 rounded-xl p-6 h-[400px] animate-pulse" />
    ),
  },
);

// One compact field style for the whole filter row, keeps a 44px touch
// target (this is the dashboard, where accessibility settings scale text) and
// the theme's focus ring.
const FILTER_FIELD =
  "w-full h-11 px-3 py-2 border border-gray-200 rounded-lg bg-white text-sm " +
  "focus:outline-none focus:border-gray-500 focus:ring-2 focus:ring-gray-300/60";

/**
 * One label slot, one control height, for every field in the filter row.
 *
 * The row was `items-end` over four children that each built their own
 * label and control: the hand-rolled labels used mb-1.5, CustomDropdown's
 * used `mb-1.5 md:mb-2`, the segmented control was p-1 around 44px buttons
 * so it stood 52px tall, and the submit button had no label at all. Four
 * different heights bottom-aligned means four different label baselines,
 * which is exactly what it looked like.
 *
 * A fixed-height label slot and a fixed-height control make the row line up
 * by construction rather than by everything happening to agree.
 */
const FILTER_LABEL =
  "flex h-5 items-end mb-1.5 text-sm font-medium text-gray-700";

function FilterField({
  label,
  htmlFor,
  labelId,
  as = "label",
  className,
  children,
}: {
  /** Empty renders a spacer, so an unlabelled control still lines up. */
  label?: string;
  htmlFor?: string;
  labelId?: string;
  as?: "label" | "span";
  className?: string;
  children: React.ReactNode;
}) {
  const Tag = as;
  return (
    <div className={className}>
      <Tag
        id={labelId}
        {...(as === "label" && htmlFor ? { htmlFor } : {})}
        className={FILTER_LABEL}
        aria-hidden={label ? undefined : true}
      >
        {label ?? "\u00A0"}
      </Tag>
      {children}
    </div>
  );
}

// The profile nudge, once dismissed, stays gone for three days, the full
// reminder lives permanently on the profile page, so there's no need to keep
// it in the way here.
const PROFILE_REMINDER_KEY = "vetriconn-profile-reminder-until";
const PROFILE_REMINDER_SNOOZE_MS = 3 * 24 * 60 * 60 * 1000;

// Quick shortcuts under the search, the kinds of work this board's audience
// looks for most. Each runs the search as a keyword: the word shown follows
// the language, the keyword sent does not, since postings are searched as
// written.
const POPULAR_SEARCHES = [
  { sent: "Security", key: "security" },
  { sent: "Driving", key: "driving" },
  { sent: "Administration", key: "administration" },
  { sent: "Customer Service", key: "customerService" },
  { sent: "Skilled Trades", key: "skilledTrades" },
] as const;

const FindJobsDashboard = () => {
  const router = useRouter();
  const t = useTranslations("App.search.finder");
  const tGreeting = useTranslations("App.search.greeting");
  const tField = useTranslations("JobFields");
  const tProvince = useTranslations("Provinces");
  const locale = useLocale();

  // Every work arrangement the vocabulary has, hybrid included.
  const workTypeOptions = [
    { value: "", label: t("all") },
    ...WORK_ARRANGEMENTS.map((value) => ({
      value,
      label: localizedFieldLabel(tField, "workArrangement", value) ?? value,
    })),
  ];
  const experienceOptions = [
    { value: "", label: t("allLevels") },
    ...EXPERIENCE_LEVELS.map((value) => ({
      value,
      label: localizedFieldLabel(tField, "experienceLevel", value) ?? value,
    })),
  ];
  const locationOptions = [
    { value: "", label: t("allLocations") },
    ...localizedRegionOptions("Canada", tProvince, locale),
  ];
  const { userProfile, profileCompletion, isLoading } = useUserProfile();

  // Search and filter state
  const [searchQuery, setSearchQuery] = useState("");
  const [location, setLocation] = useState("");
  const [workType, setWorkType] = useState("");
  const [experienceLevel, setExperienceLevel] = useState("");

  // A rotating, time-and-country greeting, a fresh one each visit. Falls back
  // to a plain "Greetings, {name}" when no country is set.
  const greeting = useMemo(
    () =>
      pickGreeting(
        tGreeting,
        userProfile?.full_name,
        userProfile?.country,
      ),
    // tGreeting changes with the language only, and a new identity on every
    // render would reroll the greeting.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [userProfile?.full_name, userProfile?.country, locale],
  );

  const isProfileComplete = profileCompletion.percentage === 100;

  // Read once on mount so a still-snoozed nudge never flashes in.
  const [reminderVisible, setReminderVisible] = useState(() => {
    if (typeof window === "undefined") return true;
    try {
      return Date.now() >= Number(localStorage.getItem(PROFILE_REMINDER_KEY) || 0);
    } catch {
      return true;
    }
  });

  const dismissReminder = () => {
    try {
      localStorage.setItem(
        PROFILE_REMINDER_KEY,
        String(Date.now() + PROFILE_REMINDER_SNOOZE_MS),
      );
    } catch {
      // A storage failure just means the nudge returns next visit, harmless.
    }
    setReminderVisible(false);
  };

  const handleFindJobs = () => {
    const params = new URLSearchParams();
    if (searchQuery) params.set("q", searchQuery);
    if (location) params.set("location", location);
    // Work arrangement, under its own param. This used to go out as "type",
    // which find-jobs forwards to the backend as jobType, so the Remote
    // button silently filtered for a job *type* called "remote" and matched
    // nothing.
    if (workType) params.set("arrangement", workType);
    if (experienceLevel) params.set("experience", experienceLevel);
    router.push(`/dashboard/find-jobs${params.toString() ? `?${params.toString()}` : ""}`);
  };

  const quickSearch = (term: string) => {
    router.push(`/dashboard/find-jobs?q=${encodeURIComponent(term)}`);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="w-full">
        {/* Header, a rotating, localized greeting; "Find Your Next
            Opportunity" moved up here from the search card it used to title. */}
        <div className="mb-5">
          {isLoading ? (
            /* Only the greeting waits for the profile now - the search shell
               below is profile-independent and renders immediately. */
            <div className="h-8 md:h-10 w-72 max-w-full rounded bg-gray-100 animate-pulse" />
          ) : (
            <h1 className="text-2xl md:text-4xl font-bold text-gray-900">
              {greeting}
            </h1>
          )}
          <p className="text-gray-600 mt-1">{t("subtitle")}</p>
        </div>

        {/* Search & filters, a clean, cohesive panel. Labels stay (this is
            the dashboard, where the accessibility text size can scale) and
            every control keeps a 44px target; the row wraps rather than
            clipping. Popular shortcuts sit below. */}
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-4 md:p-5 mb-6">
          {/* items-stretch, not items-end: every child now has the same
              label slot and the same control height, so they line up by
              construction rather than by four different heights happening
              to agree at the bottom. */}
          <div className="flex flex-wrap items-start gap-3 md:gap-4">
            <FilterField
              label={t("jobSearch")}
              htmlFor="dashboard-job-search"
              className="flex-1 min-w-56"
            >
              <div className="relative">
                <HiMagnifyingGlass className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5 pointer-events-none" />
                <input
                  id="dashboard-job-search"
                  type="text"
                  placeholder={t("searchPlaceholder")}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") handleFindJobs();
                  }}
                  className={`${FILTER_FIELD} pl-10`}
                />
              </div>
            </FilterField>

            {/* Location, province codes match the state_province column the
                backend filters on. CustomDropdown like every other select on
                the dashboard; this page kept the last native ones. */}
            <div className="min-w-44">
              <CustomDropdown
                label={t("location")}
                labelClassName={FILTER_LABEL}
                name="dashboard-location"
                placeholder={t("allLocations")}
                value={location}
                onChange={setLocation}
                options={locationOptions}
              />
            </div>

            <div className="min-w-40">
              <CustomDropdown
                label={t("workType")}
                labelClassName={FILTER_LABEL}
                name="dashboard-work-type"
                placeholder={t("all")}
                value={workType}
                onChange={setWorkType}
                options={workTypeOptions}
              />
            </div>

            <div className="min-w-40">
              <CustomDropdown
                label={t("experienceLevel")}
                labelClassName={FILTER_LABEL}
                name="dashboard-experience"
                placeholder={t("allLevels")}
                value={experienceLevel}
                onChange={setExperienceLevel}
                options={experienceOptions}
              />
            </div>

            {/* A spacer label, so the button sits on the row's control line
                instead of being bottom-aligned against three taller
                neighbours. */}
            <FilterField>
              <button
                type="button"
                onClick={handleFindJobs}
                className="h-11 inline-flex items-center gap-2 rounded-lg bg-primary px-6 text-sm font-medium text-white transition-colors hover:bg-primary-hover"
              >
                <HiMagnifyingGlass className="w-4 h-4" />
                {t("submit")}
              </button>
            </FilterField>
          </div>

          {/* Popular searches */}
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <span className="text-sm font-medium text-gray-500">{t("popular")}</span>
            {POPULAR_SEARCHES.map(({ sent, key }) => (
              <button
                key={key}
                type="button"
                onClick={() => quickSearch(sent)}
                className="rounded-full border border-gray-200 px-4 py-2 min-h-[44px] text-sm font-medium text-gray-600 transition-colors hover:border-primary hover:text-primary"
              >
                {t(`popularSearches.${key}`)}
              </button>
            ))}
          </div>
        </div>

        {/* The profile nudge shows only while incomplete AND not snoozed;
            once complete, the ready-to-apply card takes its place. */}
        {isLoading ? null : isProfileComplete ? (
          <ReadyToApplyCard />
        ) : reminderVisible ? (
          <CompleteProfileCard
            completed={profileCompletion.completed}
            total={profileCompletion.total}
            percentage={profileCompletion.percentage}
            onDismiss={dismissReminder}
          />
        ) : null}

        {/* Recommended Jobs Section */}
        <RecommendedJobs />
      </div>
    </div>
  );
};

export default FindJobsDashboard;
