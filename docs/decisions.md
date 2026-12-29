# Journal des décisions

Les décisions marquées **provisoires** sont des lectures de la spécification là où elle demande un choix ou laisse un trou. Elles sont appliquées pour que l'application soit exécutable. Elles se changent sans remettre en cause les règles non négociables.

## 2026-11-28 — Outil de build

Question : Maven ou Gradle.
Décision : Maven.
Raison : le parent Spring Boot est le chemin le plus direct pour épingler la 4.2.0.

## 2026-11-28 — Versions

Question : quelles versions stables exécuter.
Décision : voir `docs/versions.md`. PostgreSQL 19.0 et Java 25 existent, mais seules PostgreSQL 16.15 et Java 21 ont été exécutées ici. On n'épingle pas une version qu'on n'a pas fait tourner.
Raison : la spécification interdit de simuler une exigence.

## 2026-11-28 — Hachage des mots de passe

Question : Argon2 ou bcrypt.
Décision : Argon2id (`Argon2PasswordEncoder` de Spring Security).
Raison : les deux sont autorisés. Argon2id est le défaut actuel de Spring Security.

## 2026-11-28 — Une seule classe

Question : comment un étudiant rejoint la classe. La spécification décrit une classe unique, sans code d'invitation.
Décision **provisoire** : le premier compte vérifié crée la classe et en devient propriétaire. Les comptes suivants rejoignent cette classe. Un index interdit une deuxième classe.
Raison : c'est la lecture la plus courte de « une classe unique ». Limite connue : l'inscription est ouverte à quiconque connaît l'adresse du serveur. Un code d'invitation n'a pas été ajouté, il n'est pas dans la spécification.

## 2026-11-28 — Fuseau de la classe

Question : le modèle de la section 5 n'a pas de fuseau, la section 7.1 en exige un.
Décision : colonne `classrooms.timezone`, défaut `Europe/Paris`, validée par PostgreSQL.
Raison : sans fuseau, les blocs de 15 minutes et la semaine lundi-dimanche ne sont pas définis.

## 2026-11-28 — Paramètres numériques

Question : unités de stockage.
Décision : D en blocs de 15 minutes (défaut 96). R en minutes (défaut 60). Quota d'urgences par groupe et par semaine, défaut **provisoire** 1. Seuil de saturation en ratio (défaut 0,800). Conservation après archivage en mois (défaut 12).
Raison : D est défini en blocs. R est défini en heures dans le texte. Le quota n'a pas de défaut dans la spécification : 1 est le plus petit quota utile.

## 2026-11-28 — Mot de passe

Question : règles de robustesse absentes de la spécification.
Décision **provisoire** : 12 caractères minimum. Pas d'autre contrainte de forme.
Raison : la partie sécurité du prompt maître exige de ne pas accepter n'importe quelle entrée. La longueur seule est le minimum.

## 2026-11-28 — Fichier d'emploi du temps

Question : le format du tableur n'est pas défini. La spécification demande de proposer un format.
Décision **provisoire** : CSV UTF-8 ou XLSX, première ligne d'en-tête `day,start,end,label`. `day` vaut MON, TUE, WED, THU, FRI, SAT ou SUN. `start` et `end` sont HH:mm dans le fuseau de la classe, alignés sur 15 minutes, `end` après `start`. L'import remplace tout l'emploi du temps. La correction manuelle modifie un bloc.
Raison : un format unique, lisible, et un tableur réel (XLSX) en plus du CSV.

## 2026-11-28 — Égalité d'un vote

Question : la spécification interdit de trancher l'égalité et demande de poser la question.
Décision **provisoire** : le vote passe au statut clos avec `tied = true` et aucune option gagnante. Rien n'est appliqué (y compris une succession de chef). Un nouveau vote est nécessaire.
Raison : proclamer un gagnant serait trancher. Ne rien proclamer est le seul comportement qui ne choisit pas à la place de la classe.

## 2026-11-28 — Sujets de vote interdits

Question : comment refuser un vote sur les droits, la propriété ou les règles du système.
Décision : le champ `topic` n'accepte que `ordinary`. Les valeurs `administration`, `ownership` et `system_rules` reçoivent le code `SUJET_INTERDIT`. Le texte libre n'est pas interprété.
Raison : deviner l'intention d'une phrase inventerait une règle. Le refus est explicite et testé.

