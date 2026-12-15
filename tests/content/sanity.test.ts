/**
 * Editorial content read from Sanity — `src/lib/sanity.ts`.
 *
 * These are the rules applied between what Sanity returns and what the content
 * collections are given: which document stands for an entry when a draft sits
 * beside a published one, what becomes of a field an editor left empty, what an
 * editor's text may and may not turn into, and where a photograph ends up. They
 * run against fabricated answers rather than against Sanity, so they need no
 * account and say exactly which rule broke.
 *
 * Whether a *build* fed this way produces the pages is a different question,
 * asked of a real build in `sanity-build.test.mjs`.
 */

import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';

import { pagesWithTexts, pageTexts } from '../../src/i18n/page-texts';
import type { PageTextFields } from '../../src/lib/content';
import {
  BUREAU_QUERY,
  copyPhotographs,
  EVENTS_QUERY,
  PAGE_TEXTS_QUERY,
  photographReference,
  portableTextToHtml,
  queryDocuments,
  resolveDrafts,
  type SanityDocument,
  SITE_TEXTS_ID,
  SITE_TEXTS_QUERY,
  sanitySettings,
  toEventEntry,
  toOfficerEntry,
  toPageTextsEntry,
  toSiteTextsEntry,
} from '../../src/lib/sanity';

const PHOTO = {
  url: 'https://cdn.sanity.io/images/abc/production/photo.jpg',
  extension: 'jpg',
  sha1hash: '0123abcd',
};

const settings = (env: Record<string, string> = {}) =>
  sanitySettings({ SANITY_PROJECT_ID: 'abc123', ...env });

describe('the settings a build is given', () => {
  it('refuses to read from Sanity without knowing which project', () => {
    expect(() => sanitySettings({})).toThrow(/SANITY_PROJECT_ID/);
  });

  it('refuses to promise drafts it has no token to read', () => {
    expect(() => settings({ UGAB_SHOW_DRAFTS: '1' })).toThrow(/SANITY_READ_TOKEN/);
  });

  it('reads the production dataset of the named project unless told otherwise', () => {
    expect(settings()).toMatchObject({
      dataset: 'production',
      includeDrafts: false,
      token: null,
      apiUrl: 'https://abc123.api.sanity.io',
    });
  });

  it('shows drafts only when asked to, even with a token in hand', () => {
    expect(settings({ SANITY_READ_TOKEN: 'secret' }).includeDrafts).toBe(false);
    expect(settings({ SANITY_READ_TOKEN: 'secret', UGAB_SHOW_DRAFTS: '1' }).includeDrafts).toBe(
      true,
    );
  });
});

describe('a draft beside a published fiche', () => {
  const docs: SanityDocument[] = [
    { _id: 'gala', title: 'Gala' },
    { _id: 'drafts.gala', title: 'Gala, corrigé' },
    { _id: 'drafts.concert', title: 'Concert' },
    { _id: 'versions.r1.gala', title: 'Gala, version planifiée' },
  ];

  it('is invisible to a production build', () => {
    expect(resolveDrafts(docs, false)).toEqual([
      { doc: { _id: 'gala', title: 'Gala' }, draft: false },
    ]);
  });

  it('replaces the published text on staging, without becoming a draft', () => {
    const gala = resolveDrafts(docs, true).find(({ doc }) => doc._id === 'gala');
    expect(gala).toEqual({ doc: { _id: 'gala', title: 'Gala, corrigé' }, draft: false });
  });

  it('is a draft on staging when it has never been published', () => {
    const concert = resolveDrafts(docs, true).find(({ doc }) => doc._id === 'concert');
    expect(concert).toEqual({ doc: { _id: 'concert', title: 'Concert' }, draft: true });
  });

  it('never lets a version from a scheduled release through', () => {
    const ids = resolveDrafts(docs, true).map(({ doc }) => doc._id);
    expect(ids.sort()).toEqual(['concert', 'gala']);
  });
});

