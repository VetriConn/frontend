import { useEffect, useRef } from "react";
import useSWR, { useSWRConfig, type Arguments } from "swr";
import { adminListEvents, type EventPagination } from "@/lib/api/events";
import type { EventRecord, EventStatus } from "@/types/event";

/** One view of the list: a tab's worth of events, one page of it. */
interface AdminEventsView {
  events: EventRecord[];
  pagination?: EventPagination;
}

type StatusTab = EventStatus | "all";

const ADMIN_EVENTS_KEY = "admin-events";

/** The SWR key of one view: which tab, which page. */
type AdminEventsKey = readonly [typeof ADMIN_EVENTS_KEY, StatusTab, number];

/** Whether an SWR key is a view of this list: any tab, any page. */
const isAdminEventsKey = (key?: Arguments): key is AdminEventsKey =>
  Array.isArray(key) && key[0] === ADMIN_EVENTS_KEY;

/**
 * The events the console lists, filtered by status and paged.
 *
 * The status and page are part of the SWR key, so switching tabs or paging
 * keeps each view cached rather than refetching one the admin just left; the
 * table is small and the whole point of the tabs is to move between them.
 *
 * That cache is also why a write has to reach every view and not only the
 * one on screen. Each row carries the version its next action quotes, and
 * the same event sits in "All" and in the tab for its status. Refreshing
 * only the view on screen left the other one holding the version a save had
 * just used up, and inside the app's dedupe window going back to it fetched
 * nothing, so the admin's next click there was refused as a conflict with
 * somebody else when it was a conflict with their own last click. So the two
 * ways to refresh, `refreshRow` and `reload`, both work on every cached view.
 */
export function useAdminEvents(status: StatusTab, page: number) {
  // The cache this list lives in. Not the module's global `mutate`, which
  // only knows the default cache and misses one given by a provider.
  const { mutate: mutateCache } = useSWRConfig();
  const viewKey: AdminEventsKey = [ADMIN_EVENTS_KEY, status, page];
  const { data, error, isLoading, mutate } = useSWR<AdminEventsView>(
    viewKey,
    () => adminListEvents(status === "all" ? undefined : status, page),
  );

  // The view on screen now. A reload belongs to the render whose row was
  // clicked, and the tab may have changed while that request was out.
  const onScreenRef = useRef({ status, page });
  useEffect(() => {
    onScreenRef.current = { status, page };
  });

  /**
   * Put a fresher copy of one event into every cached view, then refetch
   * them.
   *
   * The table is where every action on this screen reads an event's version
   * from, so a row has to carry the newest one the moment it is known. A
   * plain revalidation gets there too, but only once the list request comes
   * back, and in that gap the row still holds the version a save has just
   * used up: a second action on it would be refused as a conflict with
   * nobody but the same admin.
   */
  const refreshRow = (fresh: EventRecord) =>
    mutateCache<AdminEventsView>(
      isAdminEventsKey,
      (current) =>
        current && {
          ...current,
          events: current.events.map((row) =>
            row._id === fresh._id ? fresh : row,
          ),
        },
      { revalidate: true },
    );

  /**
   * Refetch every cached view, for a change with no fresher copy to hand: a
   * deletion, or a refusal that means somebody else saved the event.
   *
   * Resolves to the view on screen as it now stands. The views behind the
   * other tabs keep their rows and lose their dedupe marker, so each one is
   * fetched again when the admin next opens it.
   */
  const reload = async (): Promise<AdminEventsView | undefined> => {
    const current = onScreenRef.current;
    const [onScreen] = await Promise.all([
      mutate(),
      mutateCache(
        (key) =>
          isAdminEventsKey(key) &&
          !(key[1] === current.status && key[2] === current.page),
      ),
    ]);
    return onScreen;
  };

  return {
    events: data?.events ?? [],
    pagination: data?.pagination,
    isLoading,
    isError: !!error,
    refreshRow,
    reload,
  };
}
