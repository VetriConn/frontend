/**
 * Display helpers for job listings.
 *
 * These exist because the same two decisions — "where does applying actually
 * go?" and "what does this job pay?" — were previously made independently in
 * several components, and drifted. Aggregated (scraped) listings broke all of
 * them, so the rules live here and are unit-tested.
 */

import type { Job } from "@/types/job";
import type { Messages } from "@/messages/en";
import { safeApplyUrl } from "@/lib/safe-url";

type SourceFields = Pick<
  Job,
  "source" | "source_name" | "external_url" | "applicationLink"
>;

type SalaryFields = Pick<Job, "compensation">;

/**
 * True for listings scraped from an external board rather than posted by an
 * employer here. These have no employer behind them, so our own application
 * flow would save an application nobody ever receives.
 */
export function isAggregatedJob(job: Pick<Job, "source">): boolean {
  return job.source === "scraped";
}

/**
 * A listing title fit to display.
 *
 * Aggregated boards publish titles in flat lower case ("cook", "guard,
 * security"), which reads as unfinished next to employer-written ones. Only
 * all-lowercase titles are recapitalised — a title with any capital in it was
 * cased deliberately, and rewriting it would turn "IT support" into "It
 * Support". Short joining words stay lowercase unless they lead.
 */
const TITLE_MINOR_WORDS = new Set([
  "a", "an", "and", "as", "at", "but", "by", "for", "in", "nor", "of", "on",
  "or", "per", "the", "to", "vs", "via", "with",
]);

export function toDisplayTitle(title: string): string {
  const trimmed = (title ?? "").trim();
  if (!trimmed) return "";
  // Any existing capital means the source cased it on purpose — leave it be.
  if (/[A-Z]/.test(trimmed)) return trimmed;

  return trimmed
    .split(/(\s+)/)
    .map((token) => {
      if (/^\s+$/.test(token)) return token;
      // Capitalise after any leading punctuation, e.g. "(part-time)".
      return token.replace(/[a-z]+/g, (word, offset) => {
        const isFirstWordOfTitle = offset === 0 && token === trimmed.split(/\s+/)[0];
        if (!isFirstWordOfTitle && TITLE_MINOR_WORDS.has(word)) return word;
        return word.charAt(0).toUpperCase() + word.slice(1);
      });
    })
    .join("");
}

/**
 * Where an application should actually be sent, or null when it belongs in our
 * own flow.
 *
 * Covers both cases that route off-site: employer postings that opted into an
 * external process (`applicationLink`), and scraped listings whose real posting
 * lives at `external_url`.
 */
export function getExternalApplyUrl(job: SourceFields): string | null {
  // Both sources are untrusted (scraped external_url / employer-supplied
  // applicationLink); reject anything but http(s)/mailto so a "javascript:"
  // value can't turn the Apply button into a click-XSS.
  return safeApplyUrl(job.external_url) ?? safeApplyUrl(job.applicationLink) ?? null;
}

/**
 * How a job states its pay.
 *
 * Job Bank quotes most roles hourly, and an hourly rate has no meaningful
 * annual figure to store — the scraper leaves `salary.number` absent and
 * keeps the source's wording in `salary_text`. That means **hourly roles are
 * invisible to any filter or sort over `salary.number`**: the backend's
 * `minSalary`/`maxSalary` filter and `sortBy=salary` both operate on that
 * field, and a document without it matches no range.
 *
 * Neither filter nor sort is currently exposed in the UI. Whoever wires them
 * up needs to decide what happens to hourly roles rather than letting them
 * silently disappear from results — most likely a separate pay-basis filter,
 * which needs a backend field to be correct across pagination.
 */
type PayBasis = "hourly" | "annual" | "unspecified";

const HOURLY_PATTERN = /\b(hour|hourly|hr|per\s*hour)\b/i;
const PERIODIC_PATTERN = /\b(week|weekly|day|daily|month|monthly)\b/i;

