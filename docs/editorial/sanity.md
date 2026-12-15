# The Comité's editing interface, on Sanity

**Status: adopted.** The Comité edits in Sanity's Studio, at
`https://ugab-suisse.sanity.studio`, and signs in with an email address or a
Google account. Decided by the webmaster on 2026-12-13
([ADR-0004](../adr/0004-the-comite-edits-in-sanity.md)); it answers the question
[ADR-0001](../adr/0001-static-site-with-rented-payment-services.md) left open —
*must an editor log in with only an email address?* — with a yes. The case for
it is issue #103.

It is the only editing interface. The git-backed editor the site used to serve
at `/admin/` (Sveltia CMS, which asked each editor for a GitHub account and an
access token) was removed on 2026-12-14, with its vendored bundle and the tests
that existed for it. `tests/content/preview.test.mjs` fails if anything is
published at that address again.

## What the Comité has

| | |
| --- | --- |
| Signing in | An email address or a Google account |
| Adding or removing an editor | Invite or remove by email, per person |
| A draft | A fiche is a draft until « Publier » is pressed |
| Where the content lives | Sanity's Content Lake, exportable |
| What can be edited | Events, photographs, the Bureau, the texts of the five pages, the contact details, key figures and sponsorship amounts |

The Studio has two kinds of fiche, « Événements » and « Bureau du Comité », one
fiche per page under « Textes des pages », and one fiche, « Coordonnées, chiffres et
montants ». No page builder, no navigation, no legal pages: the boundary drawn in [README.md](README.md) holds.

## « Textes des pages »

Decided on 2026-12-15 ([ADR-0005](../adr/0005-the-comite-edits-the-page-texts.md)).
One fiche per page, French beside English, each with a fixed identifier.

**`src/i18n/page-texts.ts` is the only list.** The Studio draws its forms from it and
the site prints from it. To make another text editable, add an entry there and print
it on its page with `editorial.pageTexts()`; the form follows at the next
`npm run deploy` in `studio/`.

- A fiche opens filled in with the approved copy, so changing one word does not mean
  typing the paragraph again. Nothing is stored until somebody edits.
- An empty field prints the approved copy **in the language of the page**. This is
  not the rule of the blocks below, where a missing English value shows the French.
- The Studio warns when the French has changed and the English has not. It does not
  stop anybody from publishing.

## Putting the site online

```
« Publier » on a fiche ──┐
                         ├─ Sanity webhook ─→ deploy.yml (environment: auto) ─→ the site
« Mise en ligne » button ┘
```

- **The button writes the time into one document**, `mise-en-ligne`, and the webhook
  does the rest. The Studio holds no password: anybody can download it.
- **`auto`** is production once `PROD_SITE_URL` is set, and staging until then.
- **Several changes in a row** make one or two releases, not one each: `deploy.yml`
  queues, and a newer request replaces the one waiting.
- **What the screen says** is decided in `studio/tools/release.ts`, from Sanity's
  dates and GitHub's public API. GitHub answers sixty anonymous requests an hour per
  address; past that the screen says it does not know.

**Setting the webhook up**, once, and again when the token is replaced or the project
is transferred:

1. On GitHub, create a fine-grained token for this repository alone, with
   « Actions: read and write » and nothing else.
2. From the root of the repository:

   ```sh
   SANITY_PROJECT_ID=<id> SANITY_ADMIN_TOKEN=<token> GITHUB_DISPATCH_TOKEN=<token> \
     node studio/scripts/connect-publishing.mjs
   ```

## « Coordonnées, chiffres et montants »

Called « Textes du site » until 2026-12-15.

Decided by the webmaster on 2026-12-13, following the order
[`editable-text-blocks.md`](editable-text-blocks.md) recommends, in French and
English only. One fiche with a fixed identifier (`textes-du-site`), which the
Studio opens directly and offers no way to create twice, duplicate or delete.

| Block | Where it appears | Left empty |
| --- | --- | --- |
| Contact details: postal address, e-mail, telephone, IDE number | Legal notice, privacy policy, accessibility page; the e-mail also in the footer and on the contact page | « à fournir par le Comité », as today; the footer keeps its current address |
| Key figures | Home page, under the photograph. Four at most | The approved four |
| Sponsorship amounts | The « Montant » column on the donation page | The approved amount, tier by tier |

The names of the tiers stay in `src/i18n/`. So do the legal pages and the processor
register.

