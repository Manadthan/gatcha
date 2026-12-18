# Essai du partage natif sur l'iPhone — 18/12/2026

> Étape 1, PR 3 (#21, PR #26) : vérifier ADR-06 avant d'en dépendre à l'étape 5 (US-09). Les artifacts de Claude
> bloquent le partage et les téléchargements : l'essai ne pouvait se faire que sur une prévisualisation Vercel.

## Ce qui a été essayé

- Page provisoire `/essai-partage` de la prévisualisation de #26, dans **Safari sur l'iPhone 13** du propriétaire.
- Image neutre 1179 × 2556 (`public/essai/fond.jpg`, JPEG 117 Ko), préparée en `File` dès l'ouverture de la page ;
  « Enregistrer » appelle `navigator.share({ files })` directement dans le toucher.

## Résultat

- **Ça marche** (propriétaire, 18/12) : le bouton « Enregistrer » ouvre le partage et l'image arrive dans Photos.
- ADR-06 est donc confirmé dans Safari : fichier préparé avant le toucher, partage appelé sans attente.

## Pas encore essayé

- Depuis l'icône de l'écran d'accueil (mode application) : pas encore de manifeste, à vérifier avec US-12 (étape 7).
- L'image posée en fond d'écran (cadrage sur l'écran du 13) : non rapporté ; à revoir avec les vraies illustrations
  à l'étape 5.