describe('an event as the collection receives it', () => {
  const doc: SanityDocument = {
    _id: 'a1b2',
    slug: '2026-gala',
    title: 'Gala',
    lang: 'fr',
    date: '2026-11-21T18:00:00Z',
    endDate: null,
    location: 'Genève',
    address: '   ',
    excerpt: 'Une soirée.',
    programme: null,
    pricing: null,
    soldOut: false,
    ticketUrl: null,
    ticketShopId: null,
    body: null,
    cover: PHOTO,
    gallery: null,
  };

  it('is addressed by the slug the editor generated', () => {
    expect(toEventEntry({ doc, draft: false }).id).toBe('2026-gala');
  });

  it('leaves out every field the editor left empty, rather than sending null', () => {
    const { data } = toEventEntry({ doc, draft: false });
    expect(data).toEqual({
      title: 'Gala',
      lang: 'fr',
      date: '2026-11-21T18:00:00Z',
      location: 'Genève',
      excerpt: 'Une soirée.',
      soldOut: false,
      cover: '/uploads/sanity/0123abcd.jpg',
      draft: false,
    });
  });

  it('carries the draft state Sanity gave it', () => {
    expect(toEventEntry({ doc, draft: true }).data.draft).toBe(true);
  });

  it('points every photograph of the gallery at its copy in the site', () => {
    const { data } = toEventEntry({
      doc: { ...doc, gallery: [PHOTO, null, { ...PHOTO, sha1hash: 'ffff' }] },
      draft: false,
    });
    expect(data.gallery).toEqual(['/uploads/sanity/0123abcd.jpg', '/uploads/sanity/ffff.jpg']);
  });

  it('refuses a photograph whose name could leave the uploads folder', () => {
    const { data } = toEventEntry({
      doc: { ...doc, cover: { ...PHOTO, extension: 'jpg/../../x' } },
      draft: false,
    });
    expect(data.cover).toBeUndefined();
  });
});

describe('an officer as the collection receives it', () => {
  it('is addressed by the office, with empty biographies left out', () => {
    const entry = toOfficerEntry({
      doc: {
        _id: 'x9',
        role: 'president',
        name: 'Jean Dupont',
        portrait: null,
        bio: { fr: 'Élu en 2026.', en: '' },
      },
      draft: false,
    });
    expect(entry.id).toBe('president');
    expect(entry.data).toEqual({
      role: 'president',
      name: 'Jean Dupont',
      bio: { fr: 'Élu en 2026.' },
    });
  });
});

describe('the site texts as the collection receives them', () => {
  const doc: SanityDocument = {
    _id: SITE_TEXTS_ID,
    contact: {
      postalAddress: ' Rue de la Paix 1 ',
      email: null,
      phone: '',
      registrationNumber: null,
    },
    keyFigures: [
      { _key: 'k1', _type: 'figure', value: { fr: '120', en: null }, label: { fr: 'ans', en: '' } },
      { _key: 'k2', _type: 'figure', value: null, label: null },
    ],
    sponsorshipAmounts: { bronze: { fr: null, en: null }, silver: { fr: "CHF 6'000", en: null } },
  };

  it('carry what the editor wrote and nothing an editor left empty, at any depth', () => {
    expect(toSiteTextsEntry({ doc, draft: false }).data).toEqual({
      contact: { postalAddress: 'Rue de la Paix 1' },
      keyFigures: [{ value: { fr: '120' }, label: { fr: 'ans' } }],
      sponsorshipAmounts: { silver: { fr: "CHF 6'000" } },
    });
  });

  it('are an empty entry, not a refused one, when the fiche was published blank', () => {
    const blank = { _id: SITE_TEXTS_ID, contact: null, keyFigures: null, sponsorshipAmounts: null };
    expect(toSiteTextsEntry({ doc: blank, draft: false })).toEqual({
      id: SITE_TEXTS_ID,
      data: {},
      html: '',
    });
  });

  it('are asked for by the one identifier the Studio opens', async () => {
    const studio = await import(
      /* @vite-ignore */ path.resolve(import.meta.dirname, '../../studio/schemaTypes/siteTexts.ts')
    );
    expect(studio.SITE_TEXTS_ID).toBe(SITE_TEXTS_ID);
    expect(SITE_TEXTS_QUERY).toContain(`"${SITE_TEXTS_ID}"`);
    expect(SITE_TEXTS_QUERY).toContain(`"drafts.${SITE_TEXTS_ID}"`);
  });
});

