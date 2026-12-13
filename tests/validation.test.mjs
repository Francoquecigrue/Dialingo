import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { validerLecon } from '../src/engine/validation.js';

const exemple = JSON.parse(await readFile(new URL('../content/eu/lecons/kaixo.json', import.meta.url), 'utf8'));
const copie = () => structuredClone(exemple);

test("la leçon d'exemple est valide", () => {
  assert.deepEqual(validerLecon(exemple, { langueAttendue: 'eu' }), []);
});

test('langue incohérente avec le dossier', () => {
  assert.match(validerLecon(exemple, { langueAttendue: 'oc' }).join(), /langue/);
});

test('explication obligatoire sur chaque exercice', () => {
  const l = copie(); delete l.exercices[0].explication;
  assert.match(validerLecon(l).join(), /explication manquante/);
});

test("index de réponse hors limites pour un QCM", () => {
  const l = copie(); l.exercices[0].reponse = 9;
  assert.match(validerLecon(l).join(), /reponse/);
});

test('sources obligatoires', () => {
  const l = copie(); l.sources = [];
  assert.match(validerLecon(l).join(), /sources/);
});

test('statut « verifie » exige un relecteur', () => {
  const l = copie(); l.verification = { statut: 'verifie', par: '' };
  assert.match(validerLecon(l).join(), /verification\.par/);
});

test('ids d\'exercice en double', () => {
  const l = copie(); l.exercices[1].id = l.exercices[0].id;
  assert.match(validerLecon(l).join(), /en double/);
});

test('type d\'exercice inconnu', () => {
  const l = copie(); l.exercices[0].type = 'dictée';
  assert.match(validerLecon(l).join(), /inconnu/);
});

test('toutes les leçons basques du parcours sont valides', async () => {
  const cours = JSON.parse(await readFile(new URL('../content/eu/cours.json', import.meta.url), 'utf8'));
  for (const id of cours.unites.flatMap((u) => u.lecons)) {
    const l = JSON.parse(await readFile(new URL(`../content/eu/lecons/${id}.json`, import.meta.url), 'utf8'));
    assert.deepEqual(validerLecon(l, { langueAttendue: 'eu' }), [], id);
  }
});
