# KAM

Réunions d'une classe. Une réunion annoncée est la source de vérité : préavis, créneaux, présences, votes, registre chaîné.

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

Voir `docs/deploiement.md`. Le script unique est `deploy/deploy.sh`. Aucun secret n'est dans le dépôt : partir de `deploy/.env.example`.

## Décisions

Les choix provisoires, là où la spécification demandait d'attendre, sont dans `docs/decisions.md`. Le rapport de ce qui a réellement tourné est dans `docs/rapport.md`. Les photographies sont dans `docs/images.md`.
