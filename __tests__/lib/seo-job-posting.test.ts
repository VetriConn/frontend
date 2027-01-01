/**
 * The JobPosting structured data, on what a role pays and when it was posted.
 *
 * This is the copy of the job page a search engine reads. The page states
 * that a volunteer role is unpaid and never prints a figure beside that; the
 * markup said nothing about it being a volunteer role and would have
 * published a salary for one whose row carried figures.
 *
 * It also gave every listing today's date as the day it was posted, worked
 * out again on each render.
 */
import { generateJobPostingSchema } from "@/lib/seo";
import type { Job } from "@/types/job";

const job = (over: Partial<Job> = {}): Job =>
  ({
    id: "community-greeter-abc",
    role: "Community Greeter",
    company_name: "Legion Branch 12",
    description: "Welcome visitors to the branch.",
    summary: "Welcome visitors to the branch.",
    location: "Ottawa",
    tags: [],
    responsibilities: [],
    qualifications: [],
    ...over,
  }) as Job;

describe("generateJobPostingSchema", () => {
  describe("a volunteer role", () => {
    it("is marked as one", () => {
      const schema = generateJobPostingSchema(
        job({ compensation: { currency: "CAD", basis: "volunteer" } }),
      );
      expect(schema.employmentType).toBe("VOLUNTEER");
    });

    it("keeps the shape of the role beside it", () => {
      const schema = generateJobPostingSchema(
        job({
          job_type: "part-time",
          compensation: { currency: "CAD", basis: "volunteer" },
        }),
      );
      expect(schema.employmentType).toEqual(["PART_TIME", "VOLUNTEER"]);
    });

    it("states no salary, even when the row carries figures", () => {
      const schema = generateJobPostingSchema(
        job({
          compensation: {
            currency: "CAD",
            basis: "volunteer",
            min: 52000,
            max: 61000,
          },
        }),
      );
      expect(schema.baseSalary).toBeUndefined();
    });
  });

  describe("a paid role", () => {
    it("states its salary in the unit of its basis", () => {
      const schema = generateJobPostingSchema(
        job({
          job_type: "full-time",
          compensation: { currency: "CAD", basis: "hourly", min: 22, max: 26 },
        }),
      );
      expect(schema.baseSalary).toEqual({
        "@type": "MonetaryAmount",
        currency: "CAD",
        minValue: 22,
        maxValue: 26,
        unitText: "HOUR",
      });
      // One value stays a plain string, as before.
      expect(schema.employmentType).toBe("FULL_TIME");
    });

    it("is not called a volunteer role", () => {
      for (const basis of ["salary", "hourly", "commission", "stipend"] as const) {
        const schema = generateJobPostingSchema(
          job({ compensation: { currency: "CAD", basis, min: 100 } }),
        );
        expect(schema.employmentType).toBeUndefined();
        expect(schema.baseSalary).toBeDefined();
      }
    });
  });

  it("says nothing about pay or type for a listing that states neither", () => {
    const schema = generateJobPostingSchema(job());
    expect(schema.baseSalary).toBeUndefined();
    expect(schema.employmentType).toBeUndefined();
  });

  describe("the date posted", () => {
    afterEach(() => {
      jest.useRealTimers();
    });

    it("is the listing's own date, whatever day the page is rendered", () => {
      // Rendered months later: the markup used to say this day.
      jest.useFakeTimers().setSystemTime(new Date("2027-06-30T12:00:00.000Z"));

      const schema = generateJobPostingSchema(
        job({ created_at: "2027-01-02T15:00:00.000Z" }),
      );

      expect(schema.datePosted).toBe("2027-01-02T15:00:00.000Z");
    });

    it("is the same on every render", () => {
      const listing = job({ created_at: "2027-01-02T15:00:00.000Z" });
      jest.useFakeTimers().setSystemTime(new Date("2027-03-01T00:00:00.000Z"));
      const first = generateJobPostingSchema(listing).datePosted;
      jest.setSystemTime(new Date("2027-03-09T00:00:00.000Z"));

      expect(generateJobPostingSchema(listing).datePosted).toBe(first);
    });

    it.each([
      ["sent no date", undefined],
      ["sent one that cannot be read", "not a date"],
    ])("is left out when the API %s, never invented", (_what, created_at) => {
      const schema = generateJobPostingSchema(job({ created_at }));

      expect(schema).not.toHaveProperty("datePosted");
      // And it is absent from what is written to the page, not a null.
      expect(JSON.stringify(schema)).not.toContain("datePosted");
    });
  });
});
