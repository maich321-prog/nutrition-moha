# Nutrition Moha

Petite appli mobile (PWA) pour suivre mon plan nutrition de boxeur : menu du jour, semaine, courses, préparation, recettes, poids et objectif 60 kg.

- HTML, CSS et JavaScript simples, sans framework.
- Marche sans internet une fois ouverte.
- Les données perso (poids, cases cochées) restent dans le téléphone (localStorage), jamais ici.

## Fichiers

| Fichier | Rôle |
|---|---|
| `index.html` | la page |
| `style.css` | les couleurs et la mise en page |
| `data.js` | **tout le plan** : repas, menu, courses, préparation, règles |
| `app.js` | la logique (onglets, calculs, sauvegarde) |
| `sw.js` | le mode hors ligne |
| `manifest.json` + `icons/` | l'installation sur l'écran d'accueil |

## Tester sur le PC

```
python -m http.server 8765
```
puis ouvrir http://localhost:8765 dans Chrome.

## Mettre le site à jour

```
git add .
git commit -m "ce que j'ai changé"
git push
```
GitHub Pages remet le site à jour en 1 ou 2 minutes. Sur le téléphone, fermer et rouvrir l'appli (avec internet).
Si tu ajoutes ou renommes un fichier : l'ajouter dans la liste de `sw.js` et changer `VERSION`.
