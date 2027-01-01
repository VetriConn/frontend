/**
 * Tests for job display rules.
 *
 * These encode the two failures that aggregated listings caused: applications
 * routed into our own flow when the real posting lives elsewhere, and hourly
 * pay rendered as "$0K/year".
 */

import { createFormatter, createTranslator } from "next-intl";
import {
  isAggregatedJob,
  getExternalApplyUrl,
  formatJobSalary,
  formatJobPay,
  localizedJobSalary,
  isVolunteerRole,
  VOLUNTEER_UNPAID_LABEL,
  getPayBasis,
  hasComparableSalary,
  jobPreviewParts,
  type JobPayTranslator,
} from "@/lib/job-display";
import en from "@/messages/en";
import fr from "@/messages/fr";
import type { PaymentType } from "@/lib/job-fields";

/**
 * Pay, as the API now ships it: one object. `currency` is always present;
 * everything else is stated only when the listing says so, so an omitted
 * `min` means "no figure given" rather than "pays nothing".
 */
const pay = (fields: {
  min?: number;
  max?: number;
  basis?: PaymentType;
  text?: string;
}) => ({ compensation: { currency: "CAD", ...fields } });

/** A listing that states nothing at all about pay. */
const noPay = { compensation: undefined };

describe("isAggregatedJob", () => {
  it("should be true for scraped listings", () => {
    expect(isAggregatedJob({ source: "scraped" })).toBe(true);
  });

  it("should be false for employer-posted listings", () => {
    expect(isAggregatedJob({ source: "user" })).toBe(false);
  });

  it("should be false when source is absent, as on older rows", () => {
    expect(isAggregatedJob({})).toBe(false);
  });
});

describe("getExternalApplyUrl", () => {
  it("should use external_url for a scraped listing", () => {
    expect(
      getExternalApplyUrl({
        source: "scraped",
        external_url: "https://jobbank.gc.ca/posting/123",
      }),
    ).toBe("https://jobbank.gc.ca/posting/123");
  });

  it("should use applicationLink for an employer's external process", () => {
    expect(
      getExternalApplyUrl({ applicationLink: "https://acme.com/careers/7" }),
    ).toBe("https://acme.com/careers/7");
  });

  it("should prefer external_url when a listing somehow has both", () => {
    expect(
      getExternalApplyUrl({
        source: "scraped",
        external_url: "https://jobbank.gc.ca/posting/123",
        applicationLink: "https://acme.com/careers/7",
      }),
    ).toBe("https://jobbank.gc.ca/posting/123");
  });

  it("should return null for a normal listing, keeping it in our own flow", () => {
    expect(getExternalApplyUrl({ source: "user" })).toBeNull();
  });

  it("should treat a whitespace-only URL as absent", () => {
    expect(getExternalApplyUrl({ external_url: "   " })).toBeNull();
  });
});

describe("getPayBasis", () => {
  it.each([
    ["$18.50 hourly", "hourly"],
    ["$22.00 / hr", "hourly"],
    ["$25 per hour", "hourly"],
    ["$45,000 annually", "annual"],
    ["$60,000 to $75,000 per year", "annual"],
  ])("should read %s as %s", (text, expected) => {
    expect(getPayBasis(pay({ text: text }))).toBe(expected);
  });

  it("should treat weekly and monthly rates as unspecified, not annual", () => {
    expect(getPayBasis(pay({ text: "$1,200 monthly" }))).toBe("unspecified");
    expect(getPayBasis(pay({ text: "$500 weekly" }))).toBe("unspecified");
  });

  it("should treat non-numeric wording as unspecified", () => {
    expect(getPayBasis(pay({ text: "Competitive" }))).toBe("unspecified");
    expect(getPayBasis(pay({ text: "To be discussed" }))).toBe("unspecified");
  });

  it("should read a numeric salary with no source text as annual", () => {
    expect(getPayBasis(pay({ min: 45000 }))).toBe("annual");
  });

  it("should read a job with no pay information as unspecified", () => {
    expect(getPayBasis(noPay)).toBe("unspecified");
    expect(getPayBasis(pay({}))).toBe("unspecified");
  });
});

