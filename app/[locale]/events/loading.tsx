import { getTranslations } from "next-intl/server";
import { Header } from "@/components/ui/Header";
import { PANEL_SURFACE } from "@/components/ui/panelStyles";
import EventsHero from "./EventsHero";

/**
 * Route-level loading state. The page is server-rendered, so this shows only
 * while a navigation fetches the next set of events.
 *
 * It is the page with the data taken out, not an approximation of it: the
 * real hero, then placeholders standing where the heading, the search row and
 * the cards will be, each the height of the thing it stands for. That is what
 * stops the swap jumping. An earlier version drew the card grid alone, so it
 * sat a hero and a filter bar higher than the real cards would.
 */
export default async function EventsLoading() {
  const t = await getTranslations("Events");

  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      <div className="sticky top-0 z-50 bg-white">
        <Header />
      </div>

      <EventsHero />

      <main
        id="main-content"
        className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-10 sm:py-14"
        aria-busy="true"
        aria-label={t("loadingEvents")}
      >
        <div aria-hidden="true">
          <div className="h-7 md:h-9 w-40 bg-gray-200 rounded animate-shimmer mb-2" />
          <div className="h-4 w-20 bg-gray-200 rounded animate-shimmer mb-8" />
          {/*
            The filter bar, in the real one's own boxes: the search row, which
            stacks where the real row stacks, then the dropdown grid, which is
            hidden where the real one is behind its Filters button. A single
            bar here was 52px standing in for something between 116 and
            308px tall, so the cards still jumped. The four blocks are sized
            in rem, as the fields they stand for are, so they keep the right
            height when the reader has scaled their text.
          */}
          <div className="mb-8 space-y-4">
            <div className="flex gap-3 mobile:flex-col">
              <div className="flex-1 min-h-[52px] bg-gray-200 rounded-full animate-shimmer" />
              <div className="min-h-[52px] w-32 mobile:w-full bg-gray-200 rounded-full animate-shimmer" />
            </div>
            <div className="hidden sm:grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {Array.from({ length: 4 }).map((_, index) => (
                <div
                  key={index}
                  className="h-[4.25rem] md:h-[5.125rem] bg-gray-200 rounded-lg animate-shimmer"
                />
              ))}
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
            {Array.from({ length: 6 }).map((_, index) => (
              <div
                key={index}
                // The static panel token, not the card one. They draw the
                // same box at rest, and the card token adds a hover lift: a
                // placeholder that lifts under the pointer reads as something
                // to click.
                className={`${PANEL_SURFACE} p-4 md:p-6 flex flex-col gap-3`}
              >
                <div className="h-4 w-[60%] bg-gray-200 rounded animate-shimmer" />
                <div className="h-6 w-[80%] bg-gray-200 rounded animate-shimmer" />
                <div className="h-4 w-[45%] bg-gray-200 rounded animate-shimmer" />
                <div className="h-4 w-[55%] bg-gray-200 rounded animate-shimmer" />
                <div className="flex gap-2 mt-1">
                  <div className="h-6 w-24 bg-gray-200 rounded-full animate-shimmer" />
                  <div className="h-6 w-20 bg-gray-200 rounded-full animate-shimmer" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}
