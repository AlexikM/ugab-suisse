/**
 * Makes « Publier » and « Mettre le site en ligne » start a publishing.
 *
 * Creates, or brings up to date, one webhook in the Sanity project: when
 * published content changes, Sanity asks GitHub to run `deploy.yml`. Run it
 * once, and again when the GitHub token is replaced or the project is
 * transferred.
 *
 *   SANITY_PROJECT_ID     the project
 *   SANITY_ADMIN_TOKEN    a token allowed to manage the project's webhooks
 *   GITHUB_DISPATCH_TOKEN a fine-grained GitHub token for this repository
 *                         alone, with « Actions: read and write » and nothing
 *                         else. It cannot change the code.
 *
 * The GitHub token is kept by Sanity, where the project's administrators can
 * reach it. That is why it must be able to do so little.
 */

import { CONTENT_TYPES } from '../tools/release.ts';

const NAME = 'Mise en ligne du site';
const REPOSITORY = 'AlexikM/ugab-suisse';

const needed = (name) => {
  const value = (process.env[name] ?? '').trim();
  if (value === '') {
    console.error(`${name} is not set. See the top of studio/scripts/connect-publishing.mjs.`);
    process.exit(1);
  }
  return value;
};

const project = needed('SANITY_PROJECT_ID');
const sanityToken = needed('SANITY_ADMIN_TOKEN');
const githubToken = needed('GITHUB_DISPATCH_TOKEN');

const hooks = `https://api.sanity.io/v2021-10-04/hooks/projects/${project}`;

async function sanity(url, options = {}) {
  const response = await fetch(url, {
    ...options,
    headers: { Authorization: `Bearer ${sanityToken}`, 'Content-Type': 'application/json' },
  });
  if (!response.ok) {
    throw new Error(`Sanity answered ${response.status}: ${await response.text()}`);
  }
  return response.json();
}

const hook = {
  name: NAME,
  description: 'Starts deploy.yml on GitHub. Set up by studio/scripts/connect-publishing.mjs.',
  url: `https://api.github.com/repos/${REPOSITORY}/actions/workflows/deploy.yml/dispatches`,
  dataset: 'production',
  apiVersion: 'v2025-02-19',
  httpMethod: 'POST',
  includeDrafts: false,
  isDisabledByUser: false,
  headers: {
    Accept: 'application/vnd.github+json',
    Authorization: `Bearer ${githubToken}`,
    'X-GitHub-Api-Version': '2022-11-28',
  },
  rule: {
    on: ['create', 'update', 'delete'],
    filter: `_type in ${JSON.stringify([...CONTENT_TYPES, 'siteRelease'])}`,
    // The body GitHub expects. `auto` is production once there is one.
    projection: '{"ref": "main", "inputs": {"environment": "auto"}}',
  },
};

const existing = (await sanity(hooks)).find(({ name }) => name === NAME);
const saved = existing
  ? await sanity(`${hooks}/${existing.id}`, { method: 'PATCH', body: JSON.stringify(hook) })
  : // The kind of webhook is said once, at birth: an update that repeats it is refused.
    await sanity(hooks, { method: 'POST', body: JSON.stringify({ type: 'document', ...hook }) });

console.log(`${existing ? 'Updated' : 'Created'} the webhook « ${saved.name} » (${saved.id}).`);
