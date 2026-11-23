# Techno Douai

**RPG 3D de technologie (5e → 3e) dans les vraies rues de Douai.**
Tu es élève au collège Saint-Jean. Skynet, une IA malfaisante, corrompt peu à peu la ville : l’énergie, les données, les machines.
Ta seule arme : ce que tu as compris en technologie. Un jeu qui tourne dans le navigateur, sans installation, et qui se publie gratuitement sur **GitHub Pages**.

| | |
|---|---|
| **La ville** | La commune de Douai, jusqu’à sa limite : rues, boulevards, bâtiments, commerces (enseignes avec leur vrai nom), canal et Scarpe, parcs, voie ferrée, lampadaires, passages piétons, arbres. Données OpenStreetMap. |
| **Le collège** | Collège Saint-Jean : tu pars de **l’entrée des élèves, au 229 avenue du Maréchal Leclerc**, portail grand ouvert, porte principale ouverte sur le hall. |
| **Le jeu** | Vue à la troisième personne façon GTA (personnage à casquette et veste, véhicules électriques, cycle jour/nuit, mini-carte, plan, GPS vers l’objectif). 10 missions principales et 4 missions complémentaires (borne d’entraînement, recharge d’énergie, collecte de matériaux lowtech pour fabriquer éolienne, récupérateur d’eau, vélo-générateur et cage de Faraday, chasse aux drones), XP, niveaux, badges, score. |
| **Énergie & véhicules** | Des recharges portatives ⚡ sont à ramasser dans les rues (+30 énergie, réapparaissent au bout de 2 minutes). Les voitures que le joueur peut conduire portent « VTC ». |
| **Le programme** | Les **9 compétences** du programme de technologie du cycle 4 (**BO n° 9 du 29 février 2024**), 55 connaissances, 131 questions (QCM, remise en ordre, association) filtrées par niveau 5e ⊂ 4e ⊂ 3e, avec un carnet de compétences. |
| **L’antagoniste** | **Skynet** : sa corruption monte avec le temps et à chaque erreur, ses drones te poursuivent, son Noyau t’attend au Beffroi. |
| **Les comptes** | Pseudo + mot de passe, expérience et score sauvegardés. Mode local (aucune configuration) ou mode en ligne avec classement ([docs/SUPABASE.md](docs/SUPABASE.md)). |

Règles complètes : [docs/REGLES.md](docs/REGLES.md) (aussi dans le jeu : touche Échap → Règles) · Programme couvert : [docs/PROGRAMME.md](docs/PROGRAMME.md).

---

## 1. Publier le jeu sur GitHub Pages (5 minutes)

1. Crée un dépôt GitHub **public** (GitHub Pages est gratuit pour les dépôts publics).
2. Envoie-y **tout le contenu de ce dossier**, y compris le dossier caché `.github` (c’est lui qui contient le déploiement automatique). Avec Git :
   ```bash
   git init -b main && git add -A && git commit -m "Techno Douai"
   git remote add origin https://github.com/<ton-compte>/<ton-depot>.git
   git push -u origin main
   ```
   Sans Git : sur github.com, « Add file → Upload files » et glisse le contenu du dossier (pense aux fichiers cachés : `.github/workflows/pages.yml`, `.nojekyll`).
3. Dans le dépôt : **Settings → Pages → Build and deployment → Source : « GitHub Actions »**.
4. Onglet **Actions** → « Déploiement GitHub Pages » → *Run workflow* (il se lance aussi à chaque push sur `main` et chaque lundi). Au bout de 2 à 5 minutes, le site est en ligne à l’adresse `https://<ton-compte>.github.io/<ton-depot>/`.

Ce que fait le workflow : il **télécharge les plans de toute la commune de Douai** (OpenStreetMap), **localise l’entrée du 229 avenue du Maréchal Leclerc** avec le géocodeur officiel (Base Adresse Nationale / IGN), installe une copie locale de **three.js r160**, vérifie les données pédagogiques puis publie le site. Si une de ces étapes échoue (serveur Overpass surchargé, par exemple), le site est quand même publié : le jeu télécharge alors les plans au premier chargement (1 à 2 minutes, puis mis en cache dans le navigateur) et prend three.js sur le CDN jsDelivr. Pour garder une copie de secours des plans dans le dépôt : `npm run data`, puis commite `data/douai.osm.json` et `data/college.json`.

## 2. Essayer en local

```bash
python3 -m http.server 8080        # ou : npm run serve   → http://localhost:8080
```

Il faut un petit serveur web (le fichier `index.html` ne fonctionne pas ouvert directement, à cause des modules JavaScript). Sans rien d’autre, le jeu télécharge three.js (CDN) et les plans (Overpass) au premier lancement. Pour tout avoir en local, hors ligne ensuite :

