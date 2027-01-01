import type { Metadata } from "next";
import { cache } from "react";
import type { JobsResponse } from "@/types/api";
import { getJobById } from "@/lib/api";
import { generateJobMetadata, generateJobPostingSchema } from "@/lib/seo";
import { JsonLd } from "@/components/seo/JsonLd";
import { Job } from "@/types/job";
import JobDetailClient from "./JobDetailClient";
import { mapJobsResponse } from "@/lib/job-mapper";
import { lookUpListing, type ListingLookup } from "@/lib/listing-lookup";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { resolveLocale } from "@/i18n/params";

interface JobDetailPageProps {
  params: Promise<{ id: string; locale: string }>;
}

// One fetch per render pass: metadata and the page body share this result
// via React.cache, and the raw response rides along so the client can seed
// SWR without a duplicate fetch. A failed fetch says whether the job is
// missing or the API could not be asked (see lib/listing-lookup.ts).
const getJobBundle = cache(
  (id: string): Promise<ListingLookup<{ job: Job; raw: JobsResponse }>> =>
    lookUpListing(async () => {
      const raw = await getJobById(id);
      return { job: mapJobsResponse(raw), raw };
    }),
);

export async function generateMetadata({
  params,
}: JobDetailPageProps): Promise<Metadata> {
  const { id } = await params;
  const locale = await resolveLocale(params);
  const lookup = await getJobBundle(id);

  if (lookup.state === "unavailable") {
    /*
      The API could not be asked: it was down, busy, or limiting the
      server's own requests. That says nothing about the job, which is very
      likely live, and the page body below goes on to fetch it in the
      browser. So this page says nothing of its own and takes the board's
      metadata from the layout. Above all it carries no noindex: a crawler
      that came by during a short outage would be told to drop a live
      listing.
    */
    return {};
  }

  const t = await getTranslations({ locale, namespace: "JobDetail" });

  if (lookup.state === "missing") {
    /*
      The page still answers 200 with the header, the footer and the in-page
      "not found" panel, so the status code tells a crawler nothing. This
      does: scraped listings are pruned after fourteen days, so job URLs go
      dead all the time, and without it each one is kept in an index as a
      page titled "Job not found". `follow` stays on, because the links on
      the panel lead back to the live board.
    */
    return {
      title: t("metaNotFoundTitle"),
      description: t("metaNotFoundDescription"),
      robots: { index: false, follow: true },
    };
  }

  /*
    The role, company and description are the employer's own words and stay
    in whatever language they were written in: translating a job requirement
    is a liability, not a feature. Only the fallback sentence around them is
    localised, for the listings that carry no description at all.
  */
  const { job } = lookup.value;
  const tMeta = await getTranslations({ locale, namespace: "Metadata" });
  return generateJobMetadata(
    job,
    locale,
    tMeta("jobFallbackDescription", {
      role: job.role,
      company: job.company_name,
    }),
  );
}

export default async function JobDetailPage({ params }: JobDetailPageProps) {
  const { id } = await params;
  setRequestLocale(await resolveLocale(params));
  const lookup = await getJobBundle(id);

  // If server fetch succeeded, render with SEO schema + pre-fetched data
  // If it failed, still render the client component — it will fetch client-side
  if (lookup.state === "found") {
    const bundle = lookup.value;
    const jobPostingSchema = generateJobPostingSchema(bundle.job);
    return (
      <>
        <JsonLd data={jobPostingSchema} />
        <JobDetailClient
          jobId={id}
          initialJob={bundle.job}
          initialJobRaw={bundle.raw}
        />
      </>
    );
  }

  return <JobDetailClient jobId={id} initialJob={null} />;
}
