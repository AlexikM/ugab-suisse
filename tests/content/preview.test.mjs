/**
 * What a preview must not do.
 *
 * The site can be published before it is finished — GitHub Pages needs no
 * domain, no hosting account and no credentials, so the committee can be shown
 * the real thing while `docs/infrastructure-setup.md` is still on its first
 * item. The cost of that is a **public** address carrying the committee's
 * details and, deliberately, announcements they have not published yet.
 *
 * Not indexed is the only protection a preview has, and it is two mechanisms
 * driven by one flag. Both are asserted here, and so is the flag actually
 * working — a guard that cannot distinguish the two states is not a guard.
 *
 * `src/layouts/Layout.astro` claimed for a long time that "robots.txt disallows
 * everything" while no such file existed anywhere in the repository. That is
 * the defect this file exists to stop coming back.
 */

import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { buildWithContent, readBuiltPage, repoRoot } from './helpers.mjs';

const robotsOf = (outDir) => readFileSync(path.join(outDir, 'robots.txt'), 'utf8');

test('a build nobody asked to index disallows every crawler', () => {
  const dist = path.join(repoRoot, 'dist');
  assert.ok(existsSync(path.join(dist, 'robots.txt')), 'the build produced no robots.txt');
  assert.match(robotsOf(dist), /^User-agent: \*\nDisallow: \/$/m, 'crawling is not disallowed');
});

test('every page of it also asks not to be indexed', () => {
  for (const route of ['/', '/evenements', '/don', '/contact', '/en/', '/en/don']) {
    assert.match(
      readBuiltPage(route),
      /name="robots" content="noindex/,
      `${route} does not ask to stay out of the index`,
    );
  }
});

/**
 * The other direction, which is the half that makes the first half meaningful:
 * a real launch must be able to be indexed, or the flag is decoration.
 */
test('a build asked to index says so in both places', () => {
  const build = buildWithContent('no-events', { PUBLIC_SITE_INDEXABLE: 'true' });
  assert.equal(build.status, 0, `the build failed:\n${build.output}`);

  const robots = robotsOf(build.outDir);
  assert.match(robots, /Allow: \//, 'a launch build still disallows crawling');
  assert.doesNotMatch(robots, /Disallow: \//, 'a launch build still disallows crawling');
  assert.match(robots, /^Sitemap: https:\/\/\S+\/sitemap-index\.xml$/m, 'no sitemap is offered');

  assert.doesNotMatch(
    readFileSync(path.join(build.outDir, 'index.html'), 'utf8'),
    /name="robots" content="noindex/,
    'a launch build still asks not to be indexed',
  );
});

/**
 * The Comité edits in Sanity's Studio, which Sanity serves at an address of its
 * own (`docs/editorial/sanity.md`). The site used to carry an editing interface
 * at `/admin/`, and a demonstration of it that asked for no account; both were
 * removed on 2026-12-14.
 *
 * What is asserted is that neither comes back. An official-looking editor for
 * the association, found by guessing a path, is not something a visitor should
 * meet — and `public/` is copied verbatim, so a folder put back there is in
 * every build, preview and launch alike, with nothing else to stop it.
 */
test('no editing interface is published with the site', () => {
  assert.ok(
    !existsSync(path.join(repoRoot, 'public', 'admin')),
    'public/admin/ is back, and everything under public/ is published as it is',
  );
  assert.ok(
    !existsSync(path.join(repoRoot, 'dist', 'admin')),
    'the build carries something at /admin',
  );
});
