"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import clsx from "clsx";
import { useLocale, useTranslations } from "next-intl";
import PhoneInput, {
  getCountries,
  getCountryCallingCode,
  isValidPhoneNumber,
  parsePhoneNumber,
} from "react-phone-number-input";
import en from "react-phone-number-input/locale/en.json";
import fr from "react-phone-number-input/locale/fr.json";
import "react-phone-number-input/style.css";
import { RequiredMark } from "./RequiredMark";

/**
 * Country-aware phone input, in two pieces:
 *
 *   PhoneInputControl, the bare control, for forms that render their own
 *                       label (CompanyProfileSetup, JobApplicationForm).
 *   PhoneField, the control wrapped in the same label / helper /
 *                       error shell as `components/ui/FormField`.
 *
 * Value contract: the callback emits E.164 (`+15551234567`) or `""` when the
 * field is empty, never `undefined`, since every caller stores a `string`.
 * E.164 is what the backend already accepts (`z.string().max(30)`).
 *
 * The country picker is a custom dropdown rather than the library's native
 * `<select>`: a native select renders ~250 countries as an OS-drawn list
 * that ignores the design system and runs the height of the screen. This
 * one matches `components/ui/CustomDropdown`, caps its height, and adds a
 * search box, because 250 options without search is unusable.
 *
 * Flags are self-hosted static SVGs (public/flags, copied from
 * country-flag-icons by scripts/copy-flags.mjs), no third-party image
 * requests, and none of the library's ~250 inline flag components in the
 * bundle.
 */

/** Platform is Canada-first; the picker still offers every country. */
export const DEFAULT_PHONE_COUNTRY = "CA" as const;

/**
 * The country a value belongs to, when the value is too incomplete to say.
 *
 * `react-phone-number-input` picks the flag by asking whether the value
 * could belong to `defaultCountry`. A stored value of "+234" and nothing
 * else could not belong to CA, so it selected no country and drew the
 * generic globe: the field showed a Nigerian calling code under a "no
 * country" icon while the signup wizard, whose value starts "+1", showed a
 * flag correctly. Same component, two different-looking controls.
 *
 * Profiles hold values like that because the number was only part typed, so
 * this is not an edge case to wave away. Reading the calling code off the
 * front of the value answers the question the library gave up on.
 *
 * The tie-break is the part that does the work. E.164 calling codes are
 * prefix-free, so the longest-match loop below never actually has to choose
 * between two different-length codes; it is there so the function does not
 * depend on that staying true. What DOES happen constantly is several
 * countries sharing one code, which is the whole of the NANP on "+1", and
 * there the app default is preferred so "+1" stays Canadian instead of
 * becoming whichever country happens to sort first.
 *
 * Note this reads the COUNTRY CALLING code only, never an area code:
 * Trinidad is "+1", not "+1868", so a Canadian default is the honest answer
 * for any "+1" value until enough digits exist to parse properly.
 */
export function countryFromValue(
  value: string | undefined,
): typeof DEFAULT_PHONE_COUNTRY | ReturnType<typeof getCountries>[number] {
  const trimmed = (value ?? "").trim();
  if (!trimmed.startsWith("+")) return DEFAULT_PHONE_COUNTRY;

  const digits = trimmed.slice(1).replace(/\D/g, "");
  if (!digits) return DEFAULT_PHONE_COUNTRY;

  let best: ReturnType<typeof getCountries>[number] | undefined;
  let bestLength = 0;
  for (const country of getCountries()) {
    const code = getCountryCallingCode(country);
    if (!digits.startsWith(code) || code.length < bestLength) continue;
    if (code.length > bestLength) {
      best = country;
      bestLength = code.length;
    } else if (country === DEFAULT_PHONE_COUNTRY) {
      best = country;
    }
  }
  return best ?? DEFAULT_PHONE_COUNTRY;
}

/** Box styling used when a caller doesn't supply its own. Mirrors FormField. */
const DEFAULT_BOX_CLASSES =
  "w-full rounded-lg border border-gray-300 bg-white px-3 py-2 md:px-4 md:py-3";

/**
 * The picker panel is measured in rem, not px.
 *
 * Everything inside it already was, the padding, the search box, the country
 * labels are all rem, and the accessibility panel scales html font-size
 * (100% / 112% / 125%) and nothing else. A frozen 288px panel therefore held
 * larger text in the same box: the label column lost roughly a character per
 * step, and "Bosnia and Herzegovina", "Central African Republic", "United
 * States Minor Outlying Islands" ended in an ellipsis in a list whose only
 * job is letting someone read the name. In rem the panel grows with its
 * contents, so a name that fits at 100% still fits at 125%.
 *
 * 18rem is the old 288px at the default text size, so nothing moves for a
 * reader who has not scaled anything.
 */
