import { defineCollection, z } from 'astro:content';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { glob } from 'astro/loaders';

import { bureauRoles } from './i18n/ui';
import { sanityLoader } from './lib/sanity';

// Where the Markdown entries live, for a build that is not reading Sanity.
// Tests point this at a fixture directory so they can build a site containing a
// deliberately broken or deliberately incomplete entry without writing into
// src/content. Nothing else sets it.
const contentDir = process.env.UGAB_CONTENT_DIR ?? './src/content';

/**
 * Where the content is read from. Set to `sanity`, it is what the Comité has
 * published in Sanity, where an editor signs in with an email address — the
 * only editing interface there is, and what every release is built from. See
 * `docs/editorial/sanity.md`.
 *
 * Unset, it is the Markdown files under `src/content/` (or `UGAB_CONTENT_DIR`).
 * No editor writes those any more: the interface at `/admin/` that did was
 * removed on 2026-12-14. They are what the test suite builds from, fixture by
 * fixture, and what a build with nothing configured falls back to — a fresh
 * clone, a pull request, the GitHub Pages preview — so that none of them needs
 * an account or a network. Nothing below this line differs between the two:
 * same schema, same refusals, same pages.
 */
const fromSanity = process.env.UGAB_EDITORIAL_SOURCE === 'sanity';

/**
 * Where a fiche's photograph actually lives: the file is under
 * `public/uploads/`, and the fiche carries `/uploads/…`. The Sanity loader
 * copies each photograph the Comité uploaded into `public/uploads/sanity/`
 * while the site is built; a Markdown entry names a file somebody put there by
 * hand. `withBase()` prefixes the base path at render time, and nothing else
 * touches either value.
 *
 * This is deliberately not read from the content directory. A fixture supplies
 * entries, never photographs; the folder is the same one in every build.
 */
const publicDir = new URL('../public/', import.meta.url);

/**
 * Whether a fiche points at a photograph that is not there.
 *
 * Read from Sanity this should not happen: the loader copies every photograph
 * a fiche names before the entry is checked, and fails the build itself if a
 * copy fails. It is reached by a Markdown entry naming a file that was never
 * put under `public/uploads/`, or was deleted afterwards — and what a visitor
 * then gets is a broken image on a real announcement, which nothing else in the
 * build would notice. The entry is valid, the page renders, the picture is a
 * grey box.
 *
 * The cost of catching it here is that the whole site stops building over a
 * missing photograph, which is heavier than the defect. It is the trade this
 * repository already makes for `demo` and for reversed dates: an entry that
 * would embarrass the Comité in public fails before it reaches the public, and
 * the message says what to do about it.
 *
 * Only paths served by this site are checked. Anything else is somebody else's
 * file, and this build cannot say whether it exists.
 */
function photographIsMissing(reference: string): boolean {
  if (!reference.startsWith('/')) return false;
  return !existsSync(fileURLToPath(new URL(reference.slice(1), publicDir)));
}

/** Addressed to whoever has to fix it, which is an editor and not a developer. */
const missingPhotograph = (reference: string): string =>
  `La photo « ${reference} » ne se trouve pas dans public${reference}. Elle a ` +
  'probablement été supprimée de la médiathèque après avoir été choisie. ' +
  'Renvoyez-la, ou retirez-la de la fiche : une fiche qui désigne une photo ' +
  'absente publie une image cassée.';

