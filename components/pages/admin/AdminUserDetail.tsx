"use client";

import { useState } from "react";
import Link from "next/link";
import { useFormatter, useTranslations } from "next-intl";
import {
  HiOutlineUser,
  HiOutlineShieldCheck,
  HiOutlineBriefcase,
  HiOutlineChartBar,
  HiOutlineClock,
  HiOutlineEnvelope,
} from "react-icons/hi2";
import { useAdminMemberDetail } from "@/hooks/useAdminUsers";
import type {
  AdminMemberCountsDetail,
  AdminMemberProfile,
  AdminMemberSignIn,
} from "@/lib/api/admin";
import {
  AdminPageHeader,
  AdminBackLink,
  AdminNotFound,
  AdminTable,
  AdminTableHead,
  AdminTableTh,
  AdminTableBody,
  AdminTableRow,
  AdminTableTd,
  StatusPill,
} from "./AdminTablePanel";
import StepUpDialog, { type StepUpCreds } from "./StepUpDialog";
import type { StepUpRefusal } from "./StepUpFields";
import { useConfirmCopy } from "./confirmCopy";
import { applyMemberStanding, memberStandingError } from "./memberStanding";
import { useToaster } from "@/components/ui/Toaster";
import { localizedDay } from "@/lib/date-utils";
import {
  localizedExperienceLevels,
  localizedIndustryOptions,
} from "@/lib/profile-options";
import { describeAgent } from "@/lib/user-agent";
import { ADMIN_PANEL_SURFACE } from "@/components/ui/panelStyles";

interface Props {
  userId: string;
}

/**
 * What an admin can see about a member, and what it deliberately stops short
 * of.
 *
 * The data export registry is the inventory of everything the platform holds
 * about a person. This is the subset that helps somebody answer a support
 * question: is this the right person, can I reach them, is the account real,
 * why can they not sign in, why are they getting these emails.
 *
 * Messages and community posts appear as counts and never as content. An
 * agent does not need to read a person's correspondence to do the job, and a
 * screen that puts it one click away is how it ends up being read. Reading a
 * thread stays behind the moderation flows, which leave an audit row saying
 * who looked.
 *
 * The "what you hold in your own right" rule governs a member's own export,
 * not this view, so an admin legitimately sees more here than the member's
 * archive would show a colleague. More is not everything.
 */

/** CompanyDetail's Field, which is the pattern this surface already uses. */
const Field = ({
  label,
  value,
  href,
}: {
  label: string;
  value?: React.ReactNode;
  href?: string;
}) => {
  const t = useTranslations("Admin.people.userDetail");
  return (
  <div>
    <dt className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
      {label}
    </dt>
    <dd className="mt-1 text-sm text-gray-900 break-words">
      {href ? (
        <a href={href} className="text-primary hover:underline break-all">
          {value}
        </a>
      ) : value || value === 0 ? (
        value
      ) : (
        <span className="text-gray-400">{t("notProvided")}</span>
      )}
    </dd>
  </div>
  );
};

const Section = ({
  icon: Icon,
  title,
  description,
  aside,
  children,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  description?: string;
  aside?: React.ReactNode;
  children: React.ReactNode;
}) => (
  <section
    className={`${ADMIN_PANEL_SURFACE} shadow-[0_1px_2px_rgba(15,23,42,0.04)] p-5 md:p-6`}
  >
    <div className="flex items-start justify-between gap-3 mb-5">
      <div className="flex items-start gap-2.5 min-w-0">
        <Icon className="w-5 h-5 text-gray-400 mt-0.5 shrink-0" />
        <div className="min-w-0">
          <h2 className="text-base font-semibold text-gray-900">{title}</h2>
          {description && (
            <p className="text-xs text-gray-500 mt-0.5">{description}</p>
          )}
        </div>
      </div>
      {aside}
    </div>
    {children}
  </section>
);

const FieldGrid = ({ children }: { children: React.ReactNode }) => (
  <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-5">
    {children}
  </dl>
);

/**
 * Each count links to the list it counts, so the number is a starting point
 * rather than a dead end. Where no admin list exists for a thing yet, the
 * tile stays a number: a link to a page that does not exist is worse than no
 * link.
 */
