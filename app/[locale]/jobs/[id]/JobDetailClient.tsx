"use client";
import React from "react";
import type { JobsResponse } from "@/types/api";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import JobDescriptor from "@/components/ui/JobDescriptor";
import { Header } from "@/components/ui/Header";
import Footer from "@/components/ui/Footer";
import { useJob } from "@/hooks/useJob";
import { Job } from "@/types/job";
import { JobDetailSkeleton } from "@/components/ui/Skeleton";
import { PANEL_SURFACE } from "@/components/ui/panelStyles";

interface JobDetailClientProps {
  jobId: string;
  initialJob: Job | null;
  /** Raw server-fetched response, seeding SWR so the client never refetches
   * data already on screen. */
  initialJobRaw?: JobsResponse | null;
}

export default function JobDetailClient({
  jobId,
  initialJob,
  initialJobRaw,
}: JobDetailClientProps) {
  const t = useTranslations("JobDetail");
  const { job, isLoading, isError } = useJob(jobId, initialJobRaw);

  const displayJob = job || initialJob;

  let content: React.ReactNode = null;
  if (isLoading && !displayJob) {
    content = <JobDetailSkeleton />;
  } else if (isError && !displayJob) {
    content = (
      <div className="min-h-[60vh] bg-gray-50 flex items-center justify-center px-6">
        <div className={`${PANEL_SURFACE} p-12 text-center max-w-md`}>
          <h1 className="text-2xl font-bold text-gray-900 mb-2">
            {t("notFoundTitle")}
          </h1>
          <p className="text-gray-500 mb-6">{t("notFoundBody")}</p>
          <Link
            href="/jobs"
            className="text-primary font-medium hover:underline no-underline"
          >
            {/* The arrow is decorative and sits outside the translated
                string, so a translator cannot lose it or leave it pointing
                the wrong way. */}
            <span aria-hidden="true">&larr;</span> {t("backToJobs")}
          </Link>
        </div>
      </div>
    );
  } else if (displayJob) {
    content = <JobDescriptor {...displayJob} />;
  }

  // The branded header (Vetriconn logo + auth-aware nav) and footer wrap every
  // state, so a job — including one opened from a shared link — is recognisably
  // Vetriconn at a glance, matching the /jobs browse page.
  //
  // The landmark holds the job and nothing else. It is what "Skip to main
  // content" points at, and this screen had none in any of its states, so on
  // the most visited page of the site the link did nothing.
  return (
    <>
      <Header />
      <main id="main-content">{content}</main>
      <Footer />
    </>
  );
}
