"use client";

import { useState } from "react";
import {
  HiOutlineArrowTopRightOnSquare,
  HiOutlineArrowUturnLeft,
  HiOutlineCalendarDays,
  HiOutlinePencilSquare,
  HiOutlinePlus,
  HiOutlineTrash,
  HiOutlineXCircle,
} from "react-icons/hi2";
import {
  AdminEmptyState,
  AdminFilterTabs,
  AdminLoadError,
  AdminPageHeader,
  AdminPagination,
  AdminTable,
  AdminTableBody,
  AdminTableHead,
  AdminTablePanel,
  AdminTableRow,
  AdminTableTd,
  AdminTableTh,
  StatusPill,
} from "./AdminTablePanel";
import KebabMenu, { type KebabAction } from "./KebabMenu";
import ConfirmDialog from "./ConfirmDialog";
import EventFormDialog from "./EventFormDialog";
import { CANCEL_EVENT_CONFIRM, DELETE_EVENT_CONFIRM } from "./confirmCopy";
import { useToaster } from "@/components/ui/Toaster";
import { useAdminEvents } from "@/hooks/useAdminEvents";
import { adminDeleteEvent, adminUpdateEvent } from "@/lib/api/events";
import { isApiStatus } from "@/lib/api/client";
import { EVENT_STATUSES, type EventRecord, type EventStatus } from "@/types/event";
import {
  EVENT_STATUS_TONES,
  adminEventLabel,
} from "@/lib/event-fields";
import {
  formatEventDate,
  formatEventTime,
  isUpcoming,
  timeZoneAbbreviation,
} from "@/lib/event-datetime";
import { regionName } from "@/lib/regions";

type StatusTab = EventStatus | "all";

const TABS: readonly { value: StatusTab; label: string }[] = [
  { value: "all", label: "All" },
  ...EVENT_STATUSES.map((status) => ({
    value: status as StatusTab,
    label: adminEventLabel(status),
  })),
];

/** What a confirm dialog is currently asking about. */
type Pending =
  | { kind: "cancel"; event: EventRecord }
  | { kind: "delete"; event: EventRecord }
  | null;

