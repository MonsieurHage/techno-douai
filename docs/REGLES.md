# Règles du jeu — Techno Douai

> Ce document est généré à partir du jeu (`js/data.js`) : il est identique à l’onglet **Règles** du menu (touche Échap). Pour le modifier, change les données du jeu puis lance `node tools/make-docs.mjs`.

## But du jeu

- Tu incarnes un(e) élève du collège Saint-Jean de Douai. Skynet, une IA malfaisante, corrompt peu à peu la ville : l’énergie, les données et les machines.
- Restaure les nœuds corrompus, fabrique des objets lowtech et vaincs le Noyau de Skynet au Beffroi. Chaque bonne réponse développe tes compétences de technologie, de la 5e à la 3e.

## Se déplacer

- Z Q S D (ou flèches) : marcher · Maj : courir · Espace : sauter · Souris : caméra (clique dans la fenêtre pour la capturer) · Molette : zoom de la caméra.
- E : interagir · F : monter dans un véhicule VTC (signalé « VTC ») / en descendre · R ou clic gauche : impulsion EMP · G : vélo-générateur portatif · M : plan de Douai · I : carnet de compétences · J : missions · Échap : menu.
- Les touches d’action sont reconnues telles qu’elles sont imprimées : le clavier peut être en AZERTY ou en QWERTY (la touche « M » ouvre le plan dans les deux cas).
- La carte est la vraie commune de Douai (plans OpenStreetMap). Tu ne peux pas en sortir : une barrière lumineuse marque sa limite. Tu commences devant l’entrée des élèves du collège, au 229 avenue du Maréchal Leclerc, portail ouvert.

## Les trois jauges

- Intégrité 🛡️ : tes points de vie. À 0, tu es ramené(e) au collège avec 60 % d’intégrité. Elle se régénère hors de danger (vite dans la cour du collège).
- Énergie ⚡ : courir, conduire et lancer l’EMP en consomment. À 0, tu avances deux fois moins vite. Recharge-toi avec les recharges portatives ⚡ ramassées dans la rue (+30, réapparaissent au bout de 2 minutes), aux bornes solaires (une question à la clé), avec un vélo-générateur ou grâce à une éolienne.
- Corruption de Skynet ☠️ : elle monte avec le temps (environ 4 % par minute) et de 3 % à chaque erreur. À partir de 35 %, des drones apparaissent. À 100 %, Skynet prend le quartier et tu es ramené(e) au collège. Chaque bonne réponse (−2 %), nœud restauré (−6 %) et mission réussie (−8 %) la font baisser.

## Drones, EMP et zone protégée

- Les drones de Skynet te poursuivent et abîment ton intégrité quand ils sont à moins de 3 mètres. Une impulsion EMP (R ou clic gauche, 15 énergie) neutralise ceux qui sont à moins de 15 mètres.
- Neutraliser 5 drones rapporte un bonus de 40 XP. Dans la cour du collège (zone protégée), les drones n’entrent pas.

## Missions

- Missions principales : elles s’enchaînent (rencontrer, restaurer des nœuds, collecter, fabriquer, affronter le boss). Suis le repère ◆ et le faisceau lumineux ; le plan (M) montre l’objectif.
- Missions complémentaires, toujours disponibles : borne d’entraînement, recharge d’énergie, collecte lowtech, chasse aux drones.
- Après la victoire sur Skynet, la partie continue en mode libre : collecte, fabrique, progresse et grimpe au classement.

## Défis et questions

- Un défi est une série de questions de technologie : choix multiple (QCM), remise en ordre (clique les étapes dans le bon ordre) ou association (relie chaque élément à sa correspondance). Chaque réponse s’accompagne d’une explication.
- Il faut au moins 60 % de bonnes réponses (arrondi au supérieur) pour réussir un défi. Sinon, tu peux réessayer. Échap ou ✕ : abandonner (les questions déjà répondues comptent dans ton carnet).

## Lowtech et fabrication

