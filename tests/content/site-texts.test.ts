/**
 * The site's own copy, with what the Comité wrote laid over it —
 * `siteTextsFrom()` in `src/lib/content.ts`.
 *
 * Three blocks are editable: the contact details, the key figures of the home
 * page, the sponsorship amounts. The promise made to the Comité is that
 * nothing they do to those blocks can leave a hole on a page: whatever is
 * missing prints the copy they approved. Each test here is one way of leaving
 * something missing.
 */

import { describe, expect, it } from 'vitest';

import { committee } from '../../src/i18n/legal';
import { contactEmail, keyFigures, sponsorshipTiers } from '../../src/i18n/ui';
import { createEditorialContent, type SiteTextFields, siteTextsFrom } from '../../src/lib/content';

describe('a fiche the Comité never filled in', () => {
  it.each([
    ['never published', null],
    ['published empty', {}],
    [
      'published with every block opened and nothing typed',
      {
        contact: {},
        keyFigures: [],
        sponsorshipAmounts: {},
      },
    ],
  ] as Array<[string, SiteTextFields | null]>)('prints the approved copy when %s', (_, fields) => {
    const texts = siteTextsFrom(fields, 'fr');

    expect(texts.keyFigures).toEqual(keyFigures.fr);
    expect(texts.sponsorshipTiers).toEqual(sponsorshipTiers.fr);
    expect(texts.publicEmail).toBe(contactEmail);
    expect(texts.contact).toEqual({
      postalAddress: committee.postalAddress,
      email: committee.email,
      phone: committee.phone,
      registrationNumber: committee.registrationNumber,
    });
  });

  it('prints the approved English copy on an English page', () => {
    const texts = siteTextsFrom(null, 'en');
    expect(texts.keyFigures).toEqual(keyFigures.en);
    expect(texts.sponsorshipTiers).toEqual(sponsorshipTiers.en);
  });

  it('is what a storage that cannot hold these blocks gives', async () => {
    const content = createEditorialContent({ events: async () => [], bureau: async () => [] });
    expect((await content.siteTexts()).keyFigures).toEqual(keyFigures.fr);
  });
});

describe('the contact details', () => {
  const contact = {
    postalAddress: ' Rue de la Paix 1, 1202 Genève ',
    email: 'comite@example.org',
    phone: '+41 22 000 00 00',
    registrationNumber: 'CHE-123.456.789',
  };

  it('are the ones the Comité typed, without the spaces around them', () => {
    expect(siteTextsFrom({ contact }, 'fr').contact).toEqual({
      ...contact,
      postalAddress: 'Rue de la Paix 1, 1202 Genève',
    });
  });

  it('put the same address in the footer and on the contact page', () => {
    expect(siteTextsFrom({ contact }, 'fr').publicEmail).toBe('comite@example.org');
  });

  it('stay « à fournir » one by one, for whichever was left empty', () => {
    const texts = siteTextsFrom({ contact: { phone: '+41 22 000 00 00', email: '  ' } }, 'fr');
    expect(texts.contact.phone).toBe('+41 22 000 00 00');
    expect(texts.contact.postalAddress).toBeNull();
    expect(texts.contact.email).toBeNull();
    expect(texts.publicEmail).toBe(contactEmail);
  });

  it.each(['pas une adresse', 'deux@arobases@example.org', 'a@b', '"><script>@x.org'])(
    'ignore « %s » rather than print a link that opens nothing',
    (email) => {
      const texts = siteTextsFrom({ contact: { email } }, 'fr');
      expect(texts.contact.email).toBeNull();
      expect(texts.publicEmail).toBe(contactEmail);
    },
  );
});

describe('the key figures', () => {
  const figures = [
    { value: { fr: '120', en: '120' }, label: { fr: 'ans', en: 'years' } },
    { value: { fr: 'Genève', en: 'Geneva' }, label: { fr: 'siège' } },
  ];

  it("replace the approved list with the Comité's, in its order", () => {
    expect(siteTextsFrom({ keyFigures: figures }, 'fr').keyFigures).toEqual([
      { value: '120', label: 'ans' },
      { value: 'Genève', label: 'siège' },
    ]);
  });

  it('read in English where English was written, and in French where it was not', () => {
    expect(siteTextsFrom({ keyFigures: figures }, 'en').keyFigures).toEqual([
      { value: '120', label: 'years' },
      { value: 'Geneva', label: 'siège' },
    ]);
  });

  it('read in French on a page in a language the blocks are not written in', () => {
    expect(siteTextsFrom({ keyFigures: figures }, 'hy').keyFigures[0]).toEqual({
      value: '120',
      label: 'ans',
    });
  });

  it('leave out a figure with no number or no caption in French', () => {
    const texts = siteTextsFrom(
      {
        keyFigures: [
          { value: { fr: '120' } },
          { label: { fr: 'ans' } },
          { value: { en: '5' }, label: { en: 'continents' } },
          { value: { fr: '30+' }, label: { fr: 'pays' } },
        ],
      },
      'en',
    );
    expect(texts.keyFigures).toEqual([{ value: '30+', label: 'pays' }]);
  });

  it('fall back to the approved list when no figure is complete', () => {
    const texts = siteTextsFrom({ keyFigures: [{ value: { fr: '120' } }, {}] }, 'fr');
    expect(texts.keyFigures).toEqual(keyFigures.fr);
  });
});

describe('the sponsorship amounts', () => {
  it('change the amount and nothing else about a tier', () => {
    const texts = siteTextsFrom({ sponsorshipAmounts: { silver: { fr: "CHF 6'000" } } }, 'fr');

    expect(texts.sponsorshipTiers[1]).toEqual({ ...sponsorshipTiers.fr[1], amount: "CHF 6'000" });
    expect(texts.sponsorshipTiers.map((tier) => tier.name)).toEqual(
      sponsorshipTiers.fr.map((tier) => tier.name),
    );
  });

  it('leave every tier the Comité did not touch at its approved amount', () => {
    const texts = siteTextsFrom({ sponsorshipAmounts: { silver: { fr: "CHF 6'000" } } }, 'fr');
    expect(texts.sponsorshipTiers.filter((_, index) => index !== 1)).toEqual(
      sponsorshipTiers.fr.filter((_, index) => index !== 1),
    );
  });

  it('show the French amount in English when no English one was written', () => {
    const fields = { sponsorshipAmounts: { platinum: { fr: 'Dès CHF 25’000' } } };
    const [, , , platinum] = siteTextsFrom(fields, 'en').sponsorshipTiers;

    expect(platinum.amount).toBe('Dès CHF 25’000');
    expect(platinum.name).toBe('Platinum');
  });

  it('show the English amount on an English page when there is one', () => {
    const fields = {
      sponsorshipAmounts: { platinum: { fr: 'Dès CHF 25’000', en: 'From CHF 25,000' } },
    };
    expect(siteTextsFrom(fields, 'en').sponsorshipTiers[3].amount).toBe('From CHF 25,000');
    expect(siteTextsFrom(fields, 'fr').sponsorshipTiers[3].amount).toBe('Dès CHF 25’000');
  });

  it('keep the approved English amount over a blank French one', () => {
    const fields = { sponsorshipAmounts: { platinum: { fr: '   ' } } };
    expect(siteTextsFrom(fields, 'en').sponsorshipTiers[3].amount).toBe('Bespoke');
  });
});
