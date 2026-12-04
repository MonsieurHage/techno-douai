// ============================================================
//  TECHNO DOUAI — configuration
// ============================================================
export const CONFIG = {
  version: '1.2.0',

  // Origine du monde 3D = Institution Saint-Jean, 246 rue Saint-Jean, 59500 Douai
  // (coordonnées Wikipédia : 50.37018806 N, 3.08497972 E). Sert uniquement de repère.
  center: { lat: 50.37018806, lon: 3.08497972 },

  // Code INSEE de Douai : toute la commune est récupérée dans OpenStreetMap
  inseeCity: '59178',

  // Entrée des élèves du collège Saint-Jean : le portail ouvert est placé ici.
  // L'emplacement exact est trouvé automatiquement (voir js/osm.js) :
  //   1. data/college.json (écrit au déploiement par tools/fetch-osm.mjs via la Base Adresse Nationale)
  //   2. API Adresse (api-adresse.data.gouv.fr) depuis le navigateur
  //   3. balises addr:* d'OpenStreetMap
  //   4. à défaut : la voie « Leclerc » la plus proche du collège
  college: {
    nom: 'Collège Saint-Jean',
    adresse: '229 avenue du Maréchal Leclerc 59500 Douai',
    adresseCourte: '229 av. du Maréchal Leclerc',
    numero: '229',
    rue: 'Leclerc',
    // Pour forcer un point précis (WGS84), renseigne par ex. forcer: { lat: 50.37, lon: 3.08 }
    forcer: null
  },

  // Serveurs Overpass (OpenStreetMap) essayés dans l'ordre
  // (le miroir français répond en général plus vite pour la commune de Douai)
  overpass: [
    'https://overpass.openstreetmap.fr/api/interpreter',
    'https://overpass-api.de/api/interpreter',
    'https://overpass.kumi.systems/api/interpreter',
    'https://overpass.private.coffee/api/interpreter'
  ],

  // Taille d'une « cellule » de ville (m) et distance d'affichage par défaut (m)
  cell: 200,
  drawRadius: 650,

  // ----------------------------------------------------------
  //  Comptes & sauvegarde
  //  'local'    : comptes + sauvegarde dans le navigateur (aucune config)
  //  'supabase' : comptes + sauvegarde + classement EN LIGNE (voir docs/SUPABASE.md)
  // ----------------------------------------------------------
  backend: {
    type: 'local',
    supabaseUrl: '',      // ex. https://xxxx.supabase.co
    supabaseKey: '',      // clé « anon public » (jamais la clé service_role !)
    // Supabase Auth identifie un compte par une adresse e-mail : le jeu fabrique « pseudo@<emailDomain> »
    // (aucun e-mail n'est jamais envoyé si « Confirm email » est désactivé). Si Supabase refuse cette adresse
    // (« Email address … is invalid »), remplace le domaine par un domaine que tu possèdes. Voir docs/SUPABASE.md.
    emailDomain: 'joueurs.techno-douai.app'
  }
};