const MENU_WIDTH_REM = 18;
const MENU_MAX_HEIGHT_REM = 18;

/**
 * Height the search row takes out of the panel, in rem.
 *
 * This was `MENU_MAX_HEIGHT - 52`. The row it stands for is rem padding
 * around a text-xs input, so it measures about 45px at the default size and
 * about 55px at 125%, while the 52 stayed put: the list kept its full 236px
 * and the panel quietly grew past the MENU_MAX_HEIGHT that updateCoords
 * positions against, which is the number that decides whether the panel
 * clears the bottom of the window or has to flip above the field. Reserving
 * the row in rem keeps the panel the height the positioning maths believes
 * it is, and lets the list show the same number of countries at every size
 * instead of fewer as the rows grow. 3.25rem is the old 52px at 100%.
 */
const SEARCH_ROW_REM = 3.25;

/**
 * A rem measurement in the pixels it currently occupies.
 *
 * CSS resolves rem on its own; getBoundingClientRect arithmetic does not.
 * The panel is sized in rem, and its width and height still have to be
 * compared against the viewport edges to decide where it opens, so those two
 * answers have to be read in the same units. A hard 288 in that comparison
 * would keep opening a 360px panel downward at 125% and let the window clip
 * its last rows.
 *
 * Called from updateCoords, which runs in effects and event handlers, never
 * during render.
 */
const remToPx = (rem: number): number => {
  const rootFontSize = parseFloat(
    getComputedStyle(document.documentElement).fontSize,
  );
  // Falls back on the browser default when the root has no resolved size,
  // which is jsdom's answer in unit tests.
  return rem * (rootFontSize || 16);
};

/** A `+` followed by digits only, the shape PhoneInput accepts as `value`. */
const E164_PATTERN = /^\+\d+$/;

/**
 * Coerce a stored phone number into something PhoneInput will accept.
 *
 * Rows written before this field existed hold free-form text,
 * "(613) 555-0178", "613-555-0178", "6135550178". Handing those straight to
 * PhoneInput logs `Expected the initial value to be a E.164 phone number`
 * on every render and leaves the field blank, so parse them first.
 *
 * Values that are already E.164-shaped pass through untouched even when
 * incomplete, so a half-typed number stays editable instead of vanishing.
 * Unparseable text yields undefined, an empty field the user can refill.
 *
 * This only affects display. The parent's stored value is left alone rather
 * than silently rewritten on mount, which would mark clean forms dirty.
 */
export function toE164(value: string | null | undefined): string | undefined {
  const trimmed = value?.trim();
  if (!trimmed) return undefined;
  if (E164_PATTERN.test(trimmed)) return trimmed;

  try {
    return parsePhoneNumber(trimmed, DEFAULT_PHONE_COUNTRY)?.number;
  } catch {
    return undefined;
  }
}

type CountryOption = {
  value?: string;
  label: string;
  divider?: boolean;
};

interface CountrySelectProps {
  value?: string;
  onChange: (value?: string) => void;
  options: CountryOption[];
  iconComponent?: React.ComponentType<{ country?: string; label?: string }>;
  disabled?: boolean;
  "aria-label"?: string;
}

/**
 * Custom replacement for the library's native country `<select>`.
 *
 * Renders a compact flag trigger; the menu is portalled to `document.body`
 * so it escapes the dialog/card overflow contexts these forms live in.
 */