const events = defineCollection({
  loader: fromSanity
    ? sanityLoader('event')
    : glob({ pattern: '**/*.md', base: `${contentDir}/events` }),
  schema: z
    .object({
      title: z.string(),
      lang: z.enum(['fr', 'en']).default('fr'),
      date: z.coerce.date(),
      /**
       * The last moment of an event that runs for more than one day: a weekend
       * festival is one entry with two dates. Whether an event is past is
       * measured from here, so an entry without one is a single occasion whose
       * start is the only moment there is.
       */
      endDate: z.coerce.date().optional(),
      location: z.string(),
      address: z.string().optional(),
      cover: z.string().optional(),
      gallery: z.array(z.string()).optional(),
      excerpt: z.string(),

      // The fiche événement the brief specifies. All optional: the Comité
      // publishes an event as soon as the date and the venue are settled, and
      // fills the rest in later.
      /** Déroulé, intervenants, dress code, informations pratiques. */
      programme: z.string().optional(),
      /** Free text, as the brief writes it: "CHF 150 / pers. — CHF 250 / couple". */
      pricing: z.string().optional(),
      /**
       * An override, and only an override.
       *
       * There is no `capacity` beside this any more, and its removal is the
       * reason this comment is long. The quota belongs to the ticketing
       * provider (PRD 6), which is the only system that can know it; a number
       * held here as well would be a second truth, drifting from the first the
       * moment ten seats are added to a room.
       *
       * A fiche written before that decision may still carry `capacity:` in its
       * frontmatter. It is ignored rather than refused: an editor's old entry
       * must not take the site down over a field nobody reads.
       *
       * So this flag is for an event that is *not* sold through the provider,
       * and as an answer the Comité can give immediately without waiting for
       * anything. Ticked out of habit on an event that is selling, it hides a
       * working booking widget and nothing on the site says so — which is why
       * the field help in the Studio says it in as many words.
       */
      soldOut: z.boolean().default(false),
      /** Where a visitor buys a ticket, when the Comité has only a plain link. */
      ticketUrl: z.string().url().optional(),
      /**
       * The provider's shop identifier, pasted from its interface after the
       * till has been created there. The booking widget is built from it and
       * mounted on the page, so the event reports the availability the provider
       * actually holds instead of a guess frozen at build time.
       *
       * Deliberately not a URL, and deliberately separate from `ticketUrl`. Not
       * a URL because exactly one line in the codebase should know what a
       * provider's address looks like — PRD 6 keeps a fallback provider and says
       * switching costs a different pasted identifier. Separate from `ticketUrl`
       * because the choice is the Comité's, per event: embed where live
       * availability matters, plain link where they would rather not load a
       * third-party frame onto an announcement.
       */
      ticketShopId: z.string().optional(),

      draft: z.boolean().default(false),
      // Marks an entry as invented. The build refuses to publish it — see below.
      demo: z.boolean().default(false),
    })
    .superRefine((event, ctx) => {
      if (event.endDate && event.endDate.valueOf() < event.date.valueOf()) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['endDate'],
          message:
            'La date de fin est antérieure à la date de début. Un événement est ' +
            'considéré comme passé à partir de sa date de fin : celui-ci quitterait ' +
            'la page Événements avant même d’avoir eu lieu, et personne ne le ' +
            'verrait. Corrigez l’une des deux dates.',
        });
      }

      if (event.cover && photographIsMissing(event.cover)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['cover'],
          message: missingPhotograph(event.cover),
        });
      }

      event.gallery?.forEach((image, index) => {
        if (photographIsMissing(image)) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ['gallery', index],
            message: missingPhotograph(image),
          });
        }
      });

      if (event.demo) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['demo'],
          message:
            'Cette fiche est marquée comme contenu de démonstration et ne peut ' +
            'pas être publiée. Le Comité n’annonce que des événements réels : ' +
            'supprimez la fiche, ou sortez-la de src/content/events.',
        });
      }
    }),
});

/**
 * Bureau du Comité — one entry per officer. The four offices are fixed by the
 * brief; the people holding them change after an election, which is why they
 * are content and not page markup.
 *
 * Everything but the role and the name is optional: the Comité owes portraits
 * and biographies (#9) and the section publishes without them.
 */
const bureau = defineCollection({
  loader: fromSanity
    ? sanityLoader('officer')
    : glob({ pattern: '**/*.md', base: `${contentDir}/bureau` }),
  schema: z
    .object({
      role: z.enum(bureauRoles),
      name: z.string(),
      portrait: z.string().optional(),
      bio: z
        .object({
          fr: z.string().optional(),
          en: z.string().optional(),
        })
        .optional(),
    })
    .superRefine((officer, ctx) => {
      // Same failure as an event's cover, same answer. An officer without a
      // portrait is expected — the Comité still owes them (#9) — and renders as
      // initials. An officer *with* a portrait that is not there renders as a
      // broken image on the page that introduces the Bureau by name.
      if (officer.portrait && photographIsMissing(officer.portrait)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['portrait'],
          message: missingPhotograph(officer.portrait),
        });
      }
    }),
});

/** A line of text the Comité writes in French and, if it wishes, in English. */
const inBothLanguages = z.object({ fr: z.string().optional(), en: z.string().optional() });

/**
 * Textes du site — the three blocks of the site's own copy an editor can
 * change: the contact details, the key figures, the sponsorship amounts. See
 * `docs/editorial/editable-text-blocks.md` for why these and no others.
 *
 * **Everything is optional, at every depth, on purpose.** Nothing an editor can
 * leave empty, or half typed, may stop the site from building: the approved
 * copy in `src/i18n/` is printed wherever a field is missing, and that decision
 * is `siteTexts()` in `src/lib/content.ts`, not this schema.
 *
 * Only the Studio fills it. Read from `src/content/`, the collection has no
 * entry and the site prints the approved copy throughout.
 */
const textes = defineCollection({
  loader: fromSanity ? sanityLoader('siteTexts') : async () => [],
  schema: z.object({
    contact: z
      .object({
        postalAddress: z.string().optional(),
        email: z.string().optional(),
        phone: z.string().optional(),
        registrationNumber: z.string().optional(),
      })
      .optional(),
    keyFigures: z
      .array(z.object({ value: inBothLanguages.optional(), label: inBothLanguages.optional() }))
      .optional(),
    sponsorshipAmounts: z
      .object({
        bronze: inBothLanguages.optional(),
        silver: inBothLanguages.optional(),
        gold: inBothLanguages.optional(),
        platinum: inBothLanguages.optional(),
      })
      .optional(),
  }),
});

/**
 * Textes des pages — one entry per page, one `{ fr, en }` per text. Which texts
 * exist is `src/i18n/page-texts.ts`; a name that list does not know is carried
 * and never printed. As with `textes`, nothing typed or left empty here can
 * stop the site from building.
 */
const pages = defineCollection({
  loader: fromSanity ? sanityLoader('pageTexts') : async () => [],
  schema: z.record(z.string(), inBothLanguages.catch({})),
});

export const collections = { events, bureau, textes, pages };
