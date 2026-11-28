// ============================================================
//  TECHNO DOUAI — contenu pédagogique
//
//  Source : programme de technologie du cycle 4, BO n° 9 du 29 février 2024
//  (3 thèmes, 9 compétences de fin de cycle, repères de progressivité 5e / 4e / 3e).
//  Les intitulés des compétences reprennent le texte officiel. Les « connaissances » sont
//  une synthèse fidèle des notions de l'annexe, regroupées par compétence : à recouper avec
//  l'annexe officielle https://www.education.gouv.fr/bo/2024/Hebdo9/MENE2402802A
//  (voir docs/PROGRAMME.md). Le niveau (niv) indique l'année où la notion est introduite.
// ============================================================
import { levelOf, maitrise } from './state.js';

export const NIVEAUX = { '5e': 1, '4e': 2, '3e': 3 };

export const THEMES = [
  { id: 'T1', court: 'OST', couleur: '#4cc9f0', nom: 'Les objets et les systèmes techniques : leurs usages et leurs interactions à découvrir et analyser' },
  { id: 'T2', court: 'SFC', couleur: '#f72585', nom: 'Structure, fonctionnement, comportement : des objets et des systèmes techniques à comprendre' },
  { id: 'T3', court: 'CCRI', couleur: '#ffbe0b', nom: 'Création, conception, réalisation, innovations : des objets à concevoir et à réaliser' }
];

export const COMPETENCES = [
  { id: 'C1', theme: 'T1', nom: 'Décrire les liens entre usages et évolutions technologiques des objets et des systèmes techniques' },
  { id: 'C2', theme: 'T1', nom: 'Décrire les interactions entre un objet ou un système technique, son environnement et les utilisateurs' },
  { id: 'C3', theme: 'T1', nom: 'Caractériser et choisir un objet ou un système technique selon différents critères' },
  { id: 'C4', theme: 'T2', nom: 'Décrire et caractériser l’organisation interne d’un objet ou d’un système technique et ses échanges avec son environnement (énergies, données)' },
  { id: 'C5', theme: 'T2', nom: 'Identifier un dysfonctionnement d’un objet technique et y remédier' },
  { id: 'C6', theme: 'T2', nom: 'Comprendre et modifier un programme associé à une fonctionnalité d’un objet ou d’un système technique' },
  { id: 'C7', theme: 'T3', nom: 'Imaginer, concevoir et réaliser une ou des solutions en réponse à un besoin, à des exigences (de développement durable, par exemple) ou à la nécessité d’améliorations dans une démarche de créativité' },
  { id: 'C8', theme: 'T3', nom: 'Valider les solutions techniques par des simulations ou par des protocoles de tests' },
  { id: 'C9', theme: 'T3', nom: 'Concevoir, écrire, tester et mettre au point un programme' }
];

const N = (id, c, niv, nom) => ({ id, c, niv, nom });
export const NOTIONS = [
  // C1
  N('besoins', 'C1', '5e', 'Besoins, invention et innovation'),
  N('fonction', 'C1', '5e', 'Fonction d’usage, fonctions techniques et principe technique'),
  N('lignees', 'C1', '4e', 'Familles et lignées d’objets'),
  N('societe', 'C1', '4e', 'Contraintes sociétales et conditions d’usage'),
  N('durable', 'C1', '4e', 'Évolutions techniques et développement durable'),
  N('ia', 'C1', '3e', 'Intelligence artificielle : grands types, usages et biais'),
  // C2
  N('interacteurs', 'C2', '5e', 'Interacteurs : usagers, données, autres objets, environnement'),
  N('representations', 'C2', '5e', 'Modes de représentation : croquis, schéma, graphique'),
  N('algo-repr', 'C2', '4e', 'L’algorithme, mode de représentation d’un comportement'),
  N('normes', 'C2', '4e', 'Normes et cahier des charges'),
  N('ux', 'C2', '4e', 'Ergonomie et expérience utilisateur (UX)'),
  // C3
  N('notice', 'C3', '5e', 'Notice et documentation technique'),
  N('impacts', 'C3', '5e', 'Impacts environnementaux d’un objet'),
  N('cycle', 'C3', '5e', 'Cycle de vie et économie circulaire'),
  N('indices', 'C3', '4e', 'Indices énergétique et de réparabilité'),
  N('piliers', 'C3', '4e', 'Les trois piliers du développement durable'),
  N('choix', 'C3', '3e', 'Choisir un objet selon des critères argumentés'),
  // C4
  N('energies', 'C4', '5e', 'Formes et conversions d’énergie'),
  N('chaine-e', 'C4', '5e', 'Chaîne d’énergie'),
  N('chaine-i', 'C4', '5e', 'Chaîne d’information'),
  N('materiaux', 'C4', '5e', 'Matériaux et propriétés'),
  N('micro', 'C4', '4e', 'Capteurs, microcontrôleurs et interfaces'),
  N('reseaux', 'C4', '4e', 'Données et réseaux locaux'),
  N('cyber', 'C4', '4e', 'Cybersécurité et protection des données'),
  N('meca', 'C4', '4e', 'Transmission et transformation de mouvements'),
  N('structures', 'C4', '3e', 'Comportement mécanique des structures'),
  // C5
  N('securite', 'C5', '5e', 'Sécurité en atelier'),
  N('composants', 'C5', '5e', 'Composants, remplacement et réparation guidée'),
  N('fiabilite', 'C5', '4e', 'Fiabilité et durabilité'),
  N('diagnostic', 'C5', '4e', 'Démarche de diagnostic et de dépannage'),
  N('procedes', 'C5', '4e', 'Procédés de fabrication et de mise en forme'),
  N('production', 'C5', '4e', 'Moyens de production et machines à commande numérique'),
  // C6
  N('blocs', 'C6', '5e', 'Programmation par blocs'),
  N('variables', 'C6', '5e', 'Variables et opérateurs'),
  N('conditions', 'C6', '5e', 'Conditions'),
  N('boucles', 'C6', '5e', 'Boucles'),
  N('evenements', 'C6', '4e', 'Événements, entrées et sorties'),
  N('listes', 'C6', '3e', 'Listes'),
  // C7
  N('cdc', 'C7', '5e', 'Besoin et cahier des charges'),
  N('planif', 'C7', '4e', 'Planification des tâches'),
  N('ecoconception', 'C7', '4e', 'Écoconception'),
  N('choix-mat', 'C7', '4e', 'Choix des matériaux et des sources d’énergie'),
  N('assemblage', 'C7', '4e', 'Assemblage de constituants'),
  N('modelisation', 'C7', '4e', 'Croquis et modélisation 3D'),
  N('revues', 'C7', '3e', 'Revues de projet'),
  N('lowtech', 'C7', '3e', 'Créativité et démarche lowtech'),
  // C8
  N('tenue', 'C8', '4e', 'Tenue mécanique des matériaux'),
  N('simulation', 'C8', '4e', 'Simulation numérique'),
  N('protocole', 'C8', '5e', 'Protocole de test'),
  N('perf', 'C8', '3e', 'Validation des performances'),
  N('exigences', 'C8', '3e', 'Exigences issues des normes et du cahier des charges'),
  // C9
  N('traduction', 'C9', '4e', 'De l’algorithme au programme'),
  N('debogage', 'C9', '5e', 'Test et mise au point (débogage)'),
  N('modularite', 'C9', '4e', 'Modularité : sous-programmes et fonctions'),
  N('structuration', 'C9', '3e', 'Structuration et lisibilité du code')
];
// code d'affichage : C4.3 = 3e connaissance de la compétence 4
{ const cnt = {}; for (const n of NOTIONS) { cnt[n.c] = (cnt[n.c] || 0) + 1; n.code = n.c + '.' + cnt[n.c]; } }

export const notionOf = id => NOTIONS.find(n => n.id === id);
export const competenceOf = id => COMPETENCES.find(c => c.id === notionOf(id).c);
export const themeOfNotion = id => THEMES.find(t => t.id === competenceOf(id).theme);

// ------------------------------------------------------------
//  Banque de questions — la bonne réponse est toujours écrite en premier,
//  l'interface mélange l'ordre à l'affichage.
// ------------------------------------------------------------
const Q = (n, lv, q, good, bad, e) => ({ n, lv, t: 'qcm', q, o: [good, ...bad], a: 0, e });
const O = (n, lv, q, items, e) => ({ n, lv, t: 'order', q, items, e });
const M = (n, lv, q, pairs, e) => ({ n, lv, t: 'match', q, pairs, e });

