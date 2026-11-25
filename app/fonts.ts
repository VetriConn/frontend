import localFont from "next/font/local";

/**
 * The three families, declared once.
 *
 * This lives in app/ rather than beside the shell component because
 * next/font/local resolves `src` relative to the file that calls it, and the
 * .woff2 files are in app/fonts/. Both root layouts (app/[locale] and
 * app/(unlocalized)) pull the same objects from here, so there is one
 * declaration and therefore one set of preload hints.
 *
 * Self-hosted rather than fetched from Google.
 *
 * next/font/google already self-hosts at runtime, but it downloads the files
 * during the build, so a build needs network access to Google and the family
 * can change under you between builds. These are committed instead: the same
 * bytes ship every time, and nothing leaves the origin.
 *
 * Outfit and Open Sans are variable fonts, so one file covers their whole
 * weight range. Lato has no variable cut; only the 400/700 weights anything
 * renders are shipped (300/900 were dead bytes on every page).
 * Latin subset only, which covers both English and French: the accented
 * characters French needs (eacute, egrave, agrave, ccedilla, ocirc) are all
 * in the Latin-1 range these files already carry.
 */

export const outfit = localFont({
  src: [
    { path: "./fonts/outfit-100-900.woff2", weight: "100 900", style: "normal" },
  ],
  variable: "--font-outfit",
  display: "swap",
  // Used by a single accent span on the home page, not worth a preload
  // <link> on every route. The file downloads only where the face applies.
  preload: false,
});

export const openSans = localFont({
  src: [
    { path: "./fonts/open-sans-300-800.woff2", weight: "300 800", style: "normal" },
  ],
  variable: "--font-open-sans",
  display: "swap",
});

export const lato = localFont({
  src: [
    { path: "./fonts/lato-400.woff2", weight: "400", style: "normal" },
    { path: "./fonts/lato-700.woff2", weight: "700", style: "normal" },
  ],
  variable: "--font-lato",
  display: "swap",
});

/** The class list both root layouts put on <body>. */
export const fontVariables = `${lato.variable} ${openSans.variable} ${outfit.variable}`;
