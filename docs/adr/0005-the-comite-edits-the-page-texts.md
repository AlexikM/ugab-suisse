# ADR-0005 — The Comité edits the texts of the pages, and publishing is automatic

- **Status:** Accepted by the webmaster on 2026-12-15. The Comité's own confirmation is not recorded here yet.
- **Date:** 2026-12-15
- **Deciders:** webmaster
- **Context:** supersedes two parts of [ADR-0004](0004-the-comite-edits-in-sanity.md): what can be edited, and « Publishing does not rebuild the site yet »

## Context

Three blocks of the site's own copy were editable and the rest was a commit, on
the argument that approved copy changes after a conversation and not an edit.
The webmaster asked for the rest when the Comité's first editor was invited. And
« Publier » changed nothing on the site until the webmaster started a release,
which makes any editing interface look broken.

## Decision

**The headings and paragraphs of the five pages are editable**, in French and
English, one fiche per page. The menu, the buttons, the forms, the bank details
and the legal pages are not. Page structure is not either: there is still no page
builder.

**Publishing in Sanity publishes the site.** A webhook starts `deploy.yml`, and
the Studio has a « Mise en ligne » screen with a button and the state of the last
run.

## Consequences

- **The approved copy can be departed from, page by page.** `src/i18n/ui.ts`
  keeps the approved text, and the site prints it wherever a field is empty. Once
  a page's fiche is published, changing that page's copy in the code changes
  nothing on the site.
- **The copy tests read the approved copy, not what an editor typed.** Nothing
  stops an editor from writing a claim those tests forbid in the code.
- **Sanity holds a GitHub token**, which the project's administrators can reach.
  It is limited to running workflows on this one repository. It cannot change code.
- **« Auto » follows the site.** The webhook asks for the production site once
  `PROD_SITE_URL` is set, and for staging until then. From launch day, « Publier »
  is public within minutes.
- **The state shown in the Studio needs the repository to stay public.** If it
  becomes private the screen says it does not know, and the button still works.