describe("hasComparableSalary", () => {
  it("should be true for a numeric annual salary", () => {
    expect(hasComparableSalary(pay({ min: 45000 }))).toBe(true);
  });

  it("should be true for a complete range", () => {
    expect(
      hasComparableSalary(pay({ min: 45000, max: 60000 })),
    ).toBe(true);
  });

  it("should be false for an hourly role, which salary filters cannot match", () => {
    expect(
      hasComparableSalary(pay({ min: 0, text: "$18.50 hourly" })),
    ).toBe(false);
  });

  it("should be false when there is no pay information", () => {
    expect(hasComparableSalary(noPay)).toBe(false);
  });
});

describe("formatJobSalary", () => {
  describe("aggregated listings", () => {
    it("should show the source's own wording for hourly pay", () => {
      // The regression: 18.5 / 1000 rounded to 0 and was labelled "/year".
      expect(
        formatJobSalary(pay({ min: 18.5, text: "$18.50 hourly" })),
      ).toBe("$18.50 hourly");
    });

    it("should prefer salary_text over a parsed number", () => {
      expect(
        formatJobSalary(pay({ min: 2, text: "2 positions, $25.00 hourly" })),
      ).toBe("2 positions, $25.00 hourly");
    });

    it("should ignore a whitespace-only salary_text", () => {
      expect(
        formatJobSalary(pay({ min: 45000, max: 45000, text: "   " })),
      ).toBe("$45K/year");
    });
  });

  describe("unknown pay", () => {
    it("should return null when the scraper found no figure", () => {
      // The scraper writes 0 when it cannot parse a salary.
      expect(formatJobSalary(pay({}))).toBeNull();
    });

    it("should return null when there is no salary at all", () => {
      expect(formatJobSalary(noPay)).toBeNull();
    });

    it("should return null for a range missing both ends", () => {
      expect(
        formatJobSalary(pay({})),
      ).toBeNull();
    });
  });

  describe("compact variant", () => {
    it("should state a lone minimum as a floor, not an exact figure", () => {
      // The wizard has separate minimum and maximum boxes, so a lone minimum
      // genuinely means "from". This is the one rendering the collapsed shape
      // changed, and deliberately: the old model kept an exact figure and a
      // range floor in different fields and rendered both identically.
      expect(formatJobSalary(pay({ min: 45000 }))).toBe("From $45K/year");
    });

    it("should render equal ends as one figure, not a range", () => {
      expect(formatJobSalary(pay({ min: 45000, max: 45000 }))).toBe("$45K/year");
    });

    it("should render a range", () => {
      expect(
        formatJobSalary(pay({ min: 45000, max: 60000 })),
      ).toBe("$45K to $60K/year");
    });

    it("should prefer a complete range over a single salary", () => {
      expect(
        formatJobSalary(pay({ min: 50000, max: 70000 })),
      ).toBe("$50K to $70K/year");
    });
  });

  describe("full variant", () => {
    it("should render the exact amount with its currency", () => {
      expect(formatJobSalary(pay({ min: 45000, max: 45000 }), "full")).toBe(
        "$45,000 CAD",
      );
    });

    it("should render a full range", () => {
      expect(
        formatJobSalary(
          pay({ min: 45000, max: 60000 }),
          "full",
        ),
      ).toBe("$45,000 CAD to $60,000 CAD");
    });

    it("should not render a bare zero as free work", () => {
      // JobResultsList previously showed "$0 CAD" for unparseable salaries.
      expect(formatJobSalary(pay({}), "full")).toBeNull();
    });
  });

  describe("payment type", () => {
    it("should word an hourly range hourly, not as $0K/year", () => {
      expect(
        formatJobSalary(pay({ basis: "hourly", min: 25, max: 30 })),
      ).toBe("$25 to $30/hour");
    });

    it("should word an hourly single figure hourly in full variant", () => {
      expect(
        formatJobSalary(pay({ basis: "hourly", min: 28, max: 28 }), "full"),
      ).toBe("$28 CAD hourly");
    });

    it("should keep annual wording for salary payment type", () => {
      expect(
        formatJobSalary(pay({ basis: "salary", min: 45000, max: 45000 })),
      ).toBe("$45K/year");
    });

    it("getPayBasis should trust the stored column over text inference", () => {
      expect(
        getPayBasis(pay({ basis: "hourly", text: "$45,000 a year" })),
      ).toBe("hourly");
      expect(getPayBasis(pay({ basis: "commission" }))).toBe("unspecified");
    });

    it("should keep cents on an hourly rate, but not on a round one", () => {
      // The bug: toLocaleString() rendered 18.5 as "$18.5/hour".
      expect(
        formatJobSalary(
          pay({ basis: "hourly", min: 18.5, max: 24.75 }),
          "compact",
        ),
      ).toBe("$18.50 to $24.75/hour");
      // A whole rate stays clean rather than "$25.00/hour".
      expect(
        formatJobSalary(pay({ basis: "hourly", min: 25, max: 25 }), "compact"),
      ).toBe("$25/hour");
    });
  });

  describe("money precision", () => {
    it("should show a non-hourly figure in whole dollars, never one decimal", () => {
      // The bug: toLocaleString() printed what was typed, so this pair read
      // "$12,345,678.9 CAD to $98,765,432.1 CAD".
      expect(
        formatJobSalary(pay({ min: 12345678.9, max: 98765432.1 }), "full"),
      ).toBe("$12,345,679 CAD to $98,765,432 CAD");
    });

    it("should round an annual salary with cents to the dollar", () => {
      expect(
        formatJobSalary(
          pay({ basis: "salary", min: 45000.49, max: 45000.49 }),
          "full",
        ),
      ).toBe("$45,000 CAD");
      expect(
        formatJobSalary(pay({ basis: "salary", min: 61999.5 }), "full"),
      ).toBe("From $62,000 CAD");
    });

    it("should treat a stipend and a commission figure as whole dollars too", () => {
      expect(
        formatJobSalary(
          pay({ basis: "stipend", min: 1500.75, max: 1500.75 }),
          "full",
        ),
      ).toBe("$1,501 CAD");
      expect(
        formatJobSalary(pay({ basis: "commission", max: 2500.2 }), "full"),
      ).toBe("Up to $2,500 CAD");
    });

    it("should keep cents on an hourly rate in the full variant, only when present", () => {
      expect(
        formatJobSalary(
          pay({ basis: "hourly", min: 18.5, max: 24.75 }),
          "full",
        ),
      ).toBe("$18.50 CAD to $24.75 CAD hourly");
      expect(
        formatJobSalary(pay({ basis: "hourly", min: 22, max: 26 }), "full"),
      ).toBe("$22 CAD to $26 CAD hourly");
    });
  });

  describe("volunteer roles", () => {
    it("should have no salary line, in either variant", () => {
      expect(formatJobSalary(pay({ basis: "volunteer" }))).toBeNull();
      expect(formatJobSalary(pay({ basis: "volunteer" }), "full")).toBeNull();
    });

    it("should never print a figure beside an unpaid role", () => {
      // The board showed "$52,000 CAD to $61,000 CAD" and "Volunteer, unpaid"
      // on one card. The server refuses the pair now; this is the same rule
      // on the way out, for a row that somehow carries both.
      expect(
        formatJobSalary(pay({ basis: "volunteer", min: 52000, max: 61000 })),
      ).toBeNull();
      expect(
        formatJobSalary(
          pay({ basis: "volunteer", min: 52000, max: 61000 }),
          "full",
        ),
      ).toBeNull();
      expect(
        formatJobSalary(pay({ basis: "volunteer", text: "$20 hourly" })),
      ).toBeNull();
    });
  });

  describe("partial ranges", () => {
    it('renders a min-only range as "From"', () => {
      expect(
        formatJobSalary(pay({ min: 50000, max: 0 })),
      ).toBe("From $50K/year");
    });

    it('renders a max-only range as "Up to"', () => {
      expect(
        formatJobSalary(pay({ min: 0, max: 90000 })),
      ).toBe("Up to $90K/year");
    });

    it("renders nothing when neither bound is set", () => {
      expect(
        formatJobSalary(pay({ min: 0, max: 0 })),
      ).toBeNull();
    });
  });
});

