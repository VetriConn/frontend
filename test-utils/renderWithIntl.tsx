import { render as rtlRender, type RenderOptions } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import type { ReactElement, ReactNode } from "react";
import en from "@/messages/en";
import { defaultLocale } from "@/i18n/routing";

/**
 * `render` for components that read the message catalogue.
 *
 * A component calling useTranslations throws without a provider above it, so
 * a plain rtl `render` of anything translated fails with a stack inside
 * next-intl rather than a useful message. This wraps the tree in the real
 * provider with the real English catalogue, so a test asserting on visible
 * copy asserts on the copy the site actually ships. Nothing is stubbed: a key
 * renamed in messages/en.ts without the component following will fail the
 * test, which is the behaviour worth having.
 *
 * Lives in test-utils/ rather than __tests__/ on purpose. jest.config.js
 * matches `**` + `/__tests__/**` + `/*.[jt]s?(x)`, so every file under
 * __tests__ is collected as a suite and a helper placed there would fail as
 * a test file containing no tests.
 */
export function renderWithIntl(
  ui: ReactElement,
  options?: Omit<RenderOptions, "wrapper">,
) {
  function Wrapper({ children }: { children: ReactNode }) {
    return (
      <NextIntlClientProvider
        locale={defaultLocale}
        messages={en}
        // jsdom has no real clock to speak of and these tests assert on copy,
        // not on formatted dates. Pinning the zone keeps a relative date from
        // changing with the machine the suite runs on.
        timeZone="America/Toronto"
      >
        {children}
      </NextIntlClientProvider>
    );
  }

  return rtlRender(ui, { wrapper: Wrapper, ...options });
}

export * from "@testing-library/react";