const COUNT_TILES: {
  key: keyof AdminMemberCountsDetail;
  /**
   * The list this count belongs to. Not per-member: none of these pages
   * filters by user, so the link opens the whole queue and the reader
   * narrows it. It took a `userId` it discarded, which promised a filtered
   * deep link that does not exist.
   */
  href?: string;
}[] = [
  { key: "applications" },
  { key: "applications_received" },
  { key: "postings", href: "/admin/jobs" },
  { key: "companies", href: "/admin/companies" },
  { key: "drafts" },
  { key: "tracker_entries" },
  { key: "saved_jobs" },
  { key: "saved_searches" },
  { key: "messages" },
  { key: "community_posts" },
  { key: "reports_filed", href: "/admin/reports" },
  { key: "support_tickets", href: "/admin/support" },
];

/**
 * The four values User.status actually takes, and what each one means for the
 * one action this page offers.
 *
 * Read as a boolean this page said "Active" for a member who had closed their
 * own account and offered to Reinstate them, which would have undone the
 * closure. Suspension is the only standing this screen lifts: "deactivated"
 * is the member's own decision, and "pending" is an unverified email, neither
 * of which is a moderation outcome.
 */
const STANDING = {
  active: { tone: "emerald", action: "suspend" },
  suspended: { tone: "rose", action: "reinstate" },
  pending: { tone: "amber", action: "suspend" },
  deactivated: { tone: "gray", action: undefined },
} as const;

const isStanding = (status: string): status is keyof typeof STANDING =>
  Object.hasOwn(STANDING, status);

type NotificationPrefs = NonNullable<
  NonNullable<AdminMemberProfile["notification_preferences"]>
>;

/** Every switch in the member's one notification set, in the schema's order. */
const NOTIFICATION_FIELDS = [
  "email_notifications",
  "job_alerts",
  "application_updates",
  "posting_updates",
  "new_applications",
  "messages",
  "community_updates",
] as const satisfies readonly (keyof NotificationPrefs)[];

/**
 * The events both tables on this page can name: the sign-in history and the
 * moderation list below Standing. No rate-limit entry, because the limiter
 * runs before anything has authenticated and its rows carry no user, so the
 * server cannot return one however it is labelled here.
 */
const KNOWN_EVENTS = [
  "LOGIN_SUCCESS",
  "LOGIN_FAILURE",
  "LOGOUT",
  "PASSWORD_CHANGE",
  "PASSWORD_RESET_COMPLETE",
  "EMAIL_CHANGED",
  "USER_SUSPENDED",
  "USER_REINSTATED",
] as const;

const JOB_SEEKING = [
  "actively_looking",
  "open_to_opportunities",
  "open_to_offers",
  "not_looking",
] as const;
const VISIBILITY = ["everyone", "employers-only", "private"] as const;
const EXPORT_STATUSES = [
  "requested",
  "building",
  "ready",
  "failed",
  "expired",
] as const;

/** The code as one the catalogue names, or undefined to show it as it came. */
const known = <T extends string>(codes: readonly T[], code: string) =>
  codes.find((candidate) => candidate === code);

const useEventLabel = () => {
  const t = useTranslations("Admin.people.userDetail");
  return (eventType: string) => {
    const code = known(KNOWN_EVENTS, eventType);
    return code
      ? t(`events.${code}`)
      : eventType
          .toLowerCase()
          .replace(/_/g, " ")
          .replace(/^./, (c) => c.toUpperCase());
  };
};

const SignInRow = ({ event }: { event: AdminMemberSignIn }) => {
  const t = useTranslations("Admin.people.userDetail");
  const format = useFormatter();
  const eventLabel = useEventLabel();
  // Colour rather than a pill. The label already reads "Failed sign in", and
  // a "Failed" badge next to it says the same word twice.
  const failed = /FAILURE|RATE_LIMIT/.test(event.eventType);
  return (
    <AdminTableRow>
      {/* nowrap so a narrow screen scrolls the table sideways, which is what
          the overflow wrapper is for. Left to wrap, "Sep 10, 2026, 08:56 AM"
          breaks across four lines and the column stops being readable. */}
      <AdminTableTd className="whitespace-nowrap">
        <span className="tabular-nums text-gray-500">
          {format.dateTime(new Date(event.timestamp), {
            month: "short",
            day: "numeric",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit",
          })}
        </span>
      </AdminTableTd>
      <AdminTableTd className="whitespace-nowrap">
        <span
          className={`font-medium ${failed ? "text-rose-600" : "text-gray-900"}`}
        >
          {eventLabel(event.eventType)}
        </span>
      </AdminTableTd>
      <AdminTableTd>
        <span className="tabular-nums text-gray-500">
          {event.ipAddress || t("unknown")}
        </span>
      </AdminTableTd>
      <AdminTableTd className="whitespace-nowrap">
        {describeAgent(event.userAgent, (browser, platform) =>
          t("signIns.onPlatform", { browser, platform }),
        ) || t("unknown")}
      </AdminTableTd>
    </AdminTableRow>
  );
};

