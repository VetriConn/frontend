"use client";

import { useState } from "react";
import Link from "next/link";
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
  ROLE_LABEL,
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
import { formatDate, formatRelativeTime } from "@/lib/date-utils";

// "Never" is the meaningful absence here (an invite not yet accepted),
// which the shared helper's "Recently" fallback would misstate.
const formatRelative = (iso?: string) => (iso ? formatRelativeTime(iso) : "Never");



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
const teamActionError = (caught: unknown): StepUpRefusal =>
  stepUpRefusal(
    caught,
    "Couldn't update the admin team. Check your connection and try again.",
  );

const AdminTeam = () => {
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
        title: "Invite sent",
        description: `${email} will receive a one-time link.`,
      });
      setInviteOpen(false);
    } catch (caught) {
      const refusal = teamActionError(caught);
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
        title: "Invite resent",
        description: `${invite.email}`,
      });
    } catch {
      showToast({ type: "error", title: "Couldn't resend invite" });
    }
  };

  const handleRevoke = async (invite: AdminInvite) => {
    try {
      await revokeAdminInvite(invite.id);
      await mutate();
      showToast({ type: "success", title: "Invite revoked" });
    } catch {
      showToast({ type: "error", title: "Couldn't revoke invite" });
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
        title: `${roleTarget.full_name} is now ${ROLE_LABEL[role]}`,
      });
      setRoleTarget(null);
    } catch (caught) {
      setRoleRefusal(teamActionError(caught));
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
        showToast({ type: "success", title: `${member.full_name} suspended` });
      } else {
        await reinstateAdminMember(member.id, creds);
        showToast({ type: "success", title: `${member.full_name} reinstated` });
      }
      await mutate();
      setStepUp(null);
    } catch (caught) {
      setStepUpRefusal(teamActionError(caught));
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
        title="Admin Team"
        description="Manage who can access the admin console."
        actions={
          isSuper ? (
            <button
              onClick={() => setInviteOpen(true)}
              className="inline-flex items-center gap-2 bg-primary text-white px-4 py-2.5 rounded-xl text-sm font-semibold hover:bg-primary-hover transition-colors shadow-[0_8px_20px_-12px_rgba(229,62,62,0.7)]"
            >
              <HiOutlineUserPlus className="w-4 h-4" />
              Invite Admin
            </button>
          ) : undefined
        }
      />

      {/* Stats */}
      <AdminStatRow>
        <AdminStatCard
          icon={HiOutlineUsers}
          label="Total Admins"
          value={stats.total}
          tone="indigo"
        />
        <AdminStatCard
          icon={HiOutlineShieldCheck}
          label="Active"
          value={stats.active}
          tone="emerald"
        />
        <AdminStatCard
          icon={HiOutlineClock}
          label="Pending Invites"
          value={stats.pendingInvites}
          tone="amber"
        />
        <AdminStatCard
          icon={HiOutlineExclamationTriangle}
          label="2FA Off"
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
            View audit log
            <HiOutlineArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
          </Link>
          <Link
            href="/admin/telemetry"
            className="group inline-flex items-center gap-2 text-sm font-semibold text-primary hover:text-primary-hover"
          >
            View traffic
            <HiOutlineArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
          </Link>
        </div>
      )}

      {/* Members */}
      <section className="space-y-3">
        <h2 className="text-sm font-semibold text-gray-700">Members</h2>
        <AdminTablePanel>
          <AdminTable>
            <AdminTableHead>
              <AdminTableTh>Name</AdminTableTh>
              <AdminTableTh>Email</AdminTableTh>
              <AdminTableTh>Role</AdminTableTh>
              <AdminTableTh>Status</AdminTableTh>
              <AdminTableTh>2FA</AdminTableTh>
              <AdminTableTh>Last Sign-in</AdminTableTh>
              <AdminTableTh align="right">Actions</AdminTableTh>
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
                          {ROLE_LABEL[m.role]}
                        </StatusPill>
                      </AdminTableTd>
                      <AdminTableTd>
                        <StatusPill
                          tone={m.status === "active" ? "emerald" : "rose"}
                        >
                          {m.status === "active" ? "Active" : "Suspended"}
                        </StatusPill>
                      </AdminTableTd>
                      <AdminTableTd>
                        {m.two_factor_enabled ? (
                          <span className="text-xs font-semibold text-emerald-600">
                            On
                          </span>
                        ) : (
                          <span className="text-xs font-semibold text-rose-600">
                            Off
                          </span>
                        )}
                      </AdminTableTd>
                      <AdminTableTd className="text-gray-600 tabular-nums">
                        {formatRelative(m.lastSignInAt)}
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
            <AdminLoadError what="the team" onRetry={() => mutate()} />
          )}
          {!isLoading && !isError && members.length === 0 && (
            <AdminEmptyState
              title="No admins yet"
              description="Invite your first admin to get started."
              icon={HiOutlineUsers}
            />
          )}
        </AdminTablePanel>
      </section>

      {/* Invites */}
      <section className="space-y-3">
        <h2 className="text-sm font-semibold text-gray-700">Invites</h2>
        <AdminTablePanel>
          <AdminTable>
            <AdminTableHead>
              <AdminTableTh>Email</AdminTableTh>
              <AdminTableTh>Role</AdminTableTh>
              <AdminTableTh>Status</AdminTableTh>
              <AdminTableTh>Invited By</AdminTableTh>
              <AdminTableTh>Sent</AdminTableTh>
              <AdminTableTh>Expires</AdminTableTh>
              <AdminTableTh align="right">Actions</AdminTableTh>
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
                      <AdminTableTd>{ROLE_LABEL[inv.role]}</AdminTableTd>
                      <AdminTableTd>
                        <StatusPill tone={inviteStatusTone(inv.status)}>
                          {inviteStatusLabel(inv.status)}
                        </StatusPill>
                      </AdminTableTd>
                      <AdminTableTd className="text-gray-600">
                        {inv.invitedBy.name}
                      </AdminTableTd>
                      <AdminTableTd className="text-gray-600">
                        {formatDate(inv.invitedAt)}
                      </AdminTableTd>
                      <AdminTableTd className="text-gray-600">
                        {formatDate(inv.expiresAt)}
                      </AdminTableTd>
                      <AdminTableTd align="right">
                        {isSuper ? (
                          <KebabMenu
                            label={`Actions for ${inv.email}`}
                            actions={[
                              {
                                label: "Resend invite",
                                icon: HiOutlineEnvelopeOpen,
                                onClick: () => handleResend(inv),
                              },
                              {
                                label: "Revoke invite",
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
              title="No invites"
              description="When you invite admins, they'll show up here."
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
              ? "Suspend this admin?"
              : "Reinstate this admin?"
          }
          description={
            stepUp.kind === "suspend"
              ? `${stepUp.member.full_name} will be signed out everywhere and unable to sign back in.`
              : `${stepUp.member.full_name} will regain admin access.`
          }
          confirmLabel={
            stepUp.kind === "suspend" ? "Suspend Admin" : "Reinstate"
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
  if (!isSuper) return <span className="text-xs text-gray-400"> - </span>;
  const isSelf = currentUserId && member.id === currentUserId;
  if (isSelf) return <span className="text-xs text-gray-400">You</span>;

  // The last super admin can't be demoted or suspended — that would lock the
  // org out of team management.
  const lockedReason = isLastSuperAdmin
    ? "Can't change the last super admin"
    : null;

  const actions: KebabAction[] = [
    {
      label: "Change role",
      icon: HiOutlineAdjustmentsHorizontal,
      onClick: onChangeRole,
      disabled: !!lockedReason,
    },
    member.status === "active"
      ? {
          label: "Suspend",
          icon: HiOutlineNoSymbol,
          danger: true,
          onClick: onSuspend,
          disabled: !!lockedReason,
        }
      : {
          label: "Reinstate",
          icon: HiOutlineCheckCircle,
          onClick: onReinstate,
        },
  ];

  return <KebabMenu actions={actions} label={`Actions for ${member.full_name}`} />;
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

const inviteStatusLabel = (status: AdminInvite["status"]) => {
  switch (status) {
    case "pending":
      return "Pending";
    case "expired":
      return "Expired";
    default:
      return status;
  }
};

export default AdminTeam;
