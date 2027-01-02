import type { Metadata } from "next";
import { getMessages, getTranslations } from "next-intl/server";
import "../globals.css";
import { RootShell } from "@/components/layout/RootShell";
import { getAppLocale } from "@/i18n/appLocale";
import { buildRootMetadata } from "@/lib/seo";
import type { Messages } from "@/messages/en";

/**
 * Root layout for the pages with no language in their address: the
 * dashboard, the admin console, the auth callbacks, the company invites.
 *
 * Their URLs must not change: the permanent redirects in next.config.ts
 * match literal `/dashboard/...` paths that are sitting in already-delivered
 * emails, and proxy.ts excludes this tree from locale handling so those
 * paths arrive here untouched. So the language is the reader's saved one,
 * read per request (i18n/appLocale.ts). That makes this tree dynamic, which
 * costs nothing a reader sees: every page in it is behind a sign-in or a
 * one-time link.
 */

export async function generateMetadata(): Promise<Metadata> {
  return buildRootMetadata(await getAppLocale());
}

export default async function UnlocalizedLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const locale = await getAppLocale();
  const t = await getTranslations({ locale, namespace: "Common" });
  const messages: Partial<Messages> = { ...(await getMessages({ locale })) };
  // Added back by the admin console's own layout.
  delete messages.Admin;

  return (
    <RootShell
      locale={locale}
      skipToContentLabel={t("skipToContent")}
      messages={messages}
    >
      {children}
    </RootShell>
  );
}
