# Déploiement

Quatre conteneurs : Caddy, l'API, le service de viabilité, PostgreSQL. Rien d'autre n'est publié. La base et la viabilité sont sur le réseau interne.

Images épinglées, tags vérifiés sur Docker Hub le 28 novembre 2026 : `caddy:2.11.9`, `postgres:16.15`, `eclipse-temurin:21.0.13_9-jre-jammy`, `maven:3.9.11-eclipse-temurin-21`, `python:3.12.12-slim-bookworm`, `node:22.23.4-bookworm-slim`. Aucune n'utilise `latest`. Les images n'ont pas été construites dans cet environnement : Docker n'y est pas installé.

## Hébergeur

Aucun serveur n'est loué et aucun domaine n'est inventé. Recommandation : Hetzner CX22. Les deux autres candidats étaient OVH VPS Starter et Scaleway DEV1-S. Système Ubuntu LTS, utilisateur sans administration pour lancer Compose, SSH par clé, pare-feu limité à 22, 80 et 443, mises à jour de sécurité automatiques.

`SITE_ADDRESS` vaut `http://localhost` pour un essai local, ou le nom de domaine seul (`exemple.fr`) pour que Caddy obtienne un certificat et redirige le HTTP. `APP_BASE_URL` est l'origine publique, celle des liens d'e-mail.

## Secrets

`deploy/.env.example` est le modèle. Le vrai fichier est `deploy/.env`, droits `600`, jamais commité.

Rotation :

- Mots de passe de la base : `ALTER ROLE`, puis le `.env`, puis redémarrage de l'API. Le rôle `reunion_app` est créé au premier démarrage de PostgreSQL. Un volume déjà initialisé ne relit pas le script : il faut alors un `ALTER ROLE`.
- `VIABILITY_KEY` : même valeur des deux côtés, redémarrage de l'API et du service.
- Clés VAPID : nouvelle paire, redémarrage. Les abonnements anciens cessent de recevoir. Chaque étudiant réactive depuis les réglages.
- SMTP et `EMAIL_WEBHOOK_SECRET` : changer le `.env` et redémarrer l'API. Le webhook attend `X-Signature`, HMAC-SHA256 hexadécimal du corps.
- Phrase de sauvegarde : les nouvelles archives l'utilisent. Les anciennes se restaurent avec l'ancienne phrase, qu'il faut garder.

La session HTTP est en mémoire de l'API. Un redémarrage déconnecte les étudiants. Les données, elles, sont dans PostgreSQL.

## Sauvegarde

`./backup.sh` produit une archive chiffrée AES-256. `./restore.sh fichier` la recharge puis exécute `verify_registry_chain()`. `./check-registry.sh` sert au contrôle quotidien.

Cette restauration n'a pas été exécutée sur une machine vierge ici. Le script est là. Le test de schéma appelle déjà `verify_registry_chain()` sur une base locale.

Recommandation de copie, non branchée : restic vers un bucket S3 du même hébergeur, 30 jours. Recommandation de supervision : Uptime Kuma sur la même machine, qui interroge `/api/health`.

## Livraison

`./deploy.sh` construit, démarre, attend `/api/health`, et relance l'étiquette précédente si la santé échoue. Le déploiement de production se lance à la main. L'intégration continue ne déploie pas.

Clés VAPID : les produire hors du dépôt, par exemple avec l'outil du fournisseur Web Push, et les coller dans le `.env` du serveur.
