"use client";

import { useState } from "react";
import clsx from "clsx";
import { useTranslations } from "next-intl";
import {
  HiOutlineUserPlus,
  HiOutlineTrash,
  HiOutlineKey,
  HiOutlineClock,
  HiOutlineCheckCircle,
} from "react-icons/hi2";
import {
  inviteMember,
  removeMember,
  revokeCompanyInvite,
  transferOwnership,
  type Company,
  type CompanyMember,
  type CompanyRole,
} from "@/lib/api";
import { useToaster } from "@/components/ui/Toaster";
import { FormField } from "@/components/ui/FormField";
import { CustomDropdown } from "@/components/ui/CustomDropdown";
import { PANEL_SURFACE } from "@/components/ui/panelStyles";

/**
 * Hiring-team management for a company.
 *
 * Permissions mirror the server: owners and admins can invite, only the owner
 * can remove, and the owner can never be removed. Actions the viewer can't
 * take are hidden rather than shown-and-rejected.
 */

interface CompanyTeamProps {
  company: Company;
  myRole: CompanyRole | null;
  /** Used to label the viewer's own row, since the API returns ids, not names. */
  myUserId?: string;
  onChanged: () => void;
}

const memberKey = (member: CompanyMember, index: number) =>
  member.user_id || member.invited_email || `member-${index}`;