describe("an editor's presentation text", () => {
  const span = (text: string, marks: string[] = []) => ({ _type: 'span', text, marks });
  const block = (children: unknown[], extra: Record<string, unknown> = {}) => ({
    _type: 'block',
    style: 'normal',
    children,
    markDefs: [],
    ...extra,
  });

  it('is text and never markup', () => {
    expect(portableTextToHtml([block([span('<script>alert(1)</script> & co')])])).toBe(
      '<p>&lt;script&gt;alert(1)&lt;/script&gt; &amp; co</p>',
    );
  });

  it('keeps bold, italic, headings and quotations', () => {
    const html = portableTextToHtml([
      block([span('Au programme')], { style: 'h3' }),
      block([span('Un '), span('grand', ['strong']), span(' soir', ['em'])]),
      block([span('Bravo.')], { style: 'blockquote' }),
    ]);
    expect(html).toBe(
      '<h3>Au programme</h3>\n<p>Un <strong>grand</strong><em> soir</em></p>\n' +
        '<blockquote><p>Bravo.</p></blockquote>',
    );
  });

  it('groups consecutive list items into one list of the right kind', () => {
    const html = portableTextToHtml([
      block([span('Dîner')], { listItem: 'bullet' }),
      block([span('Concert')], { listItem: 'bullet' }),
      block([span('Premier')], { listItem: 'number' }),
      block([span('Fin.')]),
    ]);
    expect(html).toBe(
      '<ul>\n<li>Dîner</li>\n<li>Concert</li>\n</ul>\n<ol>\n<li>Premier</li>\n</ol>\n<p>Fin.</p>',
    );
  });

  it('keeps a link to a web page and drops one that would run a script', () => {
    const linked = (href: string) =>
      portableTextToHtml([
        block([span('ici', ['k1'])], { markDefs: [{ _key: 'k1', _type: 'link', href }] }),
      ]);
    expect(linked('https://example.org/a?b=1&c=2')).toBe(
      '<p><a href="https://example.org/a?b=1&amp;c=2">ici</a></p>',
    );
    expect(linked('javascript:alert(1)')).toBe('<p>ici</p>');
  });

  it('is empty when the editor wrote nothing', () => {
    expect(portableTextToHtml(null)).toBe('');
    expect(portableTextToHtml([block([span('  ')])])).toBe('');
  });
});

describe('the request made to Sanity', () => {
  const answering = (body: unknown, status = 200) => {
    const calls: Array<{ url: URL; headers: Record<string, string> }> = [];
    const request = (async (url: URL, init?: RequestInit) => {
      calls.push({ url: new URL(url), headers: (init?.headers ?? {}) as Record<string, string> });
      return new Response(JSON.stringify(body), { status });
    }) as unknown as typeof fetch;
    return { calls, request };
  };

  it('asks anonymously for what is published', async () => {
    const { calls, request } = answering({ result: [{ _id: 'gala' }] });
    const docs = await queryDocuments(EVENTS_QUERY, settings(), request);

    expect(docs).toEqual([{ _id: 'gala' }]);
    expect(calls[0].url.origin + calls[0].url.pathname).toBe(
      'https://abc123.api.sanity.io/v2025-02-19/data/query/production',
    );
    expect(calls[0].url.searchParams.get('perspective')).toBe('published');
    expect(calls[0].url.searchParams.get('query')).toBe(EVENTS_QUERY);
    expect(calls[0].headers).toEqual({});
  });

  it('presents its token and asks for drafts too on a staging build', async () => {
    const { calls, request } = answering({ result: [] });
    await queryDocuments(
      BUREAU_QUERY,
      settings({ SANITY_READ_TOKEN: 'secret', UGAB_SHOW_DRAFTS: '1' }),
      request,
    );

    expect(calls[0].url.searchParams.get('perspective')).toBe('raw');
    expect(calls[0].headers).toEqual({ Authorization: 'Bearer secret' });
  });

  it('stops the build when Sanity refuses, instead of publishing an empty site', async () => {
    const { request } = answering({ error: 'nope' }, 401);
    await expect(queryDocuments(EVENTS_QUERY, settings(), request)).rejects.toThrow(/401/);
  });
});