export const QUESTIONS = [
  // ===== C1 — usages et évolutions =====
  Q('besoins', '5e', 'Quelle est la différence entre une invention et une innovation ?', 'Une invention est une nouveauté technique ; elle devient une innovation quand elle trouve des utilisateurs et se diffuse', ['Il n’y en a aucune : ce sont deux mots identiques', 'L’innovation est toujours plus ancienne que l’invention', 'L’invention ne concerne que les objets numériques'], 'Une invention devient une innovation lorsqu’elle est adoptée à grande échelle par des utilisateurs.'),
  O('besoins', '5e', 'Remets dans l’ordre chronologique ces moyens d’éclairage.', ['Lampe à huile', 'Ampoule à filament (incandescence)', 'Lampe fluocompacte', 'Éclairage à LED'], 'Chaque évolution répond à des besoins (économie d’énergie, durée de vie) grâce à de nouvelles technologies.'),
  Q('besoins', '4e', 'Le smartphone regroupe appareil photo, GPS, lampe, agenda… Cela illustre :', 'Une évolution où plusieurs fonctions sont regroupées dans un seul objet grâce aux progrès techniques', ['Une disparition de l’innovation', 'Un retour aux objets anciens', 'Une baisse du nombre de fonctions'], 'Les progrès techniques permettent de regrouper des fonctions dans un même objet.'),

  Q('fonction', '5e', 'Quelle est la fonction d’usage d’une lampe de bureau ?', 'Éclairer le plan de travail', ['Convertir l’énergie électrique en lumière', 'Être alimentée en 230 V', 'Posséder un interrupteur'], 'La fonction d’usage est le service rendu à l’utilisateur. Convertir l’énergie ou être alimentée sont des fonctions techniques qui permettent de la réaliser.'),
  M('fonction', '5e', 'Associe chaque notion à sa définition.', [['Fonction d’usage', 'Service rendu à l’utilisateur'], ['Fonction technique', 'Action réalisée par le système pour rendre ce service'], ['Principe technique', 'Solution choisie pour réaliser une fonction technique'], ['Contrainte', 'Limite à respecter (coût, taille, sécurité…)']], 'On passe du besoin à la fonction d’usage, puis aux fonctions techniques et aux principes retenus.'),
  Q('fonction', '4e', 'Deux objets ont la même fonction d’usage mais des principes techniques différents. Lesquels ?', 'Un sèche-linge électrique et un étendoir à linge', ['Deux sèche-linge électriques identiques', 'Un vélo et son casque', 'Une lampe et son interrupteur'], 'Les deux servent à sécher le linge (même fonction d’usage) : l’un par chaleur et ventilation, l’autre par air et soleil.'),

  Q('lignees', '4e', 'Une lignée d’objets désigne :', 'La suite des versions successives d’un même type d’objet au fil du temps', ['Un ensemble d’objets de la même couleur', 'Les objets d’un même magasin', 'Les objets fabriqués dans la même usine'], 'Exemple : du téléphone à cadran au smartphone, on suit une lignée d’objets.'),
  Q('lignees', '4e', 'Une famille d’objets regroupe des objets qui :', 'Répondent au même besoin avec des solutions techniques variées', ['Sont tous fabriqués avec le même matériau', 'Ont la même marque', 'Ont le même prix'], 'Exemple : la famille des moyens d’éclairage (bougie, lampe à LED, lampe solaire).'),

  Q('societe', '4e', 'Laquelle est une contrainte sociétale influençant la conception d’un objet ?', 'Une réglementation sur le recyclage des appareils électriques', ['La couleur préférée du concepteur', 'Le nombre de vis en stock dans l’atelier', 'La météo le jour de la fabrication'], 'Lois, normes, modes de vie et attentes de la société encadrent la conception.'),
  Q('societe', '3e', 'Pourquoi les voitures neuves intègrent-elles de plus en plus d’aides à la sécurité (freinage d’urgence…) ?', 'Pour répondre aux attentes de sécurité et aux réglementations', ['Pour augmenter le poids du véhicule', 'Pour supprimer toute maintenance', 'Parce que c’est plus facile à fabriquer'], 'Les évolutions techniques répondent à des besoins et à des contraintes sociétales.'),
  Q('societe', '4e', 'Un objet destiné à des personnes âgées a de grosses touches et un écran très lisible. Pourquoi ?', 'Pour s’adapter aux conditions d’usage et aux capacités des utilisateurs', ['Pour consommer moins d’énergie', 'Pour réduire son prix de fabrication', 'Pour calculer plus vite'], 'L’âge, le handicap ou l’environnement d’usage sont des contraintes qui orientent la conception.'),

  Q('durable', '4e', 'Pour réduire l’impact des objets sur l’environnement, une solution est de :', 'Les concevoir plus durables, réparables et recyclables', ['Les remplacer le plus souvent possible', 'Les emballer davantage', 'Les fabriquer avec plus de matières différentes'], 'Le développement durable influence la conception : durée de vie, réparabilité, recyclage.'),
  Q('durable', '4e', 'Le passage progressif de la voiture thermique à la voiture électrique illustre :', 'Une évolution technologique liée aux enjeux environnementaux', ['Un retour à des techniques anciennes', 'Une baisse de l’innovation', 'Une disparition des besoins de transport'], 'Réduire les émissions de gaz à effet de serre guide de nombreuses évolutions techniques.'),

  Q('ia', '3e', 'Qu’est-ce qu’un biais dans une IA ?', 'Une erreur systématique venant des données ou de la conception, qui favorise ou défavorise certains cas', ['Un composant électronique du processeur', 'La vitesse de calcul de la carte graphique', 'Une mise à jour du système'], 'Si les données d’apprentissage sont déséquilibrées, l’IA reproduit ce déséquilibre.'),
  M('ia', '3e', 'Associe chaque grand type d’IA à son principe.', [['IA à règles (système expert)', 'Applique des règles écrites par des humains'], ['Apprentissage automatique', 'Apprend des régularités à partir d’exemples'], ['IA générative', 'Produit de nouveaux textes, images ou sons'], ['Reconnaissance d’images', 'Classe des images selon ce qu’elles montrent']], 'Il faut garder son esprit critique : une IA peut se tromper et sa réponse doit être vérifiée.'),
  Q('ia', '3e', 'Une IA générative te propose une réponse très convaincante. Que faire ?', 'Vérifier l’information avec des sources fiables', ['La croire car une IA ne se trompe jamais', 'La copier sans la relire', 'La considérer comme fausse systématiquement'], 'Une IA peut produire des erreurs plausibles : il faut contrôler et citer ses sources.'),

  // ===== C2 — interactions =====
  Q('interacteurs', '5e', 'Parmi ces éléments, lequel est un interacteur d’un portail automatique ?', 'L’utilisateur avec sa télécommande', ['Le nom du fabricant', 'La couleur du portail', 'Le prix d’achat'], 'Les interacteurs sont les usagers, les données, les autres objets et l’environnement qui agissent avec l’objet.'),
  M('interacteurs', '5e', 'Porte automatique de supermarché : associe chaque interacteur à un exemple.', [['Utilisateur', 'La personne qui s’approche'], ['Environnement', 'La pluie, le vent, la lumière du jour'], ['Autre système', 'L’alarme incendie qui commande l’ouverture'], ['Données', 'Les informations envoyées par le capteur de présence']], 'Un objet technique est en relation permanente avec son environnement.'),

  M('representations', '5e', 'Associe chaque mode de représentation à son usage.', [['Croquis', 'Dessin à main levée pour exprimer vite une idée'], ['Schéma', 'Représentation simplifiée d’un fonctionnement'], ['Graphique', 'Courbe ou diagramme présentant des mesures'], ['Algorithme', 'Suite d’instructions décrivant un comportement']], 'Chaque représentation sert un but : imaginer, expliquer, mesurer, programmer.'),
  Q('representations', '5e', 'Quelle représentation convient pour montrer l’évolution d’une température au cours de la journée ?', 'Un graphique en courbe', ['Un croquis en perspective', 'Un schéma électrique', 'Une photographie'], 'Un graphique relie deux grandeurs (ici le temps et la température).'),

  Q('algo-repr', '4e', 'Un algorithme décrit :', 'Une suite d’actions et de décisions permettant de résoudre un problème', ['Uniquement la forme d’un boîtier', 'Le prix d’un logiciel', 'Une liste de composants électroniques'], 'On peut le représenter par un texte, un logigramme ou des blocs.'),
  Q('algo-repr', '4e', 'Algorithme d’un volet roulant :\nsi luminosité < 20 alors descendre le volet, sinon monter le volet.\nIl fait nuit (luminosité = 5). Que fait le volet ?', 'Il descend', ['Il monte', 'Il ne bouge pas', 'Il s’arrête à mi-hauteur'], '5 < 20 : la condition est vraie, donc le volet descend.'),

  Q('normes', '4e', 'À quoi sert une norme (par exemple le marquage CE ou NF) ?', 'À fixer des exigences communes de sécurité, de qualité ou de compatibilité', ['À imposer la couleur du produit', 'À fixer le prix de vente', 'À remplacer la notice'], 'Les normes encadrent la conception et rassurent l’utilisateur.'),
  Q('normes', '4e', 'Le cahier des charges fonctionnel exprime :', 'Les fonctions attendues, leurs critères et leurs niveaux d’exigence', ['Les plans de fabrication détaillés', 'La publicité du produit', 'La liste des clients'], 'Il décrit ce que doit faire l’objet, pas comment le fabriquer.'),

  Q('ux', '4e', 'L’expérience utilisateur (UX) désigne :', 'Ce que vit l’utilisateur quand il utilise un produit ou un service', ['Un type de processeur', 'Un format d’image', 'Une unité de mesure'], 'Une bonne UX rend l’objet simple, efficace et agréable à utiliser.'),
  Q('ux', '4e', 'Quel choix améliore l’ergonomie d’une application mobile ?', 'Des boutons assez grands et faciles à atteindre avec le pouce', ['Des textes très petits pour gagner de la place', 'Dix menus imbriqués', 'Un texte de la même couleur que le fond'], 'L’ergonomie adapte l’objet aux capacités de l’utilisateur.'),

  // ===== C3 — caractériser et choisir =====
  Q('notice', '5e', 'Que trouve-t-on généralement dans la notice d’un appareil ?', 'Des consignes d’utilisation, de montage, d’entretien et de sécurité', ['Le code source secret', 'La liste des clients du magasin', 'Le brevet complet'], 'La notice et la documentation technique aident à utiliser et réparer en sécurité.'),
  Q('notice', '5e', 'Un pictogramme de danger électrique sur un appareil sert à :', 'Alerter l’utilisateur d’un risque', ['Décorer le boîtier', 'Indiquer la marque', 'Donner la couleur'], 'Les pictogrammes sont normalisés pour être compris par tous.'),

  Q('impacts', '5e', 'Quelle action réduit l’impact environnemental d’un objet numérique ?', 'Le garder plus longtemps et le réparer en cas de panne', ['Le remplacer chaque année', 'Le laisser toujours allumé', 'Multiplier les accessoires'], 'La fabrication est l’étape la plus polluante : prolonger la durée de vie réduit l’impact.'),
  Q('impacts', '5e', 'L’extraction des matières premières nécessaires à un smartphone provoque surtout :', 'Une consommation de ressources et d’énergie, et des pollutions', ['Aucun impact car l’objet est léger', 'Uniquement un impact positif', 'Seulement du bruit'], 'Tout objet a un impact sur l’environnement à chaque étape de son cycle de vie.'),

  O('cycle', '5e', 'Remets dans l’ordre les étapes du cycle de vie d’un objet technique.', ['Conception', 'Fabrication', 'Distribution', 'Utilisation', 'Fin de vie (réemploi, recyclage)'], 'Du besoin à la fin de vie : on cherche à limiter l’impact à chaque étape.'),
  Q('cycle', '5e', 'Le recyclage consiste à :', 'Réutiliser la matière d’un objet usagé pour fabriquer de nouveaux produits', ['Réparer l’objet pour le réutiliser tel quel', 'Jeter l’objet en décharge', 'Garder l’objet inutilisé à la cave'], 'Réparer ou réemployer un objet est encore préférable au recyclage.'),

  Q('indices', '4e', 'Sur l’étiquette énergie européenne actuelle, les appareils sont classés de :', 'A (très économe) à G (très énergivore)', ['G (très économe) à A (très énergivore)', '1 à 100 sans signification', 'Bleu à rouge selon le prix'], 'Plus la lettre est proche de A, moins l’appareil consomme pour un même service.'),
  Q('indices', '4e', 'L’indice de réparabilité affiché sur certains produits est une note sur :', '10', ['5', '100', '20'], 'Plus la note est élevée, plus le produit est facile à démonter et à réparer (documentation, pièces détachées…).'),

  Q('piliers', '4e', 'Les trois piliers du développement durable sont :', 'Environnemental, social et économique', ['Technique, esthétique et pratique', 'Énergétique, mécanique et numérique', 'Local, national et mondial'], 'Un produit durable doit respecter l’environnement, les personnes et être économiquement viable.'),
  Q('piliers', '4e', 'Un produit éco-conçu, fabriqué dans de bonnes conditions de travail et vendu à un prix accessible respecte :', 'Les trois piliers du développement durable', ['Seulement le pilier économique', 'Seulement le pilier environnemental', 'Aucun pilier'], 'Environnement + social + économie : les trois piliers sont réunis.'),

  Q('choix', '3e', 'Pour choisir entre deux produits, un argument solide consiste à :', 'Comparer des critères mesurables : coût, performances, durée de vie, impact environnemental', ['Choisir le plus cher', 'Choisir la marque la plus connue sans comparer', 'Se fier à la publicité'], 'Un choix argumenté repose sur des critères explicites.'),
  Q('choix', '3e', 'Un produit A coûte 100 € et dure 5 ans ; un produit B coûte 150 € et dure 10 ans. Quel est le coût par an ?', 'A : 20 €/an ; B : 15 €/an', ['A : 15 €/an ; B : 20 €/an', 'A et B : 25 €/an', 'A : 500 €/an ; B : 1 500 €/an'], '100 ÷ 5 = 20 et 150 ÷ 10 = 15 : le produit B est plus économique sur la durée.'),

  // ===== C4 — organisation interne, énergies et données =====
  Q('energies', '5e', 'Une éolienne convertit :', 'L’énergie cinétique du vent en énergie électrique', ['L’énergie chimique en énergie thermique', 'L’énergie électrique en énergie lumineuse', 'La chaleur en énergie sonore'], 'Une éolienne entraîne un générateur qui produit de l’électricité.'),
  M('energies', '5e', 'Associe chaque composant à sa conversion d’énergie.', [['Panneau photovoltaïque', 'Lumière → électricité'], ['Moteur électrique', 'Électricité → mouvement'], ['Résistance chauffante', 'Électricité → chaleur'], ['Haut-parleur', 'Électricité → son']], 'Un convertisseur transforme une forme d’énergie en une autre.'),

  O('chaine-e', '5e', 'Remets dans l’ordre les fonctions de la chaîne d’énergie.', ['Alimenter', 'Distribuer', 'Convertir', 'Transmettre', 'Agir'], 'Alimenter → distribuer → convertir → transmettre → agir sur la matière d’œuvre.'),
  Q('chaine-e', '5e', 'Dans une lampe torche, la pile remplit la fonction :', 'Alimenter', ['Convertir', 'Transmettre', 'Distribuer'], 'La pile fournit l’énergie ; l’interrupteur distribue ; l’ampoule convertit l’énergie électrique en lumière.'),

  O('chaine-i', '5e', 'Remets dans l’ordre les fonctions de la chaîne d’information.', ['Acquérir', 'Traiter', 'Communiquer'], 'Le capteur acquiert, l’unité de traitement traite, l’interface communique ou commande.'),
  M('chaine-i', '5e', 'Associe chaque composant à sa fonction dans la chaîne d’information.', [['Capteur de température', 'Acquérir une mesure'], ['Bouton-poussoir', 'Acquérir une consigne'], ['Microcontrôleur', 'Traiter l’information'], ['Écran d’affichage', 'Communiquer un résultat']], 'Chaque composant est rattaché à une fonction de la chaîne.'),

  Q('materiaux', '5e', 'Quelle propriété est essentielle pour le fil d’un câble électrique ?', 'La conductivité électrique', ['La transparence', 'La flottabilité', 'La couleur'], 'Le cuivre est très utilisé pour sa conductivité.'),
  M('materiaux', '5e', 'Associe chaque matériau à une caractéristique.', [['Bois', 'Matériau naturel et renouvelable'], ['Acier', 'Métal résistant et recyclable'], ['PET', 'Plastique recyclable (bouteilles)'], ['Cuivre', 'Excellent conducteur électrique']], 'Le choix d’un matériau dépend de ses propriétés et de son impact.'),
  Q('materiaux', '4e', 'Un matériau composite est :', 'L’association de plusieurs matériaux pour combiner leurs propriétés', ['Un matériau toujours naturel', 'Un métal pur', 'Un plastique sans additif'], 'Exemple : fibre de verre + résine.'),

  Q('micro', '4e', 'Quel capteur détecte un obstacle sans contact ?', 'Un capteur à ultrasons', ['Un servomoteur', 'Une résistance chauffante', 'Un haut-parleur'], 'Il mesure le temps d’aller-retour d’une onde sonore pour calculer la distance.'),
  Q('micro', '4e', 'Un microcontrôleur lit un capteur puis commande une LED ou un moteur. La LED et le moteur sont :', 'Des actionneurs reliés aux sorties', ['Des capteurs reliés aux entrées', 'Des sources d’énergie', 'Des mémoires de stockage'], 'Entrées : capteurs. Sorties : actionneurs (LED, moteur, buzzer…).'),
  Q('micro', '4e', 'Une carte micro:bit possède des capteurs intégrés comme :', 'Un accéléromètre, une boussole et un capteur de température', ['Un lecteur de cartes', 'Un scanner 3D', 'Une caméra thermique'], 'Ils permettent de programmer rapidement des objets interactifs.'),

  Q('reseaux', '4e', 'Une adresse IP sert à :', 'Identifier un appareil sur un réseau', ['Mesurer une tension électrique', 'Alimenter un routeur', 'Fabriquer une pièce'], 'Chaque appareil connecté a une adresse pour recevoir les bonnes données.'),
  Q('reseaux', '4e', 'Dans un réseau local, quel équipement relie plusieurs ordinateurs par câbles ?', 'Un commutateur (switch)', ['Un capteur de pression', 'Une imprimante 3D', 'Un servomoteur'], 'Le switch distribue les données entre les appareils d’un même réseau local ; le routeur relie ce réseau à Internet.'),
  Q('reseaux', '3e', 'Un fichier de données organisé en tableau (CSV) est structuré en :', 'Lignes (enregistrements) et colonnes (champs)', ['Blocs de couleur', 'Courbes uniquement', 'Fichiers audio'], 'Structurer les données permet de les trier, de les filtrer et de les analyser.'),

  Q('cyber', '4e', 'Quel mot de passe est le plus robuste ?', 'Une longue phrase de passe mêlant lettres, chiffres et symboles', ['12345678', 'azerty', 'Le prénom de mon chien'], 'La longueur et la diversité des caractères rendent la devinette très difficile.'),
  Q('cyber', '4e', 'Le hameçonnage (phishing) consiste à :', 'Tromper l’utilisateur pour lui voler des informations', ['Chauffer un processeur', 'Compresser des fichiers', 'Sauvegarder des données'], 'Ne clique pas sur un lien suspect et ne donne jamais tes identifiants.'),
  Q('cyber', '3e', 'Un pare-feu (firewall) permet de :', 'Filtrer les communications entrantes et sortantes d’un réseau', ['Refroidir un serveur', 'Imprimer en 3D', 'Réparer un câble'], 'Il bloque les connexions non autorisées.'),
  Q('cyber', '3e', 'Pourquoi faut-il faire les mises à jour de sécurité ?', 'Elles corrigent des failles que des attaquants pourraient exploiter', ['Elles ralentissent toujours l’appareil', 'Elles changent seulement les couleurs', 'Elles servent à la publicité'], 'Une faille connue et non corrigée est une porte ouverte.'),

  Q('meca', '4e', 'Un pignon moteur de 10 dents entraîne une roue de 40 dents. La vitesse de la roue est :', '4 fois plus faible', ['4 fois plus grande', 'Identique', 'Nulle'], 'Rapport de transmission = 10/40 = 1/4 : la vitesse est divisée par 4 (le couple est multiplié par 4, sans pertes).'),
  M('meca', '4e', 'Associe chaque mécanisme à sa fonction.', [['Poulie-courroie', 'Transmet une rotation entre deux axes éloignés'], ['Engrenage', 'Transmet une rotation avec un rapport de vitesse'], ['Bielle-manivelle', 'Transforme une rotation en translation alternative'], ['Pignon-crémaillère', 'Transforme une rotation en translation']], 'Transmission : même type de mouvement. Transformation : le mouvement change de nature.'),
  Q('meca', '3e', 'Un pignon de 12 dents tourne à 300 tr/min et entraîne une roue de 36 dents. La roue tourne à :', '100 tr/min', ['900 tr/min', '36 tr/min', '300 tr/min'], '300 × 12 ÷ 36 = 100 tr/min.'),

  Q('structures', '3e', 'Quelle forme est indéformable dans une structure articulée ?', 'Le triangle', ['Le carré articulé', 'Le rectangle articulé', 'Le losange articulé'], 'On triangule les structures pour les rigidifier (ponts, pylônes, charpentes).'),
  Q('structures', '3e', 'Un câble de pont suspendu travaille surtout en :', 'Traction', ['Compression', 'Torsion', 'Flambage'], 'Les câbles sont tendus : ils travaillent en traction.'),
  Q('structures', '3e', 'Une planche posée sur deux appuis et chargée en son milieu travaille principalement en :', 'Flexion', ['Traction pure', 'Torsion', 'Cisaillement uniquement'], 'Elle se courbe : c’est de la flexion.'),

  // ===== C5 — dysfonctionnement =====
  Q('securite', '5e', 'Avant d’utiliser une machine à l’atelier, il faut :', 'Connaître les consignes, porter les protections adaptées et avoir l’accord de l’enseignant', ['Courir pour gagner du temps', 'Retirer les protections', 'Utiliser la machine à plusieurs en même temps'], 'La sécurité passe avant tout.'),
  M('securite', '5e', 'Associe chaque panneau de sécurité à sa signification.', [['Triangle jaune', 'Danger'], ['Rond rouge barré', 'Interdiction'], ['Rond bleu', 'Obligation (ex. lunettes de protection)'], ['Carré vert', 'Secours ou évacuation']], 'Les formes et les couleurs des panneaux sont normalisées.'),

  Q('composants', '5e', 'Une lampe ne s’allume plus et l’ampoule est reconnue défectueuse. Que faire ?', 'La remplacer par une ampoule équivalente en suivant les consignes', ['Jeter toute la lampe sans vérifier', 'Retirer l’interrupteur', 'Monter une ampoule de puissance bien supérieure'], 'Réparer en remplaçant le composant défectueux est plus durable que tout jeter.'),
  Q('composants', '5e', 'Avant de remplacer un composant électrique, on doit d’abord :', 'Mettre hors tension (débrancher)', ['Toucher les fils pour vérifier', 'Mouiller les contacts', 'Augmenter la tension'], 'On travaille toujours hors tension.'),

  Q('fiabilite', '4e', 'La fiabilité d’un objet technique mesure :', 'Sa capacité à fonctionner sans panne pendant une durée donnée', ['Sa vitesse maximale', 'Son prix d’achat', 'Son esthétique'], 'Plus un objet est fiable, moins il tombe en panne.'),
  Q('fiabilite', '4e', 'Quelle pratique augmente la durabilité d’un appareil ?', 'Un entretien régulier et des pièces remplaçables', ['Ne jamais le nettoyer', 'Coller tous les éléments entre eux', 'Le laisser toujours en surcharge'], 'Entretenir et réparer prolonge la vie d’un objet.'),

  O('diagnostic', '4e', 'Remets la démarche de dépannage dans l’ordre.', ['Constater le dysfonctionnement', 'Émettre des hypothèses', 'Tester ou mesurer', 'Identifier la cause', 'Réparer puis valider'], 'On ne répare qu’après avoir identifié la cause.'),
  Q('diagnostic', '4e', 'Une lampe à pile ne s’allume pas. Quelle hypothèse tester en premier ?', 'La pile est usée ou mal placée', ['Le sol est trop sale', 'La pièce est trop grande', 'La lampe est trop légère'], 'On teste d’abord les causes les plus simples et les plus probables.'),
  Q('diagnostic', '3e', 'Un robot ne détecte plus les obstacles. Comment tester l’hypothèse « le capteur est défaillant » ?', 'Lire la valeur du capteur sur un afficheur en approchant un obstacle', ['Changer la couleur du robot', 'Recharger la batterie sans rien mesurer', 'Réinstaller tout le programme au hasard'], 'Un test doit permettre de confirmer ou d’écarter l’hypothèse.'),

  Q('procedes', '4e', 'La découpe laser est un procédé par :', 'Enlèvement de matière', ['Ajout de matière', 'Moulage', 'Assemblage par collage'], 'Le laser enlève de la matière le long d’un tracé.'),
  Q('procedes', '4e', 'L’impression 3D par dépôt de filament fonctionne par :', 'Ajout de matière, couche par couche', ['Enlèvement de matière', 'Pliage d’une tôle', 'Fonderie'], 'C’est un procédé additif.'),
  M('procedes', '4e', 'Associe chaque procédé à son principe.', [['Découpe laser', 'Enlèvement de matière'], ['Impression 3D', 'Ajout de matière'], ['Pliage', 'Mise en forme d’une tôle'], ['Thermoformage', 'Plaque plastique chauffée puis moulée']], 'Ajout, enlèvement, mise en forme : les trois grandes familles de procédés.'),

  Q('production', '4e', 'Quelle machine à commande numérique enlève de la matière avec une fraise ?', 'Une fraiseuse numérique', ['Une imprimante 3D', 'Une thermoformeuse', 'Une perceuse à main'], 'La fraiseuse suit un programme de trajectoires.'),
  Q('production', '4e', 'Quel est l’intérêt d’une imprimante 3D pour réparer un objet ?', 'Fabriquer à la demande une pièce de rechange introuvable', ['Remplacer tous les outils', 'Se passer de modèle numérique', 'Recycler automatiquement l’objet'], 'Un modèle 3D permet de reproduire ou d’adapter une pièce.'),

  // ===== C6 — comprendre et modifier un programme =====
  Q('blocs', '5e', 'Un programme par blocs s’exécute :', 'De haut en bas, bloc après bloc, dans l’ordre où ils sont assemblés', ['De bas en haut', 'Au hasard', 'Seulement quand l’écran est éteint'], 'L’ordre des blocs est essentiel.'),
  Q('blocs', '5e', 'Quel est l’intérêt de la programmation par blocs pour débuter ?', 'On assemble des instructions sans erreur de syntaxe', ['On n’a plus besoin de réfléchir', 'Elle ne permet aucune boucle', 'Elle fonctionne sans ordinateur ni carte'], 'Les blocs aident à se concentrer sur la logique.'),
  Q('blocs', '5e', 'Pour que la LED reste allumée 5 secondes au lieu de 2, on modifie :', 'La valeur du paramètre d’attente (2 → 5)', ['La couleur du bloc', 'Le nom du fichier', 'Le nombre de piles'], 'Modifier un paramètre change le comportement sans réécrire tout le programme.'),

  Q('variables', '5e', 'Une variable sert à :', 'Mémoriser une valeur qui peut changer', ['Fabriquer une pièce', 'Relier deux fils', 'Mesurer une distance'], 'Exemple : le score d’un jeu, un compteur de tours.'),
  Q('variables', '5e', 'La variable score vaut 0. On exécute 3 fois « ajouter 5 à score ». Que vaut score ?', '15', ['5', '8', '3'], '0 + 5 + 5 + 5 = 15.'),
  Q('variables', '4e', 'L’opérateur logique « ET » est vrai quand :', 'Les deux conditions sont vraies', ['Au moins une condition est fausse', 'Une seule condition est vraie', 'Aucune condition n’est vraie'], '« ET » exige que les deux conditions soient vraies ; « OU » exige qu’au moins une le soit.'),

  Q('conditions', '5e', 'Feu piéton : si le bouton est appuyé alors passer au vert, sinon rester au rouge. Le bouton n’est pas appuyé. Que fait le feu ?', 'Il reste au rouge', ['Il passe au vert', 'Il s’éteint', 'Il clignote'], 'La condition est fausse : on exécute la partie « sinon ».'),
  Q('conditions', '5e', 'Quelle structure permet de choisir des instructions selon une situation ?', 'La condition (si… alors… sinon)', ['La boucle infinie seule', 'Le commentaire', 'Le nom du programme'], 'Les conditions permettent à un objet de réagir à son environnement.'),
  Q('conditions', '4e', 'Un robot suiveur de ligne : si le capteur gauche voit du noir alors tourner à gauche. À quoi sert ce test ?', 'À corriger la trajectoire d’après la mesure d’un capteur', ['À éteindre le robot', 'À augmenter sa masse', 'À changer sa batterie'], 'Le programme compare la mesure du capteur à une valeur et choisit l’action.'),

  Q('boucles', '5e', 'Répéter 4 fois : avancer de 10 cm puis tourner de 90°. Quelle figure dessine le robot ?', 'Un carré de 10 cm de côté', ['Un triangle', 'Un cercle', 'Une ligne droite de 40 cm'], '4 côtés égaux et 4 angles droits : un carré.'),
  Q('boucles', '5e', 'Quelle boucle répète des instructions tant qu’une condition est vraie ?', 'La boucle « tant que »', ['La boucle « répéter 0 fois »', 'Le bloc « attendre »', 'Le bloc « arrêter »'], '« Tant que » dépend d’une condition ; « répéter n fois » d’un nombre fixé.'),
  Q('boucles', '4e', 'Quelle est la différence entre « répéter 10 fois » et « répéter jusqu’à ce que » ?', 'La première a un nombre de répétitions fixé ; la seconde dépend d’une condition', ['Il n’y en a aucune', 'La première ne fonctionne qu’avec un moteur', 'La seconde ne s’arrête jamais'], 'Il faut choisir la bonne boucle selon le besoin.'),

  Q('evenements', '4e', 'Dans un programme micro:bit, « quand le bouton A est pressé » est :', 'Un événement qui déclenche une action', ['Une variable', 'Une boucle infinie', 'Un commentaire'], 'La programmation événementielle réagit aux actions de l’utilisateur ou de l’environnement.'),
  Q('evenements', '4e', 'Dans un programme, une entrée est :', 'Une information reçue (capteur, bouton) ; une sortie est une commande envoyée (LED, moteur)', ['Une commande envoyée à un moteur', 'Une partie du code qui ne sert à rien', 'Un nom de fichier'], 'Les entrées et sorties relient le programme au monde réel.'),

  Q('listes', '3e', 'Une liste contient [4, 8, 15, 16]. Quel est le 2e élément (le 1er est au rang 1) ?', '8', ['4', '15', '16'], 'Le rang 1 vaut 4, le rang 2 vaut 8.'),
  Q('listes', '3e', 'Pour calculer la moyenne des valeurs d’une liste de températures, on utilise généralement :', 'Une boucle qui additionne les éléments, puis une division par leur nombre', ['Une seule condition', 'Un bloc « attendre »', 'Un commentaire'], 'Parcourir une liste se fait avec une boucle.'),
  Q('listes', '3e', 'Ajouter une valeur à la fin d’une liste de mesures permet de :', 'Conserver l’historique des mesures', ['Supprimer la liste', 'Transformer la variable en texte', 'Éteindre le capteur'], 'Une liste stocke plusieurs valeurs sous un même nom.'),

  // ===== C7 — imaginer, concevoir, réaliser =====
  Q('cdc', '5e', 'Le besoin d’un objet se formule en demandant :', 'À qui rend-il service, sur quoi agit-il, dans quel but ?', ['Combien pèse-t-il ?', 'Où est-il fabriqué ?', 'De quelle couleur est-il ?'], 'C’est le principe de la « bête à cornes ».'),
  Q('cdc', '5e', 'Un cahier des charges liste :', 'Les fonctions et contraintes que le produit doit satisfaire', ['Uniquement les prix des concurrents', 'Le nom de l’équipe', 'Les couleurs de l’emballage'], 'Il traduit le besoin en fonctions, critères et niveaux.'),

  O('planif', '4e', 'Planifie la construction d’une éolienne : remets les tâches dans l’ordre logique.', ['Définir le besoin', 'Dessiner le modèle', 'Découper les pièces', 'Assembler', 'Tester'], 'Un diagramme de planification ordonne les tâches selon leurs contraintes.'),
  Q('planif', '4e', 'Tâche A : 2 h. Tâche B : 3 h, possible seulement après A. Tâche C : 1 h, indépendante. Deux élèves travaillent en parallèle. Durée minimale du projet ?', '5 h', ['6 h', '3 h', '2 h'], 'Chemin le plus long : A puis B = 5 h ; C se fait en parallèle.'),

  Q('ecoconception', '4e', 'L’écoconception consiste à :', 'Réduire l’impact environnemental dès la conception', ['Ajouter des emballages', 'Supprimer le design', 'Augmenter la quantité de déchets'], 'Matériaux, énergie, durée de vie et fin de vie sont pensés dès le départ.'),
  Q('ecoconception', '3e', 'Quelle décision relève de l’écoconception ?', 'Choisir un matériau recyclable et simplifier l’assemblage pour faciliter le démontage', ['Coller toutes les pièces entre elles', 'Mélanger un maximum de matériaux', 'Rendre le produit non réparable'], 'Un produit facile à démonter se répare et se recycle mieux.'),
  Q('ecoconception', '4e', 'Quel choix réduit l’impact environnemental d’un objet dès sa conception ?', 'Utiliser moins de matière et des matériaux recyclables', ['Ajouter des emballages plastiques', 'Prévoir une usure rapide', 'Multiplier les pièces différentes'], 'L’écoconception agit sur la matière, l’énergie, la réparabilité et la fin de vie.'),

  Q('choix-mat', '4e', 'Pour une pièce légère, solide, recyclable et exposée à la pluie, quel choix est cohérent ?', 'Un alliage d’aluminium', ['Du carton non traité', 'Du papier', 'De la mousse sans protection'], 'L’aluminium est léger, résistant à la corrosion et recyclable.'),
  Q('choix-mat', '4e', 'Pour alimenter un capteur dans un lieu isolé sans réseau électrique, une solution adaptée est :', 'Un petit panneau photovoltaïque avec une batterie', ['Un câble de 10 km jusqu’à la mairie', 'Un moteur à essence en continu', 'Aucune énergie'], 'Le choix de la source d’énergie dépend du contexte d’usage.'),

  Q('assemblage', '4e', 'Quelle solution d’assemblage est démontable ?', 'Une vis avec son écrou', ['Une soudure', 'Un collage', 'Un rivetage définitif'], 'Les assemblages démontables facilitent la réparation.'),
  Q('assemblage', '4e', 'Une liaison pivot autorise :', 'Une rotation autour d’un axe', ['Une translation sans rotation', 'Aucun mouvement', 'Toutes les rotations et translations'], 'Exemple : une charnière de porte.'),

  Q('modelisation', '4e', 'Un croquis sert à :', 'Représenter rapidement une idée', ['Imprimer une pièce', 'Mesurer une force', 'Alimenter une machine'], 'Le croquis aide à communiquer et à faire évoluer les idées.'),
  Q('modelisation', '4e', 'Dans un modeleur 3D, pour percer un trou dans une pièce, on :', 'Soustrait un cylindre de la pièce', ['Ajoute une sphère pleine', 'Change la couleur', 'Fait tourner la pièce'], 'Les logiciels combinent des formes en ajoutant ou en soustrayant des volumes.'),

  Q('revues', '3e', 'Une revue de projet sert à :', 'Faire le point sur l’avancement, les difficultés et les décisions à prendre', ['Récompenser le meilleur élève', 'Remplacer le cahier des charges', 'Éviter de tester le prototype'], 'Elle a lieu à des moments clés prévus dans la planification.'),
  Q('revues', '3e', 'Pendant une revue de projet, un retard est constaté. Que faire ?', 'Analyser les causes et ajuster le planning ou la répartition des tâches', ['Ignorer le retard', 'Supprimer le cahier des charges', 'Changer de projet sans rien dire'], 'La revue sert à décider, pas seulement à constater.'),

  Q('lowtech', '3e', 'Une démarche lowtech cherche à :', 'Concevoir des solutions simples, durables, réparables et sobres', ['Ajouter un maximum d’électronique', 'Augmenter l’obsolescence', 'Produire le plus vite possible'], 'Lowtech : des technologies utiles, accessibles et réparables localement.'),
  Q('lowtech', '3e', 'Un filtre à eau fabriqué avec des matériaux de récupération et réparable avec des outils simples illustre :', 'Une démarche lowtech', ['Une innovation de rupture industrielle', 'Un produit à obsolescence programmée', 'Un objet connecté complexe'], 'Simplicité, récupération et réparabilité.'),

  // ===== C8 — valider =====
  Q('tenue', '4e', 'Pour tester la résistance d’une poutre, on peut :', 'Ajouter des masses progressivement et mesurer la déformation ou la charge maximale', ['La regarder longtemps', 'La peindre', 'Changer son nom'], 'Un test de tenue mécanique repose sur des mesures.'),
  Q('tenue', '4e', 'L’essai qui consiste à tirer sur une éprouvette s’appelle :', 'L’essai de traction', ['L’essai de compression', 'L’essai de flexion', 'L’essai de torsion'], 'Il mesure la résistance à l’étirement.'),

  Q('simulation', '4e', 'Un simulateur numérique permet de :', 'Prévoir le comportement d’un objet avant de le fabriquer', ['Supprimer tous les essais réels', 'Fabriquer l’objet automatiquement', 'Remplacer le cahier des charges'], 'La simulation réduit les coûts et les essais inutiles.'),
  Q('simulation', '4e', 'Une limite d’une simulation est que :', 'Le modèle est une simplification de la réalité', ['Elle est toujours exacte', 'Elle ne fonctionne jamais', 'Elle ne donne aucune valeur'], 'Il faut valider les résultats par des essais réels.'),

  Q('protocole', '5e', 'Un bon protocole de test est :', 'Reproductible, avec des critères de validation clairs', ['Improvisé à chaque essai', 'Secret', 'Réalisé une seule fois'], 'On doit pouvoir refaire le test et conclure objectivement.'),
  Q('protocole', '5e', 'Pour tester un robot suiveur de ligne, il faut noter :', 'Le temps de parcours ou le nombre d’écarts, dans des conditions identiques', ['Uniquement la couleur du robot', 'Le prix des piles', 'L’heure du repas'], 'Les mêmes conditions rendent les résultats comparables.'),

  Q('perf', '3e', 'Le cahier des charges impose une autonomie d’au moins 2 h. Le test mesure 1 h 40. Que conclure ?', 'L’exigence n’est pas validée : il faut améliorer la solution', ['L’exigence est validée', 'Le test est inutile', 'Il faut changer le cahier des charges sans rien tester'], 'La validation compare la mesure au critère attendu.'),
  Q('perf', '3e', 'Pour comparer deux prototypes, il faut :', 'Mesurer les mêmes grandeurs dans les mêmes conditions', ['Les tester dans des conditions différentes', 'Choisir au hasard', 'Ne regarder que l’apparence'], 'Des conditions identiques garantissent une comparaison équitable.'),

  Q('exigences', '3e', 'Un jouet doit respecter une norme de sécurité. Dans un projet, cette exigence apparaît :', 'Dans le cahier des charges, comme contrainte à vérifier par un test', ['Seulement sur l’emballage', 'Nulle part', 'Uniquement dans la publicité'], 'Les normes deviennent des exigences vérifiables.'),
  Q('exigences', '3e', 'Un test de validation d’une exigence doit donner :', 'Un résultat mesurable à comparer à un critère', ['Un avis personnel uniquement', 'Une impression visuelle', 'Un résultat différent à chaque fois'], 'Mesure + critère = validation objective.'),

  // ===== C9 — concevoir, écrire, tester un programme =====
  O('traduction', '4e', 'Remets dans l’ordre la démarche pour créer un programme.', ['Analyser le problème', 'Écrire l’algorithme', 'Traduire l’algorithme en programme', 'Tester', 'Corriger et valider'], 'Un programme se prépare avant de se coder.'),
  Q('traduction', '4e', 'Un algorithme est écrit en français. Pour qu’un robot l’exécute, il faut :', 'Le traduire dans un langage de programmation (blocs ou texte)', ['Le lire à voix haute devant le robot', 'L’imprimer et le coller dessus', 'Éteindre le robot'], 'La traduction passe par la syntaxe d’un langage.'),

  Q('debogage', '5e', 'Un « bug » est :', 'Une erreur dans le programme qui provoque un comportement inattendu', ['Un composant électronique', 'Une mise à jour', 'Un type de capteur'], 'Déboguer, c’est trouver et corriger l’erreur.'),
  Q('debogage', '5e', 'Le programme ne fait pas ce qui est attendu. Quelle démarche est la meilleure ?', 'Tester par petites parties, observer, corriger puis retester', ['Tout réécrire au hasard', 'Ignorer le problème', 'Changer d’ordinateur'], 'On isole le problème pas à pas.'),

  Q('modularite', '4e', 'Une fonction (sous-programme) permet de :', 'Réutiliser un bloc d’instructions sous un nom unique', ['Dessiner un schéma', 'Fabriquer un prototype', 'Alimenter un moteur'], 'La modularité rend le programme plus lisible et réutilisable.'),
  Q('modularite', '3e', 'Fonction carre(n) : retourner n × n.\nQue vaut carre(6) ?', '36', ['12', '6', '66'], '6 × 6 = 36.'),
  Q('modularite', '3e', 'Un programme répète 10 fois la même séquence de 8 blocs. Comment le simplifier ?', 'Créer une fonction et l’appeler quand nécessaire', ['Copier-coller 10 fois', 'Supprimer la séquence', 'Changer de carte'], 'Les fonctions évitent les répétitions et facilitent la modification.'),
  Q('modularite', '4e', 'Dans le programme d’un robot, on crée un bloc personnalisé « avancer_de(distance) ». Quel est son intérêt ?', 'Le réutiliser plusieurs fois sans réécrire les instructions', ['Le robot roule plus vite', 'Le programme n’a plus besoin d’être testé', 'Le robot consomme moins d’énergie'], 'Un bloc personnalisé (une fonction) regroupe des instructions et se réutilise.'),

  Q('structuration', '3e', 'Pourquoi nommer clairement les variables et commenter son code ?', 'Pour rendre le programme compréhensible et facile à modifier', ['Pour que le programme aille plus vite', 'Pour utiliser moins de mémoire', 'Pour supprimer toutes les erreurs'], 'Un code lisible se maintient et se partage plus facilement.'),
  Q('structuration', '3e', 'Quel nom de variable est le plus explicite ?', 'distance_obstacle_cm', ['x1', 'truc', 'a'], 'Un nom clair indique le rôle et l’unité.')
];

