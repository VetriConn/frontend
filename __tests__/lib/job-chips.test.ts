/**
 * Tests for the chips a job card shows, in the reader's language.
 *
 * The translators are next-intl's own over the shipped catalogues, for the
 * reason given in job-fields-localized.test.ts.
 */
import { createTranslator } from "next-intl";
import en from "@/messages/en";
import fr from "@/messages/fr";
import { localizedJobChipLabels, localizedTagLabel } from "@/lib/job-chips";
import type { JobFieldTranslator } from "@/lib/job-fields";

const onError = (error: Error) => {
  throw error;
};

const tEn: JobFieldTranslator = createTranslator({
  locale: "en",
  messages: en,
  namespace: "JobFields",
  onError,
});
const tFr: JobFieldTranslator = createTranslator({
  locale: "fr",
  messages: fr,
  namespace: "JobFields",
  onError,
});

describe("localizedJobChipLabels", () => {
  it("names category, job type and arrangement in French, in that order", () => {
    expect(
      localizedJobChipLabels(tFr, {
        tags: [],
        job_category: "healthcare",
        job_type: "full-time",
        work_arrangement: "onsite",
      }),
    ).toEqual(["Soins de santé", "Temps plein", "Sur place"]);
  });

  it("names the same job in English on the English board", () => {
    expect(
      localizedJobChipLabels(tEn, {
        tags: [],
        job_category: "healthcare",
        job_type: "full-time",
        work_arrangement: "onsite",
      }),
    ).toEqual(["Healthcare", "Full-time", "On-site"]);
  });

  it("falls back to the tags when the listing has no category", () => {
    expect(
      localizedJobChipLabels(tFr, {
        tags: [{ name: "skilled-trades" }, { name: "retail" }],
        job_type: "part-time",
      }),
    ).toEqual(["Métiers spécialisés", "Commerce de détail", "Temps partiel"]);
  });

  it("lets the category win over the tags", () => {
    expect(
      localizedJobChipLabels(tFr, {
        tags: [{ name: "retail" }],
        job_category: "security",
        work_arrangement: "hybrid",
      }),
    ).toEqual(["Sécurité", "Hybride"]);
  });

  it("still shows a job type when there is neither category nor tag", () => {
    expect(
      localizedJobChipLabels(tFr, { tags: [], job_type: "seasonal" }),
    ).toEqual(["Saisonnier"]);
  });

  it("shows the same name once", () => {
    expect(
      localizedJobChipLabels(tFr, {
        tags: [{ name: "retail" }, { name: "Retail" }, { name: " retail " }],
      }),
    ).toEqual(["Commerce de détail"]);
  });

  it("drops a blank tag and returns nothing for a listing that states nothing", () => {
    expect(
      localizedJobChipLabels(tFr, { tags: [{ name: "  " }, { name: "" }] }),
    ).toEqual([]);
    expect(localizedJobChipLabels(tFr, { tags: [] })).toEqual([]);
  });
});

describe("localizedTagLabel", () => {
  it("names a tag that is an industry code, whatever its case", () => {
    expect(localizedTagLabel(tFr, "customer-service")).toBe(
      "Service à la clientèle",
    );
    expect(localizedTagLabel(tFr, " Customer-Service ")).toBe(
      "Service à la clientèle",
    );
    expect(localizedTagLabel(tEn, "customer-service")).toBe("Customer Service");
  });

  it("de-slugs a tag that is not an industry rather than dropping it", () => {
    expect(localizedTagLabel(tFr, "forklift_operator")).toBe(
      "Forklift operator",
    );
  });

  it("returns an empty string for a blank tag", () => {
    expect(localizedTagLabel(tFr, "   ")).toBe("");
  });
});
