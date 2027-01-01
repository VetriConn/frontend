/**
 * A job or an event that is not there must not be indexed.
 *
 * /jobs/<id> and /events/<id> answer 200 for an id that is pending, draft,
 * deleted or made up: they keep the header and the footer and show an in-page
 * "not found" panel, on purpose. So the status code tells a crawler nothing,
 * and the only thing that keeps the page out of a search index is the robots
 * directive in its metadata. Scraped listings are pruned after fourteen days,
 * so job URLs go dead constantly, and without the directive each one stays in
 * an index as a page titled "Job not found".
 *
 * The other half is the guard on the guard: a listing that IS there keeps
 * `index: true`, so the directive cannot spread to the pages that matter.
 *
 * So does a listing the server could not ask about. "Not there" is the API
 * answering 404 (or 400 for an event id it cannot read). A 503, a rate limit
 * or a dropped connection says nothing about the listing, which is very
 * likely live, and a crawler that came by in that minute must not be told to
 * drop it. Those pages say nothing of their own and inherit the layout's
 * metadata.
 *
 * The translator is next-intl's own over the shipped catalogues, so the title
 * asserted here is the title the site serves.
 */
import { createTranslator } from "next-intl";
import en from "@/messages/en";
import fr from "@/messages/fr";
import { getJobById } from "@/lib/api";
import { ApiError } from "@/lib/api/client";
import { getEventById } from "@/lib/api/events";
import { mapJobsResponse } from "@/lib/job-mapper";
import { generateMetadata as jobMetadata } from "@/app/[locale]/jobs/[id]/page";
import { generateMetadata as eventMetadata } from "@/app/[locale]/events/[id]/page";
import type { Messages } from "@/messages/en";
import type { EventRecord } from "@/types/event";
import type { Job } from "@/types/job";

jest.mock("next-intl/server", () => ({
  setRequestLocale: jest.fn(),
  getTranslations: jest.fn(
    async ({
      locale,
      namespace,
    }: {
      locale: "en" | "fr";
      namespace: keyof Messages;
    }) =>
      createTranslator({
        locale,
        messages: locale === "fr" ? fr : en,
        namespace,
        onError: (error: Error) => {
          throw error;
        },
      }),
  ),
}));
jest.mock("@/lib/api", () => ({ getJobById: jest.fn() }));
jest.mock("@/lib/api/events", () => ({ getEventById: jest.fn() }));
jest.mock("@/lib/job-mapper", () => ({ mapJobsResponse: jest.fn() }));
// The page bodies are not under test, and their client trees are not needed
// to read a page's metadata.
jest.mock("@/app/[locale]/jobs/[id]/JobDetailClient", () => ({
  __esModule: true,
  default: () => null,
}));
jest.mock("@/components/ui/Header", () => ({ Header: () => null }));
jest.mock("@/components/ui/Footer", () => ({
  __esModule: true,
  default: () => null,
}));

const mockGetJobById = getJobById as jest.Mock;
const mockGetEventById = getEventById as jest.Mock;
const mockMapJobsResponse = mapJobsResponse as jest.Mock;

const NOINDEX = { index: false, follow: true };

const JOB: Job = {
  id: "job-1",
  role: "Head Baker",
  company_name: "Maple Bakery",
  company_logo: "",
  location: "Halifax",
  tags: [],
  summary: "Bake bread.",
  responsibilities: [],
  qualifications: [],
};

const EVENT: EventRecord = {
  _id: "event-1",
  title: "Veterans Career Fair",
  description: "<p>Meet employers.</p>",
  category: "career-fair",
  format: "in_person",
  status: "published",
  starts_at: "2027-03-01T14:00:00.000Z",
  ends_at: "2027-03-01T18:00:00.000Z",
  timezone: "America/Toronto",
  organizer_name: "Vetriconn",
};

const params = (id: string, locale: string) =>
  Promise.resolve({ id, locale });

