"use client";
import Image from "next/image";
import { useState, useEffect } from "react";
import clsx from "clsx";
import { useLocale, useTranslations } from "next-intl";
// Two Links on purpose. `Link` is locale-aware and used for the translated
// routes; `NextLink` is the plain one, for the dashboard, which lives
// outside the locale segment and must not gain a prefix.
import NextLink from "next/link";
import { Link, usePathname } from "@/i18n/navigation";
import { useUserProfile } from "@/hooks/useUserProfile";
import { readAuthHint, setAuthHint } from "@/lib/auth-hint";
import { LanguageSwitcher } from "@/components/ui/LanguageSwitcher";
import { isNavItemActive } from "@/lib/nav-active";

/**
 * Link and usePathname come from @/i18n/navigation, not next/link and
 * next/navigation. That is what keeps the locale prefix on every nav link,
 * so a visitor reading /fr/jobs who clicks "À propos" lands on /fr/about
 * rather than being dropped back into English. usePathname likewise returns
 * the path without the locale, which is why the active-link comparisons
 * below are against "/" and "/jobs" and not "/fr/jobs".
 *
 * The one exception is the dashboard link in AuthCta: the dashboard lives
 * outside the locale segment and is not translated, so it uses a plain
 * anchor. Routing it through the locale-aware Link would prepend a prefix to
 * a URL that has no localised form.
 */

/**
 * The public header's one call to action.
 *
 * It offered "Sign In" to everybody, including people already signed in - who
 * do not need it and whose actual destination is their dashboard. The
 * signed-out pair is the server-rendered default (most public-page visitors
 * are signed out, and holding the slot blank cost a visible pop-in); a
 * localStorage hint corrects returning signed-in users on the first client
 * tick, and the resolved profile is authoritative when it lands.
 */
/**
 * Remembers whether the last resolved profile was signed in, so a reload can
 * paint the right label immediately instead of waiting on the network. Only a
 * label hint, never an authorisation decision: the destination is guarded
 * server-side either way, and the real answer overwrites this as soon as it
 * lands.
 */
function AuthCta({
  className,
  onNavigate,
}: {
  className: string;
  onNavigate?: () => void;
}) {
  const t = useTranslations("Nav");
  const tCommon = useTranslations("Common");
  const { userProfile, isLoading, isError } = useUserProfile();
  const [hint, setHint] = useState<boolean | null>(null);

  // Read after mount: touching localStorage during render would desync
  // hydration, since the server has no way to know it.
  useEffect(() => {
    const stored = readAuthHint();
    if (stored !== null) setHint(stored);
  }, []);

  // Record the truth once it arrives, for the next load.
  const resolved = !isLoading || isError || !!userProfile;
  useEffect(() => {
    if (!resolved) return;
    setAuthHint(!!userProfile);
  }, [resolved, userProfile]);

  // Signed-out is the render-now default: no placeholder, no timer. The hint
  // flips returning signed-in users on the first client tick; the profile
  // response settles it for everyone else.
  const signedIn = resolved ? !!userProfile : hint === true;

  return (
    <>
      {!signedIn && (
        <Link
          href="/signup"
          className="font-open-sans text-sm md:text-base text-text font-semibold no-underline hover:text-primary transition-colors whitespace-nowrap"
          onClick={onNavigate}
        >
          {tCommon("createAccount")}
        </Link>
      )}
      {signedIn ? (
        /* NextLink, not the locale-aware Link: the dashboard is outside the
           locale segment, so this stays /dashboard and never /fr/dashboard. */
        <NextLink
          href="/dashboard"
          className={clsx(className, "min-w-[7.5rem]")}
          onClick={onNavigate}
        >
          {t("dashboard")}
        </NextLink>
      ) : (
        <Link
          href="/signin"
          // The fixed minimum keeps the pill's width stable when the label
          // swaps between "Sign in" and "Dashboard", so a late resolve can't
          // shift the nav. It has to hold the longer French labels too
          // ("Se connecter", "Tableau de bord").
          className={clsx(className, "min-w-[7.5rem]")}
          onClick={onNavigate}
        >
          {tCommon("signIn")}
        </Link>
      )}
    </>
  );
}

