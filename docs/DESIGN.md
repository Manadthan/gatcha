# Conception — Gatcha

> Étape 2 du playbook : **comment** construire ce que décrit `docs/SPEC.md` v1.1.
> Source : `intent/intent.md` v1.3, `docs/SPEC.md` v1.2, `docs/essais/2026-12-17-iphone.md`.
>
> Version 1.3 — 19/12/2026 — statut : **validée** au merge de cette version
>
> | Version | Date | Changements |
> |---|---|---|
> | 1.3 | 19/12/2026 | ADR-04 : tirage sans limite par jour pour le propriétaire (SPEC v1.2) : colonne `hors_quota`, unique `(user_id, jour)` limité aux autres tirages |
> | 1.2 | 18/12/2026 | ADR-04 : tâche GitHub « Remettre mes tirages à zéro », pour le propriétaire seul (choix du 18/12, plan de l'étape 4) |
> | 1.1 | 18/12/2026 | Tests e2e sur l'iPhone 13 (390 × 844) ; le fond d'écran 1179 × 2556 reste (même proportion 19,5:9, plus grand que l'écran du 13 : 1170 × 2532) |
> | 1.0 | 18/12/2026 | Questions tranchées par le propriétaire : images publiques à noms introuvables (ADR-02), propriétaire seul d'abord puis les amis (§9) |
> | 0.1 | 18/12/2026 | Première version : ADR-01 à 07, données, pages, tests, plan |

## 1. Vue d'ensemble

```
iPhone ──HTTPS──▶ Vercel / Next.js (cdg1) ──▶ Supabase, projet de mon-site-sdlc
                     │                          ├─ Auth (comptes partagés, ADR-03)
                     │                          └─ schéma gatcha : membres, invitations, cartes publiées, tirages
                     └─ images des cartes : fichiers statiques du dépôt (public/c/), noms introuvables (ADR-02)

GitHub (merge sur main) ──▶ deploy-db.yml : migrations du schéma gatcha, puis publication des collections (ADR-01)
```

Deux sortes de changements : le **site** (code, cycle complet du playbook) et les **collections** (contenu
préparé avec Claude, une PR par collection, US-10). Les collections vivent **dans le dépôt** ; la base ne garde
que les comptes, la liste des cartes publiées et les tirages.

## 2. Stack

Même stack que `nintendo-db` et `sega-db`, pour réutiliser ce que le propriétaire connaît déjà.

| Élément | Choix |
|---|---|
| Application | Next.js 16 (App Router, TypeScript strict), React 19, server actions |
| Style | Tailwind 4 ; couleurs en jetons clair / sombre dans `globals.css` (US-11), jamais en dur dans un composant |
| Base, comptes | Supabase : schéma Postgres **`gatcha`** dans le projet de `mon-site-sdlc` (décision 18), RLS partout |
| Images | `sharp` (script de préparation des collections, jamais à l'exécution) |
| Hébergement | Vercel, région Paris `cdg1` ; prévisualisation à chaque PR |
| Tests | Vitest (unitaires), pgTAP (base), Playwright 390 × 844, iPhone 13 (WebKit en CI) |
| CI | GitHub Actions : lint, types, tests, build, e2e, pgTAP, contrôle des collections |

## 3. Décisions d'architecture (ADR)

### ADR-01 — Les collections vivent dans le dépôt ; la base sait lesquelles sont publiées
- Une collection = un dossier **`collections/{slug}/`** : `collection.json` (nom, couleur d'accent, œuvre,
  cartes : numéro, titre, image source, **cadrage**), le logo (`logo.png`, fond transparent) et les illustrations
  d'origine (`sources/03.jpg`…).
- Au **merge sur `main`**, la tâche `deploy-db.yml` **publie** : elle ajoute dans `gatcha.collections` et
  `gatcha.cartes` les identifiants nouveaux (jamais de suppression), avec la date de première publication.
- « Publiée » = présente en base. Sur une prévisualisation, une nouvelle collection est donc **visible dans
  l'aperçu mais pas tirable** (US-10), puisqu'elle n'est pas encore en base. Les prévisualisations partagent la
  base de production : un tirage fait sur une prévisualisation, dans une collection déjà publiée, compte.
- Identifiant d'une carte : `{slug}-{numéro sur 2 chiffres}` (`minish-cap-03`) ; jamais renuméroté (US-10).
- *Écarté* : collections en base + Storage (il faudrait une page d'administration, abandonnée en v1.2) ;
  contenu lu dans le JSON seul, sans base (un ami pourrait tirer une carte non publiée en appelant le serveur
  d'une prévisualisation).

### ADR-02 — Images préparées à l'avance, publiques mais introuvables
- Le script **`npm run collections`** (sharp), lancé par Claude en préparant une collection, fabrique pour chaque
  carte : la **carte** (illustration recadrée au format 63 × 88, WebP 360 et 1080 px de large), le **fond
  d'écran** (recadré 1179 × 2556, JPEG qualité 90, zone gardée = `cadrage`) et le **logo** (WebP 400 px).
  Les fichiers sont **ajoutés au dépôt** dans `public/c/` et vus sur la planche avant la PR.
- Nom de chaque fichier = **empreinte** (SHA-256 tronqué) de l'image source, du cadrage et de la version du
  script : impossible à deviner. Le manifeste (identifiant de carte → fichiers) n'est lu que **côté serveur** ;
  le navigateur ne reçoit que les adresses des cartes **obtenues** (US-07 : une carte manquante n'est jamais
  dévoilée). Seul le propriétaire voit tout, dans l'aperçu.
- Fichiers servis par le CDN de Vercel, gardés en cache longtemps (le nom change si l'image change).
- La CI vérifie que chaque carte a ses fichiers, aux bonnes dimensions, et que leurs noms correspondent aux sources.
- *Écarté* : bucket privé + adresses signées (plus lent, plus de code ; choix du propriétaire du 18/12) ; images
  retaillées à la volée par Vercel (quota gratuit limité).

### ADR-03 — Comptes partagés avec mon-site-sdlc et sega-db : accès par site dans le jeton
- Les trois sites partagent les **comptes Supabase**. Sans garde-fou, un ami connecté à Gatcha pourrait, avec
  son jeton, écrire dans les tables de `mon-site-sdlc` (créer des collections, **déposer des fichiers dans son
  bucket public**) ou cocher des jeux dans `sega-db` : leur RLS ne vérifie que `user_id = auth.uid()`.
- Chaque compte porte la liste des sites auxquels il a droit dans **`app_metadata.sites`** (modifiable par le
  seul serveur, clé secrète) : les amis `["gatcha"]`, le propriétaire `["mon-site-sdlc", "sega-db", "gatcha"]`.
- Chaque site exige **son nom** dans cette liste, **dans la base** (politiques RLS et Storage), pas seulement
  dans ses pages : les appels directs à l'API sont ainsi bloqués aussi.
- Ordre imposé : (1) script qui donne ses trois sites au compte du propriétaire ; (2) une migration dans
  `mon-site-sdlc` et une dans `sega-db` (PR dans ces dépôts) ; (3) seulement ensuite, la première invitation.
- *Écarté* : drapeau « ami de Gatcha » à exclure (un oubli ouvrirait l'accès) ; nouveau projet Supabase (payant).

### ADR-04 — Le tirage est une fonction SQL
- `gatcha.tirer(collection)` (`security definer`) : vérifie que l'appelant est membre ; calcule le **jour de
  tirage** à Paris (`(now() at time zone 'Europe/Paris')::date`, changements d'heure compris) ; choisit au hasard
  une carte **publiée** de la collection que l'ami **n'a pas** ; l'enregistre ; renvoie la carte.
- Garanties **dans la base** : clé unique `(user_id, jour)` (une carte par jour, même avec deux appels
  simultanés : le second reçoit la carte déjà tirée) et clé primaire `(user_id, carte_id)` (jamais de doublon).
- Les amis n'ont **aucun droit d'écriture** sur `gatcha.tirages` : impossible de choisir sa carte en appelant
  l'API. Ils ne lisent que leurs propres tirages.
- Le compte à rebours (US-04) part du prochain minuit de Paris, calculé par le serveur.
- **Remise à zéro** (choix du 18/12) : la tâche GitHub « Remettre mes tirages à zéro », lancée à la main, efface les
  tirages du **propriétaire seul** (pour essayer le tirage), jamais ceux d'un ami.
- **Propriétaire sans limite** (choix du 19/12, SPEC v1.2) : `tirer()` ne regarde pas le jour pour le rôle
  `proprietaire` et marque ses tirages `hors_quota` ; l'unicité par jour devient un index unique partiel
  `(user_id, jour) where not hors_quota`. Les amis ne peuvent pas écrire `hors_quota` (aucune écriture directe) ;
  la clé `(user_id, carte_id)` garde « jamais de doublon » pour tous.

### ADR-05 — Invitations par lien, comptes créés par le serveur
- Jeton aléatoire de 32 octets ; la base ne garde que son **empreinte SHA-256** (comme ADR-16 de nintendo-db) ;
  valable 7 jours, une seule utilisation, annulable. Même mécanisme pour le **lien de changement de mot de passe**.
- La page « Bienvenue » appelle une server action qui crée le compte avec la **clé secrète** (inscriptions
  fermées dans Supabase), pose `app_metadata.sites = ["gatcha"]`, crée la ligne `gatcha.membres` et connecte l'ami.
- Écran « Amis » (US-01) : chaque action vérifie le rôle `proprietaire` en base, pas seulement la session.

### ADR-06 — Enregistrer le fond d'écran : partage natif d'iOS
- À l'ouverture du fond d'écran, l'image est **téléchargée d'avance** en `Blob` ; « Enregistrer » appelle
  `navigator.share({ files: [fichier] })` **directement dans le toucher** (Safari exige un geste de l'utilisateur :
  attendre le téléchargement dans le gestionnaire ferait échouer le partage).
- Sans partage de fichiers (ordinateur) : lien de téléchargement. L'appui long sur l'image reste possible.
- **Vérifié le 18/12** dans Safari sur l'iPhone 13 (page d'essai de #26, `docs/essais/2026-12-18-partage-iphone.md`) ;
  reste à vérifier depuis l'icône de l'écran d'accueil (US-12).

### ADR-07 — Cartes dessinées en CSS, cadre métal tiré de la couleur de la collection
- Cadre, liseré doré, dégradés, titre et numéro : **CSS** par-dessus l'image de la carte (ADR-02), avec les
  valeurs de l'essai. Le dégradé métal est **calculé** depuis la couleur d'accent (`color-mix`), une seule
  couleur à choisir par collection.
- **Dos de carte** (tirage, cartes manquantes) : CSS seul, couleur de la collection et marque « GATCHA ».
- Retournement (US-06) : transformation CSS 3D, coupée sous `prefers-reduced-motion`.

## 4. Modèle de données (schéma `gatcha`)

| Table | Colonnes | Règles |
|---|---|---|
| `membres` | `user_id` (clé, → `auth.users`), `pseudo` (unique, sans casse), `role` (`proprietaire` / `ami`), `cree_le` | Un membre lit sa ligne ; le propriétaire lit tout |
| `invitations` | `id`, `nom`, `empreinte` (unique), `type` (`invitation` / `mot-de-passe`), `user_id` (pour le mot de passe), `expire_le`, `utilisee_le`, `annulee_le`, `cree_le` | Aucun accès direct : serveur seulement (clé secrète) |
| `collections` | `slug` (clé), `publiee_le` | Lecture par les membres ; écriture par `deploy-db.yml` seulement |
| `cartes` | `id` (clé, `minish-cap-03`), `collection` (→ `collections`), `numero`, unique `(collection, numero)` | Idem ; jamais supprimée |
| `tirages` | `user_id`, `carte_id` (→ `cartes`), `jour` (date de Paris), `tire_le`, `hors_quota` (tirage du propriétaire) ; clé `(user_id, carte_id)`, unique `(user_id, jour)` hors `hors_quota` | Lecture de ses tirages ; écriture par `tirer()` seulement |

Les titres, couleurs et images restent dans le dépôt (ADR-01) ; la progression (« 3 / 24 ») se calcule à la lecture.
Migrations dans `supabase/migrations/`, appliquées au merge et suivies dans `gatcha.schema_migrations`
(méthode de `sega-db`, sans toucher aux migrations de `mon-site-sdlc`).

## 5. Pages

| Adresse | Contenu | US |
|---|---|---|
| `/connexion` | E-mail, mot de passe | US-03 |
| `/bienvenue/[jeton]` | Création du compte ; changement de mot de passe | US-02, US-01 |
| `/` | Carte du jour, compte à rebours, collections (« Nouveau », progression, « Complète ») | US-04 |
| `/tirer/[collection]` | Tirage et retournement | US-05, US-06 |
| `/cartes` | Mes cartes par collection (dos de carte pour les manquantes) ou par date | US-07 |
| `/cartes/[carte]` | Carte en grand, glisser vers la voisine | US-08 |
| `/cartes/[carte]/fond` | Fond d'écran plein écran, « Enregistrer » | US-09 |
| `/amis` | Invitations, amis, mot de passe, suppression (propriétaire) | US-01 |
| `/apercu/[collection]` | Toutes les cartes et tous les fonds d'écran (propriétaire, y compris non publiée) | US-10 |

Toutes les pages sauf `/connexion` et `/bienvenue` exigent une session et l'accès `gatcha` (`src/proxy.ts`) ;
`noindex` partout, `robots.txt` fermé ; manifeste web et icône pour l'écran d'accueil (US-12).

## 6. Sécurité

- Autorisations **dans la base** (RLS, fonctions `security definer`), doublées dans les server actions.
- Clé secrète Supabase côté serveur seulement (`SUPABASE_SECRET_KEY`, variables Vercel), jamais dans le dépôt.
- Aucune carte manquante dévoilée au navigateur (ADR-02) ; aucune écriture directe des tirages (ADR-04).
- Garde-fous dans `mon-site-sdlc` et `sega-db` avant la première invitation (ADR-03).

## 7. Tests

| Niveau | Ce qui est testé |
|---|---|
| Vitest | Jour de Paris et prochain minuit (changements d'heure), lecture et contrôle de `collection.json`, noms d'empreinte, progression, ordre de l'accueil, règle « Nouveau » |
| pgTAP | `tirer()` : une par jour, jamais de doublon, collection complète, carte non publiée refusée, non-membre refusé ; RLS de chaque table ; jeton sans `gatcha` refusé |
| Playwright (WebKit, iPhone 13, 390 × 844) | Connexion, invitation, tirage, mes cartes, fond d'écran ; base locale jetable en CI |
| CI collections | Chaque carte : titre, source ≥ 1 000 px de large, fichiers présents aux bonnes dimensions, numéros uniques, logo transparent |

## 8. Risques

| Risque | Parade |
|---|---|
| Un ami agit sur mon-site-sdlc ou sega-db | ADR-03, migrations là-bas **avant** la première invitation ; test pgTAP dans chaque dépôt |
| Enregistrement refusé par Safari | ADR-06 (fichier prêt avant le toucher) ; repli appui long ; vérifié dans Safari le 18/12 (#26) |
| Dépôt qui grossit (images) | ≈ 1 Mo par carte toutes tailles comprises : 500 cartes ≈ 500 Mo ; sources réduites à 2 000 px au plus |
| Droits sur les illustrations | Site privé, `noindex`, noms introuvables, mention « projet de fan » |
| Limites gratuites (Supabase, Vercel) | Peu d'amis, images statiques en cache ; à surveiller dans le bilan |

## 9. Plan par étapes

Chaque étape : issues, plan validé, PR courtes. **Le propriétaire seul d'abord** (choix du 18/12) : il joue dès
l'étape 4, les amis arrivent à l'étape 6.

| Étape | Contenu | US |
|---|---|---|
| 1 — Socle | Next.js, Tailwind, lint, tests, CI, projet Vercel, `noindex`, page d'accueil vide | — |
| 2 — Base et connexion | Schéma `gatcha`, `deploy-db.yml`, membres, connexion du propriétaire, garde des pages | US-03 |
| 3 — Collections | Format, script `collections`, publication au merge, aperçu, 1ʳᵉ collection *Minish Cap* | US-10 |
| 4 — Tirage | Accueil, `tirer()`, retournement | US-04 à US-06 |
| 5 — Mes cartes et fonds d'écran | Historique, carte en grand, fond d'écran et enregistrement | US-07 à US-09 |
| 6 — Amis | Garde-fous mon-site-sdlc et sega-db (ADR-03), écran « Amis », « Bienvenue » | US-01, US-02 |
| 7 — Finitions | Thème, écran d'accueil, bilan | US-11, US-12 |

**Réglages à faire par le propriétaire** (regroupés, idéalement depuis un ordinateur, leçon 5) : créer le projet
Vercel (importer `gatcha`, région Paris) ; ajouter au schéma exposé de Supabase `gatcha` ; copier dans les secrets
GitHub et les variables Vercel les valeurs déjà utilisées par `sega-db` (jeton d'accès, référence du projet, URL,
clés) ; protéger `main`.

## 10. Questions

Aucune : tranchées le 18/12/2026. Images **publiques à noms introuvables** (ADR-02) ; **propriétaire seul
d'abord**, amis à l'étape 6 (§9).
