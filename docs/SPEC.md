# Spécifications — Gatcha

> Étape 2 du playbook : **quoi construire**, pas comment (les choix techniques iront dans `docs/DESIGN.md`).
> Source : `intent/intent.md` v1.3 et `docs/essais/2026-12-17-iphone.md`.
>
> Version 1.2 — 19/12/2026 — statut : **validée** au merge de cette version
>
> | Version | Date | Changements |
> |---|---|---|
> | 1.2 | 19/12/2026 | US-05 : tirage sans limite par jour pour le propriétaire (choix du 19/12, pour tester le site) ; les amis gardent une carte par jour |
> | 1.1 | 18/12/2026 | Appareil principal : iPhone 13 (390 × 844) au lieu de l'iPhone 12 mini (375 × 812) |
> | 1.0 | 18/12/2026 | Questions tranchées par le propriétaire : écran « Amis » (US-01), cartes manquantes en dos de carte (US-07) ; les 5 propositions de la §7 deviennent des décisions |
> | 0.1 | 18/12/2026 | Première version : US-01 à US-12 |

## 1. Contexte et objectif

Site **privé** de cartes à tirer. Chaque jour, un ami invité tire **une carte** dans la collection de son choix
(jeux vidéo, mangas, films d'animation). Toutes les cartes partagent le même **cadre métal**, à la couleur de leur
collection, avec son logo. Toucher une carte ouvre son **illustration plein écran au format iPhone**, à enregistrer
puis à choisir comme fond d'écran. Les collections sont préparées par le propriétaire **avec Claude** et publiées
par une PR : le site n'a pas de page d'administration des collections.

## 2. Utilisateurs et contexte d'usage

| Élément | Décision |
|---|---|
| Amis | Un compte chacun, **sur invitation** ; tirent, consultent leur historique, enregistrent des fonds d'écran |
| Propriétaire | Un ami comme les autres, qui invite en plus (US-01) et publie les collections avec Claude (US-10) |
| Visiteurs sans compte | Ne voient que la page de connexion et la page « Bienvenue » d'une invitation |
| Appareil principal | iPhone 13 (390 × 844), Safari iOS ; ordinateur utilisable (colonne centrée) |
| Langue | Interface en français ; titres des cartes en français, noms des œuvres tels qu'on les connaît |

## 3. Vocabulaire

- **Collection** : un ensemble de cartes autour d'une œuvre (*Zelda: The Minish Cap*), avec un nom, un **logo**,
  une **couleur** et un nombre de cartes libre.
- **Carte** : une illustration montée dans le cadre métal, avec un **titre** et un **numéro** (« N° 3 / 24 »).
- **Fond d'écran** : l'illustration seule de la carte, **recadrée** pour remplir un écran d'iPhone (zone gardée
  choisie pour chaque carte).
- **Jour de tirage** : la date du calendrier **à Paris** ; une nouvelle carte est disponible à minuit.
- **Collection complète** (pour un ami) : il en a toutes les cartes ; elle ne se tire plus.

## 4. User stories et critères d'acceptation

Priorités : **M** = indispensable (v1), **S** = souhaitable, **C** = bonus.

### Comptes

#### US-01 — Inviter un ami (M)
*En tant que propriétaire, j'invite un ami pour qu'il puisse tirer des cartes.*
- [ ] Un écran **« Amis »**, visible du seul propriétaire, crée une invitation (avec un nom pour m'en souvenir,
      par exemple « Léa ») et donne un **lien à partager**, valable 7 jours et utilisable une fois, avec un bouton
      « Copier le lien » ; je l'envoie moi-même (SMS, messagerie) : le site n'envoie aucun e-mail.
- [ ] Sans lien valide, aucun compte ne peut être créé (inscriptions fermées).
- [ ] L'écran liste les amis (pseudo, inscrit le, nombre de cartes) et les invitations en attente ; je peux
      annuler une invitation, donner à un ami un **lien pour changer son mot de passe** (oubli), ou **supprimer un
      compte** (avec confirmation : ses tirages sont effacés).
