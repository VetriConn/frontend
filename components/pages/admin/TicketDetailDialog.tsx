"use client";

import { useEffect, useRef, useState } from "react";
import clsx from "clsx";
import { useFormatter, useTranslations } from "next-intl";
import { useModalFocus } from "@/hooks/useModalFocus";
import {
  HiOutlineXMark,
  HiOutlineChatBubbleLeftRight,
  HiOutlineCheckCircle,
} from "react-icons/hi2";
import {
  type AdminTicket,
  type TicketStatus,
  type TicketPriority,
  replyToAdminTicket,
  resolveAdminTicket,
  closeAdminTicket,
} from "@/hooks/useAdminSupport";
import { useToaster } from "@/components/ui/Toaster";
import { localizedDay } from "@/lib/date-utils";
import { PANEL_SURFACE } from "@/components/ui/panelStyles";

// ─── Pill styles (match the rest of the admin shell) ────────────────────────

const STATUS_TONE: Record<TicketStatus, string> = {
  open: "bg-amber-50 text-amber-700 ring-amber-200/70",
  in_progress: "bg-indigo-50 text-indigo-700 ring-indigo-200/70",
  resolved: "bg-emerald-50 text-emerald-700 ring-emerald-200/70",
  closed: "bg-gray-100 text-gray-600 ring-gray-200/70",
};

const PRIORITY_TONE: Record<TicketPriority, string> = {
  low: "bg-gray-100 text-gray-700 ring-gray-200/70",
  medium: "bg-indigo-50 text-indigo-700 ring-indigo-200/70",
  high: "bg-rose-50 text-rose-700 ring-rose-200/70",
  critical: "bg-rose-600 text-white ring-rose-700/30",
};


// ─── Component ───────────────────────────────────────────────────────────────

interface TicketDetailDialogProps {
  ticket: AdminTicket | null;
  onClose: () => void;
  onTicketChange: (next: AdminTicket) => void;
}

