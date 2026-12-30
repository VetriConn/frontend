import useSWR from "swr";
import { adminListNews, type NewsPagination } from "@/lib/api/news";
import type { AdminNewsItem } from "@/types/news";

/** Which slice of the list the console is showing. */
export type NewsVisibility = "all" | "visible" | "hidden";

/** What the API's `hidden` parameter means for each tab. */
const HIDDEN_PARAM: Record<NewsVisibility, boolean | undefined> = {
  all: undefined,
  visible: false,
  hidden: true,
};

/**
 * The news items the console lists, filtered by visibility and paged.
 *
 * The tab and the page are part of the SWR key, so switching tabs or paging
 * keeps each view cached rather than refetching one the admin just left.
 */
export function useAdminNews(visibility: NewsVisibility, page: number) {
  const { data, error, isLoading, mutate } = useSWR<{
    news: AdminNewsItem[];
    pagination?: NewsPagination;
  }>(["admin-news", visibility, page], () =>
    adminListNews(HIDDEN_PARAM[visibility], page),
  );

  return {
    news: data?.news ?? [],
    pagination: data?.pagination,
    isLoading,
    isError: !!error,
    mutate,
  };
}