## 2026-11-28 — Événements de registre provisoires

Question : certains actes métier n'ont pas de code dans la liste de la section 11, mais le prompt M2 interdit une écriture métier sans entrée de registre.
Décision **provisoire** : quatre codes ajoutés, et seulement ceux-là : `member_added`, `member_role_changed`, `group_change_requested`, `vote_cast`.
Raison : sans eux, l'ajout d'un membre, le changement de rôle, la demande de changement de groupe et le bulletin seraient silencieux. L'archivage de la classe est tracé avec `class_param_changed` (le statut est un paramètre), sans nouveau code.

## 2026-11-28 — Notification sans réunion ni vote

Question : M1 exige qu'une notification ait soit une réunion soit un vote. M3 exige des alertes qui ne sont ni l'un ni l'autre (saturation, départ, accord de changement, chef injoignable).
Décision **provisoire** : `meeting_id` et `vote_id` sont mutuellement exclusifs, et les deux peuvent être vides pour ces alertes.
Raison : rattacher l'alerte à une réunion fictive serait un faux.

## 2026-11-28 — Fournisseur d'e-mail

Question : la spécification demande trois offres gratuites et d'attendre le choix.
Décision **provisoire** : l'envoi passe par SMTP (`EmailSender`). Recommandation : Brevo (offre gratuite, adaptée à une classe francophone). Les deux autres candidats étaient Resend et Mailgun. Les tests utilisent une implémentation en mémoire. Le webhook vérifie une signature HMAC-SHA256 dans l'en-tête `X-Signature`, secret `EMAIL_WEBHOOK_SECRET`.
Raison : SMTP fonctionne avec les trois fournisseurs. Aucune clé n'est dans le dépôt.

## 2026-11-28 — Nouvelles tentatives push

Question : la spécification ne définit pas les tentatives du push et demande la même règle que l'e-mail, puis une question.
Décision **provisoire** : trois nouvelles tentatives, à 1, 5 et 15 minutes, puis échec au registre. Un abonnement qui répond 404 ou 410 est supprimé et produit `push_expired`.
Raison : une seule règle d'échec pour les deux canaux externes.

## 2026-11-28 — Preuve et push

Question : que faire si l'étudiant n'a pas d'abonnement push.
Décision : pas de ligne push dans ce cas. La boîte de réception et l'e-mail restent les canaux de preuve. Le push les double quand un abonnement existe.
Raison : inventer un échec à chaque annonce alerterait l'organisateur pour un canal facultatif.

## 2026-11-28 — Rappel intermédiaire

Question : la section 3.4 utilise D, la section 7.5 utilise l'écart réel jusqu'au début.
Décision : pour une réunion non urgente, le rappel intermédiaire est au milieu de l'intervalle si D est inférieur à 24 heures ou si le début est à moins de 24 heures. Sinon il est 24 heures avant le début. Il n'est planifié que si `maintenant < Tmilieu < Tfinal`. Une urgence n'a pas de rappel intermédiaire. Le rappel final est supprimé si son heure est déjà passée.
Raison : une réunion non urgente ne peut pas commencer avant D. Les deux textes disent alors la même chose dès que D vaut au moins 24 heures. Quand D est plus court, la section 3.4 prime pour le cas « réunion lointaine ».

## 2026-11-28 — Viabilité

Question : table de résultats et règle d'alerte, à confirmer avant de toucher au schéma.
Décision **provisoire** : tables `viability_snapshot` et `saturation_alert_state` (migration V4). L'alerte part une fois quand le taux passe de sous le seuil à au-dessus, et se réarme quand le taux redescend en dessous. Le calcul est asynchrone, après le commit, et n'annule jamais une annonce. Service arrêté : le tableau de bord répond `CALCULATION_UNAVAILABLE`.
Raison : sans mémoire du dernier franchissement, l'alerte repartirait à chaque calcul.

## 2026-11-28 — Électorat d'un vote

Question : « tout le monde a voté » n'est pas défini si les membres changent pendant le vote.
Décision : la liste des votants est figée à l'ouverture dans `vote_eligible`.
Raison : sinon la clôture anticipée dépendrait d'un arrivant de dernière minute.

## 2026-11-28 — Déplacement

