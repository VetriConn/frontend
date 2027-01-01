import type { Metadata } from "next";
import type { Job } from "@/types/job";
import type {
  Organization,
  WebSite,
  JobPosting,
  SearchAction,
  EventSchema,
  Place,
  VirtualLocation,
} from "@/components/seo/JsonLd";
import type { EventRecord } from "@/types/event";
import { isVolunteerRole } from "@/lib/job-display";
import {
  defaultLocale,
  locales,
  localeTags,
  openGraphLocales,
  type Locale,
} from "@/i18n/routing";

/**
 * Site-wide SEO configuration
 */
interface SiteConfig {
  name: string;
  description: string;
  url: string;
  ogImage: string;
  twitterHandle: string;
  locale: string;
  keywords: string[];
}

/**
 * Page-specific metadata input.
 *
 * `path` is locale-independent and leading-slashed ("/about", or "" for the
 * home page). The locale segment is added here, so no caller has to build a
 * localised URL by hand and no page can accidentally declare a canonical URL
 * for the wrong language.
 */
interface PageSeoInput {
  locale: Locale;
  title: string;
  description: string;
  path: string;
  keywords?: string[];
}

/**
 * Site configuration constant
 */
export const SITE_CONFIG: SiteConfig = {
  name: "Vetriconn",
  description:
    "Find meaningful jobs for retirees and veterans in Canada. Part-time, full-time, and volunteer opportunities for seniors and experienced professionals.",
  // www, matching CORS, emails, and the deployed site - the apex here made
  // every canonical tag disagree with the domain everything else uses.
  url: "https://www.vetriconn.ca",
  ogImage: "https://www.vetriconn.ca/og-image.png",
  twitterHandle: "@vetriconn",
  locale: "en_CA",
  keywords: [
    // Retiree-focused
    "jobs for retirees",
    "retiree jobs Canada",
    "retired but want to work",
    "part-time jobs for seniors",
    "senior employment opportunities",
    "jobs for seniors",
    "senior jobs Canada",
    "retiree employment",
    "work after retirement",
    "retirement jobs",
    "jobs for retired people",
    "encore careers",
    "post-retirement jobs",
    "senior citizen jobs",
    "jobs for 55+",
    "jobs for 60+",
    "jobs for 65+",
    "older adult employment",

    // Veteran-focused
    "veteran jobs Canada",
    "jobs for veterans",
    "military veteran employment",
    "veteran career opportunities",
    "Canadian veteran jobs",
    "ex-military jobs Canada",
    "veteran hiring",
    "jobs for ex-military",
    "military to civilian jobs",
    "veteran employment programs",
    "CAF veteran jobs",
    "Canadian Armed Forces jobs",
    "veteran job board",
    "hire a veteran Canada",

    // General older worker terms
    "jobs for older workers",
    "mature worker jobs",
    "experienced professional jobs",
    "second career opportunities",
    "midlife career change",
    "experienced workers wanted",
    "age-friendly employers",
    "jobs for experienced professionals",
    "mature talent",
    "seasoned professionals jobs",

    // Canadian-specific
    "Canadian job board",
    "Canada job site for seniors",
    "employment for retirees Canada",
    "jobs in Canada",
    "Canadian employment",
    "work in Canada seniors",
    "Ontario senior jobs",
    "BC senior jobs",
    "Alberta senior jobs",
    "Toronto jobs for retirees",
    "Vancouver jobs for seniors",

    // Work type keywords
    "flexible work for retirees",
    "part-time work Canada",
    "remote jobs for veterans",
    "remote jobs for seniors",
    "work from home seniors",
    "flexible hours jobs",
    "contract work seniors",
    "temporary jobs retirees",
    "seasonal jobs seniors",
    "gig work for retirees",

    // Purpose & fulfillment
    "purposeful work retirement",
    "meaningful employment seniors",
    "volunteer opportunities seniors",
    "give back jobs",
    "community jobs seniors",
    "nonprofit jobs retirees",

    // Industry-specific
    "consulting jobs retirees",
    "mentoring jobs seniors",
    "teaching jobs retirees",
    "customer service jobs seniors",
    "retail jobs for seniors",
    "healthcare jobs for retirees",
    "administrative jobs seniors",

    // Skill-based
    "experienced accountant jobs",
    "senior engineer jobs",
    "experienced manager jobs",
    "skilled trades jobs seniors",
    "professional jobs 50+",
  ],
};

