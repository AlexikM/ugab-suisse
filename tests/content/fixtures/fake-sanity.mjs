// A stand-in for Sanity's HTTP API, for `sanity-build.test.mjs`.
//
// It runs as its own process because the test builds the site with
// `spawnSync`, which blocks the test's own event loop: a server living in the
// test could not answer the build it had just started.
//
// It behaves like Sanity in the two respects the site depends on. A draft is
// only ever returned to a request that presents the token and asks for the
// `raw` perspective; and a photograph is a separate download.
//
// Prints the port it listens on, once, on its first line of output. It only
// listens when it is the program being run: the test also imports this file for
// the two constants below, and a server started by that import would keep the
// test process alive after its last assertion.

import { createServer } from 'node:http';
import { fileURLToPath } from 'node:url';

export const TOKEN = 'staging-token';
export const PHOTO_HASH = 'feedc0de0123';

const photograph = (origin) => ({
  url: `${origin}/images/gala.jpg`,
  extension: 'jpg',
  sha1hash: PHOTO_HASH,
});

const span = (text, marks = []) => ({ _type: 'span', text, marks });

const events = (origin) => [
  {
    _id: 'a1',
    slug: '2099-gala-sanity',
    title: 'Gala saisi dans Sanity',
    lang: 'fr',
    date: '2099-11-21T18:00:00Z',
    endDate: null,
    location: 'Genève',
    address: null,
    excerpt: 'Une soirée annoncée depuis le nouvel éditeur.',
    programme: null,
    pricing: 'CHF 150 / pers.',
    soldOut: false,
    ticketUrl: null,
    ticketShopId: null,
    cover: photograph(origin),
    gallery: null,
    body: [
      {
        _type: 'block',
        style: 'normal',
        markDefs: [],
        children: [span('Un texte '), span('mis en gras', ['strong']), span(' par un éditeur.')],
      },
    ],
  },
  {
    _id: 'drafts.b2',
    slug: '2099-concert-en-preparation',
    title: 'Concert encore en préparation',
    lang: 'fr',
    date: '2099-12-05T19:00:00Z',
    location: 'Lausanne',
    excerpt: 'Pas encore publié.',
    soldOut: false,
    cover: null,
    gallery: null,
    body: null,
  },
];

const bureau = () => [
  { _id: 'c3', role: 'president', name: 'Anahit Exemple', portrait: null, bio: null },
];

// « Textes du site », filled in the way a Comité would really leave it: one
// address typed, one phone number left blank, two figures of which the second
// has no caption yet, and one amount raised.
const siteTexts = () => [
  {
    _id: 'textes-du-site',
    contact: {
      postalAddress: 'Rue du Fixture 7, 1200 Genève',
      email: 'comite@fixture.example',
      phone: null,
      registrationNumber: null,
    },
    keyFigures: [
      {
        _key: 'k1',
        value: { fr: '120', en: '120' },
        label: { fr: 'ans de bienfaisance', en: null },
      },
      { _key: 'k2', value: { fr: '7', en: null }, label: null },
    ],
    sponsorshipAmounts: {
      bronze: null,
      silver: { fr: "CHF 6'500", en: null },
      gold: null,
      platinum: null,
    },
  },
];

// Two pages the Comité rewrote in part: the home page in French only, and the
// history on « À propos » in two paragraphs where there were three. The contact
// page has never been published, so only a staging build may see it.
const pageTexts = () => [
  {
    _id: 'textes-accueil',
    _type: 'pageTextsHome',
    heroTitle: { fr: 'Un titre écrit par le Comité', en: null },
    missionBody: { fr: '   ', en: null },
    sponsorTeaser: null,
  },
  {
    _id: 'textes-a-propos',
    _type: 'pageTextsAbout',
    history: { fr: 'Premier paragraphe <b>récrit</b>.\n\nSecond paragraphe récrit.', en: null },
    values: { fr: 'Solidarité\nTransmission', en: 'Solidarity\nHanding down' },
  },
  {
    _id: 'drafts.textes-contact',
    _type: 'pageTextsContact',
    title: { fr: 'Un titre encore en préparation', en: null },
  },
];

const server = createServer((req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  const origin = `http://${req.headers.host}`;

  if (url.pathname === '/images/gala.jpg') {
    res.writeHead(200, { 'content-type': 'image/jpeg' });
    res.end(Buffer.from('not really a photograph'));
    return;
  }

  if (url.pathname === '/v2025-02-19/data/query/production') {
    const raw = url.searchParams.get('perspective') === 'raw';
    if (raw && req.headers.authorization !== `Bearer ${TOKEN}`) {
      res.writeHead(401, { 'content-type': 'application/json' });
      res.end(JSON.stringify({ error: 'Unauthorized' }));
      return;
    }
    const query = url.searchParams.get('query') ?? '';
    const all = query.includes('"textes-accueil"')
      ? pageTexts()
      : query.includes('"siteTexts"')
        ? siteTexts()
        : query.includes('"officer"')
          ? bureau()
          : events(origin);
    const result = raw ? all : all.filter((doc) => !doc._id.includes('.'));
    res.writeHead(200, { 'content-type': 'application/json' });
    res.end(JSON.stringify({ result }));
    return;
  }

  res.writeHead(404);
  res.end();
});

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  server.listen(0, '127.0.0.1', () => {
    console.log(server.address().port);
  });
}
