/**
 * The site, built from Sanity.
 *
 * `sanity.test.ts` holds the rules; this asks the only question that matters to
 * a visitor, of a real build: when the content comes from Sanity instead of
 * from `src/content/`, are the same pages there, with the editor's words and
 * photographs on them — and is an unpublished announcement kept off the public
 * site?
 *
 * Sanity itself is played by `fixtures/fake-sanity.mjs`, so this needs no
 * account and no network.
 */

import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { existsSync, readFileSync, rmSync } from 'node:fs';
import path from 'node:path';
import { after, before, test } from 'node:test';

import { PHOTO_HASH, TOKEN } from './fixtures/fake-sanity.mjs';
import { buildWithContent, fixturesDir, readPage, repoRoot, visibleText } from './helpers.mjs';

const copiedPhotograph = path.join(repoRoot, 'public', 'uploads', 'sanity', `${PHOTO_HASH}.jpg`);

let server;
let fromSanity;

before(async () => {
  server = spawn(process.execPath, [path.join(fixturesDir, 'fake-sanity.mjs')], {
    stdio: ['ignore', 'pipe', 'inherit'],
  });
  const port = await new Promise((resolve, reject) => {
    server.stdout.once('data', (chunk) => resolve(String(chunk).trim()));
    server.once('error', reject);
    server.once('exit', () => reject(new Error('the fake Sanity server did not start')));
  });
  fromSanity = {
    UGAB_EDITORIAL_SOURCE: 'sanity',
    SANITY_PROJECT_ID: 'fixture',
    SANITY_API_URL: `http://127.0.0.1:${port}`,
    UGAB_SHOW_DRAFTS: '',
    SANITY_READ_TOKEN: '',
  };
});

after(() => {
  server?.kill();
  // The build copies the photograph into the repository's own public/ folder,
  // which is where a real one would go. It is not ours to leave behind.
  rmSync(copiedPhotograph, { force: true });
});

// The fixture directory is not read — the content comes from the server — but
// the helper wants one named, and an empty one says so best.
const build = (env = {}) => buildWithContent('no-events', { ...fromSanity, ...env });

test('a production build publishes what the Comité published, and only that', () => {
  const site = build();
  assert.equal(site.status, 0, `the build failed:\n${site.output}`);

  const page = readPage(site.outDir, '/evenements/2099-gala-sanity/');
  const text = visibleText(page);
  assert.match(text, /Gala saisi dans Sanity/);
  assert.match(text, /CHF 150 \/ pers\./, 'a field typed in the Studio should reach the page');
  assert.match(
    page,
    /Un texte <strong>mis en gras<\/strong> par un éditeur\./,
    'the presentation text should arrive with its formatting',
  );

  assert.match(page, new RegExp(`/uploads/sanity/${PHOTO_HASH}\\.jpg`));
  assert.ok(
    existsSync(path.join(site.outDir, 'uploads', 'sanity', `${PHOTO_HASH}.jpg`)),
    'the photograph should be served by the site itself, not fetched from Sanity by a visitor',
  );
  assert.doesNotMatch(page, /127\.0\.0\.1|sanity\.io/, 'no page may point a visitor at Sanity');

  assert.match(visibleText(readPage(site.outDir, '/a-propos/')), /Anahit Exemple/);

  assert.ok(
    !existsSync(path.join(site.outDir, 'evenements', '2099-concert-en-preparation')),
    'an announcement that was never published must not be on the public site',
  );
  assert.doesNotMatch(
    visibleText(readPage(site.outDir, '/evenements/')),
    /Concert encore en préparation/,
  );
});

test('every published event has its poster page, which no visitor is led to', () => {
  // Built as the public site is: indexable. The poster page has to stay out of
  // the search results there, which is the only place the question arises.
  // No SITE_URL: a fixture build reuses the photographs the main build already
  // processed, and a different address would ask for them again, from a
  // temporary directory that does not hold them.
  const site = build({ PUBLIC_SITE_INDEXABLE: 'true' });
  assert.equal(site.status, 0, `the build failed:\n${site.output}`);

  const visuals = readPage(site.outDir, '/evenements/2099-gala-sanity/visuels/');
  for (const format of ['affiche', 'post', 'story']) {
    assert.match(visuals, new RegExp(`data-visual="${format}"`), `no ${format} on the poster page`);
  }
  for (const design of ['deux-tons', 'rond', 'bandeau']) {
    assert.match(visuals, new RegExp(`data-design="${design}"`), `no ${design} on the poster page`);
  }
  assert.match(visuals, /data-code="[01/]{400,}"/, 'each picture carries a code to the event page');
  assert.match(visuals, /Gala saisi dans Sanity/, 'the pictures are drawn from the fiche');
  assert.match(visuals, new RegExp(`/uploads/sanity/${PHOTO_HASH}\\.jpg`));
  assert.match(
    visuals,
    /&quot;site&quot;:&quot;alexikm\.github\.io&quot;/,
    'the poster names the site it sends people to',
  );
  assert.match(
    visuals,
    /<meta name="robots" content="noindex, nofollow"/,
    'the poster page asks not to be indexed or followed, even on the public site',
  );
  assert.doesNotMatch(visuals, /127\.0\.0\.1|sanity\.io/, 'no page may point a browser at Sanity');

  const event = readPage(site.outDir, '/evenements/2099-gala-sanity/');
  assert.doesNotMatch(event, /noindex/, 'the event itself is public');
  assert.doesNotMatch(
    event,
    /\/visuels/,
    'the event page must not lead visitors to the poster page',
  );

  const sitemap = readFileSync(path.join(site.outDir, 'sitemap-0.xml'), 'utf8');
  assert.match(sitemap, /2099-gala-sanity/);
  assert.doesNotMatch(sitemap, /visuels/, 'an unlisted page is not in the sitemap');

  assert.ok(
    !existsSync(path.join(site.outDir, 'evenements', '2099-concert-en-preparation', 'visuels')),
    'a draft has no poster page on the public site',
  );
});