const CountrySelect = ({
  value,
  onChange,
  options,
  iconComponent: IconComponent,
  disabled,
  "aria-label": ariaLabel,
}: CountrySelectProps) => {
  const t = useTranslations("Shared.phone");
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [coords, setCoords] = useState({ top: 0, left: 0, openUpward: false });

  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  // Dividers are presentational; a country without a value is the library's
  // "International" entry, which the search list has no use for.
  const selectable = useMemo(
    () => options.filter((option) => !option.divider && option.value),
    [options],
  );

  const filtered = useMemo(() => {
    const trimmed = query.trim().toLowerCase();
    if (!trimmed) return selectable;
    return selectable.filter((option) =>
      option.label.toLowerCase().includes(trimmed),
    );
  }, [selectable, query]);

  const selectedLabel = selectable.find((o) => o.value === value)?.label;

  const updateCoords = () => {
    const trigger = triggerRef.current;
    if (!trigger) return;

    const rect = trigger.getBoundingClientRect();
    const menuWidth = remToPx(MENU_WIDTH_REM);
    const menuMaxHeight = remToPx(MENU_MAX_HEIGHT_REM);
    const spaceBelow = window.innerHeight - rect.bottom;
    const openUpward = spaceBelow < menuMaxHeight && rect.top > spaceBelow;

    setCoords({
      // Viewport coordinates throughout, the menu is position:fixed.
      top: openUpward
        ? rect.top - menuMaxHeight - 8
        : rect.bottom + 8,
      left: Math.max(
        8,
        Math.min(
          rect.left,
          window.innerWidth - menuWidth - 8,
        ),
      ),
      openUpward,
    });
  };

  useEffect(() => {
    if (!isOpen) return;

    updateCoords();
    searchRef.current?.focus();

    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      if (
        !menuRef.current?.contains(target) &&
        !triggerRef.current?.contains(target)
      ) {
        setIsOpen(false);
      }
    };

    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsOpen(false);
        triggerRef.current?.focus();
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKey);
    window.addEventListener("scroll", updateCoords, true);
    window.addEventListener("resize", updateCoords);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKey);
      window.removeEventListener("scroll", updateCoords, true);
      window.removeEventListener("resize", updateCoords);
    };
  }, [isOpen]);

  // Reset the filter each time the menu closes so it reopens clean.
  useEffect(() => {
    if (!isOpen) setQuery("");
  }, [isOpen]);

  const handleSelect = (next?: string) => {
    onChange(next);
    setIsOpen(false);
    triggerRef.current?.focus();
  };

  const menu = isOpen && (
    <div
      ref={menuRef}
      className="z-[9999] rounded-lg border border-gray-200 bg-white shadow-lg overflow-hidden"
      style={{
        position: "fixed",
        top: coords.top,
        left: coords.left,
        width: `${MENU_WIDTH_REM}rem`,
      }}
    >
      <div className="border-b border-gray-100 p-2">
        <input
          ref={searchRef}
          type="text"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={t("searchCountries")}
          aria-label={t("searchCountries")}
          // No border of its own: it sits in a row that already has a
          // bottom rule, inside a panel that already has an outline, so a
          // third line four pixels from the second read as a double border.
          className="w-full rounded-md bg-gray-50 px-2.5 py-1.5 text-xs outline-none focus:bg-white focus:ring-2 focus:ring-gray-300/60"
        />
      </div>

      <div
        role="listbox"
        aria-label={ariaLabel}
        className="overflow-y-auto"
        style={{ maxHeight: `${MENU_MAX_HEIGHT_REM - SEARCH_ROW_REM}rem` }}
      >
        {filtered.length === 0 ? (
          <p className="px-3 py-4 text-center text-xs text-gray-400">
            {t("noCountries")}
          </p>
        ) : (
          filtered.map((option) => (
            <button
              key={option.value}
              type="button"
              role="option"
              aria-selected={option.value === value}
              onClick={() => handleSelect(option.value)}
              className={clsx(
                "flex w-full items-center gap-2.5 px-3 py-2 text-left text-xs transition-colors",
                "hover:bg-gray-100 focus:bg-gray-100 focus:outline-none",
                option.value === value
                  ? "bg-red-50 text-primary font-medium"
                  : "text-gray-700",
              )}
            >
              {IconComponent && (
                <span className="w-5 shrink-0">
                  <IconComponent country={option.value} label={option.label} />
                </span>
              )}
              <span className="truncate">{option.label}</span>
            </button>
          ))
        )}
      </div>
    </div>
  );

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        disabled={disabled}
        onClick={() => setIsOpen((open) => !open)}
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        title={selectedLabel}
        className={clsx(
          "flex shrink-0 items-center gap-1 rounded-md px-1 py-1 transition-colors",
          "focus:outline-none focus:ring-2 focus:ring-gray-300/60",
          disabled ? "cursor-not-allowed opacity-60" : "hover:bg-gray-100",
        )}
      >
        {IconComponent && (
          <span className="w-6 shrink-0">
            <IconComponent country={value} label={selectedLabel} />
          </span>
        )}
        <ChevronIcon
          className={clsx(
            "h-3.5 w-3.5 shrink-0 text-gray-400 transition-transform",
            isOpen && "rotate-180",
          )}
        />
      </button>

      {typeof document !== "undefined" && createPortal(menu, document.body)}
    </>
  );
};

const ChevronIcon = ({ className }: { className?: string }) => (
  <svg
    className={className}
    fill="none"
    stroke="currentColor"
    viewBox="0 0 24 24"
    aria-hidden="true"
  >
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={2}
      d="M19 9l-7 7-7-7"
    />
  </svg>
);

export interface PhoneInputControlProps {
  /** Fires when focus leaves the number input, for validate-on-blur forms. */
  onBlur?: () => void;
  id?: string;
  name?: string;
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  placeholder?: string;
  /** Draws the error border without owning the message. */
  invalid?: boolean;
  describedBy?: string;
  /** Replaces the default box styling so the control matches its host form. */
  className?: string;
  /** Accessible name for the country dropdown. */
  countryLabel?: string;
}

