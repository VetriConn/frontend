import type { MetadataRoute } from "next";
import { SITE_CONFIG } from "@/lib/seo";
import { locales } from "@/i18n/routing";

/**
 * Generates robots.txt for search engine crawlers
 * Requirements: 3.1, 3.3
 * - Allows crawling of the public pages in every locale
 * - Disallows /api/, /dashboard/ and /admin
 * - Includes sitemap reference
 *
 * The allow list is generated from the locale list rather than written out,
 * so adding a third language cannot leave its pages unlisted here. The
 * entries are redundant in the strict sense (nothing is disallowed except
 * the three prefixes below, and allow is the default) but they were already
 * explicit before the site was bilingual, and dropping them now would be a
 * change to crawl policy smuggled in with a translation change.
 *
 * /admin was never listed. It renders an admin console behind an auth guard,
 * and the pages are prerendered, so a crawler that found the URL could index
 * the shell. It is disallowed here alongside the dashboard.
 */
export default function robots(): MetadataRoute.Robots {
  const publicPaths = ["", "/jobs", "/signin", "/signup"];

  return {
    rules: [
      {
        userAgent: "*",
        allow: [
          "/",
          ...locales.flatMap((locale) =>
            publicPaths.map((path) => `/${locale}${path}`),
          ),
        ],
        disallow: ["/api/", "/dashboard/", "/admin"],
      },
    ],
    sitemap: `${SITE_CONFIG.url}/sitemap.xml`,
  };
}