const AdminUserDetail = ({ userId }: Props) => {
  const t = useTranslations("Admin.people.userDetail");
  const tStanding = useTranslations("Admin.people.standing");
  const tToast = useTranslations("Admin.people.users");
  const tSignup = useTranslations("Signup");
  const confirm = useConfirmCopy();
  const format = useFormatter();
  const eventLabel = useEventLabel();
  const day = (value?: string) => localizedDay(format.dateTime, value) || "-";
  const yesNo = (value?: boolean) => t(value ? "yes" : "no");
  const { member, isLoading, mutate } = useAdminMemberDetail(userId);
  const { showToast } = useToaster();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  /** Why the last attempt in the open dialog was refused, shown inside it. */
  const [refusal, setRefusal] = useState<StepUpRefusal | null>(null);

  const status = member?.status ?? "";
  const standing = isStanding(status)
    ? { ...STANDING[status], label: t(`standing.${status}`) }
    : {
        tone: "gray" as const,
        action: undefined,
        label: member?.status ?? t("unknown"),
      };
  const isSuspending = standing.action === "suspend";

  const closeDialog = () => {
    if (busy) return;
    setConfirmOpen(false);
    setRefusal(null);
  };

  const handleConfirm = async (creds: StepUpCreds) => {
    if (!member) return;
    setBusy(true);
    setRefusal(null);
    try {
      // Both routes re-check this admin's own password. The dialog collected
      // it; a wrong one comes back as a 403 and lands in the catch below.
      await applyMemberStanding(
        member._id,
        isSuspending ? "suspend" : "reinstate",
        creds,
      );
      showToast({
        type: "success",
        title: isSuspending
          ? tToast("suspendedTitle")
          : tToast("reinstatedTitle"),
      });
      // Refetch rather than patch: suspending writes a moderation row this
      // page shows, so a local status flip would leave the history stale.
      await mutate();
      setConfirmOpen(false);
    } catch (caught) {
      // In the dialog, beside the field, and the dialog stays open: the usual
      // cause is a mistyped password, and the admin's reason is still typed.
      setRefusal(memberStandingError(caught, tStanding));
    } finally {
      setBusy(false);
    }
  };

  if (isLoading) {
    return (
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="h-5 w-32 bg-gray-100 rounded animate-shimmer" />
        <div className="h-8 w-2/3 bg-gray-100 rounded animate-shimmer" />
        {[0, 1, 2].map((i) => (
          <div key={i} className={`${ADMIN_PANEL_SURFACE} p-6 space-y-3`}>
            <div className="h-4 w-1/3 bg-gray-100 rounded animate-shimmer" />
            <div className="h-3 w-2/3 bg-gray-100 rounded animate-shimmer" />
            <div className="h-3 w-1/2 bg-gray-100 rounded animate-shimmer" />
          </div>
        ))}
      </div>
    );
  }

  if (!member) {
    return (
      <AdminNotFound
        title={t("notFoundTitle")}
        description={t("notFoundDescription")}
        backHref="/admin/users"
        backLabel={t("back")}
      />
    );
  }

  const profile = member.profile ?? null;
  const counts = member.counts;
  const location = [profile?.city, profile?.state_province, profile?.country]
    .filter(Boolean)
    .join(", ");
  const notifications = profile?.notification_preferences;
  const suspended = member.status === "suspended";
  const lastSuspension = member.moderation?.find(
    (row) => row.eventType === "USER_SUSPENDED",
  );
  // Both arrays hold real uploads and members have files in either, so the
  // list is the union. Reading only `documents` reported "Not provided" for
  // everyone, because the profile UI writes to `attachments`.
  const files = [...(profile?.documents ?? []), ...(profile?.attachments ?? [])]
    .map((file) => file.name)
    .filter(Boolean);
  const named = (
    options: { value: string; label: string }[],
    value?: string,
  ) => options.find((option) => option.value === value)?.label ?? value;
  const seeking = profile?.job_seeking_settings?.status;
  const seekingCode = known(JOB_SEEKING, seeking ?? "");
  const visibility = profile?.privacy_preferences?.profile_visibility;
  const visibilityCode = known(VISIBILITY, visibility ?? "");
  const exportStatus = member.last_export?.status;
  const exportCode = known(EXPORT_STATUSES, exportStatus ?? "");
  const exportLabel = exportCode
    ? t(`exportStatus.${exportCode}`)
    : exportStatus;

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <AdminBackLink href="/admin/users">{t("back")}</AdminBackLink>

      <AdminPageHeader
        title={member.full_name}
        description={
          counts && counts.postings > 0
            ? t("memberPosts")
            : t("member")
        }
        actions={
          // A deactivated account gets no button. Suspending somebody who has
          // already left is meaningless, and reinstating them would reverse
          // their own decision to go.
          standing.action ? (
            <button
              onClick={() => setConfirmOpen(true)}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold bg-white border ${
                isSuspending
                  ? "border-rose-200 text-rose-600 hover:bg-rose-50"
                  : "border-gray-200 text-gray-700 hover:bg-gray-50"
              }`}
            >
              {isSuspending ? t("suspendUser") : t("reinstateUser")}
            </button>
          ) : undefined
        }
      />

      <Section
        icon={HiOutlineUser}
        title={t("identity.title")}
        description={t("identity.description")}
        aside={
          <StatusPill tone={standing.tone}>{standing.label}</StatusPill>
        }
      >
        <FieldGrid>
          <Field
            label={t("identity.email")}
            value={member.email}
            href={`mailto:${member.email}`}
          />
          <Field label={t("identity.emailVerified")} value={yesNo(member.emailVerified)} />
          <Field label={t("identity.phone")} value={profile?.phone_number} />
          <Field label={t("identity.location")} value={location} />
          <Field
            label={t("identity.registered")}
            value={day(member.createdAt)}
          />
          <Field
            label={t("identity.lastActive")}
            value={
              member.last_active_at ? day(member.last_active_at) : undefined
            }
          />
          <Field label={t("identity.accountId")} value={member._id} />
        </FieldGrid>
      </Section>

      <Section
        icon={HiOutlineShieldCheck}
        title={t("account.title")}
        description={t("account.description")}
      >
        {/* The conditional fields are conditional on purpose. "Suspension
            reason: Not provided" on an active account is not a gap in the
            record, it is a question that does not apply, and a column of grey
            "Not provided" for inapplicable things trains the reader to skim
            past the ones that do matter. */}
        <FieldGrid>
          <Field label={t("account.status")} value={standing.label} />
          {suspended && (
            <>
              <Field
                label={t("account.suspensionReason")}
                value={lastSuspension?.metadata?.reason}
              />
              <Field
                label={t("account.suspendedOn")}
                value={
                  lastSuspension ? day(lastSuspension.timestamp) : undefined
                }
              />
            </>
          )}
          <Field
            label={t("account.twoFactor")}
            value={t(member.two_factor_enabled ? "account.on" : "account.off")}
          />
          <Field
            label={t("account.onboarding")}
            value={t(
              member.onboarding_completed
                ? "account.complete"
                : "account.incomplete",
            )}
          />
          {member.must_change_password && (
            <Field
              label={t("account.temporaryPassword")}
              value={t("account.mustChange")}
            />
          )}
          {member.deactivated_at && (
            <Field
              label={t("account.deactivated")}
              value={day(member.deactivated_at)}
            />
          )}
        </FieldGrid>

        {member.moderation && member.moderation.length > 0 && (
          <div className="mt-6 pt-5 border-t border-gray-100">
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">
              {t("account.history")}
            </p>
            <ul className="space-y-2.5">
              {member.moderation.map((row) => (
                <li key={row._id} className="text-sm text-gray-700">
                  <span className="font-medium text-gray-900">
                    {eventLabel(row.eventType)}
                  </span>
                  <span className="text-gray-500">
                    {" "}
                    {row.email
                      ? t("account.historyBy", {
                          date: day(row.timestamp),
                          email: row.email,
                        })
                      : day(row.timestamp)}
                  </span>
                  {row.metadata?.reason && (
                    <span className="block text-gray-500">
                      {row.metadata.reason}
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </div>
        )}
      </Section>

      <Section
        icon={HiOutlineBriefcase}
        title={t("profile.title")}
        description={t("profile.description")}
      >
        <FieldGrid>
          <Field label={t("profile.jobTitle")} value={profile?.job_title} />
          <Field
            label={t("profile.industry")}
            value={named(localizedIndustryOptions(tSignup), profile?.industry)}
          />
          <Field
            label={t("profile.experience")}
            value={named(
              localizedExperienceLevels(tSignup),
              profile?.years_of_experience,
            )}
          />
          <Field
            label={t("profile.jobSeeking")}
            value={
              seekingCode
                ? t(`jobSeeking.${seekingCode}`)
                : seeking && seeking !== "none"
                  ? seeking.replace(/_/g, " ")
                  : undefined
            }
          />
          <Field
            label={t("profile.visibility")}
            value={
              visibilityCode ? t(`visibility.${visibilityCode}`) : visibility
            }
          />
          <Field label={t("profile.skills")} value={profile?.skills?.length ?? 0} />
          {/* Names, not links. Whether somebody uploaded a resume answers the
              support question; reading it is not this screen's business, and
              the server does not send a url for it to link to. */}
          <Field
            label={t("profile.documents")}
            value={files.length ? files.join(", ") : undefined}
          />
        </FieldGrid>
      </Section>

      {counts && (
        <Section
          icon={HiOutlineChartBar}
          title={t("activity.title")}
          description={t("activity.description")}
        >
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
            {COUNT_TILES.map((tile) => {
              const value = counts[tile.key];
              const body = (
                <>
                  <p className="text-xs text-gray-500">
                    {t(`activity.${tile.key}`)}
                  </p>
                  <p className="mt-1 text-2xl font-bold tabular-nums text-gray-900">
                    {value}
                  </p>
                </>
              );
              const base =
                "rounded-xl border border-gray-200/80 bg-gray-50/60 px-4 py-3";
              return tile.href && value > 0 ? (
                <Link
                  key={tile.key}
                  href={tile.href}
                  className={`${base} hover:bg-white hover:border-gray-300 transition-colors`}
                >
                  {body}
                </Link>
              ) : (
                <div key={tile.key} className={base}>
                  {body}
                </div>
              );
            })}
          </div>
        </Section>
      )}

      <Section
        icon={HiOutlineClock}
        title={t("signIns.title")}
        description={t("signIns.description")}
      >
        {member.sign_ins && member.sign_ins.length > 0 ? (
          <div className="-mx-5 md:-mx-6 overflow-x-auto">
            <AdminTable>
              <AdminTableHead>
                <AdminTableTh>{t("signIns.when")}</AdminTableTh>
                <AdminTableTh>{t("signIns.event")}</AdminTableTh>
                <AdminTableTh>{t("signIns.from")}</AdminTableTh>
                <AdminTableTh>{t("signIns.using")}</AdminTableTh>
              </AdminTableHead>
              <AdminTableBody>
                {member.sign_ins.map((event) => (
                  <SignInRow key={event._id} event={event} />
                ))}
              </AdminTableBody>
            </AdminTable>
          </div>
        ) : (
          <p className="text-sm text-gray-500">
            {t("signIns.empty")}
          </p>
        )}
      </Section>

      <Section
        icon={HiOutlineEnvelope}
        title={t("consent.title")}
        description={t("consent.description")}
      >
        <FieldGrid>
          <Field
            label={t("consent.marketing")}
            value={t(
              member.promotional_emails
                ? "consent.consented"
                : "consent.notConsented",
            )}
          />
          {member.marketing_consent_at && (
            <Field
              label={t("consent.consentGiven")}
              value={day(member.marketing_consent_at)}
            />
          )}
          {/* All seven, not the four that happen to apply to a job seeker.
              This section answers "why am I getting these emails", and a
              partial list answers it wrongly: one account both applies and
              posts, so the poster-side switches are as likely to be the
              cause as the seeker-side ones. */}
          {NOTIFICATION_FIELDS.map((key) => (
            <Field
              key={key}
              label={t(`consent.${key}`)}
              value={notifications ? yesNo(notifications[key]) : undefined}
            />
          ))}
          {/* Status and dates, never a download link. Whether their export
              worked is a support question; its contents are not. */}
          <Field
            label={t("consent.lastExport")}
            value={
              member.last_export
                ? member.last_export.requested_at
                  ? t("consent.exportOn", {
                      status: exportLabel ?? "",
                      date: day(member.last_export.requested_at),
                    })
                  : exportLabel
                : // Not the same as a missing value. Nobody failed to fill
                  // this in; the member has never asked for their archive.
                  t("consent.noExport")
            }
          />
        </FieldGrid>
      </Section>

      {confirmOpen && (
        <StepUpDialog
          {...confirm.userStanding(isSuspending, member.full_name)}
          open
          busy={busy}
          error={refusal}
          onClose={closeDialog}
          onConfirm={handleConfirm}
        />
      )}
    </div>
  );
};

export default AdminUserDetail;
