"use client";

import { useEffect, useState } from "react";
import { companyIndustryLabel } from "@/lib/company-fields";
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
import type { StepUpRefusal } from "./StepUpFields";
import { applyCompanyStanding, companyStandingError } from "./companyStanding";
import ConfirmDialog from "./ConfirmDialog";
import { REJECT_COMPANY_CONFIRM } from "./confirmCopy";
import { formatDate } from "@/lib/date-utils";

const FILTERS: { value: CompanyStatus | "all"; label: string }[] = [
  { value: "all", label: "All" },
  { value: "pending", label: "Pending" },
  { value: "approved", label: "Approved" },
  { value: "rejected", label: "Rejected" },
  { value: "suspended", label: "Suspended" },
];

const STATUS_TONE: Record<CompanyStatus, "amber" | "emerald" | "rose" | "gray"> =
  {
    pending: "amber",
    approved: "emerald",
    rejected: "rose",
    suspended: "gray",
  };

const CompanyReviewQueue = () => {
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
      showToast({ type: "success", title: "Company approved" });
      refresh();
    } catch (err) {
      showToast({
        type: "error",
        title: "Couldn't approve company",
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
      showToast({ type: "success", title: "Company rejected" });
      setRejecting(null);
      refresh();
    } catch (err) {
      showToast({
        type: "error",
        title: "Couldn't reject company",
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
        title: action === "suspend" ? "Company suspended" : "Company reinstated",
      });
      setStepUp(null);
      refresh();
    } catch (caught) {
      // In the dialog, beside the fields, and the dialog stays open: the
      // usual cause is a mistyped password or a code that was already used,
      // and the admin's reason is still typed.
      setStepUpRefusal(companyStandingError(caught));
    } finally {
      setStepUpBusy(false);
    }
  };

  const rowActions = (company: Company): KebabAction[] => {
    const actions: KebabAction[] = [
      {
        label: "View details",
        icon: HiOutlineEye,
        onClick: () => setDrawerId(company._id),
      },
    ];
    if (company.status === "pending") {
      actions.push({
        label: "Approve",
        icon: HiOutlineCheck,
        onClick: () => handleApprove(company),
        disabled: busyId === company._id,
      });
      actions.push({
        label: "Reject",
        icon: HiOutlineXMark,
        danger: true,
        onClick: () => setRejecting(company),
      });
    } else if (company.status === "approved") {
      actions.push({
        label: "Suspend",
        icon: HiOutlinePauseCircle,
        danger: true,
        onClick: () => setStepUp({ company, action: "suspend" }),
      });
    } else if (company.status === "suspended") {
      actions.push({
        label: "Reinstate",
        icon: HiOutlinePlayCircle,
        onClick: () => setStepUp({ company, action: "reinstate" }),
      });
    }
    return actions;
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <AdminPageHeader
        title="Companies"
        description="Vet company applications and manage organisations that post jobs"
      />

      {/* Summary cards */}
      <AdminStatRow>
        <AdminStatCard
          icon={HiOutlineClock}
          label="Pending"
          value={counts?.pending ?? "-"}
          tone="amber"
        />
        <AdminStatCard
          icon={HiOutlineCheckCircle}
          label="Approved"
          value={counts?.approved ?? "-"}
          tone="emerald"
        />
        <AdminStatCard
          icon={HiOutlinePauseCircle}
          label="Suspended"
          value={counts?.suspended ?? "-"}
          tone="gray"
        />
        <AdminStatCard
          icon={HiOutlineBuildingOffice2}
          label="Total"
          value={counts?.total ?? "-"}
          tone="indigo"
        />
      </AdminStatRow>

      {/* Status filter */}
      <AdminFilterTabs
        label="Company status"
        value={status}
        onChange={(next) => {
          setStatus(next);
          setPage(1);
        }}
        tabs={FILTERS.map((f) => ({
          ...f,
          count: f.value === "all" ? counts?.total : counts?.[f.value],
        }))}
      />

      <AdminTablePanel>
        <AdminTable>
          <AdminTableHead>
            <AdminTableTh>Company</AdminTableTh>
            <AdminTableTh>Industry</AdminTableTh>
            <AdminTableTh>Location</AdminTableTh>
            <AdminTableTh>Status</AdminTableTh>
            <AdminTableTh>Submitted</AdminTableTh>
            <AdminTableTh align="right">Actions</AdminTableTh>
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
                      {companyIndustryLabel(company.industry) || "-"}
                    </AdminTableTd>
                    <AdminTableTd className="text-gray-600">
                      {[company.city, company.country]
                        .filter(Boolean)
                        .join(", ") || "-"}
                    </AdminTableTd>
                    <AdminTableTd>
                      <StatusPill tone={STATUS_TONE[company.status]}>
                        {company.status}
                      </StatusPill>
                    </AdminTableTd>
                    <AdminTableTd className="text-gray-600 tabular-nums">
                      {formatDate(company.createdAt)}
                    </AdminTableTd>
                    <AdminTableTd align="right">
                      <KebabMenu actions={rowActions(company)} />
                    </AdminTableTd>
                  </AdminTableRow>
                ))}
          </AdminTableBody>
        </AdminTable>

        {!isLoading && isError && (
          <AdminLoadError what="companies" onRetry={() => mutate()} />
        )}
        {!isLoading && !isError && companies.length === 0 && (
          <AdminEmptyState
            title="No companies"
            description={
              status === "all"
                ? "No companies have applied yet."
                : `No ${status} companies.`
            }
            icon={HiOutlineBuildingOffice2}
          />
        )}

        <AdminPagination pagination={pagination} onPage={setPage} />
      </AdminTablePanel>

      {/* Detail drawer */}
      <DetailDrawer
        open={!!drawerId}
        title="Company details"
        onClose={() => setDrawerId(null)}
      >
        {drawerId && <CompanyDetail companyId={drawerId} onChanged={refresh} />}
      </DetailDrawer>

      {/* Reject dialog */}
      <ConfirmDialog
        {...REJECT_COMPANY_CONFIRM}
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
              ? "Suspend this company?"
              : "Reinstate this company?"
          }
          description={
            stepUp.action === "suspend"
              ? `${stepUp.company.name} will stop being able to post jobs.`
              : `${stepUp.company.name} can post jobs again.`
          }
          confirmLabel={stepUp.action === "suspend" ? "Suspend" : "Reinstate"}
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