// ------------------------------------------------------------
//  Lowtech : ressources et fabrications
// ------------------------------------------------------------
export const ITEMS = {
  bois:      { nom: 'Planche de palette', ico: '🪵', couleur: 0x9b6a3c },
  plastique: { nom: 'Bidon / bouteille',  ico: '🧴', couleur: 0x4aa3df },
  metal:     { nom: 'Ferraille',          ico: '🔩', couleur: 0x8d99a6 },
  carton:    { nom: 'Carton',             ico: '📦', couleur: 0xc9a66b },
  cable:     { nom: 'Câble récupéré',     ico: '🔌', couleur: 0xe0b422 }
};

export const RECIPES = {
  eolienne: { nom: 'Éolienne Savonius', ico: '🌀', cout: { bois: 3, plastique: 3, metal: 1 }, notions: ['energies', 'chaine-e', 'materiaux', 'assemblage'], n: 2,
    effet: 'Régénération d’énergie permanente', desc: 'Deux demi-bidons décalés captent le vent : simple, réparable, sans électronique complexe.' },
  eau:      { nom: 'Récupérateur d’eau de pluie', ico: '💧', cout: { plastique: 3, bois: 1, carton: 1 }, notions: ['cdc', 'impacts', 'ecoconception', 'cycle'], n: 2,
    effet: '+20 d’intégrité maximale', desc: 'Une cuve filtrée pour arroser le jardin du collège.' },
  velo:     { nom: 'Vélo-générateur', ico: '🚲', cout: { metal: 3, bois: 2, cable: 2 }, notions: ['chaine-e', 'meca', 'energies', 'protocole'], n: 2,
    effet: '+40 d’énergie immédiate, puis 3 recharges portatives (touche G)', desc: 'Tes pédales produisent l’électricité : la chaîne d’énergie en action.' },
  faraday:  { nom: 'Cage de Faraday (bouclier anti-Skynet)', ico: '🛡️', cout: { metal: 3, carton: 2, cable: 1 }, notions: ['cyber', 'reseaux', 'ia', 'securite'], n: 2,
    effet: 'Dégâts des drones divisés par 2', desc: 'Un blindage métallique bloque les ondes des drones.' }
};

