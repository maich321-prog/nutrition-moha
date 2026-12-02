# Nutrition Moha (appli PWA)

- Projet séparé du projet YouTube : travailler seulement dans ce dossier.
- Moha débute en code, parle français (Belgique) : réponses courtes et concrètes. Déjeuner = matin, dîner = midi, souper = soir.
- Site : https://maich321-prog.github.io/nutrition-moha/ (GitHub Pages, branche main, racine). Dépôt public : maich321-prog/nutrition-moha.
- Tout le plan (repas, menu, courses, prep, règles) est dans `data.js`. La logique dans `app.js`.
- Les données perso restent dans le localStorage du téléphone (clés `nm_…`), jamais dans le dépôt.
- Mise à jour : modifier, tester avec `python -m http.server 8765`, puis `git add . ; git commit ; git push`. Si un fichier est ajouté/renommé : liste + `VERSION` dans `sw.js`.
- Le navigateur intégré de l'appli Claude bloque les service workers : tester le hors-ligne dans Chrome.
- Halal : rien de haram dans les repas.
- Menu : `data.js` donne les fréquences, `planning.js` choisit les jours (espacement maximum) et remplit les préparations. Test : `node tests/planning.test.js`. Jamais de semoule.