describe("isVolunteerRole", () => {
  it("should be true only for the volunteer basis", () => {
    expect(isVolunteerRole(pay({ basis: "volunteer" }))).toBe(true);
    for (const basis of ["salary", "hourly", "commission", "stipend"] as const) {
      expect(isVolunteerRole(pay({ basis }))).toBe(false);
    }
  });

  it("should be false when the listing states no basis or no pay at all", () => {
    expect(isVolunteerRole(pay({ min: 45000 }))).toBe(false);
    expect(isVolunteerRole(pay({}))).toBe(false);
    expect(isVolunteerRole(noPay)).toBe(false);
  });
});

/**
 * The pay line the English-only surfaces print.
 *
 * The dashboard's cards each wrote `formatJobSalary(job) ?? "Competitive"`.
 * A volunteer role has no figure, so it took the fallback, and an unpaid
 * role was advertised to a retiree as paying "Competitive".
 */
describe("formatJobPay", () => {
  it("should say an unpaid role is unpaid", () => {
    expect(formatJobPay(pay({ basis: "volunteer" }))).toBe("Volunteer, unpaid");
    expect(formatJobPay(pay({ basis: "volunteer" }), "full")).toBe(
      VOLUNTEER_UNPAID_LABEL,
    );
  });

  it("should not fall through to a caller's fallback for an unpaid role", () => {
    // The exact expression the dashboard cards use.
    expect(formatJobPay(pay({ basis: "volunteer" })) ?? "Competitive").toBe(
      "Volunteer, unpaid",
    );
  });

  it("should say unpaid, not the figure, when a volunteer row carries one", () => {
    expect(
      formatJobPay(pay({ basis: "volunteer", min: 52000, max: 61000 }), "full"),
    ).toBe("Volunteer, unpaid");
  });

  it("should format a paid role exactly as formatJobSalary does", () => {
    expect(formatJobPay(pay({ min: 45000, max: 60000 }))).toBe(
      "$45K to $60K/year",
    );
    expect(formatJobPay(pay({ basis: "hourly", min: 22, max: 26 }), "full")).toBe(
      "$22 CAD to $26 CAD hourly",
    );
    expect(formatJobPay(pay({ text: "$18.50 hourly" }))).toBe("$18.50 hourly");
  });

  it("should stay null when the listing states nothing about pay", () => {
    // Null is the one case a caller may fill with its own wording.
    expect(formatJobPay(pay({}))).toBeNull();
    expect(formatJobPay(noPay)).toBeNull();
  });

  it("should word the English label as the public board's catalogue does", () => {
    // Two sources for one phrase: the dashboard is English only and reads
    // the constant, the board is bilingual and reads the catalogue. This is
    // what keeps them from drifting.
    expect(VOLUNTEER_UNPAID_LABEL).toBe(en.Jobs.volunteerBadge);
  });
});

