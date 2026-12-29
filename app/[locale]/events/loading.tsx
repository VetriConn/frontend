import { getTranslations } from "next-intl/server";
import { Header } from "@/components/ui/Header";
import { PANEL_SURFACE } from "@/components/ui/panelStyles";

/**
 * Route-level loading state. The page is server-rendered, so this shows only
 * while a navigation fetches the next set of events. Mirrors the card grid so
 * the swap does not jump.
 */
export default async function EventsLoading() {
  const t = await getTranslations("Events");

  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      <div className="sticky top-0 z-50 bg-white">
        <Header />
      </div>
      <main
        id="main-content"
        className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-10 sm:py-14"
        aria-busy="true"
        aria-label={t("loadingEvents")}
      >
        <div className="h-8 w-64 bg-gray-200 rounded animate-shimmer mb-8" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
          {Array.from({ length: 6 }).map((_, index) => (
            <div
              key={index}
              className={`${PANEL_SURFACE} p-4 md:p-6 flex flex-col gap-3`}
              aria-hidden="true"
            >
              <div className="flex gap-2">
                <div className="h-5 w-24 bg-gray-200 rounded-full animate-shimmer" />
                <div className="h-5 w-20 bg-gray-200 rounded-full animate-shimmer" />
              </div>
              <div className="h-5 md:h-6 w-[70%] bg-gray-200 rounded animate-shimmer" />
              <div className="h-3 md:h-4 w-[60%] bg-gray-200 rounded animate-shimmer" />
              <div className="h-3 md:h-4 w-[40%] bg-gray-200 rounded animate-shimmer" />
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
