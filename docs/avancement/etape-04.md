# Étape 4 — Tirage : plan

> Plan **à valider avant de coder** (PLAYBOOK, étape 3). Source : `docs/DESIGN.md` v1.2 (ADR-04, ADR-07, §4, §5,
> §7) et `docs/SPEC.md` v1.1 (US-04 à US-06). Milestone GitHub « Étape 4 — Tirage ». Version 1 — 18/12/2026.

## But

**Toi seul d'abord** (DESIGN §9) : chaque jour, l'accueil te dit si ta carte du jour t'attend ; tu choisis une
collection, tu touches « Tirer », le dos de la carte se **retourne** et révèle une carte que tu n'avais pas. Le
lendemain (minuit, heure de Paris), une nouvelle carte t'attend. *Mes cartes* et les fonds d'écran arrivent à
l'étape 5, les amis à l'étape 6.

## Tes choix du 18/12

| Question | Choix |
|---|---|
| Boutons de la carte révélée (« Voir en fond d'écran », « Mon historique ») avant l'étape 5 | Un seul bouton **« Retour à l'accueil »** ; les deux boutons arrivent avec leurs pages à l'étape 5 |
| Tes tirages comptent pour de vrai (prévisualisations comprises : même base) | Tâche GitHub **« Remettre mes tirages à zéro »**, lancée à la main, pour ton compte seulement (DESIGN v1.2, ADR-04) |
| Compte à rebours « Prochaine carte dans 5 h 12 » | **Vivant** : mis à jour chaque minute ; à minuit, l'accueil propose le nouveau tirage sans recharger |

## Issues et PR (dans cet ordre)

### 1. `chore: table tirages et fonction tirer()` — #56 (≈ 150 lignes de code, types compris)
| Fichier | Rôle |
|---|---|
| `supabase/migrations/0003_tirages.sql` | Table `tirages (user_id, carte_id, jour, tire_le)`, clé `(user_id, carte_id)`, unique `(user_id, jour)` (DESIGN §4) ; RLS : un membre lit **ses** tirages, aucune écriture depuis le site. Fonction `gatcha.tirer(collection)` (`security definer`, ADR-04) : membre avec l'accès `gatcha` ; jour de Paris calculé en base ; déjà tiré aujourd'hui → renvoie la carte du jour ; sinon une carte **publiée** de la collection que tu n'as pas, au hasard (`order by random()`), enregistrée ; collection inconnue ou complète → erreur claire |
| `supabase/tests/database/tirages.test.sql` | pgTAP : une carte par jour (le 2ᵉ appel renvoie la même) ; jamais de doublon ; collection complète refusée ; jamais une carte non publiée ; jeton sans `gatcha`, non-membre et sans session refusés ; un membre ne lit que ses tirages et n'écrit rien |
| `src/types/database.ts` | Types régénérés |

### 2. `feat(US-04): jour de Paris, progression et ordre de l'accueil` — #57 (≈ 180 lignes de code)
| Fichier | Rôle |
|---|---|
| `src/lib/tirage/jour.ts` (+ tests) | Jour de Paris d'un instant, prochain minuit de Paris, « 5 h 12 » / « 12 min » ; **changements d'heure** testés (29/03 et 25/10/2026) |
| `src/lib/collections/accueil.ts` (+ tests) | Pur : collections publiées du manifeste + tes tirages → lignes de l'accueil : progression « 3 / 4 », vignette (dernière carte obtenue, sinon dos), « Nouveau » (rien tiré, publiée depuis moins de 30 jours), « Complète » ; **ordre** de US-04 ; carte du jour |
| `src/lib/tirage/charger.ts` | `server-only` : tes tirages lus en base (RLS) |

### 3. `feat(US-04): accueil avec la carte du jour` — #58 (≈ 250 lignes de code)
| Fichier | Rôle |
|---|---|
| `src/app/page.tsx` | Remplace la page d'attente (maquettes 01 et 04) : en tête « Ta carte du jour t'attend » ou la carte du jour et « Prochaine carte dans 5 h 12 » ; puis les collections. Sans collection publiée : « Les premières cartes arrivent bientôt » ; tout complété : « Tu as toutes les cartes ! La prochaine collection arrive bientôt. » |
| `src/components/LigneCollection.tsx` | Vignette (petite carte ou dos), nom, œuvre, barre de progression à la couleur de la collection, « Nouveau » / « Complète » ; lien vers `/tirer/{collection}` seulement si un tirage est possible |
| `src/components/CompteARebours.tsx` | Client : texte mis à jour chaque minute ; à minuit, rafraîchit l'accueil |
| `tests/e2e/global-setup.ts`, `tests/e2e/accueil.spec.ts` | La base locale reçoit les collections du manifeste (comme `deploy-db.yml`) et les tirages des comptes de test sont effacés avant chaque lancement ; accueil avant et après un tirage |

### 4. `feat(US-05, US-06): tirer et retourner la carte` — #59 (≈ 250 lignes de code)
| Fichier | Rôle |
|---|---|
| `src/app/tirer/[collection]/page.tsx` | Dos de la carte à la couleur de la collection (maquette 02) et « Tirer » ; renvoie à l'accueil si la carte du jour est déjà tirée, ou si la collection est complète, inconnue ou non publiée |
| `src/app/actions/tirage.ts` | Action serveur : appelle `tirer()` ; ne renvoie au navigateur que **la carte tirée** (ADR-02) |
| `src/components/Retournement.tsx` + `globals.css` | Retournement CSS 3D (≈ 2 s, sans son) ; « Réduire les animations » : carte affichée directement ; « Nouvelle carte ! » et « Retour à l'accueil » (maquette 03) |
| `tests/e2e/tirage.spec.ts` | Tirer → retournement → carte révélée ; double appui et deuxième onglet : une seule carte ; « Réduire les animations » ; accueil ensuite (carte du jour, rebours) |

### 5. `chore: tâche GitHub « Remettre mes tirages à zéro »` — #60 (≈ 80 lignes de code)
| Fichier | Rôle |
|---|---|
| `.github/workflows/remise-a-zero.yml` | Lancée à la main (Actions → « Remettre mes tirages à zéro » → Run workflow), confirmation « oui » à taper ; efface **tes** tirages seulement (rôle `proprietaire`), jamais ceux d'un ami ; journal : nombre de tirages effacés |
| `scripts/remise-a-zero.mjs` (+ test) | Requête SQL de la tâche (API de gestion Supabase, comme `deploy-db.yml`) |

## Réglages à faire par toi

Aucun : la tâche de remise à zéro utilise les secrets de l'étape 2.

## Tests de validation de l'étape

- CI verte, dont les tests pgTAP de `tirages` et les tests e2e du tirage (WebKit).
- Sur l'iPhone 13, en production après la PR 4 : « Ta carte du jour t'attend » → Minish Cap → « Tirer » →
  retournement → carte révélée ; l'accueil montre ensuite la carte du jour et un rebours qui bouge ; le lendemain,
  une nouvelle carte t'attend.
- Avec « Réduire les animations » (Réglages → Accessibilité) : la carte s'affiche sans retournement.
- Après la PR 5 : la tâche efface tes tirages ; l'accueil repropose un tirage.

## Risques

| Risque | Parade |
|---|---|
| Deux tirages le même jour (double appui, deux appareils) | Unique `(user_id, jour)` en base ; le 2ᵉ appel reçoit la carte déjà tirée (testé en pgTAP et e2e) |
| Mauvais jour autour de minuit ou au changement d'heure | Jour calculé **en base** à l'heure de Paris ; rebours testé aux deux changements d'heure |
| Tests e2e qui dépendent du jour (une carte par jour) | Tirages des comptes de test effacés avant chaque lancement, sur la base locale seulement (garde-fou existant) |
| Carte vue avant d'être tirée (adresse dans la page) | La page de tirage n'envoie que le dos ; l'action renvoie la seule carte tirée |
| Remise à zéro qui toucherait un ami | Requête limitée au rôle `proprietaire`, testée ; tâche lancée à la main avec confirmation |

## Options écartées

- **Carte choisie par le navigateur** : un ami pourrait choisir sa carte ; le serveur décide (ADR-04).
- **Barre d'onglets « Tirer » / « Mes cartes » dès l'étape 4** : « Mes cartes » n'existe qu'à l'étape 5 ; la barre
  arrive avec elle.
- **Tirage enregistré à la fin de l'animation** : une carte perdue en fermant la page ; elle est à toi dès l'appui
  (US-05).

## Suivi

- Plan validé par le merge de #61 (18/12).
- [x] PR 1 — table `tirages` et fonction `tirer()` : #62 ; migration 0003 appliquée en production
- [x] PR 2 — jour de Paris, progression et ordre de l'accueil : #63
- [x] PR 3 — accueil avec la carte du jour : #64
- [x] PR 4 — tirer et retourner la carte : #65 ; tests e2e protégés contre un lancement à cheval sur minuit (CI du
      18/12, 23 h 59)
- [x] PR 5 — tâche GitHub « Remettre mes tirages à zéro » : #66
- [x] Hors plan — tirage sans limite par jour pour le propriétaire (demande du 19/12, pour tester le site ; SPEC
      v1.2, DESIGN v1.3) : #67 ; migration 0004 appliquée en production
- Bandes noires autour du fond d'écran dans Safari (18/12) : barres de Safari, pas un défaut du site ; le plein
  écran viendra de l'icône sur l'écran d'accueil (US-12, gardée pour l'étape 7, choix du 18/12).
- Vérifié sur l'iPhone 13 en production le 19/12 : tirage, retournement, accueil, tirages sans limite, remise à
  zéro.
- **Étape terminée le 19/12/2026.**
