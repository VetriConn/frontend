# Responsive Design Troubleshooting Guide

This guide helps you diagnose and fix common responsive design issues in the Vetriconn application.

## Table of Contents

1. [Common Issues & Solutions](#common-issues--solutions)
2. [Debugging Tools](#debugging-tools)
3. [Code Review Checklist](#code-review-checklist)
4. [Testing Guidelines](#testing-guidelines)
5. [Performance Issues](#performance-issues)

---

## Common Issues & Solutions

### Issue 1: Buttons Too Large on Mobile

**Symptoms:**
- Buttons dominate the mobile viewport
- Buttons look oversized compared to other elements
- Multiple buttons don't fit side-by-side

**Diagnosis:**
```tsx
// ❌ Problem: Fixed large padding on all viewports
<button className="px-6 py-4 text-lg">
  Click me
</button>
```

**Solution:**
```tsx
// ✅ Fix: Responsive padding and text sizing
<button className="px-4 py-2 md:px-6 md:py-3 text-sm md:text-base min-h-[44px]">
  Click me
</button>

// ✅ Alternative: Limit button width on mobile
<button className="w-full md:w-auto max-w-xs px-4 py-2 md:px-6 md:py-3">
  Click me
</button>
```

**Prevention:**
- Always use responsive padding: `px-4 py-2 md:px-6 md:py-3`
- Scale text size: `text-sm md:text-base`
- Maintain touch target minimum: `min-h-[44px]`

---

### Issue 2: Text Too Small on Mobile

**Symptoms:**
- Body text is difficult to read on mobile devices
- Users need to zoom in to read content
- Text appears cramped

**Diagnosis:**
```tsx
// ❌ Problem: Text too small on mobile
<p className="text-xs md:text-base">
  This text is hard to read on mobile
</p>
```

**Solution:**
```tsx
// ✅ Fix: Increase base font size
<p className="text-sm md:text-base">
  This text is readable on all devices
</p>

// ✅ For headings
<h1 className="text-2xl md:text-4xl">
  Readable Heading
</h1>
```

**Prevention:**
- Minimum body text: `text-sm` (14px) on mobile
- Minimum small text: `text-xs` (12px) on mobile
- Test readability on actual devices

---

### Issue 3: Horizontal Scroll on Mobile

**Symptoms:**
- Page scrolls horizontally on mobile
- Content extends beyond viewport width
- Horizontal scrollbar appears

**Diagnosis:**
```tsx
// ❌ Problem: Fixed width exceeds viewport
<div className="w-[500px]">
  Content
</div>

// ❌ Problem: No overflow handling on table
<table className="w-full">
  {/* Many columns */}
</table>
```

**Solution:**
```tsx
// ✅ Fix: Use responsive width
<div className="w-full max-w-[500px]">
  Content
</div>

// ✅ Fix: Add overflow container for tables
<div className="overflow-x-auto -mx-4 px-4 md:mx-0 md:px-0">
  <table className="min-w-full">
    {/* Many columns */}
  </table>
</div>

// ✅ Alternative: Transform to cards on mobile
<div className="hidden md:block">
  <table>{/* Desktop table */}</table>
</div>
<div className="md:hidden space-y-4">
  {data.map(row => <Card key={row.id} {...row} />)}
</div>
```

**Prevention:**
- Avoid fixed widths; use `w-full` with `max-w-*`
- Wrap wide content in `overflow-x-auto` containers
- Test at 375px viewport width (iPhone SE)

If nothing has a fixed width and the page still scrolls, the cause is usually one of the three below: it scrolls only with larger text (Issue 11), a phrase or a row cannot wrap (Issue 12), or one long word has no break point (Issue 15). To find the element, run this in the console and read what it prints:

```javascript
const edge = document.documentElement.clientWidth;
[...document.querySelectorAll('body *')]
  .filter((el) => el.getBoundingClientRect().right > edge + 1)
  .forEach((el) => console.log(el, Math.round(el.getBoundingClientRect().right - edge)));
```

A decorative element placed with a negative offset inside an `overflow-hidden` section shows up in that list and is harmless: it is clipped, not scrolled. Compare `document.documentElement.scrollWidth` with `clientWidth` to know whether the page really scrolls.

---

### Issue 4: Touch Targets Too Small

**Symptoms:**
- Difficult to tap buttons or links on mobile
- Users frequently mis-tap adjacent elements
- Accessibility audit fails

**Diagnosis:**
```tsx
// ❌ Problem: Button too small
<button className="p-1 text-xs">
  Click
</button>

// ❌ Problem: Icon button without minimum size
<button className="p-2">
  <Icon className="w-4 h-4" />
</button>
```

**Solution:**
```tsx
// ✅ Fix: Add minimum dimensions
<button className="px-4 py-2 min-h-[44px] text-sm">
  Click
</button>

// ✅ Fix: Icon button with touch target
<button className="p-2 min-h-[44px] min-w-[44px] flex items-center justify-center">
  <Icon className="w-5 h-5" />
</button>

```

There is no `touch-target` utility class; write `min-h-[44px] min-w-[44px]` inline.

**Prevention:**
- All interactive elements: `min-h-[44px]`
- Icon-only buttons: `min-h-[44px] min-w-[44px]`
- Test with browser touch target visualization

---

### Issue 5: Modal Doesn't Fit on Mobile

**Symptoms:**
- Modal extends beyond viewport height
- Content is cut off and not scrollable
- Close button is off-screen

**Diagnosis:**
```tsx
// ❌ Problem: No height constraint
<div className="w-full max-w-lg bg-white rounded-lg p-6">
  {/* Long content */}
</div>
```

**Solution:**
```tsx
// ✅ Fix: Add max-height and overflow
<div className="
  w-[95%] md:w-full
  max-w-lg
  max-h-[90vh]
  bg-white
  rounded-lg
  overflow-hidden
">
  <div className="sticky top-0 bg-white border-b px-4 py-3 md:px-6 md:py-4">
    <h2>Modal Title</h2>
    <button className="min-h-[44px] min-w-[44px]">Close</button>
  </div>
  <div className="overflow-y-auto p-4 md:p-6">
    {/* Scrollable content */}
  </div>
</div>
```

**Prevention:**
- Always use `max-h-[90vh]` on modals
- Make content area scrollable: `overflow-y-auto`
- Use `w-[95%]` on mobile for edge spacing
- Sticky header/footer for close button visibility

---

### Issue 6: Inconsistent Spacing

**Symptoms:**
- Spacing looks different across pages
- Some areas feel cramped, others too spacious
- Arbitrary pixel values used

**Diagnosis:**
```tsx
// ❌ Problem: Arbitrary spacing values
<div className="p-[18px] mb-[22px] gap-[14px]">
  Content
</div>
```

**Solution:**
```tsx
// ✅ Fix: Use Tailwind spacing scale
<div className="p-4 md:p-6 mb-6 gap-4 md:gap-6">
  Content
</div>

// ✅ For consistent vertical spacing
<div className="space-y-4 md:space-y-6">
  <div>Item 1</div>
  <div>Item 2</div>
</div>
```

**Prevention:**
- Use Tailwind spacing scale: 1, 2, 3, 4, 6, 8, 10, 12, 16, 20, 24
- Avoid arbitrary values unless absolutely necessary
- Define custom spacing in the `@theme` block of `app/globals.css` if needed (there is no `tailwind.config.ts`)

---

### Issue 7: Icons Not Scaling Properly

**Symptoms:**
- Icons too large or too small relative to text
- Icons misaligned with text
- Icons don't scale across breakpoints

**Diagnosis:**
```tsx
// ❌ Problem: Fixed icon size
<div className="flex items-center gap-2">
  <Icon className="w-6 h-6" />
  <span className="text-sm md:text-base">Text</span>
</div>
```

**Solution:**
```tsx
// ✅ Fix: Responsive icon sizing
<div className="inline-flex items-center gap-2">
  <Icon className="w-4 h-4 md:w-5 md:h-5" />
  <span className="text-sm md:text-base">Text</span>
</div>

// ✅ For standalone icons
<Icon className="w-6 h-6 md:w-8 md:h-8" />

// ✅ For button icons
<button className="flex items-center gap-2">
  <Icon className="w-5 h-5 md:w-6 md:h-6" />
  <span>Button Text</span>
</button>
```

**Prevention:**
- Inline icons: `w-4 h-4 md:w-5 md:h-5`
- Button icons: `w-5 h-5 md:w-6 md:h-6`
- Standalone: `w-6 h-6 md:w-8 md:h-8`
- Always use `inline-flex items-center` for alignment

**If the icon is the right size in the class list and the wrong size on screen** (a 16px icon drawn 7px wide, an oval where a circle should be): it sits in a flex row beside a long label and is being shrunk to make room. Add `shrink-0` to the icon. This shows first beside a long company name, a two-line French label, or at the site's largest text size. Card meta rows use `CARD_META_ICON` from `components/ui/cardStyles.ts`, which carries it.

---

### Issue 8: Layout Breaks at Breakpoint Boundaries

**Symptoms:**
- Content overlaps at exactly 768px or 1060px
- Horizontal scrollbar appears at breakpoint
- Layout looks broken at specific widths

**Diagnosis:**
- Not testing at exact breakpoint widths
- Conflicting responsive classes
- Missing responsive prefixes
- A layout switch on `md:` with a `tablet:` override on a child or sibling. Both match at exactly 768px, so a row can end up holding a full-width child. See Breakpoints in `RESPONSIVE_PATTERNS.md`

**Solution:**
```tsx
// ✅ Test at exact breakpoints
// 768px, 1024px, 1060px (either side: 1060 and 1061)

// ✅ Ensure consistent responsive patterns
<div className="
  grid
  grid-cols-1
  md:grid-cols-2
  lg:grid-cols-3
  gap-4 md:gap-6
">
  {items.map(item => <Card key={item.id} {...item} />)}
</div>
```

**Prevention:**
- Test at exact breakpoint widths in DevTools
- Use consistent breakpoint prefixes (`md:`, `lg:`)
- Verify no content is hidden or inaccessible

---

### Issue 9: Nested Padding Creates Excessive Whitespace

**Symptoms:**
- Too much horizontal padding on mobile
- Content area is too narrow
- Wasted space on edges

**Diagnosis:**
```tsx
// ❌ Problem: Redundant padding
<div className="px-4">  {/* Layout wrapper */}
  <div className="px-4">  {/* Page container */}
    <div className="px-4">  {/* Component */}
      Content
    </div>
  </div>
</div>
```

**Solution:**
```tsx
// ✅ Fix: Remove redundant padding
<div className="px-4 md:px-6">  {/* Layout wrapper only */}
  <div>  {/* Page container - no padding */}
    <div className="p-4 md:p-6">  {/* Component internal padding */}
      Content
    </div>
  </div>
</div>

// ✅ Use negative margin for full-width sections
<div className="-mx-4 md:-mx-6">
  <div className="px-4 md:px-6">
    Full-width section
  </div>
</div>
```

**Prevention:**
- Apply horizontal padding at layout level only
- Components should use internal padding (`p-*`)
- Audit nested components for redundant padding

---

### Issue 10: Form Fields Not Touch-Friendly

**Symptoms:**
- Difficult to tap into input fields on mobile
- Input text too small to read
- Labels too close to inputs

**Diagnosis:**
```tsx
// ❌ Problem: Small padding and text
<input className="px-2 py-1 text-xs" />
```

**Solution:**
```tsx
// ✅ Fix: Responsive form field
<div className="space-y-1.5 md:space-y-2">
  <label className="block text-sm font-medium text-gray-700">
    Label
  </label>
  <input className="
    w-full
    px-3 py-2 md:px-4 md:py-3
    text-sm md:text-base
    border border-gray-300
    rounded-lg
    focus:border-gray-500 focus:ring-2 focus:ring-gray-300/60
  " />
</div>
```

Prefer `FIELD_BASE` from `components/ui/fieldStyles.ts`. Focus is grey, not red, because red marks an error.

**Prevention:**
- Input padding: `px-3 py-2 md:px-4 md:py-3`
- Input text: `text-sm md:text-base`
- Label spacing: `mb-1.5 md:mb-2`
- Visible focus states: `focus:ring-2`

---

### Issue 11: The Page Scrolls Sideways Only With Larger Text

**Symptoms:**
- No sideways scroll at the default text size; it appears when the site's text size is set to Large or Extra-large (Account Settings, Accessibility Preferences)
- It happens on a phone, with ordinary content and nothing unusually long
- Browser zoom does not reproduce it

**Diagnosis:**

The setting raises the root font size to 112% or 125%, so every `rem` grows while the screen stays the same width, and no media query notices (see "Text size is a third axis" in `RESPONSIVE_PATTERNS.md`). Look for a width or a padding in rem that is fine at 16px and too much at 20px:

```tsx
// Problem: a minimum width in rem on the page wrapper.
// min-w-80 is 20rem: 320px at Normal, 358px at Large, 400px at Extra-large.
<main className="max-w-screen-2xl min-w-80 mx-auto">

// Problem: a desktop padding as the base of a column that is the whole
// page on a phone. p-16 is 4rem a side: the form had 192px of 320.
<div className="flex-1 p-16">
```

**Solution:**
```tsx
// Fix: a ceiling only. A block element is already as wide as its parent.
<div className="max-w-screen-2xl mx-auto">

// Fix: start from the phone value and step up.
<div className="flex-1 px-5 py-10 sm:p-10 md:p-16">
```

To reproduce without signing in, run this in the console, which sets what the pre-paint script in `components/layout/RootShell.tsx` would set, and then resize the window to 320px (do not reload: the values are gone on a reload):

```javascript
document.documentElement.style.fontSize = '125%';
document.documentElement.setAttribute('data-text-size', 'extra-large');
```

**Prevention:**
- No `min-w-*` in rem on a page wrapper; if a floor is wanted, write it in pixels
- Never a desktop padding as the base class
- Test at 320px and 375px at all three text sizes

---

### Issue 12: One Phrase, Pill or Row Makes the Whole Page Wider

**Symptoms:**
- The page scrolls sideways by a few pixels to a few dozen, in French or at larger text, and not in English at the default size
- A heading is cut off at the edge of its section (the section has `overflow-hidden`, so it is clipped instead of scrolled)
- A button in a dialog footer is cut off on a phone

**Diagnosis:**
```tsx
// Problem: a phrase that cannot wrap. "federal departments" is 306px at
// Extra-large, on a phone that leaves it less; the French jobs headline
// "poste qui vous convient" was cut off the same way.
<span className="relative inline-block whitespace-nowrap">{phrase}</span>

// Problem: a row that cannot wrap is as wide as its children.
<div className="flex items-center justify-center gap-6">
  <TrustBadge /> <TrustBadge />
</div>
```

**Solution:**
```tsx
// Fix: let the phrase wrap. It does so only when it has to.
<span className="relative inline-block">{phrase}</span>

// Fix: let the row wrap, with a gap for each direction.
<div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2">

// Fix, dialog footer: both groups wrap, and the buttons keep to the right
// when they take their own line.
<div className="flex flex-wrap items-center justify-between gap-3">
  <button className="text-left">{toggleLabel}</button>
  <div className="flex flex-wrap justify-end gap-2 ml-auto">{buttons}</div>
</div>
```

**Prevention:**
- `whitespace-nowrap` only on something short that must stay whole (a nav link, a badge, a two-word button)
- Read every new label in French at Extra-large on a 320px screen before holding it on one line
- A side effect to accept: a wrapped phrase under `BrushUnderline` carries its stroke under the second line

---

### Issue 13: "Skip to Main Content" Does Nothing, or Lands Back on the Navigation

**Symptoms:**
- Pressing Tab then Enter on the skip link leaves focus in the header
- A screen reader lists no main landmark for the page, or the landmark starts with the site navigation
- Following the link puts the page's first line underneath the sticky header

**Diagnosis:**

The link is rendered by `components/layout/RootShell.tsx` and points at `#main-content`. Nothing in the shared layout renders that id; each screen has to.

```tsx
// Problem: no <main> at all. /about and /faq shipped like this.
<>
  <Header />
  <section>...</section>
</>

// Problem: the landmark wraps the header, so the link lands on the first
// nav link and skips nothing.
<main id="main-content">
  <Header />
  ...
</main>

// Problem: one state of the screen returns without it.
if (!job) return null;
```

**Solution:**
```tsx
<>
  <Header />
  <main id="main-content" className="scroll-mt-24">
    ...
  </main>
  <Footer />
</>
```

For a screen with several returns, draw every one of them inside a shell that renders the navigation and then the landmark (see `ApplyShell` in `app/[locale]/jobs/[id]/apply/page.tsx`).

**Prevention:**
- `__tests__/app/mainLandmark.test.ts` fails a `page.tsx`, `not-found.tsx` or `error.tsx` under `app/[locale]` that has no landmark in its import tree, and a landmark that contains `Header`, `AuthHeader` or `DashboardNavbar`. It reads the directory, so a new screen is checked without editing the test
- That test passes on one landmark anywhere in the tree. Add a rendering test per state for a screen with more than one return (`__tests__/app/applyPageLandmark.test.tsx`)

---

### Issue 14: The Public Header Overflows, or Turns Into Its Drawer at an Unexpected Width

**Symptoms:**
- Every public page scrolls sideways on a laptop in French, or in English once the text size is raised
- The drawer appears at a width where the desktop row used to show (for example French at 1165px)
- The links in the open drawer show the desktop brush stroke across the full width
- After editing the variant, nothing changes in the dev server

**Diagnosis:**

The header's desktop row is one line that cannot wrap, and its width depends on the language and the site's text size. It does not use `mobile:`. It uses the `nav-drawer:` variant in `app/globals.css`, which has six thresholds chosen by `data-nav-row` on the header's `<nav>` (the language) and `data-text-size` on `<html>` (absent at Normal):

| Language | Default text | Large | Extra-large |
|----------|--------------|-------|-------------|
| English | 1060px | 1140px | 1248px |
| French | 1192px | 1308px | 1436px |

Below its threshold a row is the drawer. So French at 1165px showing the drawer is correct: the row needs 1165px with no room to spare, and the threshold holds it back until there are at least 24px, because a media query counts a classic scrollbar and the layout does not.

- Overflow after a change: a link was added or reworded, and the row is wider than the table in the variant's comment says. Measure the row again in both languages at all three sizes and move the thresholds
- Wrong threshold in force: check that `data-text-size` on `<html>` matches the setting. The pre-paint script in `components/layout/RootShell.tsx` and the provider in `hooks/useAccessibility.tsx` must write the same value
- Brush stroke in the drawer: a header style was given a width query of its own. Everything that changes with the drawer goes through the variant; the links use `nav-drawer:nav-brush-row`
- No change in dev: Turbopack did not recompile the stylesheet after an edit to the `@custom-variant` block while the server was running. Restart the dev server. Production builds are not affected

**Prevention:**
- `__tests__/components/ui/headerDrawer.test.tsx` holds the measured table and fails a threshold that is below what its row needs or far above it, a header class that switches on anything but `nav-drawer:`, and a width query in the stylesheet that mentions `nav-brush`
- `DashboardNavbar` is a separate case: it picks `lg:` or `xl:` from the hook, so a reader with large text gets the desktop bar until hydration and then the drawer

---

### Issue 15: A Title Runs Out of Its Card, or a Table Column Collapses to a Few Characters

**Symptoms:**
- A title typed as one long word (`Superintendent/Maintenance/Groundskeeper`, an email address, a German compound) runs past the edge of its card and the page scrolls sideways
- A 200-character title makes one card ten lines tall, and its neighbour in the grid stretches to match
- In an admin table at tablet width a role is drawn five or six characters to a line, and most of it is hidden by the clamp

**Diagnosis:**
- No `overflow-wrap` on the title: a token with no spaces never wraps
- No clamp: the title is as tall as its text
- `wrap-anywhere` (or `[overflow-wrap:anywhere]`) on a table cell: it lets the cell's minimum width shrink to one character, so the column collapses once the other columns have used the panel

**Solution:**
```tsx
// A card title: three lines at most, free to break inside a word.
<h3 className="line-clamp-3 wrap-anywhere">{job.role}</h3>

// A table cell title: two lines, a width cap to clamp against, and
// break-word, which breaks a long token without shrinking the column
// below its longest word. The whole text stays in `title`.
<span title={role} className="line-clamp-2 max-w-md wrap-break-word">{role}</span>
```

Use `AdminClampedTitle` from `components/pages/admin/AdminTablePanel.tsx` for the second. A clamp cuts only the painting: make sure the whole title is still given, as the link's own text, in an `aria-label` on a link that wraps the card, or in `title`.

**Prevention:**
- Render every list with a worst-case title before shipping: 200 characters, and one token with no spaces
- `wrap-anywhere` on cards, `wrap-break-word` in table cells
- A news headline is the exception on clamping: it is the content, so it wraps and is never clamped; its excerpt is clamped to four lines

---

## Debugging Tools

### Browser DevTools

#### Chrome DevTools
1. Open DevTools (F12 or Cmd+Option+I)
2. Click device toolbar icon (Cmd+Shift+M)
3. Select device or enter custom dimensions
4. Test at: 320px, 375px, 390px, 768px, 1024px, 1060px, 1061px, 1440px

#### Responsive Design Mode (Firefox)
1. Open DevTools (F12)
2. Click responsive design mode (Cmd+Option+M)
3. Test at various breakpoints
4. Use touch simulation

### Testing Breakpoints

```javascript
// Test at exact breakpoints
const breakpoints = [
  { name: 'iPhone SE', width: 375 },
  { name: 'iPhone 12', width: 390 },
  { name: 'Tablet', width: 768 },
  { name: 'Desktop', width: 1024 },
  { name: 'Mobile Max', width: 1060 },
  { name: 'Large Desktop', width: 1440 },
];
```

### Accessibility Testing

#### Keyboard Navigation
- Tab through all interactive elements
- Verify focus indicators are visible
- Test at all breakpoints

#### Touch Target Visualization
```css
/* Add to globals.css for debugging */
@layer utilities {
  .debug-touch-targets * {
    outline: 1px solid rgba(255, 0, 0, 0.3) !important;
  }
  
  .debug-touch-targets button,
  .debug-touch-targets a,
  .debug-touch-targets input {
    outline: 2px solid red !important;
  }
}
```

Usage:
```tsx
<div className="debug-touch-targets">
  {/* Your component */}
</div>
```

### Performance Testing

#### Lighthouse
1. Open Chrome DevTools
2. Go to Lighthouse tab
3. Select "Mobile" device
4. Run audit
5. Check for layout shift (CLS < 0.1)

#### Network Throttling
1. Open DevTools Network tab
2. Select "Slow 3G" or "Fast 3G"
3. Test page load and interactions

---

## Code Review Checklist

Use this checklist when reviewing responsive design changes:

### Layout & Spacing
- [ ] Uses mobile-first approach (base styles for mobile, `md:` for desktop)
- [ ] No arbitrary spacing values where Tailwind scale suffices
- [ ] Consistent horizontal padding (`px-4 md:px-6`)
- [ ] Consistent vertical spacing (`space-y-4 md:space-y-6`)
- [ ] Grid/flex gaps use standard scale (`gap-4 md:gap-6`)
- [ ] No redundant nested padding
- [ ] No minimum width in rem on a page wrapper, and no desktop padding as a base class
- [ ] Rows of independent items can wrap; no `whitespace-nowrap` on a phrase or a long label

### Typography
- [ ] Text scales appropriately (`text-sm md:text-base`)
- [ ] Headings use responsive classes (`text-2xl md:text-4xl`)
- [ ] No text too small on mobile (minimum `text-sm`)
- [ ] No text too large on mobile (avoid `text-xl` base)

### Interactive Elements
- [ ] All buttons meet 44px touch target minimum
- [ ] Icon-only buttons have `min-h-[44px] min-w-[44px]`
- [ ] Button padding is responsive (`px-4 py-2 md:px-6 md:py-3`)
- [ ] Links have adequate tap area
- [ ] Form inputs are touch-friendly

### Icons
- [ ] Icons scale with context (`w-4 h-4 md:w-5 md:h-5`)
- [ ] Icon-text combinations use `inline-flex items-center`
- [ ] An icon beside text carries `shrink-0`
- [ ] Icons are from react-icons (`hi2`, or `fa6` for brand marks)

### Components
- [ ] Cards use responsive padding (`p-4 md:p-6`)
- [ ] Modals fit on mobile (`w-[95%] md:w-full max-h-[90vh]`)
- [ ] Tables have mobile strategy (scroll or cards)
- [ ] Forms use responsive field sizing

### Visibility
- [ ] Show/hide patterns are correct (`hidden md:block`)
- [ ] No content is hidden unintentionally
- [ ] Navigation adapts for mobile (hamburger menu)

### Accessibility
- [ ] Focus indicators visible at all breakpoints
- [ ] Keyboard navigation works on mobile and desktop
- [ ] ARIA labels present for icon-only buttons
- [ ] Color contrast meets WCAG AA standards
- [ ] A public screen has one `<main id="main-content">` in every state, with the navigation outside it
- [ ] A clamped title is still given in full to assistive technology

### Testing
- [ ] Tested at 375px (iPhone SE)
- [ ] Tested at 768px (tablet breakpoint)
- [ ] Tested at 1024px (desktop breakpoint)
- [ ] Tested at 1060px and 1061px (either side of the `mobile:` breakpoint)
- [ ] Tested at 320px with the site's text size at Large and Extra-large, and in French
- [ ] No horizontal scrollbars at any breakpoint
- [ ] Touch targets verified on actual device

### Performance
- [ ] Images use Next.js Image component
- [ ] Responsive image sizes specified
- [ ] No layout shift (CLS < 0.1)
- [ ] Mobile-first CSS approach

---

## Testing Guidelines

### Manual Testing Workflow

1. **Start with Mobile (375px)**
   - Check touch targets (44px minimum)
   - Verify text readability
   - Test all interactions
   - Check for horizontal scroll

2. **Test at Breakpoint Boundaries**
   - 768px (tablet breakpoint)
   - 1024px (desktop breakpoint)
   - 1060px and 1061px (either side of `mobile:`, which is `66.25em`)
   - For the public header: its own six thresholds, see Issue 14
   - Verify no layout breaks

3. **Test on Actual Devices**
   - iPhone SE (smallest modern mobile)
   - iPhone 12/13 (common mobile)
   - iPad (tablet)
   - Desktop browser

4. **Test Accessibility**
   - Keyboard navigation
   - Screen reader (VoiceOver, NVDA)
   - High contrast mode
   - Text scaling (100%, 125%, 150%)

### Automated Testing

#### Visual Regression Tests

```typescript
// __tests__/responsive/component.test.tsx
import { render } from '@testing-library/react';
import Component from '@/components/Component';

describe('Component responsive behavior', () => {
  it('applies mobile padding classes', () => {
    const { container } = render(<Component />);
    const element = container.firstChild;
    
    expect(element).toHaveClass('px-4', 'md:px-6');
  });
  
  it('meets touch target requirements', () => {
    const { getByRole } = render(<Component />);
    const button = getByRole('button');
    
    expect(button).toHaveClass('min-h-[44px]');
  });
});
```

#### Breakpoint Tests

```typescript
describe('Grid layout responsiveness', () => {
  it('shows single column on mobile', () => {
    global.innerWidth = 375;
    const { container } = render(<Grid />);
    
    expect(container.firstChild).toHaveClass('grid-cols-1');
  });
  
  it('shows three columns on desktop', () => {
    global.innerWidth = 1440;
    const { container } = render(<Grid />);
    
    expect(container.firstChild).toHaveClass('lg:grid-cols-3');
  });
});
```

### Testing Checklist

#### Before Committing
- [ ] Tested at 375px, 768px, 1024px, 1440px
- [ ] Tested at 320px with the site's text size at Extra-large, and in French for a public page
- [ ] No horizontal scrollbars
- [ ] The skip link reaches the page's content
- [ ] All touch targets meet 44px minimum
- [ ] Text is readable on mobile
- [ ] Keyboard navigation works
- [ ] Focus indicators visible
- [ ] No console errors or warnings

#### Before Deploying
- [ ] Tested on physical devices
- [ ] Lighthouse mobile score > 90
- [ ] No accessibility violations
- [ ] Cross-browser testing complete
- [ ] Performance metrics acceptable

---

## Performance Issues

### Issue: Large CSS Bundle

**Symptoms:**
- Slow initial page load on mobile
- Large CSS file size
- Unused CSS classes

**Solution:**
Tailwind v4 scans the project for class names itself and emits only those it finds; there is no `tailwind.config.ts` or `content` list to maintain. Check instead that class names are written whole in source (a name assembled from fragments at runtime is never found), and measure with `pnpm analyze`.

### Issue: Layout Shift (CLS)

**Symptoms:**
- Content jumps during page load
- Poor Lighthouse CLS score
- Images cause layout reflow

**Solution:**
```tsx
// ✅ Reserve space for images
<Image
  src="/image.jpg"
  alt="Description"
  width={800}
  height={600}
  className="w-full h-auto"
/>

// ✅ Use aspect-ratio for responsive images
<div className="aspect-video">
  <Image src="/image.jpg" alt="Description" fill />
</div>

// ✅ Match skeleton loader dimensions
<div className="h-[200px] md:h-[300px] bg-gray-200 animate-pulse" />
```

### Issue: Slow Touch Response

**Symptoms:**
- Delay between tap and visual feedback
- Interactions feel sluggish on mobile

**Solution:**
```tsx
// ✅ Add immediate visual feedback
<button className="
  transition-colors
  active:scale-95
  hover:bg-primary-hover
">
  Click me
</button>

// ✅ Use CSS transitions for smooth feedback
<button className="
  transition-transform
  active:scale-95
">
  Click me
</button>
```

---

## Quick Fixes Reference

| Problem | Quick Fix |
|---------|-----------|
| Button too large | `px-4 py-2 md:px-6 md:py-3` |
| Text too small | `text-sm md:text-base` |
| Horizontal scroll | `overflow-x-auto` or `w-full max-w-*` |
| Touch target small | `min-h-[44px] min-w-[44px]` |
| Modal too tall | `max-h-[90vh] overflow-y-auto` |
| Inconsistent spacing | Use Tailwind scale: 4, 6, 8 |
| Icon misaligned | `inline-flex items-center gap-2` |
| Layout breaks | Test at 768px, 1024px, 1060px |
| Nested padding | Remove redundant `px-*` |
| Form not touch-friendly | `px-3 py-2 md:px-4 md:py-3` |
| Scrolls sideways only with larger text | Remove `min-w-*` in rem from the wrapper; step the padding up from a phone value |
| A phrase or pill widens the page | Remove `whitespace-nowrap` |
| A row of badges or buttons widens the page | `flex-wrap` with `gap-x-*` and `gap-y-*` |
| Icon squeezed beside a long label | `shrink-0` on the icon |
| Long title runs out of a card | `line-clamp-3 wrap-anywhere` |
| Table column collapses to a few characters | `wrap-break-word`, not `wrap-anywhere` |
| Skip link does nothing | `<main id="main-content" className="scroll-mt-24">`, navigation outside it |
| Public header overflows | Measure the row again and move the `nav-drawer` thresholds |

---

## Getting Help

If you encounter an issue not covered in this guide:

1. Check [RESPONSIVE_PATTERNS.md](./RESPONSIVE_PATTERNS.md) for pattern reference
2. Consult [Tailwind CSS Documentation](https://tailwindcss.com/docs)
3. Test on actual devices to confirm the issue
4. Use browser DevTools to inspect computed styles

---

## Additional Resources

- [RESPONSIVE_PATTERNS.md](./RESPONSIVE_PATTERNS.md) - Comprehensive pattern reference
- [Tailwind CSS Documentation](https://tailwindcss.com/docs)
- [WCAG 2.1 Guidelines](https://www.w3.org/WAI/WCAG21/quickref/)
- [Chrome DevTools Device Mode](https://developer.chrome.com/docs/devtools/device-mode/)
- [Next.js Image Optimization](https://nextjs.org/docs/app/building-your-application/optimizing/images)
