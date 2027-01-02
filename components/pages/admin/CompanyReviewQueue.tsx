"use client";

import { useEffect, useState } from "react";
import { localizedCompanyIndustryLabel } from "@/lib/company-fields";
import { useFormatter, useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";
import {
  HiOutlineBuildingOffice2,
  HiOutlineClock,
  HiOutlineCheckCircle,
  HiOutlinePauseCircle,
  HiOutlinePlayCircle,
  HiOutlineEye,
  HiOutlineCheck,
  HiOutlineXMark,
} from "react-icons/hi2";
import {
  adminApproveCompany,
  adminRejectCompany,
  type Company,
  type CompanyStatus,
} from "@/lib/api/companies";
import {
  useAdminCompanyCounts, useAdminCompanies } from "@/hooks/useCompanies";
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
  StatusPill,
  AdminStatCard,
  AdminStatRow,
  AdminFilterTabs,
  AdminPagination,
  AdminLoadError,
} from "./AdminTablePanel";
import KebabMenu, { type KebabAction } from "./KebabMenu";
import DetailDrawer from "./DetailDrawer";
import CompanyDetail from "./CompanyDetail";
import StepUpDialog, { type StepUpCreds } from "./StepUpDialog";
import { stepUpRefusal as refusalFor, type StepUpRefusal } from "./StepUpFields";
import { applyCompanyStanding } from "./companyStanding";
import ConfirmDialog from "./ConfirmDialog";
import { useConfirmCopy } from "./confirmCopy";
import { localizedDay } from "@/lib/date-utils";

const FILTERS: readonly (CompanyStatus | "all")[] = [
  "all",
  "pending",
  "approved",
  "rejected",
  "suspended",
];

const STATUS_TONE: Record<CompanyStatus, "amber" | "emerald" | "rose" | "gray"> =
  {
    pending: "amber",
    approved: "emerald",
    rejected: "rose",
    suspended: "gray",
  };

