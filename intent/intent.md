# Intention — Gatcha

> Étape 1 du playbook : **quoi et pourquoi**, pas encore comment.
> Version 1.3 — 18/12/2026 — statut : **validée** au merge de cette version (0.2 : nom, page d'administration ;
> 1.0 : questions ouvertes tranchées ; 1.1 : essai sur l'iPhone, `docs/essais/2026-12-17-iphone.md` ;
> 1.2 : collections préparées avec Claude et publiées par PR, plus de page d'administration ;
> 1.3 : appareil principal iPhone 13 au lieu de l'iPhone 12 mini)

## Problème

Les applications de cartes à collectionner (Pokémon TCG Pocket, contenus quotidiens de Nintendo Today)
donnent envie de revenir chaque jour, mais elles restent enfermées dans une seule licence et leurs cartes
ne servent à rien en dehors de l'application. Le propriétaire veut le même plaisir du tirage, **toutes
licences confondues** (jeux vidéo, mangas, films d'animation), avec des cartes **utiles** : chacune est
aussi un **fond d'écran de smartphone**.

## Résultat attendu

- Chaque jour, l'utilisateur **tire une carte** dans la collection de son choix, avec une petite mise en
  scène (carte retournée).
- Les collections **arrivent au fil du temps** : par exemple *Zelda: The Minish Cap*, puis
  *Dragon Ball Z : L'Attaque du dragon* (film 13), puis *Cowboy Bebop, le film*.
- Toutes les cartes partagent un **cadre type**, réutilisé d'une collection à l'autre ; seule
  l'illustration (et le texte) change.
- L'utilisateur consulte son **historique** (cartes obtenues, par collection, avec sa progression).
- Un clic sur une carte ouvre l'**illustration en plein écran, au format iPhone, sans cadre**, prête à
  être enregistrée puis choisie comme fond d'écran.

## Utilisateurs

- Le **propriétaire** : prépare les collections avec Claude (dans la conversation), tire aussi ses cartes.
- Des **amis invités** par lien : un compte chacun, leur propre historique. Pas d'inscription libre.
- Appareil principal : **iPhone 13 / Safari** (iPhone 12 mini jusqu'au 18/12). Interface en **français**.

## Décisions prises (17/12/2026)

| # | Question | Décision |
|---|---|---|
| 1 | Accès | **Amis sur invitation** (lien), comme les collectionneurs de nintendo-db ; pas d'inscription libre |
| 2 | Rythme | **1 carte par jour** et par compte |
| 3 | Collections | **Plusieurs collections ouvertes** en même temps : l'utilisateur choisit dans laquelle il tire |
| 4 | Durée | **Jamais de fin** : une collection publiée reste tirable pour toujours |
| 5 | Rareté | **Toutes les cartes égales** : même chance, même cadre |
| 6 | Doublons | **Jamais** : le tirage pioche parmi les cartes que l'utilisateur n'a pas encore ; une collection complète ne se tire plus |
| 7 | Fond d'écran | **Illustration seule**, plein écran au format iPhone, sans cadre |
| 8 | Images | **Fournies par le propriétaire** (artworks, captures) ; Claude aide à les recadrer et à les monter dans le cadre |
| 9 | Argent | **Aucun achat** : pas de monnaie, pas de paiement (proposé par Claude, confirmé au merge de #2) |
| 10 | Stack | **Même stack** que les autres projets : Next.js, Tailwind, Supabase, Vercel (proposé par Claude, confirmé au merge de #2) |
| 11 | Nom | **Gatcha** ; dépôt GitHub `gatcha` |
| 12 | Fabrication des collections | ~~Page d'administration~~ (17/12) → **avec Claude, une PR par collection** (18/12) : le propriétaire envoie les illustrations, le logo et ses idées dans la conversation ; Claude prépare les fichiers de la collection (images, titres, couleur, cadrage) dans le dépôt et montre une planche ; le propriétaire voit la collection dans le vrai site sur le **lien de prévisualisation Vercel** ; **son merge la publie**. Aucune page d'administration sur le site |
| 13 | Cadre type | **Même cadre pour toutes les collections**, avec une **couleur d'accent propre à chaque collection** (choisie avec Claude) ; éléments et dessin : maquettes |
| 14 | Taille d'une collection | **Libre** : le propriétaire choisit le nombre de cartes à chaque collection |
| 15 | Heure du tirage | **À minuit, heure de Paris** : une carte par jour du calendrier, même règle pour tous |
| 16 | Jour manqué | **Perdu** : les tirages ne s'accumulent pas |
| 17 | Annonce | **Étiquette « Nouveau »** : une collection récente apparaît en tête à la prochaine visite ; notifications plus tard, peut-être |
| 18 | Supabase | **Schéma `gatcha` dans le projet de `mon-site-sdlc`**, comme `sega-db` (offre gratuite : 2 projets actifs) |
| 19 | Format du fond d'écran (essai) | **Illustration recadrée** pour remplir l'écran (pas de bandes floues) ; la **zone gardée se choisit pour chaque carte**, avec Claude, et se vérifie sur la planche et la prévisualisation |
| 20 | Brillance du cadre (essai) | **Métal** : dégradé de la couleur de la collection, bords éclairés, liseré doré ; ni reflet animé, ni holo |
| 21 | Logo (essai) | Chaque collection a son **logo** (PNG à fond transparent), **centré en haut de la carte** ; jamais sur le fond d'écran |

## Contraintes

- **Un site ne peut pas changer le fond d'écran lui-même** (iOS l'interdit) : il peut seulement enregistrer
  l'image dans Photos (bouton de partage « Enregistrer l'image »), puis l'utilisateur la choisit dans
  Réglages ou depuis Photos. Le parcours doit le rendre évident.
- **Illustrations verticales en haute définition** : la carte montre une partie de l'image, le fond d'écran
  l'image entière. Il faut donc des images assez hautes (format d'écran d'iPhone récent, ≈ 1290 × 2796).
- **Droits** : les illustrations appartiennent à leurs ayants droit (Nintendo, Toei, Sunrise…). Site privé
  (invités seulement), non référencé, avec la mention « projet de fan, non affilié ».
- Mobile d'abord, thème clair / sombre, aucune donnée personnelle au-delà du compte.
- **Comptes partagés** (décision 18) : le projet Supabase de `mon-site-sdlc` sert aussi `sega-db` ; les comptes
  des amis y existeront donc aussi. Ces deux sites devront refuser les comptes qui ne sont pas les leurs
  (à concevoir dans DESIGN, petites PR dans ces dépôts).

## Questions ouvertes

Toutes tranchées le 17/12/2026 (décisions 11 à 18). **Essai sur l'iPhone** fait le même jour (décisions 19 à 21,
`docs/essais/2026-12-17-iphone.md`) ; reste à vérifier l'enregistrement depuis Safari sur le vrai site.

## Hors périmètre (pour l'instant)

Échanges de cartes entre amis, raretés, doublons, tirages cumulés, monnaie ou achats, notifications,
application native.
