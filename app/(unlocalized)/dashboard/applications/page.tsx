"use client";

import { useState, useMemo } from "react";
import type { ApplicationItem } from "@/types/api";
import { ListLoadError } from "@/components/ui/ListLoadError";
import Link from "next/link";
import { useRouter } from "next/navigation";
import useSWR from "swr";
import { useFormatter, useTranslations } from "next-intl";
import { getReceivedApplications, updateApplicationStatus } from "@/lib/api";
import { isApiStatus } from "@/lib/api/client";
import { useToaster } from "@/components/ui/Toaster";
import { AuthGuard } from "@/components/auth/AuthGuard";
import {
  HiOutlineUserGroup,
  HiOutlineBriefcase,
  HiOutlineCalendar,
  HiOutlineDocumentArrowDown,
  HiOutlineMagnifyingGlass,
  HiOutlineUser,
  HiOutlineCheck,
  HiOutlineXMark,
  HiOutlineEye,
  HiOutlineFlag,
} from "react-icons/hi2";
import { localizedDay } from "@/lib/date-utils";
import { CustomDropdown } from "@/components/ui/CustomDropdown";
import { Pagination } from "@/components/ui/Pagination";
import KebabMenu, {
  type KebabAction,
} from "@/components/pages/admin/KebabMenu";
import ConfirmDialog from "@/components/pages/admin/ConfirmDialog";
import {
  availableStatuses,
  reversesDecision,
  type ApplicationDecision,
  type EmployerStatus,
} from "@/components/pages/dashboard/applications/applicationDecisions";
import { PANEL_SURFACE } from "@/components/ui/panelStyles";

type ApplicantsTranslator = ReturnType<
  typeof useTranslations<"App.hiring.applicants">
>;

/** Applicants per page. The endpoint caps at MAX_PAGE_SIZE (100). */
const APPLICATIONS_PER_PAGE = 25;

const STATUS_TONES = {
  accepted: "bg-green-50 text-green-700",
  rejected: "bg-red-50 text-red-700",
  reviewed: "bg-blue-50 text-blue-700",
  pending: "bg-yellow-50 text-yellow-700",
} as const;

function ApplicationStatusBadge({ status }: { status: string }) {
  const t = useTranslations("App.hiring.applicants.status");
  const key =
    status === "accepted" || status === "rejected" || status === "reviewed"
      ? status
      : "pending";
  return (
    <span
      className={`inline-flex px-2.5 py-0.5 rounded-full text-sm font-medium ${STATUS_TONES[key]}`}
    >
      {t(key)}
    </span>
  );
}

/**
 * The screening match score, colour-coded, with a flag when a knockout question
 * wasn't met. Ranking only — a low score or a flag never rejects anyone, so the
 * flag reads as "worth a closer look", not "disqualified".
 */
function MatchCell({ score, flagged }: { score?: number; flagged?: boolean }) {
  const t = useTranslations("App.hiring.applicants");
  if (typeof score !== "number") {
    return <span className="text-sm text-gray-500"> - </span>;
  }
  const tone =
    score >= 70
      ? "bg-green-50 text-green-700"
      : score >= 40
        ? "bg-yellow-50 text-yellow-700"
        : "bg-gray-100 text-gray-600";
  return (
    <div className="flex items-center gap-1.5">
      <span
        className={`inline-flex px-2.5 py-0.5 rounded-full text-sm font-semibold ${tone}`}
      >
        {t("percent", { value: score })}
      </span>
      {flagged && (
        <span
          title={t("flagTitle")}
          className="inline-flex items-center gap-1 rounded-full bg-red-50 px-2 py-0.5 text-sm font-medium text-red-600"
        >
          <HiOutlineFlag className="w-3.5 h-3.5 shrink-0" />
          {t("flag")}
        </span>
      )}
    </div>
  );
}

/** The populated candidate object, or undefined when not populated. */
function candidateOf(app: ApplicationItem) {
  return typeof app.user_id === "object" ? app.user_id : undefined;
}

/** The applicant's name as the list shows it, when there is one. */
function candidateNameOf(app: ApplicationItem): string | undefined {
  return candidateOf(app)?.full_name || app.full_name || undefined;
}

/** How each status reads as a menu item when it is a first decision. */
const STATUS_ACTIONS: Record<
  EmployerStatus,
  Pick<KebabAction, "icon" | "danger"> & {
    labelKey: "markReviewed" | "accept" | "reject";
  }
