"use client";

import { useState } from "react";
import Link from "next/link";
import { useFormatter, useTranslations } from "next-intl";
import {
  HiOutlineUsers,
  HiOutlineUserPlus,
  HiOutlineEnvelope,
  HiOutlineShieldCheck,
  HiOutlineClock,
  HiOutlineExclamationTriangle,
  HiOutlineArrowRight,
  HiOutlineAdjustmentsHorizontal,
  HiOutlineNoSymbol,
  HiOutlineCheckCircle,
  HiOutlineEnvelopeOpen,
  HiOutlineTrash,
} from "react-icons/hi2";
import {
  useAdminTeam,
  inviteAdmin,
  resendAdminInvite,
  revokeAdminInvite,
  changeAdminRole,
  suspendAdminMember,
  reinstateAdminMember,
  type AdminMember,
  type AdminInvite,
  type AdminMemberRole,
} from "@/hooks/useAdminTeam";
import type { AdminStepUp } from "@/lib/api/admin";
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
  RowActions,
  StatusPill,
  AdminStatCard,
  AdminStatRow,
  AdminLoadError,
} from "./AdminTablePanel";
import KebabMenu, { type KebabAction } from "./KebabMenu";
import InviteAdminDialog from "./InviteAdminDialog";
import ChangeAdminRoleDialog from "./ChangeAdminRoleDialog";
import StepUpDialog, { type StepUpCreds } from "./StepUpDialog";
import { stepUpRefusal, type StepUpRefusal } from "./StepUpFields";
import { isApiStatus } from "@/lib/api/client";
import { useToaster } from "@/components/ui/Toaster";
import { useUserProfile } from "@/hooks/useUserProfile";
import { isSuperAdmin } from "@/lib/admin-permissions";
import { useRelativeTime } from "@/components/dashboard/useRelativeTime";
import { localizedDay } from "@/lib/date-utils";

// ─── Step-up action (suspend/reinstate) ──────────────────────────────────────

type StepUpAction = { kind: "suspend" | "reinstate"; member: AdminMember };

/**
 * What a team dialog shows when the action behind it is refused: the API's
 * own sentence when it gave one (see stepUpRefusal), and otherwise a plain
 * line about the team.
 *
 * All three dialogs used to answer any failure with a toast that guessed
 * "Check your password/2FA code and try again". The guess was wrong for an
 * invite to an address that already has an account (409 "A user with this
 * email already exists"), and it could not tell a mistyped code from one
 * that had already been used.
 */
const teamActionError = (caught: unknown, fallback: string): StepUpRefusal =>
  stepUpRefusal(caught, fallback);