Question : quels événements écrire.
Décision : `meeting_moved` pour l'ancienne réunion (statut annulé, motif `moved`) et `meeting_announced` pour la nouvelle. Pas de `meeting_cancelled`, le déplacement n'est pas une annulation. Si la nouvelle annonce est refusée, la transaction revient en arrière et l'ancienne reste.
Raison : la section 7.4 décrit un déplacement atomique.

## 2026-11-28 — Palette

Question : la spécification demande trois palettes et d'attendre le choix.
Décision **provisoire** : palette « Encre ». Accent `#1F4E5F`, fond papier `#F4F0E8`, encre `#1C1916`. Les deux autres propositions, non appliquées : « Buvard » accent `#1D4E89`, « Terre » accent `#6B3F2A`.
Raison : il fallait une couleur pour construire l'interface. Le changement est une variable CSS.

## 2026-11-28 — Nom du produit

Question : la spécification ne nomme pas l'application. Le dépôt s'appelle KAM.
Décision : le nom visible est KAM.
Raison : ne pas inventer une marque au-delà du nom déjà présent.

## 2026-11-28 — Hébergement, domaine, sauvegardes distantes, supervision externe

Question : M6 demande un hébergeur, un domaine, un lieu de copie et un service de supervision, puis d'attendre.
Décision **provisoire** : le dépôt livre Docker Compose, Caddy, les scripts de sauvegarde chiffrée et de restauration, et un contrôle du registre. Aucun serveur n'est loué et aucun domaine n'est inventé. Recommandation d'hébergeur : Hetzner CX22 (les deux autres candidats étaient OVH VPS Starter et Scaleway DEV1-S). Recommandation de copie : restic vers un bucket S3 du même hébergeur, conservation 30 jours. Recommandation de supervision : Uptime Kuma sur la même machine, qui interroge `/api/health`.
Raison : déployer pour de vrai exigerait un compte et un domaine qui ne sont pas fournis.

## 2026-11-28 — Seuils de charge

Question : M7 demande de proposer des seuils.
Décision **provisoire** : sous 40 requêtes simultanées sur cette machine, la lecture `GET /api/health` reste sous 500 ms. Le seuil proposé pour 200 utilisateurs simulés sur le serveur cible : p95 lecture sous 500 ms, p95 annonce sous 1500 ms. La campagne à 200 utilisateurs n'est pas déclarée exécutée tant qu'elle ne l'a pas été.
Raison : ne pas annoncer un chiffre qu'on n'a pas mesuré.

## 2026-11-28 — Quota d'urgences affiché

Question : l'écran d'annonce doit montrer le quota restant au chef, sans le recalculer dans l'interface.
Décision : `GET /api/groups/{id}/emergency` renvoie `used`, `quota` et `remaining`, réservés au chef. Le déplacement demande les créneaux libres avec `exceptMeetingId` pour ignorer la réunion que l'on déplace, la même exclusion que la règle de conflit.
Raison : l'interface affiche la réponse de l'API.

## 2026-11-28 — Liste des changements de groupe

Question : le détail d'une demande existe, pas sa liste. Les chefs n'ont pas l'identifiant.
Décision : `GET /api/group-changes` renvoie les demandes où l'étudiant est partie, chef de départ, chef d'arrivée, ou administrateur.
Raison : l'écran de changement de groupe doit pouvoir s'ouvrir.

## 2026-11-28 — Hébergement Vercel, Supabase, Azure

Question : où faire tourner l'interface, la base et l'API.
Décision **provisoire** : Vercel sert le frontend, Supabase fournit PostgreSQL, Azure Container Apps exécute les deux images Docker (API et viabilité). Le Compose local avec Caddy et PostgreSQL reste le chemin sans compte cloud.
Raison : le navigateur et l'API ne partagent plus l'origine. Le cookie est `SameSite=None` en HTTPS, et le jeton CSRF est aussi renvoyé dans le JSON. Flyway parle au pooler Supabase en mode session, port 5432. Les rôles `anon` et `authenticated` perdent les droits sur `public` lorsqu'ils existent.

## 2026-11-28 — Horloge de test

Décision : `POST /api/test/clock` n'existe que si le profil Spring `test` est actif. Le profil `prod` ne charge pas ce contrôleur.
Raison : section 17, le mode de test ne doit jamais exister en production.

## 2026-12-15 — Verrou d’émargement

