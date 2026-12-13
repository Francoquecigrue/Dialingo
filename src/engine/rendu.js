// Petits utilitaires DOM, sans framework.

/** Crée un élément : el('p', { class: 'x' }, 'texte', autreNoeud) */
export function el(tag, attrs = {}, ...enfants) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === false || v == null) continue;
    if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else if (k === 'class') n.className = v;
    else n.setAttribute(k, v === true ? '' : v);
  }
  for (const e of enfants.flat()) {
    if (e == null || e === false) continue;
    n.append(e instanceof Node ? e : document.createTextNode(String(e)));
  }
  return n;
}

/**
 * Texte enrichi minimal des fiches : paragraphes séparés par une ligne vide,
 * **gras** et *italique*. Le texte est échappé : pas de HTML arbitraire depuis le contenu.
 */
export function texteEnrichi(source) {
  const frag = document.createDocumentFragment();
  for (const bloc of String(source).split(/\n\s*\n/)) {
    const p = document.createElement('p');
    const morceaux = bloc.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g);
    for (const m of morceaux) {
      if (m.startsWith('**') && m.endsWith('**') && m.length > 4) p.append(el('strong', {}, m.slice(2, -2)));
      else if (m.startsWith('*') && m.endsWith('*') && m.length > 2) p.append(el('em', {}, m.slice(1, -1)));
      else if (m) p.append(document.createTextNode(m));
    }
    frag.append(p);
  }
  return frag;
}

export function melanger(liste) {
  const t = [...liste];
  for (let i = t.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [t[i], t[j]] = [t[j], t[i]];
  }
  return t;
}
