#!/usr/bin/env node
// Vérifie tout le contenu : node scripts/valider-contenu.mjs
// Code de sortie 1 si une erreur est trouvée.
import { readFile, readdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { validerLangues, validerCours, validerLecon } from '../src/engine/validation.js';

const RACINE = new URL('../content/', import.meta.url).pathname;
let erreurs = 0;

function rapport(fichier, liste) {
  if (liste.length === 0) { console.log(`ok    ${fichier}`); return; }
  erreurs += liste.length;
  console.log(`ERREUR ${fichier}`);
  for (const e of liste) console.log(`       - ${e}`);
}

async function lireJSON(chemin) {
  try { return JSON.parse(await readFile(chemin, 'utf8')); }
  catch (e) { rapport(chemin, [`JSON illisible : ${e.message}`]); return null; }
}

const index = await lireJSON(join(RACINE, 'langues.json'));
if (index) {
  rapport('langues.json', validerLangues(index));
  for (const langue of index.langues ?? []) {
    const cheminCours = join(RACINE, langue.id, 'cours.json');
    if (langue.statut === 'a_venir') continue;
    if (!existsSync(cheminCours)) { rapport(`${langue.id}/cours.json`, ['fichier absent alors que la langue est ouverte']); continue; }
    const cours = await lireJSON(cheminCours);
    if (!cours) continue;
    rapport(`${langue.id}/cours.json`, validerCours(cours, { langueAttendue: langue.id }));

    const referencees = new Set((cours.unites ?? []).flatMap((u) => u.lecons ?? []));
    const dossier = join(RACINE, langue.id, 'lecons');
    const fichiers = existsSync(dossier) ? (await readdir(dossier)).filter((f) => f.endsWith('.json')) : [];
    const presentes = new Set(fichiers.map((f) => f.replace(/\.json$/, '')));

    for (const id of referencees) {
      if (!presentes.has(id)) rapport(`${langue.id}/cours.json`, [`la leçon « ${id} » est référencée mais ${langue.id}/lecons/${id}.json n'existe pas`]);
    }
    for (const f of fichiers) {
      const lecon = await lireJSON(join(dossier, f));
      if (!lecon) continue;
      const liste = validerLecon(lecon, { langueAttendue: langue.id });
      if (lecon.id !== f.replace(/\.json$/, '')) liste.push(`l'id « ${lecon.id} » doit correspondre au nom du fichier`);
      if (!referencees.has(lecon.id)) liste.push('leçon absente de cours.json (elle ne sera pas affichée)');
      rapport(`${langue.id}/lecons/${f}`, liste);
    }
  }
}

if (erreurs) { console.log(`\n${erreurs} erreur(s).`); process.exit(1); }
console.log('\nContenu valide.');
