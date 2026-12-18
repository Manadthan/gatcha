# Étape 1 — Socle : plan

> Plan **à valider avant de coder** (PLAYBOOK, étape 3). Source : `docs/DESIGN.md` v1.0 §2 et §9, maquettes v0.1.
> Milestone GitHub « Étape 1 — Socle ». Version 1 — 18/12/2026.

## But

Un site Next.js **vide mais en ligne**, vérifié par une CI complète, avec un lien de prévisualisation sur chaque PR.
Plus un **essai du partage natif** de l'iPhone (ADR-06), le point le plus incertain de la conception, vérifié dès
maintenant sur ton iPhone plutôt qu'à l'étape 5.

Aucune base de données à cette étape (étape 2).

## Issues et PR (dans cet ordre)

### 1. `chore: socle Next.js` (≈ 250 lignes, sans `package-lock.json`)
| Fichier | Rôle |
|---|---|
| `package.json`, `package-lock.json`, `.nvmrc` (24) | Versions alignées sur `nintendo-db` : Next 16, React 19, TypeScript 6, Tailwind 4, ESLint 9, Prettier, Vitest, Playwright ; scripts `dev`, `build`, `lint`, `typecheck`, `test`, `check`, `e2e` |
| `tsconfig.json`, `next.config.ts`, `eslint.config.mjs`, `postcss.config.mjs`, `.prettierignore` | TypeScript strict, alias `@/`, règles de Next |
| `vercel.json` | Fonctions en région Paris `cdg1` |
| `src/app/layout.tsx` | `lang="fr"`, titre « Gatcha », **`robots: noindex, nofollow`**, police Inter, thème selon l'appareil |
| `src/app/globals.css` | **Jetons de couleur des maquettes** : `fond`, `surface`, `bordure`, `texte`, `doux`, `or`… clair et sombre (US-11 prêt) |
| `src/app/page.tsx` | Page d'attente : marque GATCHA, « Les premières cartes arrivent bientôt », mention « projet de fan » |
| `src/app/robots.ts` | `robots.txt` qui ferme tout le site |
| `.env.example`, `README.md` | Aucune variable encore ; commandes pour démarrer |

### 2. `chore: tests et CI` (≈ 200 lignes)
| Fichier | Rôle |
|---|---|
| `vitest.config.mts`, `src/app/robots.test.ts` | 1er test unitaire : `robots.txt` interdit tout |
| `playwright.config.ts`, `tests/e2e/accueil.spec.ts` | iPhone 13 390 × 844 (iPhone 12 mini 375 × 812 jusqu'à #24) ; Chromium ici, **WebKit en CI** ; la page d'attente s'affiche, `noindex` présent, aucun défilement horizontal |
| `.github/workflows/ci.yml` | Deux tâches : « Lint, types, tests, build » et « Tests e2e (iPhone 13, Chromium + WebKit) », avec les parades de nintendo-db (cache des navigateurs, second essai d'installation) |

### 3. `feat: essai du partage natif (ADR-06)` (≈ 150 lignes, provisoire) — **proposé en plus de DESIGN §9**
| Fichier | Rôle |
|---|---|
| `public/essai/fond.jpg` | Image **neutre** 1179 × 2556 (dégradé + « GATCHA ») : on essaie le mécanisme, sans illustration sous droits |
| `src/app/essai-partage/page.tsx` + composant client | Image plein écran ; le fichier est préparé dès l'ouverture ; « Enregistrer » appelle `navigator.share({ files })` dans le toucher ; repli : téléchargement ; message en cas d'échec |
| `tests/e2e/essai-partage.spec.ts` | Le bouton appelle le partage avec un fichier `gatcha-essai.jpg` de type `image/jpeg` (partage simulé : la CI n'a pas d'iPhone) |

Page retirée à l'étape 5, quand le vrai fond d'écran (US-09) la remplace.

## Réglages à faire par toi

1. **Créer le projet Vercel** (dès maintenant, depuis l'iPhone ou un ordinateur) : vercel.com → *Add New… →
   Project* → importer `Manadthan/gatcha` → *Deploy*, sans rien changer. Le premier déploiement de `main` peut
   échouer tant que la PR 1 n'est pas mergée (il n'y a encore que des documents) : c'est normal. Ensuite chaque PR
   aura son lien `https://gatcha-git-<branche>-manadthan.vercel.app`.
2. **Protéger `main`** (GitHub → Settings → Branches) en exigeant les deux tâches de la CI. Sur un compte GitHub
   gratuit, cette protection n'existe pas pour un dépôt privé : la règle « jamais de commit sur `main` » reste
   alors tenue par Claude.

Les autres réglages (schéma exposé `gatcha` dans Supabase, secrets GitHub, variables Vercel) attendent l'étape 2.

## Tests de validation de l'étape

- `npm run check` vert (lint, types, Vitest) et sortie montrée dans chaque PR ; CI verte (WebKit compris).
- Sur l'iPhone : la prévisualisation s'ouvre, la page n'est pas référencée (`noindex`), et **« Enregistrer » de
  la page d'essai range l'image dans Photos** (depuis Safari, puis depuis l'icône de l'écran d'accueil si possible).

## Risques

| Risque | Parade |
|---|---|
| Installation de WebKit lente ou bloquée en CI | Cache et second essai, repris de nintendo-db (pannes connues) |
| Partage refusé par Safari | C'est le but de l'essai : on corrige ADR-06 avant l'étape 5 si besoin (repli : appui long sur l'image) |
| Projet Vercel pas encore créé | Pas de lien de prévisualisation : la PR le signale, on teste après sa création |

## Options écartées

- Partir d'un modèle `create-next-app` sans le relire : on écrit les fichiers nécessaires seulement, alignés sur nintendo-db.
- Supabase dès l'étape 1 : la connexion et le schéma `gatcha` forment l'étape 2.
- Tester le partage seulement à l'étape 5 : trop tard si ADR-06 ne tient pas.

## Suivi

- Plan validé par le merge de #18 (18/12), essai du partage compris.
- [x] #19 — socle Next.js : PR #22 (préréglage Next.js imposé dans `vercel.json` : projet Vercel créé avant le code)
- [x] #20 — tests et CI : PR #23 (lockfile fait avec npm 11 : npm 10 plante sur les dépendances de Vitest)
- [x] #24 — cible iPhone 13 au lieu de l'iPhone 12 mini (demande du 18/12) : PR #25
- [x] #21 — essai du partage natif : PR #26 ; **ça marche** dans Safari sur l'iPhone 13 (`docs/essais/2026-12-18-partage-iphone.md`)
