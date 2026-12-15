# Publier un événement

*Pour le Comité. Comptez vingt minutes la première fois, cinq ensuite.*

## L'événement existe à deux endroits

C'est la première chose à comprendre, et elle ne changera pas.

Un événement vendu en ligne existe **deux fois** : comme une annonce sur le site,
et comme une billetterie chez Infomaniak. Le titre, la date, le lieu et les
tarifs se saisissent des deux côtés. Comptez cinq minutes de plus par événement,
trois à cinq fois par an.

Cela paraît absurde et ce ne l'est pas. Le site n'a pas de serveur : c'est ce qui
lui permet de fonctionner sans entretien pendant des années, et c'est aussi ce
qui l'empêche de créer quoi que ce soit chez le prestataire. Faire écrire l'un
par l'autre a été étudié et écarté — voir
[PRD 6](../prd/06-ticketing.md) — parce qu'une billetterie créée
automatiquement n'est pas une billetterie vendable : il reste toujours à ouvrir
le prestataire pour choisir les moyens de paiement, les dates d'ouverture et de
clôture, et le texte du courriel de confirmation. La visite a lieu de toute
façon.

**L'ordre compte.** Créez d'abord la billetterie, puis l'annonce : l'identifiant
que vous collerez dans la fiche n'existe pas avant.

## Avant de commencer

Réunissez ces éléments — vous n'aurez pas à chercher en cours de route :

- Le **titre**, la **date et l'heure**, le **lieu et l'adresse complète**
- Une **photo principale** : JPEG, format paysage, 1920 × 1080 minimum
- Le **programme** : déroulé, intervenants, dress code, informations pratiques
- Les **tarifs**, tels que vous voulez les voir affichés
- L'**identifiant de la boutique** de billetterie, si elle est déjà créée

Si un élément manque, publiez quand même : seuls le titre, la date et le lieu
sont obligatoires. Vous compléterez plus tard.

## Les étapes

### D'abord, la billetterie

1. **Ouvrez la billetterie Infomaniak**, dans le même compte que l'hébergement —
   il n'y a pas d'identifiant supplémentaire à retenir. Voir la
   [carte des comptes](carte-des-comptes.md), fiche 8.
2. **Créez l'événement** : titre, date, lieu, et un tarif par catégorie de
   billet — par personne, par couple, table VIP. Toutes les catégories tirent sur
   la **même capacité de salle**, ce qui est précisément ce qu'un lien de
   paiement par tarif ne sait pas faire.
3. **Choisissez les moyens de paiement** — TWINT, PostFinance, carte — et les
   **dates d'ouverture et de clôture des ventes**. Voir plus bas pourquoi la
   clôture compte.
4. **Testez avant d'annoncer.** La configuration est propre à chaque événement :
   [Tester la billetterie](tester-la-billetterie.md), à faire avant chaque
   grande soirée et pas seulement la première fois.
5. **Relevez l'identifiant de la boutique.** C'est ce que vous collerez dans la
   fiche.

### Ensuite, l'annonce

6. **Ouvrez** <https://ugab-suisse.sanity.studio> et connectez-vous : avec votre
   compte Google, ou avec une adresse e-mail et un mot de passe. Utilisez
   toujours la même méthode, celle de l'adresse à laquelle vous avez été invité.
7. Dans le menu de gauche, cliquez sur **Événements**, puis sur le bouton
   **Créer** (le crayon, en haut de la liste).
8. **Remplissez les champs.** Chaque champ porte une explication sous son
   intitulé — lisez-la en cas de doute, elle a été écrite pour vous.
9. Après le titre et la date, cliquez sur **Générer** à côté de « Adresse de la
   page ». C'est la fin de l'adresse de l'annonce sur le site ; ne la modifiez
   plus une fois l'annonce publiée, elle figure sur les invitations.
10. **Collez l'identifiant de la boutique** dans « Identifiant de la boutique ».
    Le module de réservation s'affiche alors sur la page de l'événement, et c'est
    la billetterie — pas le site — qui y annonce les places encore libres.
11. **Envoyez la photo principale.** Elle sera redimensionnée automatiquement :
    n'y touchez pas avant de l'envoyer.
12. **Vous n'avez rien à enregistrer** : la fiche s'enregistre à chaque frappe,
    comme brouillon. Fermez-la et revenez-y quand vous voulez.
13. **Cliquez sur « Publier »**, en bas à droite, quand vous êtes prêt.

Si la billetterie n'est pas encore prête, publiez quand même : l'annonce
fonctionne sans, et propose au visiteur d'écrire au Comité. Vous reviendrez
coller l'identifiant plus tard.

## Les états d'une annonce

**Brouillon** — tant que vous n'avez pas cliqué sur « Publier ». Vous préparez
l'annonce ; elle n'apparaît nulle part sur le site public, et son adresse
n'existe pas encore.

