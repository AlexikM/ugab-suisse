/**
 * The texts of the five pages that the Comité edits in the Studio.
 *
 * **One list, read from both sides.** The Studio draws its forms from it
 * (`studio/schemaTypes/pageTexts.ts`) and the site prints from it
 * (`pageTextsFrom()` in `src/lib/content.ts`), so a field cannot exist on one
 * side only. Adding a text to a page is one entry here, and one place on the
 * page that prints it.
 *
 * `approved` is the copy the Comité signed off, taken from `./ui.ts` and never
 * typed twice. It does two jobs: it is what a fiche opens filled in with, and
 * it is what the site prints wherever a field is left empty.
 *
 * Not here, on purpose: the menu, the buttons, the forms and their messages,
 * the bank details and the legal pages. See
 * `docs/editorial/editable-text-blocks.md`.
 *
 * This file is loaded by the Studio as well as by the site, so it may import
 * nothing that only exists in one of them.
 */

import { actionAreas, type Localised, sponsorshipTiers, suggestedAmounts, ui, values } from './ui';

export interface PageTextField {
  /** What the Comité reads above the field. */
  title: string;
  /** Where it is on the page, or how to type it. */
  hint?: string;
  /**
   * `line` is one line. `text` is one paragraph. `paragraphs` may hold several,
   * separated by a blank line. `list` is one item per line.
   */
  kind: 'line' | 'text' | 'paragraphs' | 'list';
  approved: Required<Localised<string>>;
}

interface PageOfTexts {
  /** The fiche's fixed identifier in Sanity. One fiche per page, never two. */
  id: string;
  title: string;
  fields: Record<string, PageTextField>;
}

type Key = keyof typeof ui.fr & keyof typeof ui.en;

/** Approved copy, from one key or from several that are the paragraphs of one text. */
const copy = (...keys: Key[]): Required<Localised<string>> => ({
  fr: keys.map((key) => ui.fr[key]).join('\n\n'),
  en: keys.map((key) => ui.en[key]).join('\n\n'),
});

const both = (pick: (lang: 'fr' | 'en') => string): Required<Localised<string>> => ({
  fr: pick('fr'),
  en: pick('en'),
});

const PARAGRAPHS = 'Laissez une ligne vide entre deux paragraphes.';

const actionTitle = (index: number): PageTextField => ({
  title: `Axe ${index + 1} : titre`,
  kind: 'line',
  approved: both((lang) => (actionAreas[lang] ?? actionAreas.fr)[index].title),
});

const actionBody = (index: number): PageTextField => ({
  title: `Axe ${index + 1} : texte`,
  kind: 'text',
  approved: both((lang) => (actionAreas[lang] ?? actionAreas.fr)[index].body),
});

const impactOf = (index: number, amount: string): PageTextField => ({
  title: `Ce que permet le don : ${amount}`,
  kind: 'line',
  approved: both((lang) => (suggestedAmounts[lang] ?? suggestedAmounts.fr)[index].impact),
});

const benefitsOf = (index: number, tier: string): PageTextField => ({
  title: `Contreparties : ${tier}`,
  hint: 'Le montant du palier se modifie dans « Coordonnées, chiffres et montants ».',
  kind: 'text',
  approved: both((lang) => (sponsorshipTiers[lang] ?? sponsorshipTiers.fr)[index].benefits),
});

