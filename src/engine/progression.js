// Progression stockée localement (pas de compte, pas de serveur).
const CLE = 'dialingo.progression.v1';

function lire() {
  try { return JSON.parse(localStorage.getItem(CLE)) ?? {}; } catch { return {}; }
}

export function resultat(langue, idLecon) {
  return lire()[`${langue}/${idLecon}`] ?? null;
}

export function enregistrer(langue, idLecon, { justes, total }) {
  const donnees = lire();
  const cle = `${langue}/${idLecon}`;
  const precedent = donnees[cle];
  donnees[cle] = {
    justes,
    total,
    meilleur: Math.max(justes, precedent?.meilleur ?? 0),
    date: new Date().toISOString(),
  };
  localStorage.setItem(CLE, JSON.stringify(donnees));
}
