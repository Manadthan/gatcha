# Étape 2 — Base et connexion : plan

> Plan **à valider avant de coder** (PLAYBOOK, étape 3). Source : `docs/DESIGN.md` v1.1 (§4 à §7, ADR-03, §9) et
> `docs/SPEC.md` v1.1 (US-03). Milestone GitHub « Étape 2 — Base et connexion ». Version 1 — 18/12/2026.

## But

Le schéma `gatcha` existe en production et se met à jour **au merge**, comme `sega-db`. **Toi seul** peux te
connecter au site et tu restes connecté (US-03) ; tout autre compte (ou personne) est renvoyé vers la connexion.
Les amis arrivent à l'étape 6, les cartes aux étapes 3 et 4.

## Issues et PR (dans cet ordre)

### 1. `chore: schéma gatcha, déploiement et tests de la base` (≈ 280 lignes, types générés compris)
| Fichier | Rôle |
|---|---|
| `supabase/config.toml` | Base locale (Docker, CI) : schéma `gatcha` exposé, inscriptions fermées |
| `supabase/migrations/0001_membres.sql` | Schéma `gatcha` ; table `membres` (DESIGN §4) ; fonctions `gatcha.a_acces()` (le jeton porte `gatcha` dans `app_metadata.sites`, ADR-03) et `gatcha.est_proprietaire()` ; RLS : un membre lit sa ligne, le propriétaire lit tout, rien sans `a_acces()` ; aucune écriture depuis le site |
| `supabase/tests/database/membres.test.sql` | pgTAP : sans session → rien ; jeton sans `gatcha` → rien ; ami → sa ligne seulement ; propriétaire → tout ; écriture refusée |
| `.github/workflows/deploy-db.yml` | Au merge sur `main` : applique les nouvelles migrations dans `gatcha`, suivies dans `gatcha.schema_migrations` (copie de `sega-db`, API de gestion Supabase) |
| `.github/workflows/ci.yml` | 3ᵉ tâche « Base de données (migrations, tests pgTAP) » : base jetable, tests, types à jour |
| `src/types/database.ts`, `package.json` | Types générés (`npm run db:types`) ; CLI `supabase` ; scripts `db:start`, `db:test`, `db:types` |

### 2. `chore: désigner le propriétaire` (≈ 80 lignes)
| Fichier | Rôle |
|---|---|
| `.github/workflows/proprietaire.yml`, `scripts/proprietaire.mjs` (+ test) | Tâche GitHub **lancée à la main** (Actions → « Propriétaire » → Run workflow), avec ton e-mail et ton pseudo **tapés dans le formulaire** (jamais écrits dans le dépôt, masqués dans le journal). Elle donne à ton compte ses trois sites (`["mon-site-sdlc", "sega-db", "gatcha"]`, ADR-03 étape 1) et crée ta ligne `membres` en `proprietaire`. Relançable sans effet de bord |

