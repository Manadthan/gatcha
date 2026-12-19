# Étape 5 — Mes cartes et fonds d'écran : plan

> Plan **à valider avant de coder** (PLAYBOOK, étape 3). Source : `docs/DESIGN.md` v1.3 (ADR-02, ADR-06, ADR-07, §5)
> et `docs/SPEC.md` v1.2 (US-06 à US-09), maquettes 03, 05 à 08. Milestone GitHub « Étape 5 — Mes cartes et fonds
> d'écran ». Version 1 — 19/12/2026.

## But

Tu retrouves **toutes tes cartes** (par collection, avec les manquantes en dos de carte, ou par date), tu en ouvres
une **en grand** et tu glisses vers ses voisines, puis tu ouvres son **fond d'écran** et tu l'**enregistres** dans
Photos. Après un tirage, la carte révélée mène directement à son fond d'écran ou à ton historique. Les amis
arrivent à l'étape 6.

## Tes choix du 19/12

| Question | Choix |
|---|---|
| Glisser vers la carte voisine (US-08) | **Défilement natif** : les cartes côte à côte, l'iPhone s'arrête sur chacune (CSS scroll-snap), sans bibliothèque ; l'adresse suit la carte affichée |
| Aide « Utiliser comme fond d'écran » montrée la première fois (US-09) | **Mémorisée sur l'appareil** (navigateur), rien en base ; revue une fois sur un nouvel appareil |
| Barre d'onglets « Tirer » / « Mes cartes » | **Accueil et Mes cartes** (maquettes 01, 04, 05) ; les autres écrans gardent leur bouton retour |

## Issues et PR (dans cet ordre)

### 1. `feat(US-07): mes cartes par collection et par date` — #70 (≈ 250 lignes de code)
| Fichier | Rôle |
|---|---|
| `src/lib/cartes/historique.ts` (+ tests) | Pur : collections publiées + tes tirages → par collection (cartes dans l'ordre du numéro, manquantes réduites à leur **numéro** : aucune image envoyée, ADR-02) et par date (plus récente d'abord, date du tirage à Paris : « 17 décembre ») |
| `src/app/cartes/page.tsx` | « Mes cartes » (maquette 05) : « Par collection » / « Par date » (`?vue=date`) ; logo, « 3 / 4 », grille de 3 ; carte obtenue → `/cartes/{carte}` ; manquante en dos avec « N° 4 », sans lien |
| `src/components/DosDeCarte.tsx` | Numéro facultatif en haut du dos (maquette 05) |
| `src/components/BarreOnglets.tsx` | « Tirer » (`/`) et « Mes cartes » (`/cartes`), onglet actif en or ; sur l'accueil et Mes cartes |
| `tests/e2e/cartes.spec.ts` | Grille, dos des manquantes sans image, vue par date, onglets |

### 2. `feat(US-08): carte en grand, glisser vers la voisine` — #71 (≈ 200 lignes de code)
| Fichier | Rôle |
|---|---|
| `src/app/cartes/[carte]/page.tsx` | Page introuvable si la carte n'est pas à toi (US-09 : « que mes cartes ») ; « ‹ Mes cartes » (maquette 06) |
| `src/components/CarteEnGrand.tsx` | Client : tes cartes de la collection côte à côte (scroll-snap), ouverte sur la carte demandée ; points de position ; titre, « The Minish Cap · N° 1 / 4 · tirée le 17 décembre » ; « Fond d'écran » ; adresse mise à jour en glissant (`history.replaceState`) |
| `tests/e2e/carte.spec.ts` | Ouverture depuis la grille, glisser vers la voisine (titre et adresse), carte d'un autre ou manquante → page introuvable |

### 3. `feat(US-09): fond d'écran et enregistrement` — #72 (≈ 200 lignes de code)
| Fichier | Rôle |
|---|---|
| `src/app/cartes/[carte]/fond/page.tsx` | Introuvable si la carte n'est pas à toi ; illustration seule plein écran (1179 × 2556, sans cadre ni logo, maquette 07) |
| `src/components/FondEcran.tsx` | Client : toucher l'image masque ou montre « Fermer », « Enregistrer » et « ? » |
| `src/components/EnregistrerFond.tsx` | Repris de l'essai de l'étape 1 (ADR-06, vérifié sur l'iPhone le 18/12) ; fichier `gatcha-minish-cap-03.jpg` ; après l'enregistrement, l'aide la première fois |
| `src/components/AideFond.tsx` + `src/lib/fond/aide.ts` (+ tests) | Aide en 3 étapes (maquette 08), « Compris » ; « déjà vue » gardée dans le navigateur (sans erreur en navigation privée) ; rouverte par « ? » |
| `tests/e2e/fond.spec.ts` | Image ≥ 1179 × 2556, boutons masqués au toucher, téléchargement sur ordinateur (nom du fichier), aide la 1ʳᵉ fois seulement, carte d'un autre → introuvable |

### 4. `feat(US-06): boutons de la carte révélée` — #73 (≈ 40 lignes de code)
| Fichier | Rôle |
|---|---|
| `src/components/Retournement.tsx`, `src/app/actions/tirage.ts` | « Voir en fond d'écran » (`/cartes/{carte}/fond`) et « Mon historique » (`/cartes`) remplacent « Retour à l'accueil » (maquette 03) ; l'action renvoie aussi l'identifiant de la carte |
| `tests/e2e/tirage.spec.ts` | Tirage → « Voir en fond d'écran » → le fond de la carte tirée ; « Mon historique » |

## Réglages à faire par toi

Aucun : aucune migration (les tirages et la RLS de l'étape 4 suffisent).

## Tests de validation de l'étape

- CI verte, dont les tests e2e des 4 PR (WebKit).
- Sur l'iPhone 13, en production après la PR 4 : tirage → « Voir en fond d'écran » → « Enregistrer » →
  « Enregistrer l'image » → l'image est dans Photos → aide → **mise en fond d'écran** ; « Mes cartes » : grille,
  dos des manquantes, « Par date » ; carte en grand, glisser vers la voisine.

## Risques

| Risque | Parade |
|---|---|
| Carte manquante dévoilée (adresse de son image dans la page) | Les manquantes ne portent que leur numéro ; test e2e : aucune image de carte manquante dans la page |
| Fond d'écran d'une carte qui n'est pas à toi | Pages `/cartes/{carte}` et `/fond` lues avec la RLS (tes tirages seulement) : introuvable sinon ; testé |
| Défilement saccadé ou mauvaise carte au départ sur Safari | Scroll-snap natif, position de départ posée avant l'affichage ; testé sous WebKit en CI, puis sur l'iPhone |
| Partage refusé par Safari | ADR-06 (fichier prêt avant le toucher), déjà vérifié le 18/12 ; repli : appui long sur l'image |
| Beaucoup de grandes images chargées dans la carte en grand | Images en `lazy`, taille choisie par le navigateur (360 ou 1 080 px) |

## Options écartées

- **Bibliothèque de carrousel** : du code en plus pour ce que Safari fait seul (choix du 19/12).
- **Aide mémorisée en base** : une migration pour un confort mineur (choix du 19/12).
- **Ouvrir les cartes manquantes** (« à découvrir ») : refusé par la spec (US-07) et par ADR-02.
- **Recadrer le fond d'écran dans le navigateur** : les fonds sont déjà fabriqués au bon format par
  `npm run collections` (ADR-02).
