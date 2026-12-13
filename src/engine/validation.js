// Validation structurelle des fichiers de contenu (langues, cours, leçons).
// Renvoie une liste d'erreurs lisibles ; liste vide = fichier valide.
// Utilisée par scripts/valider-contenu.mjs (CI, avant commit) et par le moteur au chargement.

export const TYPES_EXERCICE = ['choix', 'traduction', 'association'];
export const TYPES_SECTION = ['culture', 'etymologie', 'grammaire', 'prononciation'];
export const STATUTS_VERIFICATION = ['a_verifier', 'en_cours', 'verifie'];

const estTexte = (v) => typeof v === 'string' && v.trim().length > 0;

export function validerLecon(lecon, { langueAttendue } = {}) {
  const e = [];
  if (!lecon || typeof lecon !== 'object') return ['la leçon doit être un objet JSON'];

  for (const champ of ['id', 'langue', 'titre', 'objectif']) {
    if (!estTexte(lecon[champ])) e.push(`champ « ${champ} » manquant ou vide`);
  }
  if (langueAttendue && lecon.langue !== langueAttendue) {
    e.push(`langue « ${lecon.langue} » alors que le fichier est rangé sous « ${langueAttendue} »`);
  }

  // Fiche découverte
  const d = lecon.decouverte;
  if (!d || !Array.isArray(d.sections) || d.sections.length === 0) {
    e.push('« decouverte.sections » doit contenir au moins une section');
  } else {
    d.sections.forEach((s, i) => {
      if (!TYPES_SECTION.includes(s.type)) e.push(`decouverte.sections[${i}] : type « ${s.type} » inconnu (${TYPES_SECTION.join(', ')})`);
      if (!estTexte(s.titre)) e.push(`decouverte.sections[${i}] : titre manquant`);
      if (!estTexte(s.texte)) e.push(`decouverte.sections[${i}] : texte manquant`);
    });
  }

  // Exercices
  if (!Array.isArray(lecon.exercices) || lecon.exercices.length === 0) {
    e.push('« exercices » doit contenir au moins un exercice');
  } else {
    const ids = new Set();
    lecon.exercices.forEach((x, i) => {
      const p = `exercices[${i}]`;
      if (!estTexte(x.id)) e.push(`${p} : id manquant`);
      else if (ids.has(x.id)) e.push(`${p} : id « ${x.id} » en double`);
      else ids.add(x.id);
      if (!TYPES_EXERCICE.includes(x.type)) { e.push(`${p} : type « ${x.type} » inconnu (${TYPES_EXERCICE.join(', ')})`); return; }
      if (!estTexte(x.consigne)) e.push(`${p} : consigne manquante`);
      if (!estTexte(x.explication)) e.push(`${p} : explication manquante (obligatoire : l'app explique toujours)`);

      if (x.type === 'choix') {
        if (!estTexte(x.question)) e.push(`${p} : question manquante`);
        if (!Array.isArray(x.options) || x.options.length < 2) e.push(`${p} : au moins 2 options`);
        else if (!Number.isInteger(x.reponse) || x.reponse < 0 || x.reponse >= x.options.length) e.push(`${p} : « reponse » doit être l'index d'une option`);
      }
      if (x.type === 'traduction') {
        if (!estTexte(x.question)) e.push(`${p} : question manquante`);
        if (!['fr-vers-langue', 'langue-vers-fr'].includes(x.sens)) e.push(`${p} : « sens » doit valoir fr-vers-langue ou langue-vers-fr`);
        if (!Array.isArray(x.reponses) || !x.reponses.every(estTexte) || x.reponses.length === 0) e.push(`${p} : « reponses » doit lister au moins une réponse acceptée`);
      }
      if (x.type === 'association') {
        if (!Array.isArray(x.paires) || x.paires.length < 2) e.push(`${p} : au moins 2 paires`);
        else if (!x.paires.every((pr) => Array.isArray(pr) && pr.length === 2 && pr.every(estTexte))) e.push(`${p} : chaque paire est [langue, français]`);
      }
    });
  }

  // Sources et vérification : obligatoires, c'est le contrat de fiabilité du projet
  if (!Array.isArray(lecon.sources) || lecon.sources.length === 0) {
    e.push('« sources » doit citer au moins une source');
  } else {
    lecon.sources.forEach((s, i) => { if (!estTexte(s.titre)) e.push(`sources[${i}] : titre manquant`); });
  }
  const v = lecon.verification;
  if (!v || !STATUTS_VERIFICATION.includes(v.statut)) {
    e.push(`« verification.statut » doit valoir ${STATUTS_VERIFICATION.join(', ')}`);
  } else if (v.statut === 'verifie' && !estTexte(v.par)) {
    e.push('« verification.par » obligatoire quand le statut est « verifie »');
  }
  return e;
}

export function validerCours(cours, { langueAttendue } = {}) {
  const e = [];
  if (!cours || typeof cours !== 'object') return ['le cours doit être un objet JSON'];
  if (langueAttendue && cours.langue !== langueAttendue) e.push(`langue « ${cours.langue} » ≠ « ${langueAttendue} »`);
  if (!Array.isArray(cours.unites)) return [...e, '« unites » doit être une liste'];
  const vues = new Set();
  cours.unites.forEach((u, i) => {
    if (!estTexte(u.id) || !estTexte(u.titre)) e.push(`unites[${i}] : id et titre requis`);
    if (!Array.isArray(u.lecons) || !u.lecons.every(estTexte)) { e.push(`unites[${i}] : « lecons » doit lister des identifiants`); return; }
    if (u.lecons.length === 0) e.push(`unites[${i}] : unité vide`);
    // Le parcours est linéaire : une leçon n'y figure qu'une fois, sinon le déblocage serait ambigu.
    for (const id of u.lecons) {
      if (vues.has(id)) e.push(`unites[${i}] : la leçon « ${id} » figure deux fois dans le parcours`);
      vues.add(id);
    }
  });
  return e;
}

export function validerLangues(index) {
  const e = [];
  if (!index || !Array.isArray(index.langues)) return ['« langues » doit être une liste'];
  index.langues.forEach((l, i) => {
    for (const c of ['id', 'nom', 'endonyme', 'variante', 'statut']) if (!estTexte(l[c])) e.push(`langues[${i}] : « ${c} » manquant`);
    if (!['disponible', 'pilote', 'a_venir'].includes(l.statut)) e.push(`langues[${i}] : statut « ${l.statut} » inconnu`);
  });
  return e;
}
