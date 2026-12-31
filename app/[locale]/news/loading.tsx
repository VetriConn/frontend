import { getTranslations } from "next-intl/server";
import { Header } from "@/components/ui/Header";
import ListHero from "@/components/ui/ListHero";
import { PANEL_SURFACE } from "@/components/ui/panelStyles";

/**
 * Route-level loading state. The page is server-rendered, so this shows only
 * while a navigation fetches the next page or another topic. Mirrors the list
 * so the swap does not jump.
 *
 * That includes the hero, which this used to leave out: the skeleton drew
 * the list a whole band higher than it would end up and the real page then
 * pushed it down. The band needs no data, only the catalogue, so it is the
 * real one rather than a grey stand-in.
 */
export default async function NewsLoading() {
  const t = await getTranslations("News");

  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      <div className="sticky top-0 z-50 bg-white">
        <Header />
      </div>
      <ListHero
        eyebrow={t("heroEyebrow")}
        lead={t("heroHeadlineLead")}
        underline={t("heroHeadlineUnderline")}
        body={t("heroBody")}
      />
      <main
        id="main-content"
        className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-10 sm:py-14"
        aria-busy="true"
        aria-label={t("loadingNews")}
      >
        <div className="h-8 w-64 bg-gray-200 rounded animate-shimmer mb-8" />
        <div className="flex flex-col gap-4">
          {Array.from({ length: 6 }).map((_, index) => (
            <div
              key={index}
              className={`${PANEL_SURFACE} p-4 md:p-6 flex flex-col gap-3`}
              aria-hidden="true"
            >
              <div className="h-5 md:h-6 w-[80%] bg-gray-200 rounded animate-shimmer" />
              <div className="flex flex-col sm:flex-row gap-2 sm:gap-4">
                <div className="min-h-6 flex items-center">
                  <div className="h-4 w-40 bg-gray-200 rounded animate-shimmer" />
                </div>
                <div className="min-h-6 flex items-center">
                  <div className="h-4 w-28 bg-gray-200 rounded animate-shimmer" />
                </div>
              </div>
              <div className="h-3 md:h-4 w-full max-w-2xl bg-gray-200 rounded animate-shimmer" />
              <div className="h-3 md:h-4 w-[55%] max-w-md bg-gray-200 rounded animate-shimmer" />
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
