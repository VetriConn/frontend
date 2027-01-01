/**
 * The three public lists: the job board, the events list and the headlines.
 *
 * Each is rendered here the way the site renders it, as the server page
 * itself with the shipped catalogues, over worst-case rows of the kind the
 * pre-ship test put through the database. Four things are held:
 *
 *  1. A page number past the end redirects to the last page, keeping the
 *     reader's filters and their language. It used to answer with the
 *     empty-state copy under a count that said otherwise ("27 opportunities
 *     available", "No jobs available right now", "Page 99 of 2"). A list
 *     that really is empty still says so.
 *  2. An event that ends on a later day shows both dates on its card. The
 *     card printed one date and two clock times, so a three-day event read
 *     "8:30 p.m. to 8:30 p.m.".
 *  3. A title may break inside a word and, on the job and event cards, is
 *     held to three lines. "Superintendent/Maintenance/Groundskeeper" ran
 *     151px out of its card on a phone. The headline of a news item is the
 *     content, so it is never cut; its excerpt is, at four lines.
 *  4. The icons in the job card's meta row cannot be squeezed. A long
 *     company name beside one turned it into a 7px-wide oval.
 *
 * jsdom has no layout, so 3 and 4 are asserted as the classes that do the
 * work. What those classes do on a 320px screen was measured in a browser
 * when they were added.
 */
import { screen, within } from "@testing-library/react";
import "@testing-library/jest-dom";
import { createFormatter, createTranslator } from "next-intl";
import { redirect } from "next/navigation";
import { renderWithIntl } from "@/test-utils/renderWithIntl";
import en from "@/messages/en";
import fr from "@/messages/fr";
import JobsPage from "@/app/[locale]/jobs/page";
import EventsPage from "@/app/[locale]/events/page";
import NewsPage from "@/app/[locale]/news/page";
import { getJobs } from "@/lib/api/jobs";
import { getEvents } from "@/lib/api/events";
import { getNews } from "@/lib/api/news";
import { formatEventRange } from "@/lib/event-datetime";
import type { Messages } from "@/messages/en";
import type { Locale } from "@/i18n/routing";
import type { JobsResponse } from "@/types/api";
import type { EventRecord } from "@/types/event";
import type { NewsItem } from "@/types/news";

/** The locale the page under test asked for, as setRequestLocale saw it. */
const mockRequest: { locale: Locale } = { locale: "en" };

jest.mock("next-intl/server", () => ({
  setRequestLocale: jest.fn((locale: "en" | "fr") => {
    mockRequest.locale = locale;
  }),
  getTranslations: jest.fn(async (namespace: keyof Messages) =>
    createTranslator({
      locale: mockRequest.locale,
      messages: mockRequest.locale === "fr" ? fr : en,
      namespace,
      onError: (error: Error) => {
        throw error;
      },
    }),
  ),
  // The board writes a pay figure the way the reader's language groups and
  // punctuates it, so it asks for the request's formatter as well.
  getFormatter: jest.fn(async () =>
    createFormatter({
      locale: mockRequest.locale,
      onError: (error: Error) => {
        throw error;
      },
    }),
  ),
}));

/*
 * Only next/navigation is replaced. The locale-aware redirect and Link in
 * @/i18n/navigation are the real ones, so the address asserted below is the
 * address the browser is sent to, prefix included. Next's own redirect
 * throws to stop the render, and so does this one.
 */
jest.mock("next/navigation", () => ({
  redirect: jest.fn((url: string) => {
    throw new Error(`NEXT_REDIRECT ${url}`);
  }),
  permanentRedirect: jest.fn(),
  notFound: jest.fn(),
  useRouter: () => ({ push: jest.fn(), replace: jest.fn() }),
  usePathname: () => "/",
  useSearchParams: () => new URLSearchParams(),
}));