/** Whether a job quotes pay hourly, annually, or not at all. */
export function getPayBasis(job: SalaryFields): PayBasis {
  // The stated basis wins over any text inference — it is what the employer
  // actually selected. Text regexes remain for scraped listings, which carry
  // only the source board's wording.
  const basis = job.compensation?.basis;
  if (basis === "hourly") return "hourly";
  if (basis === "salary") return "annual";
  if (basis) return "unspecified";

  const sourceText = job.compensation?.text?.trim();

  if (sourceText) {
    if (HOURLY_PATTERN.test(sourceText)) return "hourly";
    if (PERIODIC_PATTERN.test(sourceText)) return "unspecified";
    return /\d/.test(sourceText) ? "annual" : "unspecified";
  }

  return job.compensation?.min ? "annual" : "unspecified";
}

/**
 * True when a job carries a numeric annual salary, and so participates
 * correctly in salary filtering and sorting.
 */
export function hasComparableSalary(job: SalaryFields): boolean {
  return Boolean(job.compensation?.min);
}

/** Compact abbreviates to thousands for a card; full spells the figure out. */
type SalaryVariant = "compact" | "full";

/**
 * How an unpaid role states its pay on an English-only surface: the dashboard
 * and the admin console. Localized pages read the catalogue key
 * Jobs.volunteerBadge, which says the same thing in both languages.
 */
export const VOLUNTEER_UNPAID_LABEL = "Volunteer, unpaid";

/**
 * True for an unpaid volunteer role.
 *
 * This is a fact about pay, and it has to be asked before a salary is
 * formatted. A volunteer role carries no figure, so a caller that only knew
 * "formatJobSalary returned null" could not tell unpaid from unstated, and
 * each one invented its own fallback. Two of them invented "Competitive".
 */
export function isVolunteerRole(job: SalaryFields): boolean {
  return job.compensation?.basis === "volunteer";
}

/**
 * What a listing says about its salary, before any language is applied.
 *
 * `verbatim` is the source's own wording and is printed as it arrived. The
 * other four are figures this site words itself: one figure, both ends of a
 * range, or a single bound.
 */
type SalaryStatement =
  | { kind: "verbatim"; text: string }
  | { kind: "exact"; amount: number }
  | { kind: "range"; min: number; max: number }
  | { kind: "from"; amount: number }
  | { kind: "upTo"; amount: number };

interface SalaryFacts {
  statement: SalaryStatement;
  /** Whether the figures are an hourly rate. Anything else reads as annual. */
  hourly: boolean;
  /** The stored currency code, or the empty string when none is stored. */
  currency: string;
}

/**
 * The salary a listing states, or null when it states none.
 *
 * Every rule about WHAT is shown lives here, once, so the English line and
 * the translated one cannot disagree about it. They differ only in the words
 * and the number format they are written out with.
 */
function salaryFacts(job: SalaryFields): SalaryFacts | null {
  // An unpaid role has no salary line, whatever else the object carries. The
  // server refuses a volunteer role that states a figure, and this is the
  // same rule on the way out: a figure and "unpaid" are never shown together.
  if (isVolunteerRole(job)) return null;

  const hourly = job.compensation?.basis === "hourly";
  const currency = job.compensation?.currency ?? "";
  const facts = (statement: SalaryStatement): SalaryFacts => ({
    statement,
    hourly,
    currency,
  });

  // The verbatim text wins whenever it exists. Scraped listings bake the
  // word in ("Salary $34.75 hourly"); every surface renders it beside a
  // dollar icon or label, so it read twice.
  const sourceText = job.compensation?.text
    ?.trim()
    .replace(/^salary\s*:?\s*/i, "");
  if (sourceText) return facts({ kind: "verbatim", text: sourceText });

  const min = job.compensation?.min ?? 0;
  const max = job.compensation?.max ?? 0;

  // Equal ends are one figure, not a range: an employer who types the same
  // number in both boxes means "this is the pay", and "$45K to $45K" reads
  // as a mistake.
  if (min && max && min === max) return facts({ kind: "exact", amount: min });
  if (min && max) return facts({ kind: "range", min, max });
  // One end alone is a bound, and is stated as one. The wizard offers a
  // minimum and a maximum box, so a lone minimum genuinely means "from".
  // This is the one behaviour the collapsed shape changed, and deliberately:
  // the old model stored an exact figure and a range floor in two different
  // fields, and rendered a lone floor as if it were exact.
  if (min) return facts({ kind: "from", amount: min });
  if (max) return facts({ kind: "upTo", amount: max });

  return null;
}