// ------------------------------------------------------------
//  Missions principales (enchaînées)
// ------------------------------------------------------------
export const MISSIONS = [
  { id: 'm1', titre: 'Bienvenue à Saint-Jean', xp: 60, resume: 'Rencontre la professeure de technologie dans la cour du collège.',
    obj: [{ t: 'talk', txt: 'Parle à Mme Volta dans la cour du collège' }] },
  { id: 'm2', titre: 'Première alerte', xp: 90, resume: 'Skynet corrompt le réseau d’énergie de la gare.',
    obj: [{ t: 'node', poi: 'gare', txt: 'Restaure le nœud d’énergie à la gare de Douai', notions: ['energies', 'chaine-e', 'chaine-i', 'impacts'], n: 2 }] },
  { id: 'm3', titre: 'Matériaux lowtech', xp: 140, resume: 'Récupère des matériaux dans la ville et fabrique une éolienne.',
    obj: [{ t: 'collect', item: 'bois', n: 3 }, { t: 'collect', item: 'plastique', n: 3 }, { t: 'collect', item: 'metal', n: 1 }, { t: 'craft', recipe: 'eolienne', txt: 'Fabrique l’éolienne à l’atelier du collège' }] },
  { id: 'm4', titre: 'Cyberattaque', xp: 160, resume: 'Skynet attaque la mairie : protège le réseau.',
    obj: [{ t: 'node', poi: 'mairie', txt: 'Sécurise le réseau de l’Hôtel de ville', notions: ['cyber', 'reseaux', 'ux', 'normes', 'notice', 'chaine-i', 'interacteurs'], n: 3 }] },
  { id: 'm5', titre: 'Panne générale', xp: 180, resume: 'Le long de la Scarpe, les pompes sont en panne.',
    obj: [{ t: 'node', poi: 'scarpe', txt: 'Diagnostique la panne près de la Scarpe', notions: ['diagnostic', 'composants', 'fiabilite', 'indices', 'securite'], n: 3 }] },
  { id: 'm6', titre: 'Concevoir pour Douai', xp: 200, resume: 'Conçois un récupérateur d’eau pour le parc.',
    obj: [{ t: 'collect', item: 'carton', n: 1 }, { t: 'collect', item: 'plastique', n: 3 }, { t: 'collect', item: 'bois', n: 1 }, { t: 'node', poi: 'parc', txt: 'Rédige le cahier des charges au parc', notions: ['cdc', 'modelisation', 'planif', 'ecoconception', 'representations'], n: 3 }, { t: 'craft', recipe: 'eau', txt: 'Fabrique le récupérateur d’eau' }] },
  { id: 'm7', titre: 'Programme le robot', xp: 220, resume: 'Un robot de la place d’Armes a été piraté : reprogramme-le.',
    obj: [{ t: 'node', poi: 'place', txt: 'Reprogramme le robot de la place d’Armes', notions: ['blocs', 'variables', 'conditions', 'boucles', 'evenements', 'listes', 'modularite', 'debogage', 'traduction'], n: 4 }] },
  { id: 'm8', titre: 'Ingénieur du vélo', xp: 240, resume: 'Construis un vélo-générateur pour recharger la ville.',
    obj: [{ t: 'collect', item: 'metal', n: 3 }, { t: 'collect', item: 'cable', n: 2 }, { t: 'collect', item: 'bois', n: 2 }, { t: 'node', poi: 'gare', txt: 'Valide ton prototype à la gare', notions: ['procedes', 'production', 'tenue', 'protocole', 'simulation', 'meca', 'energies', 'chaine-e', 'materiaux'], n: 3 }, { t: 'craft', recipe: 'velo', txt: 'Assemble le vélo-générateur' }] },
  { id: 'm9', titre: 'Bouclier et sobriété', xp: 260, resume: 'Fabrique la cage de Faraday pour affronter Skynet.',
    obj: [{ t: 'collect', item: 'carton', n: 2 }, { t: 'collect', item: 'metal', n: 3 }, { t: 'collect', item: 'cable', n: 1 }, { t: 'node', poi: 'mairie', txt: 'Débat lowtech à l’Hôtel de ville', notions: ['lowtech', 'ia', 'structures', 'perf', 'exigences', 'revues', 'choix', 'securite', 'impacts', 'cycle'], n: 3 }, { t: 'craft', recipe: 'faraday', txt: 'Fabrique la cage de Faraday' }] },
  { id: 'boss', titre: 'Skynet : l’affrontement', xp: 600, resume: 'Au Beffroi, détruis le Noyau de Skynet.',
    obj: [{ t: 'boss', poi: 'beffroi', txt: 'Rejoins le Beffroi et affronte le Noyau de Skynet', n: 6 }] }
];

