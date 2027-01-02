"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { HiOutlineBriefcase, HiOutlineEye } from "react-icons/hi2";
import { useCompany, useCompanyJobs } from "@/hooks/useCompanies";
import { useUserProfile } from "@/hooks/useUserProfile";
import { getMyRole } from "@/lib/api";
import { DashboardSkeleton } from "@/components/ui/Skeleton";
import CompanyProfileEditor from "./CompanyProfileEditor";
import CompanyTeam from "./CompanyTeam";
import { PANEL_SURFACE } from "@/components/ui/panelStyles";

/**
 * Everything for one company in a single page: profile, hiring team, and the
 * jobs posted under it. Recruiters see the same page with editing disabled.
 */
const CompanyWorkspace = ({ companyId }: { companyId: string }) => {
  const t = useTranslations("App.companies.workspace");
  const { company, isLoading, isError, error, mutate } = useCompany(companyId);
  const { jobs, isLoading: jobsLoading } = useCompanyJobs(companyId);
  const { userProfile } = useUserProfile();

  if (isLoading) return <DashboardSkeleton />;

  if (isError || !company) {
    return (
      <div className="max-w-3xl mx-auto px-4 md:px-6 py-8">
        <div className={`${PANEL_SURFACE} p-10 text-center`}>
          <h1 className="text-xl font-bold text-gray-900 mb-2">
            {t("loadFailedHeading")}
          </h1>
          <p className="text-sm text-gray-500 mb-6">
            {error instanceof Error
              ? error.message
              : t("loadFailedBody")}
          </p>
          <Link
            href="/dashboard/companies"
            className="text-primary font-medium hover:underline no-underline"
          >
            {t("back")}
          </Link>
        </div>
      </div>
    );
  }

  const myRole = getMyRole(company, userProfile?.id);

  return (
    <div className="max-w-3xl mx-auto px-4 md:px-6 py-8">
      <Link
        href="/dashboard/companies"
        className="text-sm text-gray-500 hover:text-gray-700 no-underline mb-6 inline-block"
      >
        {t("back")}
      </Link>

      {/* An owner could upload a banner here and never see it, and had no way
          to look at their own company the way a candidate does. Approved
          only: an unapproved company's page is not live yet, and offering a
          link to it would be offering a 404.

          Points at the dashboard copy rather than /companies/[id]. The same
          page exists publicly for candidates, but sending the team to it
          ejected them from the dashboard onto the marketing site mid-task,
          with the site header and footer and no way back. Identical content,
          dashboard chrome, still inside the app. */}
      <div className="mb-8 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl md:text-3xl font-bold text-gray-900">
          {company.name}
        </h1>
        {company.status === "approved" && (
          <Link
            href={`/dashboard/companies/${company._id}/profile`}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-gray-300 px-4 text-sm font-semibold text-gray-700 no-underline transition-colors hover:border-primary hover:text-primary"
          >
            <HiOutlineEye className="h-4 w-4" aria-hidden="true" />
            {t("viewProfile")}
          </Link>
        )}
      </div>

      {company.status === "suspended" && (
        <div className="mb-6 rounded-xl border border-amber-200 bg-amber-50 p-5">
          <h2 className="text-sm font-semibold text-amber-900 mb-1">
            {t("suspendedHeading")}
          </h2>
          <p className="text-sm text-amber-800 leading-relaxed">
            {t.rich("suspendedBody", {
              reason: company.suspension_reason
                ? t("reasonGiven", { reason: company.suspension_reason })
                : "",
              link: (chunks) => (
                <Link href="/#contact-section" className="underline">
                  {chunks}
                </Link>
              ),
            })}
          </p>
        </div>
      )}

      <div className="flex flex-col gap-6">
        <CompanyProfileEditor
          company={company}
          myRole={myRole}
          onChanged={mutate}
        />

        <CompanyTeam
          company={company}
          myRole={myRole}
          myUserId={userProfile?.id}
          onChanged={mutate}
        />

        <section className={`${PANEL_SURFACE} p-6`}>
          <h2 className="text-lg font-semibold text-gray-900 mb-1">
            {t("jobsHeading", { company: company.name })}
          </h2>
          <p className="text-sm text-gray-500 mb-5">
            {t("jobsHelp")}
          </p>

          {jobsLoading && (
            <p className="text-sm text-gray-400 py-2">{t("loadingJobs")}</p>
          )}

          {!jobsLoading && jobs.length === 0 && (
            <div className="text-center py-6">
              <HiOutlineBriefcase className="w-8 h-8 text-gray-300 mx-auto mb-3" />
              <p className="text-sm text-gray-500 mb-4">
                {t("noJobs")}
              </p>
              <Link
                href="/dashboard/post-job"
                className="inline-block py-2.5 px-4 bg-primary hover:bg-primary-hover text-white font-semibold text-sm rounded-lg transition-colors no-underline"
              >
                {t("postJob")}
              </Link>
            </div>
          )}

          <ul className="flex flex-col divide-y divide-gray-100">
            {jobs.map((job) => {
              // Same standing logic as My Postings - this list used to hide
              // status entirely and link to the candidate-facing page, so a
              // pending or held listing looked identical to a live one.
              const moderation = job.moderation_status ?? "pending";
              const badge =
                job.status === "draft"
                  ? ({ key: "draft", cls: "bg-gray-100 text-gray-600" } as const)
                  : moderation === "rejected"
                    ? ({
                        key: "rejected",
                        cls: "bg-rose-50 text-rose-700",
                      } as const)
                    : job.unpublished_reason === "expired"
                      ? ({
                          key: "expired",
                          cls: "bg-gray-100 text-gray-600",
                        } as const)
                      : job.unpublished_reason === "company_suspended"
                        ? ({
                            key: "onHold",
                            cls: "bg-amber-50 text-amber-700",
                          } as const)
                        : moderation === "approved"
                          ? ({
                              key: "published",
                              cls: "bg-green-50 text-green-700",
                            } as const)
                          : ({
                              key: "awaiting",
                              cls: "bg-yellow-50 text-yellow-700",
                            } as const);
              return (
                <li
                  key={job._id}
                  className="py-3 first:pt-0 last:pb-0 flex items-start justify-between gap-3"
                >
                  <div className="min-w-0">
                    <Link
                      href="/dashboard/postings"
                      className="text-sm font-medium text-gray-900 hover:text-primary no-underline"
                    >
                      {job.role}
                    </Link>
                    <p className="text-xs text-gray-500 mt-0.5">
                      {job.location || t("noLocation")}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold ${badge.cls}`}
                  >
                    {t(`jobStatus.${badge.key}`)}
                  </span>
                </li>
              );
            })}
          </ul>
        </section>
      </div>
    </div>
  );
};

export default CompanyWorkspace;
