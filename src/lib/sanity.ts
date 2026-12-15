/**
 * Editorial content read from Sanity, where the Comité edits.
 *
 * This is the hosted-CMS branch ADR-0001 left open and issue 103 proposed, and
 * since 2026-12-13 the one taken: the Comité signs in to an editor with an
 * email address instead of a GitHub token. It is switched on by
 * `UGAB_EDITORIAL_SOURCE=sanity` and by nothing else, in
 * `src/content.config.ts`. Left unset — the tests, a build with nothing
 * configured — the site reads the Markdown under `src/content/` and no request
 * is made to Sanity at all.
 *
 * It is an Astro content *loader* rather than a second `EditorialSource`. The
 * entries land in the same two collections, so everything already built on them
 * still holds without being written twice: the schema and its French error
 * messages, the refusal of a photograph that is not there, the refusal of
 * reversed dates, and the one adapter pages read through.
 *
 * Three decisions, each of which a reader would otherwise have to guess:
 *
 * 1. **Sanity is contacted while the site is built, never while it is read.**
 *    Text is fetched and photographs are copied into `public/uploads/sanity/`
 *    during the build. A visitor's browser never talks to Sanity, so the
 *    third-party request audit has nothing new to allow.
 * 2. **A draft is Sanity's own draft.** An announcement the Comité has not
 *    published is invisible to an unauthenticated request, so a production
 *    build cannot see it at all. A staging build is given a read token and
 *    `UGAB_SHOW_DRAFTS`, and then sees it, marked as a draft. There is no
 *    « Brouillon » checkbox to forget.
 * 3. **No Sanity package is installed in the site.** Two HTTP requests and a
 *    file copy do not need a client library, and every dependency is one the
 *    next maintainer inherits.
 */

import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Loader } from 'astro/loaders';
import { pagesWithTexts, pageTexts } from '../i18n/page-texts';

// ---------------------------------------------------------------------------
// Settings
// ---------------------------------------------------------------------------

/** The first version in which a query returns published documents by default. */
const API_VERSION = 'v2025-02-19';

/** Wider than any place the site displays a photograph. */
const PHOTOGRAPH_WIDTH = 2000;

export interface SanitySettings {
  projectId: string;
  dataset: string;
  /** A read token. Only a staging build has one; it is what makes drafts visible. */
  token: string | null;
  includeDrafts: boolean;
  /** Where the API is. Overridden by tests, which answer on localhost. */
  apiUrl: string;
}

type Env = Record<string, string | undefined>;

export function sanitySettings(env: Env = process.env): SanitySettings {
  const projectId = (env.SANITY_PROJECT_ID ?? '').trim();
  if (projectId === '') {
    throw new Error(
      'UGAB_EDITORIAL_SOURCE=sanity asks for the content to be read from Sanity, ' +
        'but SANITY_PROJECT_ID is not set. Set it, or unset UGAB_EDITORIAL_SOURCE ' +
        'to read src/content/ instead. See docs/editorial/sanity.md.',
    );
  }

  const token = (env.SANITY_READ_TOKEN ?? '').trim() || null;
  const wantsDrafts = env.UGAB_SHOW_DRAFTS === '1' || env.UGAB_SHOW_DRAFTS === 'true';
  if (wantsDrafts && token === null) {
    throw new Error(
      'UGAB_SHOW_DRAFTS asks for drafts, and Sanity only shows drafts to an ' +
        'authenticated request. Set SANITY_READ_TOKEN to a read-only token, or ' +
        'build without drafts. See docs/editorial/sanity.md.',
    );
  }

  return {
    projectId,
    dataset: (env.SANITY_DATASET ?? '').trim() || 'production',
    token,
    includeDrafts: wantsDrafts,
    apiUrl: (env.SANITY_API_URL ?? '').trim() || `https://${projectId}.api.sanity.io`,
  };
}

