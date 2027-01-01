/**
 * What the events filter bar tells a reader who has scripts turned off.
 *
 * The four narrowing controls are CustomDropdown, the house control, and on
 * a phone they sit behind a Filters button. All of it needs JavaScript, by
 * decision. Without it the dropdowns and the button still look operable and
 * do nothing, and nothing on the page said why. The city search is a plain
 * form and carries on working, so the bar now says both things, in the
 * reader's language, inside a <noscript>.
 *
 * Rendered with the server renderer, because the server's HTML is the only
 * place the note exists. A browser with scripts on never shows a <noscript>,
 * and React does not render one's children on the client at all, so a
 * client render of this component would hold an empty element and prove
 * nothing. What is asserted is the HTML a visitor without JavaScript is sent.
 */
import { renderToStaticMarkup } from "react-dom/server";
import { NextIntlClientProvider } from "next-intl";
import en from "@/messages/en";
import fr from "@/messages/fr";
import EventFilterBar from "@/app/[locale]/events/EventFilterBar";
import type { Locale } from "@/i18n/routing";

jest.mock("next/navigation", () => ({
  useRouter: () => ({ push: jest.fn(), replace: jest.fn() }),
  usePathname: () => "/events",
}));

// The dropdowns are not what this asserts, and the real one cannot go
// through the server renderer here: it opens its list in a portal whenever a
// document exists, which under jsdom is always and on the real server never.
jest.mock("@/components/ui/CustomDropdown", () => ({
  CustomDropdown: ({ label }: { label: string }) => (
    <button type="button">{label}</button>
  ),
}));

const NO_FILTERS = {
  when: "upcoming",
  category: "",
  format: "",
  province: "",
  city: "",
};

function serverHtml(locale: Locale, values = NO_FILTERS): string {
  return renderToStaticMarkup(
    <NextIntlClientProvider
      locale={locale}
      messages={locale === "fr" ? fr : en}
      timeZone="America/Toronto"
    >
      <EventFilterBar values={values} />
    </NextIntlClientProvider>,
  );
}

/** The city search form, and the hidden fields inside it as name to value. */
function searchForm(html: string) {
  const form = /<form[^>]*role="search"[^>]*>([\s\S]*?)<\/form>/.exec(html);
  expect(form).not.toBeNull();
  const hidden = Object.fromEntries(
    [...(form?.[1] ?? "").matchAll(/<input[^>]*type="hidden"[^>]*>/g)].map(
      ([tag]) => [
        /name="([^"]*)"/.exec(tag)?.[1] ?? "",
        /value="([^"]*)"/.exec(tag)?.[1] ?? "",
      ],
    ),
  );
  return { html: form?.[0] ?? "", body: form?.[1] ?? "", hidden };
}

/** The contents of the one <noscript> in the bar, tags and all. */
function noScriptBlock(html: string): string {
  const blocks = [...html.matchAll(/<noscript[^>]*>([\s\S]*?)<\/noscript>/g)];
  expect(blocks).toHaveLength(1);
  return blocks[0][1];
}

describe("the events filter bar without JavaScript", () => {
  it("says in English that the filters need JavaScript and the city search does not", () => {
    const note = noScriptBlock(serverHtml("en"));

    expect(note).toContain(en.Events.filtersNeedScript);
    expect(note).toContain("The filters need JavaScript");
    expect(note).toContain("Searching by city still works");
  });

  it("says the same in French", () => {
    const note = noScriptBlock(serverHtml("fr"));

    expect(note).toContain(fr.Events.filtersNeedScript);
    expect(note).toContain("Les filtres nécessitent JavaScript");
    expect(note).toContain("La recherche par ville fonctionne quand même");
    expect(note).not.toContain(en.Events.filtersNeedScript);
  });

  it.each(["en", "fr"] as const)(
    "puts the note between the search that works and the filters that do not (%s)",
    (locale) => {
      const html = serverHtml(locale);

      const search = html.indexOf('role="search"');
      const note = html.indexOf("<noscript");
      const filters = html.indexOf('id="event-filters"');

      expect(search).toBeGreaterThan(-1);
      expect(note).toBeGreaterThan(search);
      expect(filters).toBeGreaterThan(note);
    },
  );

  it("is a block, so the bar's own spacing separates it from the controls", () => {
    // A <noscript> is an inline box wherever it renders, and the row spacing
    // the bar gives its children only applies to a block.
    expect(serverHtml("en")).toMatch(/<noscript class="block">/);
  });

  it("keeps the city search a form with a named field and a submit button", () => {
    // The promise the note makes. With no script to intercept it, this form
    // submits as a GET to the page it is on, carrying `city`.
    const html = serverHtml("en");
    const form = /<form[^>]*role="search"[^>]*>([\s\S]*?)<\/form>/.exec(html);

    expect(form).not.toBeNull();
    expect(form?.[1]).toMatch(/<input[^>]*type="search"[^>]*name="city"/);
    expect(form?.[1]).toMatch(/<button[^>]*type="submit"/);
    // No method or action that would send it anywhere else.
    expect(form?.[0]).not.toMatch(/<form[^>]*method="post"/i);
  });

  /**
   * A GET form replaces the whole query with its own fields. So a visitor
   * who arrived on a filtered address and searched a city lost every other
   * filter, with no script there to put them back.
   */
  it("carries the filters in force through a city search", () => {
    const { hidden } = searchForm(
      serverHtml("en", {
        when: "past",
        category: "career-fair",
        format: "in_person",
        province: "ON",
        city: "Ottawa",
      }),
    );

    expect(hidden).toEqual({
      when: "past",
      category: "career-fair",
      format: "in_person",
      province: "ON",
    });
  });

  it("sends the city once, from the field the visitor can see", () => {
    const { body, hidden } = searchForm(
      serverHtml("en", { ...NO_FILTERS, category: "workshop", city: "Ottawa" }),
    );

    expect(hidden).toEqual({ category: "workshop" });
    expect(body.match(/name="city"/g)).toHaveLength(1);
  });

  it("adds nothing to a search from the unfiltered list", () => {
    // "upcoming" is the default view and stays off the address.
    expect(searchForm(serverHtml("en")).hidden).toEqual({});
  });
});
