"use client";

import { useTranslations } from "next-intl";
import { triggerJobScrape } from "@/lib/api";
import ScraperRunButton from "./ScraperRunButton";

/**
 * Manual trigger for the job scraper, which otherwise runs every six hours.
 * Useful for pulling fresh listings on demand and for verifying scraper
 * changes without waiting for the cron.
 *
 * The behaviour lives in ScraperRunButton, which the news scraper shares. The
 * wording and the `pages` cap are the jobs-only part.
 */
const ScrapeJobsButton = ({ pages }: { pages?: number }) => {
  const t = useTranslations("Admin.moderation.scrape");
  return (
    <ScraperRunButton
      run={() => triggerJobScrape(pages)}
      idleLabel={t("idle")}
      runningLabel={t("running")}
      subject={t("subject")}
    />
  );
};

export default ScrapeJobsButton;
