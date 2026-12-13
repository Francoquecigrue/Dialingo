// Point d'entrée : routage par hash et écrans. Aucune langue n'est codée ici.
//   #/                 choix de la langue
//   #/<langue>         parcours de la langue
//   #/<langue>/<id>    une leçon : fiche découverte → exercices → bilan
import { chargerLangues, chargerCours, chargerLecon } from './engine/contenu.js';
import { rendreExercice } from './engine/exercices.js';
import { resultat, enregistrer } from './engine/progression.js';
import { el, texteEnrichi } from './engine/rendu.js';

const app = document.getElementById('app');
let languesCache = null;

const LIBELLES_SECTION = {
  culture: 'Culture',
  etymologie: 'Étymologie',
  grammaire: 'Grammaire',
  prononciation: 'Prononciation',
};
const LIBELLES_VERIF = {
  a_verifier: 'Contenu pas encore relu par un locuteur',
  en_cours: 'Relecture par un locuteur en cours',
  verifie: 'Relu par un locuteur',
};

function afficher(...noeuds) {
  app.replaceChildren(...noeuds.flat().filter((n) => n != null && n !== false));
  window.scrollTo(0, 0);
}

async function langues() {
  languesCache ??= await chargerLangues();
  return languesCache;
}

// ---------- Écrans ----------

async function ecranAccueil() {
  const liste = await langues();
  afficher(
    el('h1', {}, 'Quelle langue découvrir ?'),
    el('p', { class: 'intro' }, 'Des exercices courts, et pour chaque leçon une fiche qui explique : d’où viennent les mots, comment marche la grammaire, ce que la langue raconte de la région.'),
    el('ul', { class: 'cartes' }, liste.map((l) => {
      const ouverte = l.statut !== 'a_venir';
      const contenu = [
        el('span', { class: 'endonyme', lang: l.id }, l.endonyme),
        el('span', { class: 'nom' }, `${l.nom} · ${l.variante}`),
        !ouverte && el('span', { class: 'badge' }, 'Bientôt'),
        l.statut === 'pilote' && el('span', { class: 'badge pilote' }, 'Pilote'),
      ];
      return el('li', {}, ouverte
        ? el('a', { class: 'carte', href: `#/${l.id}` }, contenu)
        : el('div', { class: 'carte fermee', 'aria-disabled': 'true' }, contenu));
    })),
  );
}

async function ecranLangue(idLangue) {
  const langue = (await langues()).find((l) => l.id === idLangue);
  if (!langue || langue.statut === 'a_venir') return ecranErreur('Cette langue n’est pas encore disponible.');
  const cours = await chargerCours(idLangue);
  const unites = await Promise.all(cours.unites.map(async (u) => ({
    ...u,
    lecons: await Promise.all(u.lecons.map((id) => chargerLecon(idLangue, id))),
  })));
  afficher(
    el('a', { href: '#/', class: 'retour' }, '← Langues'),
    el('h1', { lang: idLangue }, langue.endonyme),
    el('p', { class: 'intro' }, `${langue.nom}, ${langue.variante}.`),
    langue.presentation && el('div', { class: 'presentation' }, texteEnrichi(langue.presentation)),
    unites.map((u) => el('section', { class: 'unite' },
      el('h2', {}, u.titre),
      el('ol', { class: 'lecons' }, u.lecons.map((lc) => {
        const r = resultat(idLangue, lc.id);
        return el('li', {}, el('a', { href: `#/${idLangue}/${lc.id}`, class: 'lecon' },
          el('span', { class: 'titre' }, lc.titre),
          el('span', { class: 'objectif' }, lc.objectif),
          r && el('span', { class: 'score' }, `Meilleur score : ${r.meilleur}/${r.total}`),
        ));
      })),
    )),
  );
}

async function ecranLecon(idLangue, idLecon) {
  const langue = (await langues()).find((l) => l.id === idLangue);
  if (!langue) return ecranErreur('Langue inconnue.');
  const lecon = await chargerLecon(idLangue, idLecon);
  const retour = el('a', { href: `#/${idLangue}`, class: 'retour' }, `← ${langue.endonyme}`);

  const fiche = () => el('article', { class: 'fiche' },
    lecon.decouverte.titre && el('h2', {}, lecon.decouverte.titre),
    lecon.decouverte.sections.map((s) => el('section', { class: `section ${s.type}` },
      el('p', { class: 'etiquette' }, LIBELLES_SECTION[s.type]),
      el('h3', {}, s.titre),
      texteEnrichi(s.texte),
    )),
  );

  // 1. Fiche découverte
  afficher(
    retour,
    el('h1', {}, lecon.titre),
    el('p', { class: 'intro' }, lecon.objectif),
    fiche(),
    el('button', { class: 'bouton principal large', onclick: () => exercice(0, 0) }, 'Commencer les exercices'),
  );

  // 2. Exercices, un par écran
  function exercice(i, justes) {
    if (i >= lecon.exercices.length) return bilan(justes);
    const total = lecon.exercices.length;
    afficher(
      retour.cloneNode(true),
      el('div', { class: 'progression', role: 'progressbar', 'aria-valuemin': 0, 'aria-valuemax': total, 'aria-valuenow': i },
        el('div', { class: 'remplissage', style: `width:${(i / total) * 100}%` })),
      rendreExercice(lecon.exercices[i], { langue, suite: (juste) => exercice(i + 1, justes + (juste ? 1 : 0)) }),
    );
  }

  // 3. Bilan, sources, statut de vérification
  function bilan(justes) {
    const total = lecon.exercices.length;
    enregistrer(idLangue, lecon.id, { justes, total });
    afficher(
      retour.cloneNode(true),
      el('h1', {}, 'Leçon terminée'),
      el('p', { class: 'score-final' }, `${justes} / ${total}`),
      el('details', { class: 'revoir' }, el('summary', {}, 'Revoir la fiche découverte'), fiche()),
      el('section', { class: 'sources' },
        el('h2', {}, 'Sources'),
        el('ul', {}, lecon.sources.map((s) => el('li', {},
          s.url ? el('a', { href: s.url, target: '_blank', rel: 'noopener' }, s.titre) : s.titre,
          s.note && ` — ${s.note}`)))),
      el('p', { class: `verification ${lecon.verification.statut}` },
        LIBELLES_VERIF[lecon.verification.statut],
        lecon.verification.par && ` (${lecon.verification.par})`, '.'),
      el('div', { class: 'actions' },
        el('button', { class: 'bouton', onclick: () => exercice(0, 0) }, 'Recommencer'),
        el('a', { class: 'bouton principal', href: `#/${idLangue}` }, 'Retour au parcours')),
    );
  }
}

function ecranErreur(message) {
  afficher(el('h1', {}, 'Oups'), el('pre', { class: 'erreur' }, message), el('a', { href: '#/', class: 'bouton' }, 'Accueil'));
}

// ---------- Routage ----------

async function router() {
  const [idLangue, idLecon] = location.hash.replace(/^#\/?/, '').split('/').filter(Boolean).map(decodeURIComponent);
  try {
    if (idLecon) await ecranLecon(idLangue, idLecon);
    else if (idLangue) await ecranLangue(idLangue);
    else await ecranAccueil();
  } catch (err) {
    console.error(err);
    ecranErreur(err.message);
  }
}

window.addEventListener('hashchange', router);
router();

if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  navigator.serviceWorker.register('sw.js').catch((e) => console.warn('Service worker non enregistré', e));
}
