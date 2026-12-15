/**
 * « Textes des pages » — one fiche per page of the site, French beside English.
 *
 * The fields are not written here: they come from `src/i18n/page-texts.ts`,
 * the same list the site prints from, so a box in these forms always has a
 * place on a page. A fiche opens filled in with the text the site shows today,
 * so that changing one word does not mean typing the paragraph again.
 *
 * An empty field prints the approved copy. Nothing here is required.
 */

import type { Rule } from 'sanity';
import {
  englishLagsBehind,
  fieldsOf,
  type PageTextField,
  type PageWithTexts,
  pagesWithTexts,
  pageTexts,
} from '../../src/i18n/page-texts';

/** `home` is stored as a document of type `pageTextsHome`. */
export const pageTextsType = (page: PageWithTexts): string =>
  `pageTexts${page[0].toUpperCase()}${page.slice(1)}`;

const ROWS: Record<PageTextField['kind'], number> = { line: 2, text: 5, paragraphs: 16, list: 6 };

const formField = (name: string, field: PageTextField) => ({
  name,
  title: field.title,
  type: 'object',
  ...(field.hint ? { description: field.hint } : {}),
  options: { columns: 2 },
  fields: [
    { name: 'fr', title: 'Français', type: 'text', rows: ROWS[field.kind] },
    { name: 'en', title: 'English', type: 'text', rows: ROWS[field.kind] },
  ],
  validation: (rule: Rule) =>
    rule
      .custom((value) =>
        englishLagsBehind(value as { fr?: string; en?: string } | undefined, field.approved)
          ? "Le texte français a changé, mais pas l'anglais. Pensez à le mettre à jour."
          : true,
      )
      .warning(),
});

export const pageTextsTypes = pagesWithTexts.map((page) => ({
  name: pageTextsType(page),
  title: `Textes : ${pageTexts[page].title}`,
  type: 'document',
  initialValue: Object.fromEntries(
    fieldsOf(page).map(([name, { approved }]) => [name, { ...approved }]),
  ),
  fields: fieldsOf(page).map(([name, field]) => formField(name, field)),
  preview: { prepare: () => ({ title: `Textes : ${pageTexts[page].title}` }) },
}));