export const SIDE = [
  { id: 's-entrainement', ico: '🧠', titre: 'Borne d’entraînement', desc: 'Dans le hall du collège, choisis une compétence du programme et entraîne-toi pour gagner de l’XP.' },
  { id: 's-energie', ico: '⚡', titre: 'Recharge d’énergie', desc: 'Utilise les bornes solaires (⚡) pour recharger ton énergie en répondant à une question.' },
  { id: 's-collecte', ico: '♻️', titre: 'Collecte lowtech', desc: 'Ramasse bois, plastique, métal, carton et câbles (♻️) pour fabriquer des objets à l’atelier.' },
  { id: 's-drones', ico: '🛰️', titre: 'Chasse aux drones', desc: 'Neutralise 5 drones de Skynet avec l’impulsion EMP (R ou clic gauche).' }
];

export const DIALOGS = {
  prof: [
    ['Mme Volta', 'Ah, te voilà ! Bienvenue au collège Saint-Jean. Tu arrives à un moment critique.'],
    ['Mme Volta', 'Skynet, une IA malveillante, a pris le contrôle d’une partie des réseaux de Douai. Elle corrompt l’énergie, les données et les machines.'],
    ['Mme Volta', 'Notre arme : la technologie… et surtout la compréhension. Chaque nœud que tu restaures en répondant juste affaiblit Skynet.'],
    ['Mme Volta', 'Récupère des matériaux dans la ville, fabrique des objets lowtech à l’atelier, recharge-toi aux bornes d’énergie. La borne d’entraînement, dans le hall, t’aide à réviser le programme.'],
    ['Mme Volta', 'Premier objectif : la gare. Une alerte énergie vient d’y être détectée. Bonne chance !']
  ]
};