> = {
  reviewed: { labelKey: "markReviewed", icon: HiOutlineUser },
  accepted: { labelKey: "accept", icon: HiOutlineCheck },
  rejected: { labelKey: "reject", icon: HiOutlineXMark, danger: true },
};

/**
 * The menu for one applicant.
 *
 * Status items come from availableStatuses, so a decided application offers
 * the other decision and nothing else. "Mark as reviewed" used to be offered
 * on an accepted or rejected application too, which took back something the
 * applicant had been told. Swapping a decision is named as a change, not as a
 * fresh "Accept" or "Reject", so the menu itself says a decision exists.
 */
function rowActions(
  app: ApplicationItem,
  busy: boolean,
  onStatusChange: (app: ApplicationItem, status: EmployerStatus) => void,
  onView: () => void,
  t: ApplicantsTranslator,
): KebabAction[] {
  const actions: KebabAction[] = [
    {
      label: t("viewCandidate"),
      icon: HiOutlineEye,
      onClick: onView,
    },
  ];

  if (app.resume_url) {
    actions.push({
      label: t("downloadResume"),
      icon: HiOutlineDocumentArrowDown,
      onClick: () => {
        window.open(app.resume_url!, "_blank", "noopener,noreferrer");
      },
    });
  }

  for (const status of availableStatuses(app.status)) {
    const { labelKey, ...item } = STATUS_ACTIONS[status];
    actions.push({
      ...item,
      label: reversesDecision(app.status, status)
        ? t(status === "rejected" ? "changeToRejected" : "changeToAccepted")
        : t(labelKey),
      disabled: busy,
      onClick: () => onStatusChange(app, status),
    });
  }

  return actions;
}

/** A decision swap waiting on the employer's confirmation. */
interface PendingReversal {
  application: ApplicationItem;
  status: ApplicationDecision;
}

