# Draft, review, publish

*Engineering note. The committee's own instructions are in French, in
[`../comite/publier-un-evenement.md`](../comite/publier-un-evenement.md); this
describes the mechanism underneath and what is still missing from it.*

## The three states

| The editor sees | Stored as | Who can see the announcement |
| --- | --- | --- |
| **Brouillon** | A Sanity draft: « Publier » has never been pressed | Whoever is signed in to the Studio |
| **En relecture** | The same draft | A second editor, in the Studio; and whoever has the préproduction password, on staging |
| **Publiée** | A published document | Everyone, from the next release |

Two of them are the same stored thing. That is the design, not a shortcut:
relecture is not a state an entry is *in*, it is a place an entry is *read* —
the same draft, by a second person, in the Studio or on the real page at its
real address. An announcement carrying real names, a real venue and a real price
is worth reading as a page rather than as a form.

The alternative — a third value, `statut: brouillon | à relire | publié` — was
rejected. It adds a field the site would have to honour and a state whose only
effect is to tell another human something they were told in a message anyway.
PRD 4 puts multi-step approval out of scope in as many words.

There is no « Brouillon » checkbox to forget. The git-backed editor the site
used to serve had one; in the Studio a fiche is a draft until « Publier » is
pressed, and Sanity does not hand a draft to a request that is not signed in.
So a production build, which is anonymous, cannot publish one even by mistake.

**A published fiche that is being edited is two documents**: the published one,
which stays on the site as it is, and a draft of the changes beside it. A
staging build shows the changes; the announcement does not become a draft
again. `resolveDrafts()` in `src/lib/sanity.ts` is where that is decided.

## What decides it

One flag, read in one place:

```
the entry           draft: true    ← never published in the Studio
        │                            (or `draft: true` in a Markdown fixture)
        ▼
src/lib/content.ts  draftsVisibleByDefault()  ← UGAB_SHOW_DRAFTS
        │
        ▼
every page          asks the boundary; has no opinion of its own
```

`UGAB_SHOW_DRAFTS` is set by the deploy, per environment — `true` for staging,
`false` for production, in `.github/workflows/deploy.yml`. Reading Sanity, the
flag is not enough on its own: drafts are only served to a signed-in request,
so the staging build also carries a read-only token (`SANITY_READ_TOKEN`), and
a build asked for drafts without one stops rather than quietly publishing
without them. Nothing in
`src/pages/` mentions drafts, and nothing should: a page that grew its own
opinion would be a second mechanism drifting away from the first, which is the
failure `PUBLIC_SITE_INDEXABLE` is documented against in
[`../deploy-pipeline.md`](../deploy-pipeline.md).

To see a staging build locally:

```sh
UGAB_SHOW_DRAFTS=1 npm run build && npm run preview
```

`tests/content/publication.test.mjs` builds the site both ways, from a Markdown
fixture carrying `draft: true`, and asserts the difference is exactly one
announcement, then reads the workflow files to check that staging is told and
production is not. `tests/content/sanity.test.ts` and
`tests/content/sanity-build.test.mjs` hold the same two outcomes for a build
that reads Sanity.

## Where the review step happens

**In the Studio, first.** Every editor sees every draft, so a second person
opens the fiche and reads it. That needs nothing but a second invited editor,
and it is what the Comité's guide tells them to do.

**On staging, as a page.** A staging release shows drafts at their real
addresses, behind the préproduction password. Whether staging is configured is
a matter of hosting, not of this mechanism: the ordered list is
[`../infrastructure-setup.md`](../infrastructure-setup.md), and the pipeline is
[`../deploy-pipeline.md`](../deploy-pipeline.md). The flag is honoured by every
build either way.

**Neither is immediate.** Pressing « Publier » changes Sanity and nothing else:
the site is static, and an announcement reaches it at the next release, which
the webmaster starts. The same goes for a draft reaching staging. This is the
first line of « What is not done » in [`sanity.md`](sanity.md), and the Comité's
guide says it in as many words.

## History and rollback, as they actually work

Two different things get confused under one word, so they are separated here.

### The content

The content is in Sanity, not in git, and so is its history. A fiche saves
itself as it is typed, as a draft. The Studio keeps the history of each fiche,
shows who changed what, and restores an earlier version from the fiche itself.

Two limits, and the Comité's guide carries both:

- **The history is short.** How far back it goes depends on the Sanity plan,
  and on the free plan the project is on it is a matter of days. An error is
  corrected within the week, not six months later.
- **A deleted fiche is not restored from the interface.** Deleting is for an
  announcement that should never have existed; a past event stays published and
  joins the archive on its own.

Nothing in this repository is a copy of what the Comité wrote. The safeguard
against losing it is an export of the dataset, which nothing takes on a
schedule today.

> The history panel and the restore have not been exercised by this project
> against the real dataset. Both belong in the walkthrough PRD 4 asks for at
> setup, and the walkthrough is where they get confirmed rather than assumed.

### The site

A published release is rolled back by republishing, not by editing content. The
previous release is kept on the server beside the live one and the swap is two
renames; the recipe is in [`../deploy-pipeline.md`](../deploy-pipeline.md) under
**Rollback**. That is the fast route when a deploy is wrong. Re-running the
deploy from an earlier commit is the slow one.

Reverting an announcement is a content change and publishes like any other.

## What is still missing

| | Blocked on |
| --- | --- |
| A release that starts when « Publier » is pressed | A Sanity webhook that starts `publish.yml` — see [`sanity.md`](sanity.md) |
| A link from a draft fiche to its page on staging | The same, and a staging address to point at |
| An export of the dataset taken on a schedule | Nobody has set one up |
| The history and the restore confirmed against the real dataset | The setup walkthrough |
