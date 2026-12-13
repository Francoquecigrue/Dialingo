// Point d'entrée : routage par hash et écrans. Aucune langue n'est codée ici.
//   #/                 choix de la langue
//   #/<langue>         parcours de la langue
//   #/<langue>/<id>    une leçon : fiche découverte → exercices → bilan
import { chargerLangues, chargerCours, chargerLecon } from './engine/contenu.js';
import { rendreExercice } from './engine/exercices.js';
import { enregistrer, estReussie, resultat, minimumPourReussir, ordreLecons, parcours, reinitialiser } from './engine/progression.js';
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
  const etats = parcours(idLangue, cours);
  const total = etats.size;
  const reussies = [...etats.values()].filter((e) => e.etat === 'reussie').length;
  const prochaine = [...etats.entries()].find(([, e]) => e.etat === 'ouverte')?.[0];
  const titres = new Map(unites.flatMap((u) => u.lecons.map((lc) => [lc.id, lc.titre])));

  const carteLecon = (lc, numero) => {
    const { etat, resultat: r, precedente } = etats.get(lc.id);
    const contenu = [
      el('span', { class: 'numero', 'aria-hidden': 'true' }, etat === 'reussie' ? '✓' : etat === 'verrouillee' ? '🔒' : String(numero)),
      el('span', { class: 'titre' }, lc.titre),
      el('span', { class: 'objectif' }, lc.objectif),
      etat === 'verrouillee' && el('span', { class: 'etat' }, `Réussissez d’abord « ${titres.get(precedente)} »`),
      etat !== 'verrouillee' && r && el('span', { class: 'etat' },
        `Meilleur score : ${r.meilleur}/${r.total}`,
        etat === 'ouverte' && ` · ${minimumPourReussir(r.total)} bonnes réponses pour débloquer la suite`),
      lc.id === prochaine && el('span', { class: 'badge pilote' }, r ? 'À refaire' : 'À faire'),
    ];
    return el('li', {}, etat === 'verrouillee'
      ? el('div', { class: 'lecon verrouillee', 'aria-disabled': 'true' }, contenu)
      : el('a', { href: `#/${idLangue}/${lc.id}`, class: `lecon ${etat}` }, contenu));
  };

  let numero = 0;
  afficher(
    el('a', { href: '#/', class: 'retour' }, '← Langues'),
    el('h1', { lang: idLangue }, langue.endonyme),
    el('p', { class: 'intro' }, `${langue.nom}, ${langue.variante}.`),
    langue.presentation && el('div', { class: 'presentation' }, texteEnrichi(langue.presentation)),
    el('div', { class: 'suivi' },
      el('p', {}, reussies === total ? `Parcours terminé : ${total} leçons réussies.` : `${reussies} leçon${reussies > 1 ? 's' : ''} réussie${reussies > 1 ? 's' : ''} sur ${total}`),
      el('div', { class: 'progression', role: 'progressbar', 'aria-valuemin': 0, 'aria-valuemax': total, 'aria-valuenow': reussies },
        el('div', { class: 'remplissage', style: `width:${(reussies / total) * 100}%` })),
      prochaine && el('a', { class: 'bouton principal', href: `#/${idLangue}/${prochaine}` }, reussies || etats.get(prochaine).resultat ? 'Continuer' : 'Commencer')),
    unites.map((u) => el('section', { class: 'unite' },
      el('h2', {}, u.titre),
      el('ol', { class: 'lecons' }, u.lecons.map((lc) => carteLecon(lc, ++numero))),
    )),
    [...etats.values()].some((e) => e.resultat)
      && el('button', {
        class: 'lien-discret',
        onclick: () => {
          if (confirm(`Effacer toute votre progression en ${langue.nom.toLowerCase()} ?`)) { reinitialiser(idLangue); ecranLangue(idLangue); }
        },
      }, 'Réinitialiser ma progression'),
  );
}

