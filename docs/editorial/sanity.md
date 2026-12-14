# The Sanity back-office — a trial beside the current one

**Status: trial.** Nothing here is live and nothing has been removed. The site
still reads `src/content/` and the Comité's back-office is still `/admin/`,
exactly as [ADR-0001](../adr/0001-static-site-with-rented-payment-services.md)
describes. This document covers what was added so the other answer to the
ADR's open question — *must an editor log in with only an email address?* — can
be tried for real before it is decided. The case for it is issue #103.

## What it changes for the Comité

| | Today (`/admin/`, Sveltia) | Trial (Sanity Studio) |
| --- | --- | --- |
| Signing in | A GitHub account and an access token per editor | An email address or a Google account |
| Adding or removing an editor | GitHub organisation membership | Invite or remove by email, per person |
| A draft | The « Brouillon » checkbox | A fiche is a draft until « Publier » is pressed |
| Where the content lives | Markdown files in this repository | Sanity's Content Lake, exportable |
| What can be edited | Events, photographs, the Bureau | The same, and three blocks of the site's own text |

The last row is deliberate. The Studio has two kinds of fiche with the same
fields, labels and help texts as `public/admin/config.yml`, and one fiche,
« Textes du site ». No page builder, no navigation, no legal pages: the boundary
drawn in [README.md](README.md) holds.

## « Textes du site »

Decided by the webmaster on 2026-12-13, following the order
[`editable-text-blocks.md`](editable-text-blocks.md) recommends, in French and
English only. One fiche with a fixed identifier (`textes-du-site`), which the
Studio opens directly and offers no way to create twice, duplicate or delete.

| Block | Where it appears | Left empty |
| --- | --- | --- |
| Contact details: postal address, e-mail, telephone, IDE number | Legal notice, privacy policy, accessibility page; the e-mail also in the footer and on the contact page | « à fournir par le Comité », as today; the footer keeps its current address |
| Key figures | Home page, under the photograph. Four at most | The approved four |
| Sponsorship amounts | The « Montant » column on the donation page | The approved amount, tier by tier |

The names of the tiers, their benefits, and every other sentence of the site
stay in `src/i18n/`. So do the legal pages and the processor register.

**An empty field is never a hole, and never a failed build.** Every field is
optional in the collection's schema, and `siteTextsFrom()` in
`src/lib/content.ts` prints the approved copy for whatever is missing: a blank
fiche, a fiche never published, a figure with no caption, an amount in French
only, an e-mail address that is not one. An English field left empty shows the
French.

Read from `src/content/`, none of this applies: the collection is empty and the
site prints the approved copy throughout.

## How it works

```
Comité → Sanity Studio → Sanity          (editing, signed in)
                           │
   build ── three queries ─┘             (anonymous, published content only)
     │
     ├─ photographs copied into public/uploads/sanity/
     └─ the same collections, schema and pages as before, and one more
        collection (`textes`) for the site texts
```

- **The switch** is one environment variable, read in `src/content.config.ts`:
  `UGAB_EDITORIAL_SOURCE=sanity`. Unset, nothing in this document applies.
- **The reader** is `src/lib/sanity.ts`, an Astro content loader. Entries land in
  the existing `events` and `bureau` collections, so the schema, its French error
  messages and every page are untouched. It uses plain HTTP: no Sanity package is
  installed in the site.
- **Visitors never contact Sanity.** Text and photographs are fetched while the
  site is built. The third-party request audit in `tests/compliance/` needed no
  new exception, and `tests/content/sanity-build.test.mjs` asserts that no built
  page names a Sanity address.