const EventsManager = () => {
  const [tab, setTab] = useState<StatusTab>("all");
  const [page, setPage] = useState(1);
  const { events, pagination, isLoading, isError, mutate } = useAdminEvents(
    tab,
    page,
  );
  const { showToast } = useToaster();

  const [editing, setEditing] = useState<EventRecord | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  /*
    Bumped on every open, and used as the form dialog's `key`.

    That makes each opening a fresh mount, so the form seeds itself from
    `event` in its useState initialisers rather than reseeding in an effect.
    It also means reopening the SAME event after closing it unsaved shows the
    stored values again instead of the abandoned edits, which keying on the
    event's id alone would not.
  */
  const [formKey, setFormKey] = useState(0);
  const [pending, setPending] = useState<Pending>(null);
  const [busy, setBusy] = useState(false);

  const openForm = (target: EventRecord | null) => {
    setEditing(target);
    setFormKey((current) => current + 1);
    setFormOpen(true);
  };

  const changeTab = (next: StatusTab) => {
    setTab(next);
    // Page 4 of "all" is rarely page 4 of "draft", and landing past the end
    // shows an empty table that reads as "there are none".
    setPage(1);
  };

  /** Shared handling for every status change the row actions make. */
  const setStatus = async (
    event: EventRecord,
    patch: Parameters<typeof adminUpdateEvent>[1],
    success: string,
  ) => {
    setBusy(true);
    try {
      await adminUpdateEvent(event._id, patch);
      showToast({ type: "success", title: success, description: event.title });
      await mutate();
      setPending(null);
    } catch (caught) {
      // The same 409 the editor handles, from a one-click action. There is no
      // typed-in work to protect here, so the honest thing is to say what
      // happened and refresh, which shows whatever the other admin's change
      // left behind.
      if (isApiStatus(caught, 409)) {
        showToast({
          type: "error",
          title: "Somebody else changed this event",
          description: "The table has been refreshed. Try again.",
        });
        await mutate();
      } else {
        showToast({
          type: "error",
          title: "Couldn't update the event",
          description:
            caught instanceof Error ? caught.message : undefined,
        });
      }
    } finally {
      setBusy(false);
    }
  };

  const handleCancel = async (reason?: string) => {
    if (pending?.kind !== "cancel" || !reason) return;
    // cancellation_reason is refused unless status is cancelled in the SAME
    // body, so the two always travel together.
    await setStatus(
      pending.event,
      { status: "cancelled", cancellation_reason: reason },
      "Event cancelled",
    );
  };

  const handleDelete = async (reason?: string) => {
    if (pending?.kind !== "delete" || !reason) return;
    setBusy(true);
    try {
      await adminDeleteEvent(pending.event._id, reason);
      showToast({
        type: "success",
        title: "Event deleted",
        description: pending.event.title,
      });
      await mutate();
      setPending(null);
    } catch (caught) {
      showToast({
        type: "error",
        title: "Couldn't delete the event",
        description: caught instanceof Error ? caught.message : undefined,
      });
    } finally {
      setBusy(false);
    }
  };

  const rowActions = (event: EventRecord): KebabAction[] => {
    const actions: KebabAction[] = [
      {
        label: "Edit",
        icon: HiOutlinePencilSquare,
        onClick: () => openForm(event),
      },
    ];

    if (event.status === "draft") {
      actions.push({
        label: "Publish",
        icon: HiOutlineArrowTopRightOnSquare,
        onClick: () =>
          setStatus(event, { status: "published" }, "Event published"),
      });
    }

    if (event.status === "published") {
      actions.push({
        label: "Cancel event",
        icon: HiOutlineXCircle,
        danger: true,
        onClick: () => setPending({ kind: "cancel", event }),
      });
    }

    if (event.status === "cancelled") {
      actions.push({
        // Reinstating sends status alone. The controller clears
        // cancellation_reason itself whenever the status moves off cancelled,
        // so sending a null for it here would be redundant, and sending the
        // reason would be refused.
        label: "Reinstate",
        icon: HiOutlineArrowUturnLeft,
        onClick: () =>
          setStatus(event, { status: "published" }, "Event reinstated"),
      });
    }

    if (event.status !== "draft") {
      actions.push({
        label: "View public page",
        icon: HiOutlineArrowTopRightOnSquare,
        onClick: () =>
          // The console is outside the locale segment and the public site is
          // inside it, so this needs the prefix written out. English, because
          // that is the console's language.
          window.open(`/en/events/${event._id}`, "_blank", "noopener"),
      });
    }

    actions.push({
      label: "Delete",
      icon: HiOutlineTrash,
      danger: true,
      onClick: () => setPending({ kind: "delete", event }),
    });

    return actions;
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <AdminPageHeader
        title="Events"
        description="Career fairs, workshops and commemorations on the public events list"
        actions={
          <button
            type="button"
            onClick={() => openForm(null)}
            className="inline-flex items-center gap-2 px-4 py-2 min-h-[44px] rounded-lg bg-primary text-white text-sm font-semibold hover:bg-primary-hover transition-colors"
          >
            <HiOutlinePlus className="w-4 h-4" aria-hidden="true" />
            New event
          </button>
        }
      />

      <AdminFilterTabs
        label="Event status"
        tabs={TABS}
        value={tab}
        onChange={changeTab}
      />

      <AdminTablePanel>
        <AdminTable>
          <AdminTableHead>
            <AdminTableTh>Event</AdminTableTh>
            <AdminTableTh>When</AdminTableTh>
            <AdminTableTh>Where</AdminTableTh>
            {/* Its own column only from xl. Below that the category rides
                under the title: six columns need 816px, and between the
                sidebar and the page padding a 1024px window has 702 and a
                768px one has 718, so the Actions column, the only way to
                edit, publish, cancel or delete, sat off-screen behind a
                sideways scroll. Five columns fit both. */}
            <AdminTableTh className="hidden xl:table-cell">Category</AdminTableTh>
            <AdminTableTh>Status</AdminTableTh>
            <AdminTableTh align="right">Actions</AdminTableTh>
          </AdminTableHead>
          <AdminTableBody>
            {isLoading
              ? Array.from({ length: 4 }).map((_, row) => (
                  // Written out here rather than through AdminRowSkeleton,
                  // which draws N identical cells and cannot hide one. With
                  // Category folded away below xl, six plain cells sat under
                  // five headers while the list loaded and every column
                  // shifted when the rows arrived. Same cell and bar as the
                  // shared skeleton, with the fourth cell hidden where the
                  // Category column is.
                  <tr key={row}>
                    {Array.from({ length: 6 }).map((_, cell) => (
                      <td
                        key={cell}
                        className={
                          cell === 3
                            ? "hidden xl:table-cell px-5 md:px-6 py-4"
                            : "px-5 md:px-6 py-4"
                        }
                      >
                        <div className="h-3.5 w-2/3 bg-gray-100 rounded animate-shimmer" />
                      </td>
                    ))}
                  </tr>
                ))
              : events.map((event) => {
                  // Every time in this table is rendered in the EVENT's zone,
                  // not the admin's. An admin in Vancouver checking a Toronto
                  // career fair has to see the hour it starts for the people
                  // attending it, or they cannot tell whether it is right.
                  const date = formatEventDate(
                    event.starts_at,
                    event.timezone,
                  );
                  const time = formatEventTime(
                    event.starts_at,
                    event.timezone,
                  );
                  const zone = timeZoneAbbreviation(
                    event.starts_at,
                    event.timezone,
                  );
                  const place =
                    [event.city, regionName("Canada", event.state_province)]
                      .filter(Boolean)
                      .join(", ") || adminEventLabel(event.format);

                  return (
                    <AdminTableRow key={event._id}>
                      <AdminTableTd className="font-semibold text-gray-900">
                        {event.title}
                        {!isUpcoming(event.ends_at) && (
                          <span className="ml-2 text-xs font-normal text-gray-500">
                            past
                          </span>
                        )}
                        <span className="block text-xs font-normal text-gray-500 xl:hidden">
                          {adminEventLabel(event.category)}
                        </span>
                      </AdminTableTd>
                      <AdminTableTd>
                        <span className="whitespace-nowrap">{date}</span>
                        <span className="block text-xs text-gray-500">
                          {time}
                          {zone ? ` ${zone}` : ""}
                        </span>
                      </AdminTableTd>
                      <AdminTableTd>{place}</AdminTableTd>
                      <AdminTableTd className="hidden xl:table-cell">
                        {adminEventLabel(event.category)}
                      </AdminTableTd>
                      <AdminTableTd>
                        <StatusPill tone={EVENT_STATUS_TONES[event.status]}>
                          {event.status}
                        </StatusPill>
                      </AdminTableTd>
                      <AdminTableTd align="right">
                        <KebabMenu actions={rowActions(event)} />
                      </AdminTableTd>
                    </AdminTableRow>
                  );
                })}
          </AdminTableBody>
        </AdminTable>

        {!isLoading && isError && (
          <AdminLoadError what="events" onRetry={() => mutate()} />
        )}
        {!isLoading && !isError && events.length === 0 && (
          <AdminEmptyState
            title={tab === "all" ? "No events yet" : `No ${tab} events`}
            description={
              tab === "all"
                ? "Create one to put it on the public events list. New events start as drafts, so nothing goes live until you publish it."
                : "Nothing in this state. Try another tab."
            }
            icon={HiOutlineCalendarDays}
          />
        )}
        <AdminPagination pagination={pagination} onPage={setPage} />
      </AdminTablePanel>

      <EventFormDialog
        key={formKey}
        open={formOpen}
        event={editing}
        onClose={() => setFormOpen(false)}
        onSaved={(message) => {
          showToast({ type: "success", title: message });
          setFormOpen(false);
          mutate();
        }}
      />

      <ConfirmDialog
        {...CANCEL_EVENT_CONFIRM}
        open={pending?.kind === "cancel"}
        subject={pending?.event.title}
        busy={busy}
        onClose={() => (busy ? null : setPending(null))}
        onConfirm={handleCancel}
      />

      <ConfirmDialog
        {...DELETE_EVENT_CONFIRM}
        open={pending?.kind === "delete"}
        subject={pending?.event.title}
        busy={busy}
        onClose={() => (busy ? null : setPending(null))}
        onConfirm={handleDelete}
      />
    </div>
  );
};

export default EventsManager;
