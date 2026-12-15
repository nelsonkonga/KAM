# KAM

Réunions d'une classe. Une réunion annoncée est la source de vérité : préavis, créneaux, présences, votes, registre chaîné.

Le module **Réviser** ajoute l'entraînement et les examens blancs par matière. Inspiré d'AReS, de Dominique BRIA, avec son accord. Identité visuelle : KAM, pas AReS.

Importer une matière : compte administrateur, fichier `.kam.json` ou `.kam.zip`. Format : `docs/format-pack.md`. Administration réseau : `packs/admin-reseau.kam.json` (régénérer avec `node tools/build-admin-reseau.mjs`). Test : `packs/exemple-types.kam.json`. Validation : `cd frontend && npm run pack:validate -- ../packs/admin-reseau.kam.json`.

## Lancer sans Docker

Il faut Java 21, Maven, PostgreSQL 16 et Node 22.

Créer la base et le rôle `reunion_app`, puis :

```sh
export DB_PASSWORD=...
export DB_MIGRATION_PASSWORD=...
export DB_URL=jdbc:postgresql://127.0.0.1:5432/kam
cd backend && mvn spring-boot:run
```

```sh
cd viability && python3 -m venv .venv && . .venv/bin/activate
pip install -r requirements.txt
export VIABILITY_KEY=...
uvicorn app:app --host 127.0.0.1 --port 8090
```

```sh
cd frontend && npm ci && npm run dev
```

L'interface est sur `http://127.0.0.1:5173` et parle à l'API par le proxy `/api`.

Les tests d'API lisent le mot de passe dans l'environnement, pas dans le dépôt :

```sh
REUNION_TEST_JDBC_PASSWORD=... mvn -f backend/pom.xml test
```

```sh
cd viability && pip install -r requirements-dev.txt && pytest -q
cd frontend && npm test && npm run build
```

## Lancer avec Docker

Voir `docs/deploiement.md`.

- Pile locale, avec PostgreSQL et Caddy : `deploy/deploy.sh`, secrets dans `deploy/.env` à partir de `deploy/.env.example`.
- Images de l'API et de la viabilité contre Supabase : `deploy/docker-compose.cloud.yml`.
- Azure Container Apps, depuis GitHub : `docs/deploiement.md`. Secours avec Docker local : `deploy/azure/deploy.sh`.

## Vercel, Supabase, Azure

L'interface se déploie depuis le dossier `frontend` sur Vercel. Les appels `/api` passent par le même site, puis Vercel les transmet à Azure. La base est Supabase, préparée avec `deploy/supabase/bootstrap.sql`. GitHub Actions construit l'API et la viabilité, les pousse dans Azure Container Registry, puis les lance dans Container Apps. Le mode d'emploi est dans `docs/deploiement.md`.

## Décisions

Les choix provisoires, là où la spécification demandait d'attendre, sont dans `docs/decisions.md`. Le rapport de ce qui a réellement tourné est dans `docs/rapport.md`. Les photographies sont dans `docs/images.md`.
