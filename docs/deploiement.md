# Déploiement

Quatre conteneurs : Caddy, l'API, le service de viabilité, PostgreSQL. Rien d'autre n'est publié. La base et la viabilité sont sur le réseau interne.

Images épinglées, tags vérifiés sur Docker Hub le 28 novembre 2026 : `caddy:2.11.9`, `postgres:16.15`, `eclipse-temurin:21.0.13_9-jre-jammy`, `maven:3.9.11-eclipse-temurin-21`, `python:3.12.12-slim-bookworm`, `node:22.23.4-bookworm-slim`. Aucune n'utilise `latest`. Les images n'ont pas été construites dans cet environnement : Docker n'y est pas installé.

## Répartition

Le frontend est sur Vercel. La base est le Postgres de Supabase. L'API et le service de viabilité sont deux images Docker sur Azure Container Apps. Compose local, avec Caddy et PostgreSQL, reste le chemin sans compte cloud.

Ce chemin cloud n'a pas été exécuté ici : aucun compte Vercel, Supabase ou Azure n'est branché sur cette machine.

## Supabase

Projet dans la région `eu-west-3` (Paris). Dans Authentication, l'API automatique du schéma `public` doit rester fermée : KAM n'utilise pas la clé `anon`.

1. Ouvrir l'éditeur SQL et lancer `deploy/supabase/bootstrap.sql` après avoir remplacé le mot de passe de `reunion_app`.
2. Settings, Database : copier l'hôte du pooler en mode session, port 5432. Le port 6543 est le mode transaction, incompatible avec Flyway.
3. Les utilisateurs du pooler portent le suffixe du projet : `reunion_app.<ref>` et `postgres.<ref>`.
4. Les URL JDBC se terminent par `?sslmode=require`. `DB_URL` et `FLYWAY_URL` peuvent être identiques.

Le premier démarrage de l'API applique Flyway, y compris le retrait des droits `anon` et `authenticated` s'ils existent. Les extensions du bootstrap rendent `public` non vide : Flyway pose alors une base à la version 0, puis exécute les migrations. Supabase pose un RLS sur `public` : la migration V7 l'éteint pour `reunion_app`.

## Vercel

Le répertoire racine du projet Vercel est `frontend`. Le fichier `frontend/vercel.json` sert l'interface sur toutes les routes.

Ne pas poser `VITE_API_URL`. Le navigateur appelle `/api` sur le même site que l'interface. Vercel transmet ces requêtes vers l'API Azure (`frontend/vercel.json`). En local, le proxy de Vite envoie `/api` vers `127.0.0.1:8080`. Si la variable existe encore dans Vercel, la supprimer, puis relancer un déploiement.

`APP_BASE_URL` et `CORS_ORIGINS`, côté API, valent l'origine Vercel exacte : `https://kam-frontend-ten.vercel.app`.

## Azure sans compilation locale

GitHub Actions construit les deux images sur son runner, les pousse dans Azure Container Registry, puis met à jour les Container Apps. Le registre d'un abonnement Azure for Students refuse la compilation interne (`az acr build`). La machine locale n'a besoin ni de Docker ni de Maven. Les valeurs vivent dans les réglages du dépôt : les secrets deviennent des variables d'environnement masquées pendant le workflow, les variables restent lisibles. Rien de tout cela n'est commité.

Le workflow `.github/workflows/ci.yml`, job `azure`, part sur `main` quand `backend/`, `viability/`, `deploy/` ou le workflow change, et aussi à la main (Actions, workflow `ci`, Run workflow). Il attend que les tests passent.

Une fois, sur l'ordinateur déjà connecté avec `az login` :

```sh
az account set --subscription "Azure for Students"
SUBSCRIPTION_ID=$(az account show --query id -o tsv)
az group create --name kam --location francecentral
az provider register --namespace Microsoft.App --wait
az provider register --namespace Microsoft.ContainerRegistry --wait
az provider register --namespace Microsoft.OperationalInsights --wait
az provider register --namespace Microsoft.ManagedIdentity --wait
az acr check-name --name kamnelson2026acr
az ad sp create-for-rbac \
  --name kam-github \
  --role owner \
  --scopes "/subscriptions/${SUBSCRIPTION_ID}/resourceGroups/kam" \
  --years 2 \
  --json-auth
```

`nameAvailable` doit valoir `true`. Si le CLI refuse `--json-auth`, relancer la dernière commande avec `--sdk-auth`. Le JSON affiché est le secret `AZURE_CREDENTIALS`. Le coller tel quel, puis fermer ce terminal : il contient un mot de passe. Le rôle Owner est limité au groupe `kam`. Le modèle Bicep doit pouvoir donner à l'identité des conteneurs le droit de lire le registre, ce que Contributor ne permet pas.

Dans GitHub : dépôt KAM, Settings, Environments, New environment, nom `production`, sans règle de protection. Puis Settings, Secrets and variables, Actions. Les secrets et les variables se posent au niveau du dépôt, pas seulement dans l'environnement.

Secrets :

- `AZURE_CREDENTIALS` : le JSON entier.
- `DB_PASSWORD` : mot de passe choisi pour `reunion_app` dans `deploy/supabase/bootstrap.sql`.
- `DB_MIGRATION_PASSWORD` : mot de passe Postgres de Supabase (Settings, Database).
- `VIABILITY_KEY` : `openssl rand -hex 32`.
- `VAPID_PUBLIC_KEY` et `VAPID_PRIVATE_KEY` : `npx --yes web-push generate-vapid-keys --json`.
- `EMAIL_WEBHOOK_SECRET` : `openssl rand -hex 32`.
- `SMTP_PASSWORD` : mot de passe SMTP. Sans mot de passe, ne pas créer ce secret.

