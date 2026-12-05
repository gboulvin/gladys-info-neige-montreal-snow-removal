# Info-Neige Montréal

État du déneigement de votre rue à Montréal : alerte « déplacez la voiture »

## Installation

1. Dans Gladys, ouvrez **Intégrations**, puis la boutique des intégrations externes.
2. Cherchez **Info-Neige Montréal** et cliquez sur **Installer**.
3. Attendez le démarrage du conteneur : l'intégration apparaît dans la liste.

## Configuration

Ouvrez l'onglet **Configuration** et renseignez :

- **Jeton d'API** : le jeton fourni par la Ville de Montréal pour l'API Planif-Neige.
- **Identifiant du côté de rue** : le `coteRueId` du côté de rue où vous stationnez, présent dans les données ouvertes de la Ville (jeu de données sur le déneigement).
- **Intervalle de rafraîchissement** : fréquence de lecture du service (de 60 s à 1 h, 5 min par défaut).

Enregistrez, puis cliquez sur **Tester la connexion**. Le service ne couvre que Montréal ; l'intégration interroge le service en ligne (cloud), rien n'est lu sur votre réseau local.

## Utilisation

Une fois l'identifiant renseigné, lancez une recherche dans Gladys et ajoutez l'appareil **Info-Neige**. Il a deux valeurs en lecture seule : **Déplacer la voiture** (1 quand un déneigement est planifié, replanifié ou qu'un chargement est en cours) et **État du déneigement** (le code de la Ville : 0 enneigé, 1 déneigé, 2 planifié, 3 replanifié, 4 sera replanifié, 5 chargement en cours, 10 dégagé). Un côté de rue sans opération récente garde son dernier code et affiche **Déplacer la voiture** à 0.

## Scènes et tableaux de bord

- Déclencheurs : **Déplacer la voiture** (émis quand la voiture doit être déplacée, une fois par épisode) et **État du déneigement modifié**. Filtrables par appareil, ils donnent `status_code`, `status`, `status_fr` et `updated_at` à la scène. Après un redémarrage, la première lecture n'émet rien.
- Action de scène : **Actualiser l'état du déneigement** lit le service tout de suite et renvoie `move_car`, `status_code` et `status`. Elle n'émet jamais de déclencheur.
- Widget : **Déneigement** montre l'alerte en direct, l'état, la dernière mise à jour et un bouton d'actualisation.

## Limites

L'API Planif-Neige de la Ville dépend de son jeton et des données publiées : un état peut retarder sur la réalité. Ne vous y fiez pas seul pour éviter un remorquage.

## Aide

Une question ou un problème ? Demandez sur le [forum de la communauté Gladys](https://community.gladysassistant.com) ou ouvrez un ticket sur le [dépôt GitHub](https://github.com/gboulvin/gladys-info-neige-montreal-snow-removal/issues).