jest.mock("@/lib/api/jobs", () => ({ getJobs: jest.fn() }));
jest.mock("@/lib/api/events", () => ({ getEvents: jest.fn() }));
jest.mock("@/lib/api/news", () => ({ getNews: jest.fn() }));

// The header and footer reach for the session and are not under test. The
// events hero is an async server component, which a client render cannot
// resolve; the list below it is what these assert.
jest.mock("@/components/ui/Header", () => ({ Header: () => null }));
jest.mock("@/components/ui/Footer", () => ({
  __esModule: true,
  default: () => null,
}));
jest.mock("@/app/[locale]/events/EventsHero", () => ({
  __esModule: true,
  default: () => null,
}));

const mockRedirect = redirect as unknown as jest.Mock;
const mockGetJobs = getJobs as jest.Mock;
const mockGetEvents = getEvents as jest.Mock;
const mockGetNews = getNews as jest.Mock;

const routeParams = (locale: Locale) => Promise.resolve({ locale });

/** 200 characters, the limit the job and event schemas put on a title. */
const LONGEST_TITLE =
  "Senior Residential Facilities Superintendent and Grounds Maintenance " +
  "Coordinator for Veterans Housing Cooperative Properties across the " +
  "Greater Halifax Regional Municipality and the surrounding rural areas";

/** One slash-joined word with nowhere to break. */
const UNBREAKABLE = "Superintendent/Maintenance/Groundskeeper";

beforeEach(() => {
  jest.clearAllMocks();
  mockRequest.locale = "en";
});

// ── Jobs ─────────────────────────────────────────────────────────────────────

const job = (overrides: Partial<JobsResponse>): JobsResponse =>
  ({
    _id: "job-1",
    id: "job-1",
    role: "Shuttle Driver",
    company_name: "Northline Logistics",
    location: "Ottawa",
    ...overrides,
  }) as JobsResponse;

const LONG_COMPANY =
  "Canadian Corps of Commissionaires Nova Scotia Division Incorporated";
const LONG_PLACE = "Saint-Jean-sur-Richelieu-de-la-Montérégie-du-Haut-Richelieu";

const JOBS: JobsResponse[] = [
  job({
    _id: "job-long",
    id: "job-long",
    role: LONGEST_TITLE,
    company_name: LONG_COMPANY,
    location: LONG_PLACE,
    compensation: { currency: "CAD", basis: "hourly", min: 22, max: 26 },
    experience_level: "mid",
  }),
  job({ _id: "job-word", id: "job-word", role: UNBREAKABLE }),
];

async function renderJobs(
  search: { q?: string; page?: string; volunteer?: string } = {},
  locale: Locale = "en",
) {
  const page = await JobsPage({
    params: routeParams(locale),
    searchParams: Promise.resolve(search),
  });
  return renderWithIntl(page, { locale });
}

