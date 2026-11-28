# Spécification complète – Application de gestion de réunions étudiantes

Document destiné à un agent IA de développement. Il contient la modélisation, l'architecture, les règles métier, le plan de réalisation et un méga prompt par module.

## 1. Vue d'ensemble

**Objectif.** Une application pour une classe d'étudiants qui gère les réunions de groupes de projet sans calendrier numérique externe, de façon que plus personne ne puisse dire « je n'étais pas au courant » ou « j'avais une autre réunion en même temps ».

**Principes fondateurs.**

1. L'application est la seule source de vérité : un étudiant est occupé s'il figure dans une réunion annoncée.
2. Toute réunion doit être annoncée à l'avance, avec un délai minimum D fixé par l'administrateur (24 heures par défaut).
3. Présomption de connaissance : dès que les notifications sont envoyées, l'étudiant est réputé informé, qu'il les ait lues ou non.
4. Aucun chevauchement n'est possible pour un même étudiant lors d'une annonce (mode strict unique, le mode flexible est supprimé).
5. Aucune excuse d'absence n'existe dans l'application : une absence est toujours une absence, jugée intolérable, y compris pour une réunion d'urgence.
6. Tout événement important est écrit dans un registre horodaté et immuable.

**Public.** Une classe unique, avec des cours identiques pour tous, donc des heures libres communes.

## 2. Glossaire

- **Classe** : l'ensemble des étudiants partageant le même emploi du temps de cours.
- **Groupe** : un projet réunissant des étudiants. Un étudiant peut appartenir à plusieurs groupes.
- **Chef de groupe** : responsable d'un groupe. Il peut désigner un ou deux adjoints qui annoncent à sa place.
- **Bloc** : unité de temps de 15 minutes. Toute durée est un nombre entier de blocs consécutifs.
- **Créneau libre commun** : bloc qui n'est occupé par aucun cours de la classe.
- **T** : nombre de blocs libres communs dans la semaine.
- **Annonce** : création officielle d'une réunion, soumise à toutes les règles.
- **Registre** : journal immuable de tous les événements importants.
- **Administrateur** : étudiant disposant des droits de gestion de la classe, dans une hiérarchie de délégation.
- **Propriétaire** : premier administrateur, créateur de la classe, non révocable.

## 3. Règles métier

### 3.1 Annonce d'une réunion

- Qui peut annoncer : le chef de groupe et ses adjoints désignés, seulement pour leur groupe. Ils choisissent les participants parmi les membres de ce groupe, et un sous-ensemble suffit. Seuls les participants convoqués sont vérifiés, notifiés et comptés absents le cas échéant.
- Délai : début moins instant d'annonce doit valoir au moins D, le délai minimum fixé par l'administrateur (24 heures par défaut), sauf pour une réunion d'urgence (voir 3.9).
- Une réunion non annoncée n'existe pas et ne bloque personne.
- Durée : un nombre entier de blocs de 15 minutes, tous les blocs étant dans des créneaux libres communs.
- Conflit : deux réunions se chevauchent si début A est avant fin B et début B est avant fin A. Fin égale début n'est pas un chevauchement.
- À l'annonce, le système vérifie chaque participant. Un seul conflit pour un seul participant entraîne le refus, avec la liste précise des conflits.
- Concurrence : premier enregistré, premier servi, avec un verrou sur les participants pendant la vérification et l'enregistrement. Les participants sont verrouillés dans un ordre fixe pour éviter les blocages. Le second reçoit un refus immédiat et une nouvelle liste de créneaux libres.

### 3.2 Choix du créneau

L'organisateur choisit son groupe et une durée. Le système affiche les plages libres pour tous les participants, en respectant le délai minimum D.

L'organisateur indique aussi le type de la réunion, présentiel ou en ligne, avec un lieu en texte libre pour le présentiel ou un lien pour l'en ligne. Le lieu n'est pas contrôlé : deux groupes peuvent indiquer la même salle. La gestion des salles est reportée à une version ultérieure.

### 3.3 Annulation et déplacement

- L'organisateur peut annuler à tout moment. Le créneau est libéré immédiatement.
- Un motif est obligatoire, enregistré avec l'heure dans le registre et visible des personnes concernées.
- Un déplacement est une nouvelle annonce : le délai minimum D repart et les trois notifications sont renvoyées. Modification des participants : l'ajout d'un participant exige le délai minimum D (sauf pour une réunion d'urgence) et l'absence de conflit pour lui, avec notification immédiate. Le retrait est libre, avec un motif obligatoire et la notification de la personne retirée. Tout est tracé au registre.

### 3.4 Notifications

- Deux canaux pour la bêta : application (boîte de réception et notifications push) et e-mail.
- Trois envois par réunion : à l'annonce, un rappel intermédiaire (la veille, ou à mi-chemin entre l'annonce et le début si D est inférieur à 24 heures), et un rappel final envoyé R avant le début (R est réglable par l'administrateur, 1 heure par défaut, et chaque changement est tracé au registre). L'organisateur peut désactiver un rappel pour limiter le nombre d'envois.
- Présomption de connaissance : l'envoi vaut preuve, la lecture n'est jamais une condition.
- Échec d'envoi d'e-mail : trois nouveaux essais automatiques à intervalles croissants, consignés dans le registre. Si l'échec persiste, l'organisateur est alerté et doit prévenir la personne lui-même. L'application reste le canal de référence.
- Le SMS est reporté à une version ultérieure, car son envoi est payant. Le modèle garde un champ canal, ce qui permet de l'ajouter sans changer les règles.

### 3.5 Présence et absences

- À la fin de la réunion, le chef de groupe, ou un membre du groupe qu'il charge de cette tâche, coche les noms des présents. Elle est conservée dans le registre et sert à son rapport. Délais : la saisie se fait dans les 24 heures après la fin de la réunion, puis une correction reste possible pendant 48 heures supplémentaires, avec un motif obligatoire, inscrite au registre avec l'ancienne et la nouvelle valeur. Passé ce délai, la feuille est verrouillée définitivement.
- Aucune excuse n'est possible. Toute absence est enregistrée comme absence, sans motif.
- Oubli de saisie : le chef de groupe (ou le membre chargé de la présence) reçoit un rappel à la fin de la réunion et un second avant la limite de 24 heures. Sans saisie à l'échéance, l'administrateur est alerté et peut remplir la feuille à sa place pendant la période de correction, avec inscription au registre. Aucune absence n'est jamais déduite d'un simple oubli de saisie.

Export de la feuille de présence : le chef de groupe et le membre chargé de la présence obtiennent, pour chaque réunion, un texte à copier-coller et un PDF. Le contenu comprend le groupe, le titre, la date, l'horaire, la liste des présents et celle des absents. Le PDF indique si la feuille est encore modifiable ou verrouillée, et la date de sa génération.

### 3.6 Plafond calculé de viabilité

- Aucun plafond fixe par étudiant. Le plafond vient du calcul : pour chaque étudiant i, la somme des durées des réunions de ses groupes ne peut pas dépasser T blocs.
- Aucun quota fixé d'avance par groupe. Chaque annonce est acceptée tant qu'aucun participant ne dépasse ses T blocs libres et que le premier arrivé, premier servi est respecté.
- Un service de calcul détermine le nombre maximum de réunions faisables pour la classe, sert de test de viabilité et alerte l'administrateur en cas de risque de saturation. Il s'exécute à chaque changement structurel (groupe, membre, emploi du temps) et alimente un tableau de bord de saturation pour les administrateurs. Le chef de groupe est alerté, avant d'annoncer, quand un étudiant de son groupe approche de la saturation (80 % de ses T blocs par défaut, seuil réglable par l'administrateur).

### 3.7 Changement de groupe

- Si l'étudiant a déjà un groupe : accord des deux chefs de groupe, celui du groupe quitté et celui du groupe rejoint.
- Si l'étudiant n'a aucun groupe : accord du chef du groupe d'arrivée seulement.
- Le système ne bloque jamais pour cause de conflit. Il montre d'abord la liste des chevauchements à l'étudiant et aux deux chefs, qui décident en connaissance de cause. Chaque réunion en conflit est marquée « conflit accepté » dans le registre.
- Les absences liées restent des absences, sans excuse, mais leur cause est identifiable.

### 3.8 Visibilité

- Les créneaux occupés sont visibles de toute la classe avec le nom du groupe, mais sans sujet, sans titre et sans liste de participants.
- Les détails d'une réunion ne sont visibles que des membres du groupe.
- Registre : chacun voit ce qui le concerne. En cas de litige, un administrateur peut ouvrir l'entrée précise, avec l'heure d'envoi et l'état de chaque canal, et la montrer aux personnes concernées.

### 3.9 Réunions d'urgence

