# Étape 3 — Collections : plan

> Plan **à valider avant de coder** (PLAYBOOK, étape 3). Source : `docs/DESIGN.md` v1.1 (ADR-01, ADR-02, ADR-07,
> §4, §5, §7) et `docs/SPEC.md` v1.1 (US-10). Milestone GitHub « Étape 3 — Collections ». Version 1 — 18/12/2026.

## But

Une collection se prépare **dans la conversation**, arrive par **une PR qui ne contient qu'elle**, se regarde en
entier sur la prévisualisation (page **Aperçu**, toi seul) et devient **tirable au merge**. Première collection :
*Zelda: The Minish Cap*. Le tirage lui-même arrive à l'étape 4 : à la fin de l'étape 3, la collection est publiée
mais l'accueil reste la page d'attente.

## Format d'une collection (ADR-01)

```
collections/minish-cap/
├── collection.json    nom, œuvre, couleur d'accent, cartes
├── logo.png           fond transparent
└── sources/01.jpg …   illustrations d'origine : 1 000 px de large au moins, 2 000 px au plus
```

```json
{
  "nom": "The Minish Cap",
  "oeuvre": "The Legend of Zelda: The Minish Cap (2004)",
  "accent": "#2f8a3c",
  "cartes": [{ "numero": 1, "titre": "Le cube de glace", "cadrage": { "x": 50, "y": 50 } }]
}
```

- L'illustration d'une carte est `sources/{numéro sur 2 chiffres}.jpg` : pas de nom de fichier à recopier.
- **`cadrage`** = le point à garder, en % de la largeur et de la hauteur de l'illustration (centre par défaut).
  Le fond d'écran (9 : 19,5) et la carte (63 : 88) sont découpés **autour de ce point**, sans sortir de l'image.
  Un seul point pour les deux : sur les illustrations de l'essai, la carte ne perd que 4 % de la largeur, le fond
  d'écran 38 % (c'est là que le cadrage compte, l'épée de Link sur la carte 3).

## Issues et PR (dans cet ordre)

### 1. `feat(US-10): format des collections et cadrage` (≈ 220 lignes de code)
| Fichier | Rôle |
|---|---|
| `src/lib/collections/format.ts` (+ tests) | Lecture et contrôle de `collection.json` : nom, œuvre, accent `#rrggbb`, au moins une carte, titre non vide, numéros entiers uniques, cadrage entre 0 et 100 ; messages en français. Sans import : lu aussi par les scripts |
| `src/lib/collections/cadrage.ts` (+ tests) | Rectangle de découpe d'un format (carte, fond d'écran) autour du point de cadrage, collé au bord s'il dépasse ; illustrations en hauteur et en largeur |

### 2. `feat(US-10): script de préparation des images et contrôle en CI` (≈ 270 lignes de code)
| Fichier | Rôle |
|---|---|
| `scripts/collections.mjs` (+ test sur une collection fabriquée) | `npm run collections` (sharp, ADR-02) : pour chaque carte, la carte en WebP 360 et 1 080 px de large, le fond d'écran 1179 × 2556 en JPEG qualité 90, le logo en WebP 400 px, dans `public/c/` ; nom = empreinte SHA-256 (illustration + cadrage + version du script) ; fichiers devenus inutiles supprimés |
| `src/lib/collections/manifeste.json` | Écrit par le script : collections, titres, couleurs et adresses des fichiers. Lu **côté serveur seulement** (ADR-02) |
| `.github/workflows/ci.yml` | Étape « Contrôle des collections » (`npm run collections -- --verifier`) : format, illustration ≥ 1 000 px de large, logo transparent, fichiers présents aux bonnes dimensions, manifeste à jour |
| `package.json` | `sharp` en dépendance de développement (déjà présent par Next.js), script `collections` |