/**
 * The pay line the public pages print, in the reader's language.
 *
 * formatJobSalary used to serve these pages too, so the French board and the
 * French job page read "Salaire : $22 to $26/hour". The translators and the
 * number formatters here are next-intl's own over the shipped catalogues,
 * with an onError that throws, so a missing phrase cannot pass as its key.
 */
describe("localizedJobSalary", () => {
  const onError = (error: Error) => {
    throw error;
  };
  const tEn: JobPayTranslator = createTranslator({
    locale: "en",
    messages: en,
    namespace: "Jobs",
    onError,
  });
  const tFr: JobPayTranslator = createTranslator({
    locale: "fr",
    messages: fr,
    namespace: "Jobs",
    onError,
  });
  const numberEn = createFormatter({ locale: "en", onError }).number;
  const numberFr = createFormatter({ locale: "fr", onError }).number;

  /**
   * French groups thousands with a narrow no-break space and the catalogue
   * puts a no-break space before the dollar sign. Both read as a space, and
   * an expectation is easier to check written with ordinary ones.
   */
  const plain = (line: string | null) => line?.replace(/[\u00a0\u202f]/g, " ");

  const french = (job: Parameters<typeof localizedJobSalary>[2], variant?: "compact" | "full") =>
    plain(localizedJobSalary(tFr, numberFr, job, variant));

  /** Every shape a figure takes, in every basis the wording depends on. */
  const SHAPES = [
    pay({ min: 45000, max: 60000 }),
    pay({ min: 45000, max: 45000 }),
    pay({ min: 45000 }),
    pay({ max: 60000 }),
    pay({ basis: "salary", min: 61999.5, max: 80000 }),
    pay({ basis: "hourly", min: 22, max: 26 }),
    pay({ basis: "hourly", min: 18.5, max: 18.5 }),
    pay({ basis: "hourly", min: 18.5 }),
    pay({ basis: "hourly", max: 30 }),
    pay({ basis: "stipend", min: 1500 }),
    pay({ basis: "commission", max: 2500.2 }),
    pay({ min: 12345678.9, max: 98765432.1 }),
    { compensation: { currency: "", min: 45000, max: 60000 } },
    { compensation: { currency: "", basis: "hourly" as const, min: 22 } },
    pay({ text: "$18.50 hourly" }),
    pay({ min: 2, text: "Salary: $25.00 hourly" }),
    pay({ basis: "volunteer" }),
    pay({ basis: "volunteer", min: 52000, max: 61000 }),
    pay({}),
    noPay,
  ];

  it("should say in English exactly what formatJobSalary says", () => {
    // Two sources for one wording: the dashboard reads the function's own
    // English, the public pages read Jobs.pay. This is what keeps an English
    // reader from seeing a different line on each side of the sign-in.
    for (const job of SHAPES) {
      for (const variant of ["compact", "full"] as const) {
        expect(localizedJobSalary(tEn, numberEn, job, variant)).toBe(
          formatJobSalary(job, variant),
        );
      }
    }
  });

  it("should write a range in French, with the dollar sign after the figure", () => {
    expect(french(pay({ basis: "hourly", min: 22, max: 26 }))).toBe(
      "22 $ à 26 $ l'heure",
    );
    expect(french(pay({ min: 45000, max: 60000 }))).toBe(
      "45 k$ à 60 k$ par année",
    );
    expect(french(pay({ min: 45000, max: 60000 }), "full")).toBe(
      "45 000 $ CAD à 60 000 $ CAD",
    );
    expect(french(pay({ basis: "hourly", min: 22, max: 26 }), "full")).toBe(
      "22 $ CAD à 26 $ CAD l'heure",
    );
  });

  it("should use the French decimal comma for an hourly rate with cents", () => {
    expect(french(pay({ basis: "hourly", min: 18.5, max: 18.5 }))).toBe(
      "18,50 $ l'heure",
    );
  });

  it("should state a lone bound as a bound in French", () => {
    expect(french(pay({ min: 45000 }))).toBe("À partir de 45 k$ par année");
    expect(french(pay({ basis: "hourly", max: 30 }), "full")).toBe(
      "Jusqu'à 30 $ CAD l'heure",
    );
  });

  it("should leave no English connecting word in a French line", () => {
    for (const job of SHAPES) {
      for (const variant of ["compact", "full"] as const) {
        // A source's own wording is printed as it arrived, so it is left out
        // here: "$18.50 hourly" is the board's text, not ours.
        if (job.compensation?.text) continue;
        const line = localizedJobSalary(tFr, numberFr, job, variant);
        if (line === null) continue;
        expect(line).not.toMatch(/\b(to|from|up to|hour|hourly|year)\b/i);
        expect(line).not.toMatch(/^\$/);
      }
    }
  });

  it("should keep the figure and its dollar sign on one line in French", () => {
    // A no-break space, so "22" and "$" cannot be split by a line wrap.
    expect(localizedJobSalary(tFr, numberFr, pay({ basis: "hourly", min: 22 }))).toBe(
      "À partir de 22\u00a0$ l'heure",
    );
  });

  it("should print a source's own wording untranslated", () => {
    expect(french(pay({ text: "$18.50 hourly" }))).toBe("$18.50 hourly");
    expect(french(pay({ min: 2, text: "Salary: $25.00 hourly" }))).toBe(
      "$25.00 hourly",
    );
  });

  it("should have no line for a volunteer role or an unstated salary", () => {
    for (const job of [
      pay({ basis: "volunteer" }),
      pay({ basis: "volunteer", min: 52000, max: 61000 }),
      pay({ basis: "volunteer", text: "$20 hourly" }),
      pay({}),
      noPay,
    ]) {
      expect(localizedJobSalary(tFr, numberFr, job)).toBeNull();
      expect(localizedJobSalary(tEn, numberEn, job, "full")).toBeNull();
    }
  });
});

