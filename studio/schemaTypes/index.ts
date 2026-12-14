import { event } from './event';
import { officer } from './officer';
import { siteTexts } from './siteTexts';

/**
 * Everything the Comité can edit: two kinds of fiche, and the one fiche that
 * holds three blocks of the site's own text. Nothing else.
 */
export const schemaTypes = [event, officer, siteTexts];