/**
 * French keyword set.
 *
 * Deliberately shorter than the English list rather than a phrase-by-phrase
 * translation of it. The `keywords` meta tag carries no weight with Google,
 * and a hundred machine-translated search phrases would be a hundred strings
 * nobody has checked; these cover the clusters that matter (retirees,
 * veterans, older workers, Canada, work type) in terms a French-speaking
 * Canadian would actually type.
 */
const SITE_KEYWORDS_FR: string[] = [
  // Retraites
  "emplois pour retraites",
  "emplois retraites Canada",
  "travail apres la retraite",
  "emplois a temps partiel pour aines",
  "emploi pour aines",
  "emplois pour personnes agees",
  "deuxieme carriere",
  "emplois 55 ans et plus",
  "emplois 60 ans et plus",

  // Veterans
  "emplois pour veterans",
  "emplois veterans Canada",
  "emploi militaire retraite",
  "transition militaire civile",
  "embaucher un veteran",
  "Forces armees canadiennes emploi",

  // Travailleurs experimentes
  "emplois pour travailleurs experimentes",
  "travailleurs d experience",
  "employeurs favorables aux aines",
  "changement de carriere mi-vie",

  // Canada
  "site d emploi canadien",
  "emplois au Canada",
  "emploi Ontario aines",
  "emplois Quebec retraites",
  "emplois Montreal retraites",

  // Type de travail
  "travail flexible retraites",
  "emploi a temps partiel Canada",
  "teletravail pour aines",
  "travail a domicile aines",
  "emplois saisonniers aines",
  "contrat travail aines",

  // Sens et engagement
  "travail utile retraite",
  "benevolat pour aines",
  "emploi sans but lucratif retraites",
  "mentorat aines",
];

/** The keyword list for a locale. */
export function localeKeywords(locale: Locale): string[] {
  return locale === "fr" ? SITE_KEYWORDS_FR : SITE_CONFIG.keywords;
}

/**
 * The absolute URL of a page in a given locale.
 *
 * Both locales carry a prefix (see i18n/routing.ts), so the home page is
 * /en or /fr, never bare /.
 */
export function localeUrl(locale: Locale, path: string): string {
  return `${SITE_CONFIG.url}/${locale}${path}`;
}

/**
 * The hreflang block for a page: one entry per published locale plus
 * x-default.
 *
 * Search engines use this to serve the right language to the right visitor
 * instead of treating /en/about and /fr/about as duplicates competing with
 * each other. x-default points at English, which is where an unmatched
 * visitor should land.
 */
export function localeAlternates(path: string): Record<string, string> {
  const languages: Record<string, string> = {};
  for (const locale of locales) {
    languages[localeTags[locale]] = localeUrl(locale, path);
  }
  languages["x-default"] = localeUrl(defaultLocale, path);
  return languages;
}

/** The locales other than the active one, as Open Graph tags. */
function otherOpenGraphLocales(locale: Locale): string[] {
  return locales
    .filter((candidate) => candidate !== locale)
    .map((candidate) => openGraphLocales[candidate]);
}

/**
 * Generates a Next.js Metadata object from page-specific input.
 *
 * Covers the canonical URL, the hreflang alternates, Open Graph and the
 * Twitter card. Titles and descriptions arrive already translated: they come
 * from the `Metadata` namespace in the message catalogue, because a page
 * title is copy a reader sees in a search result, not configuration.
 */
