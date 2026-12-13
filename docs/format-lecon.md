# Format d'une leçon

Une leçon = **une fiche découverte** (on explique d'abord) + **des exercices** (chacun suivi d'une explication) + **des sources** et un **statut de vérification**.

Exemple complet et valide : [`content/eu/lecons/kaixo.json`](../content/eu/lecons/kaixo.json).

## Où ranger les fichiers

```
content/
  langues.json                 liste des langues (id, nom, variante, statut)
  <langue>/cours.json          unités et ordre des leçons
  <langue>/lecons/<id>.json    une leçon par fichier ; <id> = nom du fichier
  <langue>/audio/              (étape 4) enregistrements
```

`<langue>` est le code ISO 639 : `eu` basque, `wa` wallon, `oc` occitan.

Après toute modification : `npm run valider`. La même validation tourne dans l'app au chargement et en CI.

## `langues.json`

| Champ | Obligatoire | Description |
|---|---|---|
| `id` | oui | code ISO 639, sert de nom de dossier |
| `nom` | oui | nom en français |
| `endonyme` | oui | nom de la langue dans la langue (*Euskara*, *Walon*, *Occitan*) |
| `variante` | oui | variante enseignée (*batua*, *liégeois*, *languedocien*) |
| `statut` | oui | `pilote`, `disponible` ou `a_venir` (`a_venir` : affichée mais fermée) |
| `presentation` | non | court texte d'accueil de la langue (texte enrichi, voir plus bas) |

## `cours.json`

```json
{
  "langue": "eu",
  "unites": [
    { "id": "premiers-pas", "titre": "Premiers pas", "lecons": ["kaixo", "aurkezpenak"] }
  ]
}
```

Une leçon présente dans `lecons/` mais absente de `cours.json` n'est pas affichée (le validateur le signale).

**L'ordre de `cours.json` est le parcours.** Les leçons se suivent dans cet ordre, unités comprises, et chaque leçon n'y figure qu'une fois. La première est ouverte ; les suivantes se débloquent l'une après l'autre quand la précédente est **réussie**, c'est-à-dire quand son meilleur score atteint 60 % des exercices, arrondi au-dessus (5 sur 8, 5 sur 7). Le seuil est `SEUIL_REUSSITE` dans `src/engine/progression.js`.

Conséquence pour les auteurs : ajouter des exercices à une leçon déjà publiée remet à zéro son meilleur score chez les utilisateurs (l'ancien score n'est plus comparable), et referme les leçons suivantes jusqu'à ce qu'elle soit refaite. Insérer une leçon au milieu du parcours la rend obligatoire pour accéder à la suite.

## Leçon

| Champ | Obligatoire | Description |
|---|---|---|
| `id` | oui | identique au nom du fichier |
| `langue` | oui | identique au dossier |
| `titre` | oui | |
| `objectif` | oui | une phrase : ce qu'on saura faire ou comprendre à la fin |
| `decouverte` | oui | la fiche, montrée **avant** les exercices et consultable au bilan |
| `exercices` | oui | au moins un |
| `sources` | oui | au moins une |
| `verification` | oui | statut de relecture par un locuteur |

### `decouverte`

```json
{
  "titre": "Ce qu'il faut savoir avant de commencer",
  "sections": [
    { "type": "culture",    "titre": "…", "texte": "…" },
    { "type": "etymologie", "titre": "…", "texte": "…" },
    { "type": "grammaire",  "titre": "…", "texte": "…" }
  ]
}
```

Types de section : `culture`, `etymologie`, `grammaire`, `prononciation`. Au moins une section ; viser les trois premières dans chaque leçon, c'est ce qui distingue l'app d'un simple répétiteur.

**Texte enrichi** (dans `texte`, `explication`, `presentation`) : paragraphes séparés par une ligne vide (`\n\n`), `**gras**`, `*italique*` (pour les mots dans la langue étudiée). Pas de HTML : il est affiché tel quel.

### Exercices

Champs communs : `id` (unique dans la leçon), `type`, `consigne`, `explication`.
`explication` est **obligatoire** : elle s'affiche après chaque réponse, juste ou fausse. C'est là que passe l'essentiel de l'apprentissage.

#### `choix` — QCM

```json
{
  "id": "kaixo", "type": "choix",
  "consigne": "Que veut dire ce mot ?",
  "question": "Kaixo",
  "options": ["Salut", "Merci", "Au revoir"],
  "reponse": 0,
  "explication": "…"
}
```

`reponse` est l'index (à partir de 0) de la bonne option. Les options sont mélangées à l'affichage.

#### `traduction` — saisie libre

```json
{
  "id": "traduire-bonjour", "type": "traduction",
  "sens": "fr-vers-langue",
  "consigne": "Traduisez en basque.",
  "question": "Bonjour (le matin)",
  "reponses": ["egun on"],
  "explication": "…"
}
```

- `sens` : `fr-vers-langue` ou `langue-vers-fr`.
- `reponses` : toutes les réponses acceptées ; la première est celle montrée en cas d'erreur.
- Comparaison tolérante : casse, ponctuation et espaces ignorés. Une réponse juste **à un accent près** (é/e, å/a, ò/o…) est comptée juste mais l'orthographe correcte est affichée. Utile pour le wallon et l'occitan, dont les diacritiques sont difficiles à taper.

#### `association` — paires

```json
{
  "id": "paires-salutations", "type": "association",
  "consigne": "Associez chaque expression à sa traduction.",
  "paires": [["kaixo", "salut"], ["agur", "au revoir"]],
  "explication": "…"
}
```

Chaque paire est `[langue, français]`. Deux colonnes mélangées ; une erreur d'appariement rend l'exercice faux, mais on termine quand même.

### `sources`

```json
[{ "titre": "Euskaltzaindia", "url": "https://www.euskaltzaindia.eus/", "note": "norme du batua" }]
```

`url` et `note` sont facultatifs (un dictionnaire papier n'a pas d'URL). Les sources sont affichées au bilan de la leçon.

### `verification`

```json
{ "statut": "a_verifier", "par": "", "date": "", "notes": ["point à faire confirmer"] }
```

- `statut` : `a_verifier`, `en_cours`, `verifie`. Affiché à l'utilisateur au bilan.
- `par` : obligatoire quand le statut est `verifie` (nom ou pseudonyme du relecteur, avec son accord).
- `notes` : liste des points douteux à soumettre au relecteur. Non affichée dans l'app.

## Ajouter un type d'exercice

1. Un rendu dans `src/engine/exercices.js` (objet `RENDUS`).
2. Le type et ses règles dans `src/engine/validation.js`.
3. Une section dans ce document.
