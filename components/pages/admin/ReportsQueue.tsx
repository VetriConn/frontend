"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import clsx from "clsx";
import { useFormatter, useTranslations } from "next-intl";
import {
  HiOutlineFlag,
  HiOutlineCheck,
  HiOutlineXMark,
  HiOutlineBriefcase,
  HiOutlineBuildingOffice2,
  HiOutlineUsers,
} from "react-icons/hi2";
import {
  useAdminReports,
  useReportCounts,
  resolveAdminReport,
  type AdminReport,
  type ReportStatus,
  type ReportTargetType,
} from "@/hooks/useAdminReports";
import { adminRemoveCompanyMember } from "@/lib/api/admin";
import { canSeeAdminSurface } from "@/lib/admin-permissions";
import { useUserProfile } from "@/hooks/useUserProfile";
import {
  AdminPageHeader,
  AdminTablePanel,
  AdminTable,
  AdminTableHead,
  AdminTableTh,
  AdminTableBody,
  AdminTableRow,
  AdminTableTd,
  AdminRowSkeleton,
  AdminEmptyState,
  StatusPill,
  AdminStatCard,
  AdminStatRow,
  AdminPagination,
  AdminLoadError,
} from "./AdminTablePanel";
import KebabMenu, { type KebabAction } from "./KebabMenu";
import { useToaster } from "@/components/ui/Toaster";
import { localizedDay } from "@/lib/date-utils";

const REASONS = ["scam", "inappropriate", "spam", "abuse", "other"] as const;

const reasonTone = (reason: string): "rose" | "amber" | "gray" => {
  if (reason === "scam" || reason === "abuse") return "rose";
  if (reason === "spam" || reason === "inappropriate") return "amber";
  return "gray";
};

const STATUS_TABS: readonly ReportStatus[] = ["open", "resolved", "dismissed"];

const TYPE_TABS: readonly (ReportTargetType | "all")[] = [
  "all",
  "job",
  "company",
  "company_member",
];

