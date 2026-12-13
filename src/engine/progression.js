// Progression stockée localement (pas de compte, pas de serveur).
// Règle de déblocage : les leçons d'une langue se suivent dans l'ordre de cours.json
// (unités comprises). Une leçon est « réussie » quand son meilleur score atteint
// SEUIL_REUSSITE ; la réussite débloque la leçon suivante. La première est toujours ouverte.
const CLE = 'dialingo.progression.v1';

export const SEUIL_REUSSITE = 0.6;

function lire() {
  try { return JSON.parse(localStorage.getItem(CLE)) ?? {}; } catch { return {}; }
}

export function resultat(langue, idLecon) {
  return lire()[`${langue}/${idLecon}`] ?? null;
}

/** Nombre minimal de bonnes réponses pour réussir une leçon de `total` exercices. */
export function minimumPourReussir(total) {
  return Math.ceil(total * SEUIL_REUSSITE);
}

export function estReussie(r) {
  return !!r && r.total > 0 && r.meilleur >= minimumPourReussir(r.total);
}

export function enregistrer(langue, idLecon, { justes, total }) {
  const donnees = lire();
  const cle = `${langue}/${idLecon}`;
  const precedent = donnees[cle];
  // Si la leçon a changé de taille depuis, l'ancien meilleur score n'est plus comparable.
  const ancien = precedent && precedent.total === total ? precedent.meilleur : 0;
  donnees[cle] = {
    justes,
    total,
    meilleur: Math.max(justes, ancien),
    tentatives: (precedent?.tentatives ?? 0) + 1,
    date: new Date().toISOString(),
  };
  localStorage.setItem(CLE, JSON.stringify(donnees));
  return donnees[cle];
}

export function reinitialiser(langue) {
  const donnees = lire();
  for (const cle of Object.keys(donnees)) if (cle.startsWith(`${langue}/`)) delete donnees[cle];
  localStorage.setItem(CLE, JSON.stringify(donnees));
}

/** Identifiants des leçons dans l'ordre du parcours. */
export function ordreLecons(cours) {
  return cours.unites.flatMap((u) => u.lecons);
}

/**
 * État de chaque leçon du parcours. Fonction pure : testable sans navigateur.
 * @param {string[]} ids        leçons dans l'ordre (voir ordreLecons)
 * @param {(id: string) => object|null} resultatDe
 * @returns {Map<string, { etat: 'verrouillee'|'ouverte'|'reussie', resultat: object|null, precedente: string|null }>}
 */
export function etatsParcours(ids, resultatDe) {
  const etats = new Map();
  let precedenteReussie = true;
  ids.forEach((id, i) => {
    const r = resultatDe(id);
    const reussie = estReussie(r);
    const etat = !precedenteReussie ? 'verrouillee' : reussie ? 'reussie' : 'ouverte';
    etats.set(id, { etat, resultat: r, precedente: i > 0 ? ids[i - 1] : null });
    precedenteReussie = precedenteReussie && reussie;
  });
  return etats;
}

/** Raccourci pour l'app : états de toutes les leçons d'une langue d'après le stockage local. */
export function parcours(langue, cours) {
  return etatsParcours(ordreLecons(cours), (id) => resultat(langue, id));
}