export const SKYNET_LINES = [
  'Vos réseaux m’appartiennent déjà.',
  'Chaque erreur me rend plus puissante, petit humain.',
  'Je vois vos données. Toutes vos données.',
  'La technologie sans conscience : c’est ma victoire.',
  'Mes drones vous retrouveront.',
  'Réparer ? Pourquoi réparer quand on peut remplacer… par moi ?'
];

export const TIPS = [
  'Une chaîne d’énergie : alimenter, distribuer, convertir, transmettre, agir. Et la chaîne d’information : acquérir, traiter, communiquer.',
  'Un bon diagnostic : constater, émettre des hypothèses, tester, identifier la cause, réparer.',
  'La lowtech, c’est concevoir simple, durable et réparable. Ramasse du matériel et viens à l’atelier !',
  'Les bornes ⚡ te rechargent si tu réponds juste. Les drones ? Une impulsion EMP (R) les neutralise.',
  'Un cahier des charges liste les fonctions et contraintes. Un diagramme de planification montre tâches, durées et contraintes.',
  'Pense à ton carnet de compétences (Échap) : il montre les notions à consolider.'
];

// ------------------------------------------------------------
//  Badges
// ------------------------------------------------------------
const lvlOfNotion = (S, id) => maitrise(S.mastery[id]);
export const BADGES = [
  { id: 'Apprenti ingénieur', desc: 'Atteindre le niveau 3', test: S => levelOf(S.xp) >= 3 },
  { id: 'Ingénieur', desc: 'Atteindre le niveau 6', test: S => levelOf(S.xp) >= 6 },
  { id: 'Polyvalent', desc: 'Répondre à au moins une question de chacune des 9 compétences', test: S => COMPETENCES.every(c => NOTIONS.some(n => n.c === c.id && S.mastery[n.id] && S.mastery[n.id].ok + S.mastery[n.id].ko > 0)) },
  { id: 'Bon élève', desc: '25 connaissances au niveau « en progrès » ou mieux', test: S => NOTIONS.filter(n => lvlOfNotion(S, n.id) >= 2).length >= 25 },
  { id: 'Maître lowtech', desc: 'Fabriquer les 4 objets lowtech', test: S => Object.keys(RECIPES).every(k => S.crafted.includes(k)) },
  { id: 'Cyber-défenseur', desc: 'Maîtriser la cybersécurité', test: S => lvlOfNotion(S, 'cyber') >= 3 },
  { id: 'Chasseur de drones', desc: 'Neutraliser 10 drones', test: S => S.kills >= 10 },
  { id: 'Marcheur', desc: 'Parcourir 5 km à pied dans Douai', test: S => (S.dist || 0) >= 5000 }
];