/**
 * What a result card says about a job.
 *
 * The card showed the brief and nothing else, which penalised the postings
 * that used the builder as intended: `summary` derives from the Job Brief
 * alone, so putting the substance under "What You'll Do" produced a
 * near-empty card, while an aggregated listing whose whole body is one run of
 * duties looked full.
 */
describe("jobPreviewParts", () => {
  it("continues a brief with the duties it did not state", () => {
    expect(
      jobPreviewParts("Lead a crew of twelve on our Burnaby floor.", [
        "Run the daily shift plan",
        "Own the safety walk",
      ]),
    ).toEqual([
      "Lead a crew of twelve on our Burnaby floor.",
      "Run the daily shift plan",
      "Own the safety walk",
    ]);
  });

  it("gives a posting with no brief something to say", () => {
    // A real row in the database: no summary at all, three duties. The card
    // rendered an empty paragraph and no reason to click.
    expect(jobPreviewParts(undefined, ["Greet people", "Heal people"])).toEqual([
      "Greet people",
      "Heal people",
    ]);
    expect(jobPreviewParts("", [])).toEqual([]);
  });

  it("does not repeat what a truncated brief already began", () => {
    // Aggregated listings: the brief is the first 280 characters of the same
    // text the duties were pulled from, so it ends part-way through the list.
    const brief =
      "Tasks: Collect and document user's requirements. Coordinate the development, installation, integration a…";
    expect(
      jobPreviewParts(brief, [
        "Collect and document user's requirements",
        "Define system functionality",
      ]),
    ).toEqual([brief, "Define system functionality"]);
  });

  it("matches a restated duty regardless of casing or spacing", () => {
    expect(
      jobPreviewParts("Tasks: define system   functionality.", [
        "Define System Functionality",
        "Upgrade and maintain software",
      ]),
    ).toEqual(["Tasks: define system   functionality.", "Upgrade and maintain software"]);
  });

  it("still splits a piped brief into its fragments", () => {
    expect(jobPreviewParts("Sort freight | Load trucks", ["Close the yard"])).toEqual([
      "Sort freight",
      "Load trucks",
      "Close the yard",
    ]);
  });
});
