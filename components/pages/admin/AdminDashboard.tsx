"use client";

import { AdminLoadError, AdminStatCard } from "./AdminTablePanel";

import Link from "next/link";
import clsx from "clsx";
import { useFormatter, useTranslations } from "next-intl";
import {
  HiOutlineClock,
  HiOutlineCheckCircle,
  HiOutlineBuildingOffice2,
  HiOutlineUsers,
  HiOutlineArrowRight,
  HiOutlineShieldCheck,
  HiOutlineBriefcase,
} from "react-icons/hi2";
import { useAdminOverview } from "@/hooks/useAdminOverview";
import { useUserProfile } from "@/hooks/useUserProfile";
import { canSeeAdminSurface } from "@/lib/admin-permissions";
import { ADMIN_PANEL_SURFACE } from "@/components/ui/panelStyles";
import { localizedDay } from "@/lib/date-utils";


type ActivityStatus = "pending" | "approved" | "rejected";

const STATUS_PILL: Record<ActivityStatus, string> = {
  pending: "bg-amber-50 text-amber-700 ring-amber-200/70",
  approved: "bg-emerald-50 text-emerald-700 ring-emerald-200/70",
  rejected: "bg-rose-50 text-rose-700 ring-rose-200/70",
};

const AdminDashboard = () => {
  const t = useTranslations("Admin.moderation.dashboard");
  const format = useFormatter();
  const { data, isLoading, isError, mutate } = useAdminOverview();
  const { userProfile } = useUserProfile();

  /*
    Every admin tier may open the dashboard, so its body has to be filtered
    the way the sidebar is. It was not: "Approve Jobs", "Review Companies",
    "View all" and every row of Recent Activity were links into queues a
    moderator or a billing admin cannot use, each one ending on "Couldn't
    load jobs". The same map answers here, so a tier is offered what it can
    act on and nothing else.
  */
  const canReviewJobs = canSeeAdminSurface(userProfile, "/admin/jobs");
  const canReviewCompanies = canSeeAdminSurface(userProfile, "/admin/companies");

  /*
    A number is shown only once the overview has actually answered. The hook
    hands back zeros while it loads and when the request fails, and a zero on
    a stat tile reads as a fact ("no jobs are pending"), so both cases get
    the dash and no trend line.
  */
  const known = !isLoading && !isError;
  const count = (value: number) => (known ? value : "-");
  const thisWeek = (value: number) =>
    known
      ? {
          value: t("thisWeek", { count: String(value) }),
          positive: value > 0,
        }
      : undefined;

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-gray-900 tracking-tight">
            {t("title")}
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            {t("description")}
          </p>
        </div>
      </div>

      {/* Stats. The pending-review tile is a to-do, "Awaiting moderation",
          so it goes only to the tiers that can do it. The other three are
          the size of the platform, which every tier may know. */}
      <div
        className={clsx(
          "grid grid-cols-1 sm:grid-cols-2 gap-4 md:gap-5",
          canReviewJobs ? "lg:grid-cols-4" : "lg:grid-cols-3",
        )}
      >
        {canReviewJobs && (
          <AdminStatCard
            label={t("jobsPending")}
            value={count(data.stats.jobsPending)}
            delta={{ value: t("awaiting") }}
            icon={HiOutlineClock}
            tone="amber"
          />
        )}
        <AdminStatCard
          label={t("activeJobs")}
          value={count(data.stats.activeJobs)}
          delta={thisWeek(data.stats.activeJobsThisWeek)}
          icon={HiOutlineCheckCircle}
          tone="emerald"
        />
        <AdminStatCard
          label={t("companies")}
          value={count(data.stats.companies)}
          delta={thisWeek(data.stats.companiesThisWeek)}
          icon={HiOutlineBuildingOffice2}
          tone="indigo"
        />
        <AdminStatCard
          label={t("users")}
          value={count(data.stats.users)}
          delta={thisWeek(data.stats.usersThisWeek)}
          icon={HiOutlineUsers}
          tone="rose"
        />
      </div>

      {/* Quick actions, each one only for a tier that can take it. The row
          itself goes when neither is left, or it is an empty gap. */}
      {(canReviewJobs || canReviewCompanies) && (
        <div className="flex flex-wrap items-center gap-2.5">
          {canReviewJobs && (
            <Link
              href="/admin/jobs"
              className="inline-flex items-center gap-2 bg-primary text-white px-4 py-2.5 rounded-xl text-sm font-semibold hover:bg-primary-hover transition-colors shadow-[0_8px_20px_-12px_rgba(229,62,62,0.7)]"
            >
              <HiOutlineBriefcase className="w-4 h-4" />
              {t("approveJobs")}
              {known && data.stats.jobsPending > 0 && (
                <span className="ml-0.5 inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full bg-white/20 text-[0.6875rem] font-bold tabular-nums">
                  {data.stats.jobsPending}
                </span>
              )}
            </Link>
          )}
          {canReviewCompanies && (
            <Link
              href="/admin/companies"
              className="inline-flex items-center gap-2 bg-white text-gray-800 px-4 py-2.5 rounded-xl text-sm font-semibold border border-gray-200 hover:bg-gray-50 transition-colors"
            >
              <HiOutlineShieldCheck className="w-4 h-4 text-gray-500" />
              {t("reviewCompanies")}
            </Link>
          )}
        </div>
      )}

      {/* Recent activity */}
      <section className={`${ADMIN_PANEL_SURFACE} shadow-[0_1px_2px_rgba(15,23,42,0.04)] overflow-hidden`}>
        <header className="px-5 md:px-6 py-4 flex items-center justify-between border-b border-gray-100">
          <div>
            <h2 className="text-base md:text-lg font-semibold text-gray-900">
              {t("recentTitle")}
            </h2>
            <p className="text-xs text-gray-500 mt-0.5">
              {t("recentDescription")}
            </p>
          </div>
          {canReviewJobs && (
            <Link
              href="/admin/jobs"
              className="hidden sm:inline-flex items-center gap-1 text-xs font-semibold text-primary hover:text-primary-hover"
            >
              {t("viewAll")}
              <HiOutlineArrowRight className="w-3.5 h-3.5" />
            </Link>
          )}
        </header>

        <ul className="divide-y divide-gray-100">
          {isLoading
            ? Array.from({ length: 5 }).map((_, i) => (
                <li key={i} className="px-5 md:px-6 py-4 animate-pulse">
                  <div className="h-4 w-1/3 bg-gray-100 rounded mb-2" />
                  <div className="h-3 w-1/5 bg-gray-100 rounded" />
                </li>
              ))
            : // Nothing on a failed request, not even rows left over from an
              // earlier good one: the panel below says it failed, and a list
              // above that sentence would contradict it.
              (known ? data.recentActivity : []).map((item) => (
                <li
                  key={item.id}
                  className="group px-5 md:px-6 py-3.5 flex items-center gap-4 hover:bg-gray-50/70 transition-colors"
                >
                  <div className="flex-1 min-w-0">
                    {/* What was submitted is news to every tier. Opening it
                        is a review action, so the row is a link only for a
                        tier that can review. */}
                    {canReviewJobs ? (
                      <Link
                        href={`/admin/jobs?job=${item.id}`}
                        className="block text-sm font-semibold text-gray-900 hover:text-primary truncate"
                      >
                        {item.title}
                      </Link>
                    ) : (
                      <p className="text-sm font-semibold text-gray-900 truncate">
                        {item.title}
                      </p>
                    )}
                    <p className="text-xs text-gray-500 mt-0.5 truncate">
                      {item.company}
                    </p>
                  </div>

                  <span
                    className={clsx(
                      "shrink-0 inline-flex items-center px-2.5 py-1 rounded-full text-[0.6875rem] font-semibold ring-1",
                      STATUS_PILL[item.status],
                    )}
                  >
                    {t(`status.${item.status}`)}
                  </span>

                  <span className="hidden md:block shrink-0 text-xs text-gray-500 tabular-nums w-24 text-right">
                    {localizedDay(format.dateTime, item.date) || item.date}
                  </span>

                  {canReviewJobs && (
                    <Link
                      href={`/admin/jobs?job=${item.id}`}
                      aria-label={t("open", { title: item.title })}
                      className="shrink-0 w-8 h-8 rounded-lg flex items-center justify-center text-gray-400 group-hover:text-gray-700 group-hover:bg-white border border-transparent group-hover:border-gray-200 transition-colors"
                    >
                      <HiOutlineArrowRight className="w-4 h-4" />
                    </Link>
                  )}
                </li>
              ))}
        </ul>

        {/* A failed request is not an empty feed, and used to be drawn as
            one: the hook's fallback is an empty list. */}
        {!isLoading && isError && (
          <AdminLoadError what={t("what")} onRetry={() => mutate()} />
        )}
        {known && data.recentActivity.length === 0 && (
          <div className="px-6 py-12 text-center text-sm text-gray-500">
            {t("empty")}
          </div>
        )}
      </section>
    </div>
  );
};

export default AdminDashboard;
