"use client";

import { useEffect, useState } from "react";
import { useConfirmCopy } from "./confirmCopy";
import { useSearchParams } from "next/navigation";
import { useFormatter, useTranslations } from "next-intl";
import {
  HiOutlineBriefcase,
  HiOutlineClock,
  HiOutlineCheckCircle,
  HiOutlineXCircle,
  HiOutlineEye,
  HiOutlineCheck,
  HiOutlineXMark,
  HiOutlineExclamationTriangle,
} from "react-icons/hi2";
import {
  useAdminJobCounts,
  useAdminJobQueue,
  approveAdminJob,
  rejectAdminJob,
  unpublishAdminJob,
  type AdminJob,
  type AdminJobStatus,
} from "@/hooks/useAdminJobQueue";
import { useToaster } from "@/components/ui/Toaster";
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
  AdminClampedTitle,
  StatusPill,
  AdminStatCard,
  AdminStatRow,
  AdminFilterTabs,
  AdminPagination,
  AdminLoadError,
} from "./AdminTablePanel";
import KebabMenu, { type KebabAction } from "./KebabMenu";
import DetailDrawer from "./DetailDrawer";
import AdminJobDetail from "./AdminJobDetail";
import ConfirmDialog from "./ConfirmDialog";
import ScrapeJobsButton from "./ScrapeJobsButton";
import ExternalJobsTable from "./ExternalJobsTable";
import { scamSignalLabel } from "./scamSignals";
import { localizedDay } from "@/lib/date-utils";

/**
 * "External" is not a moderation state, which is why it is a view rather than
 * another value of the approval filter. Scraped listings are ingested already
 * approved and stay out of the review queue's scope entirely, so they need
 * their own table, their own endpoint and their own actions, not a fourth
 * status on a queue that is about deciding things.
 */
type JobView = AdminJobStatus | "all" | "external";

const FILTERS: readonly JobView[] = [
  "all",
  "pending",
  "approved",
  "rejected",
  "external",
];

const STATUS_TONE: Record<AdminJobStatus, "amber" | "emerald" | "rose"> = {
  pending: "amber",
  approved: "emerald",
  rejected: "rose",
};



/**
 * Job moderation, one page for every listing, with standing as a filter
 * rather than separate routes. Details and review actions open in a drawer.
 * Scraped listings appear only when moderation touched them (a report takedown makes one pending); admins otherwise moderate Vetriconn posts.
 */