/** All a pay figure asks of a number format: how many decimals to show. */
interface PayNumberOptions {
  minimumFractionDigits?: number;
  maximumFractionDigits?: number;
}

/**
 * A number formatter bound to the reader's language: `useFormatter().number`
 * or `(await getFormatter()).number`. French writes "45 000" and "18,50"
 * where English writes "45,000" and "18.50", so the figures on a public page
 * go through it and not through the server's own default locale.
 */
export type PayNumberFormatter = (
  value: number,
  options?: PayNumberOptions,
) => string;

/**
 * The words and the number format a salary line is written out with. One
 * implementation is English, for the dashboard and the admin console; the
 * other reads the message catalogue, for the public pages.
 */
interface SalaryWording {
  /** A number as the reader's language groups and punctuates it. */
  number: PayNumberFormatter;
  /** A figure with its currency symbol: "$25". */
  amount(value: string): string;
  /** A figure counted in thousands: "$45K". */
  thousands(value: string): string;
  /** A figure with its symbol and the stored currency code: "$45,000 CAD". */
  withCurrency(value: string, currency: string): string;
  range(min: string, max: string): string;
  from(amount: string): string;
  upTo(amount: string): string;
  /** The compact line's basis: "/hour" and "/year". */
  perHour(pay: string): string;
  perYear(pay: string): string;
  /** The full line's basis for an hourly rate. Annual is left unmarked. */
  hourly(pay: string): string;
}

/** A salary statement written out in one wording. */
function writeSalary(
  { statement, hourly, currency }: SalaryFacts,
  variant: SalaryVariant,
  wording: SalaryWording,
): string {
  if (statement.kind === "verbatim") return statement.text;

  // Hourly is the one basis where cents are normal, so keep them, but only
  // when present, so "$25/hour" doesn't become "$25.00/hour". A bare
  // toLocaleString() rendered 18.5 as "$18.5".
  //
  // Every other figure is whole dollars. A bare toLocaleString() printed
  // whatever had been typed, so 12345678.9 read "$12,345,678.9": one decimal
  // place on money. An annual salary, a stipend or a commission figure is
  // never quoted to the cent, so the fraction is rounded away.
  const digits = (value: number): string => {
    if (!hourly) return wording.number(value, { maximumFractionDigits: 0 });
    return Number.isInteger(value)
      ? wording.number(value)
      : wording.number(value, {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        });
  };

  // Compact abbreviates an annual figure to thousands and never names the
  // currency; full spells the figure out and names it when one is stored.
  const amount = (value: number): string => {
    if (variant === "compact") {
      return hourly
        ? wording.amount(digits(value))
        : wording.thousands(String(Math.round(value / 1000)));
    }
    return currency
      ? wording.withCurrency(digits(value), currency)
      : wording.amount(digits(value));
  };

  const pay = ((): string => {
    switch (statement.kind) {
      case "exact":
        return amount(statement.amount);
      case "range":
        return wording.range(amount(statement.min), amount(statement.max));
      case "from":
        return wording.from(amount(statement.amount));
      case "upTo":
        return wording.upTo(amount(statement.amount));
    }
  })();

  // Compact always states the basis ("/year", "/hour"). "/year" used to be
  // hardcoded, so an hourly range read "$25 to $30K/year"; the stated basis
  // decides the wording, and absent one annual remains the compact default
  // it always was. Full spells hourly out as a word and leaves annual
  // unmarked, as it always did.
  if (variant === "compact") {
    return hourly ? wording.perHour(pay) : wording.perYear(pay);
  }
  return hourly ? wording.hourly(pay) : pay;
}

