/**
 * « Affiche et visuels » — in the menu of an event, beside « Publier ».
 *
 * The poster and the Instagram pictures are not made here: the site draws them
 * from the fiche, on the event's own address with `/visuels/` added (see
 * `../../src/lib/visuals.ts`). This only opens that page, so an editor does not
 * have to know the address exists.
 *
 * The page is part of the site, and the site is rebuilt from what is
 * published. So the action waits for a published fiche with an address, and
 * says why when there is none: opening a page that does not exist yet would
 * look like a fault.
 */
import type { DocumentActionComponent } from 'sanity';

/** Where the site is served. Staging and production are the same address today. */
export const SITE_URL = (process.env.SANITY_STUDIO_SITE_URL ?? 'https://ugabsuisse.ch').replace(
  /\/+$/,
  '',
);

export const visualsUrl = (slug: string): string => `${SITE_URL}/evenements/${slug}/visuels/`;

export const openVisuals: DocumentActionComponent = ({ published }) => {
  const slug = (published?.slug as { current?: string } | undefined)?.current?.trim();
  return {
    label: 'Affiche et visuels',
    title: slug
      ? "Ouvre la page du site qui dessine l'affiche et les images Instagram de cet événement."
      : "Publiez d'abord l'événement : l'affiche est dessinée à partir de la fiche publiée, une fois le site mis à jour.",
    disabled: !slug,
    onHandle: () => {
      if (slug) window.open(visualsUrl(slug), '_blank', 'noopener');
    },
  };
};
