import type { ReactNode } from "react";
import { hasLocale, NextIntlClientProvider } from "next-intl";
import { getMessages, setRequestLocale } from "next-intl/server";
import { routing } from "@/i18n/routing";
import type { Messages } from "@/messages/en";

/**
 * This public page draws the signed-in navigation bar, whose words are under
 * App. The public layout leaves App out, so it is added back here.
 */
export default async function ApplyLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  // The layout above has already turned an unknown language into a 404.
  if (hasLocale(routing.locales, locale)) setRequestLocale(locale);

  const messages: Partial<Messages> = { ...(await getMessages()) };
  delete messages.Admin;

  return (
    <NextIntlClientProvider messages={messages}>
      {children}
    </NextIntlClientProvider>
  );
}
