# ADR-0003 — The site is in French and English only

- **Status:** Accepted by the webmaster on 2026-12-13. The Comité's own confirmation is not recorded here yet; the brief it approved asked for three languages.
- **Date:** 2026-12-13
- **Deciders:** webmaster
- **Context:** PRD 3 (#3), open question on the Armenian translations (#9)

## Context

The brief asks for a trilingual site: French, English and Armenian. PRD 3 built
that as a mechanism rather than as content. Every page had an address under
`/hy/`, the language switcher offered Հայերեն, and because no Armenian text was
ever supplied, every one of those addresses served the French page under a
banner saying so.

That stood from August to December 2026. In that time no translation arrived,
and what a visitor choosing Armenian actually received was French with an
apology on thirty pages. The site promised a language in its header that it did
not have.

## Decision

**The Armenian locale is removed.** The site has two languages, French and
English.

- `languages` in `src/i18n/ui.ts` lists `fr` and `en`. No `/hy/` address is
  built, the switcher offers two languages, and neither `hreflang` nor the
  sitemap announces a third.
- The empty `armenian` string table is gone, with the Armenian biography field
  of the Bureau and the `hy` value of an event's language.
- Two sentences that only made sense on a trilingual site are gone or reworded:
  the accessibility statement no longer lists a missing Armenian version as a
  limitation, and the booking note names the provider's languages without
  apologising for a fourth.
- The blocks editable in the Sanity trial are written in French and English.

## What is kept, deliberately

- **The fallback rule** (`src/i18n/fallback.ts`). A page is in a language only
  when every string it renders exists in that language; otherwise it serves
  French and says so. English is complete, so nothing falls back today. The
  rule now guards English: a string added in French and forgotten in English
  turns its page French, visibly, instead of producing half a page in each.
  `tests/content/language-fallback.test.ts` holds it by taking a string away.
- **The Armenian typeface** (Mardoto, `src/styles/fonts.css`). A language of
  the site and a script on the page are different things: the association's
  name, a guest's name or a title can be written in Armenian inside a French
  sentence, and without the face those letters render as boxes on some
  systems. The file is only downloaded by a page that contains Armenian
  letters.

## Consequences

- A visitor who had kept an address under `/hy/` gets a 404. The site was never
  open to the public or indexed, so no such address is known to exist.
- The Comité's guides no longer explain an Armenian fallback, and the handover
  record no longer has a line for the state of the translations.
- The earlier documents are left as they were written: PRD 3 and the gap
  analysis describe a trilingual site because that is what was specified. This
  record is what says it changed.

## Reversing it

The mechanism that carried Armenian is the one English still runs on. Bringing
a third language back is: one entry in `languages` and `formatLocale`, one
string table in `src/i18n/ui.ts`, one locale in `astro.config.mjs`, and the
field in the two places an editor types per language. Pages then become
Armenian one at a time as their strings are supplied, as before. What it needs
first is the translations, which is the thing that never came.
