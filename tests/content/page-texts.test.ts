/**
 * The texts of the pages, with what the Comité wrote laid over them —
 * `src/i18n/page-texts.ts` and `pageTextsFrom()` in `src/lib/content.ts`.
 *
 * Two promises. A fiche nobody has touched changes nothing on the site. And
 * nothing an editor does to one can leave a hole, or put French on an English
 * page.
 */

import { describe, expect, it } from 'vitest';

import { englishLagsBehind, fieldsOf, pagesWithTexts, pageTexts } from '../../src/i18n/page-texts';
import { ui } from '../../src/i18n/ui';
import { createEditorialContent, lines, pageTextsFrom, paragraphs } from '../../src/lib/content';

describe('the list of editable texts', () => {
  it('has an approved text in both languages for every field', () => {
    for (const page of pagesWithTexts) {
      for (const [name, { approved }] of fieldsOf(page)) {
        expect(approved.fr.trim(), `${page}.${name} in French`).not.toBe('');
        expect(approved.en.trim(), `${page}.${name} in English`).not.toBe('');
      }
    }
  });

  it('gives each page its own fiche', () => {
    const ids = pagesWithTexts.map((page) => pageTexts[page].id);
    expect(new Set(ids).size).toBe(ids.length);
    // A dot in an identifier makes a Sanity document private.
    for (const id of ids) expect(id).not.toContain('.');
  });
});

describe('a page whose fiche says nothing', () => {
  it.each([null, undefined, {}, { heroTitle: {} }, { heroTitle: { fr: '  ', en: '\n' } }])(
    'prints the approved copy (%j)',
    (fields) => {
      expect(pageTextsFrom('home', fields, 'fr').heroTitle).toBe(ui.fr['home.hero_title']);
      expect(pageTextsFrom('home', fields, 'en').heroTitle).toBe(ui.en['home.hero_title']);
    },
  );

  it('is what a storage that cannot hold these texts gives', async () => {
    const content = createEditorialContent({ events: async () => [], bureau: async () => [] });
    expect((await content.pageTexts('contact')).title).toBe(ui.fr['contact.title']);
  });

  it('keeps the approved paragraphs apart', () => {
    expect(paragraphs(pageTextsFrom('about', null, 'fr').history)).toEqual([
      ui.fr['about.history_p1'],
      ui.fr['about.history_p2'],
      ui.fr['about.history_p3'],
    ]);
  });
});

describe('a text the Comité rewrote', () => {
  it('is printed without the spaces around it, and leaves the others alone', () => {
    const texts = pageTextsFrom('home', { heroTitle: { fr: ' Nouveau titre ' } }, 'fr');
    expect(texts.heroTitle).toBe('Nouveau titre');
    expect(texts.heroLead).toBe(ui.fr['home.hero_lead']);
  });

  it('in French only never reaches the English page', () => {
    const texts = pageTextsFrom('home', { heroTitle: { fr: 'Nouveau titre' } }, 'en');
    expect(texts.heroTitle).toBe(ui.en['home.hero_title']);
  });

  it('as a list is one item per line', () => {
    expect(lines('Solidarité\n\n  Transmission \n')).toEqual(['Solidarité', 'Transmission']);
  });
});

describe('the reminder about the English', () => {
  const approved = { fr: 'Ancien', en: 'Old' };

  it.each([
    ['the French changed and the English did not', { fr: 'Nouveau', en: 'Old' }, true],
    ['the French changed and the English is empty', { fr: 'Nouveau' }, true],
    ['both changed', { fr: 'Nouveau', en: 'New' }, false],
    ['nothing changed', { fr: 'Ancien', en: 'Old' }, false],
    ['only the English changed', { fr: 'Ancien', en: 'New' }, false],
    ['the field is empty', undefined, false],
  ])('when %s: %s', (_, text, expected) => {
    expect(englishLagsBehind(text, approved)).toBe(expected);
  });
});
