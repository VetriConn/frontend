import { NextIntlClientProvider } from "next-intl";
import { getMessages } from "next-intl/server";

/** Hands the admin console its copy, which members' pages are not sent. */
export default async function AdminMessagesLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <NextIntlClientProvider messages={await getMessages()}>
      {children}
    </NextIntlClientProvider>
  );
}
