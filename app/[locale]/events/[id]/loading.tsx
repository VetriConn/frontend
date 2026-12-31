import { getTranslations } from "next-intl/server";
import { Header } from "@/components/ui/Header";
import { PANEL_SURFACE } from "@/components/ui/panelStyles";

/**
 * Loading state for one event.
 *
 * Without this file the nearest fallback is the events LIST skeleton one
 * level up, so opening an event flashed a hero and a grid of six cards before
 * settling into a page with neither. This mirrors the event page instead: a
 * breadcrumb, a title, the summary card, a few lines of description, in the
 * same grid at the same breakpoint.
 */
export default async function EventLoading() {
  const t = await getTranslations("Events");

  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      <div className="sticky top-0 z-50 bg-white">
        <Header />
      </div>
      <main
        id="main-content"
        className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-10"
        aria-busy="true"
        aria-label={t("loadingEvents")}
      >
        <div aria-hidden="true">
          <div className="h-4 w-48 bg-gray-200 rounded animate-shimmer mb-6" />
          <div className="flex flex-col gap-6 lg:grid lg:grid-cols-[minmax(0,1fr)_20rem] lg:grid-rows-[auto_1fr] lg:gap-x-8 lg:gap-y-6">
            <div className="lg:col-start-1 lg:row-start-1">
              <div className="flex gap-2 mb-4">
                <div className="h-6 w-24 bg-gray-200 rounded-full animate-shimmer" />
                <div className="h-6 w-20 bg-gray-200 rounded-full animate-shimmer" />
              </div>
              <div className="h-9 md:h-11 w-[80%] bg-gray-200 rounded animate-shimmer" />
            </div>
            <div
              className={`${PANEL_SURFACE} p-6 flex flex-col gap-5 lg:col-start-2 lg:row-start-1 lg:row-span-2 lg:self-start`}
            >
              {Array.from({ length: 3 }).map((_, index) => (
                <div key={index} className="flex flex-col gap-2">
                  <div className="h-3 w-16 bg-gray-200 rounded animate-shimmer" />
                  <div className="h-4 w-[85%] bg-gray-200 rounded animate-shimmer" />
                </div>
              ))}
              <div className="h-11 w-full bg-gray-200 rounded-lg animate-shimmer" />
            </div>
            <div className="lg:col-start-1 lg:row-start-2 flex flex-col gap-3">
              <div className="h-6 w-40 bg-gray-200 rounded animate-shimmer" />
              <div className="h-4 w-full bg-gray-200 rounded animate-shimmer" />
              <div className="h-4 w-[92%] bg-gray-200 rounded animate-shimmer" />
              <div className="h-4 w-[70%] bg-gray-200 rounded animate-shimmer" />
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
