# Maquettes — Gatcha

> Étape 2 du playbook : les écrans principaux sur la largeur d'un iPhone, avant le développement. Dessinées en
> 375 × 812 (iPhone 12 mini) ; l'appareil principal est devenu l'**iPhone 13** (390 × 844, SPEC v1.1) : les mises en
> page restent valables, 15 px plus larges (colonnes et grilles fluides).
> Source : `docs/SPEC.md` v1.0, `docs/DESIGN.md` v1.0, cadre de `docs/essais/2026-12-17-iphone.md`.
>
> Version 1.1 — 18/12/2026 — statut : **validée** (1.0 : merge de #16 ; 1.1 : iPhone 13)

Images dans `docs/maquettes/` (WebP, 750 × 1624). Thème **sombre** montré partout, **clair** sur l'accueil (US-11).
Les collections *L'Attaque du dragon* et *Cowboy Bebop, le film* sont des **exemples** (dos de carte seulement :
pas encore d'illustrations).

![Les 10 écrans](maquettes/planche.webp)

## Écrans

| # | Écran | US | Ce qu'il montre |
|---|---|---|---|
| 01 | [Accueil, carte disponible](maquettes/01-accueil.webp) | US-04 | « Ta carte du jour t'attend » ; collections : « Nouveau » en tête, progression, « Complète » à la fin |
| 02 | [Tirage](maquettes/02-tirage.webp) | US-05, US-06 | Dos de carte à la couleur de la collection pendant le retournement ; « déjà à toi, même si tu fermes la page » |
| 03 | [Carte révélée](maquettes/03-revelee.webp) | US-06 | « Nouvelle carte ! », la carte, « Voir en fond d'écran », « Mon historique » |
| 04 | [Accueil après le tirage](maquettes/04-accueil-apres.webp) | US-04 | Carte du jour et « Prochaine carte dans 5 h 12 » (minuit, heure de Paris) |
| 05 | [Mes cartes](maquettes/05-mes-cartes.webp) | US-07 | Par collection : logo, « 3 / 4 », grille de 3 ; cartes manquantes en dos de carte avec leur numéro ; « Par date » |
| 06 | [Carte en grand](maquettes/06-carte.webp) | US-08 | Carte, points de position (glisser vers la voisine), titre, collection, date du tirage, « Fond d'écran » |
| 07 | [Fond d'écran](maquettes/07-fond.webp) | US-09 | Illustration recadrée plein écran, « Fermer », « Enregistrer » ; toucher l'image masque les boutons |
| 08 | [Aide](maquettes/08-aide.webp) | US-09 | Après l'enregistrement : 3 étapes jusqu'à « Utiliser comme fond d'écran », montrée la première fois |
| 09 | [Connexion](maquettes/09-connexion.webp) | US-03 | Dos de carte, marque, e-mail, mot de passe ; mention « projet de fan » |
| 10 | [Accueil, thème clair](maquettes/10-accueil-clair.webp) | US-11 | Même écran que 01 en clair : les cartes ne changent pas |

## Choix de mise en page (à valider)

| # | Élément | Proposition |
|---|---|---|
| 1 | Navigation | **Barre d'onglets en bas** : « Tirer » et « Mes cartes » ; le compte (initiale) en haut à droite |
| 2 | Couleurs du site | Fond nuit `#0e1116` (clair : `#f5f3ee`), **or `#e9c25a`** pour la marque et les boutons principaux, comme le liseré des cartes |
| 3 | Dos de carte | Cadre métal de la collection, fond en losanges, **emblème « G » doré** et marque GATCHA ; même dos pour le tirage et les cartes manquantes |
| 4 | Collection dans l'accueil | Une ligne par collection : vignette (dernière carte obtenue, sinon dos), nom, œuvre, barre de progression |
| 5 | Retournement | Le dos s'affiche, puis se retourne tout seul (≈ 2 s) ; l'écran 02 montre le dos avant le retournement |

## Écrans à dessiner plus tard

- **Amis** et **Bienvenue** (US-01, US-02) : avant l'étape 6.
- **Aperçu d'une collection** (US-10, propriétaire) : avant l'étape 3 ; grille de toutes les cartes, puis leurs fonds d'écran.
