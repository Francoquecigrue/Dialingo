// Comparaison tolérante des réponses saisies.
// Pas de dépendance au DOM : utilisable dans le navigateur et dans les tests Node.

const PONCTUATION = /[.,;:!?¡¿«»"“”()[\]…]/g;

/** Minuscules, apostrophes unifiées, ponctuation retirée, espaces réduits. */
export function normaliser(texte) {
  return String(texte)
    .normalize('NFC')
    .toLowerCase()
    .replace(/[’ʼ`]/g, "'")
    .replace(PONCTUATION, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Version sans diacritiques (é → e, å → a, ò → o…), pour détecter une faute d'accent. */
export function sansDiacritiques(texte) {
  return normaliser(texte).normalize('NFD').replace(/\p{M}/gu, '');
}

/**
 * Compare une saisie aux réponses acceptées.
 * @returns {{ statut: 'exact' | 'accent' | 'faux', attendu: string }}
 *   'accent' : juste à un diacritique près (compté juste, mais signalé).
 */
export function comparer(saisie, reponsesAcceptees) {
  const s = normaliser(saisie);
  const sAsc = sansDiacritiques(saisie);
  for (const r of reponsesAcceptees) {
    if (normaliser(r) === s) return { statut: 'exact', attendu: r };
  }
  for (const r of reponsesAcceptees) {
    if (sansDiacritiques(r) === sAsc) return { statut: 'accent', attendu: r };
  }
  return { statut: 'faux', attendu: reponsesAcceptees[0] };
}
