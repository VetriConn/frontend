# Vetriconn frontend: instructions for coding agents

Every module of the product, frontend included, is documented in the backend repository under `docs/<module>/`. With the two repositories checked out side by side that is `../backend/docs/`. `../backend/docs/README.txt` defines the nine files, the writing rules, and which module owns which code.

## Before changing code

1. Find the module that owns the screen or helper (`../backend/docs/README.txt`, section 1).
2. Read its `06-rules-and-traps.txt` and `04-frontend.txt`.
3. Run `npx tsc --noEmit` and `pnpm test:ci` once you are done.

## In the same piece of work

Update the module folder in the backend repository, as a commit there:

- `04-frontend.txt`: routes, components, hooks, caching or UX rules the change makes untrue.
- `CHANGELOG.txt`: a line under `## Unreleased`, naming the frontend pull request.
- `03-decisions.txt`, `06-rules-and-traps.txt`, `07-known-gaps.txt`: as the backend `CLAUDE.md` describes.

Cross-cutting UI guides stay in this repository: `RESPONSIVE_PATTERNS.md`, `RESPONSIVE_CODE_REVIEW_CHECKLIST.md`, `RESPONSIVE_TROUBLESHOOTING.md`, `components/ui/Button.README.md`. Update them when a shared pattern changes.

## User-facing copy is bilingual

Any copy a member reads goes in both `messages/en.ts` and `messages/fr.ts` and is read with `useTranslations` or `getTranslations`. Never inline in JSX, and never in a constant. This covers headings, labels, button text, placeholders, empty states, validation and error messages, aria-labels, alt text, and the title and description in a page's metadata.

Three checks run. `messages/fr.ts` is typed from `messages/en.ts`, so a key forgotten in French fails `npx tsc --noEmit`; `__tests__/copy/messageCatalogues.test.ts` then fails if the French value is left as the English one, is blank, or drops an ICU placeholder or a rich-text tag. Neither can see an English sentence that never reaches a catalogue. `__tests__/copy/noInlineCopy.test.ts` catches one typed into a `.tsx` file; one built in a `.ts` helper is on the author and the reviewer.

A value that is genuinely identical in both languages goes in that test's `SHARED_BY_DESIGN` allowlist with a comment saying why. Adding to it to make the suite green hides a real untranslated string, which is the failure the test exists for.

French is Canadian French and addresses the reader as "vous". The conventions, including punctuation spacing and the 24-hour clock, are at the top of `messages/fr.ts`.

A shared vocabulary needs care: the stored CODE is the wire contract and does not change, while the NAME is copy and belongs in the catalogues. `lib/regions.ts` is the worked example. A dropdown built from one sorts on the translated label at render time, because alphabetical order is a property of the language.

The rule covers the whole product: public pages, dashboard and admin console. Pages under `app/(unlocalized)` have no language in their address and follow the reader's saved one (`i18n/appLocale.ts`, `hooks/useLanguage.ts`). Their copy lives in `messages/<locale>/app/` (`App.*`) and `messages/<locale>/admin/` (`Admin.*`), which public pages are not sent: a component a public page also renders uses `Shared.*` or a public namespace.

See `../backend/docs/platform/06-rules-and-traps.txt` R33, R34 and R39, and `03-decisions.txt` D28, D32 and D36.

## Writing rules

Plain `.txt` as `../backend/docs/README.txt` section 3 describes. Name code by file and symbol, never by line number. No em dashes or en dashes, in docs or in user-facing copy (`__tests__/copy/noDashes.test.ts` enforces the copy side).