async function ecranLecon(idLangue, idLecon) {
  const langue = (await langues()).find((l) => l.id === idLangue);
  if (!langue) return ecranErreur('Langue inconnue.');
  const cours = await chargerCours(idLangue);
  const ordre = ordreLecons(cours);
  if (!ordre.includes(idLecon)) return ecranErreur('Cette leçon ne fait pas partie du parcours.');
  const etat = parcours(idLangue, cours).get(idLecon);
  if (etat.etat === 'verrouillee') {
    const requise = await chargerLecon(idLangue, etat.precedente);
    return afficher(
      el('a', { href: `#/${idLangue}`, class: 'retour' }, `← ${langue.endonyme}`),
      el('h1', {}, 'Leçon verrouillée'),
      el('p', {}, `Réussissez d’abord la leçon « ${requise.titre} » pour ouvrir celle-ci.`),
      el('a', { class: 'bouton principal', href: `#/${idLangue}/${requise.id}` }, `Aller à « ${requise.titre} »`),
    );
  }
  const idSuivante = ordre[ordre.indexOf(idLecon) + 1];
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
    if (i >= lecon.exercices.length) return bilan(justes).catch((err) => ecranErreur(err.message));
    const total = lecon.exercices.length;
    afficher(
      retour.cloneNode(true),
      el('div', { class: 'progression', role: 'progressbar', 'aria-valuemin': 0, 'aria-valuemax': total, 'aria-valuenow': i },
        el('div', { class: 'remplissage', style: `width:${(i / total) * 100}%` })),
      rendreExercice(lecon.exercices[i], { langue, suite: (juste) => exercice(i + 1, justes + (juste ? 1 : 0)) }),
    );
  }

  // 3. Bilan : réussite et déblocage, fiche, sources, statut de vérification
  async function bilan(justes) {
    const total = lecon.exercices.length;
    const avant = estReussie(resultat(idLangue, lecon.id));
    const r = enregistrer(idLangue, lecon.id, { justes, total });
    const reussie = estReussie(r);
    const minimum = minimumPourReussir(total);
    const suivante = idSuivante ? await chargerLecon(idLangue, idSuivante) : null;

    let message;
    if (!reussie) message = `Il faut au moins ${minimum} bonnes réponses sur ${total} pour débloquer la suite. Relisez la fiche et réessayez.`;
    else if (!suivante) message = 'Vous avez terminé tout le parcours disponible. Bravo.';
    else if (!avant) message = `Leçon réussie. Leçon suivante débloquée : « ${suivante.titre} ».`;
    else message = justes < minimum ? `Score plus bas cette fois, mais la leçon reste acquise (meilleur score : ${r.meilleur}/${total}).` : 'Leçon réussie.';

    afficher(
      retour.cloneNode(true),
      el('h1', {}, 'Leçon terminée'),
      el('p', { class: 'score-final' }, `${justes} / ${total}`),
      el('p', { class: `message-bilan ${reussie ? 'reussi' : 'echec'}` }, message),
      el('div', { class: 'actions' },
        reussie && suivante && el('a', { class: 'bouton principal', href: `#/${idLangue}/${suivante.id}` }, 'Leçon suivante'),
        el('button', { class: reussie ? 'bouton' : 'bouton principal', onclick: () => exercice(0, 0) }, 'Recommencer'),
        el('a', { class: 'bouton', href: `#/${idLangue}` }, 'Retour au parcours')),
      el('details', { class: 'revoir', open: !reussie }, el('summary', {}, 'Revoir la fiche découverte'), fiche()),
      el('section', { class: 'sources' },
        el('h2', {}, 'Sources'),
        el('ul', {}, lecon.sources.map((s) => el('li', {},
          s.url ? el('a', { href: s.url, target: '_blank', rel: 'noopener' }, s.titre) : s.titre,
          s.note && ` — ${s.note}`)))),
      el('p', { class: `verification ${lecon.verification.statut}` },
        LIBELLES_VERIF[lecon.verification.statut],
        lecon.verification.par && ` (${lecon.verification.par})`, '.'),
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
