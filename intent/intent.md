# Intention — Gatcha

> Étape 1 du playbook : **quoi et pourquoi**, pas encore comment.
> Version 0.2 — 17/12/2026 — statut : **à valider** (0.2 : nom, page d'administration)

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

- Le **propriétaire** (administrateur) : construit les collections avec Claude, tire aussi ses cartes.
- Des **amis invités** par lien : un compte chacun, leur propre historique. Pas d'inscription libre.
- Appareil principal : **iPhone 12 mini / Safari**. Interface en **français**.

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
| 9 | Argent | **Aucun achat** : pas de monnaie, pas de paiement (proposé par Claude, à confirmer) |
| 10 | Stack | **Même stack** que les autres projets : Next.js, Tailwind, Supabase, Vercel (proposé par Claude, à confirmer) |
| 11 | Nom | **Gatcha** ; dépôt GitHub `gatcha` |
| 12 | Fabrication des collections | **Page d'administration** sur le site, réservée au propriétaire : nouvelle collection, envoi des images, aperçu de la carte et du fond d'écran, publication |

## Contraintes

- **Un site ne peut pas changer le fond d'écran lui-même** (iOS l'interdit) : il peut seulement enregistrer
  l'image dans Photos (bouton de partage « Enregistrer l'image »), puis l'utilisateur la choisit dans
  Réglages ou depuis Photos. Le parcours doit le rendre évident.
- **Illustrations verticales en haute définition** : la carte montre une partie de l'image, le fond d'écran
  l'image entière. Il faut donc des images assez hautes (format d'écran d'iPhone récent, ≈ 1290 × 2796).
- **Droits** : les illustrations appartiennent à leurs ayants droit (Nintendo, Toei, Sunrise…). Site privé
  (invités seulement), non référencé, avec la mention « projet de fan, non affilié ».
- Mobile d'abord, thème clair / sombre, aucune donnée personnelle au-delà du compte.

## Questions ouvertes (à trancher avant ou pendant la spec)

1. ~~Nom du site~~ → décision 11.
2. **Cadre type** : quels éléments (nom de la carte, collection, numéro « 3 / 24 », logo) ? Une couleur
   propre à chaque collection, ou un cadre identique partout ? → maquettes.
3. **Taille d'une collection** : nombre de cartes conseillé (10 ? 30 ?).
4. **Heure du nouveau tirage** : minuit, heure de Paris ? Tirage manqué perdu, ou cumulable ?
5. ~~Fabrication des collections~~ → décision 12.
6. **Annonce d'une nouvelle collection** aux amis (rien, bandeau sur le site, notification) ?
7. **Supabase** : nouveau projet, ou schéma dédié dans un projet existant (comme sega-db) ?

## Hors périmètre (pour l'instant)

Échanges de cartes entre amis, raretés, doublons, monnaie ou achats, application native.