// ---------------------------------------------------------------------------
// What Sanity hands over
// ---------------------------------------------------------------------------

/** A photograph, as the queries below project it. */
export interface SanityPhotograph {
  url: string;
  extension: string;
  sha1hash: string;
}

/** A run of text inside a paragraph, with the marks applied to it. */
interface PortableSpan {
  _type: string;
  text?: string;
  marks?: string[];
}

/** One paragraph, heading, quotation or list item of an event's presentation. */
export interface PortableBlock {
  _type: string;
  style?: string;
  listItem?: string;
  children?: PortableSpan[];
  markDefs?: Array<{ _key: string; _type: string; href?: string }>;
}

export interface SanityDocument {
  _id: string;
  [field: string]: unknown;
}

/**
 * Every field the Studio's event form has, by the name the site knows it by.
 * `tests/content/sanity.test.ts` holds this list against the Studio schema: a
 * field an editor can fill in and the site then drops is content lost in
 * silence.
 */
export const EVENTS_QUERY = `*[_type == "event"]{
  _id, title, "slug": slug.current, lang, date, endDate, location, address,
  excerpt, programme, pricing, soldOut, ticketUrl, ticketShopId, body,
  "cover": cover.asset->{url, extension, sha1hash},
  "gallery": gallery[].asset->{url, extension, sha1hash}
}`;

export const BUREAU_QUERY = `*[_type == "officer"]{
  _id, role, name, bio,
  "portrait": portrait.asset->{url, extension, sha1hash}
}`;

/**
 * « Textes du site »: one fiche with a fixed identifier, asked for by name. A
 * second document of the same kind, however it came to exist, is not read.
 * The identifier is `SITE_TEXTS_ID` in `studio/schemaTypes/siteTexts.ts`.
 */
export const SITE_TEXTS_ID = 'textes-du-site';

export const SITE_TEXTS_QUERY = `*[_type == "siteTexts" && _id in ["${SITE_TEXTS_ID}", "drafts.${SITE_TEXTS_ID}"]]{
  _id, contact, keyFigures, sponsorshipAmounts
}`;

/**
 * « Textes des pages »: one fiche per page, asked for by the identifiers in
 * `src/i18n/page-texts.ts`. Every field comes back; the site prints the ones
 * that list names.
 */
export const PAGE_TEXTS_QUERY = `*[_id in ${JSON.stringify(
  pagesWithTexts.flatMap((page) => [pageTexts[page].id, `drafts.${pageTexts[page].id}`]),
)}]`;

// ---------------------------------------------------------------------------
// Drafts
// ---------------------------------------------------------------------------

const DRAFT_PREFIX = 'drafts.';

export interface Resolved {
  doc: SanityDocument;
  /** True when no published version exists: visitors have never seen it. */
  draft: boolean;
}

/**
 * One document per entry, out of the raw list an authenticated query returns.
 *
 * Sanity keeps a draft beside the published document, under the same id with a
 * `drafts.` prefix. What a staging build wants is what an editor sees: the
 * draft when there is one, the published document otherwise. An entry counts
 * as a draft only when it has never been published — a published announcement
 * with a correction in progress is still on the public site.
 *
 * Anything else with a dot in its id (a version inside a scheduled release) is
 * neither, and is left out.
 */
export function resolveDrafts(docs: readonly SanityDocument[], includeDrafts: boolean): Resolved[] {
  const published = new Map<string, SanityDocument>();
  const drafts = new Map<string, SanityDocument>();

  for (const doc of docs) {
    if (doc._id.startsWith(DRAFT_PREFIX)) drafts.set(doc._id.slice(DRAFT_PREFIX.length), doc);
    else if (!doc._id.includes('.')) published.set(doc._id, doc);
  }

  const resolved: Resolved[] = [];
  for (const [id, doc] of published) {
    const draft = includeDrafts ? drafts.get(id) : undefined;
    resolved.push({ doc: draft ? { ...draft, _id: id } : doc, draft: false });
  }
  if (includeDrafts) {
    for (const [id, doc] of drafts) {
      if (!published.has(id)) resolved.push({ doc: { ...doc, _id: id }, draft: true });
    }
  }
  return resolved;
}