export function buildPageMetadata(input: PageSeoInput): Metadata {
  const { locale, title, description, path, keywords } = input;

  const canonicalUrl = localeUrl(locale, path);
  const base = localeKeywords(locale);
  const allKeywords = keywords ? [...base, ...keywords] : base;

  return {
    title,
    description,
    keywords: allKeywords,
    authors: [{ name: SITE_CONFIG.name }],
    creator: SITE_CONFIG.name,
    publisher: SITE_CONFIG.name,
    // Every page built through here wants indexing. `noIndex` was an input
    // to this function and no page ever set it, so the noindex arm had never
    // been taken; `ogImage` went the same way, with all six callers falling
    // through to the site image below. The routes that must stay out of the
    // index are the dashboard, and app/robots.ts disallows those wholesale.
    robots: { index: true, follow: true },
    alternates: {
      canonical: canonicalUrl,
      languages: localeAlternates(path),
    },
    openGraph: {
      type: "website",
      locale: openGraphLocales[locale],
      alternateLocale: otherOpenGraphLocales(locale),
      url: canonicalUrl,
      title,
      description,
      siteName: SITE_CONFIG.name,
      images: [
        {
          url: SITE_CONFIG.ogImage,
          width: 1200,
          height: 630,
          alt: title,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      site: SITE_CONFIG.twitterHandle,
      creator: SITE_CONFIG.twitterHandle,
      images: [SITE_CONFIG.ogImage],
    },
  };
}

/**
 * The root layout's metadata: the title template and the site-wide defaults.
 *
 * Both root layouts call this. The copy is passed in by the caller rather
 * than read from the catalogue here, because lib/ is imported by client
 * components and pulling a server-only translation call in would poison that.
 */
export function buildRootMetadata(locale: Locale): Metadata {
  const canonicalUrl = localeUrl(locale, "");

  return {
    // Set by each page; this is only the frame the pages hang in.
    title: {
      default: SITE_CONFIG.name,
      template: `%s | ${SITE_CONFIG.name}`,
    },
    description: SITE_CONFIG.description,
    keywords: localeKeywords(locale),
    authors: [{ name: SITE_CONFIG.name }],
    creator: SITE_CONFIG.name,
    publisher: SITE_CONFIG.name,
    metadataBase: new URL(SITE_CONFIG.url),
    alternates: {
      canonical: canonicalUrl,
      languages: localeAlternates(""),
    },
    openGraph: {
      type: "website",
      locale: openGraphLocales[locale],
      alternateLocale: otherOpenGraphLocales(locale),
      url: canonicalUrl,
      siteName: SITE_CONFIG.name,
      images: [
        {
          url: SITE_CONFIG.ogImage,
          width: 1200,
          height: 630,
          alt: SITE_CONFIG.name,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      site: SITE_CONFIG.twitterHandle,
      creator: SITE_CONFIG.twitterHandle,
      images: [SITE_CONFIG.ogImage],
    },
    robots: { index: true, follow: true },
  };
}

/**
 * Generates metadata for a specific job listing page.
 *
 * The role, company and description are the employer's own words and are not
 * translated (that was the scope decision: product chrome only). Only the
 * frame around them changes language, which is why the fallback sentence is
 * passed in already translated.
 */
export function generateJobMetadata(
  job: Job,
  locale: Locale,
  fallbackDescription: string,
): Metadata {
  const title = `${job.role}, ${job.company_name}`;

  // Create a description from job data, truncated to fit meta description limits
  const rawDescription = job.description || job.summary || "";
  const truncatedDescription =
    rawDescription.length > 140
      ? `${rawDescription.substring(0, 137)}...`
      : rawDescription;

  const description = truncatedDescription || fallbackDescription;

  return buildPageMetadata({
    locale,
    title,
    description,
    path: `/jobs/${job.id}`,
    keywords: [job.role, job.company_name, job.location, "job opportunity"],
  });
}

/**
 * Metadata for one event page.
 *
 * Unlike a job, an event's title and description are written by a Vetriconn
 * admin rather than by an employer, so nothing here has to tiptoe around
 * somebody else's words; the copy is simply used as written. Events carry no
 * language field, so an admin writes one event in one language and a reader of
 * the other sees it as written. That is a recorded gap in the module docs, not
 * something a metadata builder can paper over.
 */
export function buildEventMetadata(event: EventRecord, locale: Locale): Metadata {
  // The description is rich text. Meta descriptions are plain, so the tags
  // come out and the whitespace they implied becomes a single space, or
  // "<p>One</p><p>Two</p>" reaches a search result as "OneTwo".
  const plain = event.description
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  const description =
    plain.length > 155 ? `${plain.substring(0, 152)}...` : plain;

  return buildPageMetadata({
    locale,
    title: event.title,
    description,
    path: `/events/${event._id}`,
    keywords: [event.title, event.organizer_name, event.city].filter(
      (value): value is string => Boolean(value),
    ),
  });
}

/**
 * Event schema markup, so a career fair can surface as a rich result.
 *
 * The two enumerations carry the facts a list of dates cannot. A cancelled
 * event is marked EventCancelled rather than left off, because its page stays
 * reachable on purpose and a search engine that already knows the URL should
 * learn the event is off rather than keep offering it. A virtual event is
 * marked OnlineEventAttendanceMode so it is not shown to somebody filtering
 * for what is near them, and a hybrid one carries both of its locations.
 */
export function generateEventSchema(
  event: EventRecord,
  locale: Locale = defaultLocale,
): EventSchema {
  const ATTENDANCE_MODES: Record<string, string> = {
    in_person: "https://schema.org/OfflineEventAttendanceMode",
    virtual: "https://schema.org/OnlineEventAttendanceMode",
    hybrid: "https://schema.org/MixedEventAttendanceMode",
  };
  const STATUSES: Record<string, string> = {
    published: "https://schema.org/EventScheduled",
    cancelled: "https://schema.org/EventCancelled",
  };

  const physical: Place | null = event.city
    ? {
        "@type": "Place",
        name: event.venue_name || undefined,
        address: {
          "@type": "PostalAddress",
          streetAddress: event.address || undefined,
          addressLocality: event.city,
          addressRegion: event.state_province || undefined,
          addressCountry: "CA",
        },
      }
    : null;

  const onlineUrl = event.online_url || event.registration_url;
  const virtual: VirtualLocation | null = onlineUrl
    ? { "@type": "VirtualLocation", url: onlineUrl }
    : null;

  const locations: (Place | VirtualLocation)[] = [];
  if (event.format !== "virtual" && physical) locations.push(physical);
  if (event.format !== "in_person" && virtual) locations.push(virtual);

  const schema: EventSchema = {
    "@context": "https://schema.org",
    "@type": "Event",
    name: event.title,
    description: event.description.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim(),
    // Already offset-bearing, straight from the API. Reformatting them here
    // is exactly the mistake the backend's validator exists to prevent.
    startDate: event.starts_at,
    endDate: event.ends_at,
    eventAttendanceMode:
      ATTENDANCE_MODES[event.format] ?? ATTENDANCE_MODES.in_person,
    eventStatus: STATUSES[event.status] ?? STATUSES.published,
    url: localeUrl(locale, `/events/${event._id}`),
    organizer: {
      "@type": "Organization",
      name: event.organizer_name,
    },
  };

  if (locations.length === 1) schema.location = locations[0];
  if (locations.length > 1) schema.location = locations;
  if (event.image_url) schema.image = event.image_url;

  return schema;
}

/**
 * Generates Organization schema markup for structured data
 * Requirements: 2.1
 */
export function generateOrganizationSchema(): Organization {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: SITE_CONFIG.name,
    url: SITE_CONFIG.url,
    logo: `${SITE_CONFIG.url}/logo.svg`,
    description: SITE_CONFIG.description,
    sameAs: [],
    contactPoint: {
      "@type": "ContactPoint",
      contactType: "customer service",
      availableLanguage: ["English", "French"],
    },
  };
}

/**
 * Generates WebSite schema markup with search action for sitelinks search box
 * Requirements: 2.2
 *
 * The search target is locale-prefixed, so a searcher who found the French
 * site is handed the French board rather than being bounced through a
 * redirect into English.
 */
export function generateWebSiteSchema(locale: Locale = defaultLocale): WebSite {
  const searchAction: SearchAction = {
    "@type": "SearchAction",
    target: {
      "@type": "EntryPoint",
      urlTemplate: `${localeUrl(locale, "/jobs")}?q={search_term_string}`,
    },
    "query-input": "required name=search_term_string",
  };

  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: SITE_CONFIG.name,
    url: localeUrl(locale, ""),
    potentialAction: searchAction,
  };
}

/**
 * Generates JobPosting schema markup for individual job listings
 * Requirements: 2.3
 *
 * datePosted is the listing's own date (Job.created_at) and is left out when
 * there is none. It used to be today's date, worked out on every render, so
 * a search engine was told each listing had been posted on whichever day it
 * happened to crawl the page, and was told a different day the next time.
 */
export function generateJobPostingSchema(job: Job): JobPosting {
  const created = job.created_at ? new Date(job.created_at) : null;
  const datePosted =
    created && !Number.isNaN(created.getTime())
      ? created.toISOString()
      : undefined;

  const schema: JobPosting = {
    "@context": "https://schema.org",
    "@type": "JobPosting",
    title: job.role,
    description: job.description || job.summary,
    ...(datePosted ? { datePosted } : {}),
    hiringOrganization: {
      "@type": "Organization",
      name: job.company_name,
      logo: job.company_logo || undefined,
    },
    identifier: {
      "@type": "PropertyValue",
      name: SITE_CONFIG.name,
      value: job.id,
    },
  };

  // Add job location if available
  if (job.location) {
    schema.jobLocation = {
      "@type": "Place",
      address: {
        "@type": "PostalAddress",
        addressLocality: job.location,
        addressCountry: "CA",
      },
    };
  }

  // Salary. The unit comes from the stated basis — this hardcoded YEAR, which
  // published every hourly listing to Google as an annual figure ($34.75 a
  // year). The basis travelling inside the compensation object is what makes
  // the figure interpretable here at all.
  //
  // An unpaid role states no salary here either, whatever the row carries.
  // The page says "Volunteer, unpaid" and never a figure beside it, and the
  // copy a search engine reads has to say the same thing the reader sees.
  const pay = job.compensation;
  const volunteer = isVolunteerRole(job);
  if (!volunteer && pay && (pay.min !== undefined || pay.max !== undefined)) {
    const salaryUnit = pay.basis === "hourly" ? "HOUR" : "YEAR";
    const currency = pay.currency || "CAD";
    schema.baseSalary =
      pay.min !== undefined && pay.max !== undefined
        ? {
            "@type": "MonetaryAmount",
            currency,
            minValue: pay.min,
            maxValue: pay.max,
            unitText: salaryUnit,
          }
        : {
            "@type": "MonetaryAmount",
            currency,
            value: pay.min ?? pay.max,
            unitText: salaryUnit,
          };
  }

  // Employment type from the stored column, in schema.org's spelling.
  // Google's vocabulary has no CASUAL/SEASONAL/INTERNSHIP-adjacent values
  // beyond these, so the rest map to their nearest defined term.
  const SCHEMA_EMPLOYMENT_TYPES: Partial<Record<string, string>> = {
    "full-time": "FULL_TIME",
    "part-time": "PART_TIME",
    contract: "CONTRACTOR",
    temporary: "TEMPORARY",
    internship: "INTERN",
    casual: "PART_TIME",
    seasonal: "TEMPORARY",
  };
  const employmentType = job.job_type
    ? SCHEMA_EMPLOYMENT_TYPES[job.job_type]
    : undefined;
  // VOLUNTEER is one of the values the vocabulary defines, and it sits beside
  // the shape of the role, not in place of it: a part-time unpaid role is
  // both. A lone value is written as a string, as it always was.
  const employmentTypes = [
    ...(employmentType ? [employmentType] : []),
    ...(volunteer ? ["VOLUNTEER"] : []),
  ];
  if (employmentTypes.length === 1) {
    schema.employmentType = employmentTypes[0];
  } else if (employmentTypes.length > 1) {
    schema.employmentType = employmentTypes;
  }

  return schema;
}
