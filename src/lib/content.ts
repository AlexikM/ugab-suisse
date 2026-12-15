/**
 * The seam between the site and wherever the Comité's editorial content lives.
 *
 * Everything an editor can change — events, past-event galleries, the Bureau,
 * three blocks of the site's own copy — reaches a page through this module and through nothing else. Pages do not
 * import `astro:content`, do not know whether entries come from Sanity or from
 * Markdown files in git, and do not each re-implement what a draft is or which
 * officer comes first.
 *
 * Two reasons, in order of importance:
 *
 * 1. **The editor has changed once already, and may again.** ADR-0001 picked a
 *    git-backed editor and left it conditional on one question: must an editor
 *    log in with only an email address? The answer was yes, and on 2026-12-13
 *    the content moved to Sanity. No page was edited for it: the entries still
 *    arrive through `EditorialSource` below, fed by a different loader
 *    (`src/lib/sanity.ts`). The next move should cost as little.
 * 2. **Editorial policy is a decision, not a detail.** Whether a draft is
 *    visible, whether a full room still shows a booking button, which office is
 *    listed first, what an officer's card shows when the Comité has not sent a
 *    portrait: those are answers this project has taken deliberately, and they
 *    are worth having in one readable place rather than spread across four
 *    templates that can drift apart.
 *
 * Nothing here formats a date, chooses a word or knows a URL: presentation and
 * copy stay where they are. This module answers questions about content.
 *
 * Everything it returns is *complete*: an event the Comité has half filled in
 * still produces every field, with `null`, `[]` or `false` where the answer is
 * "not yet". Incomplete content is the normal case for this site, not the
 * exception, so no page should have to guard against `undefined`.
 */

// Type-only imports are erased before anything runs, so this module can be
// tested in plain Node without Astro's virtual modules existing. The one place
// that genuinely needs them is `astroCollections`, at the bottom, which loads
// them on demand.
import type { render } from 'astro:content';

import { committee } from '../i18n/legal';
import { fieldsOf, type PageTextName, type PageWithTexts } from '../i18n/page-texts';
import {
  type BureauRole,
  bureauRoles,
  contactEmail,
  defaultLang,
  inLang,
  keyFigures,
  type Lang,
  sponsorshipTiers,
} from '../i18n/ui';

/** A value the Comité writes once per language. Adding a language adds a slot. */
export type Localised<T> = Partial<Record<Lang, T>>;

/** What `render()` hands back for an entry's Markdown body. */
export type RenderedBody = Awaited<ReturnType<typeof render>>;

// ---------------------------------------------------------------------------
// What storage hands over
// ---------------------------------------------------------------------------

/**
 * An event exactly as it is stored. Mirrors the schema in
 * `src/content.config.ts`; the optional fields are optional because the Comité
 * publishes an announcement as soon as the date and the venue are settled.
 */
export interface EventFields {
  title: string;
  lang: Lang;
  date: Date;
  endDate?: Date;
  location: string;
  address?: string;
  cover?: string;
  gallery?: string[];
  excerpt: string;
  programme?: string;
  pricing?: string;
  soldOut: boolean;
  ticketUrl?: string;
  ticketShopId?: string;
  draft: boolean;
  demo: boolean;
}

/** An officer exactly as stored. Only the office and the name are required. */
export interface OfficerFields {
  role: BureauRole;
  name: string;
  portrait?: string;
  bio?: Localised<string>;
}

/** A line of text written in French and, if the Comité wishes, in English. */
export interface InBothLanguages {
  fr?: string;
  en?: string;
}

/** The sponsorship tiers, in the order the approved table lists them. */
export const sponsorshipTierIds = ['bronze', 'silver', 'gold', 'platinum'] as const;
export type SponsorshipTierId = (typeof sponsorshipTierIds)[number];

/**
 * The three editable blocks of site text exactly as stored. Every field is
 * optional at every depth: an editor may fill in one line and publish.
 */
export interface SiteTextFields {
  contact?: {
    postalAddress?: string;
    email?: string;
    phone?: string;
    registrationNumber?: string;
  };
  keyFigures?: ReadonlyArray<{ value?: InBothLanguages; label?: InBothLanguages }>;
  sponsorshipAmounts?: Partial<Record<SponsorshipTierId, InBothLanguages>>;
}

export interface EventRecord {
  readonly id: string;
  readonly data: EventFields;
  /** Absent when the storage has no rich body — a hosted CMS may not. */
  readonly renderBody?: () => Promise<RenderedBody>;
}

