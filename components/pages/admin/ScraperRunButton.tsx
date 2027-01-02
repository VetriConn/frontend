"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { HiOutlineArrowPath } from "react-icons/hi2";
import type { ScraperSourceSummary } from "@/lib/api";
import { useToaster } from "@/components/ui/Toaster";

/**
 * Whether a source's result is a failure.
 *
 * One rule, read by the toast and by the per-source list, so the two cannot
 * come to disagree about a run. "paused" is a source an admin switched off,
 * which is reported and is not a failure.
 */
const isFailure = (summary: ScraperSourceSummary): boolean =>
  Boolean(summary.error) && summary.error !== "paused";

/**
 * "Run it now" for a scraper that otherwise waits for its cron.
 *
 * This was ScrapeJobsButton, which the news scraper needed every line of. Both
 * endpoints answer the same shape for the same reasons: the request stays open
 * for the whole run, so there has to be a pending state that tolerates a slow
 * answer, and a source that failed comes back INSIDE a 200 with `error` set,
 * so the caller has to read the body rather than trust the status. Writing
 * that twice is how one of the two ends up calling a failed run a success, or
 * printing NaN, which is what this component was fixed for once already.
 *
 * What differs between the two is a function and two words, so that is what
 * the props are. ScrapeJobsButton stays as the jobs wrapper, name and props
 * unchanged.
 *
 * "paused" is not a failure: it is a source an admin switched off through
 * /jobs/admin/scraper/sources/:name, which both scrapers share.
 */
const ScraperRunButton = ({
  run,
  idleLabel,
  runningLabel,
  subject,
}: {
  run: () => Promise<ScraperSourceSummary[]>;
  idleLabel: string;
  runningLabel: string;
  /** Names what ran, for the toast titles: "Scrape" or "News scrape". */
  subject: string;
}) => {
  const t = useTranslations("Admin.people.scraper");
  const { showToast } = useToaster();
  const [isRunning, setIsRunning] = useState(false);
  const [lastRun, setLastRun] = useState<ScraperSourceSummary[] | null>(null);

  const handleClick = async () => {
    setIsRunning(true);
    try {
      const summaries = await run();
      setLastRun(summaries);

      const totals = summaries.reduce(
        (acc, s) => ({
          inserted: acc.inserted + s.inserted,
          updated: acc.updated + s.updated,
          skipped: acc.skipped + s.skipped,
        }),
        { inserted: 0, updated: 0, skipped: 0 },
      );

      const failed = summaries.filter(isFailure);
      const counts = t("counts", totals);

      if (failed.length > 0) {
        const names = failed.map((s) => `${s.source}: ${s.error}`).join("; ");
        showToast({
          type: "error",
          title:
            failed.length === summaries.length
              ? t("failed", { subject })
              : t("finishedWithErrors", { subject }),
          description:
            failed.length === summaries.length ? names : `${counts} ${names}`,
        });
      } else {
        showToast({
          type: "success",
          title: t("complete", { subject }),
          description: counts,
        });
      }
    } catch (err) {
      showToast({
        type: "error",
        title: t("failed", { subject }),
        description:
          err instanceof Error ? err.message : t("tryAgain"),
      });
    } finally {
      setIsRunning(false);
    }
  };

  return (
    <div className="flex flex-col items-end gap-1.5">
      <button
        type="button"
        onClick={handleClick}
        disabled={isRunning}
        className="inline-flex items-center gap-2 py-2 px-3.5 bg-white border border-gray-200 hover:bg-gray-50 disabled:opacity-60 disabled:cursor-not-allowed text-gray-700 font-medium text-sm rounded-lg transition-colors"
      >
        <HiOutlineArrowPath
          className={isRunning ? "w-4 h-4 shrink-0 animate-spin" : "w-4 h-4 shrink-0"}
        />
        {isRunning ? runningLabel : idleLabel}
      </button>

      {/*
        One line per source. This was a single paragraph joined with middots,
        which read well enough for a short run and became a 170-character
        run-on for the news scraper's three feeds, with the one that failed
        buried in the middle of it. A list puts each source on its own line
        and lets the failure be seen as one.
      */}
      {lastRun && lastRun.length > 0 && (
        <ul className="list-none p-0 m-0 space-y-0.5 text-xs text-gray-500 text-right">
          {lastRun.map((s) => {
            return (
              <li
                key={s.source}
                className={isFailure(s) ? "text-rose-700" : undefined}
              >
                <span className="font-semibold">{s.source}</span>{" "}
                {s.error
                  ? s.error
                  : t("sourceSummary", {
                      found: s.found,
                      inserted: s.inserted,
                      updated: s.updated,
                    })}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
};

export default ScraperRunButton;