- [ ] Un ami qui appelle directement le serveur ne peut ni inviter ni voir cet écran.

#### US-02 — Accepter une invitation (M)
*En tant qu'ami invité, je crée mon compte depuis le lien reçu.*
- [ ] Le lien ouvre une page **« Bienvenue »** : je saisis une **adresse e-mail** (pour me connecter), un **mot de
      passe** (8 caractères au moins) et un **pseudo** (3 à 20 caractères, unique), puis j'arrive sur l'accueil,
      déjà connecté.
- [ ] Un lien expiré, annulé ou déjà utilisé affiche un message clair : « Ce lien ne marche plus : demande-en un
      nouveau. »

#### US-03 — Me connecter et rester connecté (M)
*En tant qu'ami, j'ouvre le site chaque jour sans retaper mon mot de passe.*
- [ ] Page de connexion : e-mail et mot de passe ; message d'erreur clair et sans dire lequel des deux est faux.
- [ ] Une fois connecté, je **reste connecté** sur cet appareil (au moins plusieurs mois), y compris depuis
      l'icône de l'écran d'accueil (US-12).
- [ ] « Se déconnecter » (dans le menu du compte) ne ferme que la session de cet appareil.
- [ ] Toutes les pages, sauf connexion et « Bienvenue », renvoient vers la connexion si je ne suis pas connecté.

### Tirage

#### US-04 — Voir les collections et ma carte du jour (M)
*En tant qu'ami, je vois d'un coup d'œil si je peux tirer, et dans quelles collections.*
- [ ] L'accueil indique en tête si **ma carte du jour est disponible** ; sinon, il montre la carte tirée
      aujourd'hui et **le temps restant avant minuit** (heure de Paris), par exemple « Prochaine carte dans 5 h 12 ».
- [ ] Il liste les collections publiées : logo, nom, couleur, **ma progression** (« 3 / 24 »), et l'étiquette
      **« Nouveau »** pour une collection dans laquelle je n'ai encore rien tiré, publiée depuis moins de 30 jours.
- [ ] Ordre : les collections « Nouveau » d'abord, puis les autres de la plus récente à la plus ancienne ; les
      collections **complètes** à la fin, marquées « Complète ».
- [ ] Sans aucune collection publiée : un message d'attente (« Les premières cartes arrivent bientôt »).

#### US-05 — Tirer ma carte du jour (M)
*En tant qu'ami, je tire une carte par jour dans la collection de mon choix.*
- [ ] Je choisis une collection **non complète**, puis je touche « Tirer » ; une collection complète ne se choisit pas.
- [ ] La carte est choisie **au hasard parmi celles que je n'ai pas encore** dans cette collection : jamais de
      doublon ; toutes les cartes ont la même chance.
- [ ] **Une seule carte par jour de tirage**, même en touchant deux fois, depuis deux onglets ou deux appareils :
      c'est le serveur qui décide et qui garde la carte, jamais le navigateur.
- [ ] Un jour sans visite est **perdu** : les tirages ne s'accumulent pas.
- [ ] La carte tirée est **à moi dès le tirage**, même si je ferme la page pendant l'animation (US-06) ; elle
      apparaît dans mon historique (US-07).
- [ ] Quand j'ai complété toutes les collections : « Tu as toutes les cartes ! La prochaine collection arrive
      bientôt. »
- [ ] **Exception du propriétaire** (choix du 19/12, pour tester le site) : pas de limite par jour, il tire autant
      qu'il veut ; toujours une carte qu'il n'a pas (jamais de doublon). Son accueil propose toujours de tirer, sans
      compte à rebours. Une collection complète se vide avec la tâche « Remettre mes tirages à zéro » (DESIGN ADR-04).

#### US-06 — Découvrir la carte avec une petite mise en scène (S)
*En tant qu'ami, je vis le tirage comme l'ouverture d'une carte.*
- [ ] Après « Tirer », le **dos de la carte** (aux couleurs de la collection, marque Gatcha) apparaît, puis se
      **retourne** pour révéler la carte (environ 2 secondes, sans son).