export interface OfficerRecord {
  readonly id: string;
  readonly data: OfficerFields;
}

/**
 * The only vendor-specific thing in the site. Implemented once for Astro's
 * content collections below; a hosted CMS would implement it again, and
 * nothing else would move.
 */
export interface EditorialSource {
  events(): Promise<readonly EventRecord[]>;
  bureau(): Promise<readonly OfficerRecord[]>;
  /**
   * What the Comité has written over the site's own copy, or `null` when it
   * has written nothing. Optional: a storage that cannot hold these blocks
   * leaves it out, and the site prints the approved copy.
   */
  siteTexts?(): Promise<SiteTextFields | null>;
  /** The same, for the texts of one page. */
  pageTexts?(page: PageWithTexts): Promise<PageTextFields | null>;
}

// ---------------------------------------------------------------------------
// What a page receives
// ---------------------------------------------------------------------------

export interface EditorialEvent {
  readonly id: string;
  /** The language the entry was written in, which is not the language of the page. */
  readonly lang: Lang;
  readonly title: string;
  readonly excerpt: string;
  readonly start: Date;
  readonly end: Date | null;
  readonly location: string;
  readonly address: string | null;
  readonly cover: string | null;
  readonly gallery: readonly string[];
  /** The programme as paragraphs, in the order the Comité wrote them. */
  readonly programme: readonly string[];
  readonly pricing: string | null;
  readonly soldOut: boolean;
  readonly ticketUrl: string | null;
  /**
   * The provider's shop, when the Comité has created the till and pasted its
   * identifier. Its presence is what turns the booking slot from an apology
   * into the provider's own widget.
   */
  readonly ticketShopId: string | null;
  /** Prepared but not yet shown to visitors. */
  readonly isDraft: boolean;
  readonly isPast: boolean;
  /**
   * Whether to offer the booking button. A past evening, a full room and a
   * missing ticketing link are three different reasons not to, and all three
   * are the same answer to a page.
   */
  readonly canBook: boolean;
  /** The Markdown body, or `null` when the entry has none. */
  body(): Promise<RenderedBody | null>;
}

export interface EditorialOfficer {
  readonly id: string;
  readonly role: BureauRole;
  readonly name: string;
  readonly portrait: string | null;
  /** Stands in for a portrait the Comité has not supplied. */
  readonly initials: string;
  /** The biography in the requested language, or '' when there is none yet. */
  readonly biography: string;
  readonly hasBiography: boolean;
}

export interface Bureau {
  readonly officers: readonly EditorialOfficer[];
  /**
   * False while an office is unfilled or a portrait or biography is missing.
   * The About page uses it to say what is still owed instead of pretending
   * the section is finished.
   */
  readonly isComplete: boolean;
}

/**
 * The blocks of the site's own copy that an editor can change, complete: every
 * field is either what the Comité wrote or what it approved, never a hole.
 */
export interface SiteTexts {
  /**
   * The Comité's coordinates, for the legal pages. `null` is "not supplied",
   * and renders as a visible « à fournir » — see `committee` in
   * `src/i18n/legal.ts`.
   */
  readonly contact: {
    readonly postalAddress: string | null;
    readonly email: string | null;
    readonly phone: string | null;
    readonly registrationNumber: string | null;
  };
  /** The address a visitor writes to: footer and contact page. Never empty. */
  readonly publicEmail: string;
  readonly keyFigures: ReadonlyArray<{ readonly value: string; readonly label: string }>;
  readonly sponsorshipTiers: ReadonlyArray<{
    readonly name: string;
    readonly amount: string;
    readonly benefits: string;
  }>;
}

export interface EventQuery {
  /** What "past" is measured against. Defaults to now; tests pass a fixed date. */
  now?: Date;
  /**
   * Show entries marked as drafts. Defaults to the `UGAB_SHOW_DRAFTS`
   * environment variable, which is how a staging build shows the Comité an
   * announcement before visitors see it. See docs/editorial/publication.md.
   */
  includeDrafts?: boolean;
  /** Keep only the first n, after ordering. */
  limit?: number;
}

// ---------------------------------------------------------------------------
// Editorial policy
// ---------------------------------------------------------------------------

const trimmed = (value: string | undefined | null): string | null => {
  const text = (value ?? '').trim();
  return text === '' ? null : text;
};

/**
 * A staging build shows drafts; a production build does not. Read from the
 * environment rather than passed down through pages, because it is a property
 * of the build and not of any one page. `src/content.config.ts` reads
 * `UGAB_CONTENT_DIR` the same way.
 */
