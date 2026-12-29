# Inventaire des ressources pédagogiques

Date : 29 décembre 2026.

## Accès

- Banque de QCM des exposés Administration Réseaux 2026 : `sources/ares/banque-qcm-exposes-2026.md`
- JSON par outil : `sources/ares/questions/expose-*.json`
- Reconstruction du pack : `node tools/build-admin-reseau.mjs`

## Pack publié

Le pack `packs/admin-reseau.kam.json` contient uniquement les QCM des rapports d'exposé 2026.

| Outil | Famille | Questions | Corrigé |
| --- | --- | --- | --- |
| Grafana | Supervision | 20 | notes (étudiants) |
| Netdata | Supervision | 20 | notes (étudiants) |
| Munin | Supervision | 20 | notes (étudiants) |
| PRTG | Supervision | 20 | notes (étudiants) |
| Graylog | Supervision | 18 | notes (étudiants) |
| gNMIc | Supervision | 20 | notes (étudiants) |
| Snort | Sécurité / IDS | 20 | etabli (rapport) |
| Suricata | Sécurité / IDS | 20 | notes (étudiants) |
| redBorder | Sécurité / IDS | 20 | notes (étudiants) |
| OpenVAS | Sécurité / IDS | 20 | notes (étudiants) |
| pfSense | Sécurité / IDS | 40 | etabli (rapport) |
| Keycloak | Identité / AAA | 20 | etabli (rapport) ; Q14 discutée |
| Auth0 | Identité / AAA | 20 | notes (étudiants) |
| FreeRADIUS | Identité / AAA | 20 | notes (étudiants) ; Q19 discutée |
| OpenLDAP | Identité / AAA | 20 | etabli (rapport) ; Q2, Q3, Q9, Q10, Q11, Q19 discutées |
| **Total** | | **318** | |

Les annales, le cours 2026 et les questions hors exposé restent dans `sources/` pour archive, hors pack.

## À faire valider

- FreeRADIUS Q19 : clé étudiante conservée, marquée douteuse (contredit Access-Challenge / Q11).
- Keycloak Q14 : réponse OIDC standard.
- OpenLDAP Q2, Q3, Q9, Q10, Q11, Q19 : fonctionnement OpenLDAP standard.