export const pageTexts = {
  home: {
    id: 'textes-accueil',
    title: 'Accueil',
    fields: {
      heroTitle: {
        title: 'Grand titre',
        hint: 'Sur la photo, en haut de la page.',
        kind: 'line',
        approved: copy('home.hero_title'),
      },
      heroLead: {
        title: 'Texte sous le grand titre',
        kind: 'text',
        approved: copy('home.hero_lead'),
      },
      missionTitle: {
        title: 'Notre mission : titre',
        kind: 'line',
        approved: copy('home.mission_title'),
      },
      missionBody: {
        title: 'Notre mission : texte',
        kind: 'text',
        approved: copy('home.mission_body'),
      },
      eventsTitle: {
        title: 'Titre au-dessus des prochains événements',
        kind: 'line',
        approved: copy('home.events_title'),
      },
      donateTeaser: {
        title: 'Appel aux dons',
        kind: 'text',
        approved: copy('home.donate_teaser'),
      },
      sponsorTeaser: {
        title: 'Appel aux partenaires',
        kind: 'text',
        approved: copy('home.sponsor_teaser'),
      },
    },
  },
  about: {
    id: 'textes-a-propos',
    title: 'À propos',
    fields: {
      title: { title: 'Titre de la page', kind: 'line', approved: copy('about.title') },
      intro: {
        title: 'Introduction',
        hint: 'Sert aussi de description dans les moteurs de recherche.',
        kind: 'text',
        approved: copy('about.intro'),
      },
      historyTitle: {
        title: 'Histoire : titre',
        kind: 'line',
        approved: copy('about.history_title'),
      },
      history: {
        title: 'Histoire : texte',
        hint: PARAGRAPHS,
        kind: 'paragraphs',
        approved: copy('about.history_p1', 'about.history_p2', 'about.history_p3'),
      },
      missionTitle: {
        title: 'Mission et valeurs : titre',
        kind: 'line',
        approved: copy('about.mission_title'),
      },
      missionBody: {
        title: 'Mission et valeurs : texte',
        kind: 'text',
        approved: copy('about.mission_body'),
      },
      values: {
        title: 'Valeurs',
        hint: 'Une valeur par ligne.',
        kind: 'list',
        approved: both((lang) => (values[lang] ?? values.fr).join('\n')),
      },
      committeeTitle: {
        title: 'Le Comité Suisse : titre',
        kind: 'line',
        approved: copy('about.committee_title'),
      },
      committee: {
        title: 'Le Comité Suisse : texte',
        hint: PARAGRAPHS,
        kind: 'paragraphs',
        approved: copy('about.committee_p1', 'about.committee_p2'),
      },
      actionsTitle: {
        title: "Axes d'action : titre",
        kind: 'line',
        approved: copy('about.actions_title'),
      },
      action1Title: actionTitle(0),
      action1Body: actionBody(0),
      action2Title: actionTitle(1),
      action2Body: actionBody(1),
      action3Title: actionTitle(2),
      action3Body: actionBody(2),
      action4Title: actionTitle(3),
      action4Body: actionBody(3),
    },
  },
  events: {
    id: 'textes-evenements',
    title: 'Événements',
    fields: {
      title: { title: 'Titre de la page', kind: 'line', approved: copy('events.title') },
      intro: {
        title: 'Introduction',
        hint: 'Sert aussi de description dans les moteurs de recherche.',
        kind: 'text',
        approved: copy('events.intro'),
      },
      upcomingTitle: {
        title: 'Titre des événements à venir',
        kind: 'line',
        approved: copy('events.upcoming_title'),
      },
      empty: {
        title: "Message quand aucun événement n'est annoncé",
        kind: 'text',
        approved: copy('events.empty'),
      },
      pastTitle: {
        title: 'Titre des événements passés',
        kind: 'line',
        approved: copy('events.past_title'),
      },
      pastIntro: {
        title: 'Texte au-dessus des événements passés',
        kind: 'text',
        approved: copy('events.past_intro'),
      },
    },
  },
  donate: {
    id: 'textes-don',
    title: 'Don et parrainage',
    fields: {
      title: { title: 'Titre de la page', kind: 'line', approved: copy('donate.title') },
      lead: {
        title: 'Phrase sous le titre',
        hint: 'Sert aussi de description dans les moteurs de recherche.',
        kind: 'text',
        approved: copy('donate.lead'),
      },
      impact: {
        title: 'Pourquoi donner',
        hint: PARAGRAPHS,
        kind: 'paragraphs',
        approved: copy('donate.impact_p1', 'donate.impact_p2'),
      },
      amount1Impact: impactOf(0, 'CHF 50'),
      amount2Impact: impactOf(1, 'CHF 100'),
      amount3Impact: impactOf(2, 'CHF 250'),
      amount4Impact: impactOf(3, 'CHF 500'),
      amount5Impact: impactOf(4, 'montant libre'),
      transferTitle: {
        title: 'Virement bancaire : titre',
        kind: 'line',
        approved: copy('donate.transfer_title'),
      },
      transferLead: {
        title: 'Virement bancaire : texte',
        kind: 'text',
        approved: copy('donate.transfer_lead'),
      },
      sponsorTitle: {
        title: 'Parrainage : titre',
        kind: 'line',
        approved: copy('sponsor.title'),
      },
      sponsorBody: {
        title: 'Parrainage : texte',
        hint: PARAGRAPHS,
        kind: 'paragraphs',
        approved: copy('sponsor.p1', 'sponsor.p2'),
      },
      packagesTitle: {
        title: 'Titre du tableau des paliers',
        kind: 'line',
        approved: copy('sponsor.packages_title'),
      },
      bronzeBenefits: benefitsOf(0, 'Bronze'),
      silverBenefits: benefitsOf(1, 'Argent'),
      goldBenefits: benefitsOf(2, 'Or'),
      platinumBenefits: benefitsOf(3, 'Platine'),
    },
  },
  contact: {
    id: 'textes-contact',
    title: 'Contact',
    fields: {
      title: { title: 'Titre de la page', kind: 'line', approved: copy('contact.title') },
      lead: {
        title: 'Introduction',
        hint: 'Sert aussi de description dans les moteurs de recherche.',
        kind: 'text',
        approved: copy('contact.lead'),
      },
    },
  },
} as const satisfies Record<string, PageOfTexts>;

export type PageWithTexts = keyof typeof pageTexts;

export type PageTextName<P extends PageWithTexts> = keyof (typeof pageTexts)[P]['fields'] & string;

export const pagesWithTexts = Object.keys(pageTexts) as PageWithTexts[];

/**
 * The fields of a page as plain data, for code that handles every page alike.
 */
export const fieldsOf = (page: PageWithTexts): Array<[string, PageTextField]> =>
  Object.entries(pageTexts[page].fields);

/**
 * True when the French has been rewritten and the English still says what it
 * said before. The Studio warns about it; the site prints both as they are.
 */
export function englishLagsBehind(
  text: { fr?: string; en?: string } | undefined,
  approved: { fr: string; en: string },
): boolean {
  const fr = (text?.fr ?? '').trim();
  const en = (text?.en ?? '').trim();
  return fr !== '' && fr !== approved.fr && (en === '' || en === approved.en);
}