export const Header = () => {
  const t = useTranslations("Nav");
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const pathname = usePathname();
  /**
   * The language of the desktop row, so the stylesheet can hold the drawer
   * until that row fits.
   *
   * The row is one line that cannot wrap, and how wide it is depends on two
   * things a media query cannot see: the language (the French labels are
   * longer) and the site's own text-size setting, which scales the root font
   * and every rem with it. One breakpoint served all six combinations, and
   * it was set for English at the default size. Measured in a browser, the
   * row needs 1039px there and fits; in French it needs 1189px, and at
   * Extra-large text 1254px in English and 1441px in French. So from 1061px
   * up to about those widths the row was wider than the screen, and every
   * public page scrolled sideways.
   *
   * The crossover is therefore chosen from the text size, as DashboardNavbar
   * chooses its own, and here from the language too. Every responsive class
   * below uses the `nav-drawer:` variant, which app/globals.css defines with
   * one threshold per language and text size. The language is this
   * attribute; the text size is data-text-size on <html>, which is written
   * before first paint, so a reader with large text never sees the row drawn
   * and then taken away. English at the default size keeps the threshold it
   * always had.
   */
  const locale = useLocale();

  useEffect(() => {
    document.body.style.overflow = isMenuOpen ? "hidden" : "auto";
    return () => {
      document.body.style.overflow = "auto";
    };
  }, [isMenuOpen]);

  const toggleMenu = () => setIsMenuOpen(!isMenuOpen);

  // The stray dot is gone: it sat at left-0 while the line started at left-2 and
  // spanned only 85% of the word, so neither aligned with the label or with each
  // other. One mark now, spanning the whole word.
  const navLinkClass = (isActive: boolean) =>
    clsx(
      // Colour is exclusive-or: text-text and text-primary tie on specificity,
      // so stacking both let the base win and the active label never went red.
      // whitespace-nowrap: the French labels are two words where the English
      // are one ("Nous joindre", "À propos"), and without it they broke
      // mid-label and doubled the height of the whole row.
      // nav-drawer:nav-brush-row: once the links are drawer rows they trade
      // the word-width stroke for the row mark (app/globals.css). Through
      // the variant and not a media query of its own, so it happens at the
      // width this language and text size become a drawer, and no earlier
      // or later.
      "nav-brush nav-drawer:nav-brush-row font-open-sans text-base md:text-lg transition-colors cursor-pointer inline-block no-underline whitespace-nowrap",
      "hover:text-primary focus-visible:outline-none focus-visible:text-primary",
      isActive ? "is-active text-primary" : "text-text",
    );

  const handleScrollTo = (id: string) => {
    setIsMenuOpen(false);
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
  };

  const mobileItemClass =
    "nav-drawer:py-3.5 nav-drawer:text-lg nav-drawer:font-semibold nav-drawer:min-h-[48px] nav-drawer:flex nav-drawer:items-center nav-drawer:justify-start nav-drawer:border-b nav-drawer:border-gray-100";

  /** The five routed nav items, so desktop and drawer cannot drift apart. */
  const navItems: Array<{
    href: "/" | "/jobs" | "/community" | "/about" | "/faq";
    label: string;
  }> = [
    { href: "/", label: t("home") },
    { href: "/jobs", label: t("jobs") },
    // One item for events and news together. They are the social half of the
    // product and each wanted a slot of its own, which this row has no room
    // for in French. /community is the page that holds both.
    { href: "/community", label: t("community") },
    { href: "/about", label: t("about") },
    { href: "/faq", label: t("faq") },
  ];

  return (
    <nav
      data-nav-row={locale}
      className="flex justify-between items-center py-2 max-w-[1600px] mx-auto px-6 shadow-[0_6px_4px_-4px_#e8e8e8]"
    >
      <Link href="/" aria-label={t("homeAriaLabel")} className="shrink-0">
        <Image
          src="/images/logo.png"
          alt="Vetriconn"
          width={360}
          height={164}
          priority
          sizes="180px"
          className="w-[180px] h-auto nav-drawer:w-[140px]"
        />
      </Link>
      <button
        className={clsx(
          "hidden nav-drawer:block bg-transparent border-none cursor-pointer z-[60] py-4 px-2.5 relative",
        )}
        onClick={toggleMenu}
        aria-label={t("toggleMenu")}
        aria-expanded={isMenuOpen}
      >
        <span
          className={clsx(
            "block w-[25px] h-[3px] bg-text rounded-sm relative transition-all duration-300",
            "before:content-[''] before:absolute before:w-[25px] before:h-[3px] before:bg-text before:rounded-sm before:transition-all before:duration-300 before:left-0 before:-top-2",
            "after:content-[''] after:absolute after:w-[25px] after:h-[3px] after:bg-text after:rounded-sm after:transition-all after:duration-300 after:left-0 after:-bottom-2",
            isMenuOpen &&
              "bg-transparent before:rotate-45 before:top-0 after:-rotate-45 after:bottom-0",
          )}
        />
      </button>
      {/* gap-3 rather than gap-4: the French labels ("Accueil", "Emplois",
          "À propos", "Nous joindre") are wider than the English set, and the
          extra breathing room pushed the row into the CTA at 1024px. */}
      <div className="flex gap-3 md:gap-5 ml-auto mr-6 nav-drawer:hidden">
        {navItems.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className={navLinkClass(isNavItemActive(pathname, item.href))}
          >
            {item.label}
          </Link>
        ))}
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages --
            An in-page anchor, not a route. On the home page the click is
            intercepted and scrolled; from anywhere else the browser needs
            the fragment to land on, which <Link> would strip. The locale
            prefix is omitted on purpose: the middleware redirects a bare
            "/#contact-section" to the reader's locale and keeps the
            fragment. */}
        <a
          href="/#contact-section"
          className={navLinkClass(false)}
          onClick={(e) => {
            if (pathname === "/") {
              e.preventDefault();
              handleScrollTo("contact-section");
            }
          }}
        >
          {t("contact")}
        </a>
      </div>
      <div className="flex items-center gap-3 nav-drawer:hidden">
        <LanguageSwitcher />
        <AuthCta className="font-open-sans text-sm md:text-base bg-primary text-white border-none py-2.5 px-7 rounded-full cursor-pointer transition-all hover:bg-primary-hover font-semibold inline-block text-center no-underline whitespace-nowrap" />
      </div>
      <div
        className={clsx(
          "hidden",
          isMenuOpen &&
            "nav-drawer:flex nav-drawer:flex-col nav-drawer:fixed nav-drawer:inset-0 nav-drawer:w-full nav-drawer:h-dvh nav-drawer:bg-white nav-drawer:z-50 nav-drawer:pt-16 nav-drawer:pb-6 nav-drawer:justify-between",
        )}
      >
        <div
          className={clsx(
            "hidden",
            isMenuOpen &&
              "nav-drawer:flex nav-drawer:flex-col nav-drawer:items-stretch nav-drawer:justify-start nav-drawer:m-0 nav-drawer:px-5 nav-drawer:pt-2 nav-drawer:flex-1 nav-drawer:gap-0 nav-drawer:overflow-y-auto",
          )}
        >
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={clsx(
                navLinkClass(isNavItemActive(pathname, item.href)),
                mobileItemClass,
              )}
              onClick={() => setIsMenuOpen(false)}
            >
              {item.label}
            </Link>
          ))}
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages --
              Same in-page anchor, mobile drawer copy. */}
          <a
            href="/#contact-section"
            className={clsx(navLinkClass(false), mobileItemClass)}
            onClick={() => {
              setIsMenuOpen(false);
              if (pathname === "/") {
                handleScrollTo("contact-section");
              }
            }}
          >
            {t("contact")}
          </a>
          {/* In the drawer the switcher sits with the nav items rather than
              beside the CTA: on a phone it is one of the things a reader
              came into the menu to find. */}
          <div className="nav-drawer:py-3.5 nav-drawer:border-b nav-drawer:border-gray-100">
            <LanguageSwitcher onNavigate={() => setIsMenuOpen(false)} />
          </div>
        </div>
        <div
          className={clsx(
            "hidden",
            isMenuOpen &&
              "nav-drawer:flex nav-drawer:flex-col nav-drawer:items-stretch nav-drawer:justify-center nav-drawer:px-5 nav-drawer:pt-4 nav-drawer:pb-2",
          )}
        >
          {/* Same auth-aware control as the desktop nav. This was a hardcoded
              "Sign In", so a signed-in visitor opening the mobile menu was sent
              back to the login page instead of their dashboard. */}
          <AuthCta
            className="font-open-sans text-base bg-primary text-white border-none py-3 px-10 rounded-full cursor-pointer transition-colors hover:bg-primary-hover text-center nav-drawer:w-full nav-drawer:font-semibold shadow-md min-h-[48px] flex items-center justify-center no-underline"
            onNavigate={() => setIsMenuOpen(false)}
          />
        </div>
      </div>
      {isMenuOpen && (
        <div
          className="hidden nav-drawer:block nav-drawer:fixed nav-drawer:inset-0 nav-drawer:bg-black/50 nav-drawer:z-40"
          onClick={toggleMenu}
        />
      )}
    </nav>
  );
};
