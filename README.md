# UGAB Comité Suisse — website

The website of the AGBU Swiss Committee (Union Générale Arménienne de
Bienfaisance, Geneva): five pages, online donations and event ticketing, in
French and English. Armenian was planned and taken out
([ADR-0003](docs/adr/0003-french-and-english-only.md)). See
[Known gaps](#known-gaps) for what is not there yet.

It is a **statically generated site** — every page is built to plain HTML at
deploy time. There is no server, no database and no CMS runtime to keep patched.
That is a deliberate decision, not a shortcut: the association is run by
volunteers, the committee turns over, and there is no maintenance budget. The
site has to still work, untouched, in three years. The reasoning is in
[`docs/adr/0001-static-site-with-rented-payment-services.md`](docs/adr/0001-static-site-with-rented-payment-services.md).

| | |
| --- | --- |
| Framework | [Astro](https://docs.astro.build) 6, static output |
| Styling | Tailwind CSS 4 |
| Content | Written by the Comité in Sanity and read while the site is built; Markdown files in `src/content/` for the tests and an unconfigured build |
| Language | Interface and documentation code in English; everything a visitor or the committee reads, in French |

## Running it locally

You need **Node 22.18 or newer** and npm. Nothing else — no database, no
Docker, no environment variables.

```sh
git clone git@github.com:AlexikM/ugab-suisse.git
cd ugab-suisse
npm install
npm run dev          # http://localhost:4321
```

For the browser tests you also need Playwright's browser, once per machine:

```sh
npx playwright install chromium
```

## Commands

All commands are run from the root of the project.

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server with hot reload, on `localhost:4321` |
| `npm run build` | Builds the site to `dist/` |
| `npm run preview` | Serves `dist/` locally, as it will be served in production |
| `npm run typecheck` | `astro check` — types, content collections and route references |
| `npm run lint` | Reports formatting and lint violations, changing nothing |
| `npm run format` | Applies formatting and the safe fixes |
| `npm test` | Assertions against the built site (needs `npm run build` first) |
| `npm run test:e2e` | Browser tests (needs `npm run build` first) |
| **`npm run check`** | **Everything CI runs, in the order CI runs it** |

`npm run check` is the one to remember. It runs the type check, the linter, the
build and both test suites — the same steps as
[`.github/workflows/ci.yml`](.github/workflows/ci.yml), so anything that fails
on a pull request can be reproduced and fixed locally before pushing.

Formatting and linting are a single tool, [Biome](https://biomejs.dev)
(`biome.json`) — not ESLint plus Prettier. One binary, one config file, nothing
to keep alive.

## Layout

```
src/
  pages/          One file per route; the file name is the URL
  layouts/        Page shells
  components/     Header, footer, and the like
  content/        Example events as Markdown: what the tests and an unconfigured build read
  i18n/           Interface strings per language
  styles/         Tailwind entry point and global styles
public/           Served verbatim: images, fonts, favicon
studio/           The Comité's editing interface (Sanity Studio), its own package
tests/            See below
docs/             Decisions, specifications and approved copy
dist/             Build output — generated, never committed
```

## Tests

Assertions describe what a visitor can do or what the built site contains.
Nothing asserts class names or element nesting: those change legitimately on
every redesign, and tests that break on them teach the team to ignore failures.

| Directory | Runner | What belongs there |
| --- | --- | --- |
| `tests/build/` | Vitest | The built output — URLs, metadata, the sitemap |
| `tests/content/` | node:test, and Vitest for the content boundary | Content collections and the copy they carry |
| `tests/compliance/` | node:test | Legal, privacy and consent obligations |
| `tests/docs/` | node:test | The documentation's own promises — no document may be referenced before it is written |
| `tests/e2e/` | Playwright | Behaviour in a real browser — language switching, keyboard navigation |

Two runners is one more than anybody wants, and [#38](https://github.com/AlexikM/ugab-suisse/issues/38)
says why it is still two: the compliance suite needs `node:test`'s `todo`, which
runs a test and allows it to fail, and Vitest's skips instead. `npm run test`
chains both.

Most of these read `dist/`, so they need a build first; `npm run check` does that
for you. Playwright builds nothing itself either — it serves `dist/` through
`npm run preview`.

Two in `tests/build/` are worth knowing about, and they ask the two halves of
one question about every URL in the built site.

`base-path.test.ts` asks whether a URL carries the configured path prefix, and
fails if one does not — or if a literal `/ugab-suisse` survives the day that
prefix is removed. It exists because five consecutive commits were spent fixing
exactly that.

`internal-links.test.ts` asks whether anything is there. A perfectly prefixed
link can still lead nowhere, and 404 is what the visitor meets.

Two more are the design system's: `contrast.test.ts` computes every colour pair
the palette promises and fails below the WCAG floor — `gold` clears it by 0.41,
so a nudge nobody thought about is a real risk — and `design-tokens.test.ts`
fails on a raw hex or a Tailwind palette class in a component. The second reads
source rather than `dist/`, because Tailwind's own colours are switched off:
`bg-blue-600` produces no CSS at all, so the class survives into the markup doing
nothing and there is nothing in the output to find.

## Deployment

Pushing to `main` publishes to production and pushing to `staging` publishes to
staging, in both cases by building here and transferring the result to
**Infomaniak** over SSH —
[`.github/workflows/deploy.yml`](.github/workflows/deploy.yml). The transfer
lands beside the live site and is swapped in with a rename only once it has
succeeded, so a failed deploy never leaves half a site published. The GitHub
Pages workflow it replaced is gone; Pages does not serve a private repository
on a free plan.

**The deploy waits for the checks.** `deploy.yml` calls
[`.github/workflows/ci.yml`](.github/workflows/ci.yml) — the same `npm run
check`, called rather than copied — and every publish job depends on it, so a
commit that fails the checks cannot reach the published site. That was not true
until recently; see [issue #33](https://github.com/AlexikM/ugab-suisse/issues/33).

**It cannot run yet.** No domain, hosting account or credential exists. The
pipeline fails in a named preflight job that says which repository secret is
missing, and it also refuses to publish while `astro.config.mjs` still builds
the site for the `/ugab-suisse` subdirectory GitHub Pages served it from.
Removing that prefix is the last item of
[PRD 1](docs/prd/01-foundations-and-ownership.md) and is blocked on the domain.

- [`docs/deploy-pipeline.md`](docs/deploy-pipeline.md) — how it works, and how to
  roll back
- [`docs/infrastructure-setup.md`](docs/infrastructure-setup.md) — the ordered
  list of what a human has to do first, with the exact secret names

## Where the decisions live

| Path | What it is |
| --- | --- |
| [`docs/adr/`](docs/adr/) | Architecture decisions — the *why*, including what was rejected |
| [`docs/prd/`](docs/prd/) | One product requirements document per delivery slice; each is also a GitHub issue |
| [`docs/content/site-copy.md`](docs/content/site-copy.md) | **The committee's approved copy — the source of truth for every visible string** |
| [`docs/gap-analysis-prototype-vs-brief.md`](docs/gap-analysis-prototype-vs-brief.md) | What the current site gets wrong against the brief |

Where the code and `site-copy.md` disagree, the copy wins — unless the
deviation is written up as an ADR.

The committee's original PDFs are deliberately not committed: they carry
contractual terms that do not belong in version control. Their substance is in
the documents above.

## Known gaps

The site currently visible is a **prototype**, and parts of it are invented.
Before launch, and tracked in
[issue #9](https://github.com/AlexikM/ugab-suisse/issues/9):

- **The events are fictional** — invented events naming real venues at real
  prices. Treat this as a correctness problem, not as placeholder text.
- **The photography is stock**, which the brief forbids. The committee supplies
  its own.
- **There is no Armenian version**, though the brief asked for one. Removed on
  2026-12-13 after no translation was supplied; what bringing it back takes is
  in [ADR-0003](docs/adr/0003-french-and-english-only.md).
- **Two claims must not be repeated** until verified: that donations are tax
  deductible with an automatic receipt, and that data is "jamais partagées avec
  des tiers".

## Editor setup

Recommended extensions: the official
[Astro](https://marketplace.visualstudio.com/items?itemName=astro-build.astro-vscode)
extension, and [Biome](https://marketplace.visualstudio.com/items?itemName=biomejs.biome)
set as the default formatter so that `npm run lint` never has anything to say.