// ---------------------------------------------------------------------------
// Photographs
// ---------------------------------------------------------------------------

const isPhotograph = (value: unknown): value is SanityPhotograph =>
  typeof value === 'object' &&
  value !== null &&
  typeof (value as SanityPhotograph).url === 'string' &&
  /^[a-z0-9]+$/.test((value as SanityPhotograph).extension ?? '') &&
  /^[a-f0-9]+$/.test((value as SanityPhotograph).sha1hash ?? '');

/**
 * Where a photograph is served from once it has been copied into the site.
 * Named after its content, so a replaced photograph is a new file and an
 * unchanged one is never downloaded twice.
 */
export const photographReference = (photograph: SanityPhotograph): string =>
  `/uploads/sanity/${photograph.sha1hash}.${photograph.extension}`;

const photographsOf = (value: unknown): SanityPhotograph[] =>
  (Array.isArray(value) ? value : [value]).filter(isPhotograph);

// ---------------------------------------------------------------------------
// The presentation text
// ---------------------------------------------------------------------------

const escapeHtml = (text: string): string =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** Links an editor may write. Anything else — `javascript:` above all — is dropped. */
const safeHref = (href: string | undefined): string | null =>
  href && /^(https?:|mailto:|tel:|\/)/i.test(href.trim()) ? href.trim() : null;

const BLOCK_TAGS: Record<string, string> = { normal: 'p', h3: 'h3', blockquote: 'blockquote' };
const LIST_TAGS: Record<string, string> = { bullet: 'ul', number: 'ol' };

function spansToHtml(block: PortableBlock): string {
  return (block.children ?? [])
    .map((span) => {
      let html = escapeHtml(span.text ?? '').replace(/\n/g, '<br>');
      for (const mark of span.marks ?? []) {
        if (mark === 'strong') html = `<strong>${html}</strong>`;
        else if (mark === 'em') html = `<em>${html}</em>`;
        else {
          const href = safeHref(block.markDefs?.find((def) => def._key === mark)?.href);
          if (href) html = `<a href="${escapeHtml(href)}">${html}</a>`;
        }
      }
      return html;
    })
    .join('');
}

/**
 * The event's presentation, as HTML.
 *
 * The Studio's editor offers bold, italic, link, quotation, the two kinds of
 * list and one level of heading, and this renders exactly those. A style it does not know becomes a paragraph, so
 * nothing an editor typed disappears. Every character of text is escaped: what
 * an editor types is text, never markup.
 */
export function portableTextToHtml(blocks: unknown): string {
  if (!Array.isArray(blocks)) return '';
  const out: string[] = [];
  let openList: string | null = null;

  for (const block of blocks as PortableBlock[]) {
    if (block?._type !== 'block') continue;
    const inner = spansToHtml(block);
    const list = block.listItem ? (LIST_TAGS[block.listItem] ?? 'ul') : null;

    if (openList && openList !== list) out.push(`</${openList}>`);
    if (list && openList !== list) out.push(`<${list}>`);
    openList = list;

    if (list) out.push(`<li>${inner}</li>`);
    else if (inner.trim() !== '') {
      const tag = BLOCK_TAGS[block.style ?? 'normal'] ?? 'p';
      out.push(
        tag === 'blockquote'
          ? `<blockquote><p>${inner}</p></blockquote>`
          : `<${tag}>${inner}</${tag}>`,
      );
    }
  }
  if (openList) out.push(`</${openList}>`);
  return out.join('\n');
}

// ---------------------------------------------------------------------------
// From a Sanity document to an entry of the collection
// ---------------------------------------------------------------------------