const JobsTable = () => {
  const t = useTranslations("Admin.moderation.jobs");
  const tSignal = useTranslations("Admin.moderation.scamSignal");
  const confirm = useConfirmCopy();
  const format = useFormatter();
  const searchParams = useSearchParams();
  const [view, setView] = useState<JobView>("all");
  const [page, setPage] = useState(1);

  const isExternal = view === "external";
  // Clamped so the queue key stays stable; `enabled` is what stops it firing.
  const status: AdminJobStatus | "all" = isExternal ? "all" : view;

  const { jobs, pagination, isLoading, isError, mutate } = useAdminJobQueue(
    status,
    page,
    20,
    !isExternal,
  );
  const { counts, mutate: mutateCounts } = useAdminJobCounts();
  const { showToast } = useToaster();

  const [drawerId, setDrawerId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [rejecting, setRejecting] = useState<AdminJob | null>(null);
  const [unpublishing, setUnpublishing] = useState<AdminJob | null>(null);
  const [dialogBusy, setDialogBusy] = useState(false);

  // Deep link: /admin/jobs?job=<id> opens that job's drawer, so notification
  // and dashboard links still land on the subject now that details live here.
  useEffect(() => {
    const deepLink = searchParams.get("job");
    if (deepLink) setDrawerId(deepLink);
  }, [searchParams]);

  const refresh = () => {
    mutate();
    mutateCounts();
  };

  const handleApprove = async (job: AdminJob) => {
    setBusyId(job.id);
    try {
      await approveAdminJob(job.id, job.version);
      showToast({ type: "success", title: t("approved") });
      refresh();
    } catch (err) {
      showToast({
        type: "error",
        title: t("approveFailed"),
        description: err instanceof Error ? err.message : undefined,
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleReject = async (reason?: string) => {
    if (!rejecting || !reason?.trim()) return;
    setDialogBusy(true);
    try {
      await rejectAdminJob(rejecting.id, reason.trim(), rejecting.version);
      showToast({ type: "success", title: t("rejected") });
      setRejecting(null);
      refresh();
    } catch (err) {
      showToast({
        type: "error",
        title: t("rejectFailed"),
        description: err instanceof Error ? err.message : undefined,
      });
    } finally {
      setDialogBusy(false);
    }
  };

  const handleUnpublish = async (reason?: string) => {
    if (!unpublishing || !reason?.trim()) return;
    setDialogBusy(true);
    try {
      await unpublishAdminJob(unpublishing.id, reason.trim(), unpublishing.version);
      showToast({ type: "success", title: t("unpublished") });
      setUnpublishing(null);
      refresh();
    } catch (err) {
      showToast({
        type: "error",
        title: t("unpublishFailed"),
        description: err instanceof Error ? err.message : undefined,
      });
    } finally {
      setDialogBusy(false);
    }
  };

  const rowActions = (job: AdminJob): KebabAction[] => {
    const actions: KebabAction[] = [
      {
        label: t("viewDetails"),
        icon: HiOutlineEye,
        onClick: () => setDrawerId(job.id),
      },
    ];
    if (job.status === "pending") {
      actions.push({
        label: t("approve"),
        icon: HiOutlineCheck,
        onClick: () => handleApprove(job),
        disabled: busyId === job.id,
      });
      actions.push({
        label: t("reject"),
        icon: HiOutlineXMark,
        danger: true,
        onClick: () => setRejecting(job),
      });
    } else if (job.status === "approved") {
      actions.push({
        label: t("unpublish"),
        icon: HiOutlineXCircle,
        danger: true,
        onClick: () => setUnpublishing(job),
      });
    } else if (job.status === "rejected") {
      actions.push({
        label: t("approve"),
        icon: HiOutlineCheck,
        onClick: () => handleApprove(job),
        disabled: busyId === job.id,
      });
    }
    return actions;
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <AdminPageHeader
        title={t("title")}
        description={t("description")}
        actions={<ScrapeJobsButton />}
      />

      {!isExternal && (
      <AdminStatRow>
        <AdminStatCard
          icon={HiOutlineClock}
          label={t("stats.pending")}
          value={counts?.pending ?? "-"}
          tone="amber"
        />
        <AdminStatCard
          icon={HiOutlineCheckCircle}
          label={t("stats.approved")}
          value={counts?.approved ?? "-"}
          tone="emerald"
        />
        <AdminStatCard
          icon={HiOutlineXCircle}
          label={t("stats.rejected")}
          value={counts?.rejected ?? "-"}
          tone="rose"
        />
        <AdminStatCard
          icon={HiOutlineBriefcase}
          label={t("stats.total")}
          value={counts?.total ?? "-"}
          tone="indigo"
        />
      </AdminStatRow>
      )}

      {/* Status filter */}
      <AdminFilterTabs
        label={t("tabsLabel")}
        value={view}
        onChange={(next) => {
          setView(next);
          setPage(1);
        }}
        tabs={FILTERS.map((value) => ({
          value,
          label: t(`tabs.${value}`),
          // No badge on External: these counts come from the moderation
          // endpoint, whose scope deliberately excludes scraped listings, so
          // any number here would be describing a different set of rows.
          count:
            value === "external"
              ? undefined
              : value === "all"
                ? counts?.total
                : counts?.[value],
        }))}
      />

      {isExternal ? (
        <ExternalJobsTable />
      ) : (
        <>
        <AdminTablePanel>
          <AdminTable>
            <AdminTableHead>
              <AdminTableTh>{t("columns.role")}</AdminTableTh>
              <AdminTableTh>{t("columns.company")}</AdminTableTh>
              <AdminTableTh>{t("columns.location")}</AdminTableTh>
              <AdminTableTh>{t("columns.status")}</AdminTableTh>
              <AdminTableTh>{t("columns.submitted")}</AdminTableTh>
              <AdminTableTh align="right">
                {t("columns.actions")}
              </AdminTableTh>
            </AdminTableHead>
            <AdminTableBody>
              {isLoading
                ? Array.from({ length: 5 }).map((_, i) => (
                    <AdminRowSkeleton key={i} columns={6} />
                  ))
                : jobs.map((job) => (
                    <AdminTableRow key={job.id} onOpen={() => setDrawerId(job.id)}>
                      <AdminTableTd className="font-semibold text-gray-900">
                        <div className="flex items-center gap-2">
                          {/* min-w-0 lets the button shrink to the clamped
                              title inside it; a flex child otherwise refuses
                              to be narrower than its longest word. */}
                          <button
                            onClick={() => setDrawerId(job.id)}
                            className="min-w-0 text-left hover:text-primary"
                          >
                            <AdminClampedTitle>{job.role}</AdminClampedTitle>
                          </button>
                          {!!job.scam_flags?.length && (
                            // shrink-0: beside a long role the warning was
                            // the first thing the row squeezed.
                            <span
                              title={t("scamSignals", {
                                signals: job.scam_flags
                                  .map((flag) => scamSignalLabel(tSignal, flag, flag))
                                  .join(", "),
                              })}
                              className="shrink-0 inline-flex items-center text-amber-500"
                            >
                              <HiOutlineExclamationTriangle className="w-4 h-4" />
                            </span>
                          )}
                        </div>
                      </AdminTableTd>
                      <AdminTableTd className="text-gray-600">
                        {job.company_name || "-"}
                      </AdminTableTd>
                      <AdminTableTd className="text-gray-600">
                        {job.location || "-"}
                      </AdminTableTd>
                      <AdminTableTd>
                        <StatusPill tone={STATUS_TONE[job.status]}>
                          {t(`status.${job.status}`)}
                        </StatusPill>
                      </AdminTableTd>
                      <AdminTableTd className="text-gray-600 tabular-nums">
                        {localizedDay(format.dateTime, job.submittedAt) || "-"}
                      </AdminTableTd>
                      <AdminTableTd align="right">
                        <KebabMenu actions={rowActions(job)} />
                      </AdminTableTd>
                    </AdminTableRow>
                  ))}
            </AdminTableBody>
          </AdminTable>

          {!isLoading && isError && (
            <AdminLoadError what={t("what")} onRetry={() => mutate()} />
          )}
          {!isLoading && !isError && jobs.length === 0 && (
            <AdminEmptyState
              title={t("emptyTitle")}
              description={
                status === "all"
                  ? t("emptyAll")
                  : t(`emptyByStatus.${status}`)
              }
              icon={HiOutlineBriefcase}
            />
          )}

          <AdminPagination pagination={pagination} onPage={setPage} />
        </AdminTablePanel>
        </>
      )}

      <DetailDrawer
        open={!!drawerId}
        title={t("drawerTitle")}
        onClose={() => setDrawerId(null)}
      >
        {drawerId && <AdminJobDetail jobId={drawerId} onChanged={refresh} />}
      </DetailDrawer>

      <ConfirmDialog
        {...confirm.rejectJob}
        open={!!rejecting}
        subject={rejecting?.role}
        busy={dialogBusy}
        onClose={() => (dialogBusy ? null : setRejecting(null))}
        onConfirm={handleReject}
      />

      <ConfirmDialog
        {...confirm.unpublishJob}
        open={!!unpublishing}
        subject={unpublishing?.role}
        busy={dialogBusy}
        onClose={() => (dialogBusy ? null : setUnpublishing(null))}
        onConfirm={handleUnpublish}
      />
    </div>
  );
};

export default JobsTable;
