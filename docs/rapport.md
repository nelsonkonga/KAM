# Rapport

Date des essais : 15 décembre 2026. Java 21.0.13, Spring Boot 4.2.0, PostgreSQL 16.16 (paquet Ubuntu de cette machine), Node 22.24.0. Maven 3.8.7 installé ici pour relancer les tests.

## Ce qui a été exécuté

- Frontend : `npm ci && npm test && npm run build` — 428 clés fr/en, 15 tests `node --test`, build Vite (JS 624 ko gzip ~186 ko, dont KaTeX).
- `npm run pack:validate` sur `packs/exemple-types.kam.json` et `packs/admin-reseau.kam.json`.
- Backend : `REUNION_TEST_JDBC_PASSWORD` défini, `mvn test`.
  - `ReviseScenarioTest` : succès (import admin, refus étudiant, publication, sync idempotente, HTML refusé, zip slip refusé).
  - `SchemaRulesTest`, `NotificationPlanTest` : succès avec Flyway jusqu'à V10.
  - `ClassScenarioTest` : `joined_at` / `nominated_at` via `AppClock` ; `attendance_guard` compare `recorded_at` (plus `clock_timestamp()`), Flyway V11.
- Viabilité : `python3 -m pytest -q` — 5 tests passés.
- Lighthouse, Playwright smoke hors-ligne, push réel, téléphones : non exécutés.
- Docker / Trivy / Azure / Vercel : non exécutés.

## Drive / AReS

MCP Google Drive. Pack **497** items (`pack:validate` ok) : 474 AReS + 23 SN 2022 transcrits des scans. CC 2025 : 38 items, corrigé **officiel** recoupé sur les scans de correction (Q30–Q31 absentes). Grafana : QCM PDF = AReS, fiche depuis `Presentation_grafana.pdf`. Auth0 / FreeRADIUS / gNMIc / Suricata : QCM Drive recoupés. Glossaire Grafana (3 termes).

## Paliers B et C (15 décembre 2026, soir)

- FSRS-4.5 (JS + Java), sync → `card_state`, file due, rappels `ReviseReminderService`.
- Signalements : liste gestionnaire + résolution.
- Import Aiken (`packs/exemple.aiken.txt`), GIFT, KAM-MD, CSV.
- Stats `/api/revise/subjects/{id}/stats`, objectif collectif, KaTeX.
- Lighthouse : non exécuté ici (Chrome/Lighthouse absent de l'environnement) ; à relancer sur le preview Vercel.

## Défauts connus (module)

- Photos Réviser : réutilisation de `study-*.webp` déjà créditée ; pas de nouvelles images Pexels (page Pexels déjà 403 dans `docs/images.md`).
- Audit Lighthouse non chiffré dans cette machine.
