"use client";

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
const ScrapeJobsButton = ({ pages }: { pages?: number }) => (
  <ScraperRunButton
    run={() => triggerJobScrape(pages)}
    idleLabel="Run scraper now"
    runningLabel="Scraping…"
    subject="Scrape"
  />
);

export default ScrapeJobsButton;