**En relecture** — toujours brouillon, et une autre personne du Comité la relit
dans l'interface d'édition : tous les éditeurs voient les brouillons. C'est
l'étape qui évite les erreurs de date et les fautes de frappe sur un nom
propre : deux paires d'yeux avant que ce soit public.

**Publiée** — vous avez cliqué sur « Publier ». L'annonce rejoint le site à sa
prochaine mise à jour.

**Une annonce déjà publiée que vous modifiez** redevient un brouillon *pour ses
modifications seulement* : la version publiée reste en ligne telle quelle
jusqu'à ce que vous cliquiez de nouveau sur « Publier ».

**La mise à jour du site n'est pas instantanée.** Le site est fait de pages
figées, reconstruites à partir de ce que vous avez publié. « Publier » lance la
mise à jour : comptez quelques minutes. L'écran **Mise en ligne**, tout en haut,
dit où elle en est, et son bouton la relance.

## L'affiche et les images Instagram

Vous n'avez rien à dessiner. Le site fabrique les images à partir de la
fiche, en **trois affiches** au choix :

- **Deux tons** : la photo en bleu, sur toute la page ;
- **Photo ronde** : fond clair, la date en grand, la photo dans un rond ;
- **Bandeau** : fond clair, la photo entière en couleurs.

Chacune existe en trois formats : **affiche A4**, **publication Instagram** et
**story**. Elles reprennent le titre, la date, l'heure, le lieu et le tarif de
la fiche, ce qui est écrit sur l'affiche est donc toujours ce qui est écrit
sur le site. Un code QR mène à la page de l'événement.

1. Ouvrez l'annonce **publiée** dans le Studio, ouvrez le menu (les trois points
   à côté de **Publier**) et choisissez **Affiche et visuels**. La page s'ouvre
   dans un nouvel onglet.
2. Les trois formats se suivent sur la page : **Affiche A4**, **Publication
   Instagram**, **Story Instagram**. Sous l'affiche qui vous plaît, cliquez
   sur **Télécharger l'image (PNG)**.
3. Imprimez l'affiche, ou publiez l'image depuis votre téléphone.

L'adresse de cette page est celle de l'annonce, suivie de `/visuels/`. Elle
n'est liée depuis aucune page publique et les moteurs de recherche ne la
référencent pas, mais elle ne contient rien de secret.

**Pour corriger une image, corrigez la fiche**, publiez, et attendez la mise à
jour du site : les images suivent. Ce que l'affiche tire de la fiche :

- **Le titre.** S'il contient un « ? », un « ! », un « : » ou un tiret entre
  deux mots, la première partie est écrite en grand et la suite dessous. Un
  titre très long est réduit, puis coupé : un titre court se lit mieux.
- **La ligne sous le titre** est le début du résumé, jusqu'à la première
  virgule ou au premier point, s'il tient en soixante caractères. Commencez
  donc le résumé par ce qu'est l'événement : « Rencontre littéraire avec… ».
- **L'heure de fin**, si la fiche en donne une le même jour.
- **L'adresse et le tarif**, à la suite du lieu. Sans adresse dans la fiche,
  l'affiche n'en porte pas.
- **La photo** est recadrée sur son centre : placez-y le sujet. Seule
  l'affiche « Bandeau » la montre presque entière.

**« Affiche et visuels » est grisé** tant que l'annonce n'est pas publiée : les
images sont dessinées à partir de la fiche publiée.

## Ce que la billetterie prélève, et comment en tenir compte

**La commission est retenue sur nos recettes, pas ajoutée au prix de l'acheteur.**
C'est l'inverse de ce que font certains prestataires, et il vaut mieux le savoir
en fixant le prix qu'en recevant le premier versement.

| Moyen de paiement | Ce que cela nous coûte |
| --- | --- |
| Carte | 2,5 % + CHF 0,89 par billet |
| TWINT ou PostFinance | 2,5 % + CHF 0,20 par billet |
| Billet saisi depuis la console | la part fixe seulement, sans pourcentage |

Concrètement : un billet annoncé à **CHF 120** nous coûte environ **CHF 3,90**
s'il est payé par carte. Il reste donc CHF 116 pour la soirée. **Fixez le prix
affiché commission comprise** — c'est la seule façon que la recette soit celle
sur laquelle vous avez compté.

**Les ventes hors ligne ne coûtent presque rien, alors servez-vous en.** Un
billet saisi depuis la console de la billetterie ne supporte que la part fixe :
ni pourcentage, ni frais bancaires. Une table VIP à CHF 2'000 saisie à la main
coûte moins d'un franc, contre une cinquantaine si elle passe par le paiement
par carte.

C'est aussi ce qu'il faut faire d'une **réservation prise au téléphone ou à
l'entrée** : saisissez-la dans la console. Elle décompte alors les mêmes places
que les ventes en ligne, et la salle reste juste. Notée sur un carnet, elle ne
décompte rien, et la billetterie continue de vendre le siège concerné.