export default function ApplicationsPage() {
  const t = useTranslations("App.hiring.applicants");
  const format = useFormatter();
  const { showToast } = useToaster();
  const router = useRouter();
  const [busyApplicationId, setBusyApplicationId] = useState<string | null>(
    null,
  );
  const [reversal, setReversal] = useState<PendingReversal | null>(null);
  const [page, setPage] = useState(1);
  const {
    data,
    isLoading,
    error: loadError,
    mutate,
  } = useSWR(["employer-applications", page], () =>
    getReceivedApplications(page, APPLICATIONS_PER_PAGE),
  );
  // Failed first load only - see the postings page.
  const showLoadError = !!loadError && data === undefined;
  // Server-paged: the endpoint returns one page, so the filters and counters
  // below describe the page on screen, not the whole history.
  const applications = data?.applications ?? [];
  const totalPages = data?.pagination?.totalPages ?? 1;
  const totalItems = data?.pagination?.totalItems ?? applications.length;

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedStatus, setSelectedStatus] = useState<string>("all");
  const [sortBy, setSortBy] = useState<"recent" | "match">("recent");

  const filteredApplications = useMemo(() => {
    const filtered = applications.filter((app) => {
      // 1. Status Filter
      if (selectedStatus !== "all" && app.status !== selectedStatus) {
        return false;
      }

      // 2. Search Query
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase();
        const candidateName = (
          candidateOf(app)?.full_name ||
          app.full_name ||
          ""
        ).toLowerCase();
        const candidateEmail = (
          candidateOf(app)?.email ||
          app.email ||
          ""
        ).toLowerCase();
        const jobRole = (
          typeof app.job_id === "object" ? app.job_id.role : t("jobPosting")
        ).toLowerCase();
        const companyName = (
          typeof app.job_id === "object" ? app.job_id.company_name : ""
        ).toLowerCase();

        return (
          candidateName.includes(query) ||
          candidateEmail.includes(query) ||
          jobRole.includes(query) ||
          companyName.includes(query)
        );
      }

      return true;
    });

    // Ranking: "Best match" sorts by screening score (unscored applicants sink
    // to the bottom but stay listed — rank & flag, never hide). Default keeps
    // newest first.
    if (sortBy === "match") {
      return [...filtered].sort((a, b) => {
        const sa =
          typeof a.screening_score === "number" ? a.screening_score : -1;
        const sb =
          typeof b.screening_score === "number" ? b.screening_score : -1;
        return sb - sa;
      });
    }
    return filtered;
  }, [applications, searchQuery, selectedStatus, sortBy, t]);

  const counts = useMemo(() => {
    const res = {
      all: applications.length,
      pending: 0,
      reviewed: 0,
      accepted: 0,
      rejected: 0,
    };
    applications.forEach((app) => {
      if (app.status in res) {
        res[app.status as keyof typeof res]++;
      }
    });
    return res;
  }, [applications]);

  const handleStatusChange = async (
    applicationId: string,
    status: EmployerStatus,
  ) => {
    setBusyApplicationId(applicationId);
    try {
      await updateApplicationStatus(applicationId, status);
      await mutate();
      showToast({
        type: "success",
        title: t("toast.updatedTitle"),
        description: t(`toast.updatedBody.${status}`),
      });
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : t("toast.updateFallback");
      // 409: the server refused the move, for one of two reasons, and says
      // which in its own sentence. Either the application has been decided
      // and the move would take it back to pending or reviewed, or its
      // status changed between this click and the save. In both the row on
      // screen is behind (a teammate moved it, or another tab did), because
      // the menu never offers a refused move from the status it shows. So
      // reload the list, which puts the current status and its menu on
      // screen, and pass the server's sentence on as it came. The title
      // claims only what is true of both: nothing was changed.
      if (isApiStatus(err, 409)) {
        await mutate();
        showToast({
          type: "error",
          title: t("toast.notChanged"),
          description: message,
        });
      } else {
        showToast({
          type: "error",
          title: t("toast.failed"),
          description: message,
        });
      }
    } finally {
      // One slot for every row: only clear it while it is still this one's.
      setBusyApplicationId((current) =>
        current === applicationId ? null : current,
      );
    }
  };

  /**
   * A status picked from a row's menu. Swapping accepted for rejected, or the
   * reverse, stops at a confirmation first: the applicant has already been
   * told the outcome, and the change sends them another message.
   */
  const requestStatusChange = (app: ApplicationItem, status: EmployerStatus) => {
    if (reversesDecision(app.status, status)) {
      setReversal({ application: app, status });
      return;
    }
    void handleStatusChange(app._id, status);
  };

  const confirmReversal = async () => {
    if (!reversal) return;
    await handleStatusChange(reversal.application._id, reversal.status);
    setReversal((current) => (current === reversal ? null : current));
  };

  // The confirmed swap is on its way to the server. The dialog stays put
  // until it has answered: closed early, a second swap could be opened
  // behind it, and this one's answer would then close that one unasked.
  const reversalBusy =
    reversal !== null && busyApplicationId === reversal.application._id;

  const statusOptions = [
    { value: "all", label: t("filterAll", { count: counts.all }) },
    { value: "pending", label: t("filterPending", { count: counts.pending }) },
    { value: "reviewed", label: t("filterReviewed", { count: counts.reviewed }) },
    { value: "accepted", label: t("filterAccepted", { count: counts.accepted }) },
    { value: "rejected", label: t("filterRejected", { count: counts.rejected }) },
  ];

  const sortOptions = [
    { value: "recent", label: t("sortRecent") },
    { value: "match", label: t("sortMatch") },
  ];

  return (
    <AuthGuard>
      <div className="w-full">
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-gray-900 mb-1">{t("title")}</h1>
          <p className="text-gray-600">
            {t("subtitle")}
          </p>
        </div>

        {showLoadError ? (
          <ListLoadError what={t("loadErrorWhat")} onRetry={() => mutate()} />
        ) : isLoading ? (
          <div className="flex flex-col items-center justify-center py-20">
            <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary mb-4"></div>
            <p className="text-sm text-gray-600 font-medium">
              {t("loading")}
            </p>
          </div>
        ) : applications.length > 0 ? (
          <div className="space-y-6">
            {/* Search + grouped filters — one label slot and one control
                height per field so the row lines up by construction. */}
            <div className={`${PANEL_SURFACE} p-4 shadow-sm flex flex-col lg:flex-row lg:items-start gap-3`}>
              <div className="flex-1 min-w-0">
                <label
                  htmlFor="applicants-search"
                  className="flex h-5 items-end mb-1.5 text-sm font-medium text-gray-700"
                >
                  {t("searchLabel")}
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <HiOutlineMagnifyingGlass className="w-5 h-5 text-gray-400" />
                  </div>
                  <input
                    id="applicants-search"
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={t("searchPlaceholder")}
                    className="w-full h-11 pl-10 pr-4 bg-white border border-gray-200 rounded-lg text-sm placeholder-gray-400 focus:outline-none focus:border-gray-500 focus:ring-2 focus:ring-gray-300/60 transition-all"
                  />
                </div>
              </div>

              <div className="w-full sm:w-56 shrink-0 [&>div]:mb-0 [&>div]:gap-0 [&_button]:h-11 [&_button]:!py-0">
                <CustomDropdown
                  label={t("statusLabel")}
                  labelClassName="flex h-5 items-end mb-1.5 text-sm font-medium text-gray-700"
                  name="applicants-status"
                  placeholder={t("allPlaceholder")}
                  value={selectedStatus}
                  onChange={setSelectedStatus}
                  options={statusOptions}
                />
              </div>

              <div className="w-full sm:w-44 shrink-0 [&>div]:mb-0 [&>div]:gap-0 [&_button]:h-11 [&_button]:!py-0">
                <CustomDropdown
                  label={t("sortLabel")}
                  labelClassName="flex h-5 items-end mb-1.5 text-sm font-medium text-gray-700"
                  name="applicants-sort"
                  placeholder={t("sortRecent")}
                  value={sortBy}
                  onChange={(val) => setSortBy(val as "recent" | "match")}
                  options={sortOptions}
                />
              </div>
            </div>

            {/* Applications Table Card */}
            {filteredApplications.length > 0 ? (
              <div className={`${PANEL_SURFACE} overflow-hidden shadow-sm`}>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-gray-50 border-b border-gray-200">
                        <th className="px-6 py-4 text-sm font-semibold text-gray-600 uppercase tracking-wider">
                          {t("columnApplicant")}
                        </th>
                        <th className="px-6 py-4 text-sm font-semibold text-gray-600 uppercase tracking-wider">
                          {t("columnAppliedFor")}
                        </th>
                        <th className="px-6 py-4 text-sm font-semibold text-gray-600 uppercase tracking-wider">
                          {t("columnDate")}
                        </th>
                        <th className="px-6 py-4 text-sm font-semibold text-gray-600 uppercase tracking-wider">
                          {t("columnStatus")}
                        </th>
                        <th className="px-6 py-4 text-sm font-semibold text-gray-600 uppercase tracking-wider">
                          {t("columnMatch")}
                        </th>
                        <th className="px-6 py-4 text-sm font-semibold text-gray-600 uppercase tracking-wider text-right">
                          {t("columnActions")}
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200">
                      {filteredApplications.map((app) => (
                        <tr
                          key={app._id}
                          // Row click opens the candidate detail page. The name
                          // link remains the keyboard path; buttons/menus are
                          // excluded so kebab actions don't navigate away.
                          onClick={(e) => {
                            const el = e.target as HTMLElement;
                            if (
                              el.closest(
                                "button, a, input, label, [role='menu']",
                              )
                            )
                              return;
                            router.push(`/dashboard/applications/${app._id}`);
                          }}
                          className="hover:bg-gray-50/50 transition-colors cursor-pointer"
                        >
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-3">
                              <div className="w-10 h-10 rounded-full bg-red-50 flex items-center justify-center text-primary font-bold text-sm overflow-hidden shrink-0">
                                {candidateOf(app)?.picture ? (
                                  // eslint-disable-next-line @next/next/no-img-element
                                  <img
                                    src={candidateOf(app)!.picture}
                                    alt={
                                      candidateOf(app)?.full_name ||
                                      app.full_name
                                    }
                                    className="w-full h-full object-cover"
                                  />
                                ) : (
                                  (
                                    candidateOf(app)?.full_name ||
                                    app.full_name ||
                                    t("unknownUser")
                                  )
                                    .charAt(0)
                                    .toUpperCase()
                                )}
                              </div>
                              <div>
                                <Link
                                  href={`/dashboard/applications/${app._id}`}
                                  className="text-sm font-semibold text-gray-900 no-underline hover:text-primary hover:underline"
                                >
                                  {candidateOf(app)?.full_name ||
                                    app.full_name ||
                                    t("unknownUser")}
                                </Link>
                                <p className="text-sm text-gray-600">
                                  {candidateOf(app)?.email ||
                                    app.email ||
                                    t("noEmail")}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            <div className="flex items-start gap-2">
                              <HiOutlineBriefcase className="w-4 h-4 text-gray-400 mt-0.5 shrink-0" />
                              <div className="min-w-0">
                                {typeof app.job_id === "string" ? (
                                  <p className="text-sm text-gray-700 font-medium truncate max-w-[17.5rem]">
                                    {t("jobPosting")}
                                  </p>
                                ) : (
                                  <>
                                    <p className="text-sm text-gray-700 font-medium truncate max-w-[17.5rem]">
                                      {app.job_id?.role}
                                    </p>
                                    <p className="text-sm text-gray-600 font-bold mt-0.5 truncate max-w-[17.5rem]">
                                      {app.job_id?.company_name}
                                    </p>
                                  </>
                                )}
                              </div>
                            </div>
                          </td>
                          <td className="px-6 py-4 text-sm text-gray-600">
                            <div className="flex items-center gap-2">
                              <HiOutlineCalendar className="w-4 h-4 text-gray-400" />
                              {localizedDay(format.dateTime, app.createdAt) || "-"}
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            <ApplicationStatusBadge status={app.status} />
                          </td>
                          <td className="px-6 py-4">
                            <MatchCell
                              score={app.screening_score}
                              flagged={app.screening_flagged}
                            />
                          </td>
                          <td className="px-6 py-4 text-right">
                            <div className="inline-flex justify-end">
                              <KebabMenu
                                label={t("rowActions", {
                                  name:
                                    candidateNameOf(app) ??
                                    t("rowActionsFallback"),
                                })}
                                actions={rowActions(
                                  app,
                                  busyApplicationId === app._id,
                                  requestStatusChange,
                                  () =>
                                    router.push(
                                      `/dashboard/applications/${app._id}`,
                                    ),
                                  t,
                                )}
                              />
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {/* Server-paged: without this the employer saw only the first
                    page and nothing said so. */}
                <div className="px-4 py-3 border-t border-gray-100">
                  <Pagination
                    page={page}
                    totalPages={totalPages}
                    onPageChange={setPage}
                    summary={t("total", { count: totalItems })}
                  />
                </div>
              </div>
            ) : (
              <div className={`${PANEL_SURFACE} p-12 text-center shadow-sm`}>
                <div className="w-16 h-16 rounded-full bg-gray-50 flex items-center justify-center mx-auto mb-4">
                  <HiOutlineMagnifyingGlass className="w-8 h-8 text-gray-300" />
                </div>
                <h3 className="text-lg font-semibold text-gray-900 mb-2">
                  {t("noMatchTitle")}
                </h3>
                <p className="text-sm text-gray-600 max-w-sm mx-auto">
                  {t("noMatchBody")}
                </p>
              </div>
            )}
          </div>
        ) : (
          <div className={`${PANEL_SURFACE} p-12 text-center shadow-sm`}>
            <div className="w-16 h-16 rounded-full bg-gray-50 flex items-center justify-center mx-auto mb-4">
              <HiOutlineUserGroup className="w-8 h-8 text-gray-300" />
            </div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">
              {t("emptyTitle")}
            </h3>
            <p className="text-sm text-gray-600 max-w-sm mx-auto">
              {t("emptyBody")}
            </p>
          </div>
        )}
      </div>

      <ConfirmDialog
        open={reversal !== null}
        title={
          reversal?.status === "rejected"
            ? t("reversal.titleRejected")
            : t("reversal.titleAccepted")
        }
        subject={
          reversal
            ? [
                candidateNameOf(reversal.application),
                typeof reversal.application.job_id === "object"
                  ? reversal.application.job_id.role
                  : undefined,
              ]
                .filter(Boolean)
                .join(", ")
            : undefined
        }
        description={
          reversal
            ? t(
                reversal.status === "rejected"
                  ? "reversal.toRejected"
                  : "reversal.toAccepted",
                {
                  name:
                    candidateNameOf(reversal.application) ??
                    t("reversal.thisApplicant"),
                },
              )
            : undefined
        }
        confirmLabel={
          reversal?.status === "rejected"
            ? t("changeToRejected")
            : t("changeToAccepted")
        }
        cancelLabel={t("reversal.cancel")}
        tone={reversal?.status === "rejected" ? "danger" : "neutral"}
        busy={reversalBusy}
        onClose={() => (reversalBusy ? null : setReversal(null))}
        onConfirm={confirmReversal}
      />
    </AuthGuard>
  );
}
