"use client";

import { useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { useState } from "react";
import { HiOutlineMagnifyingGlass } from "react-icons/hi2";
import { CustomDropdown } from "@/components/ui/CustomDropdown";
import { EVENT_CATEGORIES, EVENT_FORMATS, EVENT_WHEN } from "@/types/event";
import {
  EVENT_CATEGORY_KEYS,
  EVENT_FORMAT_KEYS,
  EVENT_WHEN_KEYS,
} from "@/lib/event-fields";
import { regionsFor } from "@/lib/regions";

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
 */
const EventFilterBar = ({ values }: { values: EventFilterValues }) => {
  const t = useTranslations("Events");
  const router = useRouter();
  const [city, setCity] = useState(values.city);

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

  const anyFilter =
    (values.when && values.when !== "upcoming") ||
    values.category ||
    values.format ||
    values.province ||
    values.city;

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
        <button
          type="submit"
          className="inline-flex items-center justify-center gap-2 bg-primary hover:bg-primary-hover text-white font-semibold py-3 px-8 min-h-[52px] rounded-full transition-colors shadow-sm whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:ring-offset-2"
        >
          {t("searchSubmit")}
        </button>
      </form>

      {/*
        Four columns at desktop, two at tablet, one on a phone. French label
        and option text runs materially longer than English here ("Salon de
        l'emploi" against "Career fair"), so the columns are given room to
        stack rather than being squeezed into a single row.
      */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <CustomDropdown
          name="when"
          label={t("filterWhen")}
          labelClassName="block text-xs font-semibold text-gray-700 mb-1.5"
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
          labelClassName="block text-xs font-semibold text-gray-700 mb-1.5"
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
          labelClassName="block text-xs font-semibold text-gray-700 mb-1.5"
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
          labelClassName="block text-xs font-semibold text-gray-700 mb-1.5"
          placeholder={t("filterAny")}
          value={values.province}
          onChange={(value) => apply({ province: value })}
          // Province names are places, not copy: "Nova Scotia" is "Nouvelle
          // Ecosse" in French but the dataset is shared with the job board and
          // the dashboard, and translating it here would fork it.
          options={[
            { value: "", label: t("filterAny") },
            ...regionsFor("Canada").map((region) => ({
              value: region.code,
              label: region.name,
            })),
          ]}
        />
      </div>

      {anyFilter && (
        <button
          type="button"
          onClick={() =>
            router.push("/events")
          }
          className="text-sm font-semibold text-primary hover:text-primary-hover transition-colors"
        >
          {t("clearFilters")}
        </button>
      )}
    </div>
  );
};

export default EventFilterBar;