**An empty field is never a hole, and never a failed build.** Every field is
optional in the collection's schema, and `siteTextsFrom()` in
`src/lib/content.ts` prints the approved copy for whatever is missing: a blank
fiche, a fiche never published, a figure with no caption, an amount in French
only, an e-mail address that is not one. An English field left empty shows the
French.

Read from `src/content/` — the tests, a build with nothing configured — none of
this applies: the collection is empty and the site prints the approved copy
throughout.

## How it works

```
Comité → Sanity Studio → Sanity          (editing, signed in)
                           │
   build ── four queries ──┘             (anonymous, published content only)
     │
     ├─ photographs copied into public/uploads/sanity/
     └─ four collections (`events`, `bureau`, `textes`, `pages`), one schema, the pages
```

- **The switch** is one environment variable, read in `src/content.config.ts`:
  `UGAB_EDITORIAL_SOURCE=sanity`. A release sets it.
- **Unset, the build reads Markdown** from `src/content/`, or from the directory
  `UGAB_CONTENT_DIR` names. Nobody edits those files: they are what the test
  suite builds from, one fixture directory per case, and what a fresh clone, a
  pull request and the GitHub Pages preview build, so that none of them needs an
  account or a network. The five fiches in `src/content/events/` are examples.
- **The reader** is `src/lib/sanity.ts`, an Astro content loader. Entries land in
  the same `events` and `bureau` collections the Markdown does, so the schema,
  its French error messages and every page are the same whichever is read. It
  uses plain HTTP: no Sanity package is installed in the site.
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

`npm run deploy` in `studio/` publishes the Studio at
`https://ugab-suisse.sanity.studio`, hosted by Sanity. That is the address the
Comité uses.

## What a person had to do first

None of this can be done by an agent: it opens an account. Kept for whoever has
to do it again, on another project or another account.

1. Create a Sanity account and a project named « UGAB Comité Suisse », dataset
   `production`, visibility **public**. Public means published fiches can be read
   without a token, which is what an anonymous build needs; drafts stay private.
2. Copy the project identifier into `studio/.env`.
3. In the project's API settings, add `http://localhost:3333` as a CORS origin
   with credentials allowed, so the local Studio can sign in.
4. For a staging build only: create a token with the Viewer role.

The project must belong to an account the association controls — the same rule
as every other account in [`../comite/carte-des-comptes.md`](../comite/carte-des-comptes.md),
which records who holds it today.

## Tests

| File | What it holds |
| --- | --- |
| `tests/content/sanity.test.ts` | The rules: drafts, empty fields, the presentation text, photographs, the requests made, and that every field in the Studio's forms is read by the site — for the site texts, at every depth and all the way to what a page prints. |
| `tests/content/page-texts.test.ts` | The same for the texts of the pages, and the reminder about the English. |
| `tests/content/release.test.ts` | What the « Mise en ligne » screen says, that everything editable starts a release, and that the Studio carries no password. |
| `tests/content/site-texts.test.ts` | What the site prints for each way of leaving a block empty or half filled: the approved copy, field by field. |
| `tests/content/sanity-build.test.mjs` | A real build fed by `tests/content/fixtures/fake-sanity.mjs`: pages, formatting, photographs served by the site, drafts kept off production and shown on staging, the site texts on the pages that carry them, and a refused request failing the build. |

None needs an account or a network. What they cannot establish is that the
Studio *works* for an editor: that takes opening it against a real project.

## What is not done

The decision is taken; these are what it leaves open. None is hidden by a passing test.

- **`preview.yml` does not set the variables**, so the GitHub Pages preview
  still builds from `src/content/`. `publish.yml` does: it reads the repository
  variables `UGAB_EDITORIAL_SOURCE` and `SANITY_PROJECT_ID` and the secret
  `SANITY_READ_TOKEN`, and builds from `src/content/` while the first is empty.
- **The approved copy can now be departed from.** `docs/content/site-copy.md`
  is the text the Comité signed off, and most of it can be overwritten from the Studio without that file changing. That
  file does not yet say which lines are now the Studio's.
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
- **Plan.** The free plan allows 20 editors with two roles. Sanity's non-profit
  plan mirrors the paid Growth plan at no cost for 25 users
  ([Sanity: non-profit plan](https://www.sanity.io/docs/non-profit-plan)); it is
  applied for with a project identifier and answered within 14 business days.
