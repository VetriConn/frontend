import type { NextConfig } from "next";
import bundleAnalyzer from "@next/bundle-analyzer";
import createNextIntlPlugin from "next-intl/plugin";
import { API_CONFIG } from "./lib/api-config";

const withBundleAnalyzer = bundleAnalyzer({
  enabled: process.env.ANALYZE === "true",
});

// Points the server-side message loader at i18n/request.ts.
const withNextIntl = createNextIntlPlugin();

const nextConfig: NextConfig = {
  /**
   * Verification builds write somewhere else.
   *
   * `next build` and `next dev` share .next by default, so building while the
   * dev server is running replaces the chunks it is serving and the browser
   * fails to load them mid-session. Setting NEXT_DIST_DIR keeps the two apart.
   */
  distDir: process.env.NEXT_DIST_DIR || ".next",
  /* config options here */
  /**
   * The dashboard dropped its role segments for routes whose names don't
   * collide across roles. The four that did (inbox, jobs, notifications,
   * settings) either merged behind one role-aware route or were renamed to
   * what they actually are. Old URLs live in already-delivered emails and in
   * backend notification links, so these redirects must not be removed.
   *
   * These sources are unprefixed on purpose and must stay that way. The
   * dashboard lives outside the [locale] segment and proxy.ts excludes
   * `/dashboard` from locale handling, so these paths reach this table
   * exactly as they appear in the delivered emails. Adding a locale segment
   * to the dashboard would break every one of them.
   */
  /**
   * Unsubscribe links in email are built on this site's origin, like every
   * other emailed link, and the API lives on its own host. Without these two
   * rules the link in a marketing email or a saved-search alert was a 404.
   * GET is a person clicking the footer link; POST is a mailbox provider's
   * one-click unsubscribe (RFC 8058). Both are forwarded as they are.
   */
  async rewrites() {
    const api = API_CONFIG.BASE_URL;
    if (!api) return [];
    return ["saved-searches", "marketing"].map((scope) => ({
      source: `/api/v1/${scope}/unsubscribe`,
      destination: `${api}/api/v1/${scope}/unsubscribe`,
    }));
  },
  async redirects() {
    // Same-named pages that merged behind one role-aware route.
    const merged = ["inbox", "notifications", "settings"];
    // Pages that were genuinely different features sharing a name.
    const renamed: Array<[string, string]> = [
      ["employer/jobs", "postings"],
      ["job-seeker/jobs", "find-jobs"],
      // Role segment dropped; name unchanged.
      ["employer/applications", "applications"],
      ["employer/billing", "billing"],
      ["employer/company-profile", "company-profile"],
      ["employer/drafts", "drafts"],
      ["employer/post-job", "post-job"],
      ["job-seeker/application-drafts", "application-drafts"],
      ["job-seeker/applied-jobs", "applied-jobs"],
      ["job-seeker/profile", "profile"],
      ["job-seeker/saved-jobs", "saved-jobs"],
      ["job-seeker/saved-searches", "saved-searches"],
    ];

    const pairs: Array<[string, string]> = [
      ...merged.flatMap(
        (page) =>
          [
            [`employer/${page}`, page],
            [`job-seeker/${page}`, page],
          ] as Array<[string, string]>,
      ),
      ...renamed,
    ];

    return pairs.map(([from, to]) => ({
      source: `/dashboard/${from}`,
      destination: `/dashboard/${to}`,
      permanent: true,
    }));
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "res.cloudinary.com",
      },
    ],
    // Next's own optimizer serves local images (responsive sizes, webp/avif).
    // Cloudinary URLs skip it via a per-<Image> loader (lib/cloudinary-loader)
    // so their delivery never proxies through us - a global custom loader here
    // would turn the optimizer off for every local image on the site.
    minimumCacheTTL: 60 * 60 * 24, // 1 day
  },
  webpack(config) {
    // Add SVGR loader for webpack builds
    config.module.rules.push({
      test: /\.svg$/,
      use: [
        {
          loader: "@svgr/webpack",
          options: {
            svgoConfig: {
              plugins: [
                {
                  name: "preset-default",
                  params: {
                    overrides: {
                      removeViewBox: false,
                    },
                  },
                },
              ],
            },
          },
        },
      ],
    });
    return config;
  },
  turbopack: {
    rules: {
      "*.svg": {
        loaders: [
          {
            loader: "@svgr/webpack",
            options: {
              svgoConfig: {
                plugins: [
                  {
                    name: "preset-default",
                    params: {
                      overrides: {
                        removeViewBox: false,
                      },
                    },
                  },
                ],
              },
            },
          },
        ],
        as: "*.js",
      },
    },
  },
};

export default withNextIntl(withBundleAnalyzer(nextConfig));
