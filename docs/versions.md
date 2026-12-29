# Versions retenues

Relevées le 28 novembre 2026. Une version n'est retenue que si ce dépôt peut la compiler ou l'exécuter.

| Composant | Version retenue | Dernière stable constatée | Raison |
| --- | --- | --- | --- |
| Java | 21.0.13 (LTS, runtime de ce dépôt) | 25 (LTS, septembre 2025) | Le JDK installé et utilisé par Maven est 21. Spring Boot 4.2 le prend en charge. |
| Spring Boot | 4.2.0 (19 novembre 2026) | 4.2.0 | Dernière stable, exécutée par la suite de tests. |
| PostgreSQL | 16.15 | 19.0 (19 novembre 2026) | 16.15 est la version réellement migrée et testée ici. 16 est supportée jusqu'en novembre 2028. PostgreSQL 19 n'est pas installée sur l'environnement de test : elle n'est pas déclarée prouvée. |
| Python | 3.12.3 | 3.12 (branche stable utilisée) | Runtime du service de viabilité. |
| Caddy | 2.11.9 | 2.11.9 | Dernière stable constatée, épinglée dans l'image. |
| Node.js | 22.23.4 | 22 LTS | Runtime du frontend. |

Tomcat embarqué : `11.0.29` (propriété `tomcat.version`), pour CVE-2026-118028. Spring Boot 4.2.0 livrait encore `11.0.27`.

Bibliothèques de l'API relevées le 28 novembre 2026 sur Maven Central : `web-push` 5.1.2, `httpasyncclient` 4.1.5, `jose4j` 0.9.7, `bcprov-jdk18on` 1.87. L'envoi Web Push passe par le client Apache. `async-http-client` 2.10.4, qui n'est pas appelé, est exclu de l'archive : 2.16.1 corrige CVE-2024-53990 et CVE-2026-107282, et ne pas l'embarquer évite de le livrer. Bouncy Castle 1.87 couvre CVE-2025-14813 et CVE-2026-8763, encore présents dans 1.79. jose4j 0.9.7 remplace le 0.7.9 tiré par web-push : les avis connus sont corrigés à partir de 0.9.6. Les classes `ECNamedCurveTable` et `ECPublicKey` utilisées par web-push sont dans Bouncy Castle 1.87.

Les images Docker n'utilisent pas le tag `latest`. Tags vérifiés sur Docker Hub le 28 novembre 2026, non construits ici (Docker absent) : `caddy:2.11.9`, `postgres:16.15`, `eclipse-temurin:21.0.13_9-jre-jammy`, `maven:3.9.11-eclipse-temurin-21`, `python:3.12.12-slim-bookworm`, `node:22.23.4-bookworm-slim`. Les essais Python ont tourné sur 3.12.3, le même langage mineur que l'image.