- Ramasse les matériaux ♻️ dispersés dans toute la commune (bois, plastique, métal, carton, câbles) : ils réapparaissent au bout de 4 minutes.
- À l’atelier du collège, choisis un objet, réussis son défi de technologie et construis-le. Si le défi échoue, tes matériaux sont conservés. Chaque objet donne un bonus permanent : éolienne (énergie qui se régénère), récupérateur d’eau (+20 d’intégrité maximale), vélo-générateur (+40 énergie et 3 recharges portatives), cage de Faraday (dégâts des drones divisés par 2).

## Borne d’entraînement

- Dans le hall du collège, la borne te laisse choisir l’une des 9 compétences du programme. 5 questions de ton niveau, +6 XP par bonne réponse, aucune pénalité : parfait pour réviser avant un nœud ou le boss.

## XP, points et niveaux

- Bonne réponse : 10 XP + 2 XP par bonne réponse consécutive (jusqu’à +10), et 10 points + 2 points par bonne réponse consécutive (jusqu’à +20). Une erreur remet la série à zéro.
- Ramasser un matériau : 3 XP. Fabriquer un objet : 40 XP et 80 points. Mission réussie : son XP. Chaque badge : 25 points.
- Niveau n atteint à 40 × (n − 1)² XP (niveau 2 à 40 XP, niveau 3 à 160 XP, niveau 4 à 360 XP…). À chaque niveau, ton intégrité est restaurée et tu gagnes 30 d’énergie.

## Carnet de compétences

- Le carnet liste les 9 compétences du programme de technologie du cycle 4 (BO n° 9 du 29 février 2024), regroupées en 3 thèmes, et leurs connaissances.
- Niveau de maîtrise d’une connaissance : non évaluée · à consolider · en progrès (au moins 2 bonnes réponses et 55 % de réussite) · maîtrisée (au moins 4 bonnes réponses et 80 % de réussite).

## Niveaux 5e / 4e / 3e

- À l’inscription, tu choisis ton niveau. En 5e, tu rencontres les connaissances de 5e ; en 4e, celles de 5e et de 4e ; en 3e, tout le programme du cycle. Tu peux changer de niveau à tout moment dans Options.

## Comptes, sauvegarde et classement

- Pseudo de 3 à 16 caractères (lettres, chiffres, _ ou -) et mot de passe d’au moins 6 caractères.
- Ta progression (expérience, score, carnet de compétences, matériaux, position) est sauvegardée automatiquement toutes les 15 secondes et quand tu quittes. Le classement affiche les meilleurs scores.

---

# Aide-mémoire

## Commandes

| Action | Touche |
| --- | --- |
| Marcher | Z Q S D ou flèches |
| Courir (consomme de l’énergie) | Maj |
| Sauter | Espace |
| Caméra | Souris (clique dans la fenêtre) · molette : zoom |
| Interagir (parler, ramasser, recharger, atelier…) | E |
| Monter dans / descendre d’un véhicule | F |
| Impulsion EMP (15 énergie) | R ou clic gauche |
| Vélo-générateur portatif (+40 énergie) | G |
| Plan de Douai | M |
| Carnet de compétences | I |
| Missions | J |
| Menu (règles, profil, options, classement) | Échap |

## Niveaux

| Niveau | XP nécessaires |
| --- | --- |
| 1 | 0 |
| 2 | 40 |
| 3 | 160 |
| 4 | 360 |
| 5 | 640 |
| 6 | 1000 |
| 7 | 1440 |
| 8 | 1960 |
| 9 | 2560 |
| 10 | 3240 |
| 12 | 4840 |
| 15 | 7840 |
| 20 | 14440 |

Formule : niveau *n* atteint à 40 × (*n* − 1)² XP.

## Missions principales

