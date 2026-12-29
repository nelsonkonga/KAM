# Banque de QCM — exposés Administration Réseaux 4GI 2026

Source : archive des exposés envoyée par Nelson le 29/12/2026 (dossier RESEAU_4GI_2026, 15 dossiers d'outils).
Les lettres de réponse sont celles du document d'origine (avant tout mélange). Les questions OpenLDAP peuvent avoir plusieurs bonnes réponses.

| Outil | Famille | Questions | Source du corrigé |
|---|---|---|---|
| Grafana | Supervision | 20 | corrigé des étudiants (partie II du QCM) |
| Netdata | Supervision | 20 | corrigé des étudiants (tableau récapitulatif dans le QCM) |
| Munin | Supervision | 20 | corrigé des étudiants (réponses en rouge dans qcm.tex) |
| PRTG | Supervision | 20 | corrigé des étudiants (fin du QCM) |
| Graylog | Supervision | 18 | corrigé des étudiants (dans le QCM) |
| gNMIc | Supervision | 20 | corrigé des étudiants (qcm_corrige.pdf) |
| Snort | Sécurité / IDS | 20 | déduit du rapport Snort (pas de corrigé fourni) |
| Suricata | Sécurité / IDS | 20 | corrigé des étudiants (dans le QCM et Correction_QCM_Suricata.pdf) |
| RedBorder | Sécurité / IDS | 20 | corrigé des étudiants (fin du QCM) |
| OpenVAS | Sécurité / IDS | 20 | corrigé des étudiants (annexe « Corrigé du QCM » du rapport) |
| pfSense | Sécurité / IDS | 40 | déduit du rapport pfSense (pas de corrigé fourni) |
| Keycloak | Identité / AAA | 20 | déduit du rapport et des slides Keycloak (pas de corrigé fourni) |
| Auth0 | Identité / AAA | 20 | corrigé des étudiants (fin du QCM) |
| FreeRADIUS | Identité / AAA | 20 | corrigé des étudiants (fin du QCM) |
| OpenLDAP | Identité / AAA | 20 | déduit du rapport et des slides OpenLDAP (pas de corrigé ; QCM à réponses multiples) |
| **Total** | | **318** | |


## Grafana

Corrigé : corrigé des étudiants (partie II du QCM)

**Grafana Q1.** Quel est le rôle principal de Grafana dans une chaîne complète de supervision réseau ?

- A. Collecter les métriques brutes sur les équipements et les stocker sur le disque de l'hôte.
- B. Visualiser et alerter à partir de données issues de sources variées et centralisées. ✅
- C. Remplacer entièrement les agents de collecte tels que Node Exporter ou SNMP Exporter.
- D. Indexer et analyser exclusivement les fichiers de journaux (logs) textuels.

**Réponse : B** — B. Visualiser et alerter à partir de données issues de sources variées et centralisées.  
Explication : Grafana ne collecte ni ne stocke : c'est une couche unifiée de visualisation et d'alerte qui interroge des sources externes.

**Grafana Q2.** Par qui et en quelle année Grafana a-t-il été créé à l'origine ?

- A. Linus Torvalds en 2008.
- B. Julien Vehent en 2017.
- C. Torkel Ödegaard en 2014. ✅
- D. Fabrice Bellard en 2011.

**Réponse : C** — C. Torkel Ödegaard en 2014.  
Explication : Grafana a été créé par Torkel Ödegaard en 2014.

**Grafana Q3.** Quelle est la particularité d'indexation du composant Loki au sein de l'écosystème LGTM ?

- A. Il indexe l'intégralité du contenu textuel de chaque ligne de log pour des recherches rapides.
- B. Il indexe uniquement les labels (paires clé-valeur) et parcourt le contenu des logs à la volée. ✅
- C. Il stocke uniquement des métriques numériques de type séries temporelles sans gérer les journaux.
- D. Il impose de déclarer au moins 100 labels distincts par flux de logs pour fonctionner.

**Réponse : B** — B. Il indexe uniquement les labels (paires clé-valeur) et parcourt le contenu des logs à la volée.  
Explication : Loki n'indexe que les labels et lit le contenu à la volée, ce qui réduit la taille de l'index.

**Grafana Q4.** Quel collecteur unifié remplace progressivement les anciens agents séparés (Promtail, exporters) dans l'écosystème Grafana ?

- A. Grafana Agent Legacy
- B. Fluent Bit Pro
- C. Grafana Alloy ✅
- D. Prometheus Daemon v3

**Réponse : C** — C. Grafana Alloy  
Explication : Grafana Alloy est le collecteur unifié pour métriques, logs, traces et profils.

**Grafana Q5.** Quelle distinction fondamentale la documentation officielle de Grafana fait-elle entre un plugin et une data source ?

- A. On installe un plugin, mais on configure une data source. ✅
- B. Une data source est payante dans l'édition Enterprise, alors que le plugin est toujours gratuit.
- C. Un plugin ne peut interroger que Prometheus, alors qu'une data source interroge uniquement Loki.
- D. Il n'y a aucune différence technique, ce sont deux termes synonymes.

**Réponse : A** — A. On installe un plugin, mais on configure une data source.  
Explication : Le plugin est le composant qui sait parler à un type de backend ; la data source est une instance configurée (URL, identifiants).

**Grafana Q6.** Quel est le port réseau standard par défaut utilisé par Node Exporter pour exposer les métriques système d'un hôte Linux ?

- A. 9090
- B. 3000
- C. 9100 ✅
- D. 9182

**Réponse : C** — C. 9100  
Explication : Node Exporter : 9100. Grafana : 3000, Prometheus : 9090, Windows Exporter : 9182.

**Grafana Q7.** À quoi sert une variable de type « Query variable » dans Grafana ?

- A. À figer définitivement une adresse IP ou un nom de serveur dans les fichiers YAML.
- B. À extraire dynamiquement les valeurs d'un menu déroulant à partir d'une source de données. ✅
- C. À imposer une résolution temporelle fixe de 24 heures sur tous les graphiques.
- D. À chiffrer les mots de passe des utilisateurs LDAP connectés à Grafana.

**Réponse : B** — B. À extraire dynamiquement les valeurs d'un menu déroulant à partir d'une source de données.  
Explication : Une Query variable interroge la source (ex. liste des instances) pour remplir un menu déroulant dynamique.

**Grafana Q8.** Dans le système d'alerte unifié de Grafana, que représente la « pending period » ?

- A. Le délai d'attente avant que l'administrateur ne puisse acquitter manuellement une alarme.
- B. La durée pendant laquelle la condition doit rester vraie de façon continue avant de passer à l'état Firing. ✅
- C. Le temps de rétention des historiques d'alertes dans la base de données SQLite.
- D. La fréquence à laquelle le serveur SMTP réessaie d'envoyer un e-mail en cas d'échec.

**Réponse : B** — B. La durée pendant laquelle la condition doit rester vraie de façon continue avant de passer à l'état Firing.  
Explication : La pending period évite les fausses alertes dues à des pics brefs : la condition doit durer.

**Grafana Q9.** En supervision réseau, que permet de détecter la requête PromQL up{job="mon-service"} lorsqu'elle renvoie la valeur 0 ?

- A. Que le disque dur de la machine est saturé à plus de 100 %.
- B. Que Prometheus ne parvient pas à joindre ou à scraper la cible associée (cible injoignable). ✅
- C. Que le processeur est en mode veille (idle) depuis plus d'une heure.
- D. Que le nombre d'utilisateurs connectés à Grafana a dépassé le seuil autorisé.

**Réponse : B** — B. Que Prometheus ne parvient pas à joindre ou à scraper la cible associée (cible injoignable).  
Explication : La métrique up vaut 1 si le scraping réussit, 0 si la cible est injoignable.

**Grafana Q10.** Quels sont les trois rôles principaux disponibles par défaut au niveau d'une organisation dans Grafana OSS ?

- A. Guest, Operator, Root
- B. Viewer, Editor, Admin ✅
- C. Reader, Writer, Superuser
- D. User, Manager, Director

**Réponse : B** — B. Viewer, Editor, Admin  
Explication : Viewer consulte, Editor modifie les tableaux de bord, Admin gère utilisateurs, sources et paramètres.

**Grafana Q11.** Quelle fonctionnalité majeure liée aux permissions est introduite dans les éditions Grafana Enterprise et Cloud ?

- A. Le chiffrement RSA automatique de tous les mots de passe de la base SQLite.
- B. L'interdiction absolue pour tout utilisateur de modifier un dashboard existant.
- C. Le RBAC (Role-Based Access Control) pour des permissions fines sur des ressources individuelles. ✅
- D. La suppression du rôle Admin au profit d'un compte unique root.

**Réponse : C** — C. Le RBAC (Role-Based Access Control) pour des permissions fines sur des ressources individuelles.  
Explication : Enterprise et Cloud ajoutent le RBAC pour restreindre l'accès à des dossiers ou des sources précis.

**Grafana Q12.** Quelles sont les trois grandes catégories de plugins reconnues par Grafana ?

- A. Data source plugins, Panel plugins, App plugins ✅
- B. SQL plugins, NoSQL plugins, Cloud plugins
- C. System plugins, User plugins, Network plugins
- D. Frontend plugins, Backend plugins, API plugins

**Réponse : A** — A. Data source plugins, Panel plugins, App plugins  
Explication : Sources de données, panneaux (nouveaux graphiques) et applications packagées.

**Grafana Q13.** Pour un déploiement Grafana de palier « Small » (< 25 utilisateurs concurrents, < 100 règles d'alerte), quelles sont les ressources matérielles recommandées ?

- A. 16 cœurs CPU et 64 Go de mémoire vive.
- B. 0,5 cœur CPU et 512 Mo de mémoire vive uniquement.
- C. Minimum 2 cœurs CPU et 2 à 4 Go de mémoire vive. ✅
- D. 8 cœurs CPU et 16 Go de mémoire vive.

**Réponse : C** — C. Minimum 2 cœurs CPU et 2 à 4 Go de mémoire vive.  
Explication : Le palier Small recommandé démarre à 2 cœurs et 2 à 4 Go de RAM.

**Grafana Q14.** Quels sont les identifiants de connexion initiaux par défaut après une première installation fraîche de Grafana via systemd ?

- A. admin / admin ✅
- B. root / root
- C. grafana / grafana123
- D. Aucun mot de passe requis (accès libre anonyme).

**Réponse : A** — A. admin / admin  
Explication : admin / admin au premier démarrage, avec changement de mot de passe obligatoire.

**Grafana Q15.** Pourquoi est-il indispensable de monter un volume (comme grafana-storage) sur /var/lib/grafana lors d'un déploiement avec Docker ?

- A. Pour permettre à Grafana d'accéder au port 3000 de l'hôte Linux.
- B. Pour conserver la base SQLite de Grafana et les configurations, qui sinon disparaîtraient à l'arrêt du conteneur. ✅
- C. Pour accélérer le téléchargement de l'image Docker grafana/grafana-enterprise.
- D. Pour activer obligatoirement le support de l'édition Enterprise avec licence payante.

**Réponse : B** — B. Pour conserver la base SQLite de Grafana et les configurations, qui sinon disparaîtraient à l'arrêt du conteneur.  
Explication : Un conteneur est éphémère : sans volume sur /var/lib/grafana, tableaux de bord et utilisateurs disparaissent.

**Grafana Q16.** Quel préfixe portent les métriques générées par Windows Exporter sur un poste Windows ?

- A. win_
- B. microsoft_
- C. windows_ ✅
- D. nt_

**Réponse : C** — C. windows_  
Explication : Windows Exporter expose ses métriques sur le port 9182 avec le préfixe windows_.

**Grafana Q17.** Quelle expression PromQL permet de calculer le pourcentage d'utilisation du CPU à partir du temps d'inactivité (mode="idle") sur 5 minutes ?

- A. 100 - (avg(rate(node_cpu_seconds_total{mode="idle"}[5m])) * 100) ✅
- B. sum(node_memory_MemTotal_bytes) / 1024
- C. rate(node_network_receive_bytes_total[1h])
- D. up{job="node_exporter"} == 1

**Réponse : A** — A. 100 - (avg(rate(node_cpu_seconds_total{mode="idle"}[5m])) * 100)  
Explication : On calcule le pourcentage moyen de temps idle sur 5 minutes et on le retranche de 100 %.

**Grafana Q18.** Pourquoi Node Exporter doit-il impérativement partager le réseau et les processus de l'hôte lorsqu'il est exécuté via Docker Compose ?

- A. Pour réduire la consommation de mémoire RAM du conteneur Prometheus.
- B. Sinon il mesurerait les métriques isolées du conteneur lui-même et non celles de la machine hôte. ✅
- C. Parce que Node Exporter ne sait pas communiquer via TCP/IP standard.
- D. Pour contourner obligatoirement le pare-feu Windows Defender.

**Réponse : B** — B. Sinon il mesurerait les métriques isolées du conteneur lui-même et non celles de la machine hôte.  
Explication : Il doit voir les espaces de noms de l'hôte pour mesurer les interfaces et processus réels du serveur.

**Grafana Q19.** Laquelle des propositions suivantes désigne une data source « spéciale » intégrée à Grafana pour les tests ou la combinaison de flux ?

- A. SupervisionSQL
- B. TestData (ou Mixed, ou Dashboard) ✅
- C. SuperNode
- D. OmniLog

**Réponse : B** — B. TestData (ou Mixed, ou Dashboard)  
Explication : Les sources spéciales sont TestData (données simulées), Mixed (plusieurs sources) et Dashboard (résultat d'un autre panneau).

**Grafana Q20.** Pourquoi privilégie-t-on souvent une installation locale de Grafana (sur VM ou conteneur) plutôt que Grafana Cloud dans des environnements sensibles ou industriels ?

- A. Pour des raisons de souveraineté des données, de confidentialité et pour ne pas exposer la topologie interne. ✅
- B. Parce que Grafana Cloud ne supporte absolument pas Prometheus comme source de données.
- C. Parce que l'installation locale est le seul moyen technique d'afficher des graphiques en couleur.
- D. Parce que les navigateurs web récents bloquent l'accès aux interfaces hébergées sur le cloud.

**Réponse : A** — A. Pour des raisons de souveraineté des données, de confidentialité et pour ne pas exposer la topologie interne.  
Explication : Métriques et logs révèlent IP, noms d'hôtes et failles : l'hébergement local évite de les exposer.


## Netdata

Corrigé : corrigé des étudiants (tableau récapitulatif dans le QCM)

**Netdata Q1.** Quel est l'intervalle de collecte de métriques par défaut offert par Netdata pour observer les variations système en temps réel ?

- A. 10 à 60 secondes
- B. 1 seconde ✅
- C. 5 minutes
- D. 30 secondes

**Réponse : B** — B. 1 seconde  
Explication : Netdata collecte par défaut toutes les secondes, d'où sa supervision « temps réel ».

**Netdata Q2.** En quel langage le démon principal de Netdata Agent est-il programmé et optimisé afin de garantir des performances maximales avec une empreinte ressource minimale ?

- A. Go
- B. Python
- C. Rust
- D. C ✅

**Réponse : D** — D. C  
Explication : Le démon principal de l'agent Netdata est écrit en C.

**Netdata Q3.** Qui a fondé le projet Netdata en 2013 à la suite de pannes de transactions dans son entreprise fintech ?

- A. Linus Torvalds
- B. Costa Tsaousis ✅
- C. Thomas Djotio Ndié
- D. Martin Casado

**Réponse : B** — B. Costa Tsaousis  
Explication : Netdata a été fondé par Costa Tsaousis en 2013.

**Netdata Q4.** Quelle est l'architecture adoptée par Netdata, où les métriques sont collectées, indexées et évaluées localement à la source sans point unique de défaillance (No SPOF) ?

- A. Centralisée monolithique
- B. Client-Serveur traditionnel à base SQL
- C. Edge-Native distribuée ✅
- D. Peer-to-Peer non hiérarchisée

**Réponse : C** — C. Edge-Native distribuée  
Explication : Architecture edge-native distribuée : chaque agent traite ses métriques localement, sans point unique de défaillance.

**Netdata Q5.** Dans l'architecture distribuée de Netdata, quel est le rôle attribué à un nœud « Parent » ?

- A. Collecter les métriques et les expédier obligatoirement vers un compte Datadog
- B. Recevoir, centraliser, agréger et stocker les métriques transmises en streaming par les agents enfants (Child) ✅
- C. Reconfigurer dynamiquement le pare-feu du cluster
- D. Compiler le noyau du système d'exploitation à la volée

**Réponse : B** — B. Recevoir, centraliser, agréger et stocker les métriques transmises en streaming par les agents enfants (Child)  
Explication : Le Parent reçoit, centralise, agrège et stocke les métriques envoyées en streaming par les Child.

**Netdata Q6.** Quel moteur interne de séries temporelles Netdata utilise-t-il pour stocker les métriques à plusieurs niveaux de résolution ?

- A. SQLite
- B. InnoDB
- C. dbengine ✅
- D. RocksDB

**Réponse : C** — C. dbengine  
Explication : dbengine est le moteur de séries temporelles de Netdata, avec plusieurs niveaux de résolution.

**Netdata Q7.** Quel est le numéro de port d'écoute réseau par défaut du tableau de bord Web interactif de Netdata ?

- A. 8080
- B. 3000
- C. 9090
- D. 19999 ✅

**Réponse : D** — D. 19999  
Explication : Le tableau de bord de Netdata est servi par défaut sur le port 19999.

**Netdata Q8.** Quel protocole permet d'interroger Netdata en langage naturel et de connecter des assistants IA externes (ex. Claude, Cursor, VS Code) ?

- A. SNMP
- B. MCP (Model Context Protocol) ✅
- C. gRPC
- D. NetFlow

**Réponse : B** — B. MCP (Model Context Protocol)  
Explication : Netdata expose un serveur MCP pour les assistants IA.

**Netdata Q9.** Dans le pipeline interne modulaire en 9 étapes exécuté par l'Agent, quelle étape suit immédiatement l'étape « Collect » ?

- A. Store ✅
- B. Learn
- C. Stream
- D. Check

**Réponse : A** — A. Store  
Explication : Après la collecte (Collect), l'agent stocke les métriques (Store).

**Netdata Q10.** Quel script universel d'installation est officiellement recommandé par le projet Netdata pour déployer l'agent sous Linux ?

- A. netdata-installer.bin
- B. setup.py
- C. kickstart.sh ✅
- D. install-agent.sh

**Réponse : C** — C. kickstart.sh  
Explication : kickstart.sh est le script d'installation recommandé.

**Netdata Q11.** Dans quel répertoire système sont placés les fichiers de configuration des alertes et alarmes personnalisées ?

- A. /var/log/netdata/alerts/
- B. /etc/netdata/health.d/ ✅
- C. /opt/netdata/rules/
- D. /usr/share/netdata/config/

**Réponse : B** — B. /etc/netdata/health.d/  
Explication : Les alarmes personnalisées se placent dans /etc/netdata/health.d/.

**Netdata Q12.** Quelle commande en ligne de commande permet de recharger la configuration des alertes sans devoir redémarrer le démon Netdata ?

- A. sudo systemctl restart netdata
- B. sudo netdata reload
- C. sudo netdatacli reload-health ✅
- D. sudo killall -HUP netdata

**Réponse : C** — C. sudo netdatacli reload-health  
Explication : netdatacli reload-health recharge la configuration des alertes sans redémarrer le démon.

**Netdata Q13.** Dans la définition d'une alarme Netdata, à quoi sert le paramètre « delay » (exemple : delay: up 30s down 5m) ?

- A. À différer l'arrêt de la machine virtuelle
- B. À introduire un effet d'hystérésis pour éviter les déclenchements d'alertes intempestifs ou intermittents ✅
- C. À brider temporairement l'utilisation du processeur
- D. À synchroniser l'horloge système avec un serveur NTP

**Réponse : B** — B. À introduire un effet d'hystérésis pour éviter les déclenchements d'alertes intempestifs ou intermittents  
Explication : delay retarde le passage en alerte ou le retour à la normale : c'est une hystérésis contre les alertes qui clignotent.

**Netdata Q14.** Quel type d'identifiant unique est requis pour sécuriser et autoriser le flux de streaming entre un Child et un Parent ?

- A. Un certificat SSL auto-signé
- B. Une empreinte SHA-256
- C. Un identifiant UUID (généré via uuidgen) ✅
- D. Une clé publique RSA 4096 bits

**Réponse : C** — C. Un identifiant UUID (généré via uuidgen)  
Explication : Le streaming Child → Parent est autorisé par une clé API de type UUID, générée avec uuidgen.

**Netdata Q15.** Quel outil Linux a été employé lors de la simulation pratique pour saturer le CPU et faire passer l'alarme aux états WARNING puis CRITICAL ?

- A. htop
- B. stress-ng ✅
- C. ping -f
- D. dd if=/dev/urandom

**Réponse : B** — B. stress-ng  
Explication : stress-ng a servi à saturer le CPU pendant la démonstration.

**Netdata Q16.** Quel rôle précis joue la plateforme SaaS Netdata Cloud vis-à-vis des métriques brutes des infrastructures surveillées ?

- A. Elle stocke l'ensemble des données brutes sur des disques distants propriétaires
- B. Elle agit comme un courtier d'affichage unifié sans rapatrier ni stocker les échantillons de métriques brutes ✅
- C. Elle remplace complètement l'installation d'agents sur les serveurs
- D. Elle convertit les métriques en requêtes SQL relationnelles

**Réponse : B** — B. Elle agit comme un courtier d'affichage unifié sans rapatrier ni stocker les échantillons de métriques brutes  
Explication : Netdata Cloud affiche de façon unifiée mais ne stocke pas les échantillons bruts, qui restent sur les agents.

**Netdata Q17.** Sur quel système d'exploitation le périmètre de supervision matérielle, noyau (kernel) et conteneurs est-il le plus complet ?

- A. Windows Server
- B. macOS
- C. FreeBSD
- D. Linux ✅

**Réponse : D** — D. Linux  
Explication : C'est sous Linux que la supervision matérielle, noyau et conteneurs est la plus complète.

**Netdata Q18.** Comment est encadré l'usage des fonctionnalités d'investigation avancées de Netdata AI (telles qu'Insights) dans Netdata Cloud ?

- A. Par un système de crédits (avec un quota initial de 10 crédits gratuits accordé aux espaces éligibles) ✅
- B. Par un abonnement matériel forfaitaire mensuel obligatoire
- C. Sans aucune restriction ni limite de requêtes pour tous les comptes
- D. Par un calcul basé sur le nombre de sockets CPU surveillés

**Réponse : A** — A. Par un système de crédits (avec un quota initial de 10 crédits gratuits accordé aux espaces éligibles)  
Explication : Les fonctions IA avancées fonctionnent avec des crédits (10 crédits gratuits au départ pour les espaces éligibles).

**Netdata Q19.** D'après l'analyse comparative de l'état de l'art, quel goulot d'étranglement majeur rencontre Zabbix lors d'une surveillance haute fréquence à la seconde ?

- A. L'absence complète de support SNMP
- B. L'effondrement de sa base de données relationnelle centrale sous l'avalanche d'écritures (E/S disques) ✅
- C. Une incompatibilité totale avec les distributions Linux récentes
- D. L'impossibilité d'émettre des notifications par e-mail

**Réponse : B** — B. L'effondrement de sa base de données relationnelle centrale sous l'avalanche d'écritures (E/S disques)  
Explication : À la seconde, la base relationnelle centrale de Zabbix sature en écritures disque.

**Netdata Q20.** Quelle caractéristique fait partie des limites et points de vigilance soulignés dans le document d'étude ?

- A. L'agent refuse de collecter les données de mémoire vive
- B. Si l'agent reste open source, Netdata Cloud et certaines composantes d'IA sont sous licence fermée (propriétaire) ✅
- C. Netdata ne prend en charge aucun conteneur Docker ou Kubernetes
- D. L'outil nécessite obligatoirement une connexion Internet permanente pour surveiller un hôte local

**Réponse : B** — B. Si l'agent reste open source, Netdata Cloud et certaines composantes d'IA sont sous licence fermée (propriétaire)  
Explication : L'agent est open source, mais Netdata Cloud et certaines composantes IA sont propriétaires.


## Munin

Corrigé : corrigé des étudiants (réponses en rouge dans qcm.tex)

**Munin Q1.** Munin est un outil de supervision :

- A. Propriétaire et payant
- B. Open source ✅
- C. Uniquement disponible sous Windows
- D. Fermé et non modifiable

**Réponse : B** — B. Open source  
Explication : Munin est un outil de supervision open source.

**Munin Q2.** Quelle est la particularité du nom « Munin » ?

- A. C'est un acronyme technique
- B. C'est le nom d'un dieu grec
- C. C'est le nom d'un corbeau d'Odin dans la mythologie nordique ✅
- D. C'est le nom de son créateur

**Réponse : C** — C. C'est le nom d'un corbeau d'Odin dans la mythologie nordique  
Explication : Munin est l'un des deux corbeaux d'Odin (avec Hugin) dans la mythologie nordique.

**Munin Q3.** Le nom « Munin » signifie en vieux norrois :

- A. Pensée
- B. Mémoire ✅
- C. Rapidité
- D. Lumière

**Réponse : B** — B. Mémoire  
Explication : Munin signifie « mémoire » ; Hugin signifie « pensée ».

**Munin Q4.** En quelle année le projet Munin a-t-il été créé sous le nom LRRD ?

- A. 1998
- B. 2002 ✅
- C. 2012
- D. 2020

**Réponse : B** — B. 2002  
Explication : Le projet a été créé en 2002 sous le nom LRRD.

**Munin Q5.** Munin repose sur une architecture de type :

- A. Pair à pair
- B. Maître / nœud ✅
- C. Client / serveur web uniquement
- D. Cloud uniquement

**Réponse : B** — B. Maître / nœud  
Explication : Un maître (munin master) interroge des nœuds (munin-node) installés sur les machines supervisées.

**Munin Q6.** Quel port TCP utilise par défaut munin-node ?

- A. 80
- B. 443
- C. 4949 ✅
- D. 8080

**Réponse : C** — C. 4949  
Explication : munin-node écoute par défaut sur le port TCP 4949.

**Munin Q7.** À quelle fréquence Munin collecte-t-il les données par défaut ?

- A. Toutes les secondes
- B. Toutes les 5 minutes ✅
- C. Toutes les heures
- D. Une fois par jour

**Réponse : B** — B. Toutes les 5 minutes  
Explication : Le maître interroge les nœuds toutes les 5 minutes par défaut : pas de temps réel.

**Munin Q8.** Quel outil Munin utilise-t-il pour stocker les données historiques ?

- A. MySQL
- B. PostgreSQL
- C. RRDtool ✅
- D. MongoDB

**Réponse : C** — C. RRDtool  
Explication : Munin stocke ses mesures dans des bases RRD gérées par RRDtool.

**Munin Q9.** Une base RRD :

- A. Grossit indéfiniment avec le temps
- B. A une taille fixe et remplace les anciennes valeurs par les nouvelles ✅
- C. Ne peut stocker qu'une seule valeur
- D. Est un simple fichier texte

**Réponse : B** — B. A une taille fixe et remplace les anciennes valeurs par les nouvelles  
Explication : Une base RRD (Round Robin Database) a une taille fixe : les anciennes valeurs sont écrasées ou consolidées.

**Munin Q10.** Combien de graphiques différents Munin propose-t-il pour chaque mesure ?

- A. Un seul
- B. Deux
- C. Quatre ✅
- D. Dix

**Réponse : C** — C. Quatre  
Explication : Quatre graphiques par mesure : jour, semaine, mois et année.

**Munin Q11.** Parmi ces propositions, quel type de mesure existe dans Munin ?

- A. GAUGE
- B. COUNTER
- C. DERIVE
- D. Toutes ces réponses ✅

**Réponse : D** — D. Toutes ces réponses  
Explication : Les plugins déclarent le type de donnée : GAUGE, COUNTER, DERIVE (et ABSOLUTE).

**Munin Q12.** Quels sont les deux appels fondamentaux d'un plugin Munin ?

- A. config et fetch ✅
- B. start et stop
- C. open et close
- D. read et write

**Réponse : A** — A. config et fetch  
Explication : config décrit le graphique (titres, champs, type) ; fetch renvoie les valeurs mesurées.

**Munin Q13.** Dans quel répertoire se trouvent les liens symboliques des plugins actifs ?

- A. /usr/share/munin/plugins/
- B. /etc/munin/plugins/ ✅
- C. /var/lib/munin/
- D. /var/log/munin/

**Réponse : B** — B. /etc/munin/plugins/  
Explication : Les plugins disponibles sont dans /usr/share/munin/plugins/ ; ceux qui sont actifs sont des liens dans /etc/munin/plugins/.

**Munin Q14.** Comment se nomme le programme qui compare les valeurs aux seuils d'alerte ?

- A. munin-graph
- B. munin-html
- C. munin-limits ✅
- D. munin-update

**Réponse : C** — C. munin-limits  
Explication : munin-limits compare les valeurs aux seuils warning et critical.

**Munin Q15.** Quels sont les deux niveaux d'alerte dans Munin ?

- A. Low et High
- B. Warning et Critical ✅
- C. Info et Error
- D. OK et KO

**Réponse : B** — B. Warning et Critical  
Explication : Munin distingue deux seuils : warning (avertissement) et critical (critique).

**Munin Q16.** Quel serveur web est le plus simple à intégrer avec Munin sous Ubuntu selon le rapport ?

- A. Nginx
- B. Apache2 ✅
- C. IIS
- D. Lighttpd

**Réponse : B** — B. Apache2  
Explication : Selon le rapport, Apache2 est le plus simple à intégrer avec Munin sous Ubuntu.

**Munin Q17.** Par défaut, les échanges entre le maître et les nœuds sont :

- A. Chiffrés avec TLS
- B. En texte brut, non authentifiés et non chiffrés ✅
- C. Protégés par mot de passe
- D. Inaccessibles sans VPN

**Réponse : B** — B. En texte brut, non authentifiés et non chiffrés  
Explication : Par défaut, le protocole entre maître et nœuds est en clair, sans authentification ni chiffrement.

**Munin Q18.** Quel mécanisme permet de sécuriser les échanges entre le maître et les nœuds ?

- A. Un mot de passe partagé
- B. Le chiffrement TLS/SSL ✅
- C. Une clé USB
- D. Un fichier texte

**Réponse : B** — B. Le chiffrement TLS/SSL  
Explication : On sécurise ces échanges avec TLS/SSL.

**Munin Q19.** Quelles sont les limites de Munin ?

- A. Pas de supervision en temps réel (cycle de 5 minutes)
- B. Passage à l'échelle limité
- C. Moteur d'alerte rudimentaire
- D. Toutes ces réponses ✅

**Réponse : D** — D. Toutes ces réponses  
Explication : Le rapport cite ces trois limites : cycle de 5 minutes, passage à l'échelle limité, alertes rudimentaires.

**Munin Q20.** Dans quel cas Munin est-il le plus adapté ?

- A. Infrastructures critiques nécessitant du temps réel à la seconde
- B. Petites et moyennes infrastructures et analyse de tendances ✅
- C. Environnements cloud avec des conteneurs éphémères
- D. Infrastructures de milliers de nœuds

**Réponse : B** — B. Petites et moyennes infrastructures et analyse de tendances  
Explication : Munin convient aux petites et moyennes infrastructures et à l'analyse de tendances dans le temps.


## PRTG

Corrigé : corrigé des étudiants (fin du QCM)

**PRTG Q1.** Que signifie l'acronyme PRTG ?

- A. Protocol Routing Traffic Gateway
- B. Paessler Router Traffic Grapher ✅
- C. Paessler Remote Telemetry Gateway
- D. Performance Reporting & Traffic Grapher

**Réponse : B** — B. Paessler Router Traffic Grapher  
Explication : Le nom rend hommage à MRTG (Multi Router Traffic Grapher).

**PRTG Q2.** Quel éditeur publie PRTG, et dans quelle ville est-il établi ?

- A. Zabbix LLC, à Riga
- B. Paessler, à Munich
- C. Paessler, à Nuremberg ✅
- D. SolarWinds, à Austin

**Réponse : C** — C. Paessler, à Nuremberg  
Explication : PRTG est édité par Paessler, société de Nuremberg (Allemagne) fondée par Dirk Paessler.

**PRTG Q3.** Quand la version 1.0 de PRTG a-t-elle été publiée ?

- A. En 1995
- B. Le 29 mai 2003 ✅
- C. À l'été 2008
- D. En 2017

**Réponse : B** — B. Le 29 mai 2003  
Explication : PRTG 1.0 est sorti le 29 mai 2003. 1995 est l'année de MRTG.

**PRTG Q4.** Sur quel système d'exploitation le serveur central (core server) de PRTG s'exécute-t-il ?

- A. Linux uniquement
- B. Windows uniquement ✅
- C. Windows, Linux ou macOS au choix
- D. Dans un conteneur Docker uniquement

**Réponse : B** — B. Windows uniquement  
Explication : Le cœur de PRTG est un service Windows, même pour la sonde multi-plateformes.

**PRTG Q5.** Quel est l'avantage pratique du fait que la connexion entre une sonde distante et le serveur central soit initiée par la sonde (en SSL/TLS) ?

- A. La sonde n'a pas besoin d'ouvrir de port entrant sur son réseau ✅
- B. La sonde peut fonctionner sans configuration
- C. Le trafic SNMP n'a plus besoin d'être chiffré
- D. Le serveur central peut interroger directement les équipements distants

**Réponse : A** — A. La sonde n'a pas besoin d'ouvrir de port entrant sur son réseau  
Explication : Comme la sonde ouvre la connexion, aucun port entrant n'est exposé : facile derrière un pare-feu.

**PRTG Q6.** Que fait une sonde lorsqu'elle perd la connexion avec le serveur central ?

- A. Elle s'arrête jusqu'au rétablissement de la liaison
- B. Elle supprime les mesures en attente
- C. Elle continue à superviser et garde jusqu'à 500 000 mesures en mémoire tampon ✅
- D. Elle transmet ses mesures à une autre sonde

**Réponse : C** — C. Elle continue à superviser et garde jusqu'à 500 000 mesures en mémoire tampon  
Explication : La sonde reste autonome, garde jusqu'à 500 000 mesures et les envoie au retour de la liaison.

**PRTG Q7.** Par quel intermédiaire la sonde multi-plateformes (Linux) transmet-elle ses résultats au serveur central ?

- A. Un serveur de messages NATS ✅
- B. Un serveur Syslog
- C. Des traps SNMP
- D. Un partage de fichiers SMB

**Réponse : A** — A. Un serveur de messages NATS  
Explication : La sonde multi-plateformes passe par un serveur de messages NATS, installé avec PRTG.

**PRTG Q8.** Quel est le bon ordre de la hiérarchie des objets dans PRTG, du haut vers le bas ?

- A. Sonde → Groupe racine → Équipement → Groupe → Canal → Capteur
- B. Groupe racine → Sonde → Groupe → Équipement → Capteur → Canal ✅
- C. Groupe racine → Équipement → Sonde → Capteur → Groupe → Canal
- D. Équipement → Groupe → Sonde → Capteur → Canal → Groupe racine

**Réponse : B** — B. Groupe racine → Sonde → Groupe → Équipement → Capteur → Canal  
Explication : Root Group → Probe → Group → Device → Sensor → Channel. Chaque niveau hérite des réglages du niveau au-dessus.

**PRTG Q9.** Dans PRTG, comment appelle-t-on un flux de données élémentaire à l'intérieur d'un capteur, comme « Traffic In » ou « Traffic Out » ?

- A. Une sonde
- B. Un groupe
- C. Un canal ✅
- D. Un déclencheur

**Réponse : C** — C. Un canal  
Explication : Le canal est la donnée de base stockée, affichée et comparée aux seuils.

**PRTG Q10.** Combien de capteurs l'édition gratuite (Freeware) de PRTG permet-elle de superviser ?

- A. 10 capteurs
- B. 100 capteurs, soit environ 10 équipements ✅
- C. 100 équipements
- D. 500 capteurs

**Réponse : B** — B. 100 capteurs, soit environ 10 équipements  
Explication : La licence se compte en capteurs : 100 capteurs en Freeware, environ 10 équipements.

**PRTG Q11.** Par défaut, quand un capteur passe-t-il à l'état Down (rouge) ?

- A. Dès le premier échec d'une requête
- B. Après un second échec consécutif ✅
- C. Après dix minutes sans réponse
- D. Seulement après une validation manuelle de l'administrateur

**Réponse : B** — B. Après un second échec consécutif  
Explication : Un premier échec met en Warning ; le second échec consécutif passe en Down, pour éviter les fausses alertes.

**PRTG Q12.** De quoi l'état Unusual (orange) a-t-il besoin pour être pertinent ?

- A. D'au moins quatre semaines de données historiques ✅
- B. D'un seuil d'avertissement fixé manuellement
- C. D'une licence Enterprise
- D. D'un capteur de flux NetFlow

**Réponse : A** — A. D'au moins quatre semaines de données historiques  
Explication : Unusual compare la valeur à la moyenne historique du même jour et de la même heure : il faut au moins 4 semaines.

**PRTG Q13.** Un capteur à l'état Paused compte-t-il dans le nombre de capteurs autorisé par la licence ?

- A. Oui, toujours
- B. Non, il ne compte pas ✅
- C. Oui, mais seulement dans l'édition Freeware
- D. Seulement s'il est en pause depuis plus de 30 jours

**Réponse : B** — B. Non, il ne compte pas  
Explication : Un capteur en pause ne collecte rien, n'alerte pas et n'est pas compté dans la licence.

**PRTG Q14.** Dans une dépendance parent/enfant, que se passe-t-il quand le capteur maître (par exemple le Ping d'un routeur) passe à l'état Down ?

- A. Tous les capteurs enfants passent aussi en Down
- B. Les objets enfants sont automatiquement mis en pause (Paused) ✅
- C. Les capteurs enfants sont supprimés
- D. Le routeur est redémarré automatiquement

**Réponse : B** — B. Les objets enfants sont automatiquement mis en pause (Paused)  
Explication : Les enfants sont mis en pause : une seule alerte, celle de la cause. Une pause manuelle du maître ne se propage pas.

**PRTG Q15.** Quel déclencheur le groupe racine porte-t-il par défaut ?

- A. Un SMS dès qu'un capteur passe en Warning
- B. Un e-mail et une notification push si un capteur reste en Down pendant au moins 10 minutes ✅
- C. Un trap SNMP à chaque changement d'état
- D. Aucun déclencheur : tout est à configurer

**Réponse : B** — B. Un e-mail et une notification push si un capteur reste en Down pendant au moins 10 minutes  
Explication : Par défaut, e-mail et notification push si un capteur reste Down au moins 10 minutes ; l'héritage l'applique partout.

**PRTG Q16.** Quelle famille de capteurs a le niveau d'impact « très élevé » sur le serveur ?

- A. Les capteurs Ping
- B. Les capteurs SNMP Traffic
- C. Les capteurs de flux (NetFlow, IPFIX, sFlow, Packet Sniffer) ✅
- D. Les capteurs Port TCP

**Réponse : C** — C. Les capteurs de flux (NetFlow, IPFIX, sFlow, Packet Sniffer)  
Explication : Les capteurs de flux sont les plus gourmands ; SNMP est le protocole le moins coûteux.

**PRTG Q17.** Pour produire des rapports de conformité SLA à valeur contractuelle, que propose Paessler ?

- A. Les rapports natifs, qui suffisent
- B. Le capteur Sensor Factory
- C. L'extension distincte PRTG SLA Reporter ✅
- D. L'application PRTG Desktop

**Réponse : C** — C. L'extension distincte PRTG SLA Reporter  
Explication : Les rapports natifs servent au suivi interne ; PRTG SLA Reporter produit les rapports de conformité.

**PRTG Q18.** Lors de l'expérience de panne, pourquoi le capteur Ping est-il resté vert alors que la machine cible était injoignable ?

- A. La machine cible répondait encore par une autre interface
- B. L'hôte 192.168.56.1 renvoyait un ICMP « Destination Host Unreachable », compté comme une réponse ✅
- C. L'intervalle d'analyse était trop long pour détecter la panne
- D. Le capteur Ping était en pause

**Réponse : B** — B. L'hôte 192.168.56.1 renvoyait un ICMP « Destination Host Unreachable », compté comme une réponse  
Explication : Le message ICMP venait de l'hôte, pas de la cible, mais a été compté comme réponse. Correction : un capteur SNMP comme maître.

**PRTG Q19.** Selon l'analyse FCAPS du rapport, quels domaines PRTG couvre-t-il fortement ?

- A. Configuration et Accounting
- B. Security et Configuration
- C. Fault et Performance ✅
- D. Les cinq domaines de façon égale

**Réponse : C** — C. Fault et Performance  
Explication : PRTG supervise les pannes et les performances (F + P) ; il observe le réseau mais ne le configure pas.

**PRTG Q20.** Quels sont les identifiants par défaut de l'interface web de PRTG, à changer dès la première connexion ?

- A. admin / admin
- B. prtgadmin / prtgadmin ✅
- C. root / paessler
- D. administrator / prtg

**Réponse : B** — B. prtgadmin / prtgadmin  
Explication : prtgadmin / prtgadmin sont publics : à changer tout de suite, et ne jamais exposer l'interface sur Internet.


## Graylog

Corrigé : corrigé des étudiants (dans le QCM)

**Graylog Q1.** Sous quelle licence Graylog Open est-il publié depuis la version 4.0 ?

- A. GPLv3
- B. SSPL ✅
- C. MIT
- D. Apache 2.0

**Réponse : B** — B. SSPL  
Explication : Depuis la version 4.0, Graylog Open est sous licence SSPL ; avant, il était sous GPLv3.

**Graylog Q2.** Quelle édition de Graylog est gratuite et s'installe sur ses propres serveurs ?

- A. Graylog Enterprise
- B. Graylog Cloud
- C. Graylog Security
- D. Graylog Open ✅

**Réponse : D** — D. Graylog Open  
Explication : Graylog Open est l'édition gratuite et auto-hébergée ; les autres sont commerciales.

**Graylog Q3.** Qu'est-ce qui caractérise Graylog Cloud ?

- A. C'est une version gratuite sous licence GPLv3
- B. Graylog est hébergé et maintenu par l'éditeur ✅
- C. C'est un module réservé aux règles Sigma
- D. C'est un outil de sauvegarde de MongoDB

**Réponse : B** — B. Graylog est hébergé et maintenu par l'éditeur  
Explication : Avec Graylog Cloud, il n'y a aucun serveur Graylog à installer ni à gérer soi-même.

**Graylog Q4.** Une alerte se déclenche après plus de cinq « Failed password » en cinq minutes depuis la même IP. De quel cas d'usage s'agit-il ?

- A. Supervision
- B. Dépannage
- C. Sécurité ✅
- D. Conformité

**Réponse : C** — C. Sécurité  
Explication : Ce motif révèle une tentative de force brute, ce qui relève de la sécurité.

**Graylog Q5.** Parmi les trois composants de l'architecture de Graylog, lequel stocke et indexe les messages de logs ?

- A. MongoDB
- B. OpenSearch / Data Node ✅
- C. Graylog Server
- D. Le journal disque (disk journal)

**Réponse : B** — B. OpenSearch / Data Node  
Explication : OpenSearch (ou Data Node, ou Elasticsearch) stocke les messages, les indexe et fait les recherches plein texte. MongoDB ne contient que la configuration.

**Graylog Q6.** Quel est le rôle de MongoDB dans l'architecture de Graylog ?

- A. Stocker l'ensemble des messages de logs
- B. Recevoir les messages envoyés par les équipements
- C. Conserver la configuration et les métadonnées (comptes, rôles, inputs, streams, pipelines, tableaux de bord, alertes) ✅
- D. Exécuter les recherches en texte intégral

**Réponse : C** — C. Conserver la configuration et les métadonnées (comptes, rôles, inputs, streams, pipelines, tableaux de bord, alertes)  
Explication : MongoDB est le « cahier de règles » de Graylog : il ne contient pas les logs. S'il tombe, Graylog ne peut plus lire sa configuration.

**Graylog Q7.** Sur quel port Graylog Server écoute-t-il par défaut pour l'interface web et l'API REST ?

- A. 514
- B. 9000 ✅
- C. 9200
- D. 27017

**Réponse : B** — B. 9000  
Explication : Le port 9000 (TCP) sert l'interface web et l'API REST. 9200 correspond à OpenSearch, 27017 à MongoDB, 514 à Syslog.

**Graylog Q8.** Que change le Data Node, fourni par Graylog à partir de la série 7, par rapport à une installation de la série 5.x ?

- A. Il remplace MongoDB pour le stockage de la configuration
- B. Il remplace l'installation manuelle d'Elasticsearch ou d'OpenSearch et gère automatiquement certificats et cluster ✅
- C. Il supprime le besoin d'un serveur Graylog
- D. Il ajoute un input SNMP natif

**Réponse : B** — B. Il remplace l'installation manuelle d'Elasticsearch ou d'OpenSearch et gère automatiquement certificats et cluster  
Explication : Le Data Node embarque OpenSearch et gère certificats, appartenance au cluster et mises à jour. MongoDB reste séparé.

**Graylog Q9.** Quels ports ne doivent jamais être accessibles depuis le réseau des utilisateurs ni depuis Internet ?

- A. 9000 et 514
- B. 12201 et 5044
- C. 9200, 9300 et 27017 ✅
- D. Aucun, tous les ports doivent être ouverts

**Réponse : C** — C. 9200, 9300 et 27017  
Explication : Les ports d'OpenSearch (9200, 9300) et de MongoDB (27017) sont internes. Seuls 9000 (administrateurs) et les ports des inputs sont ouverts.

**Graylog Q10.** Qu'est-ce qu'un input dans Graylog ?

- A. Un tableau de bord qui affiche le nombre de messages reçus
- B. Le point d'entrée de Graylog, qui écoute sur un port réseau pour recevoir les messages des sources ✅
- C. Une règle qui transforme un message brut en champs structurés
- D. Une notification envoyée à l'administrateur en cas d'anomalie

**Réponse : B** — B. Le point d'entrée de Graylog, qui écoute sur un port réseau pour recevoir les messages des sources  
Explication : Un input est le processus qui écoute sur un port pour recevoir les messages des sources (routeurs, serveurs, pare-feu, applications).

**Graylog Q11.** Quels sont les trois principaux types d'inputs présentés dans l'exposé ?

- A. Syslog, SNMP, FTP
- B. GELF, HTTP, SMTP
- C. Syslog, GELF, Beats ✅
- D. Beats, SSH, Syslog

**Réponse : C** — C. Syslog, GELF, Beats  
Explication : Syslog (port 514 ou 1514), GELF (12201) et Beats (5044). SNMP n'a pas d'input natif dans Graylog.

**Graylog Q12.** À quoi servent les extracteurs et les pipelines ?

- A. À stocker les messages dans OpenSearch
- B. À envoyer des alertes par e-mail ou par webhook
- C. À ouvrir les ports nécessaires sur le serveur
- D. À transformer un message brut en champs structurés exploitables pour la recherche ✅

**Réponse : D** — D. À transformer un message brut en champs structurés exploitables pour la recherche  
Explication : Ils transforment un message brut en champs clé-valeur (ex. interface = Gi0/2, status = down), ce qui rend les recherches précises.

**Graylog Q13.** Qu'est-ce qu'un stream dans Graylog, et dans quel stream arrive un message qui ne correspond à aucune règle ?

- A. Un stream classe et oriente les messages en temps réel selon des critères de filtrage ; sans règle, le message va dans le Default Stream ✅
- B. Un stream est un port d'écoute du serveur ; sans règle, le message est supprimé
- C. Un stream est un tableau de bord ; sans règle, le message va dans le stream « Sécurité »
- D. Un stream transforme le texte brut en champs ; sans règle, le message va dans MongoDB

**Réponse : A** — A. Un stream classe et oriente les messages en temps réel selon des critères de filtrage ; sans règle, le message va dans le Default Stream  
Explication : Un stream classe et oriente les messages en temps réel ; un message routé vers aucun stream va dans le Default Stream.

**Graylog Q14.** Quels sont les trois outils qui permettent d'exploiter les logs une fois stockés ?

- A. Inputs, extracteurs, streams
- B. Recherche textuelle, tableaux de bord, alertes ✅
- C. Pipelines, index sets, rôles
- D. Syslog, GELF, Beats

**Réponse : B** — B. Recherche textuelle, tableaux de bord, alertes  
Explication : Une fois stockés, les messages s'exploitent par la recherche textuelle, les tableaux de bord et les alertes.

**Graylog Q15.** Quel est le setup recommandé pour Graylog en production ?

- A. Graylog Server et Data Node installés sur le même serveur
- B. Graylog Server sur un serveur et le Data Node sur un autre serveur ✅
- C. Graylog Server uniquement, sans Data Node
- D. MongoDB sur le même port que Graylog

**Réponse : B** — B. Graylog Server sur un serveur et le Data Node sur un autre serveur  
Explication : Séparer Graylog Server et Data Node améliore l'isolation, la montée en charge et la maintenance.

**Graylog Q16.** Quel service de gestion de logs est généralement présent sur Debian/Ubuntu ?

- A. Apache
- B. rsyslog ✅
- C. MySQL
- D. Nginx

**Réponse : B** — B. rsyslog  
Explication : rsyslog est le démon syslog qui collecte, écrit et transfère les messages de journalisation.

**Graylog Q17.** Que désigne la configuration kernel.warning dans rsyslog ?

- A. Facilité kernel et sévérité warning ✅
- B. Facilité warning et sévérité kernel
- C. Le nom du serveur et le port
- D. Un type d'authentification

**Réponse : A** — A. Facilité kernel et sévérité warning  
Explication : kernel est la facility (la source : le noyau) et warning la severity (le niveau : avertissement).

**Graylog Q18.** Comment faire écouter Graylog sur un port pour recevoir des logs ?

- A. En modifiant le fichier /etc/hostname
- B. En créant un Input dans Graylog ✅
- C. En installant MongoDB
- D. En redémarrant uniquement le Data Node

**Réponse : B** — B. En créant un Input dans Graylog  
Explication : Un Input définit le protocole, l'adresse d'écoute et le port sur lesquels Graylog accepte les logs.


## gNMIc

Corrigé : corrigé des étudiants (qcm_corrige.pdf)

**gNMIc Q1.** Quelles sont les quatre opérations (procédures) du service gNMI ?

- A. Get, GetNext, GetBulk et Set
- B. Capabilities, Get, Set et Subscribe ✅
- C. get-config, edit-config, commit et notify
- D. Connect, Read, Write et Close

**Réponse : B** — B. Capabilities, Get, Set et Subscribe  
Explication : gNMI est un service gRPC à quatre procédures : Capabilities, Get, Set et Subscribe.

**gNMIc Q2.** Quel groupe a défini le protocole gNMI ?

- A. L'IETF
- B. Le consortium W3C
- C. Le groupe de travail OpenConfig ✅
- D. L'IEEE

**Réponse : C** — C. Le groupe de travail OpenConfig  
Explication : gNMI a été défini par OpenConfig, groupe d'opérateurs mené notamment par Google.

**gNMIc Q3.** Sur quel transport repose gNMI ?

- A. gRPC sur HTTP/2 ✅
- B. UDP, comme SNMP
- C. SSH sur le port 830
- D. HTTP/1.1 avec des requêtes REST

**Réponse : A** — A. gRPC sur HTTP/2  
Explication : gNMI combine gRPC sur HTTP/2 (protégé par TLS), Protocol Buffers et YANG.

**gNMIc Q4.** Quels ports utilise SNMP pour les requêtes et pour les traps ?

- A. TCP 830 et TCP 831
- B. TCP 57400 et TCP 57401
- C. UDP 9090 et UDP 9273
- D. UDP 161 et UDP 162 ✅

**Réponse : D** — D. UDP 161 et UDP 162  
Explication : SNMP utilise UDP : 161 pour les requêtes, 162 pour les traps.

**gNMIc Q5.** Quel format de sérialisation binaire est utilisé pour les messages gRPC de gNMI ?

- A. XML
- B. Protocol Buffers (protobuf) ✅
- C. YAML
- D. ASN.1 BER

**Réponse : B** — B. Protocol Buffers (protobuf)  
Explication : Les messages sont encodés en Protocol Buffers, format binaire de Google décrit par des fichiers .proto.

**gNMIc Q6.** Quel est le rôle du langage YANG ?

- A. Décrire la structure arborescente des données exposées par un équipement ✅
- B. Chiffrer les échanges entre le client et l'équipement
- C. Multiplexer plusieurs flux sur une même connexion TCP
- D. Stocker les séries temporelles collectées

**Réponse : A** — A. Décrire la structure arborescente des données exposées par un équipement  
Explication : YANG (RFC 7950) est un langage de modélisation : quelles données existent, leur type, ce qui est modifiable.

**gNMIc Q7.** Quel type d'appel gRPC est utilisé par l'opération Subscribe ?

- A. Un appel unaire
- B. Un flux client uniquement
- C. Un flux bidirectionnel ✅
- D. Un flux serveur uniquement

**Réponse : C** — C. Un flux bidirectionnel  
Explication : Capabilities, Get et Set sont unaires ; Subscribe est un flux bidirectionnel.

**gNMIc Q8.** Quel sous-mode du mode STREAM est le plus adapté pour suivre l'état d'un lien (actif / inactif) ?

- A. SAMPLE
- B. POLL
- C. ONCE
- D. ON_CHANGE ✅

**Réponse : D** — D. ON_CHANGE  
Explication : ON_CHANGE n'envoie une valeur que lorsqu'elle change : adapté aux états (lien, session BGP).

**gNMIc Q9.** Que signifie le message sync_response dans une session Subscribe ?

- A. Que l'abonnement a été refusé par l'équipement
- B. Que l'état initial complet a été transmis et que la suite sera faite de mises à jour ✅
- C. Que les horloges du client et de l'équipement sont synchronisées
- D. Que le client doit renvoyer sa requête d'abonnement

**Réponse : B** — B. Que l'état initial complet a été transmis et que la suite sera faite de mises à jour  
Explication : Après les valeurs initiales, sync_response indique que l'image est complète ; ensuite viennent les mises à jour.

**gNMIc Q10.** Dans quel ordre la cible doit-elle traiter les opérations d'une même requête Set ?

- A. delete, puis replace, puis update ✅
- B. update, puis replace, puis delete
- C. replace, puis update, puis delete
- D. Dans l'ordre choisi librement par l'équipement

**Réponse : A** — A. delete, puis replace, puis update  
Explication : Ordre imposé : suppressions, remplacements, mises à jour, comme une transaction unique.

**gNMIc Q11.** Quelle est la différence entre update et replace dans une requête Set ?

- A. update crée des éléments, replace ne fait que les supprimer
- B. Il n'y a aucune différence, ce sont deux noms pour la même opération
- C. update fusionne avec l'existant, replace écrase tout le sous-arbre désigné ✅
- D. replace n'est disponible qu'en encodage PROTO

**Réponse : C** — C. update fusionne avec l'existant, replace écrase tout le sous-arbre désigné  
Explication : update ne modifie que les valeurs indiquées ; replace donne au sous-arbre exactement le contenu envoyé.

**gNMIc Q12.** Que fait l'option --skip-verify de gNMIc ?

- A. Elle supprime complètement TLS
- B. Elle désactive l'authentification par nom d'utilisateur et mot de passe
- C. Elle ignore les erreurs de chemin inexistant
- D. Elle conserve le chiffrement TLS mais ne vérifie pas le certificat du serveur ✅

**Réponse : D** — D. Elle conserve le chiffrement TLS mais ne vérifie pas le certificat du serveur  
Explication : --skip-verify garde TLS sans vérifier le certificat (laboratoire) ; c'est --insecure qui supprime TLS.

**gNMIc Q13.** Lorsqu'un même paramètre est défini à plusieurs endroits, quel est l'ordre de priorité dans gNMIc (du plus fort au plus faible) ?

- A. Fichier de configuration, variables d'environnement, ligne de commande
- B. Ligne de commande, variables d'environnement, fichier de configuration ✅
- C. Variables d'environnement, fichier de configuration, ligne de commande
- D. Ligne de commande, fichier de configuration, variables d'environnement

**Réponse : B** — B. Ligne de commande, variables d'environnement, fichier de configuration  
Explication : La ligne de commande l'emporte sur les variables d'environnement, qui l'emportent sur le fichier.

**gNMIc Q14.** Quel préfixe portent les variables d'environnement reconnues par gNMIc ?

- A. GNMIC_ ✅
- B. GNMI_CLIENT_
- C. OPENCONFIG_
- D. CLAB_

**Réponse : A** — A. GNMIC_  
Explication : Par exemple GNMIC_USERNAME, GNMIC_PASSWORD ou GNMIC_SKIP_VERIFY.

**gNMIc Q15.** Dans le laboratoire, la relecture sur les trois commutateurs échoue sans option d'encodage. Quel encodage faut-il préciser pour SR Linux ?

- A. BYTES
- B. JSON
- C. JSON_IETF ✅
- D. XML

**Réponse : C** — C. JSON_IETF  
Explication : gNMIc demande JSON par défaut, que SR Linux refuse (Unimplemented) ; il faut -e json_ietf.

**gNMIc Q16.** Pourquoi le collecteur du laboratoire utilise-t-il l'encodage proto ?

- A. Parce que c'est le seul encodage chiffré
- B. Parce qu'il est plus lisible à l'œil que JSON
- C. Parce qu'il est obligatoire pour le mode ON_CHANGE
- D. Pour que les compteurs restent des nombres, ce qu'attend Prometheus ✅

**Réponse : D** — D. Pour que les compteurs restent des nombres, ce qu'attend Prometheus  
Explication : En JSON_IETF, les compteurs 64 bits sont des chaînes, alors que Prometheus n'accepte que des nombres.

**gNMIc Q17.** Sur une liaison à 10 Gbit/s, en combien de temps environ le compteur SNMP historique de 32 bits des octets reçus déborde-t-il ?

- A. Environ une heure
- B. Moins de quatre secondes ✅
- C. Environ cinq minutes
- D. Il ne déborde jamais

**Réponse : B** — B. Moins de quatre secondes  
Explication : Le compteur repart de zéro vers 4,3 milliards d'octets ; à environ 1,25 milliard d'octets par seconde, il déborde en moins de 4 s.

**gNMIc Q18.** En quelle année Nokia a-t-il fait don de gNMIc au projet OpenConfig ?

- A. 2022 ✅
- B. 2016
- C. 2018
- D. 2024

**Réponse : A** — A. 2022  
Explication : Né chez Nokia vers 2019-2020, gNMIc a été donné à OpenConfig en 2022.

**gNMIc Q19.** En télémétrie dial-out, qui établit la connexion ?

- A. Le collecteur, qui contacte l'équipement
- B. Prometheus, qui contacte gNMIc
- C. L'équipement, qui contacte le collecteur ✅
- D. Grafana, qui contacte l'équipement

**Réponse : C** — C. L'équipement, qui contacte le collecteur  
Explication : En dial-out, l'équipement ouvre la connexion, utile derrière un pare-feu ou un NAT.

**gNMIc Q20.** Comment se comporte un abonnement en mode ONCE ?

- A. La cible envoie les valeurs à chaque relance du client
- B. La cible envoie les valeurs en continu tant que le flux est ouvert
- C. La cible n'envoie une valeur que lorsqu'elle change
- D. La cible envoie les valeurs une seule fois, puis termine le flux ✅

**Réponse : D** — D. La cible envoie les valeurs une seule fois, puis termine le flux  
Explication : ONCE est une extraction ponctuelle ; POLL attend les relances du client, STREAM envoie en continu.


## Snort

Corrigé : déduit du rapport Snort (pas de corrigé fourni)

**Snort Q1.** Dans la triade CIA des objectifs fondamentaux de la sécurité des systèmes d'information, à quoi correspond l'intégrité ?

- A. Garantir que les informations ne sont accessibles qu'aux personnes autorisées.
- B. Préserver l'exactitude et la cohérence des données contre toute modification non autorisée. ✅
- C. Assurer l'accès continu aux services pour les utilisateurs légitimes.
- D. Conserver la trace de toutes les actions réalisées sur le système.

**Réponse : B** — B. Préserver l'exactitude et la cohérence des données contre toute modification non autorisée.  
Explication : Le rapport définit l'intégrité comme la préservation de l'exactitude et de la cohérence des données. A = confidentialité, C = disponibilité.

**Snort Q2.** Selon le vocabulaire du risque, comment définit-on une « vulnérabilité » ?

- A. Un élément ayant de la valeur pour une organisation et nécessitant une protection.
- B. Une action entreprise dans le but de compromettre un système.
- C. Une faiblesse présente dans un système, un logiciel ou une configuration, susceptible d'être exploitée. ✅
- D. Un programme technique permettant de tirer parti d'une faille.

**Réponse : C** — C. Une faiblesse présente dans un système, un logiciel ou une configuration, susceptible d'être exploitée.  
Explication : Vulnérabilité : faiblesse d'un système, logiciel ou équipement susceptible d'être exploitée. A décrit un actif.

**Snort Q3.** Quelle est la différence fondamentale entre un IDS et un IPS ?

- A. L'IDS analyse uniquement les journaux système alors que l'IPS analyse le trafic réseau.
- B. L'IDS fonctionne de manière passive (génération d'alertes) tandis que l'IPS est placé en coupure (actif) et peut bloquer le trafic malveillant. ✅
- C. L'IDS utilise la détection par anomalies tandis que l'IPS utilise uniquement des signatures.
- D. L'IDS fonctionne uniquement sur les réseaux sans fil et l'IPS sur les réseaux filaires.

**Réponse : B** — B. L'IDS fonctionne de manière passive (génération d'alertes) tandis que l'IPS est placé en coupure (actif) et peut bloquer le trafic malveillant.  
Explication : IDS : passif, il alerte. IPS : actif, en coupure, il peut bloquer.

**Snort Q4.** Lors de l'évaluation d'un système de détection, comment qualifie-t-on une situation où une attaque est réellement présente, mais le système ne déclenche aucune alerte ?

- A. Un vrai positif (VP).
- B. Un faux positif (FP).
- C. Un vrai négatif (VN).
- D. Un faux négatif (FN). ✅

**Réponse : D** — D. Un faux négatif (FN).  
Explication : Faux négatif : une attaque présente mais non détectée.

**Snort Q5.** Quel indicateur d'évaluation mesure la proportion des alertes déclenchées qui correspondent effectivement à de vraies attaques ?

- A. Le taux de détection (Recall ou sensibilité).
- B. Le taux de faux positifs.
- C. La précision (Precision). ✅
- D. Le taux de bonne classification (Accuracy).

**Réponse : C** — C. La précision (Precision).  
Explication : Une précision élevée signifie que les alertes produites sont généralement pertinentes.

**Snort Q6.** Quel document de 1980 est généralement considéré comme le point de départ historique de la détection d'intrusion ?

- A. L'article de Martin Roesch présentant Snort à la conférence LISA.
- B. Le rapport de James P. Anderson sur l'exploitation des journaux d'audit. ✅
- C. Le modèle statistique publié par Dorothy Denning pour le projet IDES.
- D. L'analyse technique du ver Morris par le CERT/CC.

**Réponse : B** — B. Le rapport de James P. Anderson sur l'exploitation des journaux d'audit.  
Explication : Le rapport d'Anderson de 1980, pour l'armée de l'air américaine, est le point de départ historique.

**Snort Q7.** Quelle est la principale limite de la détection par signatures par rapport à la détection par anomalies ?

- A. Elle génère un nombre beaucoup plus élevé de faux positifs sur le trafic normal.
- B. Elle est incapable de détecter des attaques inédites (Zero-Day) dont le motif n'est pas encore enregistré dans sa base. ✅
- C. Elle nécessite un apprentissage statistique long avant de pouvoir fonctionner.
- D. Elle ne peut analyser que les en-têtes IP sans inspecter la charge utile.

**Réponse : B** — B. Elle est incapable de détecter des attaques inédites (Zero-Day) dont le motif n'est pas encore enregistré dans sa base.  
Explication : Snort détecte ce qu'il connaît : une attaque inédite (zero-day) lui échappe.

**Snort Q8.** Sur un réseau moderne relié par un commutateur (switch), pourquoi le simple passage en mode promiscuité de la carte réseau de Snort ne suffit-il pas à voir tout le trafic ?

- A. Parce que le mode promiscuité bloque les trames de diffusion générale (broadcast).
- B. Parce que le commutateur isole les flux entre les ports grâce à sa table d'adresses MAC (CAM table). ✅
- C. Parce que la bibliothèque libpcap ne fonctionne qu'avec des concentrateurs (hubs).
- D. Parce que le mode promiscuité chiffre automatiquement les paquets capturés.

**Réponse : B** — B. Parce que le commutateur isole les flux entre les ports grâce à sa table d'adresses MAC (CAM table).  
Explication : Le switch n'envoie à chaque port que le trafic qui lui est destiné (table CAM) : il faut un port miroir ou un TAP.

**Snort Q9.** Quelle fonctionnalité d'un commutateur administrable permet de dupliquer le trafic d'un port ou d'un VLAN vers la sonde Snort ?

- A. Le port miroir (SPAN – Switched Port Analyzer). ✅
- B. Le protocole STP (Spanning Tree Protocol).
- C. La translation d'adresses réseau (NAT).
- D. Le routage inter-VLAN (Router-on-a-Stick).

**Réponse : A** — A. Le port miroir (SPAN – Switched Port Analyzer).  
Explication : Le port miroir (SPAN chez Cisco) duplique le trafic vers la sonde IDS.

**Snort Q10.** Quel composant interne de Snort a pour rôle de réassembler les fragments IP et les flux TCP, et de normaliser les protocoles applicatifs pour contrer les techniques d'évasion ?

- A. Le décodeur de paquets (Packet Decoder).
- B. Les préprocesseurs (ou Inspecteurs sous Snort 3). ✅
- C. Le moteur de détection (Detection Engine).
- D. Les modules de sortie (Output Plugins).

**Réponse : B** — B. Les préprocesseurs (ou Inspecteurs sous Snort 3).  
Explication : Les préprocesseurs (inspecteurs sous Snort 3) réassemblent et normalisent avant la détection.

**Snort Q11.** Quel algorithme le moteur de détection de Snort utilise-t-il pour rechercher simultanément des centaines de chaînes de caractères dans la charge utile en une seule passe ?

- A. L'algorithme de Dijkstra.
- B. L'algorithme d'Aho-Corasick. ✅
- C. L'algorithme RSA.
- D. L'algorithme de Kruskal.

**Réponse : B** — B. L'algorithme d'Aho-Corasick.  
Explication : Aho-Corasick recherche plusieurs motifs en une seule passe.

**Snort Q12.** Dans l'en-tête d'une règle Snort, que signifie l'opérateur de direction <> ?

- A. Le trafic est analysé uniquement de la source vers la destination.
- B. Le trafic est ignoré par le moteur de détection.
- C. Le trafic est analysé de manière bidirectionnelle (dans les deux sens). ✅
- D. Le paquet doit être rejeté immédiatement sans journalisation.

**Réponse : C** — C. Le trafic est analysé de manière bidirectionnelle (dans les deux sens).  
Explication : <> analyse le trafic dans les deux sens.

**Snort Q13.** Quelle action d'une règle Snort, utilisée en mode IPS, bloque le paquet et tente en plus d'envoyer un signal de fermeture de connexion (TCP RST ou ICMP Unreachable) à l'émetteur ?

- A. drop
- B. sdrop
- C. reject ✅
- D. pass

**Réponse : C** — C. reject  
Explication : reject bloque et envoie un TCP RST (ou ICMP Unreachable en UDP).

**Snort Q14.** Pourquoi Snort utilise-t-il le format binaire Unified2 sur les réseaux à fort trafic ?

- A. Pour chiffrer les journaux d'alertes avec une clé publique avant leur stockage.
- B. Pour écrire très rapidement sur le disque en limitant les entrées/sorties (I/O) et déléguer la mise en forme à un agent tiers (comme Barnyard2 ou Filebeat). ✅
- C. Pour compresser les règles de détection avant de les charger en mémoire vive.
- D. Pour convertir automatiquement les alertes en pages web HTML.

**Réponse : B** — B. Pour écrire très rapidement sur le disque en limitant les entrées/sorties (I/O) et déléguer la mise en forme à un agent tiers (comme Barnyard2 ou Filebeat).  
Explication : Unified2 s'écrit très vite ; un agent tiers (Barnyard2, SIEM) le traduit ensuite.

**Snort Q15.** Quelle est l'une des limites majeures de Snort face à l'évolution du trafic réseau moderne ?

- A. Il ne fonctionne que sous le système d'exploitation Windows.
- B. Il ne peut pas inspecter le contenu (charge utile) du trafic chiffré de bout en bout (HTTPS/TLS) sans équipement de déchiffrement en amont. ✅
- C. Il est incapable d'analyser le protocole UDP.
- D. Il ne permet pas d'écrire des règles personnalisées.

**Réponse : B** — B. Il ne peut pas inspecter le contenu (charge utile) du trafic chiffré de bout en bout (HTTPS/TLS) sans équipement de déchiffrement en amont.  
Explication : Face au trafic chiffré de bout en bout, Snort est aveugle sans déchiffrement en amont.

**Snort Q16.** Quelle est une différence architecturale et de configuration majeure introduite par Snort 3 par rapport à Snort 2.9 ?

- A. Snort 3 est monothread et utilise le fichier snort.conf.
- B. Snort 3 est nativement multi-thread (écrit en C++) et utilise un fichier de configuration en langage Lua (snort.lua). ✅
- C. Snort 3 supprime totalement le support des règles locales personnalisées.
- D. Snort 3 s'installe directement via un simple paquet officiel dans les dépôts par défaut d'Ubuntu sans compilation.

**Réponse : B** — B. Snort 3 est nativement multi-thread (écrit en C++) et utilise un fichier de configuration en langage Lua (snort.lua).  
Explication : Snort 2.9 : C, monothread, snort.conf. Snort 3 : C++, multi-thread, snort.lua.

**Snort Q17.** À partir de quelle valeur l'identifiant unique d'une règle (sid) est-il réservé aux règles locales créées par l'administrateur ?

- A. À partir de 100.
- B. À partir de 1000.
- C. À partir de 100000.
- D. À partir de 1000000. ✅

**Réponse : D** — D. À partir de 1000000.  
Explication : Les sid supérieurs ou égaux à 1 000 000 sont réservés aux règles locales.

**Snort Q18.** Quelle option en ligne de commande permet de vérifier la syntaxe du fichier snort.lua et des règles chargées sans démarrer l'analyse réseau ?

- A. -V
- B. -T ✅
- C. -U
- D. -q

**Réponse : B** — B. -T  
Explication : snort -T -c snort.lua charge la configuration et signale les erreurs sans analyser le réseau.

**Snort Q19.** Dans le laboratoire expérimental sur réseau Wi-Fi avec une seule carte réseau, comment Snort 3 parvient-il à bloquer une connexion HTTP en mode IPS (Scénario 3) ?

- A. En créant un pont réseau matériel (bridge) entre deux cartes Wi-Fi.
- B. Par injection réseau d'un paquet contrefait de réinitialisation TCP (TCP Reset ou RST) via le module active = { } et l'action reject. ✅
- C. En désactivant physiquement la carte réseau de la machine attaquante.
- D. En bloquant les ondes radio du point d'accès Wi-Fi.

**Réponse : B** — B. Par injection réseau d'un paquet contrefait de réinitialisation TCP (TCP Reset ou RST) via le module active = { } et l'action reject.  
Explication : Sur une seule carte Wi-Fi, le mode inline est impossible : le module active injecte un TCP RST.

**Snort Q20.** Lors de la mise en pratique de Snort 3, quel problème l'ajout de l'option -U en ligne de commande permet-il de résoudre ?

- A. Les conflits de binaires entre Snort 2.9 et Snort 3.
- B. L'erreur de bibliothèque partagée libdaq.so.3 introuvable.
- C. Le fichier d'alertes alert_fast.txt restant vide (0 octet) à cause de la mise en mémoire tampon, en forçant le vidage continu sur le disque. ✅
- D. La duplication des identifiants sid dans le fichier local.rules.

**Réponse : C** — C. Le fichier d'alertes alert_fast.txt restant vide (0 octet) à cause de la mise en mémoire tampon, en forçant le vidage continu sur le disque.  
Explication : -U vide le tampon en continu sur le disque, pour voir les alertes en direct.


## Suricata

Corrigé : corrigé des étudiants (dans le QCM et Correction_QCM_Suricata.pdf)

**Suricata Q1.** Pourquoi un pare-feu classique ne suffit-il pas à protéger un serveur web dont le port 80 est ouvert ?

- A. Parce qu'il ne sait pas ouvrir de ports
- B. Parce qu'il ne regarde que les adresses, les ports et l'état des connexions, pas le contenu du trafic autorisé ✅
- C. Parce qu'il ne fonctionne qu'en mode IDS
- D. Parce qu'il chiffre tout le trafic qu'il laisse passer

**Réponse : B** — B. Parce qu'il ne regarde que les adresses, les ports et l'état des connexions, pas le contenu du trafic autorisé  
Explication : Le pare-feu laisse passer toutes les requêtes vers le port 80, même celles qui contiennent une injection SQL.

**Suricata Q2.** Quelle est la différence principale entre un IDS et un IPS ?

- A. L'IDS est commercial, l'IPS est gratuit
- B. L'IDS bloque le trafic, l'IPS se contente d'observer
- C. L'IDS reçoit une copie du trafic et alerte ; l'IPS est en ligne et peut bloquer ✅
- D. Il n'y a aucune différence, ce sont deux noms du même mode

**Réponse : C** — C. L'IDS reçoit une copie du trafic et alerte ; l'IPS est en ligne et peut bloquer  
Explication : IDS : hors du chemin, détecte et alerte. IPS : sur le chemin, détecte et bloque.

**Suricata Q3.** Que se passe-t-il si la sonde Suricata en mode IDS tombe en panne ?

- A. Le réseau continue de fonctionner normalement ✅
- B. Tout le trafic est coupé
- C. Tous les paquets sont détruits
- D. Le pare-feu s'arrête aussi

**Réponse : A** — A. Le réseau continue de fonctionner normalement  
Explication : L'IDS ne reçoit qu'une copie du trafic : sa panne n'interrompt pas le réseau, contrairement à l'IPS.

**Suricata Q4.** Qui maintient Suricata et sous quelle licence est-il publié ?

- A. Cisco, licence MIT
- B. Elastic, licence Apache
- C. Le projet Zeek, licence BSD
- D. L'OISF, licence GPLv2 ✅

**Réponse : D** — D. L'OISF, licence GPLv2  
Explication : Suricata est développé par l'OISF sous licence GPLv2.

**Suricata Q5.** Quel mode de Suricata est expérimental dans la version 8 ?

- A. Le mode IDS
- B. Le mode pare-feu (FW) ✅
- C. Le mode IPS
- D. Le mode NSM

**Réponse : B** — B. Le mode pare-feu (FW)  
Explication : La version 8 introduit un mode pare-feu expérimental, à ne pas utiliser en production.

**Suricata Q6.** Quelle est la politique par défaut du mode pare-feu (FW) ?

- A. Tout accepter et bloquer l'exception
- B. Alerter seulement
- C. Tout bloquer et n'autoriser que ce qui est explicitement permis ✅
- D. Journaliser sans jamais bloquer

**Réponse : C** — C. Tout bloquer et n'autoriser que ce qui est explicitement permis  
Explication : Le mode FW applique la politique inverse de l'IPS : drop par défaut, avec des règles accept explicites.

**Suricata Q7.** En mode IDS, que produit une règle d'action drop ?

- A. Une alerte avec l'action allowed, mais aucun paquet n'est bloqué ✅
- B. Le blocage du paquet
- C. Une réinitialisation TCP envoyée à l'attaquant
- D. Rien, la règle est désactivée

**Réponse : A** — A. Une alerte avec l'action allowed, mais aucun paquet n'est bloqué  
Explication : En mode passif, rien n'est bloqué : l'alerte apparaît avec l'action allowed.

**Suricata Q8.** En mode IPS avec NFQUEUE, pour protéger la machine sur laquelle Suricata tourne, quelles chaînes iptables doit-on mettre en file ?

- A. FORWARD uniquement
- B. INPUT uniquement
- C. PREROUTING uniquement
- D. INPUT et OUTPUT ✅

**Réponse : D** — D. INPUT et OUTPUT  
Explication : Il faut mettre en file les deux sens du trafic local (INPUT et OUTPUT). FORWARD sert à protéger des machines derrière une passerelle.

**Suricata Q9.** Que produit Suricata en mode NSM, même sans aucune règle d'alerte ?

- A. Des blocages automatiques
- B. Des événements de métadonnées dans eve.json (http, dns, tls, flow...) ✅
- C. Uniquement des alertes
- D. Rien du tout

**Réponse : B** — B. Des événements de métadonnées dans eve.json (http, dns, tls, flow...)  
Explication : Les analyseurs de protocoles écrivent des événements qui décrivent l'activité réseau.

**Suricata Q10.** Pourquoi Suricata fait-il de la défragmentation IP et du réassemblage TCP avant la détection ?

- A. Pour compresser les journaux
- B. Pour chiffrer le trafic
- C. Pour reconstituer ce que la cible va réellement recevoir et empêcher l'évasion par découpage de l'attaque ✅
- D. Pour accélérer le réseau

**Réponse : C** — C. Pour reconstituer ce que la cible va réellement recevoir et empêcher l'évasion par découpage de l'attaque  
Explication : Sans réassemblage, un attaquant pourrait découper la chaîne recherchée en plusieurs segments.

**Suricata Q11.** Comment Suricata reconnaît-il qu'un trafic est du HTTP sur le port 4444 ?

- A. En analysant le contenu des premiers octets, indépendamment du port ✅
- B. En se fiant uniquement au numéro de port
- C. En interrogeant le serveur DNS
- D. Grâce à une liste de ports déclarée par l'administrateur

**Réponse : A** — A. En analysant le contenu des premiers octets, indépendamment du port  
Explication : Il regarde le contenu, pas le port ; le champ app_proto indique le protocole reconnu.

**Suricata Q12.** Quel fichier contient la journalisation complète au format JSON ?

- A. fast.log
- B. suricata.log
- C. stats.log
- D. eve.json ✅

**Réponse : D** — D. eve.json  
Explication : fast.log n'a qu'une alerte par ligne ; eve.json contient tout et se filtre avec jq.

**Suricata Q13.** À quoi sert le champ flow_id d'un événement EVE ?

- A. À mesurer le débit de la connexion
- B. À identifier la règle déclenchée
- C. À retrouver tous les événements d'une même connexion ✅
- D. À indiquer la sévérité de l'alerte

**Réponse : C** — C. À retrouver tous les événements d'une même connexion  
Explication : Les événements d'une même connexion portent le même flow_id, base de l'enquête.

**Suricata Q14.** Dans une règle, que signifie flow:established,to_server ?

- A. Dans une session non établie, du serveur vers le client
- B. Dans une session déjà établie, du client vers le serveur ✅
- C. Dans toute connexion, dans les deux sens
- D. Le serveur est bloqué

**Réponse : B** — B. Dans une session déjà établie, du client vers le serveur  
Explication : Grâce au suivi d'état : session établie, sens client vers serveur.

**Suricata Q15.** Quel est l'effet de flowbits:set,nom;flowbits:noalert; dans une règle ?

- A. Il pose un drapeau sur le flux sans produire d'alerte, qu'une règle suivante pourra tester ✅
- B. Il supprime la règle du moteur
- C. Il bloque le flux
- D. Il désactive toutes les alertes

**Réponse : A** — A. Il pose un drapeau sur le flux sans produire d'alerte, qu'une règle suivante pourra tester  
Explication : Le drapeau vit le temps du flux ; une seconde règle le teste avec flowbits:isset.

**Suricata Q16.** Par défaut, quel est l'ordre de priorité des actions quand plusieurs règles correspondent au même trafic ?

- A. alert, reject, drop, pass
- B. drop, pass, alert, reject
- C. reject, alert, pass, drop
- D. pass, drop, reject, alert ✅

**Réponse : D** — D. pass, drop, reject, alert  
Explication : pass > drop > reject > alert : une règle pass peut neutraliser une règle de détection.

**Suricata Q17.** Quel est le cycle de vie recommandé pour une nouvelle règle ?

- A. La passer directement en drop pour être efficace
- B. La valider (suricata -T), la tester sur .pcap, la déployer en alert, la régler, puis éventuellement la passer en drop ✅
- C. La déployer en IPS sans test
- D. L'écrire directement dans le fichier suricata.rules téléchargé

**Réponse : B** — B. La valider (suricata -T), la tester sur .pcap, la déployer en alert, la régler, puis éventuellement la passer en drop  
Explication : Une règle écrite à la hâte et passée en drop est la première cause d'incident en IPS.

**Suricata Q18.** Dans le laboratoire, pourquoi Suricata est-il installé sur le serveur M1 ?

- A. Pour économiser du matériel
- B. Parce que Suricata ne fonctionne qu'en mode hôte
- C. Parce que sur un réseau Wi-Fi une machine ne voit que son propre trafic (ni port miroir, ni TAP) ✅
- D. Parce que M1 est la passerelle du réseau

**Réponse : C** — C. Parce que sur un réseau Wi-Fi une machine ne voit que son propre trafic (ni port miroir, ni TAP)  
Explication : La sonde doit être sur la cible pour voir l'attaque.

**Suricata Q19.** Dans la manipulation 3 (IPS) du laboratoire, quel est le résultat observé ?

- A. L'attaque est bloquée (délai dépassé, code 28), l'alerte indique « blocked » et M3 obtient toujours code=200 ✅
- B. L'attaque réussit et l'alerte indique « allowed »
- C. Tout le trafic, y compris celui de M3, est bloqué
- D. Aucune alerte n'est générée

**Réponse : A** — A. L'attaque est bloquée (délai dépassé, code 28), l'alerte indique « blocked » et M3 obtient toujours code=200  
Explication : Le blocage est ciblé : l'attaquant M2 est stoppé, le client légitime M3 n'est pas gêné.

**Suricata Q20.** Selon le rapport, quelle est la vraie protection contre l'injection SQL ?

- A. Passer Suricata en mode IPS
- B. Ajouter une règle sur les mots UNION SELECT
- C. Fermer le port 8080
- D. Corriger le code avec des requêtes paramétrées ✅

**Réponse : D** — D. Corriger le code avec des requêtes paramétrées  
Explication : La règle Suricata est un filet de sécurité contournable ; la correction du code reste la vraie protection.


## RedBorder

Corrigé : corrigé des étudiants (fin du QCM)

**RedBorder Q1.** redBorder est principalement une plateforme de :

- A. sauvegarde de données
- B. détection et réponse réseau (NDR) et supervision ✅
- C. virtualisation de serveurs
- D. gestion de bases de données

**Réponse : B** — B. détection et réponse réseau (NDR) et supervision  
Explication : redBorder est une plateforme NDR (détection et réponse réseau) et de supervision des performances (NPM).

**RedBorder Q2.** Que signifie le sigle « NDR » ?

- A. Network Data Recovery
- B. Network Detection and Response ✅
- C. New Data Report
- D. Node Detection Rule

**Réponse : B** — B. Network Detection and Response  
Explication : NDR = Network Detection and Response.

**RedBorder Q3.** Historiquement, redBorder est issu de quel moteur de détection d'intrusion ?

- A. Suricata
- B. Snort ✅
- C. Zeek
- D. Nagios

**Réponse : B** — B. Snort  
Explication : redBorder est né dans l'écosystème de Snort.

**RedBorder Q4.** Sous quelle licence le code de redBorder (manager, IPS) est-il publié ?

- A. MIT
- B. Propriétaire fermé
- C. AGPL-3.0 ✅
- D. Apache 2.0

**Réponse : C** — C. AGPL-3.0  
Explication : Les dépôts principaux (manager, IPS) sont sous AGPL-3.0.

**RedBorder Q5.** Le modèle « open core » signifie que :

- A. tout est payant
- B. tout est gratuit et sans restriction
- C. un cœur libre coexiste avec des fonctions payantes ✅
- D. le code est fermé mais gratuit

**Réponse : C** — C. un cœur libre coexiste avec des fonctions payantes  
Explication : L'open core associe un cœur libre à des fonctions commerciales payantes.

**RedBorder Q6.** Sur quel système d'exploitation le Manager redBorder a-t-il été installé ?

- A. Ubuntu Server
- B. Windows Server
- C. Rocky Linux 9 ✅
- D. Debian

**Réponse : C** — C. Rocky Linux 9  
Explication : Le Manager a été installé sur Rocky Linux 9 (version 9.8).

**RedBorder Q7.** Quel outil en ligne de commande sert à administrer redBorder ?

- A. redctl
- B. rbcli ✅
- C. systemctl
- D. nmcli

**Réponse : B** — B. rbcli  
Explication : rbcli est l'outil en ligne de commande d'administration de redBorder.

**RedBorder Q8.** Quel outil automatise la configuration des machines dans redBorder ?

- A. Ansible
- B. Chef ✅
- C. Puppet
- D. Terraform

**Réponse : B** — B. Chef  
Explication : redBorder utilise Chef pour automatiser la configuration des nœuds.

**RedBorder Q9.** Quel composant transporte les événements entre les briques de redBorder ?

- A. Apache Druid
- B. Apache Kafka ✅
- C. Chef
- D. nginx

**Réponse : B** — B. Apache Kafka  
Explication : Kafka est le bus de messages qui transporte les événements.

**RedBorder Q10.** À quoi sert Apache Druid dans redBorder ?

- A. au stockage analytique et aux requêtes des tableaux de bord ✅
- B. à l'envoi de courriels
- C. à la capture des paquets
- D. à l'authentification des utilisateurs

**Réponse : A** — A. au stockage analytique et aux requêtes des tableaux de bord  
Explication : Druid est le magasin analytique qui alimente les tableaux de bord.

**RedBorder Q11.** Le sigle CEP signifie :

- A. Central Event Processor
- B. Complex Event Processing ✅
- C. Correlation Engine Platform
- D. Cyber Event Protection

**Réponse : B** — B. Complex Event Processing  
Explication : CEP = Complex Event Processing (traitement d'événements complexes).

**RedBorder Q12.** Le moteur CEP de redBorder repose sur la bibliothèque :

- A. TensorFlow
- B. Siddhi ✅
- C. Snort
- D. Hadoop

**Réponse : B** — B. Siddhi  
Explication : Le CEP de redBorder s'appuie sur la bibliothèque Siddhi (WSO2).

**RedBorder Q13.** Une règle de corrélation sert à :

- A. chiffrer les communications
- B. déclencher une alerte quand un motif apparaît dans un flux d'événements ✅
- C. sauvegarder les journaux
- D. attribuer des adresses IP

**Réponse : B** — B. déclencher une alerte quand un motif apparaît dans un flux d'événements  
Explication : Une règle de corrélation transforme un flux d'événements en alerte quand un motif est reconnu.

**RedBorder Q14.** Quel protocole permet d'interroger à distance l'état d'un équipement réseau ?

- A. HTTP
- B. SMTP
- C. SNMP ✅
- D. FTP

**Réponse : C** — C. SNMP  
Explication : SNMP permet d'interroger à distance l'état d'un équipement.

**RedBorder Q15.** Que signifie le sigle « SNMP » ?

- A. Secure Network Mail Protocol
- B. Simple Network Management Protocol ✅
- C. System Network Monitoring Platform
- D. Standard Node Messaging Protocol

**Réponse : B** — B. Simple Network Management Protocol  
Explication : SNMP = Simple Network Management Protocol.

**RedBorder Q16.** L'OID ssCpuIdle renvoie :

- A. le taux d'utilisation du processeur
- B. le taux d'inactivité du processeur ✅
- C. la mémoire libre
- D. l'espace disque

**Réponse : B** — B. le taux d'inactivité du processeur  
Explication : ssCpuIdle donne le taux d'inactivité ; le collecteur calcule cpu = 100 − idle.

**RedBorder Q17.** Que signifie le sigle « IPS » ?

- A. Internet Protocol Service
- B. Intrusion Prevention System ✅
- C. Information Processing System
- D. Internal Packet Scanner

**Réponse : B** — B. Intrusion Prevention System  
Explication : IPS = Intrusion Prevention System.

**RedBorder Q18.** Pour qu'une sonde redBorder puisse bloquer du trafic, elle doit être :

- A. en écoute passive
- B. placée en coupure (inline) avec le module IPS ✅
- C. installée sur le Manager
- D. configurée en SNMP

**Réponse : B** — B. placée en coupure (inline) avec le module IPS  
Explication : Seule une sonde en coupure, avec le module IPS, peut rejeter le trafic.

**RedBorder Q19.** redBorder peut-il arrêter un processus qui surcharge un serveur surveillé ?

- A. oui, automatiquement
- B. oui, via SNMP
- C. non, son action se limite au niveau réseau ✅
- D. oui, via Druid

**Réponse : C** — C. non, son action se limite au niveau réseau  
Explication : redBorder agit au niveau réseau ; il n'intervient pas sur le système des machines surveillées.

**RedBorder Q20.** Quelle est la différence entre un « capteur » SNMP et une « sonde » réseau ?

- A. aucune, ce sont des synonymes
- B. le capteur capture le trafic, la sonde l'interroge
- C. le capteur est interrogé (lecture), la sonde capture le trafic ✅
- D. le capteur bloque, la sonde détecte

**Réponse : C** — C. le capteur est interrogé (lecture), la sonde capture le trafic  
Explication : Un capteur est interrogé (lecture SNMP) ; une sonde capture le trafic et peut, en coupure, bloquer.


## OpenVAS

Corrigé : corrigé des étudiants (annexe « Corrigé du QCM » du rapport)

**OpenVAS Q1.** Que signifie l'acronyme OpenVAS ?

- A. Open Virtual Access Server
- B. Open Vulnerability Assessment System ✅
- C. Open Virus Analysis Software
- D. Open Vulnerability Attack Simulator

**Réponse : B** — B. Open Vulnerability Assessment System  
Explication : OpenVAS signifie Open Vulnerability Assessment System.

**OpenVAS Q2.** Quels sont les trois principes fondamentaux de la sécurité réseau, connus sous le nom de triade CIA ?

- A. Confidentialité, Intégrité, Disponibilité ✅
- B. Contrôle, Identification, Authentification
- C. Confidentialité, Identification, Accessibilité
- D. Chiffrement, Intégrité, Authenticité

**Réponse : A** — A. Confidentialité, Intégrité, Disponibilité  
Explication : La triade CIA : confidentialité, intégrité, disponibilité.

**OpenVAS Q3.** Quel standard attribue à une vulnérabilité une note de sévérité de 0,0 à 10,0 ?

- A. CVE
- B. CPE
- C. CVSS ✅
- D. NVT

**Réponse : C** — C. CVSS  
Explication : Le CVSS note de 0,0 à 10,0. CVE identifie les failles, CPE les produits, NVT sont les tests.

**OpenVAS Q4.** Sous quel type de licence OpenVAS est-il distribué ?

- A. Licence propriétaire, réservée aux clients de Tenable
- B. Licence commerciale par abonnement annuel
- C. Licence shareware limitée à 30 jours d'essai
- D. Licence libre GPL (open source) ✅

**Réponse : D** — D. Licence libre GPL (open source)  
Explication : OpenVAS est distribué sous licence libre GPL.

**OpenVAS Q5.** De quel logiciel OpenVAS est-il issu (par fork) après la fermeture de son code source en 2005 ?

- A. Nmap
- B. Nessus ✅
- C. Metasploit
- D. Wireshark

**Réponse : B** — B. Nessus  
Explication : En 2005, Tenable ferme le code de Nessus ; OpenVAS naît d'un fork de sa dernière version libre.

**OpenVAS Q6.** Une faille a un score CVSS (version 3) de 7,5. Quel est son niveau de sévérité ?

- A. Faible (Low)
- B. Moyen (Medium)
- C. Élevé (High) ✅
- D. Critique (Critical)

**Réponse : C** — C. Élevé (High)  
Explication : 7,5 est dans la tranche 7,0 à 8,9 : niveau Élevé (High).

**OpenVAS Q7.** Dans l'architecture de GVM, quel est le rôle du composant gvmd ?

- A. Gestionnaire central : il orchestre les tâches, gère les utilisateurs et stocke les rapports ✅
- B. Moteur de scan qui exécute les NVT contre les cibles
- C. Interface web par laquelle l'utilisateur pilote l'outil
- D. Base de données temporaire des données du scan en cours

**Réponse : A** — A. Gestionnaire central : il orchestre les tâches, gère les utilisateurs et stocke les rapports  
Explication : gvmd est le gestionnaire central. Le moteur est ospd-openvas, l'interface web est GSA.

**OpenVAS Q8.** Quel protocole est utilisé entre le gestionnaire gvmd et le scanner ospd-openvas ?

- A. GMP (Greenbone Management Protocol)
- B. SMTP
- C. Rsync
- D. OSP (Open Scanner Protocol) ✅

**Réponse : D** — D. OSP (Open Scanner Protocol)  
Explication : OSP relie le gestionnaire au scanner ; GMP relie l'interface web au gestionnaire.

**OpenVAS Q9.** Quel est l'usage du profil de scan Full and fast ?

- A. Détecter uniquement les hôtes actifs, sans chercher de vulnérabilités
- B. Exécuter une batterie complète de tests conçue pour être « sûre », avec un bon compromis entre couverture et durée ✅
- C. Lister seulement les ports ouverts
- D. Réaliser une analyse exhaustive, plus lente mais plus complète que tous les autres profils

**Réponse : B** — B. Exécuter une batterie complète de tests conçue pour être « sûre », avec un bon compromis entre couverture et durée  
Explication : Full and fast : batterie complète de tests « sûrs ». L'analyse exhaustive est Full and very deep.

**OpenVAS Q10.** Quelle est la différence entre une note (Note) et une correction (Override) dans OpenVAS ?

- A. La note supprime définitivement un résultat, l'override ajoute seulement un commentaire
- B. Les deux modifient la gravité d'un résultat, mais la note est réservée à l'administrateur
- C. La note ajoute un commentaire sans changer la gravité, tandis que l'override peut modifier la gravité (par exemple marquer un faux positif) ✅
- D. La note s'applique aux hôtes, l'override uniquement aux ports

**Réponse : C** — C. La note ajoute un commentaire sans changer la gravité, tandis que l'override peut modifier la gravité (par exemple marquer un faux positif)  
Explication : La note commente ; l'override modifie la gravité (faux positif, abaissement…).

**OpenVAS Q11.** Dans la fenêtre New Task, quelle est la valeur par défaut du paramètre Min QoD, et quel est son effet ?

- A. 50 % : les résultats dont la certitude de détection est inférieure à ce seuil sont affichés en gris
- B. 70 % : un résultat dont la certitude de détection est inférieure à ce seuil n'est pas retenu, ce qui limite les faux positifs ✅
- C. 30 % : seules les détections par simple lecture de bannière sont conservées
- D. 99 % : seuls les résultats confirmés par un test d'exploitation sont affichés

**Réponse : B** — B. 70 % : un résultat dont la certitude de détection est inférieure à ce seuil n'est pas retenu, ce qui limite les faux positifs  
Explication : Min QoD vaut 70 % par défaut ; en dessous, le résultat n'est pas retenu.

**OpenVAS Q12.** Dans la simulation 1 (Apache 2.4.52 obsolète sur la machine analyseur), quelle affirmation est exacte ?

- A. Les deux scans ont détecté le logiciel obsolète, mais le scan non authentifié a été plus rapide
- B. Le scan non authentifié a relevé plus de résultats que le scan authentifié
- C. Le scan authentifié a duré 7 minutes contre 26 minutes pour le scan non authentifié
- D. Le scan authentifié a relevé 299 résultats dont 30 critiques et 83 élevés, alors que le scan non authentifié n'en a relevé aucun critique ni élevé ✅

**Réponse : D** — D. Le scan authentifié a relevé 299 résultats dont 30 critiques et 83 élevés, alors que le scan non authentifié n'en a relevé aucun critique ni élevé  
Explication : Non authentifié : 13 résultats, 7 minutes, Apache non détecté. Authentifié : 299 résultats (30 critiques, 83 élevés), 26 minutes.

**OpenVAS Q13.** Dans la simulation 3, trois machines du réseau ont chacune un compte SSH différent. Comment réaliser un scan authentifié de toutes ces machines ?

- A. Créer des cibles distinctes, chacune avec son propre identifiant, car une cible n'accepte qu'un seul identifiant par type ✅
- B. Associer les trois identifiants SSH à une seule cible, qui les essaiera tour à tour
- C. Utiliser le compte admin d'OpenVAS comme identifiant SSH sur les trois machines
- D. Se contenter du scan non authentifié, car l'authentification est impossible sur un réseau

**Réponse : A** — A. Créer des cibles distinctes, chacune avec son propre identifiant, car une cible n'accepte qu'un seul identifiant par type  
Explication : Une cible n'accepte qu'un seul identifiant par type (SSH, SMB…) : il faut des cibles distinctes.

**OpenVAS Q14.** Un éditeur a décidé de ne pas corriger une vulnérabilité parce que son produit est en fin de vie. Quel type de solution OpenVAS indique-t-il, et que faut-il faire ?

- A. Workaround : désactiver temporairement une fonctionnalité
- B. Mitigation : bloquer le port concerné et ne rien changer d'autre
- C. WillNotFix : la seule solution durable est de migrer vers un produit ou une version supportée ✅
- D. VendorFix : appliquer simplement la mise à jour de l'éditeur

**Réponse : C** — C. WillNotFix : la seule solution durable est de migrer vers un produit ou une version supportée  
Explication : WillNotFix : l'éditeur ne corrigera pas ; la seule solution durable est de migrer.

**OpenVAS Q15.** Selon l'étude comparative citée dans le rapport entre OpenVAS et Nessus, quelle part des CVE n'apparaît que dans OpenVAS ?

- A. 11,72 % ✅
- B. 32,75 %
- C. 44,02 %
- D. 55,98 %

**Réponse : A** — A. 11,72 %  
Explication : 55,98 % communs, 32,75 % seulement dans Nessus, 11,72 % seulement dans OpenVAS.

**OpenVAS Q16.** Sur une installation Linux ou Kali, à quelle adresse accède-t-on à l'interface web GSA ?

- A. https://127.0.0.1:443
- B. http://127.0.0.1:8080
- C. https://127.0.0.1:9392 ✅
- D. ssh://127.0.0.1:22

**Réponse : C** — C. https://127.0.0.1:9392  
Explication : GSA est accessible en HTTPS sur le port 9392.

**OpenVAS Q17.** Parmi les éléments suivants, lequel un scan non authentifié ne peut généralement pas détecter ?

- A. Un paquet logiciel obsolète installé qui n'écoute sur aucun port ✅
- B. Un port ouvert sur la machine cible
- C. Un pare-feu mal configuré
- D. Une version de service affichée dans une bannière

**Réponse : A** — A. Un paquet logiciel obsolète installé qui n'écoute sur aucun port  
Explication : Un scan non authentifié ne voit que ce qui est exposé sur le réseau.

**OpenVAS Q18.** Pourquoi choisit-on le test de disponibilité Consider Alive dans la simulation 3 ?

- A. Pour accélérer le scan authentifié en sautant l'étape SSH
- B. Parce que le protocole ARP ne fonctionne pas sur un réseau Wi-Fi
- C. Pour forcer OpenVAS à utiliser le profil Host Discovery
- D. Parce que le pare-feu de certains appareils bloque le ping par défaut ✅

**Réponse : D** — D. Parce que le pare-feu de certains appareils bloque le ping par défaut  
Explication : Consider Alive permet de scanner une machine même si elle ne répond pas au ping.

**OpenVAS Q19.** Dans l'organisation actuelle de Greenbone, que désigne précisément le nom « OpenVAS » ?

- A. La suite complète, y compris l'interface web et les flux de données
- B. Uniquement le moteur de scan, la suite complète s'appelant GVM ✅
- C. Le gestionnaire central, à la place de gvmd
- D. La société éditrice, à la place de Greenbone Networks

**Réponse : B** — B. Uniquement le moteur de scan, la suite complète s'appelant GVM  
Explication : « OpenVAS » ne désigne plus que le moteur de scan ; la suite s'appelle GVM.

**OpenVAS Q20.** Sur l'installation du rapport (190 429 NVT), quelle classe de gravité est la plus nombreuse ?

- A. High (élevée), avec 73 383 NVT ✅
- B. Medium (moyenne), avec 72 249 NVT
- C. Critical (critique), avec 35 315 NVT
- D. Log (information), avec 5 263 NVT

**Réponse : A** — A. High (élevée), avec 73 383 NVT  
Explication : High : 73 383 NVT (38,5 %), devant Medium (72 249).


## pfSense

Corrigé : déduit du rapport pfSense (pas de corrigé fourni)

**pfSense Q1.** pfSense est :

- A. une application à installer sous Windows
- B. un switch manageable
- C. une distribution basée sur FreeBSD faisant office de pare-feu et de routeur ✅
- D. un antivirus réseau

**Réponse : C** — C. une distribution basée sur FreeBSD faisant office de pare-feu et de routeur  
Explication : pfSense est une distribution libre basée sur FreeBSD qui transforme une machine en pare-feu à états et en routeur.

**pfSense Q2.** Dans « pfSense », les lettres « pf » signifient :

- A. Packet Filter ✅
- B. Port Forwarding
- C. Private Firewall
- D. Public Filter

**Réponse : A** — A. Packet Filter  
Explication : pf = Packet Filter, le moteur de filtrage hérité d'OpenBSD.

**pfSense Q3.** Le moteur de filtrage pf provient à l'origine de :

- A. Linux
- B. Windows Server
- C. macOS
- D. OpenBSD ✅

**Réponse : D** — D. OpenBSD  
Explication : pf vient d'OpenBSD et a été porté sur FreeBSD.

**pfSense Q4.** L'édition libre et gratuite de pfSense s'appelle :

- A. pfSense Plus
- B. pfSense CE ✅
- C. pfSense Pro
- D. pfSense Lite

**Réponse : B** — B. pfSense CE  
Explication : pfSense CE (Community Edition) est l'édition libre ; pfSense Plus est maintenue par Netgate.

**pfSense Q5.** Toute la configuration de pfSense est enregistrée dans le fichier :

- A. config.xml ✅
- B. /etc/pf.conf
- C. settings.ini
- D. rules.json

**Réponse : A** — A. config.xml  
Explication : Toute la configuration tient dans config.xml : le sauvegarder suffit.

**pfSense Q6.** Pour servir de passerelle entre un LAN et Internet, pfSense a besoin au minimum :

- A. d'une seule carte réseau
- B. de deux interfaces réseau (WAN et LAN) ✅
- C. de quatre cartes réseau
- D. d'une carte Wi-Fi

**Réponse : B** — B. de deux interfaces réseau (WAN et LAN)  
Explication : Au moins deux cartes réseau : une pour le WAN, une pour le LAN.

**pfSense Q7.** Sous VMware, une carte réseau Intel émulée apparaît dans pfSense sous le nom :

- A. eth0
- B. wlan0
- C. enp0s3
- D. em0 ✅

**Réponse : D** — D. em0  
Explication : FreeBSD nomme les cartes d'après le pilote : em0, em1 (eth0 et enp0s3 sont des noms Linux).

**pfSense Q8.** Le principe fondamental du pare-feu pfSense est :

- A. tout est autorisé sauf ce qui est interdit
- B. seul le WAN est filtré
- C. seul le trafic web est filtré
- D. tout ce qui n'est pas explicitement autorisé est bloqué ✅

**Réponse : D** — D. tout ce qui n'est pas explicitement autorisé est bloqué  
Explication : Principe fondateur : tout ce qui n'est pas explicitement autorisé est bloqué.

**pfSense Q9.** Un pare-feu à états :

- A. juge chaque paquet indépendamment
- B. mémorise les connexions et autorise automatiquement leur trafic de retour ✅
- C. ne filtre que le protocole UDP
- D. fonctionne sans règles

**Réponse : B** — B. mémorise les connexions et autorise automatiquement leur trafic de retour  
Explication : Il mémorise les connexions dans la table d'états et laisse revenir les réponses automatiquement.

**pfSense Q10.** Avec un pare-feu sans état, autoriser la navigation web nécessite :

- A. une seule règle
- B. aucune règle
- C. une règle pour l'aller et une pour le retour ✅
- D. une règle de NAT

**Réponse : C** — C. une règle pour l'aller et une pour le retour  
Explication : Sans état, il faut une règle pour l'aller et une pour le retour.

**pfSense Q11.** Les règles de l'onglet LAN s'appliquent au trafic :

- A. entrant dans pfSense par l'interface LAN ✅
- B. sortant de pfSense vers le LAN
- C. venant d'Internet
- D. échangé entre deux VLAN uniquement

**Réponse : A** — A. entrant dans pfSense par l'interface LAN  
Explication : Les règles s'appliquent à l'entrée de l'interface : l'onglet LAN filtre le trafic qui vient des machines du LAN.

**pfSense Q12.** Lorsque plusieurs règles correspondent à un paquet, pfSense applique :

- A. la dernière de la liste
- B. la plus restrictive
- C. la première, en lisant de haut en bas ✅
- D. toutes à la fois

**Réponse : C** — C. la première, en lisant de haut en bas  
Explication : Les règles sont lues de haut en bas ; la première qui correspond s'applique, les suivantes sont ignorées.

**pfSense Q13.** Une règle « Block 10.0.10.25 → any » placée sous « Pass LAN net → any » :

- A. bloque bien ce poste
- B. n'a aucun effet sur ce poste ✅
- C. bloque tout le LAN
- D. provoque une erreur de configuration

**Réponse : B** — B. n'a aucun effet sur ce poste  
Explication : La règle Pass placée au-dessus correspond en premier : le blocage n'est jamais atteint. On range du plus précis au plus général.

**pfSense Q14.** Sans aucune règle ajoutée, l'onglet WAN :

- A. autorise tout le trafic
- B. n'existe pas
- C. autorise seulement le web entrant
- D. bloque tout le trafic entrant non sollicité ✅

**Réponse : D** — D. bloque tout le trafic entrant non sollicité  
Explication : À l'installation, le WAN n'a aucune règle d'autorisation : tout le trafic entrant est bloqué.

**pfSense Q15.** La règle « Anti-Lockout » sert à :

- A. bloquer les attaques par force brute
- B. garantir l'accès à l'interface web depuis le LAN ✅
- C. chiffrer le trafic du LAN
- D. limiter le débit

**Réponse : B** — B. garantir l'accès à l'interface web depuis le LAN  
Explication : Elle garantit l'accès à l'interface web depuis le LAN, pour ne pas se bloquer soi-même.

**pfSense Q16.** La différence entre les actions Block et Reject est :

- A. Reject jette le paquet en silence
- B. Block renvoie un message d'erreur
- C. Block jette en silence, Reject répond immédiatement à l'émetteur ✅
- D. il n'y en a aucune

**Réponse : C** — C. Block jette en silence, Reject répond immédiatement à l'émetteur  
Explication : Block jette sans répondre (délai d'attente) ; Reject répond tout de suite (TCP RST ou ICMP).

**pfSense Q17.** Un alias dans pfSense est :

- A. un nom regroupant plusieurs adresses, réseaux ou ports ✅
- B. un compte administrateur
- C. une interface virtuelle
- D. une sauvegarde de la configuration

**Réponse : A** — A. un nom regroupant plusieurs adresses, réseaux ou ports  
Explication : Un alias est un nom qui regroupe adresses, réseaux ou ports, utilisable dans les règles.

**pfSense Q18.** Après l'ajout d'une règle de blocage, un utilisateur continue de regarder sa vidéo. La cause est :

- A. une règle mal écrite
- B. un problème de DNS
- C. un problème de NAT
- D. l'état de sa connexion existait déjà ✅

**Réponse : D** — D. l'état de sa connexion existait déjà  
Explication : Une nouvelle règle n'agit pas sur les connexions déjà ouvertes : il faut supprimer leurs états.

**pfSense Q19.** Pour supprimer uniquement les connexions d'un poste, on utilise :

- A. Reset States
- B. un redémarrage de pfSense
- C. Diagnostics › States, filtre sur son IP, puis Kill States ✅
- D. la suppression de la règle

**Réponse : C** — C. Diagnostics › States, filtre sur son IP, puis Kill States  
Explication : Dans Diagnostics › States, on filtre sur l'IP du poste puis on clique sur Kill States.

**pfSense Q20.** Dans la table d'états, « ESTABLISHED :ESTABLISHED » indique :

- A. une connexion TCP active dans les deux sens ✅
- B. une connexion refusée
- C. une requête UDP sans réponse
- D. une connexion en cours de fermeture

**Réponse : A** — A. une connexion TCP active dans les deux sens  
Explication : Les deux côtés sont établis : connexion TCP active.

**pfSense Q21.** Le NAT sortant consiste à :

- A. rediriger un port vers un serveur interne
- B. remplacer l'adresse privée des postes par l'adresse WAN ✅
- C. chiffrer le trafic sortant
- D. bloquer le trafic sortant

**Réponse : B** — B. remplacer l'adresse privée des postes par l'adresse WAN  
Explication : Quand un poste du LAN sort vers Internet, pfSense remplace son adresse privée par l'adresse du WAN.

**pfSense Q22.** Le PAT permet à plusieurs postes de partager une adresse publique en modifiant aussi :

- A. l'adresse MAC
- B. le TTL
- C. le port source ✅
- D. le numéro de VLAN

**Réponse : C** — C. le port source  
Explication : Comme deux postes peuvent utiliser le même port source, pfSense modifie aussi le port : c'est le PAT.

**pfSense Q23.** Le mode par défaut du NAT sortant dans pfSense est :

- A. Manual
- B. Hybrid
- C. Disabled
- D. Automatic ✅

**Réponse : D** — D. Automatic  
Explication : En mode Automatic (défaut), pfSense crée seul les règles : les réseaux internes sortent avec l'adresse du WAN.

**pfSense Q24.** Une redirection de port (Port Forward) sert à :

- A. publier un serveur interne pour qu'il soit joignable depuis Internet ✅
- B. bloquer un port
- C. donner Internet au LAN
- D. créer un VLAN

**Réponse : A** — A. publier un serveur interne pour qu'il soit joignable depuis Internet  
Explication : La redirection de port publie un serveur interne.

**pfSense Q25.** La règle WAN associée à une redirection de port vise l'adresse privée du serveur parce que :

- A. c'est une erreur de pfSense
- B. le NAT est appliqué avant le filtrage ✅
- C. l'adresse publique change sans cesse
- D. c'est obligatoire en IPv6

**Réponse : B** — B. le NAT est appliqué avant le filtrage  
Explication : Le NAT est appliqué avant le filtrage : la règle WAN doit viser l'adresse privée.

**pfSense Q26.** Laquelle de ces plages est une plage privée (RFC 1918) ?

- A. 8.8.0.0/16
- B. 41.202.0.0/16
- C. 10.0.0.0/8 ✅
- D. 100.0.0.0/8

**Réponse : C** — C. 10.0.0.0/8  
Explication : Les plages privées sont 10.0.0.0/8, 172.16.0.0/12 et 192.168.0.0/16.

**pfSense Q27.** Un VLAN est :

- A. un VPN local
- B. un réseau local logique créé sur un même switch physique ✅
- C. un type de câble
- D. une adresse IP réservée

**Réponse : B** — B. un réseau local logique créé sur un même switch physique  
Explication : Un VLAN est un réseau local logique créé sur un même switch physique.

**pfSense Q28.** La norme qui ajoute une étiquette de VLAN aux trames Ethernet est :

- A. IEEE 802.11
- B. IEEE 802.3af
- C. IEEE 802.1Q ✅
- D. IEEE 802.1X

**Réponse : C** — C. IEEE 802.1Q  
Explication : IEEE 802.1Q ajoute l'étiquette de VLAN. 802.1X est l'authentification par port, 802.11 le Wi-Fi.

**pfSense Q29.** Un port « trunk » d'un switch :

- A. transporte plusieurs VLAN étiquetés sur un seul câble ✅
- B. appartient à un seul VLAN
- C. est toujours désactivé
- D. est réservé au Wi-Fi

**Réponse : A** — A. transporte plusieurs VLAN étiquetés sur un seul câble  
Explication : Le trunk transporte plusieurs VLAN étiquetés ; c'est le lien vers pfSense (router on a stick).

**pfSense Q30.** Les postes d'un VLAN qui vient d'être créé dans pfSense ne joignent rien. La cause la plus probable est :

- A. un switch défectueux
- B. un problème d'IPv6
- C. un serveur DNS en panne
- D. l'onglet de règles de ce VLAN est vide, donc tout est bloqué ✅

**Réponse : D** — D. l'onglet de règles de ce VLAN est vide, donc tout est bloqué  
Explication : Une nouvelle interface a un onglet de règles vide et bloque tout tant qu'aucune règle d'autorisation n'est ajoutée.

**pfSense Q31.** Le résolveur DNS activé par défaut dans pfSense repose sur :

- A. BIND
- B. dnsmasq
- C. Kea
- D. Unbound ✅

**Réponse : D** — D. Unbound  
Explication : Le DNS Resolver, activé par défaut, repose sur Unbound.

**pfSense Q32.** Un « Static Mapping » du serveur DHCP permet :

- A. d'attribuer toujours la même IP à une machine selon son adresse MAC ✅
- B. de bloquer une machine
- C. de changer la passerelle du LAN
- D. de créer un VLAN

**Réponse : A** — A. d'attribuer toujours la même IP à une machine selon son adresse MAC  
Explication : Un bail statique associe une adresse fixe à une adresse MAC.

**pfSense Q33.** Un « Host Override » du DNS Resolver permet :

- A. de bloquer un domaine
- B. de faire pointer un nom choisi vers une adresse interne ✅
- C. de changer le DNS du WAN
- D. de chiffrer les requêtes DNS

**Réponse : B** — B. de faire pointer un nom choisi vers une adresse interne  
Explication : Un Host Override fait pointer un nom choisi par l'administrateur vers une adresse.

**pfSense Q34.** Le VPN le plus utilisé pour l'accès distant, sur le port UDP 1194 par défaut, est :

- A. IPsec
- B. WireGuard
- C. OpenVPN ✅
- D. PPTP

**Réponse : C** — C. OpenVPN  
Explication : OpenVPN sert à l'accès distant, sur UDP 1194 par défaut.

**pfSense Q35.** Un portail captif :

- A. cache le trafic web
- B. est un type de VPN
- C. bloque tout le WAN
- D. impose une page d'authentification avant l'accès à Internet ✅

**Réponse : D** — D. impose une page d'authentification avant l'accès à Internet  
Explication : Il intercepte la première requête web d'un utilisateur non authentifié et impose une page d'authentification.

**pfSense Q36.** Pour bloquer efficacement YouTube sur le LAN, on préfère :

- A. bloquer les adresses IP de YouTube
- B. filtrer le nom de domaine par le DNS et interdire les DNS externes ✅
- C. bloquer le port 80
- D. désactiver le NAT

**Réponse : B** — B. filtrer le nom de domaine par le DNS et interdire les DNS externes  
Explication : YouTube change d'adresses et utilise d'autres serveurs pour les vidéos : on bloque par le DNS et on interdit les DNS externes.

**pfSense Q37.** La directive local-zone: "youtube.com" always_nxdomain fait répondre au résolveur :

- A. NXDOMAIN (domaine inexistant) ✅
- B. SERVFAIL
- C. l'adresse de pfSense
- D. rien (délai dépassé)

**Réponse : A** — A. NXDOMAIN (domaine inexistant)  
Explication : always_nxdomain répond systématiquement « domaine inexistant », pour le domaine et ses sous-domaines.

**pfSense Q38.** Le DNS over TLS (DoT) utilise le port :

- A. 53
- B. 443
- C. 853 ✅
- D. 8080

**Réponse : C** — C. 853  
Explication : Le DoT utilise le port 853 ; le rapport le bloque par une règle Reject vers le port 853.

**pfSense Q39.** Le résolveur renvoie SERVFAIL pour tous les domaines et l'heure de pfSense est fausse. La cause est :

- A. un câble débranché
- B. l'échec de la validation DNSSEC ✅
- C. une erreur de NAT
- D. un VLAN mal configuré

**Réponse : B** — B. l'échec de la validation DNSSEC  
Explication : Une heure fausse fait échouer la validation DNSSEC, d'où SERVFAIL ; correction : remettre l'heure.

**pfSense Q40.** Dans VMware, le mode réseau qui relie la VM directement au réseau physique de la box est :

- A. Host-only
- B. NAT
- C. Bridged ✅
- D. LAN Segment

**Réponse : C** — C. Bridged  
Explication : Le mode Bridged relie la VM directement au réseau physique.


## Keycloak

Corrigé : déduit du rapport et des slides Keycloak (pas de corrigé fourni)

**Keycloak Q1.** Quel est le rôle principal de Keycloak ?

- A. Un outil de gestion de bases de données
- B. Une solution de gestion des identités et des accès (IAM) ✅
- C. Un système d'exploitation
- D. Un serveur de messagerie

**Réponse : B** — B. Une solution de gestion des identités et des accès (IAM)  
Explication : Keycloak est une solution IAM : fournisseur d'identité, SSO, fédération, MFA, jetons OAuth2/OIDC.

**Keycloak Q2.** Keycloak est principalement développé et soutenu par :

- A. Google
- B. Microsoft
- C. Red Hat ✅
- D. Oracle

**Réponse : C** — C. Red Hat  
Explication : Le rapport présente Keycloak comme développé par Red Hat.

**Keycloak Q3.** Que représente un « realm » dans Keycloak ?

- A. Un espace isolé qui regroupe des utilisateurs, clients et rôles ✅
- B. Un type de jeton d'accès
- C. Un langage de programmation
- D. Un serveur de base de données

**Réponse : A** — A. Un espace isolé qui regroupe des utilisateurs, clients et rôles  
Explication : Le realm est l'unité d'isolation : il gère ses propres utilisateurs, clients, rôles et configurations.

**Keycloak Q4.** À quoi sert un client dans Keycloak ?

- A. À représenter une application ou un service qui utilise Keycloak ✅
- B. À stocker les mots de passe des administrateurs du système
- C. À remplacer un realm
- D. À créer un protocole réseau

**Réponse : A** — A. À représenter une application ou un service qui utilise Keycloak  
Explication : Un client est une application ou un service qui délègue son authentification à Keycloak.

**Keycloak Q5.** Quel est le rôle d'un utilisateur dans Keycloak ?

- A. Représenter une identité pouvant s'authentifier ✅
- B. Définir le protocole HTTP
- C. Créer automatiquement des applications
- D. Remplacer le serveur d'authentification

**Réponse : A** — A. Représenter une identité pouvant s'authentifier  
Explication : Un utilisateur représente une identité qui peut s'authentifier.

**Keycloak Q6.** Dans Keycloak, à quoi servent les rôles ?

- A. À définir les permissions ou niveaux d'accès attribués aux utilisateurs ✅
- B. À chiffrer les connexions réseau
- C. À remplacer les clients
- D. À stocker les journaux système

**Réponse : A** — A. À définir les permissions ou niveaux d'accès attribués aux utilisateurs  
Explication : Un rôle représente une catégorie de droits, attribuée directement ou via un groupe.

**Keycloak Q7.** Quelle différence générale existe entre authentification et autorisation ?

- A. L'authentification vérifie l'identité ; l'autorisation détermine les accès permis ✅
- B. L'authentification attribue les rôles ; l'autorisation crée les utilisateurs
- C. Les deux notions désignent exactement la même opération
- D. L'autorisation vérifie uniquement les mots de passe

**Réponse : A** — A. L'authentification vérifie l'identité ; l'autorisation détermine les accès permis  
Explication : Authentification : vérifier qui est l'utilisateur. Autorisation : contrôler ce qu'il peut faire.

**Keycloak Q8.** Quel est l'objectif du Single Sign-On (SSO) ?

- A. Permettre à un utilisateur de se connecter une fois pour accéder à plusieurs applications ✅
- B. Obliger l'utilisateur à créer un compte pour chaque application
- C. Supprimer les mécanismes d'authentification
- D. Remplacer tous les mots de passe par des certificats

**Réponse : A** — A. Permettre à un utilisateur de se connecter une fois pour accéder à plusieurs applications  
Explication : Une fois authentifié, l'utilisateur accède aux autres applications du même realm sans ressaisir ses identifiants.

**Keycloak Q9.** Quel protocole est utilisé par Keycloak pour l'authentification basée sur OpenID Connect ?

- A. FTP
- B. OIDC ✅
- C. SMTP
- D. DHCP

**Réponse : B** — B. OIDC  
Explication : OpenID Connect (OIDC) est le protocole d'authentification principal de Keycloak.

**Keycloak Q10.** OpenID Connect (OIDC) est construit au-dessus de quel protocole ?

- A. OAuth 2.0 ✅
- B. FTP
- C. SSH
- D. DNS

**Réponse : A** — A. OAuth 2.0  
Explication : OIDC est une surcouche d'authentification construite au-dessus d'OAuth 2.0 ; il ajoute l'ID Token.

**Keycloak Q11.** Quel protocole d'authentification et de fédération peut également être utilisé avec Keycloak ?

- A. SAML 2.0 ✅
- B. Telnet
- C. POP3
- D. SNMP

**Réponse : A** — A. SAML 2.0  
Explication : Keycloak supporte aussi SAML 2.0, qui échange des assertions XML, pour les anciens fournisseurs.

**Keycloak Q12.** À quoi sert principalement un jeton d'accès (access token) ?

- A. À transmettre des informations permettant d'accéder à une ressource protégée ✅
- B. À créer un nouveau realm
- C. À sauvegarder les fichiers de configuration
- D. À remplacer la base de données

**Réponse : A** — A. À transmettre des informations permettant d'accéder à une ressource protégée  
Explication : L'application transmet l'access token dans l'en-tête Authorization: Bearer pour appeler une API.

**Keycloak Q13.** Quel type de jeton contient généralement des informations sur l'identité de l'utilisateur dans OpenID Connect ?

- A. ID token ✅
- B. Refresh token
- C. Access token uniquement
- D. Jeton de session FTP

**Réponse : A** — A. ID token  
Explication : L'ID Token porte l'identité de l'utilisateur ; l'access token sert à accéder aux ressources.

**Keycloak Q14.** À quoi sert un refresh token ?

- A. À obtenir de nouveaux jetons sans demander systématiquement une nouvelle authentification ✅
- B. À supprimer un utilisateur
- C. À modifier le nom d'un realm
- D. À créer un rôle administrateur

**Réponse : A** — A. À obtenir de nouveaux jetons sans demander systématiquement une nouvelle authentification  
Explication : Le refresh token permet de renouveler les jetons expirés sans nouvelle connexion. (Non détaillé dans le rapport : réponse standard OIDC.)
  
⚠️ flag: refresh token non mentionné dans le rapport Keycloak ; réponse standard

**Keycloak Q15.** Quel est l'intérêt de la fédération d'identités dans Keycloak ?

- A. Permettre de s'appuyer sur des fournisseurs d'identité externes ✅
- B. Remplacer les clients par des bases de données
- C. Empêcher toute connexion externe
- D. Supprimer les rôles des utilisateurs

**Réponse : A** — A. Permettre de s'appuyer sur des fournisseurs d'identité externes  
Explication : Keycloak peut déléguer l'authentification à des fournisseurs externes (Google, Azure AD…) ou à un annuaire LDAP/AD.

**Keycloak Q16.** Quel est le rôle de la console d'administration Keycloak ?

- A. Configurer et administrer les realms, utilisateurs, clients et rôles ✅
- B. Écrire automatiquement le code source des applications
- C. Remplacer les navigateurs web
- D. Analyser uniquement les performances matérielles

**Réponse : A** — A. Configurer et administrer les realms, utilisateurs, clients et rôles  
Explication : La console d'administration sert à configurer realms, utilisateurs, clients, rôles et sessions.

**Keycloak Q17.** Pourquoi les groupes sont-ils utiles dans Keycloak ?

- A. Pour organiser les utilisateurs et faciliter l'attribution de rôles ou d'attributs ✅
- B. Pour remplacer les protocoles OIDC et SAML
- C. Pour stocker les jetons d'accès de façon permanente
- D. Pour créer des serveurs physiques

**Réponse : A** — A. Pour organiser les utilisateurs et faciliter l'attribution de rôles ou d'attributs  
Explication : Les groupes appliquent rôles ou attributs à plusieurs utilisateurs d'un coup.

**Keycloak Q18.** Quel principe de sécurité consiste à accorder uniquement les droits nécessaires ?

- A. Le principe du moindre privilège ✅
- B. Le partage universel des droits
- C. Le privilège maximal
- D. La réplication des sessions

**Réponse : A** — A. Le principe du moindre privilège  
Explication : Moindre privilège : chaque utilisateur n'a que les droits nécessaires à ses fonctions.

**Keycloak Q19.** Quel est l'objectif des politiques de mot de passe dans Keycloak ?

- A. Renforcer la sécurité des mots de passe en imposant des règles ✅
- B. Créer automatiquement des clients
- C. Définir les adresses IP des utilisateurs
- D. Remplacer les mécanismes de connexion

**Réponse : A** — A. Renforcer la sécurité des mots de passe en imposant des règles  
Explication : Les politiques de mot de passe imposent des règles ; elles peuvent être distinctes par realm.

**Keycloak Q20.** Pourquoi la gestion des sessions est-elle importante dans Keycloak ?

- A. Pour contrôler la durée et l'état des connexions des utilisateurs ✅
- B. Pour convertir les rôles en clients
- C. Pour remplacer les jetons par des mots de passe
- D. Pour créer des protocoles de communication

**Réponse : A** — A. Pour contrôler la durée et l'état des connexions des utilisateurs  
Explication : L'administrateur peut voir les sessions, forcer une déconnexion, limiter leur durée ou leur nombre.


## Auth0

Corrigé : corrigé des étudiants (fin du QCM)

**Auth0 Q1.** Auth0 est souvent décrite comme une solution de type :

- A. CRM
- B. IDaaS (Identity as a Service) ✅
- C. CDN
- D. SIEM

**Réponse : B** — B. IDaaS (Identity as a Service)  
Explication : Auth0 est une plateforme cloud d'identité fournie par Internet : IDaaS.

**Auth0 Q2.** Quels sont les trois piliers de la gestion de l'identité ?

- A. DNS, TLS et pare-feu
- B. OAuth, SAML et SCIM
- C. Authentification, autorisation et gestion du cycle de vie ✅
- D. ID token, access token et refresh token

**Réponse : C** — C. Authentification, autorisation et gestion du cycle de vie  
Explication : Authentification (« Qui êtes-vous ? »), autorisation (« Que pouvez-vous faire ? ») et cycle de vie des comptes.

**Auth0 Q3.** L'authentification répond principalement à la question :

- A. « Que pouvez-vous faire ? »
- B. « Qui êtes-vous ? » ✅
- C. « Combien consommez-vous ? »
- D. « Où stocker les données ? »

**Réponse : B** — B. « Qui êtes-vous ? »  
Explication : L'authentification vérifie l'identité déclarée, par un facteur de connaissance, de possession ou biométrique.

**Auth0 Q4.** L'autorisation répond principalement à la question :

- A. « Qui êtes-vous ? »
- B. « Que pouvez-vous faire ? » ✅
- C. « Comment chiffrer le trafic ? »
- D. « Quand renouveler le DNS ? »

**Réponse : B** — B. « Que pouvez-vous faire ? »  
Explication : L'autorisation détermine les droits après l'authentification (RBAC, ABAC…).

**Auth0 Q5.** Parmi les propositions suivantes, laquelle constitue réellement du MFA ?

- A. Deux mots de passe successifs
- B. Un mot de passe complété par un code envoyé par SMS ✅
- C. Un mot de passe et un identifiant
- D. Deux adresses e-mail

**Réponse : B** — B. Un mot de passe complété par un code envoyé par SMS  
Explication : Le MFA combine des facteurs de natures différentes : connaissance (mot de passe) + possession (SMS).

**Auth0 Q6.** OAuth 2.0 est avant tout :

- A. Un protocole d'autorisation ✅
- B. Un annuaire d'entreprise
- C. Un format de jeton
- D. Un protocole d'authentification Wi-Fi

**Réponse : A** — A. Un protocole d'autorisation  
Explication : OAuth 2.0 permet à une application d'accéder à des ressources au nom d'un utilisateur sans connaître son mot de passe.

**Auth0 Q7.** OpenID Connect (OIDC) :

- A. Ajoute une couche d'identité au-dessus d'OAuth 2.0 et introduit l'ID token ✅
- B. Remplace TLS
- C. Est un protocole de provisionnement
- D. Est un serveur DNS

**Réponse : A** — A. Ajoute une couche d'identité au-dessus d'OAuth 2.0 et introduit l'ID token  
Explication : OIDC ajoute l'identité au-dessus d'OAuth 2.0, notamment avec l'ID token.

**Auth0 Q8.** Un JWT est composé de :

- A. Deux parties
- B. Trois parties : en-tête, charge utile et signature ✅
- C. Uniquement d'un fichier XML
- D. D'un mot de passe haché

**Réponse : B** — B. Trois parties : en-tête, charge utile et signature  
Explication : En-tête, charge utile et signature ; la signature permet de vérifier que le contenu n'a pas été modifié.

**Auth0 Q9.** Pour qu'un navigateur puisse joindre le domaine du tenant Auth0, quel service réseau est indispensable ?

- A. Le DNS ✅
- B. Le protocole SMTP
- C. Le protocole FTP
- D. Le protocole DHCP

**Réponse : A** — A. Le DNS  
Explication : Le DNS traduit le nom du tenant ; sans résolution, le navigateur ne peut pas joindre Auth0.

**Auth0 Q10.** Quel protocole sécurise les échanges HTTPS entre le navigateur et Auth0 ?

- A. TLS ✅
- B. Telnet
- C. SNMP
- D. ICMP

**Réponse : A** — A. TLS  
Explication : HTTPS protège les échanges avec TLS.

**Auth0 Q11.** Quel port TCP est généralement utilisé pour joindre les endpoints Auth0 en HTTPS ?

- A. Le port 80
- B. Le port 443 ✅
- C. Le port 25
- D. Le port 53

**Réponse : B** — B. Le port 443  
Explication : HTTPS utilise le port TCP 443.

**Auth0 Q12.** Dans Auth0, un tenant désigne :

- A. Un espace logique de configuration de l'environnement Auth0 ✅
- B. Une base MySQL obligatoire
- C. Un pare-feu physique
- D. Un SDK mobile

**Réponse : A** — A. Un espace logique de configuration de l'environnement Auth0  
Explication : Le tenant est l'espace où une organisation configure applications, connexions et réglages d'identité.

**Auth0 Q13.** Quel modèle d'autorisation attache les droits à des rôles, par exemple administrateur, éditeur ou lecteur ?

- A. RBAC (Role-Based Access Control) ✅
- B. DNS
- C. TLS
- D. SCIM

**Réponse : A** — A. RBAC (Role-Based Access Control)  
Explication : En RBAC, l'utilisateur reçoit un rôle et hérite de ses permissions.

**Auth0 Q14.** Quelle est la principale différence entre l'IAM et le CIAM ?

- A. L'IAM vise les utilisateurs internes d'une organisation ; le CIAM est orienté vers les utilisateurs externes comme les clients, prospects ou partenaires ✅
- B. L'IAM remplace OAuth 2.0 ; le CIAM remplace TLS
- C. L'IAM ne concerne que le Wi-Fi ; le CIAM ne concerne que le DNS
- D. L'IAM et le CIAM sont exactement identiques en tout point

**Réponse : A** — A. L'IAM vise les utilisateurs internes d'une organisation ; le CIAM est orienté vers les utilisateurs externes comme les clients, prospects ou partenaires  
Explication : Le CIAM est une spécialisation de l'IAM pour les utilisateurs externes.

**Auth0 Q15.** Dans le processus d'authentification avec Auth0, que fait l'application après avoir reçu le code d'autorisation ?

- A. Elle échange ce code contre des jetons via un appel HTTPS sécurisé ✅
- B. Elle désactive TLS
- C. Elle supprime le tenant
- D. Elle modifie directement le mot de passe de l'utilisateur

**Réponse : A** — A. Elle échange ce code contre des jetons via un appel HTTPS sécurisé  
Explication : Le code temporaire est échangé contre des jetons, souvent via /oauth/token.

**Auth0 Q16.** Parmi les inconvénients d'Auth0, lequel est directement lié à son fonctionnement en SaaS ?

- A. Une indisponibilité du lien Internet ou du service peut empêcher l'authentification, sans mode dégradé hors ligne par défaut ✅
- B. Auth0 ne prend pas en charge OAuth 2.0
- C. Auth0 ne permet pas d'utiliser le MFA
- D. Auth0 ne fournit aucun journal

**Réponse : A** — A. Une indisponibilité du lien Internet ou du service peut empêcher l'authentification, sans mode dégradé hors ligne par défaut  
Explication : Contrairement à un annuaire LDAP local, pas de mode dégradé hors ligne par défaut.

**Auth0 Q17.** Parmi les avantages d'Auth0, lequel concerne l'exploitation ?

- A. L'équipe réseau n'a pas de serveur d'authentification à dimensionner ni de correctif de sécurité à déployer ✅
- B. Auth0 oblige à développer tous les protocoles d'authentification soi-même
- C. Auth0 supprime la nécessité de vérifier les jetons côté API
- D. Auth0 interdit l'usage de domaines personnalisés

**Réponse : A** — A. L'équipe réseau n'a pas de serveur d'authentification à dimensionner ni de correctif de sécurité à déployer  
Explication : L'exploitation est déléguée à l'éditeur.

**Auth0 Q18.** Quelle mesure de protection offerte par Auth0 permet de vérifier si un mot de passe utilisé figure dans des bases de données de fuites connues ?

- A. La détection des mots de passe compromis ✅
- B. Le protocole DHCP
- C. Le protocole FTP
- D. La suppression du DNS

**Réponse : A** — A. La détection des mots de passe compromis  
Explication : Si le mot de passe a fuité, l'utilisateur doit le changer ou une MFA peut être imposée.

**Auth0 Q19.** Quelle mesure de protection d'Auth0 déclenche une vérification supplémentaire uniquement lorsque la connexion paraît suspecte ?

- A. L'Adaptive MFA ✅
- B. Le protocole SMTP
- C. Le protocole ICMP
- D. La désactivation de TLS

**Réponse : A** — A. L'Adaptive MFA  
Explication : L'Adaptive MFA ne demande un facteur en plus que si la connexion est suspecte (nouvel appareil, lieu inhabituel).

**Auth0 Q20.** Parmi les inconvénients d'Auth0, lequel concerne la sortie de la plateforme ?

- A. La migration peut être lourde, car les flux, règles, Actions et mécanismes d'extension sont propres à la plateforme ✅
- B. Auth0 ne permet aucune journalisation
- C. Auth0 ne prend pas en charge les JWT
- D. Auth0 ne peut pas utiliser de certificat TLS

**Réponse : A** — A. La migration peut être lourde, car les flux, règles, Actions et mécanismes d'extension sont propres à la plateforme  
Explication : Les mécanismes propres à Auth0 rendent la migration techniquement complexe.


## FreeRADIUS

Corrigé : corrigé des étudiants (fin du QCM)

**FreeRADIUS Q1.** Quel est le rôle principal de FreeRADIUS dans un réseau ?

- A. Créer le réseau Wi-Fi et réparer les équipements.
- B. Centraliser la vérification des connexions et la décision d'accès des utilisateurs. ✅
- C. Remplacer tous les équipements réseau.
- D. Fournir directement l'accès à Internet.

**Réponse : B** — B. Centraliser la vérification des connexions et la décision d'accès des utilisateurs.  
Explication : FreeRADIUS centralise la vérification des demandes de connexion et les décisions d'accès.

**FreeRADIUS Q2.** Que signifie AAA ?

- A. Authentification, autorisation et comptabilisation. ✅
- B. Adresse, accès et administration.
- C. Application, agent et adresse.
- D. Autorisation, analyse et archivage.

**Réponse : A** — A. Authentification, autorisation et comptabilisation.  
Explication : AAA = authentification, autorisation et comptabilisation (accounting).

**FreeRADIUS Q3.** Que cherche-t-on à vérifier lors de l'authentification ?

- A. La quantité de données consommées.
- B. Les droits accordés à l'utilisateur.
- C. L'identité de la personne qui demande l'accès. ✅
- D. La marque de son équipement.

**Réponse : C** — C. L'identité de la personne qui demande l'accès.  
Explication : L'authentification vérifie l'identité de celui qui demande l'accès.

**FreeRADIUS Q4.** À quelle question répond principalement l'autorisation ?

- A. Quelle est l'identité de l'utilisateur ?
- B. Combien de données l'utilisateur a-t-il consommées ?
- C. Quel équipement est le plus rapide ?
- D. À quelles ressources ou actions l'utilisateur a-t-il droit ? ✅

**Réponse : D** — D. À quelles ressources ou actions l'utilisateur a-t-il droit ?  
Explication : L'autorisation détermine les ressources et actions permises.

**FreeRADIUS Q5.** À quoi sert la comptabilisation ?

- A. À vérifier l'identité avant la connexion.
- B. À garder des informations sur la session et l'utilisation du réseau. ✅
- C. À attribuer un mot de passe à chaque équipement.
- D. À remplacer le serveur RADIUS.

**Réponse : B** — B. À garder des informations sur la session et l'utilisation du réseau.  
Explication : La comptabilisation garde des informations sur les sessions et l'utilisation du réseau.

**FreeRADIUS Q6.** Dans une connexion RADIUS, qu'est-ce que le NAS ?

- A. Le mot de passe de l'utilisateur.
- B. La base de données qui contient tous les comptes.
- C. L'équipement d'accès qui relaie la demande entre l'utilisateur et le serveur. ✅
- D. Un type de réponse indiquant que l'accès est refusé.

**Réponse : C** — C. L'équipement d'accès qui relaie la demande entre l'utilisateur et le serveur.  
Explication : Le NAS (Network Access Server) est l'équipement d'accès qui relaie la demande vers le serveur.

**FreeRADIUS Q7.** Que fait principalement le serveur FreeRADIUS lorsqu'il reçoit une demande ?

- A. Il examine les informations reçues et renvoie une décision au NAS. ✅
- B. Il remplace l'équipement d'accès.
- C. Il choisit lui-même le site Web que l'utilisateur doit visiter.
- D. Il enregistre uniquement les pannes électriques.

**Réponse : A** — A. Il examine les informations reçues et renvoie une décision au NAS.  
Explication : Il examine la demande puis renvoie sa décision au NAS.

**FreeRADIUS Q8.** Quel est le déroulement général d'une demande d'accès ?

- A. Le serveur demande d'abord à l'utilisateur de configurer le routeur.
- B. La base de données ouvre directement la connexion sans équipement d'accès.
- C. L'utilisateur contacte le serveur RADIUS sans passer par aucun équipement.
- D. L'utilisateur passe par un équipement d'accès, qui transmet la demande au serveur et reçoit sa réponse. ✅

**Réponse : D** — D. L'utilisateur passe par un équipement d'accès, qui transmet la demande au serveur et reçoit sa réponse.  
Explication : La demande passe par l'équipement d'accès, qui l'envoie au serveur et reçoit sa réponse.

**FreeRADIUS Q9.** Que signifie une réponse Access-Accept ?

- A. Le serveur est arrêté.
- B. L'accès est accepté, et l'équipement d'accès peut appliquer la réponse. ✅
- C. La session est terminée.
- D. Le serveur demande toujours un nouveau mot de passe.

**Réponse : B** — B. L'accès est accepté, et l'équipement d'accès peut appliquer la réponse.  
Explication : Access-Accept : le serveur accepte la demande d'accès.

**FreeRADIUS Q10.** Que signifie une réponse Access-Reject ?

- A. La connexion est automatiquement prolongée.
- B. L'utilisateur est invité à consulter ses statistiques.
- C. L'accès est refusé. ✅
- D. Le NAS est devenu le serveur.

**Réponse : C** — C. L'accès est refusé.  
Explication : Access-Reject : la demande d'accès est refusée.

**FreeRADIUS Q11.** Pourquoi le serveur peut-il demander des informations supplémentaires avant de répondre ?

- A. Parce qu'il lui manque un élément pour terminer la vérification. ✅
- B. Parce que la comptabilisation est toujours désactivée.
- C. Parce que l'équipement d'accès ne peut pas envoyer de demande.
- D. Parce qu'il veut remplacer la base de données.

**Réponse : A** — A. Parce qu'il lui manque un élément pour terminer la vérification.  
Explication : C'est l'Access-Challenge : le serveur demande une information supplémentaire quand il ne peut pas encore terminer la vérification.
  
⚠️ flag: semble contredire la Q19 du même QCM (voir Q19)

**FreeRADIUS Q12.** Quelles informations la comptabilisation peut-elle aider à suivre ?

- A. Le contenu de chaque message privé de l'utilisateur.
- B. La marque de tous les appareils du réseau.
- C. Les pages Web exactes consultées par chaque utilisateur.
- D. Le début et la fin d'une session, sa durée et les volumes échangés. ✅

**Réponse : D** — D. Le début et la fin d'une session, sa durée et les volumes échangés.  
Explication : Début, fin, durée de session et volumes échangés.

**FreeRADIUS Q13.** La comptabilisation RADIUS donne-t-elle automatiquement la liste détaillée des sites visités ?

- A. Oui, chaque site est enregistré dans la réponse d'authentification.
- B. Oui, mais seulement si l'utilisateur est administrateur.
- C. Non, elle donne surtout des informations résumées sur la session. ✅
- D. Non, car RADIUS ne peut jamais suivre une session.

**Réponse : C** — C. Non, elle donne surtout des informations résumées sur la session.  
Explication : Elle fournit un résumé de session, pas la liste des sites visités.

**FreeRADIUS Q14.** Quel est l'avantage principal de centraliser les comptes ?

- A. Chaque équipement utilise un mot de passe différent pour la même personne.
- B. Une modification de compte peut être faite en un seul endroit et appliquée de façon cohérente. ✅
- C. Il n'est plus nécessaire de vérifier l'identité des utilisateurs.
- D. Les utilisateurs n'ont plus besoin d'équipement d'accès.

**Réponse : B** — B. Une modification de compte peut être faite en un seul endroit et appliquée de façon cohérente.  
Explication : Une modification faite en un seul endroit s'applique partout de façon cohérente.

**FreeRADIUS Q15.** À quoi sert une base de données ou un annuaire utilisé par FreeRADIUS ?

- A. À stocker des informations sur les utilisateurs que FreeRADIUS peut consulter. ✅
- B. À décider seul de toutes les règles d'accès, sans serveur.
- C. À remplacer le NAS dans le réseau.
- D. À mesurer la vitesse de chaque câble.

**Réponse : A** — A. À stocker des informations sur les utilisateurs que FreeRADIUS peut consulter.  
Explication : La base ou l'annuaire stocke les informations que FreeRADIUS consulte.

**FreeRADIUS Q16.** À quoi sert le secret partagé entre le NAS et le serveur ?

- A. À donner le même mot de passe à tous les utilisateurs.
- B. À créer un réseau Wi-Fi.
- C. À aider à authentifier les échanges entre le NAS et le serveur et à protéger certains attributs ; il doit rester confidentiel. ✅
- D. À mesurer la durée d'une session.

**Réponse : C** — C. À aider à authentifier les échanges entre le NAS et le serveur et à protéger certains attributs ; il doit rester confidentiel.  
Explication : Le secret partagé authentifie les échanges NAS ↔ serveur et protège certains attributs.

**FreeRADIUS Q17.** Faut-il toujours utiliser les trois fonctions AAA ensemble ?

- A. Oui, elles doivent toujours être activées simultanément.
- B. Non, une organisation peut utiliser l'authentification et l'autorisation sans activer la comptabilisation. ✅
- C. Non, mais seule la comptabilisation peut être utilisée.
- D. Oui, sinon FreeRADIUS ne peut pas répondre.

**Réponse : B** — B. Non, une organisation peut utiliser l'authentification et l'autorisation sans activer la comptabilisation.  
Explication : La comptabilisation peut être omise selon les besoins.

**FreeRADIUS Q18.** Qui applique concrètement la décision d'accès renvoyée par le serveur ?

- A. L'utilisateur lui-même.
- B. La base de données uniquement.
- C. Le serveur RADIUS, en modifiant directement l'appareil de l'utilisateur.
- D. L'équipement d'accès, par exemple le point d'accès ou le commutateur. ✅

**Réponse : D** — D. L'équipement d'accès, par exemple le point d'accès ou le commutateur.  
Explication : C'est l'équipement d'accès (point d'accès, commutateur) qui applique la décision.

**FreeRADIUS Q19.** Le serveur RADIUS peut-il demander au NAS des renseignements supplémentaires après avoir reçu sa demande ?

- A. Non, il doit décider à partir des informations contenues dans la demande reçue. ✅
- B. Oui, il peut interroger le NAS autant de fois qu'il le souhaite.
- C. Oui, mais seulement après la fin de la session.
- D. Non, parce que le NAS ne communique jamais avec le serveur.

**Réponse : A** — A. Non, il doit décider à partir des informations contenues dans la demande reçue.  
Explication : Corrigé des étudiants : le serveur décide à partir des informations reçues. Attention : avec Access-Challenge, le serveur peut demander une information en plus (voir Q11) ; la réponse dépend donc de l'interprétation.
  
⚠️ flag: contredit la Q11 ; en réalité Access-Challenge permet au serveur de demander une information supplémentaire via le NAS. Réponse incertaine

**FreeRADIUS Q20.** Lequel de ces équipements peut jouer le rôle de NAS ?

- A. Un annuaire d'utilisateurs uniquement.
- B. Un logiciel de traitement de texte.
- C. Un écran d'ordinateur.
- D. Un point d'accès Wi-Fi, un commutateur ou un concentrateur VPN. ✅

**Réponse : D** — D. Un point d'accès Wi-Fi, un commutateur ou un concentrateur VPN.  
Explication : Point d'accès Wi-Fi, commutateur ou concentrateur VPN peuvent être des NAS.


## OpenLDAP

Corrigé : déduit du rapport et des slides OpenLDAP (pas de corrigé ; QCM à réponses multiples)

**OpenLDAP Q1.** Les règles olcAccess ordonnées suivantes protègent la base : {0} to attrs=userPassword by self write by anonymous auth by * none ; {1} to * by * read. Un utilisateur authentifié tente de lire l'attribut userPassword d'un autre utilisateur. Que se passe-t-il ?

- A. il est refusé : la règle {0} correspond en premier et la règle {1} n'est jamais évaluée pour cet attribut ✅
- B. il est autorisé : la règle {1} donne la lecture à tout le monde
- C. il est refusé uniquement parce que l'attribut est haché
- D. il est autorisé : les droits de plusieurs règles s'additionnent

**Réponse : A** — A. il est refusé : la règle {0} correspond en premier et la règle {1} n'est jamais évaluée pour cet attribut  
Explication : La première clause « to » qui correspond s'applique ; sans break, on ne passe pas à la suivante. Pour un autre utilisateur, « by * none » refuse.

**OpenLDAP Q2.** À propos de la commande ldapsearch -x -ZZ -H ldap://ldap.enspy.local -b dc=enspy,dc=local, quelles affirmations sont exactes ? *(plusieurs réponses possibles)*

- A. l'option -ZZ ouvre la connexion sur le port 636
- B. l'option -x active le chiffrement de la connexion
- C. l'option -ZZ impose le succès de StartTLS : si la négociation échoue, la commande s'arrête ✅
- D. l'option -x demande une authentification simple (bind simple) et non SASL ✅

**Réponse : C et D** — C. l'option -ZZ impose le succès de StartTLS : si la négociation échoue, la commande s'arrête, D. l'option -x demande une authentification simple (bind simple) et non SASL  
Explication : -x = liaison simple (le rapport l'utilise « sans compte »). -ZZ exige StartTLS sur le port 389 ; 636 est LDAPS.
  
⚠️ flag: C et D déduits du fonctionnement standard de ldapsearch ; le rapport ne détaille pas -ZZ

**OpenLDAP Q3.** Quelles affirmations sur StartTLS sont exactes ? *(plusieurs réponses possibles)*

- A. si le client ne l'exige pas (pas de -ZZ), un attaquant actif peut faire échouer la négociation et provoquer un retour en clair ✅
- B. sans vérification du certificat par le client, il protège de l'écoute passive mais pas d'un homme du milieu ✅
- C. il nécessite obligatoirement un port dédié (636)
- D. il est négocié sur une connexion déjà ouverte au port 389 ✅

**Réponse : A et B et D** — A. si le client ne l'exige pas (pas de -ZZ), un attaquant actif peut faire échouer la négociation et provoquer un retour en clair, B. sans vérification du certificat par le client, il protège de l'écoute passive mais pas d'un homme du milieu, D. il est négocié sur une connexion déjà ouverte au port 389  
Explication : StartTLS démarre en clair sur 389 puis bascule en TLS ; sans exigence côté client, la négociation peut être sabotée, et sans vérification du certificat un homme du milieu passe.
  
⚠️ flag: A et B non explicites dans le rapport ; déduits du fonctionnement standard

**OpenLDAP Q4.** La commande ldapmodify -Y EXTERNAL -H ldapi:/// permet de modifier cn=config sans mot de passe. Sur quoi repose l'authentification ?

- A. sur une connexion anonyme à laquelle les ACL donnent tous les droits
- B. sur l'identité (uid/gid) du processus appelant, obtenue via la socket locale Unix ✅
- C. sur le mot de passe rootdn stocké dans /etc/ldap/ldap.conf
- D. sur un certificat client présenté en TLS

**Réponse : B** — B. sur l'identité (uid/gid) du processus appelant, obtenue via la socket locale Unix  
Explication : SASL EXTERNAL sur ldapi:/// s'appuie sur l'identité du processus (root) via la socket Unix locale.

**OpenLDAP Q5.** À propos de l'overlay memberof, quelles affirmations sont exactes ? *(plusieurs réponses possibles)*

- A. par défaut, il s'applique aux groupes de classe groupOfNames et à leur attribut member ✅
- B. il tient à jour memberOf quand l'attribut member d'un groupe est modifié ensuite ✅
- C. chargé après l'import des groupes, il renseigne rétroactivement memberOf pour les utilisateurs déjà présents
- D. il rend l'attribut member inutile dans les groupes

**Réponse : A et B** — A. par défaut, il s'applique aux groupes de classe groupOfNames et à leur attribut member, B. il tient à jour memberOf quand l'attribut member d'un groupe est modifié ensuite  
Explication : Par défaut groupOfNames/member, et il maintient memberOf à jour. Il doit être chargé AVANT les groupes : chargé après, il ne calcule pas memberOf rétroactivement.

**OpenLDAP Q6.** Dans une configuration syncrepl, quelle est la différence entre type=refreshOnly et type=refreshAndPersist ?

- A. refreshOnly exige deux fournisseurs, refreshAndPersist un seul
- B. refreshOnly est chiffré, refreshAndPersist ne l'est pas
- C. refreshOnly interroge le fournisseur à intervalle régulier ; refreshAndPersist garde la session ouverte et reçoit les changements au fil de l'eau ✅
- D. refreshOnly réplique uniquement la configuration, refreshAndPersist les données

**Réponse : C** — C. refreshOnly interroge le fournisseur à intervalle régulier ; refreshAndPersist garde la session ouverte et reçoit les changements au fil de l'eau  
Explication : refreshOnly : le consommateur interroge périodiquement. refreshAndPersist : le fournisseur envoie les changements au fil de l'eau.

**OpenLDAP Q7.** Parmi les éléments suivants, lesquels sont nécessaires pour qu'un consommateur syncrepl puisse répliquer un annuaire ? *(plusieurs réponses possibles)*

- A. la directive olcSyncrepl dans la configuration du fournisseur
- B. l'overlay syncprov chargé et configuré sur le fournisseur ✅
- C. un compte autorisé (ACL, limites) à lire toutes les entrées à répliquer ✅
- D. l'arrêt de slapd sur le consommateur pendant la synchronisation

**Réponse : B et C** — B. l'overlay syncprov chargé et configuré sur le fournisseur, C. un compte autorisé (ACL, limites) à lire toutes les entrées à répliquer  
Explication : Le fournisseur charge syncprov ; le consommateur déclare olcSyncrepl. Le compte replicator doit pouvoir tout lire.

**OpenLDAP Q8.** Pourquoi slapcat est-il préféré à ldapsearch pour réaliser une sauvegarde complète ?

- A. il chiffre automatiquement le fichier LDIF produit
- B. ldapsearch ne sait pas produire de LDIF
- C. il lit directement la base, sans passer par les ACL, et exporte aussi les attributs opérationnels (entryUUID, pwdChangedTime, etc.) ✅
- D. il fonctionne à distance, ce qui évite de se connecter au serveur

**Réponse : C** — C. il lit directement la base, sans passer par les ACL, et exporte aussi les attributs opérationnels (entryUUID, pwdChangedTime, etc.)  
Explication : slapcat fait partie des outils slap* qui travaillent directement sur la base, donc sans filtrage par les ACL.

**OpenLDAP Q9.** Avec ppolicy, une politique définit pwdMaxFailure: 3 et pwdFailureCountInterval: 0. Que signifie pwdFailureCountInterval: 0 ?

- A. les échecs ne sont effacés du compteur que par une authentification réussie (ils n'expirent pas avec le temps) ✅
- B. le compteur est remis à zéro à chaque tentative
- C. le compte est verrouillé définitivement
- D. les échecs ne sont comptés que pendant 0 seconde : le verrouillage est impossible

**Réponse : A** — A. les échecs ne sont effacés du compteur que par une authentification réussie (ils n'expirent pas avec le temps)  
Explication : Avec un intervalle nul, le compteur d'échecs n'expire pas : seule une authentification réussie le remet à zéro.
  
⚠️ flag: ppolicy n'est qu'une « piste d'amélioration » dans le rapport ; réponse déduite de la spécification ppolicy

**OpenLDAP Q10.** Après olcSecurity: ssf=1 dans cn=config, quelles connexions sont encore acceptées ? *(plusieurs réponses possibles)*

- A. ldap:// en clair, sans StartTLS
- B. ldapi:/// avec SASL EXTERNAL (socket Unix locale) ✅
- C. ldap:// avec StartTLS réussi ✅
- D. ldaps:// ✅

**Réponse : B et C et D** — B. ldapi:/// avec SASL EXTERNAL (socket Unix locale), C. ldap:// avec StartTLS réussi, D. ldaps://  
Explication : ssf=1 impose un niveau de sécurité minimal : le clair est refusé, TLS (StartTLS ou LDAPS) passe, et la socket locale ldapi est considérée comme sûre.
  
⚠️ flag: le rapport cite ssf sans détailler ldapi ; réponse déduite du fonctionnement standard

**OpenLDAP Q11.** Un utilisateur anonyme lance ldapsearch -x -b dc=enspy,dc=local -s base et obtient « No such object (32) » alors que la racine existe. Pourquoi ?

- A. la base de données est vide
- B. le suffixe est mal orthographié dans cn=config
- C. slapd exige TLS avant toute recherche
- D. il n'a pas le droit disclose sur l'entrée : slapd ne révèle pas son existence ✅

**Réponse : D** — D. il n'a pas le droit disclose sur l'entrée : slapd ne révèle pas son existence  
Explication : Sans le droit disclose, slapd répond « No such object » au lieu de « droits insuffisants », pour ne pas révéler l'existence de l'entrée.
  
⚠️ flag: disclose cité dans l'échelle des droits, mais ce cas précis n'est pas détaillé

**OpenLDAP Q12.** Un portail construit le filtre (uid=$identifiant) avec la saisie de l'utilisateur. Quelles mesures réduisent réellement le risque d'injection LDAP ? *(plusieurs réponses possibles)*

- A. ne pas comparer le mot de passe dans le filtre, mais le vérifier par un bind avec le DN trouvé ✅
- B. chiffrer la connexion avec TLS
- C. valider la saisie par une liste blanche de caractères ✅
- D. échapper les caractères spéciaux du filtre (*, (, ), \ et NUL) selon la RFC 4515 ✅

**Réponse : A et C et D** — A. ne pas comparer le mot de passe dans le filtre, mais le vérifier par un bind avec le DN trouvé, C. valider la saisie par une liste blanche de caractères, D. échapper les caractères spéciaux du filtre (*, (, ), \ et NUL) selon la RFC 4515  
Explication : Le portail du rapport valide l'identifiant pour bloquer l'injection. TLS protège le transport mais n'empêche pas une injection.

**OpenLDAP Q13.** Pour accélérer à la fois (uid=a.ngono) et (uid=a*), quels index olcDbIndex faut-il définir ? *(plusieurs réponses possibles)*

- A. uid sub (sous-chaîne) ✅
- B. objectClass eq seul
- C. uid eq (égalité) ✅
- D. uid pres (présence) seul

**Réponse : A et C** — A. uid sub (sous-chaîne), C. uid eq (égalité)  
Explication : eq sert aux recherches d'égalité, sub aux recherches par sous-chaîne comme (uid=a*).

**OpenLDAP Q14.** Par rapport à une base relationnelle, quelles caractéristiques décrivent un annuaire LDAP ? *(plusieurs réponses possibles)*

- A. des transactions ACID portant sur plusieurs entrées arbitraires
- B. un schéma extensible fondé sur des classes d'objets et des attributs ✅
- C. des jointures entre tables comme en SQL
- D. une organisation hiérarchique optimisée pour la lecture ✅

**Réponse : B et D** — B. un schéma extensible fondé sur des classes d'objets et des attributs, D. une organisation hiérarchique optimisée pour la lecture  
Explication : Le tableau du rapport : arbre d'entrées, lecture dominante, atomicité au niveau d'une entrée seulement, schéma en classes d'objets extensibles.

**OpenLDAP Q15.** Dans une topologie fournisseur → consommateur, un client envoie une écriture au consommateur. Que se passe-t-il normalement ?

- A. elle est appliquée localement et perdue à la prochaine synchronisation
- B. elle est refusée ou renvoyée vers le fournisseur par un referral (olcUpdateRef), mais pas appliquée localement ✅
- C. elle est appliquée localement puis propagée vers le fournisseur
- D. le consommateur devient automatiquement le nouveau fournisseur

**Réponse : B** — B. elle est refusée ou renvoyée vers le fournisseur par un referral (olcUpdateRef), mais pas appliquée localement  
Explication : Le consommateur est en lecture seule pour les clients ; olcUpdateRef renvoie les écritures vers le fournisseur.

**OpenLDAP Q16.** Le serveur est installé, mais un poste client sur le même point d'accès Wi-Fi n'atteint pas l'annuaire. Quelles causes sont plausibles ? *(plusieurs réponses possibles)*

- A. le port 80 est fermé sur le serveur
- B. l'isolation des clients (AP isolation) est activée sur le point d'accès ✅
- C. slapd n'écoute que sur 127.0.0.1 ✅
- D. le pare-feu du serveur n'ouvre pas les ports 389 et 636 ✅

**Réponse : B et C et D** — B. l'isolation des clients (AP isolation) est activée sur le point d'accès, C. slapd n'écoute que sur 127.0.0.1, D. le pare-feu du serveur n'ouvre pas les ports 389 et 636  
Explication : Par défaut slapd n'écoute que sur 127.0.0.1 ; un pare-feu ou l'isolation Wi-Fi des clients peuvent aussi bloquer. LDAP n'utilise pas le port 80.

**OpenLDAP Q17.** Le certificat du serveur contient les noms ldap.enspy.local, localhost et 127.0.0.1 (SAN). Depuis un poste distant, que donne ldapsearch -ZZ -H ldap://10.0.2.5 ... (10.0.2.5 = adresse du serveur) ?

- A. un succès, mais sans chiffrement
- B. un échec : l'adresse utilisée ne figure pas dans le certificat, la vérification du nom échoue ✅
- C. un échec uniquement parce que le port 636 est fermé
- D. un succès, car le client fait confiance à la CA

**Réponse : B** — B. un échec : l'adresse utilisée ne figure pas dans le certificat, la vérification du nom échoue  
Explication : Le nom utilisé par le client doit figurer dans le certificat ; le rapport note que le certificat est émis pour ldap.enspy.local, pas pour l'adresse IP.

**OpenLDAP Q18.** Dans une clause by, quelle est la différence entre dn.subtree="ou=people,dc=enspy,dc=local" et dn.children="ou=people,dc=enspy,dc=local" ?

- A. il n'y a aucune différence, ce sont des synonymes
- B. subtree inclut l'entrée ou=people elle-même et tous ses descendants ; children ne désigne que les descendants ✅
- C. subtree ne désigne que les enfants directs ; children désigne tous les descendants
- D. subtree s'applique aux groupes, children aux utilisateurs

**Réponse : B** — B. subtree inclut l'entrée ou=people elle-même et tous ses descendants ; children ne désigne que les descendants  
Explication : subtree = l'entrée et ses descendants ; children = seulement les descendants.

**OpenLDAP Q19.** Un utilisateur obtient « Invalid credentials (49) » alors qu'il pense saisir le bon mot de passe. Quelles causes sont possibles ? *(plusieurs réponses possibles)*

- A. le certificat du serveur a expiré
- B. le DN utilisé pour le bind est incorrect (OpenLDAP répond aussi 49 pour un DN inexistant) ✅
- C. son compte est verrouillé par ppolicy ✅
- D. son entrée ne contient aucun attribut userPassword ✅

**Réponse : B et C et D** — B. le DN utilisé pour le bind est incorrect (OpenLDAP répond aussi 49 pour un DN inexistant), C. son compte est verrouillé par ppolicy, D. son entrée ne contient aucun attribut userPassword  
Explication : Le rapport conseille de vérifier le DN complet en cas de code 49. Un compte verrouillé ou sans mot de passe donne aussi un échec d'authentification. Un certificat expiré donnerait une erreur TLS.
  
⚠️ flag: C non explicite dans le rapport

**OpenLDAP Q20.** Deux utilisateurs choisissent exactement le même mot de passe, stocké au format {SSHA}. Que peut-on dire des valeurs userPassword enregistrées ? *(plusieurs réponses possibles)*

- A. elles sont différentes, car un sel aléatoire est ajouté avant le hachage ✅
- B. elles sont réversibles avec la clé du serveur
- C. connaître l'une des deux valeurs ne permet pas de déduire directement l'autre ✅
- D. elles sont identiques, puisque le mot de passe est identique

**Réponse : A et C** — A. elles sont différentes, car un sel aléatoire est ajouté avant le hachage, C. connaître l'une des deux valeurs ne permet pas de déduire directement l'autre  
Explication : {SSHA} est un SHA-1 salé : le sel aléatoire rend les deux empreintes différentes et non réversibles.


## Questions signalées

- Keycloak Q14 : flag: refresh token non mentionné dans le rapport Keycloak ; réponse standard
- FreeRADIUS Q11 : flag: semble contredire la Q19 du même QCM (voir Q19)
- FreeRADIUS Q19 : flag: contredit la Q11 ; en réalité Access-Challenge permet au serveur de demander une information supplémentaire via le NAS. Réponse incertaine
- OpenLDAP Q2 : flag: C et D déduits du fonctionnement standard de ldapsearch ; le rapport ne détaille pas -ZZ
- OpenLDAP Q3 : flag: A et B non explicites dans le rapport ; déduits du fonctionnement standard
- OpenLDAP Q9 : flag: ppolicy n'est qu'une « piste d'amélioration » dans le rapport ; réponse déduite de la spécification ppolicy
- OpenLDAP Q10 : flag: le rapport cite ssf sans détailler ldapi ; réponse déduite du fonctionnement standard
- OpenLDAP Q11 : flag: disclose cité dans l'échelle des droits, mais ce cas précis n'est pas détaillé
- OpenLDAP Q19 : flag: C non explicite dans le rapport

## Fichiers illisibles ou remarques

- OPENVAS/Présentation_OPENVAS.pdf : 11 pages vides (aucun texte). Le rapport OpenVAS contient le QCM et son corrigé, donc sans conséquence.
- RedBorder/QCM.pdf : quelques caractères mal encodés à l'extraction (sigle, cœur), mais toutes les questions sont lisibles.
- gNMIc/qcm.pdf est la version sans corrigé de gNMIc/qcm_corrige.pdf (mêmes 20 questions).