const AdminTeam = () => {
  const t = useTranslations("Admin.people.team");
  const tRoles = useTranslations("Admin.people.roles");
  const tRows = useTranslations("Admin.people");
  const format = useFormatter();
  const day = (iso?: string) => localizedDay(format.dateTime, iso) || "-";

  const relativeTime = useRelativeTime();
  // "Never" is the meaningful absence here (an invite not yet accepted).
  const relative = (iso?: string) => (iso ? relativeTime(iso) : t("never"));

  const { userProfile } = useUserProfile();
  const isSuper = isSuperAdmin(userProfile);

  const { members, invites, isLoading, isError, mutate } = useAdminTeam();
  const { showToast } = useToaster();

  // Each dialog keeps why its last attempt was refused, and shows it inside
  // itself. The dialog stays open on a refusal, so the admin can correct the
  // password or type the next code with everything else still filled in.
  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteBusy, setInviteBusy] = useState(false);
  const [inviteRefusal, setInviteRefusal] = useState<StepUpRefusal | null>(
    null,
  );

  const [roleTarget, setRoleTarget] = useState<AdminMember | null>(null);
  const [roleBusy, setRoleBusy] = useState(false);
  const [roleRefusal, setRoleRefusal] = useState<StepUpRefusal | null>(null);

  const [stepUp, setStepUp] = useState<StepUpAction | null>(null);
  const [stepUpBusy, setStepUpBusy] = useState(false);
  const [stepUpRefusal, setStepUpRefusal] = useState<StepUpRefusal | null>(
    null,
  );

  // ─── Stats ────────────────────────────────────────────────────────────────

  /*
    Counted from the roster, so they are only numbers once the roster has
    arrived. While it loads, and when the request fails, the hook hands back
    empty lists, and counting those gave "Total Admins 0, Active 0, Pending
    Invites 0, 2FA Off 0": four facts about a team nobody had been shown.
    Unknown is a dash here, as on every other console screen.
  */
  const known = !isLoading && !isError;
  const count = (value: number) => (known ? value : "-");
  const stats = {
    total: count(members.length),
    active: count(members.filter((m) => m.status === "active").length),
    pendingInvites: count(invites.filter((i) => i.status === "pending").length),
    twoFactorOff: count(
      members.filter((m) => m.status === "active" && !m.two_factor_enabled)
        .length,
    ),
  };

  const superAdminCount = members.filter(
    (m) => m.role === "super_admin",
  ).length;

  const currentUserId = (userProfile as { id?: string } | null)?.id;

  // ─── Handlers ─────────────────────────────────────────────────────────────

  const handleInvite = async (
    email: string,
    fullName: string,
    role: AdminMemberRole,
    creds: AdminStepUp,
  ) => {
    setInviteBusy(true);
    setInviteRefusal(null);
    try {
      await inviteAdmin({ email, full_name: fullName, role }, creds);
      await mutate();
      showToast({
        type: "success",
        title: t("inviteSent"),
        description: t("inviteSentDescription", { email }),
      });
      setInviteOpen(false);
    } catch (caught) {
      const refusal = teamActionError(caught, t("updateFailed"));
      // The invite route has one conflict: the address already has an
      // account. The API names no field for it, so it is named here, and the
      // dialog says it under Email, the input to correct.
      setInviteRefusal(
        isApiStatus(caught, 409) ? { ...refusal, field: "email" } : refusal,
      );
    } finally {
      setInviteBusy(false);
    }
  };

  const handleResend = async (invite: AdminInvite) => {
    try {
      await resendAdminInvite(invite.id);
      showToast({
        type: "success",
        title: t("inviteResent"),
        description: `${invite.email}`,
      });
    } catch {
      showToast({ type: "error", title: t("resendFailed") });
    }
  };

  const handleRevoke = async (invite: AdminInvite) => {
    try {
      await revokeAdminInvite(invite.id);
      await mutate();
      showToast({ type: "success", title: t("inviteRevoked") });
    } catch {
      showToast({ type: "error", title: t("revokeFailed") });
    }
  };

  const handleRoleConfirm = async (
    role: AdminMemberRole,
    creds: AdminStepUp,
  ) => {
    if (!roleTarget) return;
    setRoleBusy(true);
    setRoleRefusal(null);
    try {
      await changeAdminRole(roleTarget.id, role, creds);
      await mutate();
      showToast({
        type: "success",
        title: t("roleChanged", {
          name: roleTarget.full_name,
          role: tRoles(`${role}.name`),
        }),
      });
      setRoleTarget(null);
    } catch (caught) {
      setRoleRefusal(teamActionError(caught, t("updateFailed")));
    } finally {
      setRoleBusy(false);
    }
  };

  const handleStepUpConfirm = async (creds: StepUpCreds) => {
    if (!stepUp) return;
    setStepUpBusy(true);
    setStepUpRefusal(null);
    const { member, kind } = stepUp;
    try {
      if (kind === "suspend") {
        await suspendAdminMember(member.id, creds.reason ?? "", creds);
        showToast({
          type: "success",
          title: t("suspended", { name: member.full_name }),
        });
      } else {
        await reinstateAdminMember(member.id, creds);
        showToast({
          type: "success",
          title: t("reinstated", { name: member.full_name }),
        });
      }
      await mutate();
      setStepUp(null);
    } catch (caught) {
      setStepUpRefusal(teamActionError(caught, t("updateFailed")));
    } finally {
      setStepUpBusy(false);
    }
  };

  // Closing a dialog forgets its refusal, so the next one opens clean. A
  // request in flight keeps its dialog open until it has answered.
  const closeInvite = () => {
    if (inviteBusy) return;
    setInviteOpen(false);
    setInviteRefusal(null);
  };
  const closeRole = () => {
    if (roleBusy) return;
    setRoleTarget(null);
    setRoleRefusal(null);
  };
  const closeStepUp = () => {
    if (stepUpBusy) return;
    setStepUp(null);
    setStepUpRefusal(null);
  };

  // ─── Render ───────────────────────────────────────────────────────────────

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <AdminPageHeader
        title={t("title")}
        description={t("description")}
        actions={
          isSuper ? (
            <button
              onClick={() => setInviteOpen(true)}
              className="inline-flex items-center gap-2 bg-primary text-white px-4 py-2.5 rounded-xl text-sm font-semibold hover:bg-primary-hover transition-colors shadow-[0_8px_20px_-12px_rgba(229,62,62,0.7)]"
            >
              <HiOutlineUserPlus className="w-4 h-4" />
              {t("invite")}
            </button>
          ) : undefined
        }
      />

      {/* Stats */}
      <AdminStatRow>
        <AdminStatCard
          icon={HiOutlineUsers}
          label={t("totalAdmins")}
          value={stats.total}
          tone="indigo"
        />
        <AdminStatCard
          icon={HiOutlineShieldCheck}
          label={t("active")}
          value={stats.active}
          tone="emerald"
        />
        <AdminStatCard
          icon={HiOutlineClock}
          label={t("pendingInvites")}
          value={stats.pendingInvites}
          tone="amber"
        />
        <AdminStatCard
          icon={HiOutlineExclamationTriangle}
          label={t("twoFactorOff")}
          value={stats.twoFactorOff}
          tone="rose"
        />
      </AdminStatRow>

      {/* Quick links to the two super-admin-only reports. Both endpoints are
          requireAdmin("super_admin") on the backend, so offering either to a
          reviewer or a moderator would be offering a 403. */}
      {isSuper && (
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
          <Link
            href="/admin/team/audit-log"
            className="group inline-flex items-center gap-2 text-sm font-semibold text-primary hover:text-primary-hover"
          >
            {t("viewAuditLog")}
            <HiOutlineArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
          </Link>
          <Link
            href="/admin/telemetry"
            className="group inline-flex items-center gap-2 text-sm font-semibold text-primary hover:text-primary-hover"
          >
            {t("viewTraffic")}
            <HiOutlineArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
          </Link>
        </div>
      )}

      {/* Members */}
      <section className="space-y-3">
        <h2 className="text-sm font-semibold text-gray-700">{t("members")}</h2>
        <AdminTablePanel>
          <AdminTable>
            <AdminTableHead>
              <AdminTableTh>{t("columns.name")}</AdminTableTh>
              <AdminTableTh>{t("columns.email")}</AdminTableTh>
              <AdminTableTh>{t("columns.role")}</AdminTableTh>
              <AdminTableTh>{t("columns.status")}</AdminTableTh>
              <AdminTableTh>{t("columns.twoFactor")}</AdminTableTh>
              <AdminTableTh>{t("columns.lastSignIn")}</AdminTableTh>
              <AdminTableTh align="right">{t("columns.actions")}</AdminTableTh>
            </AdminTableHead>
            <AdminTableBody>
              {isLoading
                ? Array.from({ length: 4 }).map((_, i) => (
                    <AdminRowSkeleton key={i} columns={7} />
                  ))
                : members.map((m) => (
                    <AdminTableRow key={m.id}>
                      <AdminTableTd className="font-semibold text-gray-900">
                        {m.full_name}
                      </AdminTableTd>
                      <AdminTableTd className="text-gray-600">
                        {m.email}
                      </AdminTableTd>
                      <AdminTableTd>
                        <StatusPill
                          tone={m.role === "super_admin" ? "indigo" : "gray"}
                        >
                          {tRoles(`${m.role}.name`)}
                        </StatusPill>
                      </AdminTableTd>
                      <AdminTableTd>
                        <StatusPill
                          tone={m.status === "active" ? "emerald" : "rose"}
                        >
                          {t(
                            m.status === "active"
                              ? "status.active"
                              : "status.suspended",
                          )}
                        </StatusPill>
                      </AdminTableTd>
                      <AdminTableTd>
                        {m.two_factor_enabled ? (
                          <span className="text-xs font-semibold text-emerald-600">
                            {t("on")}
                          </span>
                        ) : (
                          <span className="text-xs font-semibold text-rose-600">
                            {t("off")}
                          </span>
                        )}
                      </AdminTableTd>
                      <AdminTableTd className="text-gray-600 tabular-nums">
                        {relative(m.lastSignInAt)}
                      </AdminTableTd>
                      <AdminTableTd align="right">
                        <RowActions>
                          <MemberRowMenu
                            member={m}
                            isSuper={isSuper}
                            currentUserId={currentUserId}
                            isLastSuperAdmin={
                              m.role === "super_admin" && superAdminCount <= 1
                            }
                            onChangeRole={() => setRoleTarget(m)}
                            onSuspend={() =>
                              setStepUp({ kind: "suspend", member: m })
                            }
                            onReinstate={() =>
                              setStepUp({ kind: "reinstate", member: m })
                            }
                          />
                        </RowActions>
                      </AdminTableTd>
                    </AdminTableRow>
                  ))}
            </AdminTableBody>
          </AdminTable>
          {!isLoading && isError && (
            <AdminLoadError what={t("loadWhat")} onRetry={() => mutate()} />
          )}
          {!isLoading && !isError && members.length === 0 && (
            <AdminEmptyState
              title={t("emptyMembersTitle")}
              description={t("emptyMembersDescription")}
              icon={HiOutlineUsers}
            />
          )}
        </AdminTablePanel>
      </section>

      {/* Invites */}
      <section className="space-y-3">
        <h2 className="text-sm font-semibold text-gray-700">{t("invites")}</h2>
        <AdminTablePanel>
          <AdminTable>
            <AdminTableHead>
              <AdminTableTh>{t("columns.email")}</AdminTableTh>
              <AdminTableTh>{t("columns.role")}</AdminTableTh>
              <AdminTableTh>{t("columns.status")}</AdminTableTh>
              <AdminTableTh>{t("columns.invitedBy")}</AdminTableTh>
              <AdminTableTh>{t("columns.sent")}</AdminTableTh>
              <AdminTableTh>{t("columns.expires")}</AdminTableTh>
              <AdminTableTh align="right">{t("columns.actions")}</AdminTableTh>
            </AdminTableHead>
            <AdminTableBody>
              {isLoading
                ? Array.from({ length: 2 }).map((_, i) => (
                    <AdminRowSkeleton key={i} columns={7} />
                  ))
                : invites.map((inv) => (
                    <AdminTableRow key={inv.id}>
                      <AdminTableTd className="font-semibold text-gray-900">
                        {inv.email}
                      </AdminTableTd>
                      <AdminTableTd>{tRoles(`${inv.role}.name`)}</AdminTableTd>
                      <AdminTableTd>
                        <StatusPill tone={inviteStatusTone(inv.status)}>
                          {inv.status === "pending" || inv.status === "expired"
                            ? t(`inviteStatus.${inv.status}`)
                            : inv.status}
                        </StatusPill>
                      </AdminTableTd>
                      <AdminTableTd className="text-gray-600">
                        {inv.invitedBy.name}
                      </AdminTableTd>
                      <AdminTableTd className="text-gray-600">
                        {day(inv.invitedAt)}
                      </AdminTableTd>
                      <AdminTableTd className="text-gray-600">
                        {day(inv.expiresAt)}
                      </AdminTableTd>
                      <AdminTableTd align="right">
                        {isSuper ? (
                          <KebabMenu
                            label={tRows("rowActionsFor", { name: inv.email })}
                            actions={[
                              {
                                label: t("resendInvite"),
                                icon: HiOutlineEnvelopeOpen,
                                onClick: () => handleResend(inv),
                              },
                              {
                                label: t("revokeInvite"),
                                icon: HiOutlineTrash,
                                danger: true,
                                onClick: () => handleRevoke(inv),
                              },
                            ]}
                          />
                        ) : (
                          <span className="text-xs text-gray-400"> - </span>
                        )}
                      </AdminTableTd>
                    </AdminTableRow>
                  ))}
            </AdminTableBody>
          </AdminTable>
          {!isLoading && !isError && invites.length === 0 && (
            <AdminEmptyState
              title={t("emptyInvitesTitle")}
              description={t("emptyInvitesDescription")}
              icon={HiOutlineEnvelope}
            />
          )}
        </AdminTablePanel>
      </section>

      {/* Dialogs */}
      <InviteAdminDialog
        open={inviteOpen}
        busy={inviteBusy}
        canInviteSuperAdmin={isSuper}
        error={inviteRefusal}
        onClose={closeInvite}
        onConfirm={handleInvite}
      />

      {roleTarget && (
        <ChangeAdminRoleDialog
          open
          busy={roleBusy}
          memberName={roleTarget.full_name}
          currentRole={roleTarget.role}
          error={roleRefusal}
          onClose={closeRole}
          onConfirm={handleRoleConfirm}
        />
      )}

      {stepUp && (
        <StepUpDialog
          open
          title={
            stepUp.kind === "suspend"
              ? t("suspendTitle")
              : t("reinstateTitle")
          }
          description={
            stepUp.kind === "suspend"
              ? t("suspendDescription", { name: stepUp.member.full_name })
              : t("reinstateDescription", { name: stepUp.member.full_name })
          }
          confirmLabel={
            stepUp.kind === "suspend"
              ? t("suspendConfirm")
              : t("reinstateConfirm")
          }
          // Every action behind a step-up prompt is high risk by
          // definition, including the reversals. Reinstating used to record
          // nothing, so the trail could say why an account was suspended and
          // never why it was let back in.
          requireReason
          danger={stepUp.kind === "suspend"}
          busy={stepUpBusy}
          error={stepUpRefusal}
          onClose={closeStepUp}
          onConfirm={handleStepUpConfirm}
        />
      )}
    </div>
  );
};

