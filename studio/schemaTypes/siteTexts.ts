/**
 * « Coordonnées, chiffres et montants » — the three blocks of the site's own copy the Comité can
 * change without asking anybody.
 *
 * One fiche, not a kind of fiche: `sanity.config.ts` opens the same document
 * every time and offers no way to create a second one. It is not a page
 * builder. Each block has a known place on the site, and the list is the one
 * `docs/editorial/editable-text-blocks.md` argues for — the contact details,
 * the key figures of the home page, the sponsorship amounts — because those
 * are what actually changes between two conversations with the webmaster.
 *
 * Three rules, held by `tests/content/sanity.test.ts` and
 * `tests/content/site-texts.test.ts`:
 *
 *   1. Every field here is read by `src/lib/sanity.ts`.
 *   2. **An empty field is never a hole.** The site prints the approved text
 *      (`src/i18n/ui.ts`, `src/i18n/legal.ts`) wherever a field is left empty,
 *      so this fiche can be published blank, or never published at all.
 *   3. This file imports nothing that runs.
 *
 * LANGUES — French and English, and nothing else: the Comité's decision of
 * 2026-12-13. An English field left empty shows the French text.
 */

import type { Rule } from 'sanity';

/** The fiche's fixed identifier. The site asks for this document and no other. */
export const SITE_TEXTS_ID = 'textes-du-site';

const inBothLanguages = (
  name: string,
  title: string,
  description: { fr: string; en: string },
  frenchRequired = false,
) => ({
  name,
  title,
  type: 'object',
  options: { columns: 2 },
  fields: [
    {
      name: 'fr',
      title: 'Français',
      type: 'string',
      description: description.fr,
      ...(frenchRequired ? { validation: (rule: Rule) => rule.required() } : {}),
    },
    { name: 'en', title: 'English', type: 'string', description: description.en },
  ],
});

const amount = (name: string, title: string, approved: string) =>
  inBothLanguages(name, title, {
    fr: `Tel qu'il doit être affiché. Vide : « ${approved} ».`,
    en: 'Vide : le montant français.',
  });

export const siteTexts = {
  name: 'siteTexts',
  title: 'Coordonnées, chiffres et montants',
  type: 'document',
  groups: [
    { name: 'contact', title: 'Coordonnées', default: true },
    { name: 'figures', title: 'Chiffres clés' },
    { name: 'sponsorship', title: 'Parrainage' },
  ],
  fields: [
    {
      name: 'contact',
      title: 'Coordonnées du Comité',
      type: 'object',
      group: 'contact',
      description:
        'Affichées dans les mentions légales, la politique de confidentialité, la page Accessibilité, la page Contact et le pied de page. Un champ laissé vide affiche « à fournir par le Comité » — jamais une adresse inventée.',
      fields: [
        {
          name: 'postalAddress',
          title: 'Adresse postale',
          type: 'string',
          description:
            'Rue, numéro, code postal et localité, sur une seule ligne. « Genève, Suisse » est déjà affiché en dessous.',
        },
        {
          name: 'email',
          title: 'Adresse e-mail',
          type: 'string',
          description:
            "L'adresse à laquelle un visiteur écrit au Comité. Elle remplace aussi celle du pied de page et de la page Contact.",
          validation: (rule: Rule) => rule.email(),
        },
        {
          name: 'phone',
          title: 'Téléphone',
          type: 'string',
          description: 'Au format international, par exemple +41 22 000 00 00.',
        },
        {
          name: 'registrationNumber',
          title: "Numéro d'identification (IDE)",
          type: 'string',
          description:
            "Par exemple CHE-123.456.789. Laissez vide si l'association n'est pas inscrite au registre.",
        },
      ],
    },
    {
      name: 'keyFigures',
      title: "Chiffres clés de la page d'accueil",
      type: 'array',
      group: 'figures',
      description:
        "Les quatre chiffres sous la photo de la page d'accueil, dans l'ordre affiché. Liste vide : les chiffres approuvés par le Comité (1906, 30+ pays, 5 continents, Genève) restent affichés.",
      of: [
        {
          type: 'object',
          name: 'figure',
          title: 'Chiffre',
          fields: [
            inBothLanguages(
              'value',
              'Chiffre',
              {
                fr: 'Court : « 1906 », « 30+ », « Genève ».',
                en: 'Seulement si le mot change en anglais : « Geneva ».',
              },
              true,
            ),
            inBothLanguages(
              'label',
              'Légende',
              { fr: 'Quelques mots : « Fondée au Caire ».', en: '« Founded in Cairo ».' },
              true,
            ),
          ],
          preview: { select: { title: 'value.fr', subtitle: 'label.fr' } },
        },
      ],
      validation: (rule: Rule) => rule.max(4),
    },
    {
      name: 'sponsorshipAmounts',
      title: 'Montants des paliers de parrainage',
      type: 'object',
      group: 'sponsorship',
      description:
        'La colonne « Montant » du tableau de la page Don. Les contreparties se modifient dans « Textes des pages », « Don et parrainage ».',
      fields: [
        amount('bronze', 'Bronze', "CHF 2'000"),
        amount('silver', 'Argent', "CHF 5'000"),
        amount('gold', 'Or', "CHF 10'000"),
        amount('platinum', 'Platine', 'Sur mesure'),
      ],
    },
  ],
  preview: { prepare: () => ({ title: 'Coordonnées, chiffres et montants' }) },
};
