// État de jeu sauvegardé pour chaque joueur
export function newSave(pseudo, niveau) {
  return {
    v: 1, pseudo, niveau,
    xp: 0, score: 0, energie: 100, energieMax: 100, integrite: 100, integriteMax: 100, corruption: 10,
    inv: { bois: 0, plastique: 0, metal: 0, carton: 0, cable: 0 },
    tot: { bois: 0, plastique: 0, metal: 0, carton: 0, cable: 0 },
    crafted: [], missions: {}, mastery: {}, badges: [], kills: 0, droneQuest: 0, streak: 0,
    pos: null, hour: new Date().getHours() + new Date().getMinutes() / 60,
    created: Date.now(), playtime: 0, bossDone: false, victoryDone: false, recent: [], portableVelo: 0
  };
}
export const levelOf = xp => Math.floor(Math.sqrt(xp / 40)) + 1;
export const xpFor = lvl => (lvl - 1) * (lvl - 1) * 40;
export const maitrise = m => {
  if (!m || m.ok + m.ko === 0) return 0;           // non évalué
  const r = m.ok / (m.ok + m.ko);
  if (m.ok >= 4 && r >= 0.8) return 3;             // maîtrisé
  if (m.ok >= 2 && r >= 0.55) return 2;            // en progrès
  return 1;                                        // à consolider
};
export const MAITRISE_LABEL = ['Non évalué', 'À consolider', 'En progrès', 'Maîtrisé'];