test("the site's own copy is the Comité's where it wrote, and the approved one where it did not", () => {
  const site = build();
  assert.equal(site.status, 0, `the build failed:\n${site.output}`);

  const legal = visibleText(readPage(site.outDir, '/mentions-legales/'));
  assert.match(legal, /Rue du Fixture 7, 1200 Genève/);
  assert.match(legal, /comite@fixture\.example/);
  assert.match(
    legal,
    /Téléphone — à fournir par le Comité/,
    'a field left empty stays « à fournir »',
  );

  const home = readPage(site.outDir, '/');
  assert.match(home, /mailto:comite@fixture\.example/, 'the footer should carry the new address');
  assert.doesNotMatch(home, /contact@ugab\.ch/);
  const homeText = visibleText(home);
  assert.match(homeText, /120\s+ans de bienfaisance/);
  assert.doesNotMatch(
    homeText,
    /Fondée au Caire/,
    "the Comité's figures replace the approved list",
  );

  assert.match(visibleText(readPage(site.outDir, '/contact/')), /comite@fixture\.example/);

  const donate = visibleText(readPage(site.outDir, '/don/'));
  assert.match(donate, /Argent\s+CHF 6'500/);
  assert.match(donate, /Bronze\s+CHF 2'000/, 'a tier left alone keeps its approved amount');

  const english = visibleText(readPage(site.outDir, '/en/don/'));
  assert.match(
    english,
    /Silver\s+CHF 6'500/,
    'an amount written in French only is shown in English too',
  );
});

test("each page prints the Comité's texts where it wrote, and the approved ones where it did not", () => {
  const site = build();
  assert.equal(site.status, 0, `the build failed:\n${site.output}`);

  const home = visibleText(readPage(site.outDir, '/'));
  assert.match(home, /Un titre écrit par le Comité/);
  assert.doesNotMatch(home, /de sa diaspora depuis 1906/);
  assert.match(home, /Depuis plus d.un siècle, l.UGAB unit/, 'a blank text stays the approved one');

  const english = visibleText(readPage(site.outDir, '/en/'));
  assert.doesNotMatch(english, /Un titre écrit par le Comité/, 'no French on an English page');

  const about = readPage(site.outDir, '/a-propos/');
  assert.match(
    about,
    /<p[^>]*>Premier paragraphe &lt;b&gt;récrit&lt;\/b&gt;\.<\/p>\s*<p[^>]*>Second paragraphe récrit\.<\/p>/,
    'a blank line starts a paragraph, and what is typed is text, never markup',
  );
  assert.doesNotMatch(visibleText(about), /Boghos Nubar/);
  assert.match(visibleText(about), /Transmission/);
  assert.doesNotMatch(visibleText(about), /Excellence/);

  assert.doesNotMatch(
    visibleText(readPage(site.outDir, '/contact/')),
    /encore en préparation/,
    'a text that was never published must not be on the public site',
  );
});

test('a staging build, given a token, shows the Comité its drafts', () => {
  const site = build({ UGAB_SHOW_DRAFTS: '1', SANITY_READ_TOKEN: TOKEN });
  assert.equal(site.status, 0, `the build failed:\n${site.output}`);

  assert.match(
    visibleText(readPage(site.outDir, '/evenements/2099-concert-en-preparation/')),
    /Concert encore en préparation/,
  );
  assert.match(
    visibleText(readPage(site.outDir, '/evenements/2099-gala-sanity/')),
    /Gala saisi dans Sanity/,
  );
  assert.match(visibleText(readPage(site.outDir, '/contact/')), /Un titre encore en préparation/);
});

test('a build that cannot reach its content fails, instead of publishing an empty site', () => {
  const site = build({ UGAB_SHOW_DRAFTS: '1', SANITY_READ_TOKEN: 'wrong-token' });

  assert.notEqual(site.status, 0, 'the build should have failed but it succeeded');
  assert.match(site.output, /Sanity answered 401/);
});

test('a build asked to read Sanity without a project says what is missing', () => {
  const site = build({ SANITY_PROJECT_ID: '' });

  assert.notEqual(site.status, 0, 'the build should have failed but it succeeded');
  assert.match(site.output, /SANITY_PROJECT_ID/);
});
