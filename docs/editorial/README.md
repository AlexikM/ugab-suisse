# docs/editorial/

Engineering notes about the Comité's editing interface: what an editor can
change, how an announcement gets published, and how the site reads what was
written.

The interface is Sanity's Studio, at `https://ugab-suisse.sanity.studio`
(decided 2026-12-13,
[ADR-0004](../adr/0004-the-comite-edits-in-sanity.md)). The git-backed editor
the site used to serve at `/admin/` was removed on 2026-12-14; nothing is
published there any more, and a test holds that.

Anything the committee reads is in French, in
[`../comite/`](../comite/) — [publier un
événement](../comite/publier-un-evenement.md), [mettre à jour le
Bureau](../comite/mettre-a-jour-le-bureau.md). These pages are for whoever
maintains the site.

| Path | What it is |
| --- | --- |
| `publication.md` | Draft → review → publish: the three states, what decides them, and what is still missing |
| `sanity.md` | The editing interface and the reader: what the Comité signs in to, how the build reads it, the environment, the tests, and what is not done |
| `editable-text-blocks.md` | Which parts of the site's own copy are editable, why those three, and why not the rest |

## What is editable, and what is deliberately not

The editing interface is the Studio in `studio/`, whose forms are the three
files under `studio/schemaTypes/`. It offers two kinds of fiche —
**Événements** and **Bureau du Comité** — and one fiche of site texts,
**Textes du site**, and nothing else.

**Not editable: page structure, navigation, layout, colours, or the site's own
copy.** This is a decision, not a missing feature. Two reasons:

1. A page builder is how a well-meaning volunteer breaks the design the night
   before a gala. The committee has no maintenance budget and no designer on
   call; the recovery cost of that afternoon is the whole argument.
2. Two of the three legal pages are statements the association is answerable
   for, and the site copy is the text the committee formally approved. Making
   those editable is a decision about liability, not a configuration change.

The site's own copy lives in `src/i18n/`. Three blocks of it — the contact
details, the key figures, the sponsorship amounts — can be overridden from
« Textes du site », with the approved copy printed wherever a field is left
empty. Why those three and no others is
[`editable-text-blocks.md`](editable-text-blocks.md).

**This has to be said to the committee out loud.** PRD 4 records it as the real
risk in the whole workstream: a committee told they are getting "a WordPress
back-office" expects to add pages and install plugins. They are getting
something better suited to their situation and narrower than that phrase
implies. One sentence during onboarding costs nothing; discovering it after
launch costs the relationship.

## The rule that keeps the interface honest

Every field in a Studio form must be read by the site: asked for by the query
in `src/lib/sanity.ts`, and accepted by the schema in `src/content.config.ts`. A
field the form offers and the query does not ask for is a box the Comité fills
in for nothing. A field required by the schema but optional in the form fails
the build after the editor has gone home. When one changes, the other changes
in the same commit.

The first half is held by a test: `tests/content/sanity.test.ts` loads the
Studio's forms and compares them, field by field, with what the site reads —
for the site texts at every depth, and all the way to what a page prints.