/**
 * The English wording. messages/en.ts carries the same words under Jobs.pay
 * for the public pages, and __tests__/lib/job-display.test.ts fails if the
 * two drift apart. One symbol per currency; it is derived for display, never
 * stored.
 */
const ENGLISH_SALARY: SalaryWording = {
  number: (value, options) => value.toLocaleString(undefined, options),
  amount: (value) => `$${value}`,
  thousands: (value) => `$${value}K`,
  withCurrency: (value, currency) => `$${value} ${currency}`,
  range: (min, max) => `${min} to ${max}`,
  from: (amount) => `From ${amount}`,
  upTo: (amount) => `Up to ${amount}`,
  perHour: (pay) => `${pay}/hour`,
  perYear: (pay) => `${pay}/year`,
  hourly: (pay) => `${pay} hourly`,
};

/**
 * The salary line for a job in English, or null when we genuinely don't know
 * it.
 *
 * For the dashboard and the admin console only. A page under app/[locale]
 * calls localizedJobSalary below, which says the same thing in the reader's
 * language.
 *
 * The verbatim `text` wins whenever it exists. Scraped listings carry the
 * source's own wording ("$18.50 hourly"), and a parsed annual figure cannot
 * represent hourly pay: dividing 18.5 by 1000 and calling it "$0K/year" is
 * worse than saying nothing.
 *
 * An absent figure means the listing states none; it is never rendered as
 * free or as zero.
 *
 * A volunteer role is not "a salary we don't know": it returns null too, and
 * the caller says "unpaid" with isVolunteerRole. English-only surfaces get
 * both answers in one call from formatJobPay below.
 */
export function formatJobSalary(
  job: SalaryFields,
  variant: SalaryVariant = "compact",
): string | null {
  const facts = salaryFacts(job);
  return facts ? writeSalary(facts, variant, ENGLISH_SALARY) : null;
}

type JobPayMessages = Messages["Jobs"]["pay"];

/** Every pay phrase the catalogue has, as its path under `Jobs`. */
type JobPayKey = `pay.${Extract<keyof JobPayMessages, string>}`;

/**
 * A `t` scoped to the `Jobs` namespace, which is where the pay phrases live
 * beside the unpaid statement. `useTranslations("Jobs")` in a client
 * component and `await getTranslations("Jobs")` in a server one both satisfy
 * it.
 */
export type JobPayTranslator = (
  key: JobPayKey,
  values: Record<string, string>,
) => string;

/**
 * The salary line for a job in the reader's language, or null when the
 * listing states none.
 *
 * The bilingual twin of formatJobSalary, and what every page under
 * app/[locale] prints. Same facts, from the same salaryFacts; only the words
 * come from the catalogue. The English function used to serve these pages
 * too, so a French reader was shown "Salaire : $22 to $26/hour".
 *
 * A source's verbatim wording is still printed as it arrived. It is the
 * board's or the employer's own text, like a job title, and is not ours to
 * translate.
 */
export function localizedJobSalary(
  t: JobPayTranslator,
  formatNumber: PayNumberFormatter,
  job: SalaryFields,
  variant: SalaryVariant = "compact",
): string | null {
  const facts = salaryFacts(job);
  if (!facts) return null;
  return writeSalary(facts, variant, {
    number: formatNumber,
    amount: (value) => t("pay.amount", { value }),
    thousands: (value) => t("pay.amountThousands", { value }),
    withCurrency: (value, currency) =>
      t("pay.amountWithCurrency", { value, currency }),
    range: (min, max) => t("pay.range", { min, max }),
    from: (amount) => t("pay.from", { amount }),
    upTo: (amount) => t("pay.upTo", { amount }),
    perHour: (pay) => t("pay.perHour", { pay }),
    perYear: (pay) => t("pay.perYear", { pay }),
    hourly: (pay) => t("pay.hourly", { pay }),
  });
}

