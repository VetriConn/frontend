/**
 * Tests for the country → region helpers behind the Country → Province/State →
 * City location fields.
 */
import {
  regionsFor,
  hasRegions,
  isProvinceCode,
  localizedRegionName,
  localizedRegionOptions,
  regionLabelKeyFor,
  type ProvinceTranslator,
} from "@/lib/regions";
import { PROVINCES } from "@/lib/job-fields";
import en from "@/messages/en";
import fr from "@/messages/fr";

/*
  The two translators, built from the catalogues the site ships.

  This is the same shape next-intl hands a component: useTranslations in a
  client one and getTranslations in a server one both produce a function from
  a key to a string, which is why lib/regions can serve both with one helper.
*/
const tEn: ProvinceTranslator = (code) => en.Provinces[code];
const tFr: ProvinceTranslator = (code) => fr.Provinces[code];

describe("regionsFor", () => {
  it("enumerates Canadian provinces", () => {
    const r = regionsFor("Canada");
    expect(r.find((x) => x.code === "ON")?.name).toBe("Ontario");
    expect(r.find((x) => x.code === "QC")?.name).toBe("Quebec");
    expect(r.length).toBe(13);
  });

  it("enumerates US states", () => {
    const r = regionsFor("United States");
    expect(r.find((x) => x.code === "CA")?.name).toBe("California");
    expect(r.length).toBeGreaterThan(50);
  });

  it("returns an empty list for countries we don't enumerate", () => {
    expect(regionsFor("Nigeria")).toEqual([]);
    expect(regionsFor(undefined)).toEqual([]);
    expect(regionsFor("")).toEqual([]);
  });
});

describe("hasRegions", () => {
  it("is true only where regions are enumerated", () => {
    expect(hasRegions("Canada")).toBe(true);
    expect(hasRegions("United States")).toBe(true);
    expect(hasRegions("Nigeria")).toBe(false);
    expect(hasRegions(undefined)).toBe(false);
  });
});

describe("regionLabelKeyFor", () => {
  it("names the region correctly per country", () => {
    expect(regionLabelKeyFor("Canada")).toBe("regionProvince");
    expect(regionLabelKeyFor("United States")).toBe("regionState");
    expect(regionLabelKeyFor("Nigeria")).toBe("regionProvinceOrState");
    expect(regionLabelKeyFor(undefined)).toBe("regionProvinceOrState");
  });
});

describe("localizedRegionName with the English catalogue", () => {
  it("resolves a stored code to its display name", () => {
    expect(localizedRegionName(tEn, "Canada", "ON")).toBe("Ontario");
    expect(localizedRegionName(tEn, "United States", "CA")).toBe("California");
  });

  it("falls back to the raw value for free-text or unknown regions", () => {
    expect(localizedRegionName(tEn, "Nigeria", "Lagos")).toBe("Lagos");
    expect(localizedRegionName(tEn, "Canada", "ZZ")).toBe("ZZ");
  });

  it("returns empty string when there is no code", () => {
    expect(localizedRegionName(tEn, "Canada", undefined)).toBe("");
    expect(localizedRegionName(tEn, undefined, "")).toBe("");
  });
});

/*
  The translated names.

  These run against the real catalogues rather than a fixture. A fixture would
  agree with the helper by construction and prove only that a Map lookup
  works; the thing worth guarding is that "QC" reaches a French reader as
  "Québec", accent and all, and that the thirteen arrive in an order a French
  reader would call alphabetical.
*/
describe("localizedRegionName", () => {
  it("translates a Canadian code through the catalogue", () => {
    expect(localizedRegionName(tFr, "Canada", "QC")).toBe("Québec");
    expect(localizedRegionName(tFr, "Canada", "BC")).toBe("Colombie-Britannique");
    expect(localizedRegionName(tFr, "Canada", "PE")).toBe("Île-du-Prince-Édouard");
    expect(localizedRegionName(tFr, "Canada", "NL")).toBe("Terre-Neuve-et-Labrador");
  });

  it("gives the English name on the English catalogue", () => {
    expect(localizedRegionName(tEn, "Canada", "QC")).toBe("Quebec");
    expect(localizedRegionName(tEn, "Canada", "NT")).toBe("Northwest Territories");
  });

  it("keeps the accents the French names are spelled with", () => {
    for (const code of ["BC", "NS", "NT", "PE", "QC", "NL", "NB"] as const) {
      const french = localizedRegionName(tFr, "Canada", code);
      expect(french).not.toBe(localizedRegionName(tEn, "Canada", code));
    }
    expect(localizedRegionName(tFr, "Canada", "NS")).toBe("Nouvelle-Écosse");
    expect(localizedRegionName(tFr, "Canada", "NT")).toBe("Territoires du Nord-Ouest");
    expect(localizedRegionName(tFr, "Canada", "NB")).toBe("Nouveau-Brunswick");
  });

  it("names a US state in French where French has its own name", () => {
    expect(localizedRegionName(tFr, "United States", "CA")).toBe("Californie");
    expect(localizedRegionName(tFr, "United States", "NY")).toBe("New York");
  });

  it("falls back to the stored string where the region is free text", () => {
    // The profile and sign-up flows accept anything outside Canada and the
    // US, so there is no code to look up and nothing to translate.
    expect(localizedRegionName(tFr, "Nigeria", "Lagos")).toBe("Lagos");
    expect(localizedRegionName(tFr, "France", "Bretagne")).toBe("Bretagne");
  });

  it("does not translate a Canadian code under another country", () => {
    // The thirteen codes happen not to collide with the US ones today. This
    // asserts the helper does not rely on that.
    expect(localizedRegionName(tFr, "United States", "QC")).toBe("QC");
    expect(localizedRegionName(tFr, undefined, "QC")).toBe("QC");
  });

  it("returns an empty string when there is no code", () => {
    expect(localizedRegionName(tFr, "Canada", undefined)).toBe("");
    expect(localizedRegionName(tFr, "Canada", "")).toBe("");
  });

  it("degrades to the raw value for a code nobody knows", () => {
    expect(localizedRegionName(tFr, "Canada", "ZZ")).toBe("ZZ");
  });
});