/**
 * Every way the server's own request can fail without the API having said
 * the listing is missing, as lib/api/client.ts throws them.
 */
const COULD_NOT_ASK: [string, string, Error][] = [
  ["the API is down (503)", "down", new ApiError(503, "Service unavailable")],
  [
    "the API limits the server's requests (429)",
    "limited",
    new ApiError(429, "Too many requests, please try again later."),
  ],
  [
    "the request never arrives",
    "offline",
    new Error(
      "Network error: Unable to connect to the server. Please try again.",
    ),
  ],
];

beforeEach(() => {
  jest.clearAllMocks();
});

describe("job detail metadata", () => {
  it("marks a missing job noindex, and still lets its links be followed", async () => {
    mockGetJobById.mockRejectedValue(new ApiError(404, "Job not found"));

    const metadata = await jobMetadata({ params: params("missing-1", "en") });

    expect(metadata.title).toBe("Job not found");
    expect(metadata.robots).toEqual(NOINDEX);
  });

  it("does the same on the French page", async () => {
    mockGetJobById.mockRejectedValue(new ApiError(404, "Job not found"));

    const metadata = await jobMetadata({ params: params("missing-2", "fr") });

    expect(metadata.title).toBe("Emploi introuvable");
    expect(metadata.robots).toEqual(NOINDEX);
  });

  it("leaves a job that exists indexable", async () => {
    mockGetJobById.mockResolvedValue({ _id: JOB.id });
    mockMapJobsResponse.mockReturnValue(JOB);

    const metadata = await jobMetadata({ params: params(JOB.id, "en") });

    expect(metadata.title).toBe("Head Baker, Maple Bakery");
    expect(metadata.robots).toEqual({ index: true, follow: true });
  });

  it.each(COULD_NOT_ASK)(
    "says nothing about a job when %s",
    async (_name, slug, failure) => {
      mockGetJobById.mockRejectedValue(failure);

      const metadata = await jobMetadata({
        params: params(`job-${slug}`, "en"),
      });

      // No noindex and no "Job not found": nothing of its own at all, so
      // the layout's title and its `index: true` stand.
      expect(metadata).toEqual({});
    },
  );
});

describe("event detail metadata", () => {
  it("marks a missing event noindex, and still lets its links be followed", async () => {
    mockGetEventById.mockRejectedValue(new ApiError(404, "Event not found"));

    const metadata = await eventMetadata({ params: params("missing-3", "en") });

    expect(metadata.title).toBe("Event not found");
    expect(metadata.robots).toEqual(NOINDEX);
  });

  it("does the same on the French page", async () => {
    mockGetEventById.mockRejectedValue(new ApiError(404, "Event not found"));

    const metadata = await eventMetadata({ params: params("missing-4", "fr") });

    expect(metadata.title).toBe("Activité introuvable");
    expect(metadata.robots).toEqual(NOINDEX);
  });

  it("leaves an event that exists indexable", async () => {
    mockGetEventById.mockResolvedValue(EVENT);

    const metadata = await eventMetadata({ params: params(EVENT._id, "en") });

    expect(metadata.title).toBe("Veterans Career Fair");
    expect(metadata.robots).toEqual({ index: true, follow: true });
  });

  it("treats an id the API cannot read as a missing event", async () => {
    // The events route checks the form of the id first and answers 400.
    mockGetEventById.mockRejectedValue(
      new ApiError(400, "Validation failed", [
        { field: "id", message: "Invalid id" },
      ]),
    );

    const metadata = await eventMetadata({ params: params("not-an-id", "en") });

    expect(metadata.title).toBe("Event not found");
    expect(metadata.robots).toEqual(NOINDEX);
  });

  it.each(COULD_NOT_ASK)(
    "says nothing about an event when %s",
    async (_name, slug, failure) => {
      mockGetEventById.mockRejectedValue(failure);

      const metadata = await eventMetadata({
        params: params(`event-${slug}`, "en"),
      });

      expect(metadata).toEqual({});
    },
  );
});