describe("the job board", () => {
  describe("a page number past the end", () => {
    it("goes to the last page, keeping the search, the pay filter and the language", async () => {
      mockGetJobs.mockResolvedValue({
        jobs: [],
        pagination: { totalItems: 27, totalPages: 2 },
      });

      await expect(
        renderJobs({ q: "ZZ", volunteer: "true", page: "99" }, "fr"),
      ).rejects.toThrow("NEXT_REDIRECT");

      expect(mockRedirect).toHaveBeenCalledTimes(1);
      expect(mockRedirect).toHaveBeenCalledWith(
        "/fr/jobs?q=ZZ&volunteer=true&page=2",
      );
    });

    it("goes to a clean address when everything fits on one page", async () => {
      mockGetJobs.mockResolvedValue({
        jobs: [],
        pagination: { totalItems: 7, totalPages: 1 },
      });

      await expect(renderJobs({ page: "99" })).rejects.toThrow(
        "NEXT_REDIRECT",
      );

      expect(mockRedirect).toHaveBeenCalledWith("/en/jobs");
    });

    it("asks the API for the page in the address, so the last page is the API's own answer", async () => {
      mockGetJobs.mockResolvedValue({
        jobs: [],
        pagination: { totalItems: 27, totalPages: 2 },
      });

      await expect(renderJobs({ page: "99" })).rejects.toThrow();

      expect(mockGetJobs).toHaveBeenCalledWith(
        expect.objectContaining({ page: 99 }),
      );
    });
  });

  it("leaves the last page itself alone", async () => {
    mockGetJobs.mockResolvedValue({
      jobs: JOBS,
      pagination: { totalItems: 22, totalPages: 2 },
    });

    await renderJobs({ page: "2" });

    expect(mockRedirect).not.toHaveBeenCalled();
    expect(screen.getByText("Page 2 of 2")).toBeInTheDocument();
  });

  it("keeps the empty state for a board with nothing on it", async () => {
    mockGetJobs.mockResolvedValue({
      jobs: [],
      pagination: { totalItems: 0, totalPages: 0 },
    });

    await renderJobs({ page: "99" });

    expect(mockRedirect).not.toHaveBeenCalled();
    expect(screen.getByText(en.Jobs.emptyNone)).toBeInTheDocument();
    expect(screen.getByText("No opportunities available")).toBeInTheDocument();
  });

  it("keeps the no-match state for a search that finds nothing", async () => {
    mockGetJobs.mockResolvedValue({
      jobs: [],
      pagination: { totalItems: 0, totalPages: 0 },
    });

    await renderJobs({ q: "qqqxnomatch", page: "3" });

    expect(mockRedirect).not.toHaveBeenCalled();
    expect(
      screen.getByText('No jobs match "qqqxnomatch"'),
    ).toBeInTheDocument();
  });

  it("says the board could not be loaded, and does not redirect, when the API fails", async () => {
    mockGetJobs.mockRejectedValue(new Error("network"));

    await renderJobs({ page: "99" });

    expect(mockRedirect).not.toHaveBeenCalled();
    expect(screen.getByText(en.Jobs.emptyLoadFailed)).toBeInTheDocument();
  });

  it("reads a page number that is not one as the first page", async () => {
    mockGetJobs.mockResolvedValue({
      jobs: JOBS,
      pagination: { totalItems: 27, totalPages: 2 },
    });

    await renderJobs({ page: "2.5" });

    expect(mockGetJobs).toHaveBeenCalledWith(
      expect.objectContaining({ page: 1 }),
    );
    expect(mockRedirect).not.toHaveBeenCalled();
  });

  describe("the card", () => {
    beforeEach(() => {
      mockGetJobs.mockResolvedValue({
        jobs: JOBS,
        pagination: { totalItems: 2, totalPages: 1 },
      });
    });

    it("holds the title to three lines and lets it break inside a word", async () => {
      await renderJobs();

      for (const role of [LONGEST_TITLE, UNBREAKABLE]) {
        const title = screen.getByRole("heading", { level: 3, name: role });
        expect(title).toHaveClass("line-clamp-3", "wrap-anywhere");
      }
    });

    it("keeps the whole title in the link's accessible name", async () => {
      await renderJobs();

      // The clamp is paint only. The link is named by its aria-label, which
      // is built from the full role and the company.
      const link = screen.getByRole("link", {
        name: `${LONGEST_TITLE} at ${LONG_COMPANY}`,
      });
      expect(link).toHaveAttribute("href", "/en/jobs/job-long");
    });

    it("lets a long company and a long place break, and keeps every icon square", async () => {
      await renderJobs();

      const card = screen
        .getByRole("heading", { level: 3, name: LONGEST_TITLE })
        .closest("article");
      expect(card).not.toBeNull();
      const inCard = within(card as HTMLElement);

      for (const value of [LONG_COMPANY, LONG_PLACE]) {
        expect(inCard.getByText(value)).toHaveClass("wrap-anywhere");
      }

      // Company, place, pay and experience: four facts, four icons.
      const icons = [LONG_COMPANY, LONG_PLACE, "$22 CAD to $26 CAD hourly", "Mid level"]
        .map((value) => inCard.getByText(value).querySelector("svg"));
      expect(icons).toHaveLength(4);
      for (const icon of icons) {
        expect(icon).not.toBeNull();
        expect(icon).toHaveClass("shrink-0", "w-4", "h-4");
      }
    });

    /**
     * The pay line was built by the English-only formatter, so the French
     * board read "$22 CAD to $26 CAD hourly" among French words.
     */
    it("writes the pay figure in French on the French board", async () => {
      await renderJobs({}, "fr");

      const card = screen
        .getByRole("heading", { level: 3, name: LONGEST_TITLE })
        .closest("article") as HTMLElement;
      // A no-break space sits between each figure and its dollar sign.
      const text = (card.textContent ?? "").replace(/[\u00a0\u202f]/g, " ");
      expect(text).toContain("22 $ CAD à 26 $ CAD l'heure");
      expect(text).not.toMatch(/\bto\b|hourly/);
    });

    it("says an unpaid role is unpaid, and prints no figure beside it", async () => {
      mockGetJobs.mockResolvedValue({
        jobs: [
          job({
            _id: "job-vol",
            id: "job-vol",
            role: "Community Greeter",
            // A stored figure on a volunteer row is never shown: the badge
            // and a pay range side by side is the defect this guards.
            compensation: {
              currency: "CAD",
              basis: "volunteer",
              min: 52000,
              max: 61000,
            },
          }),
        ],
        pagination: { totalItems: 1, totalPages: 1 },
      });

      for (const [locale, badge] of [
        ["en", en.Jobs.volunteerBadge],
        ["fr", fr.Jobs.volunteerBadge],
      ] as const) {
        const { unmount } = await renderJobs({}, locale);
        const card = screen
          .getByRole("heading", { level: 3, name: "Community Greeter" })
          .closest("article") as HTMLElement;
        expect(within(card).getByText(badge)).toBeInTheDocument();
        expect(card.textContent).not.toMatch(/\$|52|61/);
        unmount();
      }
    });
  });
});