**Une entreprise qui veut une facture commande elle aussi dans le système**, en
choisissant le paiement sur facture. Ses places sont retenues pendant que le
virement se fait ; vous lui envoyez une facture QR depuis l'e-banking de
l'association ; l'argent arrive directement sur le compte ; vous marquez la
commande payée et les billets partent. Une table convenue par courriel, elle, ne
retient aucune place.

## Fermez les ventes avant la soirée

La date de clôture des ventes se règle dans la billetterie, au moment de créer
l'événement. Réglez-la : le traiteur est commandé plusieurs jours à l'avance, et
une place vendue la veille au soir est une place qui n'a pas de couvert.

## Le soir même, et après

**La liste d'entrée et le scan des billets** sont fournis par la billetterie :
une application gratuite qui fonctionne même sans réseau, et une liste
exportable. Le site n'y participe pas et n'a besoin de rien.

**Les exports** — Excel et PDF — servent à trois choses : préparer le placement
et le traiteur, tenir l'entrée, et rapprocher la recette au bouclement. Le
trésorier en a besoin ; voir [Exporter les dons](exporter-les-dons.md), qui
explique aussi pourquoi un **soutien ajouté à une commande de billets** arrive
dans cet export-là et non dans celui du prestataire de dons.

## Après l'événement

Revenez sur la fiche, ajoutez des photos dans la **galerie** et publiez. L'événement
rejoint alors la page « Événements passés » : c'est ce que regarde une personne
qui hésite à acheter un billet pour la prochaine soirée.

## Les points qui prêtent à confusion

**« Complet » est une exception, pas une habitude.** Quand l'événement est vendu
par la billetterie, c'est elle qui sait si la salle est pleine, et elle l'annonce
d'elle-même sur la page : vous n'avez rien à faire. Cocher la case par réflexe
masque alors une réservation qui fonctionne — sur un événement qui se vend
encore — et rien sur le site ne vous le signalera.

Elle sert dans deux cas, et ils sont réels : un événement qui ne passe pas par la
billetterie du tout, et l'urgence, quand vous voulez répondre tout de suite sans
attendre. La mention « Complet » s'affiche alors, et toute possibilité de
réserver disparaît de la page. Décochez-la si des places se libèrent.

**Les tarifs sont recopiés, et personne ne les recopie pour vous.** Le champ
« Tarifs » est ce que le visiteur lit sur la page ; le prix qu'il paie est celui
que vous avez saisi dans la billetterie. Les deux ne sont reliés par rien. C'est
volontaire — la page doit rester lisible sans JavaScript et à l'intérieur de
l'annonce elle-même, ce que le module de réservation ne sait pas faire — mais cela veut dire qu'un tarif corrigé d'un seul côté est faux de
l'autre. Corrigez toujours les deux.

**« Langue de la fiche »** — un événement en français et sa version anglaise sont
deux fiches distinctes. Créez d'abord le français ; l'anglais peut attendre.

**Supprimer une photo** — retirez-la de la fiche, puis publiez. L'interface
refuse de supprimer de sa médiathèque une photo qu'une fiche utilise encore :
c'est volontaire, l'alternative était une image cassée sur l'annonce d'un gala.

**Les langues** — le site est en français et en anglais. Il n'a pas de version
arménienne : c'est une décision du 13 décembre 2026, pas un oubli. Un nom ou un
titre peut toujours être écrit en caractères arméniens dans une fiche.

**Les billets et les dons** — le paiement se fait chez un prestataire externe,
en français, en allemand ou en anglais.

## Ce que vous ne pouvez pas faire depuis cette interface

Ajouter une page, modifier le menu, changer la mise en page ou les couleurs.
C'est volontaire : ces éléments engagent la cohérence du site et ne devraient
pas pouvoir être modifiés par erreur la veille d'un gala. Pour tout cela,
écrivez au webmaster.

## Si quelque chose ne va pas

**Presque rien n'est perdu.** L'interface garde l'historique de chaque fiche :
ouvrez la fiche, puis le menu « Historique » en haut du formulaire. Vous y voyez
qui a changé quoi, et vous pouvez **rétablir une version précédente** d'un clic.

**Cet historique est limité à quelques jours** avec la formule gratuite que le
Comité utilise. Une erreur se corrige donc dans la semaine, pas six mois plus
tard.

**Une fiche supprimée ne se rétablit pas depuis l'interface.** Ne supprimez une
annonce que si elle n'aurait jamais dû exister ; un événement passé reste en
ligne, il rejoint les archives tout seul.

En cas de doute, ne supprimez rien et signalez-le.

---

**Ne publiez jamais un événement fictif, même « pour tester ».** Le site annonce
des soirées réelles dans des lieux réels à des prix réels : une fiche de test
qui passe en ligne est une fausse annonce au nom de l'UGAB. Le site refuse
d'ailleurs de se construire si une fiche est marquée comme exemple. Pour vous
exercer, préparez un brouillon et ne le publiez pas : il ne quitte pas
l'interface.