export interface Entry {
  id: string;
  data: Record<string, unknown>;
  /** The presentation text as HTML, or '' when the editor wrote none. */
  html: string;
}

/**
 * A field the editor left empty comes back from a query as `null`, and the
 * schema's optional fields accept an absent value, not a null one.
 */
function withoutEmpty(data: Record<string, unknown>): Record<string, unknown> {
  return Object.fromEntries(
    Object.entries(data).filter(([, value]) => {
      if (value === null || value === undefined) return false;
      if (typeof value === 'string') return value.trim() !== '';
      if (Array.isArray(value)) return value.length > 0;
      return true;
    }),
  );
}

const SANITY_ONLY = new Set(['_id', 'slug', 'body', 'cover', 'gallery', 'portrait']);

const ownFields = (doc: SanityDocument): Record<string, unknown> =>
  Object.fromEntries(Object.entries(doc).filter(([name]) => !SANITY_ONLY.has(name)));

export function toEventEntry({ doc, draft }: Resolved): Entry {
  const cover = photographsOf(doc.cover)[0];

  return {
    id: typeof doc.slug === 'string' && doc.slug.trim() !== '' ? doc.slug.trim() : doc._id,
    data: withoutEmpty({
      ...ownFields(doc),
      cover: cover ? photographReference(cover) : null,
      gallery: photographsOf(doc.gallery).map(photographReference),
      draft,
    }),
    html: portableTextToHtml(doc.body),
  };
}

export function toOfficerEntry({ doc }: Resolved): Entry {
  const portrait = photographsOf(doc.portrait)[0];
  const bio = typeof doc.bio === 'object' && doc.bio !== null ? doc.bio : {};

  return {
    // One fiche per office, as before: the office is the address.
    id: typeof doc.role === 'string' && doc.role !== '' ? doc.role : doc._id,
    data: withoutEmpty({
      ...ownFields(doc),
      bio: withoutEmpty(bio as Record<string, unknown>),
      portrait: portrait ? photographReference(portrait) : null,
    }),
    html: '',
  };
}

/**
 * A value with everything empty taken out of it, at every depth: a field left
 * blank, a figure with nothing typed in it, a block nobody opened. Sanity's own
 * bookkeeping (`_key`, `_type`) goes with it. What is left is what an editor
 * actually wrote, and `undefined` when that is nothing.
 */
function written(value: unknown): unknown {
  if (value === null || value === undefined) return undefined;
  if (typeof value === 'string') return value.trim() === '' ? undefined : value.trim();
  if (Array.isArray(value)) {
    const items = value.map(written).filter((item) => item !== undefined);
    return items.length > 0 ? items : undefined;
  }
  if (typeof value === 'object') {
    const fields = Object.entries(value as Record<string, unknown>)
      .filter(([name]) => !name.startsWith('_'))
      .map(([name, field]) => [name, written(field)] as const)
      .filter(([, field]) => field !== undefined);
    return fields.length > 0 ? Object.fromEntries(fields) : undefined;
  }
  return value;
}

/**
 * The three blocks of site text, as the collection receives them. Nothing is
 * decided here about what the site prints when a field is empty: that is
 * `siteTexts()` in `src/lib/content.ts`, which falls back to the approved copy.
 */
export function toSiteTextsEntry({ doc }: Resolved): Entry {
  return {
    id: SITE_TEXTS_ID,
    data: (written(ownFields(doc)) ?? {}) as Record<string, unknown>,
    html: '',
  };
}

/** One page's texts, filed under the name the site knows the page by. */
export function toPageTextsEntry({ doc }: Resolved): Entry {
  return {
    id: pagesWithTexts.find((page) => pageTexts[page].id === doc._id) ?? doc._id,
    data: (written(ownFields(doc)) ?? {}) as Record<string, unknown>,
    html: '',
  };
}

// ---------------------------------------------------------------------------
// Talking to Sanity
// ---------------------------------------------------------------------------

