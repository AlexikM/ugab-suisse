/**
 * A member of the Bureau — one fiche per office.
 *
 * The four offices are fixed by the brief and listed in `src/i18n/ui.ts`; the
 * people holding them change after an election, which is why they are content.
 * Only the office and the name are required: the section publishes without
 * portraits or biographies, and shows initials in the meantime.
 *
 * Like `event.ts`, this file imports nothing that runs.
 */

import type { Rule } from 'sanity';

export const officer = {
  name: 'officer',
  title: 'Membre du Bureau',
  type: 'document',
  fields: [
    {
      name: 'role',
      title: 'Fonction',
      type: 'string',
      description: 'Une seule fiche par fonction. Une fonction vacante : supprimez la fiche.',
      // The values are the four offices in `src/i18n/ui.ts`, and the labels
      // are the words the site itself prints.
      options: {
        list: [
          { title: 'Président(e)', value: 'president' },
          { title: 'Vice-Président(e)', value: 'vice-president' },
          { title: 'Secrétaire Général(e)', value: 'secretaire-general' },
          { title: 'Trésorier(ère)', value: 'tresorier' },
        ],
      },
      validation: (rule: Rule) => rule.required(),
    },
    {
      name: 'name',
      title: 'Nom et prénom',
      type: 'string',
      description: 'Tel que la personne souhaite être nommée publiquement.',
      validation: (rule: Rule) => rule.required(),
    },
    {
      name: 'portrait',
      title: 'Portrait',
      type: 'image',
      description:
        'Facultatif. Sans portrait, les initiales sont affichées — la fiche reste correcte. Photo de face, cadrage serré.',
    },
    {
      name: 'bio',
      title: 'Biographie',
      type: 'object',
      // One field per language — see LANGUES DU SITE in `event.ts`.
      fields: [
        {
          name: 'fr',
          title: 'Français',
          type: 'text',
          rows: 4,
          description: 'Trois ou quatre lignes. Facultatif.',
        },
        {
          name: 'en',
          title: 'English',
          type: 'text',
          rows: 4,
          description:
            'Facultatif. Sans traduction, la version française est affichée aux visiteurs anglophones.',
        },
      ],
    },
  ],
  preview: {
    select: { title: 'name', subtitle: 'role', media: 'portrait' },
  },
};