/**
 * The pay line for an English-only surface, or null when the listing states
 * nothing about pay.
 *
 * Three answers, decided once: unpaid, a figure, or unknown. Only null is
 * "unknown", so only null may fall back to a caller's own wording. The
 * dashboard cards each used to make this decision from formatJobSalary
 * alone, which is how an unpaid role came to read "Competitive".
 */
export function formatJobPay(
  job: SalaryFields,
  variant: SalaryVariant = "compact",
): string | null {
  return isVolunteerRole(job)
    ? VOLUNTEER_UNPAID_LABEL
    : formatJobSalary(job, variant);
}

/**
 * Scraped descriptions arrive as duty fragments joined with " | ", so rendered
 * raw they read as one run-on sentence full of pipes. This splits them back
 * into the list the source meant.
 *
 * Shared because two surfaces show the same text differently: the detail page
 * renders every duty as a bulleted list, the card shows a compact preview.
 * Both need the same parsing, and only one of them had it.
 */
export function splitDescriptionParts(text: string): string[] {
  return text
    .split(/\s*\|\s*/)
    .map((part) => part.trim())
    .filter(Boolean);
}

/** Loose enough to catch a duty the brief already states in other casing. */
const normalise = (text: string): string =>
  text.toLowerCase().replace(/\s+/g, " ").trim();

/**
 * What a result card should say about a job, in reading order.
 *
 * The card used to show the brief and nothing else, which quietly punished
 * the postings that used the builder properly. `summary` is derived from the
 * Job Brief alone, so an employer who wrote two lines of prose and put the
 * substance in "What You'll Do" got a near-empty card, while a scraped
 * listing, whose whole body is one run of duties, looked full. A posting with
 * no brief at all rendered an empty paragraph and no reason to click.
 *
 * So the duties follow the brief rather than being held back for the detail
 * page. The list endpoint has shipped the first three of them per row for a
 * while (JOB_LIST_PROJECTION's `$slice: 3`); nothing rendered them.
 *
 * The filter is what makes this safe on aggregated listings. Their brief is
 * the first 280 characters of the same text the duties were extracted from,
 * so it usually ends mid-way through duty two — appending the list raw would
 * repeat the opening and then continue it. Dropping the duties the brief has
 * already said leaves exactly the remainder.
 *
 * Order matters more than length: `line-clamp-2` decides what actually fits,
 * and the card's fixed rhythm depends on that clamp rather than on this
 * trimming anything.
 */
export function jobPreviewParts(
  summary: string | undefined,
  responsibilities: string[] | undefined,
): string[] {
  const brief = splitDescriptionParts(summary ?? "");
  const said = normalise(summary ?? "");
  const duties = (responsibilities ?? [])
    .map((duty) => duty.trim())
    .filter(Boolean)
    .filter((duty) => !said.includes(normalise(duty)));
  return [...brief, ...duties];
}

/**
 * How a job tag looks, everywhere.
 *
 * There were three treatments for the same chip: the detail page cycled a
 * five-colour rainbow keyed off a leftover map of `flutter`/`dart`/`ios`
 * (demo data from a Flutter job board, on a Canadian veterans' site), the
 * sidebar card used hardcoded hex fills, and the browse card used neutral
 * grey. The rainbow is why an industry tag rendered blue — a colour that
 * appears nowhere in the brand.
 *
 * One tint of the brand red instead. A tag is a category label, not a status,
 * so it carries no colour-coded meaning worth inventing a palette for; a tint
 * also keeps it below the solid-red Apply button in the hierarchy rather than
 * competing with it.
 */
export const JOB_TAG_CLASS =
  "px-2.5 py-1 rounded-full text-xs font-medium " +
  "bg-primary/10 text-primary ring-1 ring-primary/20";
