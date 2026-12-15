# Rapport

Date des essais : 15 décembre 2026. Java 21.0.13, Spring Boot 4.2.0, PostgreSQL 16.16 (paquet Ubuntu de cette machine), Node 22.24.0. Maven 3.8.7 installé ici pour relancer les tests.

## Ce qui a été exécuté

- Frontend : `npm ci && npm test && npm run build` — 411 clés fr/en, 11 tests `node --test` de la logique Réviser, build Vite (index JS 351 ko gzip ~104 ko).
- `npm run pack:validate` sur `packs/exemple-types.kam.json` et `packs/admin-reseau.kam.json`.
- Backend : `REUNION_TEST_JDBC_PASSWORD` défini, `mvn test`.
  - `ReviseScenarioTest` : succès (import admin, refus étudiant, publication, sync idempotente, HTML refusé, zip slip refusé).
  - `SchemaRulesTest`, `NotificationPlanTest` : succès avec Flyway jusqu'à V10.
  - `ClassScenarioTest` : `joined_at` (groupes) et `nominated_at` (admins) écrits avec `AppClock`, plus `DEFAULT now()` PostgreSQL, pour que les contraintes de fin ≥ début tiennent quand le test avance l’horloge.
- Viabilité : `python3 -m pytest -q` — 5 tests passés.
- Lighthouse, Playwright smoke hors-ligne, push réel, téléphones : non exécutés.
- Docker / Trivy / Azure / Vercel : non exécutés.

## Drive / AReS

MCP Google Drive. Pack **497** items (`pack:validate` ok) : 474 AReS + 23 SN 2022 transcrits des scans. CC 2025 : 38 items, corrigé **officiel** recoupé sur les scans de correction (Q30–Q31 absentes). Grafana : QCM PDF = AReS, fiche depuis `Presentation_grafana.pdf`. Auth0 / FreeRADIUS / gNMIc / Suricata : QCM Drive recoupés. Glossaire Grafana (3 termes).

## Défauts connus (module)

- Palier B/C incomplets : FSRS de référence, rappels push, formats Aiken, stats gestionnaires, objectif collectif, KaTeX, audit Lighthouse.
- Photos Réviser : réutilisation de `study-*.webp` déjà créditée ; pas de nouvelles images Pexels (page Pexels déjà 403 dans `docs/images.md`).
