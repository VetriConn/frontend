# Responsive Design Patterns, Vetriconn

This document provides a comprehensive reference for implementing responsive design patterns across the Vetriconn application using Tailwind CSS v4's mobile-first approach.

## Table of Contents

1. [Breakpoints](#breakpoints)
2. [Padding & Spacing Patterns](#padding--spacing-patterns)
3. [Width & Container Patterns](#width--container-patterns)
4. [Typography Scale](#typography-scale)
5. [Icon Sizing Guidelines](#icon-sizing-guidelines)
6. [Text That Can Outgrow Its Box](#text-that-can-outgrow-its-box)
7. [Show/Hide Patterns](#showhide-patterns)
8. [The Main Landmark](#the-main-landmark)
9. [Touch Target Requirements](#touch-target-requirements)
10. [Common Component Patterns](#common-component-patterns)

---

## Breakpoints

Tailwind v4 is configured CSS-first: there is no `tailwind.config.ts`. `md:` and `lg:` are Tailwind's defaults, and the two custom max-width variants are declared with `@custom-variant` in `app/globals.css`:

| Breakpoint | Width | Usage | Prefix |
|------------|-------|-------|--------|
| Mobile | ≤ 1060px (`66.25em`) | Mobile-specific overrides | `mobile:` |
| Tablet | ≤ 768px | Tablet-specific overrides | `tablet:` |
| Medium | ≥ 768px | Tablet and up | `md:` |
| Large | ≥ 1024px | Desktop | `lg:` |

The public header (`components/ui/Header.tsx`) does not use `mobile:`. Its desktop row is one line that cannot wrap, and how wide it is depends on the language and on the site's own text-size setting, which an em in a media query cannot see. So the header names its language in `data-nav-row`, the text size in force is named in `data-text-size` on `<html>` (written before first paint by the script in `components/layout/RootShell.tsx`, and kept in step by `hooks/useAccessibility`), and the header writes its responsive classes with the `nav-drawer:` variant, which `app/globals.css` defines with one threshold per language and text size: 1060px for English at the default text size, up to 1436px for French at Extra-large. The measured widths and the rule for a threshold are in the comment on that variant, and `__tests__/components/ui/headerDrawer.test.tsx` fails a threshold that is below what its row needs. A label added to the header, or reworded, means measuring again. `DashboardNavbar` solves the same problem by choosing between `lg:` and `xl:` from the text size.

Everything that changes when the header becomes a drawer goes through that one variant, the links' own styling included. Once the links are drawer rows they trade the brush stroke for a bar at the left edge; that is the `nav-brush-row` utility in `app/globals.css`, which has no width of its own and is applied as `nav-drawer:nav-brush-row`. It used to be a `.nav-brush` rule inside its own `66.25em` media query, so under the wider thresholds the links became rows first and kept the desktop stroke, drawn across the full width of the open drawer. Do not give a header style a media query of its own: the same test fails any width query in the stylesheet that mentions `nav-brush`.

The six thresholds, at a 16px browser default:

| Language | Default text | Large (112%) | Extra-large (125%) |
|----------|--------------|--------------|--------------------|
| English | 1060px (`66.25em`) | 1140px (`71.25em`) | 1248px (`78em`) |
| French | 1192px (`74.5em`) | 1308px (`81.75em`) | 1436px (`89.75em`) |

Each is the narrowest width the row does not scroll on, plus at least 24px, rounded up to a quarter em: a media query counts a classic scrollbar as part of the screen and the layout does not. They were measured signed out, which is the widest state of the call to action, in one Chromium build.

### Text size is a third axis

The site has its own text-size setting (Accessibility Preferences in Account Settings, `hooks/useAccessibility.tsx`): Normal, Large and Extra-large set the root font size to 100%, 112% and 125%. It is saved in the browser and applied before first paint on every page, the public ones included. Everything sized in `rem` grows with it, which is the point. Two things do not follow:

- A media query never sees it. `md:` and `mobile:` compare against the browser's default font size, so at Extra-large a 320px phone still gets the phone layout, with every rem 25% larger inside it.
- The screen does not get wider. A box that is 20rem is 320px at Normal and 400px at Extra-large, on the same 320px phone.

So a layout has to be right at three widths of rem, not one, and a width in `rem` is a width that changes under the reader. The rules that follow from it are in [Width & Container Patterns](#width--container-patterns) (no rem-based minimum width on a page wrapper), [Text That Can Outgrow Its Box](#text-that-can-outgrow-its-box) (labels and rows that must be free to wrap) and the sign-in column under [Common Component Patterns](#common-component-patterns). When a style genuinely has to know the setting, read `data-text-size` on `<html>` (`large`, `extra-large`, absent at Normal); do not read the hook for it, because the hook only knows the size after hydration.

`tablet:` and `md:` both match at exactly 768px. `md:` is `min-width: 48rem` and `tablet:` is `max-width: 48em`, so they are not complements, and an iPad in portrait gets both. On one element that is harmless: the custom variant is emitted later, so `tablet:` wins. Across elements it breaks. A parent that became a row on `md:` with a child that went full width on `tablet:` left the job page with a 0px details column at 768px, and nowhere else. Keep a layout switch and every size that depends on it on one family, and prefer `md:`.

```tsx
// ❌ Row on md:, full-width child on tablet:. Both apply at 768px.
<div className="flex flex-col md:flex-row">
  <main className="flex-1 min-w-0" />
  <aside className="w-80 shrink-0 tablet:w-full" />
</div>

// ✅ One family. No width gets both.
<div className="flex flex-col md:flex-row">
  <main className="flex-1 min-w-0" />
  <aside className="w-full md:w-80 shrink-0" />
</div>
```

### Mobile-First Approach

All styles follow a mobile-first methodology:
1. Base styles target the smallest viewport
2. `md:` prefix applies styles for tablet and up (≥768px)
3. `lg:` prefix applies styles for desktop (≥1024px)

```tsx
// Example: Mobile-first button
<button className="px-4 py-2 md:px-6 md:py-3 text-sm md:text-base">
  Click me
</button>
```

---

## Padding & Spacing Patterns

### Container Padding

Use consistent horizontal padding for page containers:

```tsx
// Dashboard pages
className="px-4 md:px-6 lg:px-8"

// Marketing pages
className="px-[5%] md:px-6"
```

### Component Padding

| Component Type | Mobile | Desktop | Classes |
|----------------|--------|---------|---------|
| Cards | 16px | 24px | `p-4 md:p-6` |
| Modals | 16px | 24px | `p-4 md:p-6` |
| Buttons | 16px × 8px | 24px × 12px | `px-4 py-2 md:px-6 md:py-3` |
| Form inputs | 12px × 8px | 16px × 12px | `px-3 py-2 md:px-4 md:py-3` |
| Sections | 24px | 32px | `py-6 md:py-8` |
| Hero sections | 48px | 80px | `py-12 md:py-20` |

### Vertical Spacing

Use consistent spacing between elements:

```tsx
// Between sections
className="space-y-4 md:space-y-6"

// Between form fields
className="space-y-4 md:space-y-6"

// Between cards in a list
className="space-y-3 md:space-y-4"
```

### Grid & Flex Gaps

```tsx
// Grid gap
className="gap-4 md:gap-6"

// Flex gap
className="gap-3 md:gap-4"
```

### Margin Patterns

```tsx
// Bottom margin
className="mb-4 md:mb-6"

// Top margin
className="mt-6 md:mt-8"
```

### Spacing Scale Reference

Use Tailwind's spacing scale (0.25rem increments):

| Value | Pixels | Usage |
|-------|--------|-------|
| `1` | 4px | Minimal spacing |
| `2` | 8px | Tight spacing |
| `3` | 12px | Small spacing |
| `4` | 16px | Default spacing (mobile) |
| `6` | 24px | Default spacing (desktop) |
| `8` | 32px | Large spacing |
| `10` | 40px | Extra large spacing |
| `12` | 48px | Section spacing |
| `16` | 64px | Major section spacing |
| `20` | 80px | Hero spacing |

---

## Width & Container Patterns

### Full Width with Constraints

```tsx
// Full width on mobile, auto on desktop
className="w-full md:w-auto"

// Full width with max constraint
className="w-full max-w-lg"
```

### Percentage-Based Widths

```tsx
// Half width on desktop
className="w-full md:w-1/2"

// Third width on desktop
className="w-full lg:w-1/3"

// Two-thirds width
className="w-full lg:w-2/3"
```

### Containers

There are no container utility classes. Pages set their own width with `max-w-*` and `mx-auto`, for example `max-w-7xl mx-auto` on the FAQ page and `max-w-3xl mx-auto` on settings.

### No minimum width on a page wrapper

A page wrapper takes a maximum width and never a minimum one in `rem`. The home page and the three legal pages carried `min-w-80` on their outermost element. That is 20rem: 320px at the default text size, 358px at Large and 400px at Extra-large. On a phone the wrapper was then wider than the screen and the whole page scrolled sideways, with nothing unusual in the content.

```tsx
// Wrong: the floor grows with the reader's text size and outgrows the phone.
<div className="max-w-screen-2xl min-w-80 mx-auto">

// Right: a ceiling only. A block element is already as wide as its parent.
<div className="max-w-screen-2xl mx-auto">
```

A minimum width is still right on a small part that must not collapse (a button's `min-w-[44px]`, a table column). The rule is about the wrapper that sets the width of the page. If a floor is really wanted there, write it in pixels (`min-w-[320px]`), which the setting does not scale.

### Modal Widths

| Modal Size | Mobile | Desktop | Classes |
|------------|--------|---------|---------|
| Small | 95% | 384px | `w-[95%] md:w-full max-w-sm` |
| Medium | 95% | 512px | `w-[95%] md:w-full max-w-lg` |
| Large | 95% | 672px | `w-[95%] md:w-full max-w-2xl` |
| Extra Large | 95% | 896px | `w-[95%] md:w-full max-w-4xl` |

---

## Typography Scale

### Heading Scale Mapping

| Element | Mobile Size | Desktop Size | Tailwind Classes |
|---------|-------------|--------------|------------------|
| Hero H1 | 32px (text-3xl) | 48px (text-5xl) | `text-3xl md:text-5xl lg:text-6xl` |
| Page H1 | 24px (text-2xl) | 36px (text-4xl) | `text-2xl md:text-4xl` |
| H2 | 20px (text-xl) | 30px (text-3xl) | `text-xl md:text-3xl` |
| H3 | 18px (text-lg) | 24px (text-2xl) | `text-lg md:text-2xl` |
| H4 | 16px (text-base) | 20px (text-xl) | `text-base md:text-xl` |

### Body Text Scale

| Element | Mobile Size | Desktop Size | Tailwind Classes |
|---------|-------------|--------------|------------------|
| Body text | 14px (text-sm) | 16px (text-base) | `text-sm md:text-base` |
| Small text | 12px (text-xs) | 14px (text-sm) | `text-xs md:text-sm` |
| Button text | 14px (text-sm) | 16px (text-base) | `text-sm md:text-base` |
| Label text | 14px (text-sm) | 14px (text-sm) | `text-sm` |

### Typography Examples

```tsx
// Hero heading
<h1 className="text-3xl md:text-5xl lg:text-6xl font-bold">
  Find Your Next Opportunity
</h1>

// Page heading
<h1 className="text-2xl md:text-4xl font-semibold">
  My Profile
</h1>

// Section heading
<h2 className="text-xl md:text-3xl font-semibold">
  Work Experience
</h2>

// Card heading
<h3 className="text-lg md:text-2xl font-medium">
  Senior Developer
</h3>

// Body text
<p className="text-sm md:text-base text-gray-600">
  Description text goes here
</p>

// Small text
<span className="text-xs md:text-sm text-gray-500">
  Posted 2 days ago
</span>
```

There are no shared text utility classes: write the responsive sizes inline, as above.

---

## Icon Sizing Guidelines

### Icon Size Reference

| Context | Mobile | Desktop | Tailwind Classes | Usage |
|---------|--------|---------|------------------|-------|
| Inline with text | 16px | 20px | `w-4 h-4 md:w-5 md:h-5` | Icons next to text |
| Button icon | 20px | 24px | `w-5 h-5 md:w-6 md:h-6` | Icons inside buttons |
| Standalone | 24px | 32px | `w-6 h-6 md:w-8 md:h-8` | Icons without text |
| Large decorative | 32px | 48px | `w-8 h-8 md:w-12 md:h-12` | Feature icons |
| Extra large | 48px | 64px | `w-12 h-12 md:w-16 md:h-16` | Hero icons |

### Icon Implementation

Use `react-icons` with Heroicons v2 outline icons (`HiOutline*` from `react-icons/hi2`). Brand marks use Font Awesome 6 (`react-icons/fa6`):

```tsx
import { HiOutlineBriefcase, HiOutlineXMark } from 'react-icons/hi2';

// Icon with text
<div className="inline-flex items-center gap-2">
  <HiOutlineBriefcase className="w-4 h-4 md:w-5 md:h-5" />
  <span className="text-sm md:text-base">Find Jobs</span>
</div>

// Standalone icon
<HiOutlineBell className="w-6 h-6 md:w-8 md:h-8 text-gray-600" />

// Icon button
<button className="p-2 min-h-[44px] min-w-[44px]">
  <HiOutlineXMark className="w-5 h-5 md:w-6 md:h-6" />
</button>

// Large decorative icon
<HiOutlineBriefcase className="w-12 h-12 md:w-16 md:h-16 text-primary" />
```

### Icons beside text keep their size

An icon that shares a flex row with text takes `shrink-0`. A flex row that is short of room takes the difference from whatever is allowed to shrink, and an icon is. Beside a long company name on the job board the 16px icons were drawn 7, 9 and 14px wide; beside a two-line French label on the job page the same happened. The card meta rows share one class for it, `CARD_META_ICON` in `components/ui/cardStyles.ts` (`w-4 h-4 text-gray-400 shrink-0`).

```tsx
// Wrong: the icon is squeezed to an oval when the label is long.
<span className="inline-flex items-center gap-2">
  <HiOutlineMapPin className="w-4 h-4" />
  {location}
</span>

// Right
<span className="inline-flex items-center gap-2">
  <HiOutlineMapPin className="w-4 h-4 shrink-0" />
  {location}
</span>
```

### Icon Alignment

Always use flexbox for proper icon-text alignment:

```tsx
// Horizontal alignment
<div className="inline-flex items-center gap-2">
  <Icon className="w-4 h-4" />
  <span>Text</span>
</div>

// Vertical alignment in buttons
<button className="flex items-center justify-center gap-2">
  <Icon className="w-5 h-5" />
  <span>Button Text</span>
</button>
```

---

## Text That Can Outgrow Its Box

Copy is in two languages, French runs longer than English, the reader can enlarge it by a quarter, and titles are other people's text: a job role may be 200 characters with no space in it. A box that holds text has to say what happens when the text does not fit.

### No `whitespace-nowrap` on a long label

`whitespace-nowrap` is for something short that must stay whole: a nav link, a badge, a two-word button. On a phrase it sets the minimum width of everything around it, and the page scrolls sideways when the phrase is wider than the screen.

- `components/ui/BrushUnderline.tsx` held its phrase on one line. "federal departments" is 306px at Extra-large, wider than a 320px phone leaves it, and the news page scrolled sideways; the French jobs headline "poste qui vous convient" was cut off at the edge of its section. The span is now `relative inline-block` with no nowrap: a phrase too wide for its column breaks onto a second line with the stroke under that line, and one that fits is drawn as before.
- The call to action on the About page ("Create your free account", longer in French) is a pill sized in rem. Held on one line it was wider than a 320px phone once the reader chose larger text. It is the one pill button without `whitespace-nowrap`, and carries `text-center` for the line it may wrap to.

```tsx
// Wrong: a phrase that cannot wrap sets the width of the page.
<span className="relative inline-block whitespace-nowrap">{phrase}</span>

// Right: it wraps only when it has to.
<span className="relative inline-block">{phrase}</span>
```

Before adding `whitespace-nowrap`, read the label in French at Extra-large on a 320px screen. If it does not fit there, it must be allowed to wrap. `__tests__/components/ui/BrushUnderline.test.tsx` pins the underline.

### Rows that must be free to wrap

A flex row that cannot wrap is as wide as its children, whatever the screen. Give a row of independent items `flex-wrap`, and separate gaps for the two directions.

- The trust badges under the sign-in form: `flex flex-wrap items-center justify-center gap-x-6 gap-y-2`. Side by side they are wider than a phone at larger text sizes, and in French at the default one.
- A dialog footer with a text toggle on the left and buttons on the right (`components/security/TwoFactorChallengeDialog.tsx`): the footer is `flex flex-wrap items-center justify-between gap-3`, and the button pair is `flex flex-wrap justify-end gap-2 ml-auto`, so when the pair takes its own line it stays on the right. Without the wrap the Verify button was clipped by up to 71px at 320px in French. The job builder's footer (`CreateJobPosting.tsx`) is the same row: unwrapped, its three French labels needed 413px.

The public header's desktop row is the deliberate exception: it is one line by design, so it is given a wider breakpoint instead (see [Breakpoints](#breakpoints)).

### A placeholder does not wrap

A placeholder is drawn on one line and cut off at the edge of its input, so it has to fit the input at its narrowest: on a phone, in French, at Extra-large text. The "add a skill" box on the application form (`components/pages/jobs/JobApplicationForm.tsx`, `form-input flex-1 min-w-52 max-w-xs`) is down to its 13rem minimum there. Its French placeholder was a whole sentence, "Ajoutez une autre compétence", and lost its last letters. It is now "Autre compétence" (`JobApplyForm.addSkillPlaceholder` in `messages/fr.ts`; the comment above the key gives the widths).

Keep a placeholder to a word or two, and put the sentence where it can wrap or be read in full: the label (here a `sr-only` label, `addSkillLabel`) or the help text under the field.

### Titles that are other people's text

A title on a card or in a table cell is clamped, may break inside a word, and is still given in full somewhere.

| Where | Classes | The whole title |
|-------|---------|-----------------|
| Job list card | `line-clamp-3 wrap-anywhere` | The card link's `aria-label`, and the job's own page |
| Event list card | `line-clamp-3 wrap-anywhere` | The title is the link's own text, which a clamp does not remove, and the event's own page |
| News headline | `wrap-anywhere`, never clamped | It is the link to the source; the headline is the content |
| News excerpt | `line-clamp-4 wrap-anywhere` | The source article |
| Admin table titles (`AdminClampedTitle`) | `line-clamp-2 max-w-md wrap-break-word` | The `title` attribute, and the record's own page where the cell links to it |

Two things to know:

- A clamp cuts only the painting. The text is still in the page, so a link whose own text is the title keeps its whole name (the event card). Where the link wraps the whole card, its name is given in an `aria-label` and has to carry the whole title (the job card); the admin table cell gives it in `title`.
- In a table cell use `wrap-break-word`, not `wrap-anywhere`. Both break a token that is longer than the line, but only `anywhere` also counts those break points when the cell works out the narrowest it may be. A table column then shrinks to one character once the other columns have used the panel, a role is drawn five or six characters to a line, and the clamp hides most of it. With `break-word` the column is never narrower than its longest word and the table scrolls sideways inside its panel when that does not fit. On a card, which has a width of its own, `wrap-anywhere` is right.

Meta values beside an icon (company, place, pay) take `wrap-anywhere` too, and the icon keeps `shrink-0` (see [Icon Sizing Guidelines](#icon-sizing-guidelines)). `__tests__/app/publicLists.test.tsx` and the admin table tests pin the classes.

---

## Show/Hide Patterns

### Hide on Mobile, Show on Desktop

```tsx
// Block element
className="hidden md:block"

// Flex element
className="hidden md:flex"

// Inline element
className="hidden md:inline"

// Grid element
className="hidden md:grid"
```

### Show on Mobile, Hide on Desktop

```tsx
// Block element
className="block md:hidden"

// Flex element
className="flex md:hidden"
```

### Responsive Display Changes

```tsx
// Stack vertically on mobile, horizontal on desktop
className="flex flex-col md:flex-row"

// Single column on mobile, grid on desktop
className="block md:grid md:grid-cols-2"
```

### Navigation Patterns

```tsx
// Desktop navigation (hidden on mobile)
<nav className="hidden md:flex items-center gap-4">
  {/* Desktop nav items */}
</nav>

// Mobile menu button (hidden on desktop)
<button className="md:hidden p-2">
  <HiOutlineBars3 className="w-6 h-6" />
</button>
```

---

## The Main Landmark

Every screen under `app/[locale]` renders exactly the landmark the skip link points at: one `<main id="main-content">` that holds the page and not the navigation.

`components/layout/RootShell.tsx` puts "Skip to main content" first in the tab order of every page, and it links to `#main-content`. Nothing in the shared layout renders that id. Each screen brings its own, which is a convention, and a convention with nothing enforcing it is how `/about` and `/faq` shipped with no `<main>` at all: the link did nothing and a keyboard user walked the whole navigation on every visit (WCAG 2.4.1, Bypass Blocks).

```tsx
// Wrong: the landmark wraps the header, so the skip link lands back on the
// first nav link and skips nothing. The home page and the three legal pages
// did this.
<main id="main-content">
  <Header />
  <Hero />
</main>

// Right: navigation first, then the landmark. scroll-mt-24 keeps the first
// line clear of the sticky bar when the link is followed.
<>
  <Header />
  <main id="main-content" className="scroll-mt-24">
    <Hero />
  </main>
  <Footer />
</>
```

The rules:

- One `<main id="main-content">` per screen, in every state the screen can be in: loading, not found, redirecting, empty. A state that returns `null` or a bare panel has no landmark. The apply page wraps all six of its returns in one shell for this reason.
- `Header`, `AuthHeader` and `DashboardNavbar` stay outside it.
- It carries `scroll-mt-24` wherever a sticky bar sits above it.
- The landmark may live in a component the screen imports (sign-up, forgot-password and reset-password keep theirs inside the screen component, and the job page keeps its in `JobDetailClient.tsx`).
- In-page links that mean "go to the content" (a hero's "Browse jobs", pagination links) target the same id.

`__tests__/app/mainLandmark.test.ts` enforces the first two. It reads the directory instead of rendering a list of pages, so a screen added later is checked without anybody touching the test: every `page.tsx`, `not-found.tsx` and `error.tsx` under `app/[locale]` must hold the landmark itself or import a component that does, and no landmark may contain a navigation component. Because that test is satisfied by one landmark anywhere in the import tree, a screen with several returns also needs a rendering test per state, as `__tests__/app/applyPageLandmark.test.tsx` does. `loading.tsx` files are not checked: they are replaced within moments.

The dashboard and the admin console (`app/(unlocalized)`) are outside this test.

---

## Touch Target Requirements

All interactive elements must meet WCAG 2.1 Level AAA touch target requirements (44px × 44px minimum).

### Minimum Dimensions

```tsx
// There is no touch-target utility class; write the minimums inline
className="min-h-[44px] min-w-[44px]"
```

### Button Touch Targets

```tsx
// Text button
<button className="px-4 py-2 md:px-6 md:py-3 min-h-[44px]">
  Click me
</button>

// Icon-only button
<button className="p-2 min-h-[44px] min-w-[44px] flex items-center justify-center">
  <HiOutlineXMark className="w-5 h-5" />
</button>

// Small button (still meets touch target)
<button className="px-3 py-1.5 min-h-[44px] text-sm">
  Small
</button>
```

### Link Touch Targets

```tsx
// Navigation link
<Link 
  href="/dashboard" 
  className="px-4 py-2 min-h-[44px] flex items-center"
>
  Dashboard
</Link>

// Icon link
<Link 
  href="/notifications" 
  className="p-2 min-h-[44px] min-w-[44px] flex items-center justify-center"
>
  <HiOutlineBell className="w-5 h-5" />
</Link>
```

---

## Common Component Patterns

### Button Pattern

```tsx
<button className="
  px-4 py-2 md:px-6 md:py-3
  text-sm md:text-base
  min-h-[44px]
  bg-primary text-white
  rounded-lg
  hover:bg-primary-hover
  transition-colors
">
  Primary Action
</button>
```

### Card Pattern

Padding, type and shadow are responsive. The surface is not: `PANEL_SURFACE`
from `components/ui/panelStyles.ts` carries one radius at every width. This
page used to show `rounded-lg md:rounded-xl` here, which is why that variant
kept reappearing in new cards; the majority pattern, plain `rounded-xl`, won.

```tsx
import { PANEL_SURFACE } from "@/components/ui/panelStyles";

<div className={`${PANEL_SURFACE} p-4 md:p-6 shadow-sm hover:shadow-md transition-shadow`}>
  <h3 className="text-lg md:text-xl font-semibold mb-2 md:mb-3">
    Card Title
  </h3>
  <p className="text-sm md:text-base text-gray-600">
    Card content
  </p>
</div>
```

Admin screens use `ADMIN_PANEL_SURFACE` instead. That divergence is deliberate
and documented in the token itself.

### Form Input Pattern

```tsx
<div className="space-y-1.5 md:space-y-2">
  <label className="block text-sm font-medium text-gray-700">
    Label
  </label>
  <input
    type="text"
    className="
      w-full
      px-3 py-2 md:px-4 md:py-3
      text-sm md:text-base
      border border-gray-300
      rounded-lg
      focus:border-gray-500 focus:ring-2 focus:ring-gray-300/60
    "
  />
</div>
```

In practice, use `FIELD_BASE` and `fieldBorder(hasError)` from `components/ui/fieldStyles.ts` rather than writing these classes. The focus ring is grey on purpose: red marks an error, so a red focus ring made every field look rejected.

### A column that is the whole page on a phone

The sign-in form sits in a column beside a photo panel on a desktop, and that column is the entire page on a phone. Its padding steps up with the screen:

```tsx
// components/pages/auth/SignIn.tsx
<div className="flex-1 items-center justify-center px-5 py-10 sm:p-10 md:p-16 bg-white relative flex">
```

It carried the desktop value alone, `p-16`: 4rem a side left the form 192px of a 320px screen, and less once the reader's text size scaled the rem, so the page scrolled sideways (by 75px at Extra-large on a 320px phone). Padding in `rem` is part of the width a phone has to find, three times over (see [Text size is a third axis](#text-size-is-a-third-axis)). Start from the phone value and add `sm:` and `md:` steps; never write a desktop padding as the base. The trust badges under the form wrap for the same reason (see [Rows that must be free to wrap](#rows-that-must-be-free-to-wrap)). `__tests__/app/signInLayout.test.tsx` pins both.

### Modal Pattern

```tsx
<div className="fixed inset-0 z-50 flex items-center justify-center p-4">
  <div className="absolute inset-0 bg-black/50" onClick={onClose} />
  <div className="
    relative
    w-[95%] md:w-full
    max-w-lg
    max-h-[90vh]
    bg-white
    rounded-lg
    overflow-hidden
  ">
    <div className="px-4 py-3 md:px-6 md:py-4 border-b">
      <h2 className="text-lg md:text-xl font-semibold">Modal Title</h2>
    </div>
    <div className="overflow-y-auto p-4 md:p-6">
      {/* Modal content */}
    </div>
  </div>
</div>
```

### Grid Layout Pattern

```tsx
// Job cards grid
<div className="
  grid
  grid-cols-1
  md:grid-cols-2
  lg:grid-cols-3
  gap-4 md:gap-6
">
  {items.map(item => <Card key={item.id} {...item} />)}
</div>

// Dashboard stats
<div className="
  grid
  grid-cols-1
  sm:grid-cols-2
  lg:grid-cols-4
  gap-4 md:gap-6
">
  {stats.map(stat => <StatCard key={stat.id} {...stat} />)}
</div>
```

### Flex Layout Pattern

```tsx
// Horizontal stack (mobile: vertical, desktop: horizontal)
<div className="
  flex
  flex-col md:flex-row
  gap-4 md:gap-6
  items-stretch md:items-center
">
  {items.map(item => <Item key={item.id} {...item} />)}
</div>

// Button group
<div className="flex flex-col sm:flex-row gap-3">
  <button className="flex-1 sm:flex-none">Primary</button>
  <button className="flex-1 sm:flex-none">Secondary</button>
</div>
```

### Data Table Pattern

```tsx
// Desktop: Table view
<div className="hidden md:block overflow-x-auto">
  <table className="w-full">
    {/* Table markup */}
  </table>
</div>

// Mobile: Card view
<div className="md:hidden space-y-4">
  {data.map(row => (
    <div key={row.id} className="bg-white border rounded-lg p-4">
      <div className="space-y-2">
        <div className="flex justify-between">
          <span className="text-sm font-medium text-gray-500">Label:</span>
          <span className="text-sm text-gray-900">{row.value}</span>
        </div>
      </div>
    </div>
  ))}
</div>
```

---

## Quick Reference Cheat Sheet

### Padding
- Container: `px-4 md:px-6 lg:px-8`
- Card: `p-4 md:p-6`
- Button: `px-4 py-2 md:px-6 md:py-3`
- Input: `px-3 py-2 md:px-4 md:py-3`

### Spacing
- Between elements: `space-y-4 md:space-y-6`
- Grid gap: `gap-4 md:gap-6`
- Flex gap: `gap-3 md:gap-4`

### Typography
- Hero H1: `text-3xl md:text-5xl lg:text-6xl`
- Page H1: `text-2xl md:text-4xl`
- H2: `text-xl md:text-3xl`
- Body: `text-sm md:text-base`

### Icons
- Inline: `w-4 h-4 md:w-5 md:h-5`
- Button: `w-5 h-5 md:w-6 md:h-6`
- Standalone: `w-6 h-6 md:w-8 md:h-8`

### Width
- Full to auto: `w-full md:w-auto`
- Full to half: `w-full md:w-1/2`
- Modal: `w-[95%] md:w-full max-w-lg`

### Show/Hide
- Hide mobile: `hidden md:block` or `hidden md:flex`
- Hide desktop: `md:hidden`
- Stack to row: `flex-col md:flex-row`

### Touch Targets
- Minimum: `min-h-[44px] min-w-[44px]`

### Text and width
- Page wrapper: `max-w-* mx-auto`, no `min-w-*` in rem
- Icon beside text: add `shrink-0`
- Card title: `line-clamp-3 wrap-anywhere`; table cell title: `line-clamp-2 max-w-md wrap-break-word`
- Row of independent items: `flex flex-wrap gap-x-6 gap-y-2`
- Long label or phrase: no `whitespace-nowrap`
- Placeholder: a word or two, it cannot wrap; the sentence goes in the label
- Landmark: `<main id="main-content" className="scroll-mt-24">`, navigation outside it

---

## Testing Checklist

When implementing responsive patterns, test at these breakpoints:

- [ ] 320px (the narrowest width the layouts are measured at)
- [ ] 375px (iPhone SE - smallest modern mobile)
- [ ] 390px (iPhone 12/13 - common mobile)
- [ ] 768px (iPad - tablet breakpoint)
- [ ] 1060px and 1061px (either side of the `mobile:` breakpoint)
- [ ] The public header in French, and at Large and Extra-large text: no sideways scroll at 1061px, 1280px and 1440px
- [ ] 1024px (Desktop breakpoint)
- [ ] 1440px (Common desktop)

And again with the two things that make content wider without making the screen wider:

- [ ] Text size Large and Extra-large (Account Settings, Accessibility Preferences) at 320px and 375px
- [ ] French (`/fr/...`) at the same widths, for any page under `app/[locale]`
- [ ] A worst-case title: 200 characters, and one long token with no spaces

Verify:
- [ ] Touch targets meet 44px minimum
- [ ] Text is readable (not too large on mobile)
- [ ] No horizontal scrollbars (`document.documentElement.scrollWidth` equals `clientWidth`)
- [ ] "Skip to main content" moves focus into the page, in every state of the screen
- [ ] Spacing is consistent
- [ ] Icons scale appropriately
- [ ] Layouts adapt correctly

---

## Additional Resources

- [Tailwind CSS Documentation](https://tailwindcss.com/docs)
- [WCAG 2.1 Touch Target Guidelines](https://www.w3.org/WAI/WCAG21/Understanding/target-size.html)
- [Responsive code review checklist](./RESPONSIVE_CODE_REVIEW_CHECKLIST.md)
- [Responsive troubleshooting](./RESPONSIVE_TROUBLESHOOTING.md)