describe("isProvinceCode", () => {
  it("knows the thirteen", () => {
    expect(PROVINCES.every((p) => isProvinceCode(p.code))).toBe(true);
  });

  it("rejects a US state code and anything else", () => {
    expect(isProvinceCode("CA")).toBe(false);
    expect(isProvinceCode("NY")).toBe(false);
    expect(isProvinceCode("")).toBe(false);
    expect(isProvinceCode("Quebec")).toBe(false);
  });
});

describe("localizedRegionOptions", () => {
  it("orders the provinces as a French reader reads an alphabet", () => {
    expect(localizedRegionOptions("Canada", tFr, "fr").map((o) => o.label)).toEqual([
      "Alberta",
      "Colombie-Britannique",
      "Île-du-Prince-Édouard",
      "Manitoba",
      "Nouveau-Brunswick",
      "Nouvelle-Écosse",
      "Nunavut",
      "Ontario",
      "Québec",
      "Saskatchewan",
      "Terre-Neuve-et-Labrador",
      "Territoires du Nord-Ouest",
      "Yukon",
    ]);
  });

  it("orders them differently in English, and correctly", () => {
    // Note Northwest Territories ahead of Nova Scotia. The source list in
    // job-fields.ts is in CODE order, which puts NS before NT, so sorting on
    // the label fixes the English page as well as translating the French one.
    expect(localizedRegionOptions("Canada", tEn, "en").map((o) => o.label)).toEqual([
      "Alberta",
      "British Columbia",
      "Manitoba",
      "New Brunswick",
      "Newfoundland and Labrador",
      "Northwest Territories",
      "Nova Scotia",
      "Nunavut",
      "Ontario",
      "Prince Edward Island",
      "Quebec",
      "Saskatchewan",
      "Yukon",
    ]);
  });

  it("carries the code as the value, never the name", () => {
    // The filters and the API talk in codes. A label used as a value is the
    // bug this whole arrangement exists to make impossible, and translating
    // the labels would have turned it from a mismatch into a silent one.
    const options = localizedRegionOptions("Canada", tFr, "fr");
    expect(options.find((o) => o.label === "Québec")?.value).toBe("QC");
    expect(options.find((o) => o.label === "Nouvelle-Écosse")?.value).toBe("NS");
    expect(options.map((o) => o.value).sort()).toEqual(
      PROVINCES.map((p) => p.code).slice().sort(),
    );
  });

  it("lists the US states in French when the country is the US", () => {
    const options = localizedRegionOptions("United States", tFr, "fr");
    expect(options.length).toBeGreaterThan(50);
    expect(options.find((o) => o.value === "CA")?.label).toBe("Californie");
    expect(options[0].label).toBe("Alabama");
  });

  it("is empty for a country whose regions are free text", () => {
    expect(localizedRegionOptions("Nigeria", tFr, "fr")).toEqual([]);
    expect(localizedRegionOptions(undefined, tFr, "fr")).toEqual([]);
  });

  it("does not reorder the shared list it reads from", () => {
    // regionsFor hands back the module's own array. Sorting that in place
    // would reorder the province dropdown in the English-only dashboard too.
    const before = regionsFor("Canada").map((r) => r.code);
    localizedRegionOptions("Canada", tFr, "fr");
    expect(regionsFor("Canada").map((r) => r.code)).toEqual(before);
    expect(before).toEqual(PROVINCES.map((p) => p.code));
  });
});

describe("the Provinces catalogue", () => {
  it("names every code the job vocabulary declares, in both languages", () => {
    // tsc already fails on a missing key (lib/regions.ts calls t(code) with a
    // ProvinceCode). This is the other direction and the one a type cannot
    // see: a province added to job-fields.ts with no word written for it.
    for (const { code } of PROVINCES) {
      expect(typeof en.Provinces[code]).toBe("string");
      expect(en.Provinces[code].trim()).not.toBe("");
      expect(typeof fr.Provinces[code]).toBe("string");
      expect(fr.Provinces[code].trim()).not.toBe("");
    }
    const provinces = Object.keys(en.Provinces).filter(
      (key) => !key.startsWith("US_"),
    );
    expect(provinces.sort()).toEqual(
      PROVINCES.map((p) => p.code).slice().sort(),
    );
  });

  it("keeps the English catalogue and the shared vocabulary saying the same thing", () => {
    // Two statements of the English name, one in job-fields.ts for the
    // English-only console and one in the catalogue for the public pages.
    // This is what stops them drifting the first time somebody rewords one.
    for (const { code, name } of PROVINCES) {
      expect(en.Provinces[code]).toBe(name);
    }
  });
});