describe('a photograph copied into the site', () => {
  let dir: string | undefined;
  afterEach(() => {
    if (dir) rmSync(dir, { recursive: true, force: true });
    dir = undefined;
  });

  const serving = (status = 200) => {
    const urls: string[] = [];
    const request = (async (url: string) => {
      urls.push(String(url));
      return new Response('image bytes', { status });
    }) as unknown as typeof fetch;
    return { urls, request };
  };

  it('lands where the fiche says it is, at a size the site can use', async () => {
    dir = mkdtempSync(path.join(tmpdir(), 'ugab-sanity-'));
    const { urls, request } = serving();
    await copyPhotographs([PHOTO], request, dir);

    expect(urls).toEqual([`${PHOTO.url}?w=2000&fit=max`]);
    expect(readFileSync(path.join(dir, photographReference(PHOTO)), 'utf8')).toBe('image bytes');
  });

  it('is not downloaded a second time', async () => {
    dir = mkdtempSync(path.join(tmpdir(), 'ugab-sanity-'));
    const { urls, request } = serving();
    await copyPhotographs([PHOTO], request, dir);
    await copyPhotographs([PHOTO], request, dir);

    expect(urls).toHaveLength(1);
  });

  it('stops the build when it cannot be fetched, and leaves no file behind', async () => {
    dir = mkdtempSync(path.join(tmpdir(), 'ugab-sanity-'));
    const { request } = serving(404);

    await expect(copyPhotographs([PHOTO], request, dir)).rejects.toThrow(/404/);
    expect(existsSync(path.join(dir, photographReference(PHOTO)))).toBe(false);
  });
});

/**
 * The Studio's forms and the site's queries are two files in two packages, and
 * nothing but this test holds them together. A field added to a form and not to
 * the query is a box the Comité fills in for nothing.
 *
 * The schema files are loaded by path, at run time, because the Studio is its
 * own package: the site does not have its dependencies, and must not need them.
 */
