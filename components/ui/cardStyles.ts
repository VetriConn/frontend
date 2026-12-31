/**
 * The shape of a job card, in one place.
 *
 * The browse card and the recommended card had drifted apart on every axis at
 * once — radius, padding, title size, tracking, metadata gap and hover — while
 * being the same object in the same product. Same failure as the form fields
 * before `fieldStyles`, and the same fix: define it once so a change to one is
 * a change to both.
 */

/** The card box: surface, border, radius, and how it responds to a pointer. */
export const CARD_SURFACE =
  "bg-white border border-gray-200 rounded-xl " +
  // Named properties, never transition-all — that eases integer values like
  // z-index too, which silently breaks stacking.
  "transition-[box-shadow,border-color] duration-200 " +
  "hover:shadow-md hover:border-gray-300";

/**
 * Focus treatment for a card the whole of which is activatable.
 *
 * outline-hidden, not outline-none. The ring is a box-shadow, and
 * forced-colors mode (Windows High Contrast) removes box-shadows, so with the
 * outline switched off entirely a keyboard user there got no indicator at
 * all. outline-hidden keeps a transparent outline that the system repaints;
 * everywhere else it is invisible and nothing changes.
 */
export const CARD_FOCUS =
  "focus-visible:outline-hidden focus-visible:ring-2 " +
  "focus-visible:ring-primary focus-visible:ring-offset-2";

/** Focus treatment for a card whose interactive parts sit inside it. */
export const CARD_FOCUS_WITHIN =
  "focus-within:ring-2 focus-within:ring-primary focus-within:ring-offset-2";

/**
 * The job title. Large text at body leading with no tracking reads as merely
 * big rather than composed, which is what separated these from feeling
 * designed.
 */
export const CARD_TITLE =
  "font-semibold text-gray-900 leading-snug tracking-tight";

/**
 * A metadata row that occupies its own line — icon plus value.
 *
 * Block-level on purpose. This was inline-flex, which let consecutive rows sit
 * beside each other, so a card's location ran straight into its salary with no
 * gap. min-w-0 lets the value inside truncate instead of pushing past the
 * card's edge, which a long company name did.
 */
export const CARD_META_ROW = "flex items-center gap-2 text-sm min-w-0";


/**
 * A row of labelled facts under a card's title: a <dl> that stacks on a phone
 * and runs across from sm, wrapping when it has to.
 *
 * The job results card wrote these two strings out by hand, and the news
 * headline card then needed the same row and copied them, which is the drift
 * this file exists to stop. Spacing below the row is deliberately absent: the
 * job card always has a description under it and the news card's excerpt is
 * optional, so each caller sets its own.
 */
export const CARD_META_LIST =
  "flex flex-col sm:flex-row sm:flex-wrap gap-2 sm:gap-x-4 sm:gap-y-2 " +
  "text-sm text-gray-600";

/** One fact in that row: an icon and its value. */
export const CARD_META_ITEM = "inline-flex items-center gap-1.5 min-h-6";

/** Icons sitting in a metadata row. */
export const CARD_META_ICON = "w-4 h-4 text-gray-400 shrink-0";