Question : `attendance_guard` comparait `clock_timestamp()` à `correction_deadline`.
Décision : comparer `recorded_at` (écrit par `AppClock`) à l’échéance.
Raison : sinon un test (horloge au 8 décembre) est bloqué le 15 décembre. La règle métier est l’instant d’enregistrement, pas l’horloge du serveur SQL.

## 2026-12-15 — joined_at des groupes et nominated_at des admins

Question : `group_members.joined_at` et `admin_grants.nominated_at` par défaut `now()` SQL, fins via `AppClock`.
Décision : les INSERT d’adhésion et de nomination écrivent ces instants avec `AppClock`.
Raison : sinon un test (et tout décalage horloge/base) viole `left_at >= joined_at` et `revoked_at >= nominated_at`.

## 2026-12-15 — Classe archivée et Réviser

Question : que peut-on faire dans Réviser si la classe est archivée.
Décision **provisoire** : lecture des packs publiés et de la progression personnelle. Import, publication, sync en écriture, signalements : refusés (`ARCHIVED`). `ACCESS_EXPIRED` bloque tout.
Raison : le cahier des charges demande la lecture seule des données personnelles.

## 2026-12-15 — Navigation mobile

Question : où placer Réviser sans surcharger la barre du haut.
Décision : cinq onglets bas Accueil, Réviser, Agenda, Boîte, Plus. Plus ouvre Groupes, Votes, Registre, Réglages, Administration.
Raison : `--tap` et la barre haute déjà occupée.

## 2026-12-15 — FSRS et PWA

Question : `ts-fsrs` et `vite-plugin-pwa`.
Décision **provisoire** : SM-2 maison (quelques dizaines de lignes) au palier A, sans nouvelle dépendance. Service worker maison : pas de cache `/api`, précache de `/` pour les routes Réviser hors ligne. `ts-fsrs` (MIT) pourra être ajouté au palier B après mesure de taille.
Raison : dépendance minimale. Workbox n'est pas nécessaire pour ce périmètre.

## 2026-12-15 — FSRS-4.5, rappels, formats texte, KaTeX

Question : terminer les paliers B et C.
Décision : algorithme FSRS-4.5 recopié (poids publics, pas `ts-fsrs`) en JS et Java, état `card_state` à la sync. Rappels `revise_due` via `ReviseReminderService` (application + e-mail + push, dédoublonnage par jour, heures calmes). Objectif collectif `subjects.class_daily_goal`. Import Aiken/GIFT/KAM-MD/CSV côté client et serveur. KaTeX (`katex`, MIT) pour `$...$` / `$$...$$`. Stats gestionnaire agrégées (pas d'e-mails d'étudiants).
Raison : même formule des deux côtés ; pas de paquet FSRS TypeScript ; KaTeX est le rendu demandé.

## 2026-12-15 — Événements de registre Réviser

Question : journaliser import, publication, gestionnaires.
Décision **provisoire** : six codes ajoutés à `registry_event_allowed` : `subject_imported`, `subject_published`, `subject_restored`, `subject_deleted`, `subject_manager_granted`, `subject_manager_revoked`. Les rappels de révision et les `review_events` ne passent pas par le registre.
Raison : même schéma que les codes provisoires déjà ajoutés pour les actes métier muets. Les rappels ne sont pas une présomption de connaissance.

## 2026-12-15 — Contenu Administration réseau

Question : pack complet sans Drive.
Décision (mise à jour le même jour) : `sources/ares/` = JSON AReS ; `node tools/build-admin-reseau.mjs` → 474 items. Corrigés `notes` sauf `prudence` → `discute`. Aucun `officiel`. Fiches = puces d’explications d’exposé. Sujet 2022 : scans seulement, hors pack. Pack de test `exemple-types` inchangé.
Raison : Drive branché ; vérité = QCM Drive + annales ; AReS comme départ recoupé (Grafana identique).

## 2026-12-29 — Pack limité aux QCM d'exposé

Question : le module Réviser mélangeait annales, cours et exposés.
Décision : le pack Administration réseau ne garde que les 318 QCM des rapports d'exposé 2026, groupés par outil et par famille. L'entraînement suit le format à révélation différée (minuteur, mélange, commentaires, bilan copiable).
Raison : révision ciblée des exposés de la promo.
