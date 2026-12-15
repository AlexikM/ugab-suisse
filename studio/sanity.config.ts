/**
 * The Comité's editing interface, on Sanity.
 *
 * Deliberately small: two kinds of fiche, the texts of the five pages, and
 * « Mise en ligne », the screen that puts the site online. In French. No page builder, no navigation editor, no
 * layout — the boundary `../docs/editorial/README.md` draws, and why. See
 * `../docs/editorial/sanity.md`.
 *
 * The project is named by the environment so that no identifier is committed
 * before the Comité owns the account: `SANITY_STUDIO_PROJECT_ID` and
 * `SANITY_STUDIO_DATASET`, in `studio/.env` or in the shell.
 */

import { frFRLocale } from '@sanity/locale-fr-fr';
import { defineConfig } from 'sanity';
import { structureTool } from 'sanity/structure';
import { pagesWithTexts, pageTexts } from '../src/i18n/page-texts';
import { openVisuals } from './actions/openVisuals';
import { schemaTypes } from './schemaTypes';
import { pageTextsType } from './schemaTypes/pageTexts';
import { SITE_TEXTS_ID } from './schemaTypes/siteTexts';
import { publishSite } from './tools/publishSite';

/** The fiches that exist once each: never created twice, duplicated or deleted. */
const SINGLE = new Set(['siteTexts', ...pagesWithTexts.map(pageTextsType)]);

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
            // One fiche each, opened directly: there is no list to create a
            // second one from. See `schemaTypes/pageTexts.ts` and `siteTexts.ts`.
            S.listItem()
              .title('Textes des pages')
              .id('pageTexts')
              .child(
                S.list()
                  .title('Textes des pages')
                  .items(
                    pagesWithTexts.map((page) =>
                      S.listItem()
                        .title(pageTexts[page].title)
                        .id(page)
                        .child(
                          S.document()
                            .schemaType(pageTextsType(page))
                            .documentId(pageTexts[page].id)
                            .title(pageTexts[page].title),
                        ),
                    ),
                  ),
              ),
            S.listItem()
              .title('Coordonnées, chiffres et montants')
              .id('siteTexts')
              .child(S.document().schemaType('siteTexts').documentId(SITE_TEXTS_ID)),
          ]),
    }),
    frFRLocale(),
  ],

  tools: (tools) => [...tools, publishSite],

  schema: { types: schemaTypes },

  document: {
    // Not offered under « Créer », and neither duplicated nor deleted: the site
    // asks for that one document.
    newDocumentOptions: (options) => options.filter((option) => !SINGLE.has(option.templateId)),
    actions: (actions, { schemaType }) => {
      if (SINGLE.has(schemaType)) {
        return actions.filter(({ action }) => action !== 'duplicate' && action !== 'delete');
      }
      // An event gains « Affiche et visuels », which opens the page the site
      // draws its poster and Instagram pictures on.
      return schemaType === 'event' ? [...actions, openVisuals] : actions;
    },
  },
});