- [ ] La carte révélée montre son cadre, son titre et son numéro, avec « Nouvelle carte ! » et deux boutons :
      **« Voir en fond d'écran »** (US-09) et « Mon historique » (US-07).
- [ ] Avec le réglage iPhone « Réduire les animations », la carte s'affiche directement, sans retournement.

### Historique et fonds d'écran

#### US-07 — Consulter mon historique (M)
*En tant qu'ami, je retrouve toutes les cartes que j'ai tirées.*
- [ ] Page « Mes cartes » **par collection** : logo, progression (« 3 / 24 ») et grille des cartes dans l'ordre de
      leur numéro (3 par ligne sur iPhone).
- [ ] Les cartes **pas encore obtenues** apparaissent en **dos de carte** avec leur numéro, pour voir ce qui manque
      (décision 7) ; on ne peut pas les ouvrir.
- [ ] Un second affichage **« Par date »** liste mes cartes de la plus récente à la plus ancienne, avec la date
      du tirage.
- [ ] Je ne vois que **mes** tirages, même en appelant directement le serveur.

#### US-08 — Ouvrir une carte en grand (S)
*En tant qu'ami, je regarde une de mes cartes en détail.*
- [ ] Toucher une carte de mon historique l'affiche **en grand**, avec son cadre, sa collection et la date où je
      l'ai tirée, et le bouton **« Fond d'écran »** (US-09).
- [ ] Je passe à la carte précédente ou suivante de la collection en faisant glisser, sans revenir à la grille.

#### US-09 — Enregistrer une carte comme fond d'écran (M)
*En tant qu'ami, j'enregistre l'illustration d'une carte pour la mettre en fond d'écran.*
- [ ] « Fond d'écran » ouvre l'**illustration seule, en plein écran**, recadrée au format d'un écran d'iPhone
      (zone gardée de la carte, décision 19), **sans cadre ni logo** ; toucher l'image masque ou montre les
      boutons, pour juger du rendu.
- [ ] **« Enregistrer »** ouvre le partage de l'iPhone, où « Enregistrer l'image » la range dans Photos ; sur
      ordinateur, l'image se télécharge. L'appui long sur l'image reste possible.
- [ ] Le fichier est assez grand pour un iPhone récent (1179 × 2556 au moins) et porte un nom lisible
      (`gatcha-minish-cap-03.jpg`).
- [ ] Une petite aide, montrée la première fois puis à la demande, explique la suite : Photos → l'image →
      Partager → « Utiliser comme fond d'écran ».
- [ ] Je ne peux ouvrir en fond d'écran que **mes** cartes.

### Collections

