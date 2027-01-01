"use client";
import { useEffect, useRef, type ReactNode } from "react";
import { removeApplicationDraft } from "@/lib/applicationDrafts";
// next/link is kept for the one destination outside the locale segment, the
// dashboard's job search: a locale-aware link would put /fr in front of a
// URL that has no French form. The job page and sign-in are translated
// routes, so they go through @/i18n/navigation and a French reader stays on
// the French site.
import NextLink from "next/link";
import dynamic from "next/dynamic";
import { useParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { Link, useRouter } from "@/i18n/navigation";
import { useJob } from "@/hooks/useJob";
import { useUserProfile } from "@/hooks/useUserProfile";
import DashboardNavbar from "@/components/ui/DashboardNavbar";
import { getExternalApplyUrl } from "@/lib/job-display";
import { withReturnUrl } from "@/lib/auth-redirect";
import { PANEL_SURFACE } from "@/components/ui/panelStyles";

// Lazy load the heavy job application form
const JobApplicationForm = dynamic(
  () => import("@/components/pages/jobs/JobApplicationForm"),
  {
    loading: () => (
      <div className="min-h-screen bg-gray-50">
        <div className="max-w-2xl mx-auto px-6 py-8">
          <div className="h-4 w-32 bg-gray-200 rounded animate-shimmer mb-6" />
          <div className="h-8 w-72 bg-gray-200 rounded animate-shimmer mb-2" />
          <div className="h-4 w-96 bg-gray-200 rounded animate-shimmer mb-8" />
          <div className={`${PANEL_SURFACE} p-6`}>
            <div className="h-10 w-full bg-gray-100 rounded-lg animate-shimmer" />
          </div>
        </div>
      </div>
    ),
  }
);

/**
 * The frame every state of this screen is drawn in: the navigation, then the
 * landmark "Skip to main content" points at. The screen had no landmark in
 * any of its five states, so the link went nowhere and a keyboard user walked
 * the whole navigation before reaching the form.
 *
 * scroll-mt-24, as on every other landmark that sits under a sticky bar:
 * following the skip link puts the top of the landmark at the top of the
 * window, which is where DashboardNavbar stays, so without the margin the
 * form's heading arrived underneath it.
 */
function ApplyShell({ children }: { children: ReactNode }) {
  return (
    <>
      <DashboardNavbar />
      <main id="main-content" className="scroll-mt-24">
        {children}
      </main>
    </>
  );
}

export default function ApplyPage() {
  const t = useTranslations("JobApply");
  const tCommon = useTranslations("Common");
  const params = useParams();
  const jobId = params.id as string;

  const { job, isLoading: jobLoading, isError: jobError } = useJob(jobId);
  const { userProfile, isLoading: profileLoading } = useUserProfile();

  const displayJob = job;
  const isLoading = jobLoading || profileLoading;
  const router = useRouter();

  /**
   * The button that leads here is gated, but the URL is public — and the
   * external branch below redirects off-site before any of the form's own
   * checks run. Gating the page too means the gate cannot be walked around by
   * typing the address or following a shared link.
   */
  useEffect(() => {
    if (profileLoading || userProfile) return;
    router.replace(withReturnUrl("/signin", `/jobs/${jobId}/apply`));
  }, [profileLoading, userProfile, jobId, router]);

  /**
   * The listing is gone: a signed-in reader, nothing still loading, and the
   * job failed to load. Worked out once, here, because two things follow
   * from it and they have to agree: the notice drawn below, and the draft
   * clean-up in the effect under this.
   */
  const listingGone =
    Boolean(userProfile) && !isLoading && jobError && !displayJob;

  /**
   * A draft for a listing that no longer exists would keep resurfacing an
   * apply path that dead-ends; clear it quietly (harmless if none).
   *
   * In an effect, once for the job. This was a call in the body of the
   * component, so it was a request sent from render, and sent again on
   * every render of the notice.
   *
   * The job id already cleared is remembered, because `listingGone` alone
   * does not stay put. SWR goes on retrying a failed job request for as long
   * as the tab is open, and with nothing cached each retry is a load: the
   * notice gives way to the skeleton and comes back, `listingGone` goes
   * false and true again, and the removal was sent once more every time.
   */
  const draftClearedFor = useRef<string | null>(null);
  useEffect(() => {
    if (!listingGone || draftClearedFor.current === jobId) return;
    draftClearedFor.current = jobId;
    void removeApplicationDraft(jobId).catch(() => {});
  }, [listingGone, jobId]);

  if (!profileLoading && !userProfile) {
    return (
      <ApplyShell>
        <div className="min-h-screen bg-gray-50 flex items-center justify-center p-6">
          <p className="text-sm text-gray-500">{t("redirectingToSignIn")}</p>
        </div>
      </ApplyShell>
    );
  }

  // Jobs that are applied for elsewhere never reach our application form:
  // employer postings with an external process, and aggregated listings whose
  // real posting lives on the source board. Submitting our form for an
  // aggregated listing would save an application no employer ever receives.
  const externalApplyUrl = displayJob
    ? getExternalApplyUrl(displayJob)
    : null;

  if (externalApplyUrl) {
    return (
      <ApplyShell>
        <div className="min-h-screen bg-gray-50 flex items-center justify-center p-6">
          <div className={`${PANEL_SURFACE} p-10 text-center max-w-md w-full`}>
            <h2 className="text-xl font-bold text-gray-900 mb-2">
              {t("externalHeading")}
            </h2>
            <p className="text-sm text-gray-500 mb-6">{t("externalBody")}</p>
            <a
              href={externalApplyUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="block w-full py-3 px-4 bg-primary hover:bg-primary-hover text-white font-semibold text-sm rounded-lg transition-colors text-center no-underline mb-3"
            >
              {t("externalContinue")}
            </a>
            <Link
              href={`/jobs/${jobId}`}
              className="block text-sm text-gray-500 hover:text-gray-700 no-underline"
            >
              {/* The arrow is decorative and sits outside the translated
                  string, so a translator cannot lose it. */}
              <span aria-hidden="true">&larr;</span> {t("backToJob")}
            </Link>
          </div>
        </div>
      </ApplyShell>
    );
  }

  if (isLoading) {
    return (
      <ApplyShell>
        <div className="min-h-screen bg-gray-50">
          <div className="max-w-2xl mx-auto px-6 py-8">
            {/* Back link skeleton */}
            <div className="h-4 w-32 bg-gray-200 rounded animate-shimmer mb-6" />

            {/* Title skeleton */}
            <div className="h-8 w-72 bg-gray-200 rounded animate-shimmer mb-2" />
            <div className="h-4 w-96 bg-gray-200 rounded animate-shimmer mb-8" />

            {/* Progress bar skeleton */}
            <div className={`${PANEL_SURFACE} p-4 mb-6`}>
              <div className="flex items-center justify-between mb-2.5">
                <div className="h-4 w-36 bg-gray-200 rounded animate-shimmer" />
                <div className="h-3 w-40 bg-gray-200 rounded animate-shimmer" />
              </div>
              <div className="h-2 w-full bg-gray-100 rounded-full" />
            </div>

            {/* Job card skeleton */}
            <div className={`${PANEL_SURFACE} p-5 mb-6`}>
              <div className="flex items-start gap-3.5">
                <div className="w-10 h-10 bg-gray-200 rounded-lg animate-shimmer" />
                <div>
                  <div className="h-5 w-52 bg-gray-200 rounded animate-shimmer mb-2" />
                  <div className="h-4 w-36 bg-gray-200 rounded animate-shimmer mb-2" />
                  <div className="h-3 w-48 bg-gray-200 rounded animate-shimmer" />
                </div>
              </div>
            </div>

            {/* Section skeletons */}
            {[...Array(3)].map((_, i) => (
              <div key={i} className={`${PANEL_SURFACE} p-6 mb-6`}>
                <div className="flex items-start gap-3 mb-5">
                  <div className="w-8 h-8 bg-gray-200 rounded-full animate-shimmer" />
                  <div>
                    <div className="h-5 w-44 bg-gray-200 rounded animate-shimmer mb-2" />
                    <div className="h-3 w-64 bg-gray-200 rounded animate-shimmer" />
                  </div>
                </div>
                <div className="space-y-4">
                  <div className="h-10 w-full bg-gray-100 rounded-lg animate-shimmer" />
                  <div className="h-10 w-full bg-gray-100 rounded-lg animate-shimmer" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </ApplyShell>
    );
  }

  if (listingGone) {
    return (
      <ApplyShell>
        <div className="min-h-screen bg-gray-50 flex items-center justify-center p-6">
          <div className={`${PANEL_SURFACE} p-10 text-center max-w-md w-full`}>
            <h2 className="text-xl font-bold text-gray-900 mb-2">
              {t("unavailableHeading")}
            </h2>
            <p className="text-sm text-gray-500 mb-6">{t("unavailableBody")}</p>
            <NextLink
              href="/dashboard/find-jobs"
              className="text-primary font-medium hover:underline no-underline"
            >
              <span aria-hidden="true">&larr;</span> {tCommon("browseJobs")}
            </NextLink>
          </div>
        </div>
      </ApplyShell>
    );
  }

  // Nothing to show and nothing in flight. Still the frame, so the skip link
  // has its target and the reader has a way out, where this used to be a
  // blank page.
  if (!displayJob) return <ApplyShell>{null}</ApplyShell>;

  return (
    <ApplyShell>
      <JobApplicationForm job={displayJob} userProfile={userProfile} />
    </ApplyShell>
  );
}
