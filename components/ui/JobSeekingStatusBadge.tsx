"use client";

import clsx from "clsx";
import { useTranslations } from "next-intl";

/**
 * The job-seeking status badge, defined once.
 *
 * There were two copies of this config — one in ProfileHeader, one in
 * ProfilePreviewDialog — already disagreeing about what `none` should say, and
 * both using emoji as the indicator. Emoji render differently on every
 * platform (Apple draws glossy 3D spheres, Windows and Android flat discs),
 * cannot inherit colour, ignore high-contrast mode, and announce to a screen
 * reader as "large green circle".
 *
 * The dot is a `bg-current` span instead, so it takes the badge's own text
 * colour and follows every theme for free.
 */

/** Mirrors the backend enum on Profile.job_seeking_settings.status exactly. */
export type JobSeekingStatus =
  | "none"
  | "actively_looking"
  | "open_to_opportunities"
  | "open_to_offers"
  | "not_looking";

/** Fill, text and border. The dot inherits the text colour from these. */
const JOB_SEEKING_STATUS: Record<JobSeekingStatus, string> = {
  none: "",
  actively_looking:
    "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/70",
  open_to_opportunities: "bg-teal-50 text-teal-700 ring-1 ring-teal-200/70",
  open_to_offers: "bg-sky-50 text-sky-700 ring-1 ring-sky-200/70",
  // Muted rather than black. The inactive state should not be the heaviest
  // mark in the set, which is what the ⚫ emoji made it.
  not_looking: "bg-gray-100 text-gray-500 ring-1 ring-gray-200",
};

/** The coloured dot. Decorative — the label beside it carries the meaning. */
const StatusDot = ({ className }: { className?: string }) => (
  <span
    aria-hidden="true"
    className={clsx(
      "w-1.5 h-1.5 rounded-full bg-current shrink-0",
      className,
    )}
  />
);

interface JobSeekingStatusBadgeProps {
  status: JobSeekingStatus | undefined;
  className?: string;
}

export const JobSeekingStatusBadge = ({
  status,
  className,
}: JobSeekingStatusBadgeProps) => {
  const t = useTranslations("App.profile.jobSeeking.label");
  if (!status || status === "none") return null;

  return (
    <span
      className={clsx(
        "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium",
        JOB_SEEKING_STATUS[status],
        className,
      )}
    >
      <StatusDot />
      {t(status)}
    </span>
  );
};

/**
 * The statuses as dropdown options, generated rather than written out.
 *
 * The settings dropdown listed them by hand with emoji and had drifted: it was
 * missing open_to_opportunities entirely, so one of the five was unreachable.
 * Each option renders the badge the profile will actually show, so choosing a
 * status previews the result rather than describing it.
 */
export function useJobSeekingStatusOptions() {
  const t = useTranslations("App.profile.jobSeeking.description");

  return (Object.keys(JOB_SEEKING_STATUS) as JobSeekingStatus[]).map(
    (status) => ({
      value: status,
      searchText: t(status),
      label:
        status === "none" ? (
          t(status)
        ) : (
          <span className="inline-flex items-center gap-2">
            <JobSeekingStatusBadge status={status} />
            <span className="text-gray-500">{t(status)}</span>
          </span>
        ),
    }),
  );
}