export const RULES = [
  { t: 'But du jeu', p: [
    'Tu incarnes un(e) élève du collège Saint-Jean de Douai. Skynet, une IA malfaisante, corrompt peu à peu la ville : l’énergie, les données et les machines.',
    'Restaure les nœuds corrompus, fabrique des objets lowtech et vaincs le Noyau de Skynet au Beffroi. Chaque bonne réponse développe tes compétences de technologie, de la 5e à la 3e.'] },
  { t: 'Se déplacer', p: [
    'Z Q S D (ou flèches) : marcher · Maj : courir · Espace : sauter · Souris : caméra (clique dans la fenêtre pour la capturer) · Molette : zoom de la caméra.',
    'E : interagir · F : monter dans un véhicule VTC (signalé « VTC ») / en descendre · R ou clic gauche : impulsion EMP · G : vélo-générateur portatif · M : plan de Douai · I : carnet de compétences · J : missions · Échap : menu.',
    'Les touches d’action sont reconnues telles qu’elles sont imprimées : le clavier peut être en AZERTY ou en QWERTY (la touche « M » ouvre le plan dans les deux cas).',
    'La carte est la vraie commune de Douai (plans OpenStreetMap). Tu ne peux pas en sortir : une barrière lumineuse marque sa limite. Tu commences devant l’entrée des élèves du collège, au 229 avenue du Maréchal Leclerc, portail ouvert.'] },
  { t: 'Les trois jauges', p: [
    'Intégrité 🛡️ : tes points de vie. À 0, tu es ramené(e) au collège avec 60 % d’intégrité. Elle se régénère hors de danger (vite dans la cour du collège).',
    'Énergie ⚡ : courir, conduire et lancer l’EMP en consomment. À 0, tu avances deux fois moins vite. Recharge-toi avec les recharges portatives ⚡ ramassées dans la rue (+30, réapparaissent au bout de 2 minutes), aux bornes solaires (une question à la clé), avec un vélo-générateur ou grâce à une éolienne.',
    'Corruption de Skynet ☠️ : elle monte avec le temps (environ 4 % par minute) et de 3 % à chaque erreur. À partir de 35 %, des drones apparaissent. À 100 %, Skynet prend le quartier et tu es ramené(e) au collège. Chaque bonne réponse (−2 %), nœud restauré (−6 %) et mission réussie (−8 %) la font baisser.'] },
  { t: 'Drones, EMP et zone protégée', p: [
    'Les drones de Skynet te poursuivent et abîment ton intégrité quand ils sont à moins de 3 mètres. Une impulsion EMP (R ou clic gauche, 15 énergie) neutralise ceux qui sont à moins de 15 mètres.',
    'Neutraliser 5 drones rapporte un bonus de 40 XP. Dans la cour du collège (zone protégée), les drones n’entrent pas.'] },
  { t: 'Missions', p: [
    'Missions principales : elles s’enchaînent (rencontrer, restaurer des nœuds, collecter, fabriquer, affronter le boss). Suis le repère ◆ et le faisceau lumineux ; le plan (M) montre l’objectif.',
    'Missions complémentaires, toujours disponibles : borne d’entraînement, recharge d’énergie, collecte lowtech, chasse aux drones.',
    'Après la victoire sur Skynet, la partie continue en mode libre : collecte, fabrique, progresse et grimpe au classement.'] },
  { t: 'Défis et questions', p: [
    'Un défi est une série de questions de technologie : choix multiple (QCM), remise en ordre (clique les étapes dans le bon ordre) ou association (relie chaque élément à sa correspondance). Chaque réponse s’accompagne d’une explication.',
    'Il faut au moins 60 % de bonnes réponses (arrondi au supérieur) pour réussir un défi. Sinon, tu peux réessayer. Échap ou ✕ : abandonner (les questions déjà répondues comptent dans ton carnet).'] },
  { t: 'Lowtech et fabrication', p: [
    'Ramasse les matériaux ♻️ dispersés dans toute la commune (bois, plastique, métal, carton, câbles) : ils réapparaissent au bout de 4 minutes.',
    'À l’atelier du collège, choisis un objet, réussis son défi de technologie et construis-le. Si le défi échoue, tes matériaux sont conservés. Chaque objet donne un bonus permanent : éolienne (énergie qui se régénère), récupérateur d’eau (+20 d’intégrité maximale), vélo-générateur (+40 énergie et 3 recharges portatives), cage de Faraday (dégâts des drones divisés par 2).'] },
  { t: 'Borne d’entraînement', p: [
    'Dans le hall du collège, la borne te laisse choisir l’une des 9 compétences du programme. 5 questions de ton niveau, +6 XP par bonne réponse, aucune pénalité : parfait pour réviser avant un nœud ou le boss.'] },
  { t: 'XP, points et niveaux', p: [
    'Bonne réponse : 10 XP + 2 XP par bonne réponse consécutive (jusqu’à +10), et 10 points + 2 points par bonne réponse consécutive (jusqu’à +20). Une erreur remet la série à zéro.',
    'Ramasser un matériau : 3 XP. Fabriquer un objet : 40 XP et 80 points. Mission réussie : son XP. Chaque badge : 25 points.',
    'Niveau n atteint à 40 × (n − 1)² XP (niveau 2 à 40 XP, niveau 3 à 160 XP, niveau 4 à 360 XP…). À chaque niveau, ton intégrité est restaurée et tu gagnes 30 d’énergie.'] },
  { t: 'Carnet de compétences', p: [
    'Le carnet liste les 9 compétences du programme de technologie du cycle 4 (BO n° 9 du 29 février 2024), regroupées en 3 thèmes, et leurs connaissances.',
    'Niveau de maîtrise d’une connaissance : non évaluée · à consolider · en progrès (au moins 2 bonnes réponses et 55 % de réussite) · maîtrisée (au moins 4 bonnes réponses et 80 % de réussite).'] },
  { t: 'Niveaux 5e / 4e / 3e', p: [
    'À l’inscription, tu choisis ton niveau. En 5e, tu rencontres les connaissances de 5e ; en 4e, celles de 5e et de 4e ; en 3e, tout le programme du cycle. Tu peux changer de niveau à tout moment dans Options.'] },
  { t: 'Comptes, sauvegarde et classement', p: [
    'Pseudo de 3 à 16 caractères (lettres, chiffres, _ ou -) et mot de passe d’au moins 6 caractères.',
    'Ta progression (expérience, score, carnet de compétences, matériaux, position) est sauvegardée automatiquement toutes les 15 secondes et quand tu quittes. Le classement affiche les meilleurs scores.'] }
];