const CompanyTeam = ({
  company,
  myRole,
  myUserId,
  onChanged,
}: CompanyTeamProps) => {
  const t = useTranslations("App.companies.team");
  const tRoles = useTranslations("App.companies.roles");
  const { showToast } = useToaster();

  const [inviteOpen, setInviteOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<string>("recruiter");
  const [inviteError, setInviteError] = useState<string | null>(null);
  const [isInviting, setIsInviting] = useState(false);
  const [removingId, setRemovingId] = useState<string | null>(null);
  const [transferringId, setTransferringId] = useState<string | null>(null);

  const canInvite = myRole === "owner" || myRole === "admin";
  const canRemove = myRole === "owner";
  // A company has exactly one owner and the owner cannot be removed, so
  // handing it over is the only way for one to step back.
  const canTransfer = myRole === "owner";

  const handleInvite = async (event: React.FormEvent) => {
    event.preventDefault();
    setInviteError(null);

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setInviteError(t("emailInvalid"));
      return;
    }

    setIsInviting(true);
    try {
      await inviteMember(
        company._id,
        email.trim(),
        role as Exclude<CompanyRole, "owner">,
      );
      showToast({
        type: "success",
        title: t("sentTitle"),
        description: t("sentDescription", { email: email.trim() }),
      });
      setEmail("");
      setRole("recruiter");
      setInviteOpen(false);
      onChanged();
    } catch (err) {
      setInviteError(
        err instanceof Error ? err.message : t("sendFailed"),
      );
    } finally {
      setIsInviting(false);
    }
  };

  const handleTransfer = async (member: CompanyMember) => {
    if (!member.user_id) return;

    const who = member.invited_email || t("thisTeammate");
    const confirmed = window.confirm(
      t("confirmTransfer", { who, company: company.name }),
    );
    if (!confirmed) return;

    setTransferringId(member.user_id);
    try {
      await transferOwnership(company._id, member.user_id);
      showToast({
        type: "success",
        title: t("transferredTitle"),
        description: t("transferredDescription", {
          who,
          company: company.name,
        }),
      });
      onChanged();
    } catch (err) {
      showToast({
        type: "error",
        title: t("transferFailed"),
        description:
          err instanceof Error ? err.message : t("tryAgain"),
      });
    } finally {
      setTransferringId(null);
    }
  };

  // Pending invites used to be action-less: a mistyped address sat as
  // "Invite pending" until it expired, un-cancellable, and blocked
  // re-inviting the correct one.
  const handleRevokeInvite = async (member: CompanyMember, resend: boolean) => {
    if (!member.invited_email) return;
    setRemovingId(member.invited_email);
    try {
      await revokeCompanyInvite(company._id, member.invited_email);
      if (resend) {
        await inviteMember(
          company._id,
          member.invited_email,
          (member.role === "owner" ? "admin" : member.role) as "admin" | "recruiter",
        );
        showToast({
          type: "success",
          title: t("resentTitle"),
          description: t("resentDescription", { email: member.invited_email }),
        });
      } else {
        showToast({
          type: "success",
          title: t("cancelledTitle"),
          description: t("cancelledDescription", {
            email: member.invited_email,
          }),
        });
      }
      onChanged();
    } catch (err) {
      showToast({
        type: "error",
        title: resend ? t("resendFailed") : t("cancelFailed"),
        description:
          err instanceof Error ? err.message : t("tryAgain"),
      });
    } finally {
      setRemovingId(null);
    }
  };

  const handleRemove = async (member: CompanyMember) => {
    if (!member.user_id) return;

    // A single stray click must not eject a teammate - same rule as every
    // other destructive action in the app.
    const who = member.invited_email || t("thisTeammate");
    const confirmed = window.confirm(
      t("confirmRemove", { who, company: company.name }),
    );
    if (!confirmed) return;

    setRemovingId(member.user_id);
    try {
      await removeMember(company._id, member.user_id);
      showToast({
        type: "success",
        title: t("removedTitle"),
        description: t("removedDescription"),
      });
      onChanged();
    } catch (err) {
      showToast({
        type: "error",
        title: t("removeFailed"),
        description:
          err instanceof Error ? err.message : t("tryAgain"),
      });
    } finally {
      setRemovingId(null);
    }
  };

  return (
    <section className={`${PANEL_SURFACE} p-6`}>
      <div className="flex flex-wrap items-start justify-between gap-3 mb-1">
        <h2 className="text-lg font-semibold text-gray-900">{t("heading")}</h2>
        {canInvite && !inviteOpen && (
          <button
            type="button"
            onClick={() => setInviteOpen(true)}
            className="inline-flex items-center gap-2 py-2 px-3.5 bg-primary hover:bg-primary-hover text-white font-medium text-sm rounded-lg transition-colors"
          >
            <HiOutlineUserPlus className="w-4 h-4" />
            {t("inviteTeammate")}
          </button>
        )}
      </div>
      <p className="text-sm text-gray-500 mb-5">
        {t("intro")}
      </p>

      {inviteOpen && (
        <form
          onSubmit={handleInvite}
          className="bg-gray-50 border border-gray-200 rounded-lg p-4 mb-5"
          noValidate
        >
          <FormField
            label={t("emailLabel")}
            name="invite_email"
            type="email"
            value={email}
            onChange={setEmail}
            error={inviteError ?? undefined}
            placeholder={t("emailPlaceholder")}
            required
          />

          <CustomDropdown
            label={t("roleLabel")}
            name="invite_role"
            placeholder={t("rolePlaceholder")}
            value={role}
            onChange={setRole}
            options={[
              { value: "recruiter", label: t("roleRecruiter") },
              { value: "admin", label: t("roleAdmin") },
            ]}
          />

          <div className="flex gap-3">
            <button
              type="submit"
              disabled={isInviting}
              className="py-2.5 px-4 bg-primary hover:bg-primary-hover disabled:opacity-60 disabled:cursor-not-allowed text-white font-semibold text-sm rounded-lg transition-colors"
            >
              {isInviting ? t("sending") : t("send")}
            </button>
            <button
              type="button"
              onClick={() => {
                setInviteOpen(false);
                setInviteError(null);
              }}
              className="py-2.5 px-4 bg-white border border-gray-200 hover:bg-gray-50 text-gray-700 font-semibold text-sm rounded-lg transition-colors"
            >
              {t("cancel")}
            </button>
          </div>
        </form>
      )}

      <ul className="flex flex-col divide-y divide-gray-100">
        {company.members?.map((member, index) => {
          const isInvited = member.status === "invited";
          const isOwner = member.role === "owner";

          return (
            <li
              key={memberKey(member, index)}
              className="flex flex-wrap items-center gap-3 py-3 first:pt-0 last:pb-0"
            >
              <div className="min-w-0 flex-1">
                {/* Members who joined by invite keep their invited_email, but
                    the owner never had one and the API returns ids rather than
                    names - so an unlabelled row would show a raw ObjectId. */}
                <p className="text-sm font-medium text-gray-900 truncate">
                  {member.invited_email ||
                    (member.user_id && member.user_id === myUserId
                      ? t("you")
                      : member.role === "owner"
                        ? t("companyOwner")
                        : t("teammate"))}
                </p>
                <p className="text-xs text-gray-500">
                  {tRoles(member.role)}
                </p>
              </div>

              <span
                className={clsx(
                  "inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full",
                  isInvited
                    ? "bg-amber-50 text-amber-700 ring-1 ring-amber-200/70"
                    : "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/70",
                )}
              >
                {isInvited ? (
                  <>
                    <HiOutlineClock className="w-3.5 h-3.5" />
                    {t("pending")}
                  </>
                ) : (
                  <>
                    <HiOutlineCheckCircle className="w-3.5 h-3.5" />
                    {t("active")}
                  </>
                )}
              </span>

              {canTransfer && !isOwner && !isInvited && member.user_id && (
                <button
                  type="button"
                  onClick={() => handleTransfer(member)}
                  disabled={transferringId === member.user_id}
                  aria-label={t("makeOwnerAria", {
                    who: member.invited_email || t("teammateFallback"),
                  })}
                  title={t("makeOwner")}
                  className="p-2 text-gray-400 hover:text-primary hover:bg-red-50 rounded-lg transition-colors disabled:opacity-50 min-h-[44px] min-w-[44px] flex items-center justify-center"
                >
                  <HiOutlineKey className="w-4 h-4" />
                </button>
              )}

              {canRemove && !isOwner && member.user_id && (
                <button
                  type="button"
                  onClick={() => handleRemove(member)}
                  disabled={removingId === member.user_id}
                  aria-label={t("removeAria", {
                    who: member.invited_email || t("teammateFallback"),
                  })}
                  className="p-2 text-gray-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors disabled:opacity-50 min-h-[44px] min-w-[44px] flex items-center justify-center"
                >
                  <HiOutlineTrash className="w-4 h-4" />
                </button>
              )}

              {canInvite && isInvited && member.invited_email && (
                <>
                  <button
                    type="button"
                    onClick={() => handleRevokeInvite(member, true)}
                    disabled={removingId === member.invited_email}
                    className="text-sm font-medium text-gray-500 hover:text-primary underline-offset-2 hover:underline bg-transparent border-none cursor-pointer min-h-[44px] disabled:opacity-50"
                  >
                    {t("resend")}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRevokeInvite(member, false)}
                    disabled={removingId === member.invited_email}
                    aria-label={t("cancelInviteAria", {
                      email: member.invited_email,
                    })}
                    className="text-sm font-medium text-gray-500 hover:text-rose-600 underline-offset-2 hover:underline bg-transparent border-none cursor-pointer min-h-[44px] disabled:opacity-50"
                  >
                    {t("cancelInvite")}
                  </button>
                </>
              )}
            </li>
          );
        })}
      </ul>

      {!company.members?.length && (
        <p className="text-sm text-gray-500 py-4">
          {t("empty")}
        </p>
      )}
    </section>
  );
};

export default CompanyTeam;
