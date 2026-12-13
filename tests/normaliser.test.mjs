import { test } from 'node:test';
import assert from 'node:assert/strict';
import { comparer, normaliser } from '../src/engine/normaliser.js';

test('normaliser : casse, ponctuation, espaces, apostrophes', () => {
  assert.equal(normaliser('  Egun   On ! '), 'egun on');
  assert.equal(normaliser('L’aiga'), "l'aiga");
});

test('comparer : réponse exacte', () => {
  assert.equal(comparer('Eskerrik asko', ['eskerrik asko']).statut, 'exact');
});

test('comparer : faute de diacritique signalée mais acceptée', () => {
  const r = comparer('aiga', ['àiga']);
  assert.equal(r.statut, 'accent');
  assert.equal(r.attendu, 'àiga');
  assert.equal(comparer('bondjou', ['bondjoû']).statut, 'accent');
});

test('comparer : plusieurs réponses acceptées', () => {
  assert.equal(comparer('agur', ['adio', 'agur']).statut, 'exact');
});

test('comparer : mauvaise réponse renvoie la première réponse attendue', () => {
  const r = comparer('kaixo', ['egun on', 'egun on deizula']);
  assert.deepEqual(r, { statut: 'faux', attendu: 'egun on' });
});