export function draftsVisibleByDefault(): boolean {
  const flag = typeof process === 'undefined' ? undefined : process.env.UGAB_SHOW_DRAFTS;
  return flag === '1' || flag === 'true';
}

/**
 * Entries a visitor may be shown. `demo` is refused here as well as by the
 * build: `src/content.config.ts` already fails the build on an invented entry,
 * and a second refusal costs one line and survives that check being loosened.
 */
const isVisible = (event: EventFields, includeDrafts: boolean): boolean =>
  !event.demo && (includeDrafts || !event.draft);

/** Paragraphs, as typed in the CMS: blank line between them, blanks dropped. */
export function paragraphs(text: string | undefined | null): string[] {
  return (text ?? '')
    .split(/\n{2,}/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);
}

/** A list typed one item per line, blanks dropped. */
export function lines(text: string): string[] {
  return text
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);
}

/**
 * The first letters of the first two words of a name, standing in for a
 * portrait the Comité has not sent: `Jean Dupont` → `JD`. Two letters at most,
 * and never punctuation — `(Jean) Dupont` gives `JD`, and a name that is only
 * punctuation yields nothing.
 *
 * A letter, not a first character. Saying « never punctuation » while taking
 * whatever code point came first made that clause true only of spaces and
 * hyphens, which the split had already eaten: `(Jean) Dupont` gave `(D` and
 * `...` gave `.`. It is `\p{L}` rather than `[A-Za-z]` because a name may be
 * written in Armenian script, and `\w` would not match `Ա` any more than it matches
 * `é`.
 *
 * A hyphen separates words the way a space does, so `Marie-Claire Aznavour`
 * gives `MC` and not `MA`. A compound forename is one person's first name and
 * reads as one; `MA` would look like the initials of somebody called Marie
 * Aznavour, and two letters are all a reader gets to go on.
 *
 * This comment used to say `Marie-Claire Dupont` → `MD`, which the function has
 * never returned. Every example above is an assertion in
 * `tests/content/editorial-content.test.ts` now, word for word, so a reader who
 * doubts this comment finds the same cases being run.
 */
export function initialsOf(name: string): string {
  return name
    .split(/[\s-]+/)
    .map((word) => [...word].find((character) => /\p{L}/u.test(character)) ?? '')
    .filter(Boolean)
    .slice(0, 2)
    .join('')
    .toUpperCase();
}

/**
 * The biography the Comité has actually written, in the language asked for if
 * it exists, otherwise in French. An officer with no biography at all is not an
 * error: portraits and biographies are still owed (#9) and the section
 * publishes without them.
 */
export function biographyOf(bio: Localised<string> | undefined, lang: Lang): string {
  return trimmed(bio?.[lang]) ?? trimmed(bio?.[defaultLang]) ?? '';
}

/**
 * A line in the language of the page, otherwise in French, otherwise nothing.
 * English is optional everywhere in these blocks.
 */
function lineIn(text: InBothLanguages | undefined, lang: Lang): string | null {
  const asked = lang === 'en' ? trimmed(text?.en) : null;
  return asked ?? trimmed(text?.fr);
}

/**
 * Something a visitor's mail program can be handed. The Studio validates the
 * field; this is for the address that got in some other way. A malformed one
 * is dropped, and the site keeps the address it had.
 */
const mailable = (value: string | undefined): string | null => {
  const address = trimmed(value);
  return address !== null && /^[^\s@<>"']+@[^\s@<>"']+\.[^\s@<>"']+$/.test(address)
    ? address
    : null;
};

/**
 * The site's own copy, with whatever the Comité has written laid over it.
 *
 * **The rule is the same for every field: what was written, or what was
 * approved.** An empty field, a figure with no caption, an amount in French
 * only, a fiche never published — each prints the approved copy from
 * `src/i18n/` for exactly the part that is missing. Nothing an editor does to
 * these blocks can leave a hole on a page or stop the site from building.
 *
 * The key figures are replaced as a list, not line by line: four figures are
 * one sentence about the association, and a list half the Comité's and half
 * the approved one says something nobody wrote. A figure needs its number and
 * its caption in French to count; if none does, the approved list stands.
 */
