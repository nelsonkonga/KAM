# Rapport

Date des essais : 28 novembre 2026. Java 21.0.13, Spring Boot 4.2.0, PostgreSQL 16.15, Python 3.12.3 pour les essais du service, Node 22.23.4.

## Ce qui a été exécuté

- Schéma : chevauchement refusé, créneaux adjacents acceptés, contrainte d'exclusion, chaîne du registre, rôle applicatif sans écriture sur le registre, propriétaire non révocable.
- Calcul du temps et du plan de notifications, en tests unitaires.
- Scénario d'API sur une base locale : inscription, langue, groupes, annonce à D, refus DELAI, COURS, CONFLIT sans le titre secret, urgence et quota, déplacement refusé qui garde l'ancienne réunion, participants, huit annonces concurrentes sur la même session, retentatives d'e-mail, vote interdit, égalité, visibilité, changement de groupe, administrateurs, archivage, réouverture, CSRF, limite de connexion, horloge de test absente du profil `prod`.
- `GET /api/groups/{id}/emergency` : le chef voit le quota, l'adjoint reçoit 403.
- `GET /api/group-changes` : les deux parties voient la demande.
- Viabilité, cinq cas à la main dans `viability/test_app.py`, dont la chaîne 4, 0, 4 et le taux 0,8. Le tableau de bord Java répond `CALCULATION_UNAVAILABLE` tant qu'aucun calcul n'a réussi. Le service Python n'était pas branché à ce test.
- Interface : 338 clés françaises et anglaises identiques, build Vite réussi. Les écrans prévus sont dans `frontend/src/pages`.
- Navigateur headless, le 28 novembre 2026 : connexion en français, inscription, mot de passe oublié, connexion en anglais et en mode sombre, largeur 375. Le focus arrive sur le champ e-mail. L'image vient du dépôt. Les écrans après connexion n'ont pas été parcourus dans le navigateur : le jeton de vérification n'est pas écrit dans les journaux.

## Ce qui n'a pas été exécuté

- Vingt annonces vraiment parallèles, depuis des sessions distinctes, sur un serveur déployé. L'essai à huit passe par une seule session HTTP, que le serveur traite en série.
- Téléphones réels, installation PWA, push reçu.
- axe, lecteur d'écran, Lighthouse. Le build existe. Les scores ne sont pas mesurés.
- Les deux langues et les deux modes sur les écrans après connexion. Les écrans publics, eux, ont été ouverts.
- 200 utilisateurs. Seuil proposé, non mesuré : p95 lecture sous 500 ms, p95 annonce sous 1,5 s.
- Construction des images, redémarrage des conteneurs, restauration sur une machine vierge. Docker n'est pas installé ici. La sauvegarde n'est donc pas déclarée prouvée.
- Vercel, Supabase et Azure. Les fichiers de déploiement sont écrits. Aucun compte n'a été utilisé, aucune image n'a été poussée.
- SMTP réel, webhook réel, push réel.

## Intégration continue

Le premier passage du 28 novembre 2026 a fait échouer deux contrôles. L'analyse de l'image d'API a trouvé quatre alertes critiques dans l'archive : `async-http-client` 2.10.4 et `bcprov-jdk18on` 1.79. Le client asynchrone n'est plus embarqué, Bouncy Castle est en 1.87, web-push est en 5.1.2, jose4j en 0.9.7. Un scan local de l'archive avec Trivy 0.76.2, sévérité critique et correctifs manquants ignorés, ne signale plus rien. L'image elle-même n'a pas été reconstruite ici : Docker est absent. GitGuardian a signalé le mot de passe `postgres` écrit dans le workflow de test. Ce mot de passe n'est plus dans l'historique de la branche. Le workflow utilise l'authentification `trust` de PostgreSQL et tire un mot de passe éphémère au moment du test. Le passage GitHub qui suit ce remplacement n'a pas encore été relu.

## Défauts connus

- L'inscription est ouverte : le premier compte crée la classe, les suivants la rejoignent. Pas de code d'invitation, la spécification n'en donne pas.
- La session d'API est en mémoire. Un redémarrage déconnecte.
- Le déclencheur de présence utilise l'horloge de la base, pas l'horloge de test.
- Quatre codes de registre sont provisoires : `member_added`, `member_role_changed`, `group_change_requested`, `vote_cast`.
- Égalité d'un vote : clos, `tied = true`, aucune option retenue, succession non appliquée.
- Palette appliquée : Encre. Buvard et Terre ne le sont pas.

## Réglages par défaut

D = 96 blocs (24 h). R = 60 minutes. Quota d'urgences = 1 par groupe et par semaine. Seuil de saturation = 0,8. Conservation après archivage = 12 mois. Fuseau = Europe/Paris. Mot de passe : 12 caractères minimum.
