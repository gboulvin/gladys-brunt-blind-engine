# Brunt Blind Engine

Pilotez vos moteurs de stores Brunt Blind Engine depuis Gladys : ouvrir, fermer, régler une position et lire la batterie. L'intégration passe par le cloud Brunt (le service derrière l'application Brunt) : une connexion internet et votre compte Brunt sont nécessaires. Il n'y a pas de connexion locale.

## Installation

1. Dans Gladys, ouvrez **Intégrations**, puis la boutique des intégrations externes.
2. Cherchez **Brunt Blind Engine** et cliquez sur **Installer**.
3. Attendez le démarrage du conteneur : l'intégration apparaît dans la liste.

## Configuration

Ouvrez l'onglet **Configuration** et renseignez :

- **E-mail Brunt** et **Mot de passe Brunt** : le compte de l'application Brunt.
- **Intervalle de rafraîchissement (s)** : fréquence de lecture des stores (60 s minimum, 300 s par défaut).

Le bouton **Tester la connexion** vérifie le compte. Ouvrez ensuite l'onglet **Découverte** et ajoutez vos stores.

## Utilisation

Chaque moteur devient un appareil avec trois fonctions :

- **Position** (0 % fermé, 100 % ouvert) : glissez le curseur ou réglez-la dans une scène.
- **Ouvrir / fermer** : ouvre, ferme ou arrête le store.
- **Batterie** : niveau de batterie du moteur.

L'état est lu dans le cloud à l'intervalle choisi : un store manœuvré avec l'application ou la télécommande apparaît au rafraîchissement suivant.

## Scènes et tableaux de bord

- Déclencheurs : **Batterie de store faible** (batterie sous 20 %, émis une fois) et **Store déplacé** (un store s'est ouvert ou fermé hors de Gladys, avec le sens, la position et la position précédente).
- Actions : **Régler la position d'un store** (appareil et 0-100 %) et **Actualiser les stores**.
- Widget **Stores** : position et batterie de chaque store, avec un bouton d'actualisation.

## Remarques

L'intégration utilise l'API cloud non officielle de Brunt, comme l'intégration Home Assistant : Brunt peut la modifier sans préavis. Votre mot de passe est conservé par Gladys et n'est jamais écrit dans les journaux.

## Aide

Une question ou un problème ? Demandez sur le [forum de la communauté Gladys](https://community.gladysassistant.com) ou ouvrez un ticket sur le [dépôt GitHub](https://github.com/gboulvin/gladys-brunt-blind-engine/issues).
