/**
 * What the « Mise en ligne » screen says, decided from three moments: when the
 * content last changed, when somebody last pressed the button, and what the
 * last publishing run did. Kept apart from the screen so that it can be tested
 * without a Studio (`tests/content/release.test.ts`).
 */

/**
 * Everything the site prints. A change to any of these has to reach the site,
 * so the webhook in `../scripts/connect-publishing.mjs` names the same list.
 */
export const CONTENT_TYPES = [
  'event',
  'officer',
  'siteTexts',
  'pageTextsHome',
  'pageTextsAbout',
  'pageTextsEvents',
  'pageTextsDonate',
  'pageTextsContact',
];

/** The last run of `deploy.yml`, as GitHub's public API describes it. */
export interface Run {
  status: string;
  conclusion: string | null;
  created_at: string;
  updated_at: string;
}

export interface Moments {
  /** The last published change to any content, or null when there is none. */
  changedAt: string | null;
  /** The last time the button was pressed. */
  requestedAt: string | null;
  /** `null`: no run has ever happened. `undefined`: GitHub did not answer. */
  run: Run | null | undefined;
  now: number;
}

export type ReleaseState =
  | { name: 'unknown' }
  | { name: 'starting' }
  | { name: 'running' }
  /** Asked for, and nothing started: the link to GitHub is not working. */
  | { name: 'stalled' }
  | { name: 'failed' }
  /** Published in Sanity and not on the site, with nothing under way. */
  | { name: 'waiting' }
  | { name: 'online'; since: string | null };

/** How long a run may take to appear after it was asked for. */
const STARTS_WITHIN = 3 * 60 * 1000;

/** Two clocks, Sanity's and GitHub's, are never exactly the same. */
const CLOCKS_DIFFER_BY = 10 * 1000;

const time = (moment: string | null | undefined): number =>
  moment ? Date.parse(moment) : Number.NEGATIVE_INFINITY;

export function releaseState({ changedAt, requestedAt, run, now }: Moments): ReleaseState {
  if (run === undefined) {
    // GitHub is not answering. What was asked for a moment ago is still known.
    return { name: now - time(requestedAt) < STARTS_WITHIN ? 'starting' : 'unknown' };
  }
  if (run && run.status !== 'completed') return { name: 'running' };

  const started = time(run?.created_at) + CLOCKS_DIFFER_BY;
  const requested = time(requestedAt) > started;
  const changed = time(changedAt) > started;

  if (requested || changed) {
    const latest = Math.max(time(requestedAt), time(changedAt));
    if (now - latest < STARTS_WITHIN) return { name: 'starting' };
    return { name: requested ? 'stalled' : 'waiting' };
  }
  if (run && run.conclusion !== 'success') return { name: 'failed' };
  return { name: 'online', since: run?.updated_at ?? null };
}
