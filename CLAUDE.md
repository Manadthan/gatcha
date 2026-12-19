# CLAUDE.md — Gatcha

Lu par Claude au début de chaque session. Court par principe : les détails sont dans les documents.

## Objectif

Site de **cartes à tirer** : chaque jour, un ami invité tire **une carte** dans la collection de son choix
(jeux vidéo, mangas, films : *Zelda: The Minish Cap*, *DBZ film 13*, *Cowboy Bebop, le film*…). Toutes les
cartes partagent un **cadre type** ; un clic sur une carte ouvre l'**illustration plein écran au format iPhone**,
à enregistrer comme fond d'écran. Le propriétaire prépare les collections **avec Claude** : une PR par collection, publiée par son merge
(pas de page d'administration).

**Projet d'apprentissage** du SDLC avec Claude : explique brièvement *pourquoi* tu fais chaque choix et fais
valider les décisions importantes (questions à choix). Le propriétaire travaille surtout depuis l'app Claude sur
**iPhone 13** (390 × 844, Safari iOS) : réponses courtes, pas de commandes à taper sur son ordinateur.
Interface en **français**.

## Méthode

Suivre **`PLAYBOOK.md`** : intention → spec → design/maquettes → plan → PR → revue → déploiement → bilan.

## Documents de référence

| Fichier | Contenu | Statut |
|---|---|---|
| `PLAYBOOK.md` | Méthode SDLC appliquée au projet | v1.0 à valider |
| `intent/intent.md` | Problème, résultat attendu, décisions | v1.3 validée |
| `docs/SPEC.md` | User stories US-01 à US-12 + critères d'acceptation (= définition de « terminé ») | v1.2 validée |
| `docs/DESIGN.md` | Stack, ADR-01 à 07, modèle de données, pages, sécurité, tests, risques, plan par étapes | v1.3 validée |
| `docs/MAQUETTES.md` | 10 écrans iPhone (`docs/maquettes/`) et choix de mise en page | v1.1 validée |
| `docs/essais/` | Essais avant la spec (17/12 : cartes, cadre métal, fond d'écran recadré sur l'iPhone) | fait |
| `docs/avancement/` | Plan et avancement de l'étape en cours (un fichier par étape) | à jour |

## Règles de travail

- **Jamais de commit direct sur `main`** (seule exception : le commit de départ du dépôt vide, 17/12/2026).
  Une issue → une branche → une PR → revue du propriétaire → merge par le propriétaire.
- Branches : `feat/us-xx-…`, `fix/…`, `docs/…`, `chore/…`. Commits **Conventional Commits**.
- PR petites : **< 300 lignes de code, tests non comptés** (choix du 18/12 ; au-delà, découper). Elles décrivent les
  critères couverts **et ce qui n'a pas été vérifié**.
- **Donner le lien de prévisualisation Vercel dès l'ouverture d'une PR** (une fois le projet Vercel créé) :
  `https://gatcha-git-<branche, / remplacés par ->-manadthan.vercel.app`.
- **Plan validé avant de coder** chaque étape. Toute fonctionnalité arrive avec ses tests ; CI verte avant merge.
- Bug : d'abord un test qui échoue, puis la correction sans modifier le test.
- Aucun secret dans le dépôt. Une demande qui contredit l'intention, SPEC ou DESIGN : le signaler et mettre le
  document à jour d'abord.
- Prettier seulement sur les `.ts`/`.tsx` modifiés, jamais sur `docs/*.md`.

## Stack et commandes

Next.js 16 (App Router, TypeScript strict) · Tailwind 4 · ESLint · Prettier · Vitest · Playwright · GitHub Actions ;
Vercel (région Paris `cdg1`,
`vercel.json`). Couleurs en jetons clair/sombre dans `src/app/globals.css` (`fond`, `surface`, `bordure`, `texte`,
`doux`, `or`, `or-texte`, `sur-or`) : jamais de couleur en dur dans un composant.

```
npm run dev        # serveur local
npm run check      # lint + types + tests unitaires : avant chaque commit, sortie montrée
npm run build      # build de production
npm run e2e        # Playwright 390 × 844 (iPhone 13) sur le build (Chromium ici ; WebKit seulement en CI) ;
                   # base locale requise : npx supabase start, puis .env.local (voir .env.example)
npm run collections  # images des collections (public/c/) et manifeste ; --planche /dossier : planche à montrer
                     # avant la PR ; --verifier --base origin/main : contrôle sans rien écrire (CI)
npm run db:start   # base Supabase locale (Docker) ; dans la session de Claude, lancer `dockerd` d'abord
npm run db:test    # tests pgTAP (supabase/tests/database/)
npm run db:types   # régénérer src/types/database.ts après une migration
```

Tests unitaires à côté du code (`*.test.ts`), tests e2e dans `tests/e2e/` (comptes de test créés sur la base locale
par `global-setup.ts`, session du propriétaire ouverte une fois par `connexion.setup.ts`). CI (`.github/workflows/ci.yml`) :
« Lint, types, tests, build », « Tests e2e (iPhone 13, Chromium + WebKit) » et « Base de données (migrations,
tests pgTAP) » ; lire chaque tâche avant de
dire « CI verte ». Installer avec **npm 11** (celui de Node 24) : npm 10 échoue sur les dépendances de Vitest
(« Cannot read properties of null (reading 'edgesOut') », 18/12).

Base : schéma **`gatcha`** du projet Supabase de `mon-site-sdlc` (partagé avec `sega-db`). Le schéma évolue
**uniquement** par `supabase/migrations/`, appliquées en production au merge par `.github/workflows/deploy-db.yml`
(suivi dans `gatcha.schema_migrations`). Une migration appliquée ne se modifie jamais : on en ajoute une. Rien
n'est écrit hors du schéma `gatcha`. Les prévisualisations Vercel partagent la base de production : le signaler
dans toute PR qui touche la base.

Connexion (US-03, ADR-03) : `src/proxy.ts` garde **toutes** les pages (sauf `/connexion`, `/bienvenue/…`) avec les
règles pures de `src/lib/auth/acces.ts` ; un compte doit porter `gatcha` dans `app_metadata.sites`. Clients
Supabase : `src/lib/supabase/` (schéma `gatcha`).

Collections (étape 3, ADR-01, ADR-02) : `collections/{slug}/` (`collection.json`, `logo.png`, `sources/NN.jpg`) ;
`npm run collections` fabrique `public/c/` et `src/lib/collections/manifeste.json` (lu côté serveur seulement) ;
publiées au merge par `deploy-db.yml` (`scripts/publier.mjs` : ajout, jamais de suppression). Recto du cadre type :
`src/components/Carte.tsx`. Aperçu `/apercu` (propriétaire seul, `estProprietaire()`, sinon 404).

Tirage (étape 4, ADR-04) : `gatcha.tirer()` choisit et enregistre (une carte par jour de Paris pour un ami ; sans
limite pour le propriétaire, SPEC v1.2) ; accueil `src/app/page.tsx` (`src/lib/collections/accueil.ts`, `src/lib/tirage/`),
page `/tirer/{collection}` (`src/components/Retournement.tsx`, action `src/app/actions/tirage.ts`). Tâche GitHub
« Remettre mes tirages à zéro » (`remise-a-zero.yml`) : tirages du propriétaire seulement. Tests e2e : un compte de
tirage par navigateur (`tests/e2e/comptes.ts`).

## Avancement

- [x] Phase 1 — Intention : `intent/intent.md` v1.2
- [x] Phase 2 — Essai sur l'iPhone (17/12) ; spec v1.0, design v1.0 et maquettes v1.0 (dont le **cadre type**) validés
- [x] Phase 3 — Issues de l'étape 1 (#19 à #21), milestone « Étape 1 — Socle »
- [ ] Phase 4+ — Développement par étapes
  - [x] Étape 1 — Socle (`docs/avancement/etape-01.md`) : #22 #23 #25 #26 ; partage natif vérifié sur l'iPhone 13
  - [x] Étape 2 — Base et connexion (`docs/avancement/etape-02.md`) : #32 #33 #34 ; connexion vérifiée sur l'iPhone 13
  - [x] Étape 3 — Collections (`docs/avancement/etape-03.md`) : #42 #43 #45 #46 #47 #48 #50 #53 ; *Minish Cap* publiée
  - [x] Étape 4 — Tirage (`docs/avancement/etape-04.md`) : #62 à #67 ; tirage vérifié sur l'iPhone 13
  - [ ] Étape 5 — Mes cartes et fonds d'écran (`docs/avancement/etape-05.md`) : plan #69, PR #70 à #73
- [ ] Bilan : `docs/BILAN.md`