- **Drafts are private.** Sanity does not serve a draft to an unauthenticated
  request, whatever the dataset's visibility
  ([Sanity: drafts](https://www.sanity.io/docs/content-lake/drafts)). A production
  build is anonymous and so cannot publish one. A staging build is given a
  read-only token and `UGAB_SHOW_DRAFTS=1`, and then shows them.
- **The Studio** is `studio/`, a separate package with its own dependencies. The
  site builds and its tests run without them installed.

## Environment

| Variable | Where | Meaning |
| --- | --- | --- |
| `UGAB_EDITORIAL_SOURCE` | site build | `sanity` to read from Sanity. Unset: read `src/content/`. |
| `SANITY_PROJECT_ID` | site build | The project identifier. Required when the source is Sanity. |
| `SANITY_DATASET` | site build | Defaults to `production`. |
| `SANITY_READ_TOKEN` | staging build only | A read-only (Viewer) token. Never set on a production build. |
| `UGAB_SHOW_DRAFTS` | staging build only | As today. With Sanity it also requires the token. |
| `SANITY_STUDIO_PROJECT_ID`, `SANITY_STUDIO_DATASET` | `studio/.env` | The same project, for the Studio. |

## Running it

```sh
# The Studio
cd studio
npm install
cp .env.example .env        # then fill in the project identifier
npm run dev                 # http://localhost:3333

# The site, reading from Sanity
UGAB_EDITORIAL_SOURCE=sanity SANITY_PROJECT_ID=<id> npm run build && npm run preview
```

`npm run deploy` in `studio/` publishes the Studio at an address under
`sanity.studio`, hosted by Sanity. That is the address the Comité would use.

## What a person has to do first

None of this can be done by an agent: it opens an account.

1. Create a Sanity account and a project named « UGAB Comité Suisse », dataset
   `production`, visibility **public**. Public means published fiches can be read
   without a token, which is what an anonymous build needs; drafts stay private.
2. Copy the project identifier into `studio/.env`.
3. In the project's API settings, add `http://localhost:3333` as a CORS origin
   with credentials allowed, so the local Studio can sign in.
4. For a staging build only: create a token with the Viewer role.

For the trial the account is the webmaster's. Before any real content goes in,
the project must belong to an account the association controls — the same rule
as every other account in [`../comite/carte-des-comptes.md`](../comite/carte-des-comptes.md).

## Tests

| File | What it holds |
| --- | --- |
| `tests/content/sanity.test.ts` | The rules: drafts, empty fields, the presentation text, photographs, the requests made, and that every field in the Studio's forms is read by the site — for the site texts, at every depth and all the way to what a page prints. |
| `tests/content/site-texts.test.ts` | What the site prints for each way of leaving a block empty or half filled: the approved copy, field by field. |
| `tests/content/sanity-build.test.mjs` | A real build fed by `tests/content/fixtures/fake-sanity.mjs`: pages, formatting, photographs served by the site, drafts kept off production and shown on staging, the site texts on the pages that carry them, and a refused request failing the build. |

Neither needs an account or a network. What they cannot establish is that the
Studio *works* for an editor: that takes opening it against a real project.

## What is not done

These are the gap between a trial and a decision. None is hidden by a passing test.

- **Publishing does not rebuild the site.** Pressing « Publier » changes Sanity
  and nothing else until the next build. The missing piece is a Sanity webhook
  that starts `publish.yml`.
- **`preview.yml` does not set the variables**, so the GitHub Pages preview
  still builds from `src/content/`. `publish.yml` does: it reads the repository
  variables `UGAB_EDITORIAL_SOURCE` and `SANITY_PROJECT_ID` and the secret
  `SANITY_READ_TOKEN`, and builds from `src/content/` while the first is empty.
- **The approved copy can now be departed from.** `docs/content/site-copy.md`
  is the text the Comité signed off, and the key figures and sponsorship amounts
  in it can be overwritten from the Studio without that file changing. If the
  trial is adopted, that file says which lines are now the Studio's.
- **Sanity is in the processor register since 2026-12-14**, as `active` with no
  hostname: the build reads it, a visitor's browser never does. The entry says
  what the pages Sanity publishes say and no more — the contracting company is
  Sanity US Inc. or Sanity AS, the backend runs in Belgium, processing in the
  United States is possible, and no backup retention period is published
  ([security](https://www.sanity.io/security),
  [DPA](https://www.sanity.io/legal/dpa), read that day). Which region this
  project's content sits in was not established: Sanity describes it as set per
  customer. The Comité has not been walked through the entry (checklist A2).
- **The existing fiches are not migrated.** The five in `src/content/events/` are
  examples, and the Bureau is empty, so there is nothing real to move yet.
- **Photographs inside the presentation text** are not offered in the Studio.
  Sveltia's editor allowed them; the cover and the gallery cover the brief.
- **The start time is entered in the editor's own time zone**, where Sveltia
  forced Geneva time. It only matters to an editor typing from abroad.
- **ADR-0001 is unchanged**, and so are the Comité's guides in `../comite/`. If
  the trial is adopted: a new ADR, `publier-un-evenement.md` and
  `mettre-a-jour-le-bureau.md` rewritten, and `public/admin/` removed with its
  vendored bundle and `tests/compliance/vendored-application.test.mjs`.
- **Plan.** The free plan allows 20 editors with two roles. Sanity's non-profit
  plan mirrors the paid Growth plan at no cost for 25 users
  ([Sanity: non-profit plan](https://www.sanity.io/docs/non-profit-plan)); it is
  applied for with a project identifier and answered within 14 business days.
