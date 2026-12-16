# KAM

KAM is a class app for **project-group meetings** and **exam revision**.

An announced meeting is the source of truth: notice period, 15-minute slots, attendance, votes, and an append-only registry. Nobody can claim they were not informed once notifications have been sent.

**Revise** is the study module: import a subject pack, practise, sit mock exams, keep an error notebook, and work offline. The practice UI is inspired by AReS (Dominique BRIA), used with permission. The look, routes, and accounts are KAM’s — no AReS logo, no Flutter.

Live frontend (when deployed): [kam-frontend-ten.vercel.app](https://kam-frontend-ten.vercel.app).

## What it does

### Meetings

- One class, shared timetable, groups with a chief (and optional deputies).
- Announce a meeting only on free 15-minute blocks; overlaps are refused.
- Inbox, email, and Web Push; attendance sheet; votes; hashed registry.

Full rules: `docs/specification.md` (French). Provisional product choices: `docs/decisions.md`.

### Revise (tiers A–C)

| Area | What ships |
| --- | --- |
| Packs | `.kam.json`, `.kam.zip`, Aiken, GIFT, KAM-MD, flashcard CSV. Same validator in the browser and the API. HTML and zip-slip paths are rejected. |
| Study | Today (countdown, mastery, due cards, class goal), practice, mock exam (largest-remainder draw or official order), error notebook, sheets, glossary. |
| Scheduling | FSRS-4.5 (same weights in JS and Java). Sync writes `card_state`. Daily reminders (in-app, email, push) with quiet hours. |
| Offline | Service worker caches the SPA shell; IndexedDB holds the pack and a sync queue (`client_event_id` is idempotent). |
| Maths | `$...$` and `$$...$$` rendered with KaTeX. |
| Admin | Import, publish, restore, managers, content reports, aggregated stats (no other students’ emails). |

UI copy is French and English (`frontend/src/locales/`).

## Stack

| Piece | Tech |
| --- | --- |
| API | Java 21, Spring Boot 4.2, JdbcClient, Flyway (through V12) |
| Database | PostgreSQL 16 |
| Viability | Python (FastAPI) on port 8090 |
| Frontend | React 19, Vite 7, Node 22 |

## Repository layout

```
backend/     Spring API
frontend/     Vite SPA (Vercel root)
viability/    constraint service
packs/        subject packs (JSON, Aiken sample)
sources/      AReS JSON + Drive-derived questions/sheets used to build Admin réseau
tools/        pack builders
docs/         spec, pack format, deploy, decisions, run report
deploy/       Compose, Caddy, Azure, Supabase bootstrap
```

## Subject packs

Format details: `docs/format-pack.md`. JSON Schema: `schemas/kam-pack-v1.json`.

| File | Role |
| --- | --- |
| `packs/admin-reseau.kam.json` | Network Administration (497 items). Rebuild: `node tools/build-admin-reseau.mjs`. Inventory: `docs/inventaire-ressources.md`. |
| `packs/exemple-types.kam.json` | Synthetic pack for import tests (not course content). |
| `packs/exemple.aiken.txt` | Two Aiken questions for text import. |

Validate:

```sh
cd frontend
npm run pack:validate -- ../packs/admin-reseau.kam.json
npm run pack:validate -- ../packs/exemple-types.kam.json
npm run pack:validate -- ../packs/exemple.aiken.txt
```

An administrator imports from **Revise → Import**. Students only see **published** packs.

Answer-key statuses: `officiel` (teacher key), `etabli` (from the course, no key), `notes` (student notes / AReS), `discute` (flagged). SN 2022 is transcribed from scans without a teacher key (`etabli`).

## Run locally (no Docker)

You need Java 21, Maven, PostgreSQL 16, and Node 22. Create the database and the `reunion_app` role, then:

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

The UI is `http://127.0.0.1:5173`. Vite proxies `/api` to `127.0.0.1:8080`. Do not set `VITE_API_URL`.

## Tests

API tests read the database password from the environment, never from the repo:

```sh
REUNION_TEST_JDBC_PASSWORD=... mvn -f backend/pom.xml test
```

```sh
cd viability && pip install -r requirements-dev.txt && python3 -m pytest -q
cd frontend && npm test && npm run build
```

What those suites cover for Revise: pack validation, FSRS, Aiken/GIFT/CSV conversion, KaTeX in markdown, admin import, student import denied, HTML rejected, zip-slip rejected, idempotent sync, manager stats, daily reminder enqueue.

## Docker and cloud

See `docs/deploiement.md` (French).

- Local stack (PostgreSQL + Caddy): `deploy/deploy.sh`, secrets from `deploy/.env.example`.
- API and viability images against Supabase: `deploy/docker-compose.cloud.yml`.
- Azure Container Apps from GitHub Actions: workflow `ci`, job `azure`. Frontend on Vercel (`frontend/` as the project root). Database: Supabase Postgres, `deploy/supabase/bootstrap.sql`.

## What is not done

- Lighthouse was not run in the agent environment (no Chrome). The production JS bundle is about 186 kB gzip with KaTeX fonts.
- Photograph credits: `docs/images.md` (seven distinct Pexels files, African campus and meeting context).
- Meeting specification and several `docs/*.md` files remain in French; this README is English.

What actually ran on a given machine is recorded in `docs/rapport.md`. Photograph credits: `docs/images.md`.