export function siteTextsFrom(fields: SiteTextFields | null | undefined, lang: Lang): SiteTexts {
  const email = mailable(fields?.contact?.email);

  // Counted in French whatever the page's language, so that the English home
  // page never shows a figure the French one does not.
  const figures = (fields?.keyFigures ?? []).flatMap((figure) => {
    if (trimmed(figure.value?.fr) === null || trimmed(figure.label?.fr) === null) return [];
    const value = lineIn(figure.value, lang);
    const label = lineIn(figure.label, lang);
    return value !== null && label !== null ? [{ value, label }] : [];
  });

  return {
    contact: {
      postalAddress: trimmed(fields?.contact?.postalAddress) ?? committee.postalAddress,
      email: email ?? committee.email,
      phone: trimmed(fields?.contact?.phone) ?? committee.phone,
      registrationNumber:
        trimmed(fields?.contact?.registrationNumber) ?? committee.registrationNumber,
    },
    publicEmail: email ?? contactEmail,
    keyFigures: figures.length > 0 ? figures : inLang(keyFigures, lang),
    sponsorshipTiers: inLang(sponsorshipTiers, lang).map((tier, index) => ({
      ...tier,
      amount: lineIn(fields?.sponsorshipAmounts?.[sponsorshipTierIds[index]], lang) ?? tier.amount,
    })),
  };
}

/** What the Comité wrote on one page's fiche, as far as it wrote anything. */
export type PageTextFields = Record<string, InBothLanguages | undefined>;

/** Every text of one page, complete, in one language. */
export type PageTexts<P extends PageWithTexts> = Readonly<Record<PageTextName<P>, string>>;

/**
 * One page's texts: what the Comité wrote, or what it approved.
 *
 * Unlike the blocks above, a text missing in English prints the approved
 * *English*, not the French one: these are whole paragraphs, and a page half in
 * each language is what `src/i18n/fallback.ts` exists to prevent. The Studio
 * warns the editor that the English no longer says the same thing.
 */
export function pageTextsFrom<P extends PageWithTexts>(
  page: P,
  fields: PageTextFields | null | undefined,
  lang: Lang,
): PageTexts<P> {
  return Object.fromEntries(
    fieldsOf(page).map(([name, { approved }]) => [
      name,
      trimmed(fields?.[name]?.[lang]) ?? approved[lang],
    ]),
  ) as PageTexts<P>;
}

function toEvent(record: EventRecord, now: Date): EditorialEvent {
  const { data } = record;
  // Measured against the end of the event, not its beginning. A weekend
  // festival is one entry with two dates; measuring from the opening night
  // retires it on its own first evening, so it leaves the Événements page and
  // joins the gallery of what has already happened while the doors are open.
  // An entry with no `endDate` is a single occasion, and its start is the only
  // moment there is.
  const endsAt = data.endDate ?? data.date;
  const isPast = endsAt.valueOf() < now.valueOf();
  const ticketUrl = trimmed(data.ticketUrl);
  const ticketShopId = trimmed(data.ticketShopId);

  return {
    id: record.id,
    lang: data.lang,
    title: data.title,
    excerpt: data.excerpt,
    start: data.date,
    end: data.endDate ?? null,
    location: data.location,
    address: trimmed(data.address),
    cover: trimmed(data.cover),
    gallery: data.gallery?.filter((image) => trimmed(image) !== null) ?? [],
    programme: paragraphs(data.programme),
    pricing: trimmed(data.pricing),
    soldOut: data.soldOut,
    ticketUrl,
    ticketShopId,
    isDraft: data.draft,
    isPast,
    canBook: !isPast && !data.soldOut && (ticketShopId !== null || ticketUrl !== null),
    body: async () => (await record.renderBody?.()) ?? null,
  };
}

function toOfficer(record: OfficerRecord, lang: Lang): EditorialOfficer {
  const { data } = record;
  const biography = biographyOf(data.bio, lang);

  return {
    id: record.id,
    role: data.role,
    name: data.name,
    portrait: trimmed(data.portrait),
    initials: initialsOf(data.name),
    biography,
    hasBiography: biography !== '',
  };
}

// ---------------------------------------------------------------------------
// The questions pages ask
// ---------------------------------------------------------------------------

export interface EditorialContent {
  /** Every published event, soonest first. */
  events(query?: EventQuery): Promise<EditorialEvent[]>;
  /** What is still to come, soonest first. */
  upcomingEvents(query?: EventQuery): Promise<EditorialEvent[]>;
  /** What has already happened, most recent first — the gallery order. */
  pastEvents(query?: EventQuery): Promise<EditorialEvent[]>;
  /** One event, or null when no published entry has that id. */
  event(id: string, query?: EventQuery): Promise<EditorialEvent | null>;
  /** The Bureau, in the hierarchical order of the offices. */
  bureau(lang?: Lang): Promise<Bureau>;
  /** The editable blocks of the site's own copy, complete, in one language. */
  siteTexts(lang?: Lang): Promise<SiteTexts>;
  /** The texts of one page, complete, in one language. */
  pageTexts<P extends PageWithTexts>(page: P, lang?: Lang): Promise<PageTexts<P>>;
}