### 2 bis. `feat(US-10): planche et cartes publiées protégées` (≈ 110 lignes de code, découpée de la PR 2 le 18/12)
| Fichier | Rôle |
|---|---|
| `scripts/collections.mjs` (+ tests) | `--planche /dossier` : la planche à te montrer avant la PR (carte, fond d'écran, titre, agrandissement du fond) ; `--base origin/main` : **aucune carte de `main` retirée ni renumérotée** (US-10) |
| `.github/workflows/ci.yml` | « Contrôle des collections » compare avec `main` |

### 3. `chore: tables collections et cartes, publication au merge` (≈ 250 lignes de code, types compris)
| Fichier | Rôle |
|---|---|
| `supabase/migrations/0002_collections.sql` | Tables `collections (slug, publiee_le)` et `cartes (id, collection, numero)`, unique `(collection, numero)` (DESIGN §4) ; RLS : lecture par les membres qui ont l'accès `gatcha` ; aucune écriture depuis le site |
| `supabase/tests/database/collections.test.sql` | pgTAP : membre → lit ; sans session ou jeton sans `gatcha` → rien ; écriture refusée |
| `scripts/publier.mjs` (+ test) | SQL qui **ajoute** les collections et cartes nouvelles du dépôt (`on conflict do nothing` : jamais de suppression), avec la date de publication |
| `.github/workflows/deploy-db.yml` | Après les migrations, étape « Publier les collections » ; lancée aussi par un changement dans `collections/` |
| `src/types/database.ts` | Types régénérés |

### 4. `feat(US-10): carte et page Aperçu` (≈ 290 lignes de code)
| Fichier | Rôle |
|---|---|
| `src/components/Carte.tsx` + `globals.css` | Recto du **cadre type** (ADR-07, valeurs de la maquette) : illustration, logo centré en haut, titre, « N° 3 / 4 », « GATCHA » doré |
| `src/lib/collections/catalogue.ts` | Collections du dépôt (manifeste) + date de publication lue en base ; `server-only` |
| `src/app/apercu/page.tsx`, `src/app/apercu/[collection]/page.tsx` | **Toi seul** (`est_proprietaire()`, sinon 404) : liste des collections du dépôt (« Publiée le … » ou « Pas encore publiée ») ; toutes les cartes en grille (3 par ligne) ; toucher une carte l'affiche en grand, toucher la carte en grand ouvre son fond d'écran plein écran (demande du 18/12, #49). Aucun tirage |
| `tests/e2e/apercu.spec.ts` | Un compte sans le rôle propriétaire reçoit une 404 ; pour **chaque collection du manifeste**, toutes ses cartes et ses fonds d'écran s'affichent. Le test ne nomme aucune collection : il couvrira Minish Cap sans être modifié |

### 5. `feat(US-10): collection Zelda: The Minish Cap` (la PR qui ne contient qu'elle)
- **4 cartes** au départ : les illustrations de l'essai du 17/12 (ton choix du 18/12) ; d'autres pourront s'ajouter
  plus tard par une PR (US-10).
- **Avant la PR**, dans la conversation : je te propose le nom, la couleur (vert `#2f8a3c` de l'essai), les titres et
  le cadrage de chaque carte, et je t'envoie la **planche** (cartes + fonds d'écran). Tu valides ou tu corriges.
- Contenu : `collections/minish-cap/`, les images de `public/c/` et le manifeste. Rien d'autre.
- Prévisualisation : Aperçu → Minish Cap, toutes les cartes et tous les fonds d'écran.
- Au merge : « Déploiement du schéma » publie `minish-cap` et ses cartes.

## Réglages à faire par toi

Aucun nouveau : la publication utilise les secrets de l'étape 2.

## Tests de validation de l'étape

- CI verte, dont « Contrôle des collections » et les tests pgTAP de `collections` et `cartes`.
- Sur l'iPhone 13 (prévisualisation de la PR 5) : Aperçu → cartes au cadre vert, logo, titres, numéros ; chaque
  fond d'écran plein écran, rien d'essentiel coupé.
- Après le merge de la PR 5 : le journal de « Déploiement du schéma » liste les cartes publiées ; l'Aperçu indique
  « Publiée le … ».

## Risques

| Risque | Parade |
|---|---|
| Fond d'écran agrandi (illustration de 1 179 px de large → × 1,6) | Jugé net à l'essai du 17/12 sur l'iPhone ; la CI refuse moins de 1 000 px de large ; la planche te le montre avant la PR |
| Carte publiée retirée ou renumérotée par erreur (historiques cassés) | Contrôle en CI contre `main` ; et la publication n'efface jamais rien en base |
| Adresse d'une image devinée | Empreinte SHA-256 dans le nom ; manifeste jamais envoyé au navigateur, sauf à toi dans l'Aperçu |
| Dépôt qui grossit | ≈ 1,2 Mo par carte (illustration, 2 cartes, fond d'écran) ; illustrations réduites à 2 000 px au plus |
| PR plus grosses que prévu (#34, étape 2 : ≈ 290 lignes annoncées, ≈ 980 réelles dont 370 de tests) | Limite de 300 lignes **de code, tests non comptés** (ton choix du 18/12) ; une PR découpée dès que son code dépasse (PR 2 → 2 et 2 bis) |

## Options écartées

- **Deux cadrages par carte** (carte et fond d'écran) : un réglage de plus à choisir pour presque rien (4 % de la
  largeur de la carte).
- **Images fabriquées au build par Vercel** : la planche et la prévisualisation pourraient différer de ce qui est
  publié, et chaque build relancerait sharp.
- **Collection d'exemple dans le dépôt pour les tests e2e** : elle serait publiée au merge. Les tests lisent le
  manifeste, quel qu'il soit.

## Suivi

- Plan validé par le merge de #36 (18/12) ; PR limitées à 300 lignes de code hors tests (choix du 18/12).
- [x] PR 1 — format des collections et cadrage : #42
- [x] PR 2 — script des images et contrôle en CI : #43 ; PR 2 bis — planche et cartes publiées protégées : #45
- [x] PR 3 — tables `collections` et `cartes`, publication au merge : #46 ; migration 0002 appliquée en production
- [x] PR 4 — carte et page Aperçu : #47 ; carte en grand puis fond d'écran (demande du 18/12) : #50 ; lien
      « Aperçu » dans le menu du propriétaire : #53
- [x] PR 5 — collection *Zelda: The Minish Cap* : #48 ; planche validée, 4 cartes publiées en production le 18/12
- **Étape terminée le 18/12/2026.**