### 3. `feat(US-03): connexion du propriétaire` (≈ 290 lignes)
| Fichier | Rôle |
|---|---|
| `src/lib/supabase/env.ts`, `server.ts`, `navigateur.ts` (+ tests) | Clients Supabase ciblant le schéma `gatcha` (modèle `sega-db`), variables vérifiées |
| `src/lib/auth/acces.ts` (+ tests) | Règles pures : pages publiques (`/connexion`, `/bienvenue/…`), accès `gatcha` lu dans le jeton, adresse de retour |
| `src/proxy.ts` | Garde de toutes les pages : pas de session → `/connexion` ; session sans `gatcha` → `/connexion?acces=refuse` (« Ce compte n'a pas accès à Gatcha ») |
| `src/app/connexion/page.tsx`, `src/app/actions/auth.ts` | Maquette 09 : dos de carte, marque, e-mail, mot de passe ; erreur unique « E-mail ou mot de passe incorrect. » ; déconnexion de cet appareil seulement (`scope: "local"`) |
| `src/components/MenuCompte.tsx`, `src/app/page.tsx` | Initiale du pseudo en haut à droite (maquettes, choix 1) → « Se déconnecter » ; la page d'attente reste le contenu de l'accueil |
| `tests/e2e/connexion.spec.ts`, `tests/e2e/comptes.ts`, CI e2e | Base Supabase locale jetable en CI (comme nintendo-db) : mauvais mot de passe, connexion, page protégée, compte sans `gatcha` refusé, déconnexion |

La page d'essai du partage (#26) reste derrière la garde ; elle part à l'étape 5.

## Réglages à faire par toi (dans cet ordre, idéalement depuis un ordinateur)

1. **Avant le merge de la PR 1** — GitHub → `gatcha` → Settings → Secrets and variables → Actions : ajouter
   `SUPABASE_ACCESS_TOKEN` (Supabase → Account → Access Tokens : en créer un nouveau, nommé « gatcha ») et
   `SUPABASE_PROJECT_REF` (la référence du projet de `mon-site-sdlc`, celle des secrets de `sega-db`).
2. **Après le merge de la PR 1** (le schéma existe alors) — Supabase → projet de `mon-site-sdlc` → Project Settings
   → Data API → *Exposed schemas* : ajouter `gatcha`.
3. **Après le merge de la PR 2** — GitHub → Actions → « Propriétaire » → Run workflow : ton e-mail (celui de ton
   compte `mon-site-sdlc`) et ton pseudo.
4. **Avant la PR 3** — Vercel → `gatcha` → Settings → Environment Variables (Production + Preview) :
   `NEXT_PUBLIC_SUPABASE_URL` et `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, mêmes valeurs que dans `sega-db`. La clé
   secrète n'est pas nécessaire avant l'étape 6 (invitations).

## Tests de validation de l'étape

- CI verte, dont la nouvelle tâche « Base de données » ; pgTAP : RLS de `membres` et jeton sans `gatcha` refusé.
- Après le merge de la PR 1 : le journal de « Déploiement du schéma » liste `0001_membres.sql`.
- Sur l'iPhone 13 (prévisualisation de la PR 3) : mauvais mot de passe → message ; connexion → accueil avec ton
  initiale ; fermer Safari et rouvrir le lendemain → toujours connecté ; « Se déconnecter » → page de connexion.

## Risques

| Risque | Parade |
|---|---|
| Une migration Gatcha casse `mon-site-sdlc` ou `sega-db` (même projet) | Tout dans le schéma `gatcha` ; suivi dans `gatcha.schema_migrations`, jamais dans celui de Supabase ; seule écriture hors schéma : ton `app_metadata` (tâche « Propriétaire ») |
| Durée de session réglée dans le projet de `mon-site-sdlc` | Réglage commun aux trois sites ; par défaut, aucune limite. À regarder si la session expire (US-03 : plusieurs mois) |
| Prévisualisations Vercel sur la base de production | Signalé dans chaque PR qui touche la base ; aucune donnée de test écrite en production (base locale jetable en CI) |
| Docker absent de l'environnement de Claude | Tests pgTAP et e2e connectés seulement en CI : la CI fait foi |
| L'accès `gatcha` n'apparaît qu'au prochain jeton | Après la tâche « Propriétaire », te connecter (ou te reconnecter) sur Gatcha |

## Options écartées

- **Migration qui désigne le propriétaire** (premier compte, ou propriétaire de `sega.profils`) : dépend des données
  de production ou d'un autre schéma, et une base neuve (CI) n'a pas ces comptes.
- **SQL tapé dans le tableau de bord Supabase** : faisable, mais pénible depuis l'iPhone et sans trace dans le dépôt.
- **Script lancé depuis la session de Claude** (comme `nintendo-db`) : cette session n'a accès qu'au projet de
  `nintendo-db`, pas à celui de `mon-site-sdlc` (vérifié le 18/12).
- **Toutes les tables dès maintenant** : `collections` et `cartes` arrivent avec l'étape 3, `tirages` avec la 4,
  `invitations` avec la 6, chacune avec ses tests.

## Suivi

- Plan validé par le merge de #28 (18/12) ; désignation du propriétaire : tâche GitHub (choix du 18/12).
- [x] #29 — schéma `gatcha`, déploiement et tests de la base : PR #32 ; migration 0001 appliquée en production
- [x] #30 — désigner le propriétaire : PR #33
- [x] #31 — connexion (US-03) : PR #34 ; connexion vérifiée sur l'iPhone 13 (18/12)
- **Étape terminée le 18/12/2026.**
