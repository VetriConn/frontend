import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import "../globals.css";
import { RootShell } from "@/components/layout/RootShell";
import { buildRootMetadata } from "@/lib/seo";
import { defaultLocale } from "@/i18n/routing";

/**
 * Root layout for the tree that is not translated: the dashboard, the admin
 * console, the auth callbacks, the company invite pages.
 *
 * These render in English. They are signed-in product surfaces, left for a
 * second pass, and their URLs must not change: the permanent redirects in
 * next.config.ts match literal `/dashboard/...` paths that are sitting in
 * already-delivered emails, and proxy.ts excludes this tree from locale
 * handling so those paths arrive here untouched. A route group adds no URL
 * segment, so wrapping them in (unlocalized) renames nothing.
 *
 * The chrome these pages share with the public site (AuthHeader, Footer,
 * the cookie notice) still reads its copy from the catalogue, which is why
 * RootShell mounts NextIntlClientProvider for both trees. Pinned to English
 * here, so those components render the default locale.
 */

export async function generateMetadata(): Promise<Metadata> {
  return buildRootMetadata(defaultLocale);
}

export default async function UnlocalizedLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  // Pinned to English, and called explicitly so this tree keeps the static
  // prerendering it had before the locale segment existed.
  setRequestLocale(defaultLocale);

  const t = await getTranslations({
    locale: defaultLocale,
    namespace: "Common",
  });

  return (
    <RootShell locale={defaultLocale} skipToContentLabel={t("skipToContent")}>
      {children}
    </RootShell>
  );
}
