import useSWR from "swr";
import { adminListEvents, type EventPagination } from "@/lib/api/events";
import type { EventRecord, EventStatus } from "@/types/event";

/**
 * The events the console lists, filtered by status and paged.
 *
 * The status and page are part of the SWR key, so switching tabs or paging
 * keeps each view cached rather than refetching one the admin just left; the
 * table is small and the whole point of the tabs is to move between them.
 */
export function useAdminEvents(status: EventStatus | "all", page: number) {
  const { data, error, isLoading, mutate } = useSWR<{
    events: EventRecord[];
    pagination?: EventPagination;
  }>(["admin-events", status, page], () =>
    adminListEvents(status === "all" ? undefined : status, page),
  );

  return {
    events: data?.events ?? [],
    pagination: data?.pagination,
    isLoading,
    isError: !!error,
    mutate,
  };
}