// ── Events ───────────────────────────────────────────────────────────────────

const event = (overrides: Partial<EventRecord>): EventRecord => ({
  _id: "event-1",
  title: "Resume Workshop",
  description: "",
  category: "workshop",
  format: "virtual",
  status: "published",
  starts_at: "2027-07-15T22:00:00.000Z",
  ends_at: "2027-07-16T00:00:00.000Z",
  timezone: "America/Toronto",
  organizer_name: "Vetriconn",
  ...overrides,
});

/** One evening in Toronto: 6 to 8 p.m. on the 15th. */
const SAME_DAY = event({ _id: "event-same-day", title: "Resume Workshop" });

/**
 * The event from the pre-ship test. Three days in Vancouver, stored in UTC,
 * where both ends fall on the day after the local one.
 */
const THREE_DAYS = event({
  _id: "event-three-days",
  title: "Veterans Career Fair",
  category: "career-fair",
  format: "in_person",
  starts_at: "2027-07-03T03:30:00.000Z",
  ends_at: "2027-07-06T03:30:00.000Z",
  timezone: "America/Vancouver",
  city: "Vancouver",
  state_province: "BC",
});

/** Four hours that cross midnight: 10 p.m. on the 15th to 2 a.m. on the 16th. */
const OVERNIGHT = event({
  _id: "event-overnight",
  title: "Remembrance Vigil",
  category: "commemoration",
  format: "in_person",
  starts_at: "2027-07-16T02:00:00.000Z",
  ends_at: "2027-07-16T06:00:00.000Z",
  city: "Toronto",
  state_province: "ON",
});

const LONG_TITLED = event({ _id: "event-long", title: LONGEST_TITLE });
const ONE_WORD = event({ _id: "event-word", title: UNBREAKABLE });

type EventSearch = {
  when?: string;
  category?: string;
  format?: string;
  province?: string;
  city?: string;
  page?: string;
};

