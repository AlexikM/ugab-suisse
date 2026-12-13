/**
 * Which language a page is really in — `src/i18n/fallback.ts`.
 *
 * The rule the module exists for is that a page is in a language only when
 * *every* string it renders exists in that language, and otherwise it serves
 * French and says so.
 *
 * The site is in French and English (docs/adr/0003-french-and-english-only.md)
 * and English is complete, so no built page can show the rule at work: nothing
 * falls back. That is exactly when a rule stops being held by anything. So it
 * is demonstrated here, by taking a string out of the live English table,
 * asking, and putting it back.
 */

import { describe, expect, it } from 'vitest';

import {
  isTranslated,
  keysFor,
  resolveLanguage,
  type Section,
  translationProgress,
} from '../../src/i18n/fallback';
import { legalLanguages } from '../../src/i18n/legal';
import { languages, translations, type UiKey } from '../../src/i18n/ui';

const SECTIONS: Section[] = ['home', 'about', 'events', 'event', 'donate', 'contact', 'legal'];

/**
 * Take one string out of the English table, ask one question, and give the
 * table back as it was found.
 *
 * `translations.en` is the live table from `src/i18n/ui.ts` and not a copy,
 * which is the point: what is under test is how `fallback.ts` reads the real
 * thing. The string is put back in a `finally`, so a failing assertion cannot
 * leave the next test reading a table with a hole in it.
 */
const withoutEnglish = <T>(key: UiKey, ask: () => T): T => {
  const english = translations.en;
  const asFound = english[key];
  delete english[key];
  try {
    return ask();
  } finally {
    english[key] = asFound;
  }
};

/** The same, for the list of languages the legal text is written in. */
const withoutEnglishLegalText = <T>(ask: () => T): T => {
  const list = legalLanguages as unknown as string[];
  const asFound = [...list];
  list.splice(list.indexOf('en'), 1);
  try {
    return ask();
  } finally {
    list.splice(0, list.length, ...asFound);
  }
};

describe('the languages of the site', () => {
  it('are French and English, and nothing else', () => {
    expect(Object.keys(languages)).toEqual(['fr', 'en']);
  });
});

describe('English', () => {
  it.each(SECTIONS)('is complete on the %s pages, so they are served in it', (section) => {
    expect(translationProgress('en', section).done).toBe(translationProgress('en', section).total);
    expect(resolveLanguage('en', section)).toEqual({
      requested: 'en',
      served: 'en',
      fellBack: false,
    });
  });
});

describe('a page with one string not yet written in English', () => {
  const [homeOnly] = keysFor('home').filter((key) => key.startsWith('home.'));
  const [chrome] = keysFor('home').filter((key) => key.startsWith('nav.'));

  it('serves French and says so, rather than half a page in each language', () => {
    withoutEnglish(homeOnly, () => {
      expect(isTranslated('en', 'home')).toBe(false);
      expect(resolveLanguage('en', 'home')).toEqual({
        requested: 'en',
        served: 'fr',
        fellBack: true,
      });
    });
  });

  it('is the only page that falls back', () => {
    withoutEnglish(homeOnly, () => {
      expect(isTranslated('en', 'contact')).toBe(true);
      expect(isTranslated('en', 'donate')).toBe(true);
    });
  });

  it('is every page, when the string is in the header or the footer', () => {
    withoutEnglish(chrome, () => {
      for (const section of SECTIONS) expect(isTranslated('en', section)).toBe(false);
    });
  });

  it('never applies to French, which is the complete set by definition', () => {
    withoutEnglish(homeOnly, () => {
      expect(resolveLanguage('fr', 'home')).toMatchObject({ served: 'fr', fellBack: false });
    });
  });
});

describe('a legal page in a language the legal text does not exist in', () => {
  it('falls back even though the interface around it is fully translated', () => {
    withoutEnglishLegalText(() => {
      expect(isTranslated('en', 'legal')).toBe(false);
      expect(resolveLanguage('en', 'legal')).toMatchObject({ served: 'fr', fellBack: true });
    });
  });

  it('is the only section that behaves this way', () => {
    withoutEnglishLegalText(() => {
      expect(isTranslated('en', 'home')).toBe(true);
    });
  });
});

describe('the tables these tests borrow', () => {
  it('are given back exactly as they were found', () => {
    const english = { ...translations.en };
    const legal = [...legalLanguages];

    withoutEnglish(keysFor('home')[0], () => undefined);
    withoutEnglishLegalText(() => undefined);

    expect(translations.en).toEqual(english);
    expect([...legalLanguages]).toEqual(legal);
  });
});