describe("the Studio's forms and the site's queries", () => {
  const studio = path.resolve(import.meta.dirname, '../../studio/schemaTypes');
  const fieldNames = async (file: string, exported: string): Promise<string[]> => {
    const module = await import(/* @vite-ignore */ path.join(studio, file));
    return module[exported].fields.map((field: { name: string }) => field.name);
  };

  const filled = (names: string[]): SanityDocument =>
    Object.fromEntries([
      ['_id', 'x'],
      ...names.map((name) => [name, `valeur de ${name}`]),
    ]) as SanityDocument;

  it('agree on every field of an event', async () => {
    const names = await fieldNames('event.ts', 'event');
    expect(names.length).toBeGreaterThan(10);

    for (const name of names) {
      expect(EVENTS_QUERY, `« ${name} » is in the form and not in the query`).toMatch(
        new RegExp(`\\b${name}\\b`),
      );
    }

    const entry = toEventEntry({
      doc: { ...filled(names), cover: PHOTO, gallery: [PHOTO], body: [] },
      draft: false,
    });
    const carried = new Set([...Object.keys(entry.data), 'slug', 'body']);
    expect(names.filter((name) => !carried.has(name))).toEqual([]);
  });

  it('agree on every field of an officer', async () => {
    const names = await fieldNames('officer.ts', 'officer');
    expect(names).toContain('role');

    for (const name of names) {
      expect(BUREAU_QUERY, `« ${name} » is in the form and not in the query`).toMatch(
        new RegExp(`\\b${name}\\b`),
      );
    }

    const entry = toOfficerEntry({
      doc: { ...filled(names), portrait: PHOTO, bio: { fr: 'Biographie.' } },
      draft: false,
    });
    expect(names.filter((name) => !(name in entry.data))).toEqual([]);
  });

  /**
   * The site texts are nested, so the names are checked at every depth: each
   * leaf of the form is filled in, sent through the reader and the site's own
   * fallback rule, and has to come out on a page.
   */
  it('agree on every field of the page texts', async () => {
    type Form = { name: string; initialValue: unknown; fields: { name: string }[] };
    const { pageTextsTypes, pageTextsType } = (await import(
      /* @vite-ignore */ path.join(studio, 'pageTexts.ts')
    )) as { pageTextsTypes: Form[]; pageTextsType: (page: string) => string };
    const { pageTextsFrom } = await import('../../src/lib/content');

    for (const page of pagesWithTexts) {
      const form = pageTextsTypes.find(({ name }) => name === pageTextsType(page));
      const names = form?.fields.map(({ name }) => name) ?? [];
      expect(names.length).toBeGreaterThan(1);
      expect(PAGE_TEXTS_QUERY).toContain(`"${pageTexts[page].id}"`);

      const { id, data } = toPageTextsEntry({
        doc: {
          _id: pageTexts[page].id,
          ...Object.fromEntries(
            names.map((name) => [name, { _type: 'object', fr: `${name} fr`, en: `${name} en` }]),
          ),
        },
        draft: false,
      });
      expect(id).toBe(page);
      for (const lang of ['fr', 'en'] as const) {
        expect(pageTextsFrom(page, data as PageTextFields, lang)).toEqual(
          Object.fromEntries(names.map((name) => [name, `${name} ${lang}`])),
        );
      }

      // What a fiche opens filled in with is what the site prints without one.
      expect(pageTextsFrom(page, form?.initialValue as PageTextFields, 'fr')).toEqual(
        pageTextsFrom(page, null, 'fr'),
      );
    }
  });

  it('agree on every field of the site texts', async () => {
    type Field = { name: string; type: string; fields?: Field[]; of?: Field[] };
    const { siteTexts } = (await import(/* @vite-ignore */ path.join(studio, 'siteTexts.ts'))) as {
      siteTexts: { fields: Field[] };
    };

    for (const { name } of siteTexts.fields) {
      expect(SITE_TEXTS_QUERY, `« ${name} » is in the form and not in the query`).toMatch(
        new RegExp(`\\b${name}\\b`),
      );
    }

    const paths: string[] = [];
    const fill = (field: Field, trail: string): unknown => {
      if (field.type === 'object') {
        return Object.fromEntries(
          (field.fields ?? []).map((inner) => [inner.name, fill(inner, `${trail}.${inner.name}`)]),
        );
      }
      if (field.type === 'array')
        return [fill({ ...(field.of ?? [])[0], name: '0' }, `${trail}.0`)];
      paths.push(trail);
      return trail.endsWith('contact.email') ? 'comite@example.org' : `valeur de ${trail}`;
    };
    const doc = Object.fromEntries([
      ['_id', SITE_TEXTS_ID],
      ...siteTexts.fields.map((field) => [field.name, fill(field, field.name)]),
    ]) as SanityDocument;
    expect(paths.length).toBeGreaterThan(12);

    const { siteTextsFrom } = await import('../../src/lib/content');
    const { data } = toSiteTextsEntry({ doc, draft: false });
    const printed = JSON.stringify([siteTextsFrom(data, 'fr'), siteTextsFrom(data, 'en')]);

    const lost = paths.filter(
      (trail) =>
        !printed.includes(
          trail.endsWith('contact.email') ? 'comite@example.org' : `valeur de ${trail}`,
        ),
    );
    expect(lost, 'a box the Comité can fill in and no page prints').toEqual([]);
  });
});