export function createEditorialContent(source: EditorialSource): EditorialContent {
  const read = async (query: EventQuery = {}): Promise<EditorialEvent[]> => {
    const now = query.now ?? new Date();
    const includeDrafts = query.includeDrafts ?? draftsVisibleByDefault();

    return (await source.events())
      .filter((record) => isVisible(record.data, includeDrafts))
      .map((record) => toEvent(record, now))
      .sort((a, b) => a.start.valueOf() - b.start.valueOf());
  };

  const capped = (events: EditorialEvent[], limit?: number): EditorialEvent[] =>
    typeof limit === 'number' ? events.slice(0, Math.max(0, limit)) : events;

  return {
    async events(query) {
      return capped(await read(query), query?.limit);
    },

    async upcomingEvents(query) {
      const events = await read(query);
      return capped(
        events.filter((event) => !event.isPast),
        query?.limit,
      );
    },

    async pastEvents(query) {
      const events = await read(query);
      return capped(events.filter((event) => event.isPast).reverse(), query?.limit);
    },

    async event(id, query) {
      // Drafts are addressable by id so that a staging build can link to one.
      return (await read(query)).find((event) => event.id === id) ?? null;
    },

    async bureau(lang = defaultLang) {
      const officers = (await source.bureau())
        .map((record) => toOfficer(record, lang))
        // The order the brief presents the offices in — never alphabetical,
        // never file order. An unknown office sorts last rather than first.
        .sort((a, b) => roleRank(a.role) - roleRank(b.role));

      return {
        officers,
        isComplete:
          officers.length === bureauRoles.length &&
          officers.every((officer) => officer.portrait !== null && officer.hasBiography),
      };
    },

    async siteTexts(lang = defaultLang) {
      return siteTextsFrom(await source.siteTexts?.(), lang);
    },

    async pageTexts(page, lang = defaultLang) {
      return pageTextsFrom(page, await source.pageTexts?.(page), lang);
    },
  };
}

const roleRank = (role: BureauRole): number => {
  const index = bureauRoles.indexOf(role);
  return index === -1 ? bureauRoles.length : index;
};

// ---------------------------------------------------------------------------
// The Astro adapter — the only CMS-specific code in the site
// ---------------------------------------------------------------------------

/**
 * Content collections, loaded on demand. The import is dynamic so that this
 * module can be read outside a build: `astro:content` is a virtual module that
 * only exists while Astro is running.
 *
 * Replacing the CMS means replacing this object. Nothing above it changes.
 */
/**
 * Read once per build. Every page asks — the footer prints the address — and
 * the answer cannot change while the site is being built.
 */
let siteTextsRead: Promise<SiteTextFields | null> | undefined;

export const astroCollections: EditorialSource = {
  async events() {
    const { getCollection, render } = await import('astro:content');
    return (await getCollection('events')).map((entry) => ({
      id: entry.id,
      data: entry.data,
      renderBody: () => render(entry),
    }));
  },

  async bureau() {
    const { getCollection } = await import('astro:content');
    return (await getCollection('bureau')).map((entry) => ({
      id: entry.id,
      data: entry.data,
    }));
  },

  siteTexts() {
    siteTextsRead ??= (async () => {
      // Only a hosted editor fills this collection. Asking for it when the
      // content is read from `src/content/` would be asking for an empty one,
      // which Astro reports as a mistake on every page.
      const source = typeof process === 'undefined' ? undefined : process.env.UGAB_EDITORIAL_SOURCE;
      if (source !== 'sanity') return null;

      const { getCollection } = await import('astro:content');
      return (await getCollection('textes'))[0]?.data ?? null;
    })();
    return siteTextsRead;
  },

  async pageTexts(page) {
    // Only a hosted editor fills this collection — as for `siteTexts` above.
    const source = typeof process === 'undefined' ? undefined : process.env.UGAB_EDITORIAL_SOURCE;
    if (source !== 'sanity') return null;

    const { getCollection } = await import('astro:content');
    return (await getCollection('pages')).find((entry) => entry.id === page)?.data ?? null;
  },
};

/** What pages import. `import { editorial } from '../../lib/content';` */
export const editorial: EditorialContent = createEditorialContent(astroCollections);
