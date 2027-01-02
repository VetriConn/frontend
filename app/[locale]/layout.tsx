import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale, getMessages } from "next-intl/server";
import "../globals.css";
import type { Messages } from "@/messages/en";
import { RootShell } from "@/components/layout/RootShell";
import { buildRootMetadata } from "@/lib/seo";
import { locales, routing, type Locale } from "@/i18n/routing";

/**
 * Root layout for the public, translated tree.
 *
 * This is one of two root layouts (the other is app/(unlocalized)/layout.tsx);
 * components/layout/RootShell explains why the app has two rather than one.
 */

type Props = {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
};

/**
 * Prerender both locales. Without this, every public page would be
 * server-rendered on demand - the baseline build had the home page, /about,
 * /faq and the legal pages all static, and losing that would be a straight
 * regression in time to first byte.
 */
export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();

  return buildRootMetadata(locale);
}

export default async function LocaleLayout({ children, params }: Props) {
  const { locale } = await params;

  // A locale the site does not publish is a 404, not a silent fallback to
  // English: /de/about should not quietly serve the English page under a URL
  // that claims to be German.
  if (!hasLocale(routing.locales, locale)) notFound();

  // Opts this subtree back into static rendering. next-intl otherwise treats
  // every translated page as dynamic, and it has to be called before any
  // other next-intl function in the request.
  setRequestLocale(locale);

  const typedLocale: Locale = locale;
  const t = await getTranslations({ locale: typedLocale, namespace: "Common" });
  const publicMessages: Partial<Messages> = { ...(await getMessages()) };
  // The signed-in product's copy, which no public page reads.
  delete publicMessages.App;
  delete publicMessages.Admin;

  return (
    <RootShell
      locale={typedLocale}
      skipToContentLabel={t("skipToContent")}
      messages={publicMessages}
    >
      {/*
        NextIntlClientProvider lives inside RootShell, wrapping the whole
        body, so the chrome rendered there (the cookie notice) can read the
        catalogue too. See the note in components/layout/RootShell.tsx.
      */}
      {children}
    </RootShell>
  );
}
