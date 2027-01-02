import { NextIntlClientProvider } from "next-intl";
import { fontVariables } from "@/app/fonts";
import { ToasterProvider } from "@/components/ui/Toaster";
import SWRProvider from "@/components/providers/SWRProvider";
import VisitBeacon from "@/components/providers/VisitBeacon";
import CookieConsent from "@/components/providers/CookieConsent";
import { JsonLd } from "@/components/seo/JsonLd";
import { AccessibilityProvider } from "@/hooks/useAccessibility";
import { generateOrganizationSchema, generateWebSiteSchema } from "@/lib/seo";
import { localeTags, type Locale } from "@/i18n/routing";
import type { Messages } from "@/messages/en";

/**
 * The document shell: <html>, <head> and <body> with every provider.
 *
 * It is a component rather than a layout because the app has two root
 * layouts. Next requires exactly one <html> per rendered tree, and a root
 * layout receives no `params`, so a single root layout could only learn the
 * active locale from headers() or next-intl's getLocale() - either of which
 * opts the whole app into dynamic rendering. The public pages are prerendered
 * per language under app/[locale]. The dashboard and the admin console have
 * no language in their address and read the saved one per request, in their
 * own root layout in app/(unlocalized).
 *
 * Both call this, so there is one copy of the fonts, the providers, the
 * structured data and the pre-paint accessibility script. The only thing the
 * two layouts own separately is `lang` and their `metadata` export.
 */
export function RootShell({
  locale,
  skipToContentLabel,
  messages,
  children,
}: Readonly<{
  /** The active locale. Supplies <html lang> and the structured-data URLs. */
  locale: Locale;
  skipToContentLabel: string;
  /**
   * What the page's client components can read. All of it is sent with the
   * page, so each tree passes the part it uses.
   */
  messages: Partial<Messages>;
  children: React.ReactNode;
}>) {
  const organizationSchema = generateOrganizationSchema();
  const webSiteSchema = generateWebSiteSchema(locale);
  // The route segment is the bare language ("fr"); what goes on the element
  // is the regional tag ("fr-CA"), because the copy is Canadian French.
  const lang = localeTags[locale];

  return (
    // suppressHydrationWarning: the blocking script below intentionally
    // mutates <html> before hydration (saved text size / high contrast).
    // Suppression is attribute-level and applies to this element only.
    <html lang={lang} suppressHydrationWarning>
      <head>
        <meta charSet="UTF-8" />
        {/* Tracks --color-primary in globals.css; it was left on the old
            #e53e3e when that token moved to a shade that passes AA. */}
        <meta name="theme-color" content="#c53030" />
        <link rel="icon" href="/logo.svg" />
        <JsonLd data={organizationSchema} />
        <JsonLd data={webSiteSchema} />
        {/* Applies the saved text size and contrast before first paint, so
            someone who needs larger text never watches the page redraw at
            the size they rejected. It carried its own copy of the old route
            gate; the gate is gone from both places at once, since a copy
            that drifts from hooks/useAccessibility is a flash of the wrong
            layout on exactly the routes that differ.

            It also names the size in data-text-size, as the provider does
            once it has mounted. A stylesheet cannot read a font size, and
            the public header needs to know the setting before first paint
            to decide between its row and its drawer (the nav-drawer variant
            in app/globals.css). */}
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var s=JSON.parse(localStorage.getItem('vetriconn-accessibility')||'{}');if(s.highContrast)document.documentElement.classList.add('high-contrast');if(s.textSize&&s.textSize!=='normal'){var m={'large':'112%','extra-large':'125%'};if(m[s.textSize]){document.documentElement.style.fontSize=m[s.textSize];document.documentElement.setAttribute('data-text-size',s.textSize)}}}catch(e){}})();`,
          }}
        />
      </head>
      <body className={fontVariables}>
        {/*
          The intl provider wraps the whole body, not just {children}.

          It used to sit in the two root layouts around {children} only,
          which left CookieConsent above it: the notice renders nothing until
          it has mounted, so the server pass never touched useTranslations
          and the build passed, then hydration threw "Failed to call
          `useTranslations` because the context from `NextIntlClientProvider`
          was not found" and the page 500'd. Anything in the body can read
          the catalogue from here.
        */}
        <NextIntlClientProvider locale={locale} messages={messages}>
          {/* First tabbable element on every page: keyboard users skip the
              navigation instead of walking it link by link (WCAG 2.4.1). */}
          <a href="#main-content" className="skip-link">
            {skipToContentLabel}
          </a>
          {/* Records where the visit came from, once per session, and only
              with consent. Renders nothing, and outside the data providers
              because it needs none of them. */}
          <VisitBeacon />
          {/* Asks first. Last in the body so it is the end of the tab order
              rather than something to get past before reading the page. */}
          <CookieConsent />
          <SWRProvider>
            <ToasterProvider>
              <AccessibilityProvider>{children}</AccessibilityProvider>
            </ToasterProvider>
          </SWRProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
