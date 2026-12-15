# Inventaire des ressources pédagogiques

Date : 15 décembre 2026.

## Accès

Google Drive (MCP) : racine du Drive de Nelson. Dossiers lus :

- `RESEAU_4GI_2026` (`1ZhKIwsobkr08Oi7P80VvnFPaxB249Zi-`)
- `AReS.zip` (`10bkK345yYG1KdDoRxlCwkKfe3aWg6256`) extrait en local `/tmp/AReS`, JSON copiés dans `sources/ares/`
- `4GI` → `Anciens sujets` → `Semestre 1` → `Anciens Sujets AdminRéseau` (`1kIXQ3djgeHJCL8aslivmMlkVbYcN4wdL`)

Pas de logo AReS, pas de code Flutter, pas de fichiers secrets du Drive racine.

## Tableau de couverture

| Ressource | Questions AReS | Corrigé | Dans le pack | Commentaire |
| --- | --- | --- | --- | --- |
| Exposé Auth0 | 20 | notes | oui | QCM Drive `QCM_Auth0.pdf` |
| Exposé FreeRADIUS | 20 | notes | oui | `QCM_FreeRadius.pdf` + `.tex` |
| Exposé gNMIc | 20 | notes | oui | `qcm.pdf` + `qcm_corrige.pdf` |
| Exposé Grafana | 20 | notes | oui | QCM Drive **identique** à `expose-grafana.json` (questions 1–11 lues) |
| Exposé Graylog | 18 | notes | oui | Drive : `QCM_Graylogl.docx` (18, pas 20) |
| Exposé Keycloak | 20 | notes | oui | `QCM_Keycloak.pdf` (31 ko) |
| Exposé Munin | 20 | notes | oui | `QCM Munin.pdf` |
| Exposé Netdata | 20 | notes | oui | QCM `.docx` / `.tex` |
| Exposé OpenLDAP | 20 | notes | oui | `qcm-openldap-avance.pdf` |
| Exposé OpenVAS | 20 | notes | oui | `QCM_OpenVAS-1.pdf` |
| Exposé pfSense | 40 | notes | oui | `QCM_pfSense.pdf` (AReS a 40 items) |
| Exposé PRTG | 20 | notes | oui | `QCM_PRTG_20_questions.pdf` |
| Exposé redBorder | 20 | notes | oui | `QCM.pdf` |
| Exposé Snort | 20 | notes | oui | `QCM Snort.pdf` |
| Exposé Suricata | 20 | notes | oui | `QCM_Suricata_20_questions` + `Correction_QCM_Suricata.pdf` |
| Cours 2026 | 32 | notes / 1 discute | oui | Diapo UDP erronée signalée dans AReS |
| CC 2025 | 38 | notes | oui | Format officiel 40 QCM ; **2 questions manquent** dans AReS. Scans `CC2025-1.png` … `-3.png` |
| SN 2019 | 40 | notes / 8 discute | oui | Scans `Examen2019-1` … `-4.png`. 40 items > un SN 20 QCM : mélange / extras AReS |
| SN 2024 | 17 | notes / 1 discute | oui | Toutes **ouvertes**. Scans `Examen2024-1` `-2.png` |
| SN 2025 | 20 QCM + 9 ouvertes | notes / 3 discute | oui | Scans `Examen2025-1` … `-4.png`. Les 9 ouvertes = exercices du sujet, pas le QCM SN |
| packs/exemple-types.kam.json | 7 | test | oui | Fictif |
| packs/admin-reseau.kam.json | 474 | notes/discute | oui | `node tools/build-admin-reseau.mjs` |

## Anciens sujets (scans)

Années présentes : **2019, 2022, 2024, 2025**. Pas de 2020, 2021, 2023 dans le dossier. 2022 : deux PNG (`Examen2022-1/2`) **sans JSON AReS** correspondant — pas dans le pack (pas d’énoncé inventé, OCR non fait).

## Écarts AReS / Drive

- Grafana QCM : même énoncés et mêmes options que le PDF.
- Graylog : 18 questions (Drive docx) = AReS 18.
- CC 2025 : 38 vs 40 attendus.
- SN 2025 : 29 items AReS = 20 QCM + 9 exercices.
- SN 2022 : scans seulement.
- Angle brackets `snort -c <fichier>` réécrits `(fichier de configuration)` pour passer le validateur HTML.
- Fiches : extraits des explications AReS par exposé, pas des rapports PDF (trop longs / hors pack).
- Glossaire vide : pas inventé.
- Corrigé `officiel` : aucun (pas de barème enseignant dans Drive).

## À faire valider

- 13 items `discute` (prudence AReS : SN 2019×8, SN 2024×1, SN 2025×3, cours 2026×1).
- Transcription SN 2019 (40 items) et SN 2024 (ouvertes).
- Deux QCM manquants du CC 2025.
- Sujet 2022 (scans) à transcrire sans inventer.
- Barème +0,5 / −1 / 0 et formats SN 20/30, CC 40/60, court 10/15 : repris d’AReS `contenu.json`, cohérents avec le cahier des charges, non recoupés sur un barème papier enseignant.