const ReportsQueue = () => {
  const t = useTranslations("Admin.moderation.reports");
  const format = useFormatter();
  const reasonLabel = (reason: string) => {
    const known = REASONS.find((code) => code === reason);
    return known ? t(`reason.${known}`) : reason;
  };
  const [status, setStatus] = useState<ReportStatus>("open");
  const [type, setType] = useState<ReportTargetType | "all">("all");
  const [page, setPage] = useState(1);
  useEffect(() => setPage(1), [status, type]);
  const { reports, pagination, isLoading, isError, mutate } = useAdminReports(
    status,
    type === "all" ? undefined : type,
    page,
  );
  const { counts, total: openTotal, mutate: mutateCounts } = useReportCounts();
  // A type with no open reports is absent from the table, so once the table
  // has arrived a missing key is a real zero. Before that it is unknown.
  const openOn = (target: ReportTargetType) =>
    counts ? (counts[target] ?? 0) : "-";
  const { userProfile } = useUserProfile();
  const { showToast } = useToaster();
  const [busyId, setBusyId] = useState<string | null>(null);

  const act = async (id: string, next: "resolved" | "dismissed") => {
    setBusyId(id);
    try {
      await resolveAdminReport(id, next);
      showToast({
        type: "success",
        title:
          next === "resolved" ? t("resolvedToast") : t("dismissedToast"),
      });
      await Promise.all([mutate(), mutateCounts()]);
    } catch {
      showToast({ type: "error", title: t("updateFailed") });
    } finally {
      setBusyId(null);
    }
  };

  // Removing a reported member is the action this queue exists for - the
  // moderation endpoint had zero callers, leaving resolve/dismiss as the
  // only buttons and the report a dead end (R3 #25).
  const removeReportedMember = async (r: AdminReport) => {
    if (!r.member) return;
    const confirmed = window.confirm(
      t("confirmRemove", { name: r.member.name || t("thisMember") }),
    );
    if (!confirmed) return;
    setBusyId(r.id);
    try {
      await adminRemoveCompanyMember(r.target_id, r.member.id);
      await resolveAdminReport(r.id, "resolved");
      showToast({ type: "success", title: t("removed") });
      await Promise.all([mutate(), mutateCounts()]);
    } catch (err) {
      showToast({
        type: "error",
        title: t("removeFailed"),
        description: err instanceof Error ? err.message : undefined,
      });
    } finally {
      setBusyId(null);
    }
  };

  const rowActions = (r: AdminReport): KebabAction[] => [
    ...(r.target_type === "company_member" && r.member && r.status === "open"
      ? [
          {
            label: t("removeFromCompany"),
            icon: HiOutlineXMark,
            danger: true,
            onClick: () => removeReportedMember(r),
            disabled: busyId === r.id,
          } satisfies KebabAction,
        ]
      : []),
    {
      label: t("resolve"),
      icon: HiOutlineCheck,
      onClick: () => act(r.id, "resolved"),
      disabled: busyId === r.id,
    },
    {
      label: t("dismiss"),
      icon: HiOutlineXMark,
      onClick: () => act(r.id, "dismissed"),
      disabled: busyId === r.id,
    },
  ];

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <AdminPageHeader
        title={t("title")}
        description={t("description")}
      />

      <AdminStatRow>
        <AdminStatCard
          icon={HiOutlineFlag}
          label={t("openReports")}
          value={openTotal ?? "-"}
          tone="rose"
        />
        <AdminStatCard
          icon={HiOutlineBriefcase}
          label={t("onJobs")}
          value={openOn("job")}
          tone="amber"
        />
        <AdminStatCard
          icon={HiOutlineBuildingOffice2}
          label={t("onCompanies")}
          value={openOn("company")}
          tone="indigo"
        />
        <AdminStatCard
          icon={HiOutlineUsers}
          label={t("onMembers")}
          value={openOn("company_member")}
          tone="gray"
        />
      </AdminStatRow>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <div
          className="inline-flex rounded-xl border border-gray-200 bg-white p-1"
          role="tablist"
          aria-label={t("statusLabel")}
        >
          {STATUS_TABS.map((value) => {
            const active = status === value;
            return (
              <button
                key={value}
                role="tab"
                aria-selected={active}
                onClick={() => setStatus(value)}
                className={clsx(
                  "px-3.5 py-1.5 rounded-lg text-sm font-semibold transition-colors",
                  active
                    ? "bg-primary text-white"
                    : "text-gray-600 hover:bg-gray-50",
                )}
              >
                {t(`statusTabs.${value}`)}
                {value === "open" && openTotal !== undefined && openTotal > 0 && (
                  <span
                    className={clsx(
                      "ml-1.5 inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full text-[0.6875rem] font-bold",
                      active ? "bg-white/20 text-white" : "bg-rose-100 text-rose-700",
                    )}
                  >
                    {openTotal}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div
          className="inline-flex rounded-xl border border-gray-200 bg-white p-1"
          role="tablist"
          aria-label={t("typeLabel")}
        >
          {TYPE_TABS.map((value) => {
            const active = type === value;
            return (
              <button
                key={value}
                role="tab"
                aria-selected={active}
                onClick={() => setType(value)}
                className={clsx(
                  "px-3 py-1.5 rounded-lg text-sm font-medium transition-colors",
                  active ? "bg-gray-900 text-white" : "text-gray-600 hover:bg-gray-50",
                )}
              >
                {t(`typeTabs.${value}`)}
              </button>
            );
          })}
        </div>
      </div>

      <AdminTablePanel>
        <AdminTable>
          <AdminTableHead>
            <AdminTableTh>{t("columns.target")}</AdminTableTh>
            <AdminTableTh>{t("columns.reason")}</AdminTableTh>
            <AdminTableTh>{t("columns.reporter")}</AdminTableTh>
            <AdminTableTh>{t("columns.reported")}</AdminTableTh>
            <AdminTableTh align="right">
              {status === "open" ? t("columns.actions") : t("columns.status")}
            </AdminTableTh>
          </AdminTableHead>
          <AdminTableBody>
            {isLoading
              ? Array.from({ length: 5 }).map((_, i) => (
                  <AdminRowSkeleton key={i} columns={5} />
                ))
              : reports.map((r) => (
                  <AdminTableRow key={r.id}>
                    <AdminTableTd className="font-semibold text-gray-900">
                      <div className="flex flex-col gap-0.5">
                        {r.target_href &&
                        canSeeAdminSurface(
                          userProfile,
                          r.target_href.startsWith("/admin/jobs")
                            ? "/admin/jobs"
                            : "/admin/companies",
                        ) ? (
                          <Link
                            href={r.target_href}
                            className="hover:text-primary"
                          >
                            {r.target_label}
                          </Link>
                        ) : (
                          // Moderators can act on the report but cannot open
                          // the review surface behind it - a link that 403s
                          // is worse than plain text.
                          <span>{r.target_label}</span>
                        )}
                        <span className="text-[0.6875rem] font-medium text-gray-400">
                          {t(`targetType.${r.target_type}`)}
                        </span>
                      </div>
                    </AdminTableTd>
                    <AdminTableTd>
                      <div className="flex flex-col gap-1">
                        <StatusPill tone={reasonTone(r.reason)}>
                          {reasonLabel(r.reason)}
                        </StatusPill>
                        {r.details && (
                          <span
                            className="text-[0.6875rem] text-gray-500 max-w-xs truncate"
                            title={r.details}
                          >
                            {r.details}
                          </span>
                        )}
                      </div>
                    </AdminTableTd>
                    <AdminTableTd className="text-gray-600">
                      {r.reporter ? (
                        <div className="flex flex-col">
                          {r.reporter.name && (
                            <span className="text-gray-800">
                              {r.reporter.name}
                            </span>
                          )}
                          <span className="text-[0.6875rem] text-gray-400">
                            {r.reporter.email || "-"}
                          </span>
                        </div>
                      ) : (
                        <span className="text-gray-400 italic">{t("anonymous")}</span>
                      )}
                    </AdminTableTd>
                    <AdminTableTd className="text-gray-600 tabular-nums">
                      {localizedDay(format.dateTime, r.createdAt) || "-"}
                    </AdminTableTd>
                    <AdminTableTd align="right">
                      {status === "open" ? (
                        <KebabMenu actions={rowActions(r)} />
                      ) : (
                        <StatusPill
                          tone={status === "resolved" ? "emerald" : "gray"}
                        >
                          {status === "resolved"
                            ? t("rowResolved")
                            : t("rowDismissed")}
                        </StatusPill>
                      )}
                    </AdminTableTd>
                  </AdminTableRow>
                ))}
          </AdminTableBody>
        </AdminTable>
        {!isLoading && isError && (
          <AdminLoadError what={t("what")} onRetry={() => mutate()} />
        )}
        {!isLoading && !isError && reports.length === 0 && (
          <AdminEmptyState
            title={t(`emptyTitle.${status}`)}
            description={
              status === "open" ? t("emptyOpenBody") : t("emptyBody")
            }
            icon={HiOutlineFlag}
          />
        )}
        <AdminPagination pagination={pagination} onPage={setPage} />
      </AdminTablePanel>
    </div>
  );
};

export default ReportsQueue;