#### US-10 — Publier une collection avec Claude (M)
*En tant que propriétaire, je prépare une collection avec Claude et je la publie par mon merge.*
- [ ] Dans la conversation, j'envoie les illustrations, le logo (PNG à fond transparent) et mes idées ; Claude
      propose le nom, la couleur, les titres et la **zone gardée** de chaque carte, et me montre une **planche**
      (cartes et fonds d'écran) avant toute PR.
- [ ] La collection arrive par **une PR qui ne contient qu'elle** ; des contrôles automatiques refusent une carte
      sans titre, une illustration trop petite (moins de 1 000 px de large), un logo sans transparence ou deux
      cartes au même numéro.
- [ ] Sur le **lien de prévisualisation** de la PR, je vois toutes les cartes et tous les fonds d'écran de la
      nouvelle collection, **sans que cela compte comme un tirage**.
- [ ] Au **merge**, la collection est publiée : tirable par tous, étiquette « Nouveau » (US-04).
- [ ] Une carte publiée n'est **jamais retirée ni renumérotée** (les historiques en dépendent) ; corriger son titre
      ou sa zone gardée reste possible par une PR. Ajouter des cartes à une collection publiée est possible : elle
      redevient tirable pour ceux qui l'avaient complétée.

### Apparence

#### US-11 — Thème clair ou sombre (S)
*En tant qu'ami, le site suit le réglage de mon iPhone.*
- [ ] Le site passe en **sombre** ou en **clair** selon le réglage de l'appareil ; les cartes, elles, ne changent pas.

#### US-12 — Ajouter Gatcha à l'écran d'accueil (S)
*En tant qu'ami, j'ouvre Gatcha comme une application, chaque jour.*
- [ ] « Sur l'écran d'accueil » depuis Safari donne une **icône Gatcha** ; le site s'ouvre alors en plein écran,
      sans la barre de Safari, toujours connecté (US-03).
- [ ] Le tirage (US-05) et l'enregistrement d'un fond d'écran (US-09) marchent aussi depuis cette icône.

## 5. Exigences non fonctionnelles

| Sujet | Exigence |
|---|---|
| Mobile | Tout s'utilise à une main sur 390 px ; zones tactiles ≥ 44 px ; ordinateur : colonne centrée |
| Rapidité | Accueil affiché en moins de 2 s en 4G ; cartes de la grille en vignettes légères, fond d'écran en grand seulement quand on l'ouvre |
| Tirage | Décidé et enregistré **côté serveur** ; une carte par ami et par jour de tirage, et jamais deux fois la même carte, garantis par la base |
| Confidentialité | Site **privé** : aucune page visible sans compte (sauf connexion et « Bienvenue »), aucun référencement (`noindex`, `robots.txt`) ; chaque ami ne voit que ses tirages |
| Comptes partagés | Le projet Supabase est celui de `mon-site-sdlc` (décision 18) : les comptes des amis ne doivent rien pouvoir faire sur `mon-site-sdlc` ni `sega-db` |
| Droits | Mention « Projet de fan, non affilié aux ayants droit des œuvres » en pied de page |
| Accessibilité | Contrastes suffisants, texte alternatif (titre de la carte), animations coupées avec « Réduire les animations » |
| Tests | Tirage testé aux limites (minuit à Paris, changement d'heure, collection complète, deux tirages simultanés) ; parcours e2e en 390 × 844 sur WebKit |

## 6. Hors périmètre (v1)

- Page d'administration des collections (intention v1.2 : collections publiées avec Claude, par PR).
- Inscription libre, connexion par e-mail magique ou par Apple / Google.
- Échanges de cartes, raretés, doublons, tirages cumulés, monnaie ou achats.
- Notifications ; voir les cartes des autres amis ; classement.
- Application native.

## 7. Décisions (validées le 18/12/2026)

| # | Question | Décision |
|---|---|---|
| 1 | Étiquette « Nouveau » | Tant que l'ami n'a rien tiré dans la collection, et au plus 30 jours après la publication |
| 2 | Ordre de l'accueil | « Nouveau » d'abord, puis par date de publication (plus récentes d'abord), complètes à la fin |
| 3 | Mot de passe oublié | Pas d'e-mail envoyé : le propriétaire donne un lien de changement (US-01) |
| 4 | Toucher une carte | Ouvre la carte en grand (US-08), puis « Fond d'écran » ; pendant le tirage, « Voir en fond d'écran » y va directement |
| 5 | Cartes ajoutées plus tard | Possible ; la collection redevient tirable pour ceux qui l'avaient finie |
| 6 | Invitations | **Écran « Amis »** sur le site, réservé au propriétaire (US-01) : inviter sans passer par Claude |
| 7 | Cartes manquantes | Montrées en **dos de carte avec leur numéro** dans « Mes cartes » (US-07), sans dévoiler l'illustration |

## 8. Questions ouvertes

Aucune : tranchées le 18/12/2026 (décisions 6 et 7).

## 9. Prochaine étape

Spec validée → `docs/DESIGN.md` (stack, collections dans le dépôt, schéma `gatcha`, tirage, comptes partagés) et
maquettes (accueil, tirage, historique, fond d'écran, dos de carte) → plan de l'étape 1.