async function renderEvents(search: EventSearch = {}, locale: Locale = "en") {
  const page = await EventsPage({
    params: routeParams(locale),
    searchParams: Promise.resolve(search),
  });
  return renderWithIntl(page, { locale });
}

/**
 * The date line of an event's card: the element its link is described by.
 *
 * Read as text rather than through the accessible-description matcher. The
 * line is two adjacent spans, and jsdom's name computation puts a space
 * between them that no browser does.
 */
function whenLine(title: string): HTMLElement | null {
  const link = screen.getByRole("link", { name: title });
  return document.getElementById(link.getAttribute("aria-describedby") ?? "");
}

/** The line the event's own page prints for the same event. */
const detailPageLine = (record: EventRecord, locale: Locale) =>
  formatEventRange(
    record.starts_at,
    record.ends_at,
    record.timezone,
    createTranslator({
      locale,
      messages: locale === "fr" ? fr : en,
      namespace: "Events",
    }),
    locale === "fr" ? "fr-CA" : "en-CA",
  );

describe("the events list", () => {
  describe("when an event is, on its card", () => {
    beforeEach(() => {
      mockGetEvents.mockResolvedValue({
        events: [SAME_DAY, THREE_DAYS, OVERNIGHT],
        pagination: { totalItems: 3, totalPages: 1 },
      });
    });

    it("shows both dates for a three-day event", async () => {
      await renderEvents();

      const when = whenLine(THREE_DAYS.title);

      expect(when).toHaveTextContent("July 2, 2027");
      expect(when).toHaveTextContent("July 5, 2027");
      // What the card used to print: one date, and the same hour twice.
      expect(when).not.toHaveTextContent("July 2, 2027, 8:30 p.m. to 8:30 p.m.");
    });

    it("shows both dates for an event that only runs past midnight", async () => {
      await renderEvents();

      const when = whenLine(OVERNIGHT.title);

      expect(when).toHaveTextContent("July 15, 2027");
      expect(when).toHaveTextContent("10:00 p.m.");
      expect(when).toHaveTextContent("July 16, 2027");
      expect(when).toHaveTextContent("2:00 a.m.");
    });

    it("keeps one date and two times for an event inside a single day", async () => {
      await renderEvents();

      expect(whenLine(SAME_DAY.title)?.textContent).toBe(
        "July 15, 2027, 6:00 p.m. to 8:00 p.m. EDT",
      );
    });

    it.each(["en", "fr"] as const)(
      "says on the card what the event's own page says (%s)",
      async (locale) => {
        await renderEvents({}, locale);

        for (const record of [SAME_DAY, THREE_DAYS, OVERNIGHT]) {
          const line = detailPageLine(record, locale);
          expect(line).not.toBe("");
          expect(whenLine(record.title)?.textContent).toBe(line);
        }
      },
    );

    it("writes a French event that ends on a later day as Du ... au ...", async () => {
      // The card joined the two ends with the time separator. In French
      // that is "à", which each end already holds between its date and its
      // hour, so the line said it three times.
      await renderEvents({}, "fr");

      const when = whenLine(THREE_DAYS.title);

      expect(when?.textContent).toBe(
        "Du vendredi 2 juillet 2027 à 20 h 30 au lundi 5 juillet 2027 à 20 h 30 HAP",
      );
      // The word in front of the start is set with it, in the lead.
      expect(when?.querySelector(".font-semibold")).toHaveTextContent(
        /^Du vendredi 2 juillet 2027 à 20 h 30$/,
      );
    });

    it("leads with the start, in the heavier weight", async () => {
      await renderEvents();

      const lead = whenLine(THREE_DAYS.title)?.querySelector(".font-semibold");
      expect(lead).not.toBeNull();

      expect(lead).toHaveTextContent(/^Friday, July 2, 2027/);
      expect(lead).not.toHaveTextContent("July 5, 2027");
    });
  });

  it("leaves the date line out, and does not point at it, for an event whose times cannot be read", async () => {
    mockGetEvents.mockResolvedValue({
      events: [event({ _id: "event-broken", ends_at: "not a date" })],
      pagination: { totalItems: 1, totalPages: 1 },
    });

    await renderEvents();

    const link = screen.getByRole("link", { name: "Resume Workshop" });
    expect(link).not.toHaveAttribute("aria-describedby");
    expect(document.getElementById("event-event-broken-when")).toBeNull();
  });

  it("holds the title to three lines, lets it break inside a word, and keeps it whole as the link's name", async () => {
    mockGetEvents.mockResolvedValue({
      events: [LONG_TITLED, ONE_WORD],
      pagination: { totalItems: 2, totalPages: 1 },
    });

    await renderEvents();

    for (const title of [LONGEST_TITLE, UNBREAKABLE]) {
      expect(
        screen.getByRole("heading", { level: 3, name: title }),
      ).toHaveClass("line-clamp-3", "wrap-anywhere");
      expect(screen.getByRole("link", { name: title })).toBeInTheDocument();
    }
  });

  describe("a page number past the end", () => {
    it("goes to the last page, keeping every filter and the language", async () => {
      mockGetEvents.mockResolvedValue({
        events: [],
        pagination: { totalItems: 30, totalPages: 3 },
      });

      await expect(
        renderEvents(
          {
            when: "past",
            category: "workshop",
            format: "virtual",
            province: "NL",
            city: "St. John's",
            page: "99",
          },
          "fr",
        ),
      ).rejects.toThrow("NEXT_REDIRECT");

      expect(mockRedirect).toHaveBeenCalledWith(
        "/fr/events?when=past&category=workshop&format=virtual&province=NL&city=St.+John%27s&page=3",
      );
    });

    it("goes to the plain list when five events are all there is", async () => {
      // The case with no way back: one page of events, so no pager at all.
      mockGetEvents.mockResolvedValue({
        events: [],
        pagination: { totalItems: 5, totalPages: 1 },
      });

      await expect(renderEvents({ page: "99" })).rejects.toThrow(
        "NEXT_REDIRECT",
      );

      expect(mockRedirect).toHaveBeenCalledWith("/en/events");
    });
  });

  it("keeps the empty state for a calendar with nothing on it", async () => {
    mockGetEvents.mockResolvedValue({
      events: [],
      pagination: { totalItems: 0, totalPages: 0 },
    });

    await renderEvents({ page: "99" });

    expect(mockRedirect).not.toHaveBeenCalled();
    expect(screen.getByText(en.Events.emptyNone)).toBeInTheDocument();
  });

  it("says the events could not be loaded, and does not redirect, when the API fails", async () => {
    mockGetEvents.mockRejectedValue(new Error("network"));

    await renderEvents({ page: "99" });

    expect(mockRedirect).not.toHaveBeenCalled();
    // Said twice on purpose: in the count line and in the empty panel.
    expect(screen.getAllByText(en.Events.emptyLoadFailed)).toHaveLength(2);
  });
});