```bash
node tools/fetch-osm.mjs     # plans de Douai + position du 229 av. du Maréchal Leclerc → data/
node tools/vendor-three.mjs  # three.js r160 → vendor/three/
```

## 3. Comptes, sauvegarde, classement

- **Mode local (par défaut)** : le compte et la progression restent dans le navigateur (`localStorage`). Le mot de passe est haché (PBKDF2-SHA-256, 150 000 itérations, sel aléatoire) et jamais stocké en clair. Le classement ne montre que les comptes de cet ordinateur.
- **Mode en ligne (Supabase, gratuit)** : comptes, sauvegarde et classement partagés entre tous les joueurs et tous les appareils. Mise en place en 10 minutes : [docs/SUPABASE.md](docs/SUPABASE.md).
- La progression est sauvegardée automatiquement toutes les 15 secondes, à chaque événement important et quand on quitte la page.
- ⚠ Le jeu s’exécute dans le navigateur : un élève motivé peut modifier son propre score. C’est sans importance en classe ; pour un classement infalsifiable, il faudrait valider les scores côté serveur.

## 4. Les plans de Douai et l’entrée du collège

**Chargement des plans**, dans l’ordre : `data/douai.osm.json` (écrit au déploiement) → cache du navigateur (30 jours) → OpenStreetMap en direct (Overpass) → à défaut, une **ville de secours** générée (le joueur en est prévenu).

**Ce qui est reproduit à partir d’OpenStreetMap** : le tracé exact et la largeur des voies, les emprises des bâtiments (avec cours intérieures), leur hauteur (étiquettes `building:levels` / `height`, estimée selon le type sinon), leurs couleurs (`building:colour`, `roof:colour` quand elles existent), la forme des toits, les commerces et services nommés (enseigne portant le vrai nom, tournée vers la rue), l’eau, les parcs et jardins, les voies ferrées, les arbres, les lampadaires et passages piétons, et la **limite administrative** de la commune (barrière lumineuse infranchissable). Les façades sont des textures générées (pas de photos) : « à l’identique » veut dire « fidèle aux données cartographiques », pas « copie photographique ».

**Le collège Saint-Jean** est une reconstitution stylisée (aucun modèle 3D public n’existe) : mur d’enceinte et portail ouvert dont la plaque indique « 229 av. du Maréchal Leclerc » et « Entrée des élèves », cour, bâtiment principal à la porte ouverte, hall, atelier de technologie, borne d’entraînement. Son emplacement est trouvé automatiquement, dans cet ordre : `data/college.json` → balise `addr:housenumber=229` dans OpenStreetMap → géocodeur officiel (IGN, puis Base Adresse Nationale) → à défaut, la voie « Leclerc » la plus proche. Le portail est toujours perpendiculaire à l’avenue et tourné vers elle. L’onglet **À propos** du menu indique quelle méthode a servi. Pour imposer un point précis (latitude et longitude WGS84 relevées sur une carte), renseigne `forcer` dans la section `college` de `js/config.js` : `forcer: { lat: …, lon: … }`.

## 5. Contenu pédagogique

- Tout est dans `js/data.js` : thèmes, compétences, connaissances (`NOTIONS`), questions (`QUESTIONS`), missions, recettes lowtech, badges, règles.
- Ajouter une question = ajouter une ligne dans `QUESTIONS`, avec l’identifiant de la connaissance visée (`n`, voir `NOTIONS`) et le niveau (`lv`) :
  ```js
  Q('chaine-e', '4e', 'Énoncé ?', 'Bonne réponse', ['Faux 1', 'Faux 2', 'Faux 3'], 'Explication affichée après la réponse.'),   // QCM (la bonne réponse est écrite en premier ; l’interface mélange)
  O('cycle', '5e', 'Remets dans l’ordre…', ['Étape 1', 'Étape 2', 'Étape 3'], 'Explication.'),                                       // remise en ordre (écrire dans le bon ordre)
  M('energies', '4e', 'Associe…', [['Soleil', 'Panneau photovoltaïque'], ['Vent', 'Éolienne']], 'Explication.'),                     // association
  ```
- Après une modification : `node tools/check-data.mjs` (cohérence : identifiants, niveaux, réponses, explications, couverture du programme) puis `node tools/make-docs.mjs` (régénère `docs/REGLES.md` et `docs/PROGRAMME.md`).
- ⚠ **À faire valider par un·e enseignant·e de technologie** : les intitulés des 9 compétences reprennent le programme officiel, mais la liste détaillée des connaissances et leur répartition 5e / 4e / 3e sont une synthèse (voir la note de fiabilité de [docs/PROGRAMME.md](docs/PROGRAMME.md)).