const CompanyReviewQueue = () => {
  const t = useTranslations("Admin.moderation.companies");
  const tVocabulary = useTranslations("App.companies.vocabulary");
  const confirm = useConfirmCopy();
  const format = useFormatter();
  const searchParams = useSearchParams();
  // One page for every company; standing is a filter, not a separate route.
  const [status, setStatus] = useState<CompanyStatus | "all">("all");
  const [page, setPage] = useState(1);

  const { companies, pagination, isLoading, isError, mutate } = useAdminCompanies(
    status,
    page,
  );
  const { counts, mutate: mutateCounts } = useAdminCompanyCounts();
  const { showToast } = useToaster();

  const [busyId, setBusyId] = useState<string | null>(null);
  const [drawerId, setDrawerId] = useState<string | null>(null);
  const [rejecting, setRejecting] = useState<Company | null>(null);
  const [rejectBusy, setRejectBusy] = useState(false);
  const [stepUp, setStepUp] = useState<{
    company: Company;
    action: "suspend" | "reinstate";
  } | null>(null);
  const [stepUpBusy, setStepUpBusy] = useState(false);
  /** Why the last attempt in the open dialog was refused, shown inside it. */
  const [stepUpRefusal, setStepUpRefusal] = useState<StepUpRefusal | null>(
    null,
  );

  // Deep link: /admin/companies?company=<id> opens that company's drawer.
  useEffect(() => {
    const deepLink = searchParams.get("company");
    if (deepLink) setDrawerId(deepLink);
  }, [searchParams]);

  const refresh = () => {
    mutate();
    mutateCounts();
  };

  const handleApprove = async (company: Company) => {
    setBusyId(company._id);
    try {
      await adminApproveCompany(company._id);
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
    setRejectBusy(true);
    try {
      await adminRejectCompany(rejecting._id, reason.trim());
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
      setRejectBusy(false);
    }
  };

  const closeStepUp = () => {
    if (stepUpBusy) return;
    setStepUp(null);
    setStepUpRefusal(null);
  };

  const handleStepUpConfirm = async (creds: StepUpCreds) => {
    if (!stepUp) return;
    const { company, action } = stepUp;
    setStepUpBusy(true);
    setStepUpRefusal(null);
    try {
      await applyCompanyStanding(company._id, action, creds);
      showToast({
        type: "success",
        title: action === "suspend" ? t("suspended") : t("reinstated"),
      });
      setStepUp(null);
      refresh();
    } catch (caught) {
      // In the dialog, beside the fields, and the dialog stays open: the
      // usual cause is a mistyped password or a code that was already used,
      // and the admin's reason is still typed.
      setStepUpRefusal(refusalFor(caught, t("standingFailed")));
    } finally {
      setStepUpBusy(false);
    }
  };

  const rowActions = (company: Company): KebabAction[] => {
    const actions: KebabAction[] = [
      {
        label: t("viewDetails"),
        icon: HiOutlineEye,
        onClick: () => setDrawerId(company._id),
      },
    ];
    if (company.status === "pending") {
      actions.push({
        label: t("approve"),
        icon: HiOutlineCheck,
        onClick: () => handleApprove(company),
        disabled: busyId === company._id,
      });
      actions.push({
        label: t("reject"),
        icon: HiOutlineXMark,
        danger: true,
        onClick: () => setRejecting(company),
      });
    } else if (company.status === "approved") {
      actions.push({
        label: t("suspend"),
        icon: HiOutlinePauseCircle,
        danger: true,
        onClick: () => setStepUp({ company, action: "suspend" }),
      });
    } else if (company.status === "suspended") {
      actions.push({
        label: t("reinstate"),
        icon: HiOutlinePlayCircle,
        onClick: () => setStepUp({ company, action: "reinstate" }),
      });
    }
    return actions;
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <AdminPageHeader
        title={t("title")}
        description={t("description")}
      />

      {/* Summary cards */}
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
          icon={HiOutlinePauseCircle}
          label={t("stats.suspended")}
          value={counts?.suspended ?? "-"}
          tone="gray"
        />
        <AdminStatCard
          icon={HiOutlineBuildingOffice2}
          label={t("stats.total")}
          value={counts?.total ?? "-"}
          tone="indigo"
        />
      </AdminStatRow>

      {/* Status filter */}
      <AdminFilterTabs
        label={t("tabsLabel")}
        value={status}
        onChange={(next) => {
          setStatus(next);
          setPage(1);
        }}
        tabs={FILTERS.map((value) => ({
          value,
          label: t(`tabs.${value}`),
          count: value === "all" ? counts?.total : counts?.[value],
        }))}
      />

      <AdminTablePanel>
        <AdminTable>
          <AdminTableHead>
            <AdminTableTh>{t("columns.company")}</AdminTableTh>
            <AdminTableTh>{t("columns.industry")}</AdminTableTh>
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
              : companies.map((company) => (
                  <AdminTableRow key={company._id} onOpen={() => setDrawerId(company._id)}>
                    <AdminTableTd className="font-semibold text-gray-900">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-lg bg-gray-100 flex items-center justify-center overflow-hidden shrink-0">
                          {company.logo_url ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={company.logo_url}
                              alt={company.name}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <HiOutlineBuildingOffice2 className="w-5 h-5 text-gray-400" />
                          )}
                        </div>
                        <button
                          onClick={() => setDrawerId(company._id)}
                          className="text-left hover:text-primary"
                        >
                          {company.name}
                        </button>
                      </div>
                    </AdminTableTd>
                    <AdminTableTd className="text-gray-600">
                      {localizedCompanyIndustryLabel(tVocabulary, company.industry) ||
                        "-"}
                    </AdminTableTd>
                    <AdminTableTd className="text-gray-600">
                      {[company.city, company.country]
                        .filter(Boolean)
                        .join(", ") || "-"}
                    </AdminTableTd>
                    <AdminTableTd>
                      <StatusPill tone={STATUS_TONE[company.status]}>
                        {t(`status.${company.status}`)}
                      </StatusPill>
                    </AdminTableTd>
                    <AdminTableTd className="text-gray-600 tabular-nums">
                      {localizedDay(format.dateTime, company.createdAt) || "-"}
                    </AdminTableTd>
                    <AdminTableTd align="right">
                      <KebabMenu actions={rowActions(company)} />
                    </AdminTableTd>
                  </AdminTableRow>
                ))}
          </AdminTableBody>
        </AdminTable>

        {!isLoading && isError && (
          <AdminLoadError what={t("what")} onRetry={() => mutate()} />
        )}
        {!isLoading && !isError && companies.length === 0 && (
          <AdminEmptyState
            title={t("emptyTitle")}
            description={
              status === "all" ? t("emptyAll") : t(`emptyByStatus.${status}`)
            }
            icon={HiOutlineBuildingOffice2}
          />
        )}

        <AdminPagination pagination={pagination} onPage={setPage} />
      </AdminTablePanel>

      {/* Detail drawer */}
      <DetailDrawer
        open={!!drawerId}
        title={t("drawerTitle")}
        onClose={() => setDrawerId(null)}
      >
        {drawerId && <CompanyDetail companyId={drawerId} onChanged={refresh} />}
      </DetailDrawer>

      {/* Reject dialog */}
      <ConfirmDialog
        {...confirm.rejectCompany}
        open={!!rejecting}
        subject={rejecting?.name}
        busy={rejectBusy}
        onClose={() => (rejectBusy ? null : setRejecting(null))}
        onConfirm={handleReject}
      />

      {/* Suspend / reinstate step-up */}
      {stepUp && (
        <StepUpDialog
          open
          title={
            stepUp.action === "suspend"
              ? t("suspendTitle")
              : t("reinstateTitle")
          }
          description={
            stepUp.action === "suspend"
              ? t("suspendDescription", { name: stepUp.company.name })
              : t("reinstateDescription", { name: stepUp.company.name })
          }
          confirmLabel={
            stepUp.action === "suspend" ? t("suspend") : t("reinstate")
          }
          // Every action behind a step-up prompt is high risk by
          // definition, including the reversals. Reinstating used to record
          // nothing, so the trail could say why an account was suspended and
          // never why it was let back in.
          requireReason
          danger={stepUp.action === "suspend"}
          busy={stepUpBusy}
          error={stepUpRefusal}
          onClose={closeStepUp}
          onConfirm={handleStepUpConfirm}
        />
      )}
    </div>
  );
};

export default CompanyReviewQueue;