// ── News ─────────────────────────────────────────────────────────────────────

const headline = (overrides: Partial<NewsItem>): NewsItem => ({
  _id: "news-1",
  title: "Minister announces new funding for veterans",
  excerpt: "A short excerpt.",
  url: "https://www.canada.ca/en/veterans-affairs-canada/news/item.html",
  publisher: "Veterans Affairs Canada",
  category: "veterans",
  published_at: "2026-12-01T15:00:00.000Z",
  ...overrides,
});

/** Longer than the longest real headline seen, which was 223 characters. */
const LONG_HEADLINE = `${LONGEST_TITLE} and what the announcement means for them`;

const NEWS: NewsItem[] = [
  headline({
    _id: "news-long",
    title: LONG_HEADLINE,
    excerpt: "Lorem ipsum dolor sit amet. ".repeat(72),
  }),
  headline({ _id: "news-word", title: `Hiring begins for ${UNBREAKABLE}` }),
];

async function renderNews(
  search: { category?: string; page?: string } = {},
  locale: Locale = "en",
) {
  const page = await NewsPage({
    params: routeParams(locale),
    searchParams: Promise.resolve(search),
  });
  return renderWithIntl(page, { locale });
}

describe("the headlines", () => {
  describe("the card", () => {
    beforeEach(() => {
      mockGetNews.mockResolvedValue({
        news: NEWS,
        pagination: { totalItems: 2, totalPages: 1 },
      });
    });

    it("never cuts a headline short, and lets it break inside a word", async () => {
      await renderNews();

      const titles = screen.getAllByRole("heading", { level: 3 }).filter(
        (heading) => heading.closest("article") !== null,
      );
      expect(titles).toHaveLength(NEWS.length);

      for (const title of titles) {
        expect(title).toHaveClass("wrap-anywhere");
        expect(title.className).not.toMatch(/line-clamp/);
      }
      // All of it is in the link, the last word included.
      expect(
        titles.some((title) => title.textContent?.includes(LONG_HEADLINE)),
      ).toBe(true);
    });

    it("holds an excerpt to four lines", async () => {
      await renderNews();

      const excerpt = screen.getByText(/^Lorem ipsum dolor sit amet\./);
      expect(excerpt.tagName).toBe("P");
      expect(excerpt).toHaveClass("line-clamp-4");
    });

    it("keeps the last word and the link icon together without forbidding the word to break", async () => {
      await renderNews();

      const link = screen.getByRole("link", {
        name: new RegExp(`${UNBREAKABLE.replace(/\//g, "\\/")}`),
      });
      const icon = link.querySelector("svg");
      expect(icon).not.toBeNull();

      // The pair is one box, no wider than the heading it sits in.
      const pair = icon?.parentElement;
      expect(pair).toHaveClass("inline-flex", "max-w-full");
      expect(pair).toHaveTextContent(UNBREAKABLE);
      expect(icon).toHaveClass("shrink-0");

      // white-space: nowrap is what let a long last word hang out of the
      // card. Nothing in the headline may carry it.
      expect(link.querySelector(".whitespace-nowrap")).toBeNull();
    });
  });

  describe("a page number past the end", () => {
    it("goes to the last page, keeping the topic and the language", async () => {
      mockGetNews.mockResolvedValue({
        news: [],
        pagination: { totalItems: 65, totalPages: 6 },
      });

      await expect(
        renderNews({ category: "veterans", page: "99" }, "fr"),
      ).rejects.toThrow("NEXT_REDIRECT");

      expect(mockRedirect).toHaveBeenCalledWith(
        "/fr/news?category=veterans&page=6",
      );
    });

    it("drops a topic the API does not have, as the rest of the page does", async () => {
      mockGetNews.mockResolvedValue({
        news: [],
        pagination: { totalItems: 65, totalPages: 6 },
      });

      await expect(
        renderNews({ category: "bogus", page: "99" }),
      ).rejects.toThrow("NEXT_REDIRECT");

      expect(mockRedirect).toHaveBeenCalledWith("/en/news?page=6");
    });
  });

  it("keeps the empty state when there are no headlines", async () => {
    mockGetNews.mockResolvedValue({
      news: [],
      pagination: { totalItems: 0, totalPages: 0 },
    });

    await renderNews({ page: "99" });

    expect(mockRedirect).not.toHaveBeenCalled();
    expect(screen.getByText(en.News.emptyNone)).toBeInTheDocument();
  });

  it("says the headlines could not be loaded, and does not redirect, when the API fails", async () => {
    mockGetNews.mockRejectedValue(new Error("network"));

    await renderNews({ page: "99" });

    expect(mockRedirect).not.toHaveBeenCalled();
    expect(screen.getAllByText(en.News.loadFailed).length).toBeGreaterThan(0);
  });
});
