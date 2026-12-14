/**
 * The Comité's editing interface, on Sanity.
 *
 * Deliberately small: two kinds of fiche and one fiche of site texts, in
 * French, and the three screens an editor needs to reach them. No page builder, no navigation editor, no
 * layout — the same boundary the Sveltia back-office drew, for the same
 * reason. See `../docs/editorial/sanity.md`.
 *
 * The project is named by the environment so that no identifier is committed
 * before the Comité owns the account: `SANITY_STUDIO_PROJECT_ID` and
 * `SANITY_STUDIO_DATASET`, in `studio/.env` or in the shell.
 */

import { frFRLocale } from '@sanity/locale-fr-fr';
import { defineConfig } from 'sanity';
import { structureTool } from 'sanity/structure';
import { openVisuals } from './actions/openVisuals';
import { schemaTypes } from './schemaTypes';
import { SITE_TEXTS_ID } from './schemaTypes/siteTexts';

export default defineConfig({
  name: 'ugab-suisse',
  title: 'UGAB Comité Suisse',

  projectId: process.env.SANITY_STUDIO_PROJECT_ID ?? '',
  dataset: process.env.SANITY_STUDIO_DATASET ?? 'production',

  plugins: [
    structureTool({
      structure: (S) =>
        S.list()
          .title('Contenu du site')
          .items([
            S.documentTypeListItem('event').title('Événements'),
            S.documentTypeListItem('officer').title('Bureau du Comité'),
            S.divider(),
            // One fiche, opened directly: there is no list to create a second
            // one from. See `schemaTypes/siteTexts.ts`.
            S.listItem()
              .title('Textes du site')
              .id('siteTexts')
              .child(S.document().schemaType('siteTexts').documentId(SITE_TEXTS_ID)),
          ]),
    }),
    frFRLocale(),
  ],

  schema: { types: schemaTypes },

  document: {
    // « Textes du site » is one fiche. It is not offered under « Créer », and
    // it cannot be duplicated or deleted: the site asks for that one document.
    newDocumentOptions: (options) => options.filter((option) => option.templateId !== 'siteTexts'),
    actions: (actions, { schemaType }) => {
      if (schemaType === 'siteTexts') {
        return actions.filter(({ action }) => action !== 'duplicate' && action !== 'delete');
      }
      // An event gains « Affiche et visuels », which opens the page the site
      // draws its poster and Instagram pictures on.
      return schemaType === 'event' ? [...actions, openVisuals] : actions;
    },
  },
});