| N° | Titre | Objectifs | XP |
| --- | --- | --- | --- |
| 1 | Bienvenue à Saint-Jean | parler à Mme Volta | 60 |
| 2 | Première alerte | restaurer le nœud corrompu près de la gare (2 questions) | 90 |
| 3 | Matériaux lowtech | collecter 3 × Planche de palette ; collecter 3 × Bidon / bouteille ; collecter 1 × Ferraille ; fabriquer : Éolienne Savonius | 140 |
| 4 | Cyberattaque | restaurer le nœud corrompu près de l’hôtel de ville (3 questions) | 160 |
| 5 | Panne générale | restaurer le nœud corrompu le long de la Scarpe (3 questions) | 180 |
| 6 | Concevoir pour Douai | collecter 1 × Carton ; collecter 3 × Bidon / bouteille ; collecter 1 × Planche de palette ; restaurer le nœud corrompu dans le parc (3 questions) ; fabriquer : Récupérateur d’eau de pluie | 200 |
| 7 | Programme le robot | restaurer le nœud corrompu place d’Armes (4 questions) | 220 |
| 8 | Ingénieur du vélo | collecter 3 × Ferraille ; collecter 2 × Câble récupéré ; collecter 2 × Planche de palette ; restaurer le nœud corrompu près de la gare (3 questions) ; fabriquer : Vélo-générateur | 240 |
| 9 | Bouclier et sobriété | collecter 2 × Carton ; collecter 3 × Ferraille ; collecter 1 × Câble récupéré ; restaurer le nœud corrompu près de l’hôtel de ville (3 questions) ; fabriquer : Cage de Faraday (bouclier anti-Skynet) | 260 |
| 10 | Skynet : l’affrontement | affronter le Noyau de Skynet au Beffroi (6 questions) | 600 |

## Missions complémentaires

- 🧠 **Borne d’entraînement** — Dans le hall du collège, choisis une compétence du programme et entraîne-toi pour gagner de l’XP.
- ⚡ **Recharge d’énergie** — Utilise les bornes solaires (⚡) pour recharger ton énergie en répondant à une question.
- ♻️ **Collecte lowtech** — Ramasse bois, plastique, métal, carton et câbles (♻️) pour fabriquer des objets à l’atelier.
- 🛰️ **Chasse aux drones** — Neutralise 5 drones de Skynet avec l’impulsion EMP (R ou clic gauche).

## Objets lowtech (atelier du collège)

| Objet | Matériaux | Effet | Défi |
| --- | --- | --- | --- |
| 🌀 Éolienne Savonius | 3 × Planche de palette, 3 × Bidon / bouteille, 1 × Ferraille | Régénération d’énergie permanente | 2 questions |
| 💧 Récupérateur d’eau de pluie | 3 × Bidon / bouteille, 1 × Planche de palette, 1 × Carton | +20 d’intégrité maximale | 2 questions |
| 🚲 Vélo-générateur | 3 × Ferraille, 2 × Planche de palette, 2 × Câble récupéré | +40 d’énergie immédiate, puis 3 recharges portatives (touche G) | 2 questions |
| 🛡️ Cage de Faraday (bouclier anti-Skynet) | 3 × Ferraille, 2 × Carton, 1 × Câble récupéré | Dégâts des drones divisés par 2 | 2 questions |

## Matériaux à collecter

- 🪵 Planche de palette
- 🧴 Bidon / bouteille
- 🔩 Ferraille
- 📦 Carton
- 🔌 Câble récupéré

## Badges

| Badge | Condition |
| --- | --- |
| Apprenti ingénieur | Atteindre le niveau 3 |
| Ingénieur | Atteindre le niveau 6 |
| Polyvalent | Répondre à au moins une question de chacune des 9 compétences |
| Bon élève | 25 connaissances au niveau « en progrès » ou mieux |
| Maître lowtech | Fabriquer les 4 objets lowtech |
| Cyber-défenseur | Maîtriser la cybersécurité |
| Chasseur de drones | Neutraliser 10 drones |
| Marcheur | Parcourir 5 km à pied dans Douai |
| Vainqueur de Skynet | Avoir détruit le Noyau au Beffroi |