Variables :

- `AZURE_RESOURCE_GROUP` = `kam`
- `AZURE_LOCATION` = `francecentral`
- `AZURE_ACR_NAME` = le nom accepté par `az acr check-name`
- `APP_BASE_URL` = `https://kam-frontend-ten.vercel.app`
- `CORS_ORIGINS` = la même origine, sans slash final
- `DB_URL` et `FLYWAY_URL` = l'URL JDBC du pooler session, port 5432, finissant par `?sslmode=require`
- `DB_USER` = `reunion_app.<ref>`
- `DB_MIGRATION_USER` = `postgres.<ref>`
- `DB_POOL_SIZE` = `4`
- `VAPID_SUBJECT` = `mailto:kam@localhost`, ou un mailto réel
- `SMTP_HOST` = l'hôte SMTP. `localhost` laisse l'API démarrer mais **aucun mail ne part** (mot de passe oublié, confirmation).
- `SMTP_PORT` = `587`
- `SMTP_USER` = l'utilisateur SMTP
- `EMAIL_FROM` = l'adresse d'expéditeur, la même que le compte SMTP

Gmail n'a pas besoin d'un projet Google Cloud. Compte Google → Validation en 2 étapes → [Mots de passe des applications](https://myaccount.google.com/apppasswords) → mot de passe à 16 caractères. Variables :

- `SMTP_HOST` = `smtp.gmail.com`
- `SMTP_PORT` = `587`
- `SMTP_USER` = l'adresse Gmail complète
- `SMTP_PASSWORD` = le mot de passe d'application (pas le mot de passe du compte)
- `EMAIL_FROM` = la même adresse Gmail

Plus simple pour une promo : [Brevo](https://www.brevo.com/) (SMTP `smtp-relay.brevo.com`, port 587, identifiant = l'e-mail Brevo, mot de passe = clé SMTP). Relancer le job `azure` du workflow `ci` après avoir enregistré les secrets.

`SMTP_HOST`, `SMTP_PORT`, `SMTP_USER` et `EMAIL_FROM` sont des **variables** GitHub Actions. `SMTP_PASSWORD` est un **secret**. Les poser seulement dans le portail Azure ne tient pas : le prochain déploiement les écrase avec les valeurs GitHub. Après un changement, Actions → workflow `ci` → Run workflow, pour republier l'API.

`<ref>` est Reference ID, dans Supabase, Project Settings, General. L'éditeur SQL du projet doit avoir exécuté `deploy/supabase/bootstrap.sql` avec le même mot de passe que `DB_PASSWORD`, avant le premier démarrage.

Après l'enregistrement des secrets, fusionner sur `main` ou lancer le workflow à la main. Le journal du job `azure` affiche l'URL `https://kam-api.<domaine>.azurecontainerapps.io`.

L'API est publique en HTTPS. L'environnement Azure for Students est en mode Express : il refuse le HTTP interne. La viabilité a donc aussi une adresse HTTPS publique, et n'accepte un calcul que si la requête porte `VIABILITY_KEY`. Le navigateur n'appelle pas Azure directement : Vercel relaie `/api`, donc les cookies de session et de CSRF restent sur le domaine du site. `GET /api/auth/csrf` renvoie le jeton dans le JSON, identique au cookie.

## Azure avec Docker local

Secours, si GitHub Actions n'est pas utilisé. `deploy/azure/deploy.sh` exige Docker et le CLI `az`, déjà connecté (`az login`). Il lit `deploy/.env.cloud`, créé depuis `deploy/.env.cloud.example`, et compile sur la machine. La commande affiche la même URL d'API.

Pour essayer les mêmes images contre Supabase sans Azure :

```sh
cd deploy
cp .env.cloud.example .env.cloud
# remplir .env.cloud
set -a; . ./.env.cloud; set +a
docker compose -f docker-compose.cloud.yml up --build
```

L'API locale est alors sur `http://127.0.0.1:8080`. Le cookie `Secure` du profil `prod` n'est accepté par le navigateur que depuis une page HTTPS, donc cet essai Docker sert au health check et aux clients HTTP, pas à l'interface Vercel.

## Hébergeur

Aucun serveur n'est loué et aucun domaine n'est inventé. Azure Container Apps porte les deux conteneurs. `APP_BASE_URL` est l'origine Vercel, celle des liens d'e-mail.

## Secrets

Pour Azure, les secrets sont ceux du dépôt GitHub, pas un fichier. Les changer, puis relancer le workflow `ci`. Pour la pile locale, `deploy/.env.example` est le modèle. Le vrai fichier est `deploy/.env`, droits `600`, jamais commité.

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

`./deploy.sh` construit la pile locale (Caddy, API, viabilité, PostgreSQL), attend `/api/health`, et relance l'étiquette précédente si la santé échoue. Sur `main`, le job `azure` du workflow `ci` publie l'API et la viabilité. `azure/deploy.sh` reste le secours avec Docker sur la machine.

Clés VAPID : les produire hors du dépôt, par exemple avec `npx --yes web-push generate-vapid-keys --json`, puis les coller dans les secrets GitHub. Pour la pile locale, les coller dans `deploy/.env`.
