# Audit Réviser (palier 0)

## Base de référence

Les commandes de référence sont notées dans `docs/rapport.md` au moment où elles ont réellement tourné (Java `mvn test`, `npm test`, `npm run build`).

## Lecture KAM

- API Spring Boot, JdbcClient, Flyway V1–V9, ClassGate (`ACCESS_EXPIRED`, `ARCHIVED`).
- Frontend React 19 sans TypeScript, routeur `nav.js`, i18n fr/en, PWA `sw.js` qui servait `offline.html` sur toute navigation.
- Notifications : `NotificationService`, `push_subscription`, registre via `append_registry_entry` et liste fermée `registry_event_allowed`.

## AReS

Code Flutter non lu : Drive indisponible, dépôt GitHub d'AReS (admin réseau) introuvable. La logique portée (entraînement, tirage au plus fort reste, barème, thème conseillé) suit le cahier des charges, pas une transcription ligne à ligne d'AReS.

## Décisions d'audit

- Ne pas inventer le contenu Administration réseau.
- Palier A : pack, import, entraîner, examen, erreurs, sync, hors-ligne Réviser.
- FSRS-4.5 maison (poids publics), pas de paquet `ts-fsrs`.
- Service worker maison, pas `vite-plugin-pwa`.
