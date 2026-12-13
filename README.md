# Dialingo

Petite application web pour **découvrir** des langues régionales : basque, wallon (liégeois), occitan (languedocien).

Le principe vient de Duolingo (leçons courtes, exercices, progression), mais l'accent est mis sur la compréhension : chaque leçon commence par une **fiche découverte** (culture, étymologie, grammaire) et chaque exercice est suivi d'une **explication**. Le but n'est pas la mémorisation par répétition, c'est de comprendre comment la langue fonctionne et ce qu'elle dit de sa région.

## Lancer en local

Aucune dépendance à installer, aucune étape de build. Il faut Node 20 ou plus.

```sh
npm start            # http://localhost:8000
npm test             # tests unitaires (comparaison des réponses, validation, progression)
npm run valider      # vérifie tout le contenu de content/
```

Ouvrir `index.html` directement depuis le disque ne marche pas : les modules JavaScript et le service worker exigent un serveur.

## En ligne

Adresse : https://francoquecigrue.github.io/dialingo/

Le workflow `.github/workflows/pages.yml` republie l'app à chaque push sur `main` (après `npm test` et `npm run valider`). Prérequis, une seule fois : *Settings > Pages > Build and deployment > Source = GitHub Actions*.

Tous les chemins de l'app sont relatifs, elle fonctionne donc sous le sous-chemin `/dialingo/`, service worker compris. Après une modification de la coquille (HTML, JS, CSS, icônes), changer `VERSION` dans `sw.js` pour que les téléphones récupèrent la nouvelle version.

## Architecture

```
index.html, manifest.webmanifest, sw.js   PWA : installable, utilisable hors ligne
src/app.js                                écrans et routage (#/, #/eu, #/eu/<leçon>)
src/engine/                               moteur, indépendant de toute langue
  contenu.js       chargement + validation des JSON
  validation.js    règles du format (partagées avec le script et la CI)
  exercices.js     un rendu par type d'exercice
  normaliser.js    comparaison tolérante des réponses saisies
  progression.js   scores en localStorage, déblocage des leçons (pas de compte, pas de serveur)
content/                                  le contenu, un dossier par langue
  langues.json
  eu/cours.json, eu/lecons/*.json
  wa/, oc/                                prévus à l'étape 3
docs/format-lecon.md                      le format d'une leçon, champ par champ
```

**Séparation moteur / contenu.** Le code ne contient aucun mot de basque, de wallon ou d'occitan. Ajouter une leçon, c'est ajouter un fichier JSON et une ligne dans `cours.json` ; ajouter une langue, c'est une entrée dans `langues.json` et un dossier. Quelqu'un qui ne code pas peut écrire du contenu en suivant [`docs/format-lecon.md`](docs/format-lecon.md).

**Choix techniques.** JavaScript sans framework ni build : l'app est petite, le contenu est l'essentiel, et le dépôt peut être servi tel quel (GitHub Pages par exemple). Le service worker met en cache l'app et les leçons déjà ouvertes ; le contenu est récupéré réseau d'abord pour que les corrections arrivent vite.

**Fiabilité du contenu.** Chaque leçon doit citer ses sources et porter un statut de vérification (`a_verifier`, `en_cours`, `verifie`), affiché à l'utilisateur. Pour des langues peu documentées en ligne, c'est indispensable : rien ne passe en `verifie` sans relecture par un locuteur.

## Plan

| Étape | Contenu | État |
|---|---|---|
| 1. Cadrage et squelette | PWA, moteur séparé du contenu, format de leçon documenté avec une leçon d'exemple, validation et tests | **fait** |
| 2. Prototype basque | 4 leçons en basque unifié (salutations, se présenter, nombres, article et noms de lieux), chacune avec fiche découverte et sources ; parcours avec déblocage et suivi | **fait** (contenu à faire relire) |
| 3. Wallon et occitan | modules wallon (liégeois) et occitan (languedocien) ; sources citées pour chaque leçon ; liste des points à faire vérifier par des locuteurs ; choix de l'orthographe de référence (voir `content/wa/README.md` et `content/oc/README.md`) | à faire |
| 4. Audio et tests utilisateurs | enregistrements par des locuteurs, lecture dans les exercices ; sessions de test avec quelques utilisateurs et corrections | à faire |

Les quatre leçons basques sont au statut `a_verifier` : aucune n'a été relue par un bascophone, et les sources ont été citées sans pouvoir être consultées en ligne au moment de la rédaction. Les points douteux de chaque leçon sont listés dans son champ `verification.notes`, à soumettre à un relecteur.
