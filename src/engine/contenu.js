// Chargement du contenu. Le moteur ne connaît aucune langue en dur :
// tout part de content/langues.json, puis content/<langue>/cours.json et content/<langue>/lecons/<id>.json.
import { validerLangues, validerCours, validerLecon } from './validation.js';

const BASE = new URL('../../content/', import.meta.url);

async function chargerJSON(chemin) {
  const rep = await fetch(new URL(chemin, BASE));
  if (!rep.ok) throw new Error(`Impossible de charger ${chemin} (${rep.status})`);
  return rep.json();
}

function verifier(erreurs, chemin) {
  if (erreurs.length) {
    // Contenu invalide : on le signale clairement plutôt que d'afficher une leçon cassée.
    throw new Error(`Contenu invalide dans ${chemin} :\n- ${erreurs.join('\n- ')}`);
  }
}

export async function chargerLangues() {
  const index = await chargerJSON('langues.json');
  verifier(validerLangues(index), 'langues.json');
  return index.langues;
}

export async function chargerCours(langue) {
  const chemin = `${langue}/cours.json`;
  const cours = await chargerJSON(chemin);
  verifier(validerCours(cours, { langueAttendue: langue }), chemin);
  return cours;
}

export async function chargerLecon(langue, id) {
  const chemin = `${langue}/lecons/${id}.json`;
  const lecon = await chargerJSON(chemin);
  verifier(validerLecon(lecon, { langueAttendue: langue }), chemin);
  return lecon;
}
