// Un rendu par type d'exercice. Ajouter un type = ajouter une entrée ici
// + l'ajouter à TYPES_EXERCICE dans validation.js + le documenter dans docs/format-lecon.md.
import { el, melanger, texteEnrichi } from './rendu.js';
import { comparer } from './normaliser.js';

/**
 * @param {object} ex       l'exercice (voir docs/format-lecon.md)
 * @param {object} ctx      { langue: {id, nom, ...}, suite: (juste: boolean) => void }
 * @returns {HTMLElement}
 */
export function rendreExercice(ex, ctx) {
  const rendu = RENDUS[ex.type];
  if (!rendu) throw new Error(`Type d'exercice inconnu : ${ex.type}`);
  return rendu(ex, ctx);
}

/** Bandeau de correction : verdict + explication + bouton Continuer. */
function correction(juste, message, ex, suite) {
  const bouton = el('button', { class: 'bouton principal', onclick: () => suite(juste) }, 'Continuer');
  const bloc = el('div', { class: `correction ${juste ? 'juste' : 'faux'}`, role: 'status' },
    el('p', { class: 'verdict' }, message),
    el('div', { class: 'explication' }, texteEnrichi(ex.explication)),
    bouton,
  );
  queueMicrotask(() => bouton.focus());
  return bloc;
}

const RENDUS = {
  choix(ex, { suite }) {
    const zone = el('div', { class: 'exercice' });
    const options = melanger(ex.options.map((texte, index) => ({ texte, index })));
    const liste = el('div', { class: 'options' });
    for (const o of options) {
      liste.append(el('button', {
        class: 'option',
        onclick: (ev) => {
          const juste = o.index === ex.reponse;
          liste.querySelectorAll('button').forEach((b) => { b.disabled = true; });
          ev.currentTarget.classList.add(juste ? 'juste' : 'faux');
          liste.children[options.findIndex((x) => x.index === ex.reponse)].classList.add('juste');
          zone.append(correction(juste, juste ? 'Juste !' : `Réponse : ${ex.options[ex.reponse]}`, ex, suite));
        },
      }, o.texte));
    }
    zone.append(el('p', { class: 'consigne' }, ex.consigne), el('p', { class: 'question' }, ex.question), liste);
    return zone;
  },

  traduction(ex, { langue, suite }) {
    const zone = el('div', { class: 'exercice' });
    const vers = ex.sens === 'fr-vers-langue' ? langue.nom.toLowerCase() : 'français';
    const champ = el('input', {
      type: 'text', class: 'saisie', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false',
      'aria-label': `Votre réponse en ${vers}`, placeholder: `En ${vers}…`,
      lang: ex.sens === 'fr-vers-langue' ? langue.id : 'fr',
    });
    const valider = el('button', { class: 'bouton principal', type: 'submit' }, 'Valider');
    const form = el('form', {
      class: 'formulaire',
      onsubmit: (ev) => {
        ev.preventDefault();
        if (!champ.value.trim()) return;
        const r = comparer(champ.value, ex.reponses);
        champ.disabled = true; valider.disabled = true;
        const message = {
          exact: 'Juste !',
          accent: `Juste, attention à l'orthographe : ${r.attendu}`,
          faux: `Réponse attendue : ${r.attendu}`,
        }[r.statut];
        zone.append(correction(r.statut !== 'faux', message, ex, suite));
      },
    }, champ, valider);
    zone.append(el('p', { class: 'consigne' }, ex.consigne), el('p', { class: 'question' }, ex.question), form);
    queueMicrotask(() => champ.focus());
    return zone;
  },

  association(ex, { suite }) {
    // Cliquer un mot à gauche puis sa traduction à droite. Une erreur = exercice compté faux, mais on termine l'appariement.
    const zone = el('div', { class: 'exercice' });
    const gauche = el('div', { class: 'colonne' });
    const droite = el('div', { class: 'colonne' });
    let selection = null;
    let erreurs = 0;
    let trouvees = 0;

    const choisirGauche = (bouton) => {
      gauche.querySelectorAll('.selection').forEach((b) => b.classList.remove('selection'));
      selection = bouton; bouton.classList.add('selection');
    };
    const choisirDroite = (bouton) => {
      if (!selection) return;
      if (selection.dataset.paire === bouton.dataset.paire) {
        for (const b of [selection, bouton]) { b.disabled = true; b.classList.remove('selection'); b.classList.add('juste'); }
        selection = null;
        if (++trouvees === ex.paires.length) {
          zone.append(correction(erreurs === 0, erreurs === 0 ? 'Tout juste !' : `Terminé, avec ${erreurs} erreur${erreurs > 1 ? 's' : ''}.`, ex, suite));
        }
      } else {
        erreurs++;
        bouton.classList.add('faux');
        setTimeout(() => bouton.classList.remove('faux'), 600);
      }
    };
    melanger(ex.paires.map((p, i) => ({ t: p[0], i }))).forEach(({ t, i }) =>
      gauche.append(el('button', { class: 'option', 'data-paire': i, onclick: (e) => choisirGauche(e.currentTarget) }, t)));
    melanger(ex.paires.map((p, i) => ({ t: p[1], i }))).forEach(({ t, i }) =>
      droite.append(el('button', { class: 'option', 'data-paire': i, onclick: (e) => choisirDroite(e.currentTarget) }, t)));

    zone.append(el('p', { class: 'consigne' }, ex.consigne), el('div', { class: 'association' }, gauche, droite));
    return zone;
  },
};
