/**
 * « Mise en ligne », the screen of the Studio with the button that puts the
 * site online — `studio/tools/release.ts`, and the webhook and the workflow it
 * depends on. The Studio is another package, so its files are loaded by path.
 */

import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

import type * as Release from '../../studio/tools/release';

const root = path.resolve(import.meta.dirname, '../..');
const { CONTENT_TYPES, releaseState } = (await import(
  /* @vite-ignore */ path.join(root, 'studio/tools/release.ts')
)) as typeof Release;

const at = (minutes: number): string => new Date(Date.UTC(2026, 0, 1, 12, minutes)).toISOString();
const now = Date.parse(at(30));
const run = (created: number, status = 'completed', conclusion: string | null = 'success') => ({
  status,
  conclusion,
  created_at: at(created),
  updated_at: at(created + 3),
});

describe('what the screen says', () => {
  it.each([
    ['online', { changedAt: at(10), requestedAt: null, run: run(11) }],
    ['online', { changedAt: null, requestedAt: at(10), run: run(10) }],
    ['running', { changedAt: at(29), requestedAt: at(29), run: run(28, 'in_progress', null) }],
    ['running', { changedAt: at(29), requestedAt: null, run: run(29, 'queued', null) }],
    ['starting', { changedAt: at(29), requestedAt: null, run: run(11) }],
    ['starting', { changedAt: at(5), requestedAt: at(29), run: null }],
    ['waiting', { changedAt: at(20), requestedAt: null, run: run(11) }],
    ['stalled', { changedAt: at(5), requestedAt: at(20), run: run(11) }],
    ['failed', { changedAt: at(10), requestedAt: null, run: run(11, 'completed', 'failure') }],
    ['unknown', { changedAt: at(10), requestedAt: at(10), run: undefined }],
    ['starting', { changedAt: at(10), requestedAt: at(29), run: undefined }],
  ])('%s', (name, moments) => {
    expect(releaseState({ ...moments, now }).name).toBe(name);
  });

  it('gives the time the site last went online', () => {
    expect(releaseState({ changedAt: at(10), requestedAt: null, run: run(11), now })).toEqual({
      name: 'online',
      since: at(14),
    });
  });
});

describe('what starts a publishing', () => {
  it('is a change to anything the Studio can edit', async () => {
    const schema = (file: string) =>
      import(/* @vite-ignore */ path.join(root, 'studio/schemaTypes', file));
    const { pageTextsTypes } = await schema('pageTexts.ts');
    const names = [
      (await schema('event.ts')).event.name,
      (await schema('officer.ts')).officer.name,
      (await schema('siteTexts.ts')).siteTexts.name,
      ...pageTextsTypes.map(({ name }: { name: string }) => name),
    ];
    expect([...CONTENT_TYPES].sort()).toEqual(names.sort());
  });

  it('asks for an environment the workflow knows', () => {
    const hook = readFileSync(path.join(root, 'studio/scripts/connect-publishing.mjs'), 'utf8');
    const workflow = readFileSync(path.join(root, '.github/workflows/deploy.yml'), 'utf8');

    expect(hook).toContain('"environment": "auto"');
    expect(workflow).toMatch(/^ {10}- auto$/m);
    // Exactly one of the two jobs answers to it, whichever site exists.
    expect(workflow).toMatch(/if: "\$\{\{ vars\.PROD_SITE_URL != '' &&.*'auto'/);
    expect(workflow).toMatch(/inputs\.environment == 'auto' && vars\.PROD_SITE_URL == ''/);
  });

  it('never carries a password in the Studio, which anybody can download', () => {
    const screen = readFileSync(path.join(root, 'studio/tools/publishSite.tsx'), 'utf8');
    expect(screen).not.toMatch(/authorization|bearer|process\.env/i);
  });
});
