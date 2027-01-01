"use client";

/**
 * Schema.org type definitions for structured data
 */

export interface Organization {
  "@context": "https://schema.org";
  "@type": "Organization";
  name: string;
  url: string;
  logo: string;
  description: string;
  sameAs?: string[];
  contactPoint?: {
    "@type": "ContactPoint";
    contactType: string;
    availableLanguage?: string[];
  };
}

export interface SearchAction {
  "@type": "SearchAction";
  target: {
    "@type": "EntryPoint";
    urlTemplate: string;
  };
  "query-input": string;
}

export interface WebSite {
  "@context": "https://schema.org";
  "@type": "WebSite";
  name: string;
  url: string;
  potentialAction?: SearchAction;
}

export interface Place {
  "@type": "Place";
  /** The venue's own name, where there is one. Events have these; jobs do not. */
  name?: string;
  address: {
    "@type": "PostalAddress";
    /** The street line. An event has one; a job listing gives a city at best. */
    streetAddress?: string;
    addressLocality?: string;
    addressRegion?: string;
    addressCountry: string;
  };
}

export interface MonetaryAmount {
  "@type": "MonetaryAmount";
  currency: string;
  value?: number;
  minValue?: number;
  maxValue?: number;
  unitText?: string;
}

export interface HiringOrganization {
  "@type": "Organization";
  name: string;
  logo?: string;
}

export interface JobPosting {
  "@context": "https://schema.org";
  "@type": "JobPosting";
  title: string;
  description: string;
  /** Left out when the listing carries no date. Never today's date. */
  datePosted?: string;
  validThrough?: string;
  employmentType?: string | string[];
  hiringOrganization: HiringOrganization;
  jobLocation?: Place;
  baseSalary?: MonetaryAmount;
  identifier?: {
    "@type": "PropertyValue";
    name: string;
    value: string;
  };
}

/**
 * An event, as schema.org describes one.
 *
 * `startDate` and `endDate` must carry their offset, which is why the API
 * refuses a naive instant and why lib/event-datetime.ts exists: a date-time
 * without one is read by a search engine in its own zone, so a rich result
 * would advertise the wrong hour.
 *
 * `eventAttendanceMode` and `eventStatus` are the two enumerations Google
 * reads, and they are the reason an event is worth marking up at all: they are
 * how a cancelled event stops being offered as something to attend, and how a
 * virtual one is not shown to somebody filtering for things near them.
 */
export interface EventSchema {
  "@context": "https://schema.org";
  "@type": "Event";
  name: string;
  description: string;
  startDate: string;
  endDate: string;
  eventAttendanceMode: string;
  eventStatus: string;
  url: string;
  organizer: {
    "@type": "Organization";
    name: string;
  };
  location?: Place | VirtualLocation | (Place | VirtualLocation)[];
  image?: string;
}

/** Where a virtual or hybrid event happens: a URL rather than an address. */
export interface VirtualLocation {
  "@type": "VirtualLocation";
  url: string;
}

type JsonLdData = Organization | WebSite | JobPosting | EventSchema;

interface JsonLdProps {
  data: JsonLdData;
}

// U+2028 / U+2029 are line terminators, so they can't be written as literal
// characters in this source. Build the matchers from their code points.
const U2028 = new RegExp(String.fromCharCode(0x2028), "g");
const U2029 = new RegExp(String.fromCharCode(0x2029), "g");

/**
 * Serialize JSON-LD for safe embedding in a <script> tag. JSON.stringify leaves
 * `<` intact, so a value containing `</script>` would terminate the tag and let
 * an attacker inject markup (stored XSS via user-controlled job fields). Escape
 * `<` and the U+2028/U+2029 line separators (which also break a JS parse).
 */
function serializeJsonLd(data: JsonLdData): string {
  return JSON.stringify(data)
    .replace(/</g, "\\u003c")
    .replace(U2028, "\\u2028")
    .replace(U2029, "\\u2029");
}

/**
 * JsonLd Component
 * Renders JSON-LD structured data as a script tag for SEO
 */
export function JsonLd({ data }: JsonLdProps) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: serializeJsonLd(data),
      }}
    />
  );
}
