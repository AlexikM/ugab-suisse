/**
 * The fiche événement, as the Comité fills it in.
 *
 * The fields are in the order of the event page itself, top to bottom, and
 * their labels and help texts are the ones the Sveltia back-office carried
 * (`public/admin/config.yml`): an editor who knew the one finds the other.
 *
 * Two rules, both held by `tests/content/sanity.test.ts`:
 *
 *   1. Every field here is read by `src/lib/sanity.ts`. A field the site does
 *      not read is a box the Comité fills in for nothing.
 *   2. This file imports nothing that runs. The site's tests read it without
 *      the Studio's dependencies being installed.
 *
 * There is no « Brouillon » checkbox. A fiche is a draft until « Publier » is
 * pressed, and Sanity does not hand a draft to anybody who is not signed in.
 */

import type { PreviewValue, Rule } from 'sanity';

export const event = {
  name: 'event',
  title: 'Événement',
  type: 'document',
  fields: [
    {
      name: 'cover',
      title: 'Photo principale',
      type: 'image',
      description:
        "Facultatif, mais une fiche avec photo est nettement plus lue. Envoyez l'image telle quelle : elle est redimensionnée automatiquement.",
    },
    {
      name: 'title',
      title: 'Titre',
      type: 'string',
      description: "Le nom de l'événement, tel qu'il apparaîtra sur le site et sur l'invitation.",
      validation: (rule: Rule) => rule.required(),
    },
    {
      name: 'slug',
      title: 'Adresse de la page',
      type: 'slug',
      description:
        "La fin de l'adresse de la page sur le site. Cliquez sur « Générer » après avoir saisi le titre et la date ; ne la modifiez plus une fois l'annonce publiée.",
      options: {
        source: (doc: { title?: string; date?: string }) =>
          `${(doc.date ?? '').slice(0, 4)} ${doc.title ?? ''}`.trim(),
        maxLength: 80,
      },
      validation: (rule: Rule) => rule.required(),
    },
    {
      name: 'excerpt',
      title: 'Résumé',
      type: 'text',
      rows: 3,
      description:
        "Deux phrases. C'est ce que lit un visiteur dans la liste des événements et dans les résultats de recherche.",
      validation: (rule: Rule) => rule.required().max(300),
    },
    {
      name: 'date',
      title: 'Date et heure de début',
      type: 'datetime',
      description: "L'heure est celle de l'ordinateur sur lequel vous saisissez la fiche.",
      validation: (rule: Rule) => rule.required(),
    },
    {
      name: 'endDate',
      title: 'Date et heure de fin',
      type: 'datetime',
      description: "Facultatif. À remplir seulement si l'événement dure plusieurs jours.",
      validation: (rule: Rule) =>
        rule
          .min(rule.valueOfField('date'))
          .error('La date de fin est antérieure à la date de début.'),
    },
    {
      name: 'location',
      title: 'Lieu',
      type: 'string',
      description: 'Le nom du lieu, court : « Salle communale de Plainpalais », « Genève ».',
      validation: (rule: Rule) => rule.required(),
    },
    {
      name: 'address',
      title: 'Adresse complète',
      type: 'string',
      description: "Rue, numéro, code postal, ville. Sert à l'itinéraire proposé au visiteur.",
    },
    {
      name: 'pricing',
      title: 'Tarifs',
      type: 'string',
      description:
        "Texte libre, par exemple « CHF 150 / pers. — CHF 250 / couple ». C'est ce que le visiteur lit sur la page ; c'est chez le prestataire de billetterie qu'il paie. Les deux ne sont pas reliés : un prix corrigé ici ne l'est pas là-bas. Corrigez toujours les deux.",
    },
    {
      name: 'ticketShopId',
      title: 'Identifiant de la boutique',
      type: 'string',
      description:
        "Créez d'abord l'événement dans la billetterie Infomaniak, puis recopiez ici l'identifiant de sa boutique. Le module de réservation s'affiche alors directement sur la page, avec les places réellement disponibles. Laissez vide tant que la billetterie n'est pas prête.",
    },
    {
      name: 'ticketUrl',
      title: 'Lien de billetterie',
      type: 'url',
      description:
        "À utiliser à la place de l'identifiant ci-dessus, quand vous préférez un simple bouton qui emmène le visiteur chez le prestataire. Si les deux champs sont remplis, c'est le module de réservation qui s'affiche.",
      validation: (rule: Rule) =>
        rule.uri({ scheme: ['https'] }).error('Le lien doit commencer par https://'),
    },
    {
      name: 'soldOut',
      title: 'Complet',
      type: 'boolean',
      initialValue: false,
      description:
        "Une exception, pas une habitude. Quand l'événement est vendu par la billetterie, c'est elle qui sait si la salle est pleine et qui l'annonce d'elle-même : en cochant cette case, vous masquez une réservation qui fonctionne, et rien sur le site ne vous le signalera. Réservez-la aux événements qui ne passent pas par la billetterie.",
    },
    {
      name: 'body',
      title: 'Texte de présentation',
      type: 'array',
      description:
        "Le texte long de la page : présentation de l'événement, de l'artiste, de la cause soutenue.",
      // The same short toolbar as before: the text renders inside the event
      // page's own typography, and a volunteer cannot reach for a title style
      // that fights the design, because it is not offered.
      of: [
        {
          type: 'block',
          styles: [
            { title: 'Paragraphe', value: 'normal' },
            { title: 'Intertitre', value: 'h3' },
            { title: 'Citation', value: 'blockquote' },
          ],
          lists: [
            { title: 'Liste à puces', value: 'bullet' },
            { title: 'Liste numérotée', value: 'number' },
          ],
          marks: {
            decorators: [
              { title: 'Gras', value: 'strong' },
              { title: 'Italique', value: 'em' },
            ],
            annotations: [
              {
                name: 'link',
                title: 'Lien',
                type: 'object',
                fields: [{ name: 'href', title: 'Adresse', type: 'url' }],
              },
            ],
          },
        },
      ],
    },
    {
      name: 'programme',
      title: 'Programme',
      type: 'text',
      rows: 8,
      description:
        'Déroulé de la soirée, intervenants, tenue souhaitée, informations pratiques. Laissez une ligne vide entre chaque paragraphe.',
    },
    {
      name: 'gallery',
      title: 'Galerie photos',
      type: 'array',
      of: [{ type: 'image' }],
      options: { layout: 'grid' },
      description:
        "À remplir après l'événement. Ces photos illustrent la fiche dans « Événements passés ».",
    },
    {
      name: 'lang',
      title: 'Langue de la fiche',
      type: 'string',
      initialValue: 'fr',
      // LANGUES DU SITE — Armenian joins this list, and the Bureau's
      // biographies, when the Comité has delivered it (#9).
      options: {
        list: [
          { title: 'Français', value: 'fr' },
          { title: 'English', value: 'en' },
        ],
        layout: 'radio',
      },
      description:
        'Une fiche est écrite dans une seule langue. Pour annoncer le même événement en anglais, dupliquez la fiche et traduisez-la.',
      validation: (rule: Rule) => rule.required(),
    },
  ],
  orderings: [
    {
      title: 'Date, la plus récente en premier',
      name: 'dateDesc',
      by: [{ field: 'date', direction: 'desc' }],
    },
  ],
  preview: {
    select: { title: 'title', date: 'date', media: 'cover' },
    prepare: ({
      title,
      date,
      media,
    }: {
      title?: string;
      date?: string;
      media?: PreviewValue['media'];
    }): PreviewValue => ({
      title: title ?? 'Sans titre',
      subtitle: date
        ? new Date(date).toLocaleDateString('fr-CH', { timeZone: 'Europe/Zurich' })
        : 'Date à préciser',
      media,
    }),
  },
};
