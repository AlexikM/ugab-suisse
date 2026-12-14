import { defineCliConfig } from 'sanity/cli';

export default defineCliConfig({
  api: {
    projectId: process.env.SANITY_STUDIO_PROJECT_ID ?? '',
    dataset: process.env.SANITY_STUDIO_DATASET ?? 'production',
  },
  // Where Sanity serves the Studio: https://ugab-suisse.sanity.studio. Sanity
  // hosts it, at no cost and on no server of ours; `npm run deploy` sends a new
  // version there. Written down so that a deploy never asks for a name and
  // never lands at a second address by accident.
  studioHost: 'ugab-suisse',
  // The identifier Sanity gave that deployment on 2026-12-14, so the next
  // deploy replaces it rather than asking which application is meant.
  deployment: {
    appId: 'vn3b0x8e0o2bd633o8xtpruw',
  },
});