type Fetch = typeof fetch;

export async function queryDocuments(
  groq: string,
  settings: SanitySettings,
  request: Fetch = fetch,
): Promise<SanityDocument[]> {
  const url = new URL(`${settings.apiUrl}/${API_VERSION}/data/query/${settings.dataset}`);
  url.searchParams.set('query', groq);
  // `raw` returns drafts beside what is published, and needs the token.
  // `published` is what an anonymous request may see, said out loud.
  url.searchParams.set('perspective', settings.includeDrafts ? 'raw' : 'published');

  const response = await request(url, {
    headers: settings.token ? { Authorization: `Bearer ${settings.token}` } : {},
  });
  if (!response.ok) {
    throw new Error(
      `Sanity answered ${response.status} to the content query for project ` +
        `« ${settings.projectId} », dataset « ${settings.dataset} ». Nothing was ` +
        'published from it. Check SANITY_PROJECT_ID, SANITY_DATASET and, on a ' +
        'staging build, SANITY_READ_TOKEN.',
    );
  }
  const { result } = (await response.json()) as { result?: unknown };
  return Array.isArray(result) ? (result as SanityDocument[]) : [];
}

const defaultPublicDir = fileURLToPath(new URL('../../public/', import.meta.url));

/**
 * Copy the photographs into the site. Already there means already copied: the
 * name is the content's hash.
 */
export async function copyPhotographs(
  photographs: readonly SanityPhotograph[],
  request: Fetch = fetch,
  publicDir: string = defaultPublicDir,
): Promise<void> {
  for (const photograph of photographs) {
    const file = path.join(publicDir, photographReference(photograph));
    if (existsSync(file)) continue;

    const response = await request(`${photograph.url}?w=${PHOTOGRAPH_WIDTH}&fit=max`);
    if (!response.ok) {
      throw new Error(
        `Sanity answered ${response.status} for the photograph ${photograph.url}. ` +
          'The site was not built, rather than be published with a broken image.',
      );
    }
    mkdirSync(path.dirname(file), { recursive: true });
    writeFileSync(file, Buffer.from(await response.arrayBuffer()));
  }
}

// ---------------------------------------------------------------------------
// The loader
// ---------------------------------------------------------------------------

const KINDS = {
  event: { query: EVENTS_QUERY, toEntry: toEventEntry, photographs: ['cover', 'gallery'] },
  officer: { query: BUREAU_QUERY, toEntry: toOfficerEntry, photographs: ['portrait'] },
  siteTexts: { query: SITE_TEXTS_QUERY, toEntry: toSiteTextsEntry, photographs: [] },
  pageTexts: { query: PAGE_TEXTS_QUERY, toEntry: toPageTextsEntry, photographs: [] },
} as const;

/** `loader: sanityLoader('event')` — see `src/content.config.ts`. */
export function sanityLoader(kind: keyof typeof KINDS): Loader {
  const { query, toEntry, photographs } = KINDS[kind];

  return {
    name: `ugab-sanity-${kind}`,
    async load({ store, parseData, generateDigest, logger }) {
      const settings = sanitySettings();
      const resolved = resolveDrafts(await queryDocuments(query, settings), settings.includeDrafts);

      // Before validation: the schema refuses an entry whose photograph is not
      // in public/, and that check is worth keeping exactly as it is.
      await copyPhotographs(
        resolved.flatMap(({ doc }) => photographs.flatMap((field) => photographsOf(doc[field]))),
      );

      store.clear();
      for (const entry of resolved.map(toEntry)) {
        const data = await parseData({ id: entry.id, data: entry.data });
        store.set({
          id: entry.id,
          data,
          digest: generateDigest({ data: entry.data, html: entry.html }),
          ...(entry.html === '' ? {} : { rendered: { html: entry.html } }),
        });
      }
      logger.info(`${resolved.length} ${kind} document(s) read from Sanity.`);
    },
  };
}
