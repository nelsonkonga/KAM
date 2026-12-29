# Réviser — plan d'écrans

## Navigation KAM

Sur téléphone, la barre du bas porte cinq onglets : Accueil, Réviser, Agenda, Boîte, Plus. Les écrans Groupes, Votes, Registre, Administration et Réglages passent par Plus. Raison : la barre du haut est déjà chargée ; cinq cibles suffisent au pouce.

Dans Réviser : Aujourd'hui, S'entraîner, Examen, Erreurs, Bibliothèque, Réglages, Importer (administrateurs).

## Parcours

1. Première visite : liste des matières publiées, choix, date d'épreuve, objectif.
2. Aujourd'hui : compte à rebours, maîtrise par thème, thème conseillé, un bouton principal.
3. S'entraîner : famille ou outil, série courte par défaut, minuteur par question (20 à 45 s), choix cliquables, estimation libre, révélation automatique, bouton « Je suis sûr, montrer la réponse », commentaires, bilan copiable.
4. Examen : tirage parmi les QCM d'exposé, minuteur global, aucune correction avant la fin, bilan.
5. Hors ligne : pack IndexedDB, file de sync, même écrans Réviser. Réunions : message hors ligne inchangé.

## États

- Vide : aucune matière — photo existante, texte d'import.
- Erreur réseau : file locale, bandeau « Hors ligne ».
- Classe archivée : lecture seule.
- ACCESS_EXPIRED : inchangé, le module n'ouvre pas.

## Checklist d'utilisabilité (cinq tâches)

1. Se connecter et ouvrir Administration réseau (ou la matière publiée).
2. Faire une série de 5 questions et lire une explication.
3. Passer un examen blanc SN et retrouver le carnet d'erreurs.
4. Couper le réseau, répondre, le rétablir, retrouver la progression.
5. (Admin) Importer `packs/exemple-types.kam.json`, publier, restaurer.
