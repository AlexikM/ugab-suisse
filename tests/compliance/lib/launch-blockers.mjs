/**
 * Third parties the built site contacts today that nobody agreed to, each with
 * the file that introduces it and the workstream that owns that file.
 *
 * This is not an allowlist. An allowlist says "this is fine". Every entry here
 * says the opposite: it is a defect, it has an owner, and it blocks launch. It
 * exists so the audit can stay green for work that is genuinely compliant while
 * still counting what is not, instead of a red suite that everyone learns to
 * ignore.
 *
 * **The list is empty, and that is the state to keep.** Four hosts have been
 * through it: the fonts CDN, the map embed, the form service, and `unpkg.com`,
 * which the old editing interface at `/admin/` fetched components from and
 * which left with that interface on 2026-12-14. The last test in
 * `third-party-requests.test.mjs` is an ordinary assertion now: an entry added
 * here fails it, and must also be admitted to on the privacy page
 * (`preLaunchExceptions` in `src/i18n/legal.ts`) and written into
 * `docs/pre-launch-checklist.md` — a test holds each of those two as well.
 */

/**
 * @typedef {object} Blocker
 * @property {string} host        Hostname contacted.
 * @property {string} introducedBy Source file that introduces it.
 * @property {string} owner       Which workstream owns that file.
 * @property {string} effect      What the visitor's browser actually hands over.
 * @property {string} fix         What has to change.
 */

/** @type {Blocker[]} */
export const LAUNCH_BLOCKERS = [];

export const blockedHosts = () =>
  [...new Set(LAUNCH_BLOCKERS.map((blocker) => blocker.host))].sort();

export const describeBlockers = () =>
  LAUNCH_BLOCKERS.map(
    (blocker) =>
      `  ${blocker.host}\n` +
      `    introduced by : ${blocker.introducedBy}\n` +
      `    owned by      : ${blocker.owner}\n` +
      `    effect        : ${blocker.effect}\n` +
      `    fix           : ${blocker.fix}`,
  ).join('\n\n');