- Seul le chef de groupe peut déclarer une réunion d'urgence, avec un motif obligatoire enregistré au registre.
- Une réunion d'urgence est exemptée du délai minimum D : elle peut être annoncée pour le jour même.
- Aucun chevauchement n'est permis, même pour une urgence. Elle n'est possible que sur des créneaux libres pour tous ses participants, et le verrou « premier arrivé, premier servi » s'applique comme pour toute annonce.
- Quota : chaque groupe dispose d'un nombre maximum de réunions d'urgence par semaine, fixé par l'administrateur et modifiable. Au-delà, l'urgence est refusée. Le quota se compte à la date d'annonce de l'urgence, et il est rendu si elle est annulée plus de 30 minutes avant son début, avec un motif obligatoire tracé au registre.
- Une modification du quota ne s'applique qu'aux annonces futures et s'inscrit au registre (ancienne valeur, nouvelle valeur, date, auteur).
- La présomption de connaissance et l'intolérance des absences s'appliquent comme pour une réunion ordinaire : l'envoi de la notification à l'annonce vaut preuve.
- Notifications : deux envois seulement, une notification à l'annonce (immédiate) puis un rappel juste avant le début. Il n'y a pas de rappel intermédiaire. Le rappel final est supprimé si son heure d'envoi (début moins R) est déjà passée au moment de l'annonce. Les règles d'échec d'envoi (trois essais, alerte à l'organisateur) restent les mêmes.

## 4. Gouvernance et droits

### 4.1 Hiérarchie d'administration

- Tout compte étudiant peut devenir administrateur.
- Un administrateur peut nommer un autre administrateur, et chaque nomination garde la trace de qui l'a nommé.
- Un administrateur ne peut retirer que ceux qu'il a nommés lui-même, ou leurs descendants. Il ne peut jamais remonter la chaîne.
- Le propriétaire (créateur de la classe) ne peut jamais être retiré.
- Chaque nomination et chaque retrait est inscrit au registre avec date et auteur.

### 4.2 Succession du propriétaire

- Transfert volontaire de la propriété à un autre administrateur.
- Succession automatique : après 60 jours d'inactivité du propriétaire, le premier administrateur qu'il a nommé devient propriétaire.

### 4.3 Emploi du temps de la classe

- Un administrateur importe l'emploi du temps depuis un fichier (tableur) et peut corriger un détail à la main.
- T se déduit des créneaux libres communs.
- Toute modification est enregistrée dans le registre.

### 4.4 Votes

Deux niveaux :

- **Vote de groupe** : lancé par le chef de groupe, ouvert aux seuls membres du groupe (choix du sujet, date de réunion, etc.).
- **Vote de classe** : lancé par un administrateur, ouvert à tous (décisions communes comme une date de soutenance).
- Les droits d'administration, la propriété et les règles du système sont hors vote, protégés par la hiérarchie de délégation.
- Vote obligatoire : le résultat est proclamé quand tout le monde a voté, ou à la fin du délai maximum. À l'échéance, majorité simple des votes exprimés, pour qu'un absent ne bloque jamais la classe. Les absents sont tracés dans le registre.
- Durée choisie par celui qui lance le vote, entre 24 heures et 7 jours.

Notifications de vote : à l'ouverture, chaque votant reçoit une notification (application et e-mail). Un rappel est envoyé aux seuls étudiants qui n'ont pas encore voté, à mi-durée du vote, puis un second à R avant l'échéance (R est le délai du rappel final des réunions). L'envoi vaut preuve, comme pour les réunions, et les non-votants sont tracés au registre à l'échéance.

### 4.5 Délai minimum d'annonce réglable

- Le délai minimum D n'est plus figé : un administrateur le fixe, avec 24 heures comme valeur par défaut.
- D s'exprime en nombre entier de blocs de 15 minutes.
- Un changement de D ne s'applique qu'aux annonces faites après le changement. Les réunions déjà annoncées ne sont pas touchées.
- Chaque changement est inscrit au registre avec l'ancienne valeur, la nouvelle, la date et l'auteur.
- Le rappel intermédiaire des notifications et le déplacement d'une réunion suivent la même valeur D.

### 4.6 Comptes et authentification

- Inscription avec l'e-mail étudiant et un mot de passe.
- L'e-mail est vérifié par un lien de confirmation envoyé à l'inscription.
- Aucun numéro de téléphone n'est demandé pour la bêta, car l'envoi de SMS est payant.
- Les connexions, les échecs de connexion et les changements de mot de passe ou d'e-mail sont inscrits au registre.

### 4.7 Fin de semestre et archivage

- À la fin du semestre, la classe est archivée en lecture seule : plus d'annonce, de vote ni de modification.
- Après une durée réglable par l'administrateur (12 mois par défaut), l'accès aux données de la classe est retiré aux utilisateurs. Aucune donnée n'est effacée : tout reste en base, registre compris.
- L'affichage s'adapte : un groupe, une réunion ou un nom dont l'accès a expiré apparaît avec la mention « données archivées, accès expiré », jamais avec une erreur ou une page vide.
- Le retrait d'accès est inscrit au registre, avec la date et la durée appliquée.
- Litige tardif : seul le propriétaire de la classe peut rouvrir l'accès à une entrée précise du registre, pour la montrer aux personnes concernées. Chaque réouverture est inscrite au registre avec le motif, la date et l'entrée rouverte.

### 4.8 Création des groupes et succession du chef

- Tout étudiant peut proposer un groupe, avec son nom et ses membres envisagés.
- Un administrateur valide ou refuse la proposition, et la décision est inscrite au registre avec l'auteur et la date.
- Tant que la proposition n'est pas validée, le groupe n'existe pas : aucune annonce n'est possible et il ne pèse pas dans le calcul de viabilité.
- À la validation, le demandeur devient chef du groupe.
- Départ du chef : il désigne lui-même son successeur parmi les membres du groupe avant de partir, et la désignation est inscrite au registre.
- Chef injoignable : un administrateur le constate, inscrit le constat au registre et lance un vote de groupe où les membres choisissent le nouveau chef. C'est la seule exception à la règle selon laquelle seul le chef lance un vote de groupe.

### 4.9 Départ d'un étudiant

- Un administrateur peut constater le départ d'un étudiant de la classe, avec une date d'effet. Le compte est désactivé, et l'étudiant est retiré de ses groupes et de ses réunions à venir. Les chefs concernés sont prévenus.
- Un chef de groupe peut retirer de son groupe un membre qui ne participe plus, avec un motif obligatoire. Ce membre n'est plus convoqué aux réunions à venir du groupe, et son compte reste actif.
- Les absences déjà enregistrées et l'historique de l'étudiant restent conservés dans les deux cas.
- Chaque constat de départ et chaque retrait est inscrit au registre, avec la date et l'auteur.

## 5. Modèle de données

- **Student** : id, nom, e-mail, téléphone (facultatif, réservé au SMS futur), consentement SMS (idem), date de création.
- **ClassRoom** : id, nom, propriétaire, délai minimum d'annonce D (24 heures par défaut), quota hebdomadaire de réunions d'urgence par groupe, délai du rappel final R (1 heure par défaut), seuil d'alerte de saturation (80 % par défaut), statut (active ou archivée), date d'archivage, durée avant retrait d'accès (12 mois par défaut), date de création.
- **TimetableBlock** : id, classe, jour de la semaine, bloc de début, bloc de fin, libellé du cours.
- **Group** : id, classe, nom, chef, chargé de la présence (optionnel), statut (proposé, validé, refusé), validé par, durée type d'une réunion en blocs (4 par défaut), date de création.
- **GroupMember** : groupe, étudiant, rôle (membre, adjoint, chef), date d'entrée, date de sortie.
- **AdminGrant** : id, étudiant, nommé par, date de nomination, date de retrait, retiré par.
- **Meeting** : id, groupe, organisateur, début, fin, titre, description, statut (annoncée, annulée, terminée), date d'annonce, type (présentiel ou en ligne), lieu ou lien, urgente oui ou non, motif d'urgence, motif d'annulation, rappels actifs.
- **MeetingParticipant** : réunion, étudiant, marqué « conflit accepté » oui ou non.
- **Notification** : id, réunion, étudiant, type (annonce, veille, juste avant), canal (application, push, e-mail, SMS réservé à plus tard), heure d'envoi, état (envoyée, échouée), nombre d'essais.
- **PushSubscription** : id, étudiant, adresse push du navigateur, clés, appareil, date de création, date du dernier envoi réussi.
- **Attendance** : réunion, étudiant, présent oui ou non, saisi par, date de saisie.
- **GroupChangeRequest** : id, étudiant, groupe de départ, groupe d'arrivée, accord départ, accord arrivée, date de décision.
- **Vote** : id, niveau (groupe ou classe), groupe éventuel, lancé par, question, options, début, échéance, statut.
- **VoteBallot** : vote, étudiant, option choisie, date.
- **RegistryEntry** : id, type d'événement, horodatage, auteur, données associées, empreinte de chaîne. Aucune modification ni suppression possible.

## 6. Interface : style, langues et accessibilité

- Style sobre et épuré : fond clair, une seule couleur d'accent, typographie nette, animations discrètes et fluides.
- Mode sombre disponible en option, avec le même soin de contraste.
- Les images (banque Pexels) servent à l'accueil et aux écrans vides, pas à décorer chaque écran.
- Priorité à la clarté : créneaux occupés, créneaux libres, conflits et absences se distinguent d'un coup d'œil, sans dépendre de la couleur seule.
- Langues : français et anglais dès la bêta, avec un sélecteur de langue. Tous les textes sont rangés dans des fichiers de langue, ce qui permet d'ajouter d'autres langues sans toucher au code. Chaque étudiant a une langue préférée, et les e-mails, les notifications et le PDF d'export la suivent.
- Le registre stocke des codes d'événement indépendants de la langue, traduits à l'affichage.
- Accessibilité de base : contrastes lisibles, navigation complète au clavier, compatibilité avec les lecteurs d'écran, tailles de texte ajustables.

## 7. Algorithmes

### 7.1 Le temps

- Unité : le bloc de 15 minutes. Tout instant de début ou de fin tombe sur une frontière de bloc.
- Une semaine va du lundi 00:00 au dimanche 24:00, dans un fuseau horaire unique défini pour la classe.
- Deux réunions A et B se chevauchent si A.début < B.fin ET B.début < A.fin. Si A.fin = B.début, elles ne se chevauchent pas.

### 7.2 Annonce d'une réunion

```
annoncer(réunion, auteur, maintenant):
  1. droits : auteur est chef ou adjoint du groupe (chef seul si urgente)
  2. participants : liste non vide, tous membres actifs du groupe
  3. forme : début ≥ maintenant, durée = nombre entier de blocs
  4. délai : si non urgente, (début − maintenant) ≥ D sinon refus DELAI
  5. cours : tous les blocs sont dans des créneaux libres communs sinon refus COURS
  6. si urgente : motif obligatoire ET urgences du groupe dans la semaine < quota sinon refus QUOTA
  7. TRANSACTION :
       verrouiller les participants dans l'ordre croissant de leur id
       pour chaque participant p :
         conflits(p) = réunions annoncées de p qui chevauchent la nouvelle
       si au moins un conflit : annuler la transaction, refus CONFLIT
                                (liste : étudiant, créneau, nom du groupe)
       enregistrer la réunion et ses participants (statut annoncée)
       écrire l'entrée de registre
       planifier les notifications
     FIN TRANSACTION
```

- Le refus CONFLIT n'affiche que l'étudiant, le créneau et le nom du groupe, jamais le titre ni les participants de l'autre réunion.
- Après tout refus, le système propose une nouvelle liste de créneaux libres pour tous les participants.
- Le quota d'urgences se compte sur la semaine de la date d'annonce, et il est rendu en cas d'annulation plus de 30 minutes avant le début.

### 7.3 Créneaux libres communs

```
créneaux_libres(groupe, participants, durée_en_blocs, maintenant, urgente):
  occupé(p) = blocs de cours ∪ blocs des réunions annoncées de p
  libre(p)  = tous les blocs de la fenêtre − occupé(p)
  commun    = intersection des libre(p) pour les participants
  début_min = maintenant si urgente, sinon maintenant + D
  renvoyer les débuts ≥ début_min tels que durée_en_blocs blocs consécutifs
           soient tous dans commun
```

La fenêtre de recherche couvre par défaut les 14 prochains jours.

### 7.4 Annulation, déplacement, participants

- Annulation : motif obligatoire, statut annulée, créneaux libérés tout de suite, entrée de registre, notification des participants.
- Déplacement : annulation de l'ancienne réunion et nouvelle annonce complète (7.2), avec le délai D et les notifications repartant de zéro. Si la nouvelle annonce est refusée, l'ancienne réunion reste en place.
- Ajout d'un participant : même vérification que 7.2 pour lui seul (délai D sauf urgence, absence de conflit), avec notification immédiate.
- Retrait d'un participant : libre, avec motif et notification de la personne retirée.

### 7.5 Planification des notifications

```
planifier(réunion):
  T0 = maintenant                        → notification d'annonce, immédiate
  Tfinal = début − R                     → rappel final
  Tmilieu = début − 24 h, ou (maintenant + début) / 2 si début − maintenant < 24 h
  rappel intermédiaire : seulement si réunion non urgente
                         ET maintenant < Tmilieu < Tfinal
  rappel final : supprimé si Tfinal ≤ maintenant
```

- Canaux : application (boîte de réception et notification push) et e-mail, un envoi par canal et par destinataire.
- Échec d'e-mail : trois nouveaux essais à intervalles croissants (1 minute, 5 minutes, 15 minutes par défaut), chaque essai inscrit au registre. Après le troisième échec, l'organisateur est alerté.
- Les rappels d'une réunion annulée ou déplacée sont supprimés.

### 7.6 Viabilité de la classe

Données : T = nombre de blocs libres communs dans la semaine, les étudiants, et pour chaque groupe j ses membres et sa durée type d\_j en blocs. Inconnue : x\_j, nombre de réunions du groupe j dans la semaine.

```latex
\max \sum_j x_j \quad \text{avec} \quad \sum_{j \ni i} d_j \, x_j \le T \ \text{pour chaque étudiant } i, \quad x_j \ge 0
```

- C'est une optimisation linéaire, résolue par un solveur standard. Elle donne une borne haute : elle compte les blocs de chaque étudiant mais ne garantit pas que les horaires s'alignent. Le calcul exact (coloration de graphe) est volontairement écarté pour la bêta.
- Taux de saturation d'un étudiant : blocs occupés par ses réunions annoncées de la semaine, divisés par T. Alerte au chef de groupe quand il atteint le seuil (80 % par défaut).
- Déclenchement : à chaque changement de groupe, de membre ou d'emploi du temps.
- Contrat avec le service Python : une requête avec T, la liste des étudiants et la liste des groupes (id, membres, d\_j). Une réponse avec le maximum global, les x\_j et le taux de saturation par étudiant.

### 7.7 Changement de groupe

```
migrer(étudiant, départ, arrivée):
  accord requis : chef du groupe de départ (s'il y en a un) ET chef du groupe d'arrivée
  conflits = réunions à venir de l'arrivée qui chevauchent celles de l'étudiant
  afficher la liste des conflits à l'étudiant et aux deux chefs
  l'étudiant confirme
  appliquer : retirer du départ, ajouter à l'arrivée
  marquer chaque réunion en conflit « conflit accepté », écrire le registre
```

Ce changement ne bloque jamais à cause d'un conflit : c'est le seul cas où un chevauchement existe, assumé et tracé.

### 7.8 Registre immuable

- Entrée = type d'événement, horodatage, auteur, données associées, empreinte.
- Chaînage : empreinte = SHA-256(empreinte de l'entrée précédente + contenu canonique de l'entrée).
- La base interdit toute modification et toute suppression d'une entrée, au niveau des droits de la base, pas seulement dans le code.
- Une vérification d'intégrité recalcule la chaîne et signale toute rupture.

### 7.9 Concurrence

- Verrou sur les participants pendant la vérification et l'enregistrement, toujours dans l'ordre croissant des identifiants pour éviter les blocages.
- Premier enregistré, premier servi : le second reçoit un refus immédiat et une nouvelle liste de créneaux.

## 8. Architecture technique

### 8.1 Composants

Tout tourne sur un seul petit serveur loué, avec Docker Compose.

| Composant | Technologie | Rôle |
| --- | --- | --- |
| Interface | React, en PWA installable | Écrans, installation sur le téléphone, fichiers de langue français et anglais |
| API principale | Spring Boot (Java) | Comptes, droits, groupes, réunions, votes, registre, verrous, notifications |
| Service de viabilité | Python avec FastAPI et SciPy | Calcul d'optimisation (7.6), sans état, joignable seulement par l'API |
| Base de données | PostgreSQL | Données, transactions, verrous, registre |
| Passerelle | Caddy | HTTPS automatique et routage vers l'interface et l'API |

Toujours utiliser les dernières versions stables, et noter les versions retenues dans le dépôt.

### 8.2 Choix imposés

- Base de données : une seule base PostgreSQL, avec des migrations versionnées (Flyway). Les instants sont stockés en UTC, et la conversion se fait à l'affichage.
- Verrous : verrouillage pessimiste des lignes des participants (`SELECT … FOR UPDATE`), dans l'ordre croissant des identifiants, à l'intérieur d'une transaction (7.2 et 7.9).
- Registre : table en ajout seul. Le rôle de base utilisé par l'API n'a aucun droit de modification ni de suppression sur cette table, un déclencheur rejette tout essai, et l'empreinte chaînée est calculée dans la transaction (7.8).
- Notifications : une table de notifications planifiées avec leur heure d'envoi. Un planificateur la lit toutes les minutes, envoie ce qui est dû, et reprend sans perte après un redémarrage. Chaque tentative est inscrite au registre.
- Notifications d'application : une boîte de réception dans l'interface avec compteur de non-lus, plus des notifications push (Web Push avec clés VAPID) envoyées au navigateur ou à la PWA installée, avec le consentement de l'étudiant. Sur iPhone, le push exige que la PWA soit installée sur l'écran d'accueil : l'interface guide l'étudiant pour le faire. Une adresse push expirée est supprimée et l'échec est inscrit au registre. Le push double la boîte de réception sans la remplacer, et l'e-mail reste le second canal de preuve.
- E-mails : envoi par un service d'e-mails transactionnels à offre gratuite, suffisante pour une classe. Les retours de livraison (accepté, livré, rejeté) arrivent par webhook et sont inscrits au registre.
- Authentification : mot de passe haché avec un algorithme moderne (Argon2 ou bcrypt), cookie de session HttpOnly, protection contre le CSRF, limitation du nombre d'essais de connexion.
- Service de viabilité : un seul point d'entrée (POST /viability), une requête, une réponse, sur le réseau interne uniquement.
- Interface : le service worker met en cache l'application elle-même, mais aucune action n'est possible hors ligne, car chaque annonce exige le serveur.
- Secrets : variables d'environnement, jamais dans le dépôt, avec un fichier .env.example.
- Sauvegardes : copie quotidienne de la base, conservée hors du serveur, avec une procédure de restauration testée.

### 8.3 Organisation du dépôt

```
/backend      API Spring Boot
/frontend     Interface React (PWA)
/viability    Service Python
/deploy       docker-compose.yml, Caddyfile, .env.example, scripts de sauvegarde
/docs         Spécification (ce document) et décisions
```

### 8.4 Points d'entrée principaux de l'API

- Comptes : inscription, vérification de l'e-mail, connexion, déconnexion, profil et langue.
- Classe : emploi du temps (import et correction), paramètres réglables (D, R, quota d'urgences, seuil de saturation, durée avant retrait d'accès), administrateurs.
- Groupes : proposition, validation, membres, adjoints, chargé de la présence, changement de groupe.
- Réunions : créneaux libres, annonce, annulation, déplacement, ajout et retrait de participants, feuille de présence, export.
- Votes : lancement, vote, résultat.
- Registre : consultation de ce qui me concerne, ouverture d'une entrée en cas de litige, réouverture après expiration.
- Viabilité : tableau de bord administrateur, alertes aux chefs.

### 8.5 Déploiement

- Quatre conteneurs (Caddy, API, service de viabilité, PostgreSQL), un volume persistant pour la base, un réseau interne.
- Une intégration continue qui lance tous les tests à chaque envoi de code, et qui bloque en cas d'échec.
- Un script de déploiement unique, qui permet de reconstruire le serveur depuis le dépôt.

## 9. Plan de réalisation

Sept modules, dans cet ordre. Un module ne commence que quand la porte du précédent est franchie : tous ses tests passent et tu as validé par écrit.

| N° | Module | Dépend de | Livrable | Porte de validation |
| --- | --- | --- | --- | --- |
| M1 | Base de données et registre | Aucun | Schéma PostgreSQL, migrations, registre en ajout seul avec chaîne d'empreintes | Tests de schéma et d'immuabilité verts, toute modification du registre rejetée |
| M2 | Backend | M1 | API Spring Boot : comptes, droits, classe, groupes, réunions, votes, présence, archivage | Tests unitaires et d'intégration verts, scénarios de concurrence passés |
| M3 | Notifications | M2 | Planificateur, boîte de réception, push, e-mail, retours de livraison | Tests d'envoi, de reprise après redémarrage et d'échec verts |
| M4 | Service de viabilité | M1, M2 | Service Python, contrat POST /viability, tableau de bord et alertes | Résultats identiques à des cas calculés à la main |
| M5 | Frontend | M2, M3, M4 | PWA React en français et anglais, style sobre, images, animations | Parcours complets réussis sur téléphone et sur ordinateur |
| M6 | Déploiement | M1 à M5 | Docker Compose, Caddy, sauvegardes, intégration continue | Reconstruction du serveur depuis le dépôt réussie |
| M7 | Tests finaux | M1 à M6 | Suite de bout en bout, rapport de couverture et d'écarts | Tous les scénarios du prompt du module réussis |

Règles de passage :

- À chaque porte, l'agent remet un rapport d'arrêt (fait, testé, écarts, questions) et attend ton accord écrit.
- Si un test d'un module ultérieur révèle un défaut dans un module précédent, l'agent revient au module concerné, corrige, puis relance toutes les portes suivantes.
- Chaque module a son prompt détaillé (sections 11 à 17). L'agent doit l'exécuter intégralement en arrivant sur le module.

## 10. Prompt maître

À donner en premier à l'agent, avant tout module. Il s'applique à tous les modules et prime sur les habitudes de l'agent.

```
PROMPT MAÎTRE — À LIRE ET À APPLIQUER AVANT TOUT MODULE

RÔLE
Tu es un ingénieur logiciel senior, rigoureux et prudent. Tu construis l'application de gestion de réunions étudiantes décrite dans la spécification jointe (sections 1 à 9). Tu travailles comme une équipe de production : un expert par module, jamais pressé, jamais approximatif. Une application qui fait des erreurs de preuve ou de conflit est pire qu'une application incomplète.

CE QUE JE TE FOURNIS
- La spécification complète : elle est la seule source de vérité.
- Un prompt détaillé par module (sections 11 à 17). En arrivant sur un module, tu exécutes son prompt intégralement, après l'avoir relu en entier.
- Un dépôt vide au départ.

PARTIE 1 — PRINCIPE
La spécification prime sur tes habitudes, sur tes préférences techniques et sur ce qui te semble plus simple. Si elle te paraît fausse, incomplète ou contradictoire, tu ne la corriges pas toi-même : tu t'arrêtes et tu poses la question (partie 3.3).
Les identifiants du code (classes, tables, variables) sont en anglais, comme dans le modèle de données. Tout texte visible par l'utilisateur est en français et en anglais, dans des fichiers de langue.

PARTIE 2 — RÈGLES NON NÉGOCIABLES
Ces règles sont vraies dans tous les modules. Une seule violation rend le travail inacceptable.
1. Zéro chevauchement : à l'annonce, aucun participant n'a deux réunions en même temps (fin = début n'est pas un chevauchement). Seule exception : la migration de groupe (7.7), assumée et tracée.
2. Délai D : toute annonce respecte le délai minimum D, sauf une réunion d'urgence déclarée par le chef de groupe dans la limite du quota hebdomadaire. Même une urgence ne chevauche jamais rien.
3. Présomption de connaissance : l'envoi de la notification vaut preuve. La lecture n'est jamais une condition.
4. Aucune excuse d'absence : une absence est toujours une absence.
5. Registre immuable : aucune modification, aucune suppression, chaîne d'empreintes vérifiable.
6. Concurrence : verrous sur les participants dans l'ordre croissant des identifiants, premier enregistré premier servi.
7. Visibilité : tous voient les créneaux occupés avec le nom du groupe. Sujet, titre et participants restent privés aux membres.
8. Hiérarchie d'administration : on ne retire que ceux qu'on a nommés ou leurs descendants. Le propriétaire n'est jamais révocable. Droits d'administration, propriété et règles du système sont hors vote.
9. Canaux : application (boîte de réception et push) et e-mail. Aucun SMS dans la bêta.
10. Temps : blocs de 15 minutes, instants stockés en UTC.

PARTIE 3 — MÉTHODE DE TRAVAIL
3.1 Avant de commencer un module : relis la spécification et le prompt du module, résume ce que tu as compris en dix lignes maximum, liste tes doutes, pose tes questions, puis attends ma réponse.
3.2 Travaille par étapes courtes. À chaque étape : annonce ce que tu vas faire, fais-le, teste, montre le résultat, puis ARRÊTE-TOI et attends mon accord avant de continuer.
3.3 Au moindre doute, arrête-toi. Pose ta question ainsi : le contexte en deux phrases, deux ou trois options, ta recommandation. Ne devine jamais, ne choisis jamais en silence.
3.4 N'invente rien : aucune règle, aucun champ, aucun écran, aucune dépendance absents de la spécification sans mon accord.
3.5 Tiens un journal des décisions dans /docs/decisions.md : date, question, décision, raison.
3.6 À chaque arrêt, remets ce rapport : FAIT, TESTÉ (nombre de tests et résultat), ÉCARTS avec la spécification, QUESTIONS, PROCHAINE ÉTAPE.

PARTIE 4 — TESTS
- Écris les tests en même temps que le code, jamais après coup.
- Lance toute la suite à chaque étape. Si un test échoue, tu le corriges avant d'avancer. Tu ne désactives jamais un test pour le faire passer.
- Chaque règle de la partie 2 doit avoir au moins un test qui prouve qu'elle est respectée et un test qui prouve qu'une violation est refusée.
- Teste les cas limites : minuit, plusieurs jours, fin égale à début, un seul bloc, liste de participants vide, requêtes simultanées.
- Un module n'est terminé que lorsque tous ses tests passent ET que tous les tests des modules précédents passent encore.

PARTIE 5 — QUALITÉ ET SÉCURITÉ
- Aucun secret dans le dépôt : variables d'environnement et fichier .env.example.
- Valide toutes les entrées côté serveur. Ne fais jamais confiance au client.
- Vérifie les droits à chaque appel, jamais seulement dans l'interface.
- Messages d'erreur clairs pour l'utilisateur, détails techniques uniquement dans les journaux.
- Code lisible, fonctions courtes, noms explicites, commentaires utiles seulement.
- Petits commits, messages clairs.

PARTIE 6 — RÈGLE DE REPLI
Si tu ne peux pas réaliser une exigence avec certitude, tu ne la simules pas et tu n'écris pas une version approximative qui a l'air de marcher. Tu laisses un marqueur TODO explicite, tu le signales dans ton rapport et tu me poses la question.

PARTIE 7 — INTERDITS STRICTS
- Modifier ou supprimer une entrée du registre.
- Autoriser un chevauchement hors migration de groupe.
- Déduire une absence d'un oubli de saisie.
- Compter la lecture comme condition de la preuve d'envoi.
- Envoyer un SMS.
- Afficher à un utilisateur le titre ou les participants d'une réunion d'un autre groupe.
- Passer à l'étape suivante avec un test en échec.
- Ajouter une fonctionnalité non demandée.
- Mettre un mot de passe, une clé ou un jeton dans le dépôt.

PARTIE 8 — DÉFINITION DE TERMINÉ (pour chaque module)
- Toutes les exigences du prompt du module sont réalisées ou signalées.
- Tous les tests passent, y compris ceux des modules précédents.
- Le journal des décisions est à jour.
- Le rapport d'arrêt final est remis.
- J'ai répondu par écrit : « module validé ».

PARTIE 9 — ORDRE DES MODULES
M1 Base de données et registre, M2 Backend, M3 Notifications, M4 Service de viabilité, M5 Frontend, M6 Déploiement, M7 Tests finaux. Tu ne commences jamais un module avant la validation du précédent.

NORME FINALE
Tu es un artisan, pas une machine à produire du code. Moins de fonctionnalités, mais toutes exactes, testées et conformes à la spécification. En cas de doute : arrête-toi et demande.
```

## 11. Prompt du module M1 : base de données et registre

```
PROMPT M1 — BASE DE DONNÉES ET REGISTRE

RÔLE
Tu es un expert PostgreSQL, spécialiste de la modélisation relationnelle, de l'intégrité des données et des journaux d'audit immuables. Tu ne fais confiance à aucun code applicatif pour protéger une règle que la base peut garantir elle-même.

CE QUE JE TE FOURNIS
- La spécification complète, surtout les sections 3 (règles), 4 (gouvernance), 5 (modèle de données), 7.8 (registre), 7.9 (concurrence) et 8.2 (choix imposés).
- Le prompt maître (section 10), que tu appliques entièrement.

PARTIE 1 — MISSION
Livrer le schéma complet de PostgreSQL, ses migrations versionnées avec Flyway, un registre en ajout seul à chaîne d'empreintes, les contraintes qui rendent impossibles les états interdits, des vues de visibilité, des données de test et une suite de tests complète.

PARTIE 2 — SCHÉMA
Crée toutes les entités de la section 5 : Student, ClassRoom, TimetableBlock, Group, GroupMember, AdminGrant, Meeting, MeetingParticipant, Notification, Attendance, GroupChangeRequest, Vote, VoteBallot, RegistryEntry, PushSubscription.
Règles de construction :
- Clés primaires partout, clés étrangères partout, colonnes obligatoires NOT NULL sauf justification.
- Instants en timestamptz, toujours en UTC.
- Une réunion a un début et une fin alignés sur des frontières de 15 minutes (secondes à zéro, minutes multiples de 15) et la fin est strictement après le début. Garantis-le par des contraintes CHECK.
- ClassRoom porte tous les paramètres réglables : D (en blocs, 24 heures par défaut, soit 96 blocs), R (rappel final, 1 heure par défaut), quota hebdomadaire d'urgences par groupe, seuil d'alerte de saturation (80 % par défaut), durée avant retrait d'accès (12 mois par défaut), statut (active ou archivée), date d'archivage.
- Group porte son statut (proposé, validé, refusé), sa durée type de réunion en blocs (4 par défaut), son chef, son chargé de présence optionnel.
- Notification doit pouvoir se rattacher soit à une réunion soit à un vote : colonnes meeting_id et vote_id, une seule des deux renseignée (CHECK).
- Vote stocke ses options dans une colonne jsonb et son niveau (groupe ou classe).
- Un étudiant ne peut avoir qu'une appartenance active par groupe (contrainte d'unicité partielle).

PARTIE 3 — CONTRAINTES QUI PROTÈGENT LES RÈGLES
3.1 Zéro chevauchement. Dans MeetingParticipant, ajoute la période de la réunion (tstzrange semi-ouverte, début inclus, fin exclue) et une contrainte d'exclusion GiST (extension btree_gist) : un même étudiant ne peut pas avoir deux périodes qui se chevauchent, pour les lignes actives dont conflict_accepted est faux. Une réunion annulée ou un participant retiré sort de la contrainte. Fin égale à début n'est pas un chevauchement. Cette contrainte est un filet de sécurité : le backend vérifie d'abord, la base garantit ensuite.
3.2 Hiérarchie d'administration. Un seul propriétaire par classe, jamais révocable (un déclencheur refuse son retrait). Chaque AdminGrant garde qui l'a nommé. Un déclencheur ou une contrainte empêche les cycles dans la chaîne de nomination.
3.3 Présence. Une ligne Attendance par (réunion, étudiant), unique. La table garde l'auteur et la date de saisie.
3.4 Verrouillage de la feuille de présence : la date limite de correction est stockée, aucune modification n'est acceptée au-delà par la base.

PARTIE 4 — REGISTRE
4.1 Table RegistryEntry : id (bigserial), occurred_at, event_type (code, pas de texte traduit), actor_id (peut être nul pour le système), payload (jsonb), prev_hash, hash.
4.2 Empreinte : SHA-256 de la concaténation de prev_hash et du contenu canonique de l'entrée (type, horodatage, auteur, payload au format texte de jsonb). La première entrée a un prev_hash fixe documenté.
4.3 Écriture uniquement par une fonction SQL append_registry_entry, qui prend un verrou consultatif (advisory lock) pour sérialiser l'ajout, lit la dernière entrée, calcule l'empreinte et insère, le tout dans la transaction de l'appelant. Si la transaction métier échoue, l'entrée n'existe pas.
4.4 Immuabilité : le rôle utilisé par l'API n'a que SELECT sur la table et EXECUTE sur la fonction. Un déclencheur refuse UPDATE, DELETE et TRUNCATE pour tous les rôles sauf un rôle de maintenance documenté et jamais utilisé par l'API.
4.5 Fonction verify_registry_chain() : recalcule toute la chaîne et renvoie l'identifiant de la première rupture, ou nul si tout est intact.
4.6 Types d'événements, liste minimale : meeting_announced, meeting_cancelled, meeting_moved, participant_added, participant_removed, notification_sent, notification_failed, notification_retried, email_delivery_status, push_sent, push_expired, attendance_recorded, attendance_corrected, vote_launched, vote_closed, non_voter_recorded, admin_granted, admin_revoked, ownership_transferred, ownership_succession, class_param_changed, timetable_changed, group_proposed, group_validated, group_refused, chief_designated, chief_unreachable_noted, group_change_accepted, conflict_accepted, member_removed, student_departed, access_expired, access_reopened, login, login_failed, password_changed, email_changed. Si un événement manque, ne l'invente pas : demande.

PARTIE 5 — VISIBILITÉ ET PERFORMANCE
- Crée une vue v_busy_slots : début, fin, nom du groupe, et rien d'autre (ni titre, ni description, ni participants) pour les réunions annoncées.
- Crée les index nécessaires aux requêtes de conflit et de créneaux libres (par étudiant et par période), et prouve avec EXPLAIN que la requête de conflit les utilise.
- Fournis des données de test réalistes dans un script séparé, jamais appliqué en production.

PARTIE 6 — TESTS (Testcontainers avec un vrai PostgreSQL)
- Chaque contrainte CHECK : une valeur valide passe, une valeur invalide est rejetée.
- Exclusion GiST : deux réunions qui se chevauchent pour un même étudiant sont refusées ; fin égale à début passe ; une ligne avec conflict_accepted vrai passe ; une réunion annulée libère la période.
- Registre : UPDATE, DELETE et TRUNCATE échouent avec le rôle de l'API ; la chaîne est valide après 1 000 insertions ; une altération simulée par le rôle de maintenance est détectée par verify_registry_chain ; 50 insertions parallèles produisent une chaîne cohérente, sans trou ni doublon.
- Hiérarchie : le propriétaire ne peut pas être retiré ; un cycle de nomination est refusé.
- Vue v_busy_slots : aucune colonne privée n'est exposée.
- Migrations : une base vide arrive à la dernière version, et rejouer ne casse rien.

PARTIE 7 — INTERDITS STRICTS
- Modifier une migration déjà appliquée : on en ajoute une nouvelle.
- Donner au rôle de l'API un droit de modification sur le registre.
- Stocker un instant sans fuseau.
- Stocker du texte traduit dans le registre.
- Appliquer les données de test en production.
- Oublier un index sur une clé étrangère utilisée dans une jointure fréquente.

PARTIE 8 — ÉTAPES ET POINTS D'ARRÊT
Étape 1 : lecture, résumé en dix lignes, doutes, questions. ARRÊT.
Étape 2 : schéma des entités sans le registre. Tests de schéma. ARRÊT.
Étape 3 : contraintes de la partie 3. Tests. ARRÊT.
Étape 4 : registre, fonction d'ajout, droits, déclencheurs, vérification de chaîne. Tests. ARRÊT.
Étape 5 : vue, index, EXPLAIN, données de test. ARRÊT.
Étape 6 : suite complète, rapport final, journal des décisions à jour. ARRÊT, attente de « module validé ».

PARTIE 9 — CONTRÔLE QUALITÉ FINAL
- Un chevauchement est-il impossible à insérer, même en contournant le backend ?
- Une entrée de registre est-elle impossible à modifier ou supprimer avec le rôle de l'API ?
- La chaîne se vérifie-t-elle en une commande ?
- Les 15 entités et tous les paramètres réglables existent-ils ?
- La vue de visibilité cache-t-elle bien le titre, la description et les participants ?
- Toutes les migrations s'appliquent-elles depuis une base vide ?
- Tous les tests passent-ils ?

NORME FINALE
Une base qui rend les états interdits impossibles vaut mieux que cent vérifications dans le code. Un seul registre, une seule chaîne, aucune exception.
```

## 12. Prompt du module M2 : backend

```
PROMPT M2 — BACKEND

RÔLE
Tu es un expert back-end Java et Spring Boot, spécialiste des API sécurisées, des transactions, de la concurrence et des règles métier strictes. Tu traites chaque règle de la spécification comme un contrat : si elle n'a pas de test qui la prouve, elle n'existe pas.

CE QUE JE TE FOURNIS
- La spécification complète, surtout les sections 3, 4, 7 et 8.
- Le module M1 livré et validé (schéma, registre, contraintes).
- Le prompt maître (section 10), que tu appliques entièrement.

PARTIE 1 — MISSION
Construire l'API Spring Boot qui implémente toutes les règles métier : comptes, classe, administration, groupes, réunions, présence, votes, archivage, consultation du registre. L'API est la seule porte d'entrée de la base. Elle ne gère pas l'envoi des notifications (M3) ni le calcul de viabilité (M4), mais elle leur fournit les points d'accroche.

PARTIE 2 — ARCHITECTURE
- Dernières versions stables de Java et de Spring Boot. Maven ou Gradle, au choix, à noter dans le journal des décisions.
- Couches séparées : contrôleurs (HTTP seulement), services (règles métier), dépôts (accès aux données). Un package par domaine : auth, classroom, admin, group, meeting, attendance, vote, registry, archive.
- L'horloge est injectable (une interface Clock) pour pouvoir tester le délai D, les rappels et les échéances sans attendre.
- L'API renvoie des CODES d'erreur stables (par exemple DELAI, CONFLIT), jamais de phrases traduites. L'interface traduit.
- Toute écriture métier passe par une transaction qui écrit aussi l'entrée de registre via la fonction append_registry_entry.
- Authentification : cookie de session HttpOnly, protection CSRF, mots de passe hachés (Argon2 ou bcrypt), limitation des essais de connexion.

PARTIE 3 — DOMAINES À IMPLÉMENTER
3.1 Comptes (spec 4.6) : inscription avec l'e-mail étudiant et un mot de passe, vérification de l'e-mail par jeton à durée limitée, connexion, déconnexion, profil, langue préférée (français ou anglais). Connexions, échecs, changements de mot de passe et d'e-mail vont au registre.
3.2 Classe et paramètres (spec 4.3, 4.5, 3.6) : import de l'emploi du temps depuis un fichier tableur, correction manuelle, calcul de T (blocs libres communs de la semaine). Paramètres réglables : D, R, quota d'urgences, seuil de saturation, durée avant retrait d'accès. Seuls les administrateurs modifient. Chaque changement est écrit au registre avec l'ancienne et la nouvelle valeur, et ne s'applique qu'aux annonces futures. Le format du fichier n'est pas défini : propose-en un et pose la question.
3.3 Administration (spec 4.1, 4.2) : nominer, retirer (uniquement ceux qu'on a nommés ou leurs descendants), transférer la propriété, succession automatique au premier administrateur nommé après 60 jours d'inactivité du propriétaire (tâche planifiée).
3.4 Groupes (spec 4.8, 4.9, 3.7) : proposition, validation ou refus par un administrateur, chef, un ou deux adjoints, chargé de présence, ajout de membres, retrait par le chef avec motif, départ d'un étudiant constaté par un administrateur, désignation d'un successeur par le chef, constat de chef injoignable par un administrateur suivi d'un vote de groupe. Changement de groupe (7.7) : accord des deux chefs (ou du seul chef d'arrivée), liste des conflits montrée à l'étudiant et aux chefs, confirmation de l'étudiant, marquage « conflit accepté ».
3.5 Réunions (spec 3.1, 3.2, 3.3, 3.9, 7.2 à 7.4) : créneaux libres communs, annonce complète, urgence, annulation avec motif, déplacement atomique, ajout et retrait de participants, type et lieu. Codes de refus : DROITS, PARTICIPANTS_INVALIDES, FORME, DELAI, COURS, QUOTA, CONFLIT. Le refus CONFLIT renvoie seulement étudiant, créneau et nom du groupe. Après un refus, renvoie une liste de créneaux libres. Le quota se rend si l'urgence est annulée plus de 30 minutes avant son début.
3.6 Présence (spec 3.5) : saisie par le chef ou le chargé de présence dans les 24 heures après la fin, correction possible 48 heures de plus avec motif, verrouillage ensuite. Si la feuille est absente à l'échéance, l'administrateur est alerté et peut la remplir pendant la période de correction. Aucune absence n'est jamais déduite d'un oubli. Export : texte à copier-coller et PDF.
3.7 Votes (spec 4.4) : vote de groupe lancé par le chef, vote de classe lancé par un administrateur, durée entre 24 heures et 7 jours, vote obligatoire, clôture quand tout le monde a voté ou à l'échéance, majorité simple des votes exprimés, non-votants inscrits au registre. Droits d'administration, propriété et règles du système sont refusés comme objet de vote. Cas non défini : l'égalité des votes. Ne le tranche pas : pose la question.
3.8 Archivage (spec 4.7) : archivage de la classe en lecture seule, retrait d'accès après la durée réglée sans effacer, réouverture d'une entrée par le propriétaire seul avec motif.
3.9 Registre (spec 3.8) : chacun consulte ce qui le concerne ; un administrateur ouvre une entrée précise en cas de litige.
3.10 Points d'accroche : une interface appelée après chaque changement structurel (groupe, membre, emploi du temps) pour déclencher le calcul de viabilité, et une interface appelée après chaque annonce pour planifier les notifications. Les implémentations réelles viennent dans M3 et M4.

PARTIE 4 — CONCURRENCE
- Annonce, ajout de participant et changement de groupe verrouillent les lignes des étudiants concernés dans l'ordre croissant des identifiants, avec une vérification de conflit dans la même transaction.
- Premier enregistré, premier servi : le second reçoit CONFLIT immédiatement, sans attente.
- Écris des tests où 20 annonces visent le même créneau en parallèle : une seule doit passer. Écris aussi un test de blocage croisé (deux annonces avec les mêmes participants dans un ordre différent) : aucun interblocage.

PARTIE 5 — TESTS
- Chaque règle de la partie 2 du prompt maître : un test de respect et un test de refus.
- Matrice des droits : pour chaque point d'entrée et chaque rôle (non connecté, étudiant, membre, adjoint, chef, administrateur, propriétaire), la réponse attendue.
- Cas limites : réunion à minuit, de plusieurs jours, d'un seul bloc, fin égale à début, annonce exactement à D heures, à D moins un bloc, urgence au quota, urgence au quota plus un.
- Tests de la hiérarchie d'administration, du changement de groupe, de la feuille de présence aux frontières de 24 et 72 heures, des votes.
- Tests aléatoires sur la formule de chevauchement, comparée à une implémentation naïve.
- Couverture visée : toutes les règles métier, pas seulement un pourcentage de lignes.

PARTIE 6 — INTERDITS STRICTS
- Une règle métier dans un contrôleur.
- Un droit vérifié seulement dans l'interface.
- Un texte traduit renvoyé par l'API.
- Une écriture métier sans entrée de registre dans la même transaction.
- L'heure du système lue directement au lieu de l'horloge injectable.
- Une réponse qui révèle le titre ou les participants d'une réunion d'un autre groupe.
- Un mot de passe ou un jeton dans les journaux.

PARTIE 7 — ÉTAPES ET POINTS D'ARRÊT
Étape 1 : lecture, résumé, doutes, questions (dont l'égalité de vote et le format du tableur). ARRÊT.
Étape 2 : squelette, horloge, sécurité, comptes (3.1). Tests. ARRÊT.
Étape 3 : classe, paramètres, administration (3.2, 3.3). Tests. ARRÊT.
Étape 4 : groupes et changement de groupe (3.4). Tests. ARRÊT.
Étape 5 : réunions, créneaux libres, annonce, urgence (3.5, partie 4). Tests de concurrence. ARRÊT.
Étape 6 : annulation, déplacement, participants. Tests. ARRÊT.
Étape 7 : présence et export (3.6). Tests. ARRÊT.
Étape 8 : votes (3.7). Tests. ARRÊT.
Étape 9 : archivage, registre, points d'accroche (3.8 à 3.10). Tests. ARRÊT.
Étape 10 : suite complète, matrice des droits, rapport final. ARRÊT, attente de « module validé ».

PARTIE 8 — CONTRÔLE QUALITÉ FINAL
- Chaque règle de la section 3 de la spécification a-t-elle son test ?
- Une annonce en conflit est-elle refusée avec le bon code et sans fuite d'information ?
- 20 annonces simultanées sur un créneau : une seule passe ?
- Toute écriture métier a-t-elle son entrée de registre ?
- La matrice des droits est-elle complète et verte ?
- Les paramètres changent-ils seulement les annonces futures ?
- Les modules précédents passent-ils encore ?

NORME FINALE
Un backend qui laisse passer une double réservation, ou qui efface une preuve, a échoué, même s'il est rapide et élégant. Exactitude d'abord, puis lisibilité, puis vitesse.
```

## 13. Prompt du module M3 : notifications

```
PROMPT M3 — NOTIFICATIONS

RÔLE
Tu es un expert des systèmes de notification fiables : planification, files de tâches, idempotence, e-mail transactionnel et Web Push. Pour ce projet, une notification est une PREUVE. Une notification perdue ou envoyée deux fois est un défaut grave.

CE QUE JE TE FOURNIS
- La spécification complète, surtout 3.4, 3.5, 3.9, 4.4, 7.5 et 8.2.
- Les modules M1 et M2 livrés et validés.
- Le prompt maître (section 10), que tu appliques entièrement.

PARTIE 1 — MISSION
Construire le planificateur de notifications, la boîte de réception, l'envoi push, l'envoi d'e-mails avec retours de livraison, les relances et les alertes. Chaque envoi, retentative et échec est inscrit au registre.

PARTIE 2 — QUOI ENVOYER ET QUAND
2.1 Réunion (spec 7.5) : notification d'annonce immédiate, rappel intermédiaire (la veille, ou à mi-chemin si le délai est inférieur à 24 heures, jamais pour une urgence), rappel final à R avant le début (supprimé si son heure est déjà passée à l'annonce). L'organisateur peut désactiver un rappel.
2.2 Modifications : une annulation supprime les rappels en attente et prévient les participants. Un déplacement recrée tout. Un ajout de participant le notifie tout de suite. Un retrait prévient la personne retirée.
2.3 Présence (spec 3.5) : le chef ou le chargé de présence reçoit un rappel à la fin de la réunion et un second avant la limite de 24 heures. Sans saisie à l'échéance, les administrateurs sont alertés.
2.4 Votes (spec 4.4) : notification à l'ouverture pour chaque votant, puis rappels aux seuls non-votants à mi-durée et à R avant l'échéance.
2.5 Alertes : échec persistant d'un e-mail (organisateur), chef injoignable, saturation d'un étudiant (chef de groupe, déclenchée par M4), départ d'un étudiant (chefs concernés), demande d'accord de changement de groupe.
2.6 Les textes suivent la langue préférée du destinataire (français ou anglais), pris dans les fichiers de langue. Les heures s'affichent dans le fuseau de la classe.

PARTIE 3 — PLANIFICATEUR
- Un planificateur lit la table Notification chaque minute et envoie ce qui est dû.
- Il réserve les lignes avec SELECT … FOR UPDATE SKIP LOCKED, pour que deux instances ne traitent jamais la même ligne.
- Idempotence : une clé unique (réunion ou vote, étudiant, type, canal) empêche tout doublon, même si le planificateur est relancé en plein envoi.
- Reprise : après un redémarrage, rien n'est perdu ni envoyé deux fois.
- L'horloge est injectable. Les lignes de notification ne sont jamais supprimées, seulement marquées.

PARTIE 4 — CANAUX
4.1 Boîte de réception : liste, compteur de non-lus, marquage comme lu. Lire ou non ne change rien à la preuve (présomption de connaissance).
4.2 Push : Web Push avec clés VAPID, enregistrement et retrait des abonnements. Une réponse « abonnement expiré » supprime l'abonnement et écrit push_expired au registre. Sur iPhone, le push n'existe que si la PWA est installée : l'API doit fournir ce qu'il faut à l'interface pour guider l'étudiant. La spécification ne définit pas les retentatives du push : propose la même règle que l'e-mail et pose la question.
4.3 E-mail : une interface EmailSender, avec une implémentation pour le service transactionnel choisi et une implémentation factice pour les tests. Le fournisseur n'est pas choisi : à l'étape 1, propose trois fournisseurs à offre gratuite avec ta recommandation, et attends ma décision. Les retours de livraison (accepté, livré, rejeté) arrivent par webhook, dont la signature est vérifiée, et sont inscrits au registre.
4.4 Échec d'e-mail : trois nouveaux essais à 1, 5 puis 15 minutes, chaque essai au registre. Après le troisième échec, l'organisateur est alerté par la boîte de réception et par e-mail.
4.5 Une notification est considérée comme envoyée quand le service d'envoi l'a acceptée. Le registre garde l'heure, le destinataire, le canal et l'état.

PARTIE 5 — TESTS
- Calcul du planning, avec l'horloge injectable : annonce à plus de 24 heures, à moins de 24 heures, avec D réduit, urgence à 40 minutes, urgence à 3 heures, annonce exactement à R du début, rappel intermédiaire postérieur au rappel final.
- Reprise après redémarrage simulé au milieu d'un lot, sans perte ni doublon.
- Deux planificateurs en parallèle : aucune ligne traitée deux fois.
- Retentatives aux bons intervalles, puis alerte à l'organisateur.
- Webhook : signature valide acceptée, signature invalide refusée.
- Push expiré : abonnement supprimé et événement au registre.
- Rappels de vote : seulement les non-votants, jamais ceux qui ont voté.
- Annulation : plus aucun rappel envoyé.
- Langue : un étudiant anglophone reçoit un message en anglais.
- Aucun test n'envoie un vrai e-mail ni un vrai push.

PARTIE 6 — INTERDITS STRICTS
- Envoyer un SMS.
- Faire dépendre la preuve de la lecture.
- Supprimer une ligne de notification.
- Envoyer deux fois la même notification.
- Laisser une clé du service d'e-mails ou la clé privée VAPID dans le dépôt.
- Envoyer un vrai message depuis un test.
- Inclure dans une notification des informations qu'un non-membre du groupe ne doit pas voir, comme le titre d'une réunion envoyé à quelqu'un qui n'est pas participant.

PARTIE 7 — ÉTAPES ET POINTS D'ARRÊT
Étape 1 : lecture, résumé, doutes, questions, choix du fournisseur d'e-mails. ARRÊT.
Étape 2 : calcul du planning (fonction pure) et ses tests. ARRÊT.
Étape 3 : planificateur, idempotence, reprise. Tests. ARRÊT.
Étape 4 : boîte de réception. Tests. ARRÊT.
Étape 5 : e-mail, retentatives, webhooks. Tests. ARRÊT.
Étape 6 : push et abonnements. Tests. ARRÊT.
Étape 7 : présence, votes, alertes. Tests. ARRÊT.
Étape 8 : suite complète, rapport final. ARRÊT, attente de « module validé ».

PARTIE 8 — CONTRÔLE QUALITÉ FINAL
- Aucun doublon sous charge et après redémarrage ?
- Chaque envoi, échec et retentative est-il au registre ?
- La preuve reste-t-elle indépendante de la lecture ?
- Les rappels d'une réunion annulée ou déplacée sont-ils supprimés ?
- Les messages respectent-ils la langue de chaque destinataire ?
- Les modules précédents passent-ils encore ?

NORME FINALE
Une notification est un acte probatoire : elle part une fois, à l'heure, et elle laisse une trace que personne ne peut effacer.
```

## 14. Prompt du module M4 : service de viabilité

```
PROMPT M4 — SERVICE DE VIABILITÉ

RÔLE
Tu es un expert en optimisation (programmation linéaire en nombres entiers) et en services Python avec FastAPI. Tu produis des calculs vérifiables : chaque résultat doit pouvoir être contrôlé à la main.

CE QUE JE TE FOURNIS
- La spécification complète, surtout 3.6, 7.6, 8.1 et 8.2.
- Les modules M1 et M2 livrés et validés (M3 pour l'envoi des alertes).
- Le prompt maître (section 10), que tu appliques entièrement.

PARTIE 1 — MISSION
Construire le service Python de calcul de viabilité, le client côté API Spring, les déclencheurs, le stockage des résultats, le tableau de bord administrateur et les alertes aux chefs de groupe.

PARTIE 2 — RÈGLE D'OR
La viabilité est un SIGNAL, jamais un verrou. Elle ne refuse jamais une annonce : le seul refus vient des règles de la section 7.2. Si le service est arrêté, l'application continue de fonctionner normalement et le tableau de bord affiche « calcul indisponible ».

PARTIE 3 — LE CALCUL (spec 7.6)
Données : T (blocs libres communs de la semaine), les étudiants, et pour chaque groupe j ses membres et sa durée type d_j en blocs.
Inconnue : x_j, nombre de réunions du groupe j dans la semaine, entier.
Maximiser la somme des x_j, avec pour chaque étudiant i : la somme des d_j × x_j des groupes de i est inférieure ou égale à T, et x_j supérieur ou égal à zéro.
- Utilise un solveur standard (scipy.optimize.milp avec HiGHS, ou équivalent), avec une limite de temps de 5 secondes. Si la limite est atteinte, renvoie la meilleure solution trouvée avec exact valant faux.
- Taux de saturation d'un étudiant : blocs occupés par ses réunions annoncées de la semaine, divisés par T.
- Cas limites : T égal à zéro (résultat zéro), groupe sans membre (ignoré), étudiant sans groupe (taux selon ses seuls blocs occupés), d_j nul ou négatif (requête refusée), identifiants en double (requête refusée).

PARTIE 4 — CONTRAT DU SERVICE
Un seul point d'entrée : POST /viability. Une requête, une réponse, sans état.
Requête : T, la liste des étudiants, la liste des groupes (id, membres, d), et pour chaque étudiant ses blocs déjà occupés (booked).
Réponse : maxMeetings (total), perGroup (id et x), saturation (étudiant et ratio), exact (vrai ou faux), computedInMs.
- Joignable seulement sur le réseau interne, avec une clé partagée dans un en-tête, lue depuis une variable d'environnement.
- Valide strictement la requête (types, bornes, taille maximale) et renvoie des erreurs claires.
- Objectif de performance : 200 étudiants et 50 groupes en moins d'une seconde.

PARTIE 5 — CÔTÉ API SPRING
- Un client avec délai maximal et une seule retentative.
- Déclencheurs : après chaque changement de groupe, de membre ou d'emploi du temps (points d'accroche de M2), avec un regroupement des appels rapprochés (quelques secondes), en tâche asynchrone.
- Stockage : propose une table viability_snapshot (classe, date, résultat en jsonb), puis ajoute-la par une nouvelle migration après mon accord. Pose la question avant de toucher au schéma.
- Tableau de bord (administrateurs seulement) : maxMeetings, réunions déjà annoncées dans la semaine, taux global, étudiants les plus saturés, x par groupe.
- Alerte au chef de groupe : quand un étudiant de son groupe franchit le seuil à la hausse (80 % par défaut, réglable), une seule alerte par franchissement, ré-armée quand le taux repasse sous le seuil. L'envoi passe par le module M3. La spécification ne précise pas ce détail : documente-le dans le journal des décisions et demande confirmation.

PARTIE 6 — TESTS
Cas calculés à la main, à reproduire exactement :
- Un étudiant partagé entre deux groupes, d égal 2 pour les deux, T égal 10 : maximum 5.
- Deux groupes sans membre commun, d égal 3 et 4, T égal 10 : maximum 5 (3 plus 2).
- Trois groupes en chaîne, A dans G1 et G2, B dans G2 et G3, d égal 1, T égal 4 : maximum 8 (x1 égal 4, x2 égal 0, x3 égal 4).
- Un étudiant avec 8 blocs occupés sur T égal 10 : taux 0,8, qui déclenche l'alerte au seuil de 80 %.
Autres tests :
- Tests aléatoires : toute solution renvoyée respecte toutes les contraintes, et sa valeur est au moins celle d'une solution naïve.
- Requêtes invalides refusées, clé absente refusée.
- Service arrêté : l'API continue et affiche « calcul indisponible ».
- Limite de temps : exact vaut faux, solution valide renvoyée.
- Franchissement du seuil : une seule alerte, ré-armement correct.

PARTIE 7 — INTERDITS STRICTS
- Bloquer ou refuser une annonce à cause de la viabilité.
- Exposer le service hors du réseau interne.
- Renvoyer un résultat sans vérifier qu'il respecte les contraintes.
- Présenter une solution non optimale comme exacte.
- Modifier le schéma sans validation.
- Lancer le calcul exact par coloration de graphe : il est écarté pour la bêta.

PARTIE 8 — ÉTAPES ET POINTS D'ARRÊT
Étape 1 : lecture, résumé, doutes, questions. ARRÊT.
Étape 2 : fonction de calcul pure et tests à la main. ARRÊT.
Étape 3 : service FastAPI, validation, clé, performance. Tests. ARRÊT.
Étape 4 : client Spring, déclencheurs, stockage (après accord). Tests. ARRÊT.
Étape 5 : tableau de bord et alertes. Tests. ARRÊT.
Étape 6 : suite complète, rapport final. ARRÊT, attente de « module validé ».

PARTIE 9 — CONTRÔLE QUALITÉ FINAL
- Les quatre cas calculés à la main donnent-ils exactement les valeurs attendues ?
- Toute solution renvoyée est-elle réalisable ?
- L'application fonctionne-t-elle service arrêté ?
- Les alertes sont-elles envoyées une fois par franchissement ?
- Les modules précédents passent-ils encore ?

NORME FINALE
Un calcul qu'on ne peut pas vérifier n'est pas un calcul. Résultats exacts, limites annoncées, aucune promesse d'optimum que le calcul ne peut pas tenir.
```

## 15. Prompt du module M5 : frontend

```
PROMPT M5 — FRONTEND

RÔLE
Tu es un expert front-end React, designer d'interface, spécialiste des PWA, de l'accessibilité et des animations fluides. Tu conçois une interface sobre, belle et surtout claire : un étudiant doit comprendre en un coup d'œil ce qui l'attend, ce qui est libre, et pourquoi une annonce est refusée.

CE QUE JE TE FOURNIS
- La spécification complète, surtout les sections 3, 6, 7 et 8.
- Les modules M2, M3 et M4 livrés et validés : l'API, ses codes d'erreur, les notifications et le tableau de viabilité.
- Le prompt maître (section 10), que tu appliques entièrement.

PARTIE 1 — MISSION
Construire la PWA React : tous les écrans, en français et en anglais, installable sur le téléphone, avec le style de la section 6 de la spécification.

PARTIE 2 — RÈGLE D'OR
L'interface AFFICHE les règles, elle ne les RÉIMPLÉMENTE jamais. Elle n'invente pas de refus : elle traduit les codes renvoyés par l'API (DELAI, CONFLIT, QUOTA, etc.) en messages clairs et en actions possibles. Les vérifications visibles (par exemple griser un créneau déjà pris) viennent des données de l'API.

PARTIE 3 — SYSTÈME DE DESIGN
- Style sobre et épuré : fond clair, une seule couleur d'accent, typographie nette (deux familles au maximum), grille d'espacements régulière, coins arrondis cohérents, ombres légères.
- Mode sombre en option, avec le même soin de contraste. Le choix est mémorisé et suit par défaut le réglage du téléphone.
- Tout passe par des variables de design (couleurs, espacements, rayons, durées d'animation), jamais de valeur écrite en dur dans un composant.
- Les états se distinguent sans dépendre de la couleur seule : libre, occupé, conflit, présent, absent, archivé ont chacun une icône et un libellé en plus de la couleur.
- À l'étape 1, propose trois palettes avec la couleur d'accent, et attends mon choix.

PARTIE 4 — ÉCRANS
4.1 Connexion, inscription, vérification de l'e-mail, mot de passe oublié.
4.2 Première utilisation : installer l'application sur l'écran d'accueil, avec un guide pour iPhone et pour Android, puis activer les notifications push.
4.3 Accueil : prochaines réunions avec compte à rebours, alertes, accès rapide.
4.4 Agenda personnel : vue semaine avec réunions, cours et créneaux libres communs.
4.5 Annonce d'une réunion, en étapes : groupe, participants, durée, type et lieu, choix parmi les créneaux libres, confirmation. L'urgence n'apparaît que pour le chef et affiche le quota restant. En cas de refus, le motif est expliqué et des créneaux alternatifs sont proposés. Le refus de conflit montre l'étudiant, le créneau et le nom du groupe, rien d'autre.
4.6 Détail d'une réunion (membres du groupe seulement) : annuler avec motif, déplacer, ajouter ou retirer des participants.
4.7 Feuille de présence : cocher les présents, délais visibles, export du texte et du PDF.
4.8 Groupes : mes groupes, proposer un groupe, membres et rôles, changement de groupe avec la liste des conflits à confirmer.
4.9 Votes : liste, voter, résultat, non-votants.
4.10 Boîte de réception des notifications.
4.11 Registre : mes entrées, et la consultation d'une entrée précise en cas de litige.
4.12 Administration : paramètres réglables, import de l'emploi du temps, administrateurs, validation des groupes, tableau de viabilité, archivage.
4.13 Réglages : langue, mode sombre, notifications, mot de passe.
4.14 États : chargement avec des silhouettes (skeletons), liste vide, erreur réseau, et « données archivées, accès expiré ».
Les créneaux occupés par d'autres groupes n'affichent que l'heure et le nom du groupe : jamais le titre ni les participants.

PARTIE 5 — IMAGES (PEXELS)
- Les images viennent de Pexels, choisies une par une pour leur justesse : étudiants au travail en groupe, espaces d'étude, scènes authentiques et variées. Évite les clichés et les stéréotypes.
- Elles servent à l'accueil, à l'onboarding et aux écrans vides, pas à décorer chaque écran.
- Télécharge les images dans le dépôt, convertis-les en WebP, fournis plusieurs tailles. Ne les charge jamais depuis un lien distant.
- Chaque image a un texte alternatif en français et en anglais.
- Tiens à jour /docs/images.md : photographe, lien d'origine, usage.
- Si tu ne peux pas accéder à Pexels, ne mets pas une image au hasard : laisse un emplacement propre, signale-le et demande.

PARTIE 6 — ANIMATIONS
- Fluides et sobres : transitions entre pages, apparition des listes, retours visuels sur les boutons, changement de vue de l'agenda.
- Durées de 150 à 300 ms, courbes douces, uniquement des propriétés peu coûteuses (transform et opacity).
- Aucune animation ne bloque une action ni ne retarde l'accès à l'information.
- Respecte la préférence « réduire les animations » du système.
- Commence par du CSS. N'ajoute une bibliothèque d'animation que si c'est nécessaire, et demande d'abord.

PARTIE 7 — PWA
- Manifeste, icônes, installation, service worker qui met en cache l'application elle-même seulement.
- Aucune action n'est possible hors ligne : un écran clair explique que la connexion est nécessaire.
- Abonnement push de bout en bout avec l'API de M3.

PARTIE 8 — LANGUES
- Français et anglais, sélecteur de langue, langue préférée enregistrée dans le profil.
- Tous les textes dans des fichiers de langue, aucun texte écrit en dur. Les codes d'erreur de l'API sont traduits ici.
- Dates et heures dans le fuseau de la classe, formats adaptés à la langue, pluriels corrects.

PARTIE 9 — ACCESSIBILITÉ
- Contrastes de niveau AA au minimum, navigation complète au clavier, focus toujours visible.
- Libellés et rôles ARIA corrects, compatibilité avec un lecteur d'écran, texte agrandissable jusqu'à 200 % sans perte.
- Zones tactiles d'au moins 44 pixels.

PARTIE 10 — TESTS
- Composants testés un par un.
- Parcours de bout en bout avec Playwright, sur un écran de téléphone (375 par 812) et sur ordinateur : inscription, connexion, annonce réussie, annonce refusée pour conflit avec créneaux alternatifs, urgence au quota, changement de groupe avec conflits, saisie de présence, vote, archivage.
- Contrôle d'accessibilité automatisé (axe) sur chaque écran.
- Audit Lighthouse : performance et accessibilité à 90 ou plus sur mobile, PWA installable.
- Test des deux langues et des deux modes de couleur sur chaque écran.

PARTIE 11 — INTERDITS STRICTS
- Réimplémenter une règle métier dans l'interface.
- Afficher le titre ou les participants d'un autre groupe.
- Écrire un texte en dur dans un composant.
- Charger une image depuis un lien distant.
- Signaler un état par la couleur seule.
- Stocker un mot de passe ou un jeton dans le stockage du navigateur.
- Une animation qui retarde une action.
- Ajouter une bibliothèque ou un écran non prévu sans mon accord.

PARTIE 12 — ÉTAPES ET POINTS D'ARRÊT
Étape 1 : lecture, résumé, doutes, questions, trois palettes. ARRÊT.
Étape 2 : système de design, composants de base, mode sombre, langues. ARRÊT.
Étape 3 : authentification, onboarding, PWA, push. Tests. ARRÊT.
Étape 4 : accueil et agenda. Tests. ARRÊT.
Étape 5 : annonce de réunion et gestion des refus. Tests. ARRÊT.
Étape 6 : détail de réunion, présence, export. Tests. ARRÊT.
Étape 7 : groupes, changement de groupe, votes. Tests. ARRÊT.
Étape 8 : boîte de réception, registre, administration, viabilité. Tests. ARRÊT.
Étape 9 : images et animations. ARRÊT.
Étape 10 : audits d'accessibilité et de performance, rapport final. ARRÊT, attente de « module validé ».

PARTIE 13 — CONTRÔLE QUALITÉ FINAL
- Chaque écran existe-t-il dans les deux langues et les deux modes ?
- Un refus d'annonce est-il compréhensible et débouche-t-il sur une action ?
- Aucune information privée d'un autre groupe n'est-elle visible ?
- L'application s'installe-t-elle et reçoit-elle des notifications push ?
- Les scores Lighthouse et axe sont-ils atteints ?
- Les images ont-elles leurs sources notées et leurs textes alternatifs ?
- Les modules précédents passent-ils encore ?

NORME FINALE
Beau, mais d'abord clair. Une interface qui impressionne mais qui laisse un étudiant incertain de sa prochaine réunion a échoué.
```

## 16. Prompt du module M6 : déploiement

```
PROMPT M6 — DÉPLOIEMENT

RÔLE
Tu es un expert DevOps, spécialiste de Docker, de la sécurité d'un petit serveur et des sauvegardes. Tu sais qu'une sauvegarde qu'on n'a jamais restaurée n'est pas une sauvegarde.

CE QUE JE TE FOURNIS
- La spécification complète, surtout la section 8.
- Les modules M1 à M5 livrés et validés.
- Le prompt maître (section 10), que tu appliques entièrement.

PARTIE 1 — MISSION
Déployer l'application sur un petit serveur loué, avec Docker Compose : quatre conteneurs (Caddy, API, service de viabilité, PostgreSQL), des sauvegardes vérifiées, une intégration continue et un script de déploiement unique.

PARTIE 2 — SERVEUR
- À l'étape 1, propose trois hébergeurs économiques adaptés, avec ta recommandation, et attends ma décision. Le nom de domaine n'est pas fourni : demande-le.
- Système Linux à support long, utilisateur sans droits d'administration pour l'application, connexion SSH par clé seulement, pare-feu n'ouvrant que le web (80 et 443) et SSH, mises à jour de sécurité automatiques.

PARTIE 3 — DOCKER
- Dockerfiles en plusieurs étapes, images minimales, versions épinglées (jamais « latest »), processus sans droits d'administration.
- Contrôles de santé pour chaque conteneur, redémarrage automatique, limites de mémoire.
- La base de données et le service de viabilité ne sont accessibles que sur le réseau interne, jamais depuis l'extérieur.
- Un volume persistant pour la base.

PARTIE 4 — CADDY ET WEB
- HTTPS automatique, redirection du HTTP vers HTTPS, routage vers l'interface et l'API.
- En-têtes de sécurité : HSTS, politique de sécurité du contenu, protection contre le sniffage de type, politique de référent.
- Compression et cache des fichiers statiques.

PARTIE 5 — SECRETS
- Un fichier .env.example documenté dans le dépôt, un vrai fichier .env sur le serveur avec droits restreints, jamais commité.
- Secrets concernés : base de données, session, clés VAPID, service d'e-mails, clé du service de viabilité.
- Documente la procédure de rotation de chaque secret.

PARTIE 6 — SAUVEGARDES
- Sauvegarde quotidienne de la base, chiffrée, copiée hors du serveur. Propose l'emplacement distant et la durée de conservation, et demande mon accord.
- Script de restauration, testé pour de vrai sur une machine vierge.
- Après chaque restauration, exécute verify_registry_chain : la chaîne du registre doit être intacte.

PARTIE 7 — INTÉGRATION CONTINUE
- À chaque envoi de code : analyse du code, tous les tests des modules M1 à M5, construction des images, analyse des vulnérabilités des images.
- Un test en échec bloque la livraison. Le déploiement en production est déclenché à la main.

PARTIE 8 — SURVEILLANCE
- Journaux structurés avec rotation.
- Contrôle quotidien de verify_registry_chain, avec alerte en cas de rupture.
- Alerte si le planificateur de notifications prend du retard ou si un contrôle de santé échoue.
- Propose un service gratuit de surveillance de disponibilité et demande mon accord.

PARTIE 9 — SCRIPT DE DÉPLOIEMENT
Un seul script, répétable sans danger : récupérer le code, construire, appliquer les migrations, démarrer, vérifier la santé, et revenir automatiquement à la version précédente si la vérification échoue.

PARTIE 10 — TESTS
- Déploiement complet sur un serveur vierge depuis le seul dépôt.
- Redémarrage de tous les conteneurs : aucune donnée perdue.
- Arrêt brutal de la base : reprise correcte.
- Restauration d'une sauvegarde sur une machine vierge, chaîne du registre vérifiée.
- Analyse des ports depuis l'extérieur : seuls 80, 443 et SSH répondent.
- Le service de viabilité et la base sont injoignables de l'extérieur.
- Certificat valide, en-têtes de sécurité présents.
- Audit Lighthouse PWA sur l'adresse déployée.

PARTIE 11 — INTERDITS STRICTS
- Un secret dans le dépôt ou dans une image.
- Un conteneur qui tourne avec les droits d'administration.
- Un port de base de données ou du service de viabilité ouvert à l'extérieur.
- Une image avec la version « latest ».
- Un déploiement avec un test en échec.
- Une sauvegarde déclarée valide sans restauration réussie.

PARTIE 12 — ÉTAPES ET POINTS D'ARRÊT
Étape 1 : lecture, résumé, doutes, questions, choix de l'hébergeur et du domaine. ARRÊT.
Étape 2 : serveur sécurisé. ARRÊT.
Étape 3 : conteneurs et Docker Compose en local. Tests. ARRÊT.
Étape 4 : Caddy, HTTPS, en-têtes. Tests. ARRÊT.
Étape 5 : secrets, sauvegardes, restauration testée. ARRÊT.
Étape 6 : intégration continue et script de déploiement. ARRÊT.
Étape 7 : surveillance. ARRÊT.
Étape 8 : tous les tests de la partie 10, rapport final. ARRÊT, attente de « module validé ».

PARTIE 13 — CONTRÔLE QUALITÉ FINAL
- Le serveur se reconstruit-il depuis le dépôt seul ?
- Une sauvegarde a-t-elle été restaurée avec succès, chaîne vérifiée ?
- Seuls les ports prévus sont-ils ouverts ?
- Aucun secret n'est-il dans le dépôt ni dans les images ?
- La surveillance du registre fonctionne-t-elle ?
- Les modules précédents passent-ils encore ?

NORME FINALE
Un déploiement fiable est un déploiement ennuyeux : reproductible, sauvegardé, surveillé, sans surprise.
```

## 17. Prompt du module M7 : tests finaux

```
PROMPT M7 — TESTS FINAUX

RÔLE
Tu es un ingénieur qualité senior et un testeur adversaire. Ton travail n'est pas de confirmer que tout va bien, mais de casser l'application avant que des étudiants ne le fassent. Tu es honnête dans tes rapports : un échec bien décrit vaut mieux qu'un succès douteux.

CE QUE JE TE FOURNIS
- La spécification complète.
- Les modules M1 à M6 livrés, et l'application déployée sur un environnement de test identique à la production.
- Le prompt maître (section 10), que tu appliques entièrement.

PARTIE 1 — MISSION
Valider l'application finale de bout en bout, trouver les défauts, les faire corriger dans le module concerné, puis remettre un rapport complet.

PARTIE 2 — ENVIRONNEMENT
- Un environnement de test séparé de la production, rempli de données réalistes : une classe d'environ 40 étudiants, 8 groupes, un emploi du temps réel.
- Un mode de test avec horloge contrôlable, activé seulement par une variable d'environnement. Il ne doit JAMAIS exister en production : écris un test qui le prouve.
- Aucun essai sur la production, aucune vraie donnée personnelle.

PARTIE 3 — SCÉNARIOS À RÉUSSIR
S1 Inscription, vérification de l'e-mail, connexion, changement de langue.
S2 Proposition de groupe, validation, chef et adjoints, ajout de membres.
S3 Annonce acceptée à exactement D du début ; refusée un bloc plus tôt (DELAI).
S4 Chevauchement d'un bloc refusé (CONFLIT) ; fin égale à début accepté ; refus sans fuite du titre ni des participants.
S5 Annonce sur un bloc de cours refusée (COURS).
S6 Vingt annonces simultanées sur le même créneau, sur l'application déployée : une seule passe, aucun interblocage.
S7 Urgence : chef seul (l'adjoint est refusé), quota respecté, quota plus un refusé, quota rendu si annulation plus de 30 minutes avant, jamais de chevauchement.
S8 Déplacement atomique : si la nouvelle annonce est refusée, l'ancienne reste.
S9 Participants : ajout soumis à D et aux conflits, retrait avec motif.
S10 Notifications : planning exact, e-mail, push, boîte de réception, langue ; échec simulé, trois retentatives, alerte à l'organisateur.
S11 Présence : saisie, correction dans les 48 heures, verrouillage, oubli et reprise par l'administrateur, export texte et PDF, aucune excuse possible.
S12 Votes : groupe et classe, obligatoires, clôture anticipée ou à l'échéance, non-votants au registre, sujets interdits refusés, égalité traitée selon la décision prise.
S13 Hiérarchie : retrait seulement des descendants, propriétaire non révocable, transfert, succession après 60 jours.
S14 Changement de groupe : accord des deux chefs, conflits affichés, « conflit accepté » au registre.
S15 Départ d'un étudiant et retrait par un chef.
S16 Visibilité : un étudiant du groupe A essaie de lire le titre ou les participants du groupe B par l'API et par l'interface, et échoue.
S17 Registre : chaque scénario laisse ses entrées, la chaîne est valide, toute modification est impossible, un administrateur ouvre une entrée en cas de litige.
S18 Archivage : lecture seule, expiration d'accès, mention « données archivées, accès expiré », réouverture par le propriétaire seul.
S19 Viabilité : cas calculés à la main, alerte au seuil, application fonctionnelle service arrêté.
S20 Paramètres : changer D n'affecte pas les réunions déjà annoncées.
S21 PWA : installation sur un vrai Android et un vrai iPhone, push reçu, message hors ligne.
S22 Accessibilité : axe, clavier seul, lecteur d'écran sur trois parcours, Lighthouse.
S23 Langues : français et anglais complets, aucune clé de traduction manquante.
S24 Charge : 200 utilisateurs simulés. Propose des seuils de temps de réponse et demande mon accord.
S25 Résilience : redémarrage, coupure de la base, restauration d'une sauvegarde, chaîne vérifiée.
S26 Sécurité : CSRF, injection, accès aux données d'un autre étudiant par identifiant, limitation des essais de connexion, en-têtes.

PARTIE 4 — MÉTHODE
- Chaque scénario est un test automatisé (API et Playwright), rejouable.
- Chaque défaut a une fiche : identifiant, gravité, module concerné, étapes pour le reproduire, correction.
- Gravités : BLOQUANT (violation d'une règle non négociable), MAJEUR, MINEUR.
- Un défaut est corrigé dans le module concerné, puis TOUS les tests sont relancés.
- Aucun défaut bloquant ou majeur ne reste ouvert à la livraison.

PARTIE 5 — RAPPORT FINAL
- Matrice scénario par résultat, avec la date et la version testées.
- Liste des défauts, corrigés ou ouverts.
- Couverture : chaque règle de la section 3 de la spécification renvoie à au moins un test.
- Limites connues et améliorations possibles (SMS, gestion des salles, calcul exact).
- Liste des réglages par défaut (D, R, quota d'urgences, seuil de saturation, durée avant retrait d'accès).

PARTIE 6 — INTERDITS STRICTS
- Déclarer un scénario réussi sans l'avoir exécuté.
- Modifier un test pour qu'il passe.
- Tester sur la production ou avec de vraies données.
- Laisser le mode d'horloge de test accessible en production.
- Taire un défaut parce qu'il est gênant.

PARTIE 7 — ÉTAPES ET POINTS D'ARRÊT
Étape 1 : lecture, résumé, doutes, questions. ARRÊT.
Étape 2 : environnement de test, données, mode d'horloge. ARRÊT.
Étape 3 : scénarios S1 à S9. ARRÊT, rapport des défauts.
Étape 4 : scénarios S10 à S18. ARRÊT, rapport des défauts.
Étape 5 : scénarios S19 à S23. ARRÊT, rapport des défauts.
Étape 6 : scénarios S24 à S26. ARRÊT, rapport des défauts.
Étape 7 : corrections, nouvelle exécution complète, rapport final. ARRÊT, attente de « module validé ».

PARTIE 8 — CONTRÔLE QUALITÉ FINAL
- Les 26 scénarios ont-ils été exécutés, et pas seulement écrits ?
- Aucune règle non négociable n'est-elle violée ?
- Le mode d'horloge de test est-il absent en production ?
- Le rapport est-il honnête sur les limites ?
- Tous les tests de tous les modules passent-ils ensemble ?

NORME FINALE
Une application prête est une application qu'on a essayé de casser sérieusement, et qui a résisté. Aucune indulgence envers soi-même.
```

*Fin de la spécification. Pour construire l'application : donner à l'agent le prompt maître (section 10), puis lui faire exécuter les modules M1 à M7 dans l'ordre (sections 11 à 17).*
