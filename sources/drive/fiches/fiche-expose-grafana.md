# Grafana (exposé Drive)

Source : `Presentation_grafana.pdf` (RESEAU_4GI_2026).

- Grafana affiche, il ne collecte pas. Créé en 2014.
- Chaîne LGTM + Alloy : Prometheus, Loki, Tempo, Mimir, Alloy.
- Data source ≠ plugin : la data source est une connexion configurée.
- Dashboard = la page ; panel = le bloc (requête + affichage).
- Alerte : Normal → Pending → Firing. Exemple : CPU > 90 % pendant 5 min (pending period).
- Rôles organisation OSS : Viewer, Editor, Admin.
- Ports du labo de l’exposé : Prometheus 9090, Grafana 3000, Windows Exporter 9182.
- Installations : paquet, binaire, Docker, Grafana Cloud.
- Limite : ne collecte pas ; fonctions avancées parfois réservées aux éditions payantes.
- QCM 20 questions : `QCM_grafana.pdf` (énoncés et corrigé détaillé, identiques à AReS).
