# ADR-0004 — The Comité edits in Sanity

- **Status:** Accepted by the webmaster on 2026-12-13, after a trial beside the earlier editor. What can be edited, and how publishing starts, are superseded by [ADR-0005](0005-the-comite-edits-the-page-texts.md). The Comité's own confirmation is not recorded here yet.
- **Date:** 2026-12-14
- **Deciders:** webmaster
- **Context:** PRD 4 (#4), issue 103; supersedes the editing-interface part of [ADR-0001](0001-static-site-with-rented-payment-services.md)

## Context

ADR-0001 gave the Comité an editor served by the site itself at `/admin/`,
writing Markdown files into the repository. It kept the promise that mattered
— no server, no database — and failed on the first thing an editor does: sign
in. Each editor needed a GitHub account, and a committee of volunteers elected
for a term does not have one, does not want one, and loses it at the next
election.

Three other routes were looked at. Airtable holds rows well and text badly.
Payload is a server to run and patch, which is the thing ADR-0001 exists to
avoid. Sanity is a hosted editing interface with a free plan, where an editor
signs in with an email address.

## Decision

**The Comité edits in Sanity, and nowhere else.**

- The editing interface is the Studio in `studio/`, in French, served by Sanity
  at <https://ugab-suisse.sanity.studio>. Nothing of it is hosted by the
  association.
- It holds what the Comité publishes itself and no more: events, the Bureau,
  and one fiche of site texts (contact details, key figures, sponsorship
  amounts). Pages, menu, layout and the legal pages stay in the code.
- The site stays static. `src/lib/sanity.ts` reads Sanity when the site is
  built and copies the photographs into the release, so no visitor's browser
  ever contacts Sanity. `UGAB_EDITORIAL_SOURCE=sanity` switches it on.
- The editor at `/admin/` is removed, with its vendored bundle and the tests
  that existed for it.
- The Markdown collections in `src/content/` remain as what the test suite and
  an unconfigured build read. Nobody edits them.
- The free plan is kept. The non-profit plan can be applied for if twenty
  editors or two roles stop being enough.

## Consequences

- **A third party now holds the Bureau's names and portraits.** Sanity is in the
  processor register in `src/i18n/legal.ts` and therefore in the privacy
  policy. Which region this project's content is stored in was not
  established.
- **Publishing does not rebuild the site yet.** « Publier » changes Sanity;
  the site changes at the next publish of the release. Until that is
  automatic, the Comité's guides tell an editor to write to the webmaster.
- **The poster and Instagram pictures are drawn by the site**, from the same
  fiche, at `/evenements/<event>/visuels/`. The Studio only links there.
- **The project belongs to the webmaster's account** until it is transferred to
  one the association controls. That transfer is a line of the handover, and
  of `docs/comite/carte-des-comptes.md`.
- **History is short on the free plan** — days, not years. The git history that
  the earlier editor gave for nothing is gone for content.
- The earlier documents are left as written: PRD 4 and ADR-0001 describe the
  first editor because that is what was built. This record says it changed.

## Reversing it

The site reads its content through one boundary, `src/lib/content.ts`, and
Sanity is one source behind it. Leaving Sanity is: export the dataset
(`sanity dataset export`), write the entries where the next source wants them,
and unset `UGAB_EDITORIAL_SOURCE`. No page changes.
