import { test } from 'node:test';
import assert from 'node:assert/strict';
import { etatsParcours, minimumPourReussir, estReussie, ordreLecons } from '../src/engine/progression.js';
import { validerCours } from '../src/engine/validation.js';

const ids = ['a', 'b', 'c', 'd'];
const etats = (resultats) => [...etatsParcours(ids, (id) => resultats[id] ?? null).values()].map((e) => e.etat);

test('seuil de réussite : 60 % arrondi au-dessus', () => {
  assert.equal(minimumPourReussir(8), 5);
  assert.equal(minimumPourReussir(7), 5);
  assert.equal(minimumPourReussir(5), 3);
  assert.equal(estReussie({ meilleur: 5, total: 8 }), true);
  assert.equal(estReussie({ meilleur: 4, total: 8 }), false);
  assert.equal(estReussie(null), false);
});

test('au départ, seule la première leçon est ouverte', () => {
  assert.deepEqual(etats({}), ['ouverte', 'verrouillee', 'verrouillee', 'verrouillee']);
});

test('réussir une leçon débloque la suivante', () => {
  assert.deepEqual(etats({ a: { meilleur: 6, total: 8 } }), ['reussie', 'ouverte', 'verrouillee', 'verrouillee']);
});

test('un échec ne débloque rien', () => {
  assert.deepEqual(etats({ a: { meilleur: 2, total: 8 } }), ['ouverte', 'verrouillee', 'verrouillee', 'verrouillee']);
});

test('une leçon après une leçon non réussie reste verrouillée, même avec un score', () => {
  // cas d'une leçon ajoutée ou allongée après coup : b n'est plus réussie, c et d se referment
  assert.deepEqual(
    etats({ a: { meilleur: 8, total: 8 }, b: { meilleur: 1, total: 8 }, c: { meilleur: 8, total: 8 } }),
    ['reussie', 'ouverte', 'verrouillee', 'verrouillee'],
  );
});

test('le parcours traverse les unités dans l\'ordre', () => {
  const cours = { langue: 'eu', unites: [{ id: 'u1', titre: 'U1', lecons: ['a', 'b'] }, { id: 'u2', titre: 'U2', lecons: ['c'] }] };
  assert.deepEqual(ordreLecons(cours), ['a', 'b', 'c']);
});

test('une leçon ne peut figurer deux fois dans le parcours', () => {
  const cours = { langue: 'eu', unites: [{ id: 'u1', titre: 'U1', lecons: ['a'] }, { id: 'u2', titre: 'U2', lecons: ['a'] }] };
  assert.match(validerCours(cours).join(), /deux fois/);
});
