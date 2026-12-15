import { event } from './event';
import { officer } from './officer';
import { pageTextsTypes } from './pageTexts';
import { siteTexts } from './siteTexts';

/**
 * Everything the Comité can edit: two kinds of fiche, one fiche of texts per
 * page, and the one fiche that holds the contact details, the key figures and
 * the sponsorship amounts. Nothing else.
 */
export const schemaTypes = [event, officer, ...pageTextsTypes, siteTexts];
