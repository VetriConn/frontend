import type { Messages } from "@/messages/en";
import type { Locale } from "@/i18n/routing";

/**
 * Teaches next-intl what this app's messages and locales look like.
 *
 * With this in place `useTranslations("Home")` returns a `t` whose keys are
 * checked against messages/en.ts, so a typo or a key that was renamed in the
 * catalogue is a type error rather than a MISSING_MESSAGE string rendered to
 * a visitor. It also narrows `Locale` to "en" | "fr" everywhere next-intl
 * hands one back.
 */
declare module "next-intl" {
  interface AppConfig {
    Messages: Messages;
    Locale: Locale;
  }
}