export const PhoneInputControl = ({
  id,
  name,
  value,
  onChange,
  onBlur,
  disabled = false,
  placeholder,
  invalid = false,
  describedBy,
  className,
  countryLabel,
}: PhoneInputControlProps) => {
  const t = useTranslations("Shared.phone");
  const locale = useLocale();
  // Border and focus ring live on the wrapper so the country picker and the
  // number input read as a single control.
  const wrapperClasses = clsx(
    "flex items-center gap-2 transition-colors",
    // Matches fieldStyles.FIELD_BASE: focus is a quiet halo, not a red ring
    // that reads as an error.
    "focus-within:border-gray-500 focus-within:ring-2 focus-within:ring-gray-300/60",
    className ?? DEFAULT_BOX_CLASSES,
    invalid && "border-red-500",
    disabled && "bg-gray-100 cursor-not-allowed",
  );

  return (
    <PhoneInput
      id={id}
      name={name}
      flagUrl="/flags/{XX}.svg"
      labels={locale === "fr" ? fr : en}
      international
      countryCallingCodeEditable={false}
      defaultCountry={countryFromValue(value)}
      value={toE164(value)}
      onChange={(next) => onChange(next ?? "")}
      onBlur={onBlur}
      disabled={disabled}
      placeholder={placeholder}
      className={wrapperClasses}
      countrySelectComponent={CountrySelect}
      numberInputProps={{
        className:
          "w-full border-none bg-transparent p-0 text-sm md:text-base outline-none disabled:cursor-not-allowed",
        "aria-describedby": describedBy,
        "aria-invalid": invalid,
      }}
      countrySelectProps={{ "aria-label": countryLabel ?? t("country") }}
    />
  );
};

export interface PhoneFieldProps {
  label: string;
  name: string;
  value: string;
  onChange: (value: string) => void;
  /** Fires when focus leaves the number input, for validate-on-blur forms. */
  onBlur?: () => void;
  helperText?: string;
  error?: string;
  required?: boolean;
  optional?: boolean;
  disabled?: boolean;
  placeholder?: string;
  /**
   * The word read to a screen reader after the label of a required field,
   * and the accessible name of the country picker, where a form wants its own.
   */
  requiredLabel?: string;
  countryLabel?: string;
}

export const PhoneField = ({
  label,
  name,
  value,
  onChange,
  onBlur,
  helperText,
  error,
  required = false,
  optional = false,
  disabled = false,
  placeholder,
  requiredLabel,
  countryLabel,
}: PhoneFieldProps) => {
  const t = useTranslations("Shared.phone");
  const tField = useTranslations("Shared.field");
  // validatePhone answers with a code; any other message is the caller's own.
  const shownError =
    error === "phoneRequired"
      ? t("required")
      : error === "phoneInvalid"
        ? t("invalid")
        : error;
  const inputId = `field-${name}`;
  const helperId = helperText ? `${inputId}-helper` : undefined;
  const errorId = error ? `${inputId}-error` : undefined;

  return (
    <div className="flex flex-col gap-1 mb-4">
      <label
        htmlFor={inputId}
        className="block text-sm text-text-muted mb-1.5 md:mb-2 font-medium"
      >
        {label}
        {optional && (
          <span className="text-gray-400 font-normal ml-1">{tField("optional")}</span>
        )}
        {required && <RequiredMark label={requiredLabel} />}
      </label>

      <PhoneInputControl
        id={inputId}
        name={name}
        value={value}
        onChange={onChange}
        onBlur={onBlur}
        disabled={disabled}
        placeholder={placeholder}
        invalid={!!error}
        describedBy={[helperId, errorId].filter(Boolean).join(" ") || undefined}
        countryLabel={countryLabel ?? t("countryOf", { label })}
      />

      {helperText && !error && (
        <p id={helperId} className="text-xs text-gray-500 mt-1">
          {helperText}
        </p>
      )}

      {error && (
        <p
          id={errorId}
          className="text-sm text-red-700 mt-1"
          role="alert"
          aria-live="polite"
        >
          {shownError}
        </p>
      )}
    </div>
  );
};

/**
 * Validate a phone number for form submission.
 *
 * Returns an error code, which PhoneField words in the reader's language, or
 * undefined when acceptable. Optional fields
 * accept empty; required fields do not. Anything non-empty must be a real,
 * dialable number per libphonenumber's metadata rather than a digit-count
 * heuristic.
 */
export type PhoneErrorCode = "phoneRequired" | "phoneInvalid";

export function validatePhone(
  value: string,
  { required = false }: { required?: boolean } = {},
): PhoneErrorCode | undefined {
  const trimmed = value?.trim() ?? "";

  if (!trimmed) {
    return required ? "phoneRequired" : undefined;
  }

  if (!isValidPhoneNumber(trimmed)) {
    return "phoneInvalid";
  }

  return undefined;
}

export default PhoneField;
