# Format de pack KAM (v1)

Un pack décrit une matière : thèmes, sources, formats d'examen, fiches, glossaire, questions.

## Trois niveaux d'entrée

1. `.kam.json` — un seul fichier JSON (format de référence).
2. `.kam.zip` — `pack.json` + dossier `media/` (images). Aller-retour sans perte.
3. Formats d'écriture simples : KAM-MD (`## id` + cases `- [x]`), Aiken (`ANSWER: B`), GIFT (`{=juste ~faux}`), CSV de cartes (`recto,verso`). Import admin : même validateur ensuite.

Schéma JSON 2020-12 : `/schemas/kam-pack-v1.json`.

Validation : `npm run pack:validate -- packs/exemple-types.kam.json` (même règles côté client et serveur).

## Structure

Voir l'exemple `packs/exemple-types.kam.json`. Champs obligatoires : `format`, `schemaVersion`, `matiere`, `themes`, `sources`, `formats_examen`, `bareme`, `fiches`, `glossaire`, `items`.

Types d'items : `qcm`, `vrai_faux`, `reponse_courte`, `numerique`, `trous`, `appariement`, `ordre`, `ouverte`, `probleme`, `flashcard`.

Bloc `corrige.statut` : `officiel`, `etabli`, `notes`, `discute`. Obligatoire sauf flashcard. Une question ouverte sans corrigé est refusée.

Le pack Administration réseau livré (`packs/admin-reseau.kam.json`) ne contient que les QCM d'exposé 2026. L'entraînement révèle la correction à la fin du minuteur de la question, mélange questions et choix, et enregistre les réponses par identifiant d'option d'origine.

## Erreurs fréquentes

- Identifiants dupliqués.
- Réponses QCM hors bornes.
- HTML dans un énoncé.
- Média manquant dans le zip.
- Zip avec `..` dans un chemin (zip slip).

## Convertir un sujet PDF en pack avec une IA

Prompt à coller avec le PDF :

```
Tu convertis ce sujet en pack KAM v1 (JSON format kam-pack, schemaVersion 1).
Ne rien inventer. Si un corrigé manque, statut etabli + justification courte.
Identifiants stables, thèmes existants, sources avec ordre_officiel.
Pas de HTML. Markdown restreint seulement.
Rends uniquement le JSON valide.
```