const TicketDetailDialog = ({
  ticket,
  onClose,
  onTicketChange,
}: TicketDetailDialogProps) => {
  const t = useTranslations("Admin.people.ticket");
  const tCommon = useTranslations("Admin.people");
  const format = useFormatter();
  const day = (value: string) => localizedDay(format.dateTime, value) || "-";
  const { showToast } = useToaster();
  const [reply, setReply] = useState("");
  const [busy, setBusy] = useState<null | "reply" | "resolve" | "close">(null);
  const responsesRef = useRef<HTMLDivElement>(null);

  // Reset state per ticket
  useEffect(() => {
    setReply("");
  }, [ticket?.id]);

  // Escape/scroll-lock plus focus: trap Tab inside, move focus in on open,
  // restore it to the opening row after close — the same contract as the
  // other admin dialogs, via useModalFocus.
  const panelRef = useModalFocus(!!ticket, onClose, {
    closeDisabled: busy !== null,
  });

  if (!ticket) return null;

  const isClosed = ticket.status === "closed";

  const handleSendReply = async () => {
    const message = reply.trim();
    if (!message || isClosed) return;
    setBusy("reply");
    try {
      const newResponse = await replyToAdminTicket(ticket.id, message);
      const next: AdminTicket = {
        ...ticket,
        status: ticket.status === "open" ? "in_progress" : ticket.status,
        updatedAt: newResponse.createdAt,
        responses: [...ticket.responses, newResponse],
      };
      onTicketChange(next);
      setReply("");
      // Scroll to the latest message
      setTimeout(() => {
        responsesRef.current?.scrollTo({
          top: responsesRef.current.scrollHeight,
          behavior: "smooth",
        });
      }, 0);
      showToast({ type: "success", title: t("replySent") });
    } catch {
      showToast({ type: "error", title: t("replyFailed") });
    } finally {
      setBusy(null);
    }
  };

  const handleResolve = async () => {
    if (ticket.status === "resolved" || isClosed) return;
    setBusy("resolve");
    try {
      await resolveAdminTicket(ticket.id);
      onTicketChange({ ...ticket, status: "resolved" });
      showToast({ type: "success", title: t("resolved") });
    } catch {
      showToast({ type: "error", title: t("updateFailed") });
    } finally {
      setBusy(null);
    }
  };

  const handleClose = async () => {
    if (isClosed) return;
    setBusy("close");
    try {
      await closeAdminTicket(ticket.id);
      onTicketChange({ ...ticket, status: "closed" });
      showToast({ type: "success", title: t("closed") });
    } catch {
      showToast({ type: "error", title: t("closeFailed") });
    } finally {
      setBusy(null);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="ticket-dialog-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 animate-fadeIn"
    >
      <div
        className="absolute inset-0 bg-black/50"
        onClick={() => busy === null && onClose()}
      />
      <div
        ref={panelRef}
        className="relative w-full max-w-2xl bg-white rounded-2xl shadow-xl border border-gray-200 overflow-hidden flex flex-col max-h-[90vh]"
      >
        {/* Header */}
        <div className="px-5 md:px-6 py-4 border-b border-gray-100 flex items-start gap-3 shrink-0">
          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2 mb-2">
              <span className="text-[0.6875rem] font-semibold text-gray-500 tracking-wider tabular-nums">
                {ticket.reference}
              </span>
              <span
                className={clsx(
                  "inline-flex items-center px-2 py-0.5 rounded-full text-[0.6875rem] font-semibold ring-1",
                  STATUS_TONE[ticket.status],
                )}
              >
                {t(`status.${ticket.status}`)}
              </span>
              <span
                className={clsx(
                  "inline-flex items-center px-2 py-0.5 rounded-full text-[0.6875rem] font-semibold ring-1",
                  PRIORITY_TONE[ticket.priority],
                )}
              >
                {t(`priority.${ticket.priority}`)}
              </span>
            </div>
            <h2
              id="ticket-dialog-title"
              className="text-lg md:text-xl font-bold text-gray-900 tracking-tight"
            >
              {ticket.subject}
            </h2>
          </div>
          <button
            onClick={() => busy === null && onClose()}
            className="shrink-0 p-1.5 rounded-lg text-gray-400 hover:bg-gray-100 hover:text-gray-700 disabled:opacity-50"
            aria-label={tCommon("close")}
            disabled={busy !== null}
          >
            <HiOutlineXMark className="w-5 h-5" />
          </button>
        </div>

        {/* Body — scrollable */}
        <div className="flex-1 overflow-y-auto px-5 md:px-6 py-5 space-y-5">
          {/* Meta grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2 text-sm rounded-xl bg-gray-50 border border-gray-100 px-4 py-3">
            <MetaRow label={t("submittedBy")} value={ticket.submitter.name} />
            <MetaRow label={t("email")} value={ticket.submitter.email} />
            <MetaRow label={t("typeLabel")} value={t(`type.${ticket.type}`)} />
            <MetaRow label={t("date")} value={day(ticket.createdAt)} />
          </div>

          {/* Description */}
          <section>
            <h3 className="text-sm font-semibold text-gray-900">{t("description")}</h3>
            <div className={`${PANEL_SURFACE} mt-1.5 px-3.5 py-3 text-sm text-gray-700 leading-relaxed whitespace-pre-line`}>
              {ticket.description}
            </div>
          </section>

          {/* Responses */}
          <section>
            <h3 className="text-sm font-semibold text-gray-900">{t("responses")}</h3>
            <div ref={responsesRef} className="mt-1.5 space-y-2.5">
              {ticket.responses.length === 0 ? (
                <p className="text-xs text-gray-500 italic">
                  {t("noResponses")}
                </p>
              ) : (
                ticket.responses.map((r) => (
                  <div
                    key={r.id}
                    className={clsx(
                      "rounded-xl px-3.5 py-3 border",
                      r.author === "admin"
                        ? "bg-rose-50/40 border-rose-100"
                        : "bg-gray-50 border-gray-100",
                    )}
                  >
                    <div className="flex items-center justify-between gap-3 mb-1">
                      <span
                        className={clsx(
                          "text-xs font-semibold",
                          r.author === "admin"
                            ? "text-primary"
                            : "text-gray-700",
                        )}
                      >
                        {r.authorName}
                      </span>
                      <span className="text-[0.6875rem] text-gray-500 tabular-nums">
                        {day(r.createdAt)}
                      </span>
                    </div>
                    <p className="text-sm text-gray-700 leading-relaxed whitespace-pre-line">
                      {r.message}
                    </p>
                  </div>
                ))
              )}
            </div>
          </section>

          {/* Reply */}
          {!isClosed && (
            <section>
              <h3 className="text-sm font-semibold text-gray-900">{t("reply")}</h3>
              <textarea
                value={reply}
                onChange={(e) => setReply(e.target.value)}
                rows={4}
                placeholder={t("replyPlaceholder")}
                className="mt-1.5 w-full px-3.5 py-2.5 text-sm border border-rose-200 rounded-xl outline-none focus:border-primary focus:ring-2 focus:ring-primary/30 resize-none"
              />
            </section>
          )}
        </div>

        {/* Footer actions */}
        <div className="px-5 md:px-6 py-3 bg-gray-50 border-t border-gray-100 flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex flex-wrap gap-2">
            <button
              onClick={handleResolve}
              disabled={
                busy !== null ||
                ticket.status === "resolved" ||
                ticket.status === "closed"
              }
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-semibold border border-gray-200 bg-white text-gray-800 hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              <HiOutlineCheckCircle className="w-4 h-4 text-emerald-500" />
              {busy === "resolve" ? t("saving") : t("markResolved")}
            </button>
            <button
              onClick={handleClose}
              disabled={busy !== null || isClosed}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-semibold bg-rose-600 text-white hover:bg-rose-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {busy === "close" ? t("closing") : t("closeTicket")}
            </button>
          </div>
          <button
            onClick={handleSendReply}
            disabled={busy !== null || reply.trim().length === 0 || isClosed}
            className="inline-flex items-center gap-2 bg-primary text-white px-4 py-2 rounded-lg text-sm font-semibold hover:bg-primary-hover transition-colors shadow-[0_8px_20px_-12px_rgba(229,62,62,0.7)] disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <HiOutlineChatBubbleLeftRight className="w-4 h-4" />
            {busy === "reply" ? t("sending") : t("sendReply")}
          </button>
        </div>
      </div>
    </div>
  );
};

const MetaRow = ({ label, value }: { label: string; value: string }) => (
  <div className="flex items-baseline gap-2">
    <span className="text-xs font-semibold text-gray-500 shrink-0">
      {label}
    </span>
    <span className="text-sm text-gray-900 truncate">{value}</span>
  </div>
);

export default TicketDetailDialog;