## 6. Contenu du dépôt

```
index.html               page unique (écran de connexion, HUD, fenêtres) ; charge three.js en local ou via le CDN
css/style.css            interface (verre dépoli, HUD, menus, adaptée aux petits écrans)
js/main.js               boucle de jeu, joueur, caméra, missions, drones, EMP, véhicules, plan, jour/nuit
js/world.js              ville 3D : voies, bâtiments, commerces, eau, parcs, limite communale, collège Saint-Jean
js/osm.js  query.js      chargement des plans (fichier, cache, Overpass), projection, localisation du 229
js/entities.js           personnage, véhicules, drones, bornes, matériaux, noyau de Skynet
js/ui.js                 fenêtres : dialogues, quiz (QCM / ordre / association), atelier, borne, plan, menu
js/data.js               programme, questions, missions, règles   ← le contenu pédagogique
js/auth.js  state.js     comptes (local ou Supabase), sauvegarde, niveaux, maîtrise
js/config.js             réglages (adresse du collège, serveurs, mode de comptes)
tools/                   fetch-osm.mjs · vendor-three.mjs · check-data.mjs · make-docs.mjs · make-icons.mjs
tests/                   banc d’essai (Playwright) : run.mjs · make-osm.mjs · stub-three/
docs/                    REGLES.md · PROGRAMME.md · SUPABASE.md
.github/workflows/       pages.yml : déploiement automatique sur GitHub Pages
```

## 7. Qualité et tests

```bash
npm install                      # ESLint et Playwright (puis : npx playwright install chromium)
npm run check                    # cohérence des données pédagogiques
npm run lint                     # analyse statique du code
npm test                         # parcours complet dans Chromium (≈ 1 min 30)
```

Le banc d’essai (`tests/run.mjs`) joue le jeu de bout en bout dans Chromium : chargement des plans, placement du portail ouvert, création de compte et refus des saisies invalides, traversée du portail à pied, dialogue, borne d’entraînement, recharge d’énergie, ramassage, les 10 missions et la victoire sur Skynet, atelier, plan, menu et ses onglets, drones et EMP, véhicule, traversée de toute la commune, audit des 131 questions (réponse juste et fausse), sauvegarde, reconnexion et déconnexion, plus les cas d’erreur : adresse trouvée par chaque méthode, ville de secours, WebGL absent, three.js introuvable, repli CDN, mode en ligne (Supabase simulé), petit écran. Des captures d’écran sont écrites dans `tests/out/`.

⚠ **Ce que ce banc d’essai ne prouve pas.** Il a été écrit dans un environnement sans accès Internet : il utilise un **simulateur de three.js** (`tests/stub-three`, avec un petit rasterizer logiciel pour les captures) et des **plans OpenStreetMap synthétiques** au même format qu’Overpass (`tests/make-osm.mjs`). Le rendu réel avec three.js r160 et la carte réelle de Douai n’ont donc **pas** été vus ; le premier lancement sur ta machine ou sur GitHub Pages est la vraie recette. Si quelque chose cloche, ouvre la console du navigateur (F12) et ajoute `?debug` à l’adresse pour exposer `window.TD` (état du jeu).

## 8. Limites connues

- Le rendu de vraies façades (photos, détails architecturaux) n’est pas possible avec les seules données OpenStreetMap : les bâtiments sont des volumes fidèles à leur emprise, avec des façades procédurales.
- Les voitures et piétons suivent les voies sans code de la route ; la physique est volontairement simple.
- Le jeu se joue au clavier et à la souris (pas de tactile). Les ordinateurs modestes peuvent choisir « Basse » qualité et une distance d’affichage courte (Échap → Options).
- Les scores sont enregistrés côté client (voir plus haut).

## 9. Crédits et licences

- Plans : © contributeurs [OpenStreetMap](https://www.openstreetmap.org/copyright), licence ODbL. Adresse : Base Adresse Nationale / Géoplateforme IGN (Licence Ouverte).
- 3D : [three.js](https://threejs.org) (licence MIT). Polices : Rajdhani et Inter (Google Fonts, licence OFL), chargées depuis Google Fonts ; sans connexion, le jeu utilise les polices du système.
- Programme : BO n° 9 du 29 février 2024 (technologie, cycle 4).
- Code du jeu : licence MIT (voir `LICENSE`).
- Skynet est un personnage de fiction de la série de films *Terminator* ; il n’est utilisé ici que comme nom d’antagoniste dans un projet éducatif sans but lucratif.
