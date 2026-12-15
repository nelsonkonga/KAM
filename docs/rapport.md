# Rapport

Date des essais : 15 décembre 2026. Java 21.0.13, Spring Boot 4.2.0, PostgreSQL 16.16 (paquet Ubuntu de cette machine), Node 22.24.0. Maven 3.8.7 installé ici pour relancer les tests.

## Ce qui a été exécuté

- Frontend : `npm ci && npm test && npm run build` — 411 clés fr/en, 11 tests `node --test` de la logique Réviser, build Vite (index JS 351 ko gzip ~104 ko).
- `npm run pack:validate` sur `packs/exemple-types.kam.json` et `packs/admin-reseau.kam.json`.
- Backend : `REUNION_TEST_JDBC_PASSWORD` défini, `mvn test`.
  - `ReviseScenarioTest` : succès (import admin, refus étudiant, publication, sync idempotente, HTML refusé, zip slip refusé).
  - `SchemaRulesTest`, `NotificationPlanTest` : succès avec Flyway jusqu'à V10.
  - `ClassScenarioTest` : échec à la confirmation de changement de groupe. PostgreSQL `now()` vaut le 15 décembre 2026 ; l'horloge de test est le 7 décembre. `left_at >= joined_at` est alors violé. Ce n'est pas une règle de réunion changée par Réviser ; le même scénario dépendait déjà de `now()` de la base plus ancien que l'horloge de test. Non corrigé ici (hors périmètre réunions).
- Viabilité : `python3 -m pytest -q` — 5 tests passés.
- Lighthouse, Playwright smoke hors-ligne, push réel, téléphones : non exécutés.
- Docker / Trivy / Azure / Vercel : non exécutés.

## Drive / AReS

Le serveur MCP `google-drive` n'est pas ajouté au compte de cet agent. Dossiers AReS, RESEAU_4GI_2026 et anciens sujets absents. Pack Administration réseau : squelette 0 item. Pas d'inventaire réel, pas de comparaison AReS.

## Défauts connus (module)

- Palier B/C incomplets : FSRS de référence, rappels push, formats Aiken, stats gestionnaires, objectif collectif, KaTeX, audit Lighthouse.
- Photos Réviser : réutilisation de `study-*.webp` déjà créditée ; pas de nouvelles images Pexels (page Pexels déjà 403 dans `docs/images.md`).
