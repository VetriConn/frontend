"use client";

import { useState } from "react";
import clsx from "clsx";
import { useLocale, useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import {
  HiOutlineAdjustmentsHorizontal,
  HiOutlineMagnifyingGlass,
} from "react-icons/hi2";
import { CustomDropdown } from "@/components/ui/CustomDropdown";
import { EVENT_CATEGORIES, EVENT_FORMATS, EVENT_WHEN } from "@/types/event";
import {
  EVENT_CATEGORY_KEYS,
  EVENT_FORMAT_KEYS,
  EVENT_WHEN_KEYS,
} from "@/lib/event-fields";
import { localizedRegionOptions } from "@/lib/regions";

export interface EventFilterValues {
  when: string;
  category: string;
  format: string;
  province: string;
  city: string;
}

/**
 * The filter row above the events list.
 *
 * The list itself is server-rendered and every filter is a URL parameter, so
 * the page is crawlable, shareable and back-button-correct whatever is
 * selected. This component only edits the URL: choosing from a dropdown
 * navigates, and the city field submits on Enter or on its button, so the
 * server does the filtering in both cases and there is no second, client-side
 * copy of the query.
 *
 * The dropdowns are CustomDropdown rather than a native select, which is the
 * house rule, and which means they need JavaScript to operate. That is the
 * reason the city field is a real form with its own submit: a visitor without
 * JavaScript still gets the full upcoming list, can search a city, and can
 * page through it, which is everything a crawler and a text browser need.
 *
 * On a phone the four dropdowns sit behind one "Filters" control. Stacked in
 * the open they are four labelled fields tall, and they pushed the first
 * event 600px below the list's heading, against 228px on the job board: a
 * reader saw a wall of controls and no events. Most visitors want what is
 * coming up, which is the default, so the controls for narrowing it wait
 * until they are asked for. From the `sm` breakpoint up there is room for
 * them in a row or two and they are always shown.
 */
const EventFilterBar = ({ values }: { values: EventFilterValues }) => {
  const t = useTranslations("Events");
  // A second namespace, not a second mapping: lib/regions.ts turns a code
  // into a word, and this component's only job is to hand it a translator.
  const tProvince = useTranslations("Provinces");
  const locale = useLocale();
  const router = useRouter();
  const [city, setCity] = useState(values.city);
  // Only ever consulted below `sm`. Above it the grid is shown whatever this
  // says, so there is no width at which the filters can be stranded closed.
  const [open, setOpen] = useState(false);

  /**
   * Rewrites the query and navigates.
   *
   * Changing any filter drops `page`, because page 4 of one filter is rarely
   * page 4 of another and landing on an empty page reads as "no events".
   */
  const apply = (changed: Partial<EventFilterValues>) => {
    const next = { ...values, ...changed };
    const params = new URLSearchParams();
    // "upcoming" is the API's default, so leaving it out keeps the first view
    // on a clean URL and makes it the canonical one.
    if (next.when && next.when !== "upcoming") params.set("when", next.when);
    if (next.category) params.set("category", next.category);
    if (next.format) params.set("format", next.format);
    if (next.province) params.set("province", next.province);
    if (next.city.trim()) params.set("city", next.city.trim());
    const query = params.toString();
    router.push(query ? `/events?${query}` : "/events");
  };

  /*
    How many of the dropdowns are narrowing the list. Shown on the Filters
    button, because while the panel is closed nothing else on a phone says
    that the list in front of the reader is not the whole list. The city is
    not counted: it has its own field, always visible, holding its own value.
  */
  const narrowing = [
    values.when && values.when !== "upcoming",
    values.category,
    values.format,
    values.province,
  ].filter(Boolean).length;

  const anyFilter = narrowing > 0 || Boolean(values.city);

  return (
    <div className="mb-8 space-y-4">
      <form
        onSubmit={(event) => {
          event.preventDefault();
          apply({ city });
        }}
        role="search"
        className="flex gap-3 mobile:flex-col"
      >
        <div className="relative flex-1">
          <HiOutlineMagnifyingGlass
            className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400"
            aria-hidden="true"
          />
          <input
            type="search"
            name="city"
            value={city}
            onChange={(event) => setCity(event.target.value)}
            placeholder={t("cityPlaceholder")}
            aria-label={t("cityAriaLabel")}
            className="w-full min-h-[52px] pl-11 pr-4 text-base bg-white border border-gray-200 rounded-full outline-none focus:border-primary focus:ring-2 focus:ring-primary/10"
          />
        </div>

        {/* Side by side, so on a phone the two controls cost one row and not
            two. The Filters button is type="button": it sits inside the
            search form for layout and must not submit it.

            flex-wrap, because neither button can shrink below its label and
            both are sized in rem: in French, with the count showing and the
            site's own extra-large text setting on, the pair is wider than a
            phone. Wrapping gives each a row of its own exactly when they do
            not fit together, and never otherwise. */}
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => setOpen((current) => !current)}
            aria-expanded={open}
            aria-controls="event-filters"
            className="sm:hidden flex-1 inline-flex items-center justify-center gap-2 min-h-[52px] px-6 rounded-full border border-gray-200 bg-white text-sm font-semibold text-gray-700 hover:border-primary hover:text-primary transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:ring-offset-2"
          >
            <HiOutlineAdjustmentsHorizontal
              className="w-5 h-5"
              aria-hidden="true"
            />
            {t("filtersToggle")}
            {narrowing > 0 && (
              <span className="bg-primary text-white text-xs font-medium px-2 py-0.5 rounded-full">
                {/* The digit for the eye, the sentence for a screen reader:
                    a bare "2" after the word Filters says nothing aloud. */}
                <span aria-hidden="true">{narrowing}</span>
                <span className="sr-only">
                  {t("filtersApplied", { count: narrowing })}
                </span>
              </span>
            )}
          </button>
          <button
            type="submit"
            className="mobile:flex-1 inline-flex items-center justify-center gap-2 bg-primary hover:bg-primary-hover text-white font-semibold py-3 px-8 min-h-[52px] rounded-full transition-colors shadow-sm whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:ring-offset-2"
          >
            {t("searchSubmit")}
          </button>
        </div>
      </form>

      {/*
        Four columns at desktop, two at tablet, one on a phone, where the
        whole block is behind the Filters button above. French label and
        option text runs materially longer than English here ("Salon de
        l'emploi" against "Career fair"), so the columns are given room to
        stack rather than being squeezed into a single row.

        `hidden` rather than a collapsed height: a display:none subtree is
        out of the tab order and out of the accessibility tree, so a keyboard
        user cannot land on four dropdowns they cannot see.

        [&>div]:mb-0 cancels the 16px bottom margin every form field carries
        for stacking in a form. In a grid the gap already spaces them, and
        the margin was adding a second, larger gap under each one.
      */}
      <div
        id="event-filters"
        className={clsx(
          "grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 [&>div]:mb-0",
          open ? "grid" : "hidden sm:grid",
        )}
      >
        <CustomDropdown
          name="when"
          label={t("filterWhen")}
          placeholder={t("filterWhen")}
          value={values.when || "upcoming"}
          onChange={(value) => apply({ when: value })}
          options={EVENT_WHEN.map((when) => ({
            value: when,
            label: t(EVENT_WHEN_KEYS[when]),
          }))}
        />

        <CustomDropdown
          name="category"
          label={t("filterCategory")}
          placeholder={t("filterAny")}
          value={values.category}
          onChange={(value) => apply({ category: value })}
          options={[
            { value: "", label: t("filterAny") },
            ...EVENT_CATEGORIES.map((category) => ({
              value: category,
              label: t(EVENT_CATEGORY_KEYS[category]),
            })),
          ]}
        />

        <CustomDropdown
          name="format"
          label={t("filterFormat")}
          placeholder={t("filterAny")}
          value={values.format}
          onChange={(value) => apply({ format: value })}
          options={[
            { value: "", label: t("filterAny") },
            ...EVENT_FORMATS.map((format) => ({
              value: format,
              label: t(EVENT_FORMAT_KEYS[format]),
            })),
          ]}
        />

        <CustomDropdown
          name="province"
          label={t("filterProvince")}
          placeholder={t("filterAny")}
          value={values.province}
          onChange={(value) => apply({ province: value })}
          /* The codes are the shared dataset and are untouched; only the
             words are translated, and they come from the catalogue rather
             than from the dataset, so the job board and the dashboard keep
             reading the same list. Sorted in the reader's alphabet, which is
             not the English one. */
          options={[
            { value: "", label: t("filterAny") },
            ...localizedRegionOptions("Canada", tProvince, locale),
          ]}
        />
      </div>

      {anyFilter && (
        <button
          type="button"
          onClick={() => router.push("/events")}
          className="text-sm font-semibold text-primary hover:text-primary-hover transition-colors"
        >
          {t("clearFilters")}
        </button>
      )}
    </div>
  );
};

export default EventFilterBar;
