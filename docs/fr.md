# Info-Neige Montréal

État du déneigement de votre rue à Montréal : alerte « déplacez la voiture »

## Installation

1. Dans Gladys, ouvrez **Intégrations**, puis la boutique des intégrations externes.
2. Cherchez **Info-Neige Montréal** et cliquez sur **Installer**.
3. Attendez le démarrage du conteneur : l'intégration apparaît dans la liste.

## Configuration

Ouvrez l'onglet **Configuration** et renseignez :

- **Clé d'API** : votre propre clé (`apikey`) pour l'API de déneigement de la Ville de Montréal, à demander par le formulaire indiqué sur la [page des données ouvertes](https://donnees.montreal.ca/dataset/deneigement). Elle vaut pour une saison (du 15 novembre au 15 avril) et se redemande chaque année ; choisissez l'environnement de production. Le ConsumerID remis avec la clé n'est pas utile ici.
- **Identifiant du côté de rue** : le `COTE_RUE_ID` du côté de rue où vous stationnez. Prenez-le dans la [GÉOBASE double statique](https://donnees.montreal.ca/dataset/geobase-double-statique) de la saison en cours (fichier CSV : filtrez sur `NOM_VOIE`, la plage d'adresses `DEBUT_ADRESSE` à `FIN ADRESSE` et `COTE`, droit ou gauche). La GÉOBASE mise à jour en continu peut donner d'autres identifiants que ceux de l'API.
- **Intervalle de rafraîchissement** : fréquence de lecture du service (de 5 min à 1 h, 5 min par défaut : la Ville permet une lecture toutes les 5 minutes par clé).

Enregistrez, puis cliquez sur **Tester la connexion**. Le service ne couvre que Montréal ; l'intégration interroge le service en ligne (cloud), rien n'est lu sur votre réseau local.

## Utilisation

Une fois l'identifiant renseigné, lancez une recherche dans Gladys et ajoutez l'appareil **Info-Neige**. Il a deux valeurs en lecture seule : **Déplacer la voiture** (1 quand un déneigement est planifié ou replanifié à une date, ou qu'un chargement est en cours) et **État du déneigement** (le code de la Ville : 0 enneigée, 1 déneigée, 2 planifiée, 3 à replanifier, 4 replanifiée, 5 chargement en cours, 9 en attente d'information, 10 aucun). Un côté de rue à replanifier ou replanifié n'allume **Déplacer la voiture** que si la Ville lui a donné de nouvelles dates. L'API ne renvoie que les côtés de rue modifiés : l'intégration garde le dernier état connu entre deux lectures.

## Scènes et tableaux de bord

- Déclencheurs : **Déplacer la voiture** (émis quand la voiture doit être déplacée, une fois par épisode) et **État du déneigement modifié**. Filtrables par appareil, ils donnent `status_code`, `status`, `status_fr` et `updated_at` à la scène. Après un redémarrage, la première lecture n'émet rien.
- Action de scène : **Actualiser l'état du déneigement** lit le service tout de suite et renvoie `move_car`, `status_code` et `status`. Elle n'émet jamais de déclencheur.
- Widget : **Déneigement** montre l'alerte en direct, l'état, la dernière mise à jour et un bouton d'actualisation.

## Limites

L'API de déneigement de la Ville dépend de votre clé, valable une saison, et des données publiées : un état peut retarder sur la réalité. Ne vous y fiez pas seul pour éviter un remorquage.

Données : Ville de Montréal, licence [CC BY 4.0](https://donnees.montreal.ca/pages/licence-d-utilisation).

## Aide

Une question ou un problème ? Demandez sur le [forum de la communauté Gladys](https://community.gladysassistant.com) ou ouvrez un ticket sur le [dépôt GitHub](https://github.com/gboulvin/gladys-info-neige-montreal-snow-removal/issues).