// ─── Subcomponents ───────────────────────────────────────────────────────────


interface MemberRowMenuProps {
  member: AdminMember;
  isSuper: boolean;
  currentUserId?: string;
  /** True if `member` is the only super admin in the org. */
  isLastSuperAdmin: boolean;
  onChangeRole: () => void;
  onSuspend: () => void;
  onReinstate: () => void;
}

const MemberRowMenu = ({
  member,
  isSuper,
  currentUserId,
  isLastSuperAdmin,
  onChangeRole,
  onSuspend,
  onReinstate,
}: MemberRowMenuProps) => {
  const t = useTranslations("Admin.people.team");
  const tRows = useTranslations("Admin.people");
  if (!isSuper) return <span className="text-xs text-gray-400"> - </span>;
  const isSelf = currentUserId && member.id === currentUserId;
  if (isSelf) return <span className="text-xs text-gray-400">{t("you")}</span>;

  // The last super admin can't be demoted or suspended, that would lock the
  // org out of team management.

  const actions: KebabAction[] = [
    {
      label: t("changeRole"),
      icon: HiOutlineAdjustmentsHorizontal,
      onClick: onChangeRole,
      disabled: isLastSuperAdmin,
    },
    member.status === "active"
      ? {
          label: t("suspend"),
          icon: HiOutlineNoSymbol,
          danger: true,
          onClick: onSuspend,
          disabled: isLastSuperAdmin,
        }
      : {
          label: t("reinstate"),
          icon: HiOutlineCheckCircle,
          onClick: onReinstate,
        },
  ];

  return <KebabMenu actions={actions} label={tRows("rowActionsFor", { name: member.full_name })} />;
};

const inviteStatusTone = (
  status: AdminInvite["status"],
): "amber" | "emerald" | "rose" | "gray" => {
  switch (status) {
    case "pending":
      return "amber";
    case "expired":
      return "gray";
    default:
      return "gray";
  }
};

export default AdminTeam;
