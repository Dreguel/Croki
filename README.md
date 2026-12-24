# Croki

Jeu de lettres solo en 3D : relie les lettres qui se touchent pour nourrir Croki avant que sa barre de faim soit vide. En français, anglais, espagnol, portugais, allemand et italien.

## Mettre le jeu en ligne

Dans GitHub : Settings → Pages → Source « Deploy from a branch » → branche `main`, dossier `/ (root)` → Save. Le jeu est ensuite sur https://dreguel.github.io/Croki/

Pour l'essayer sur un PC : `python -m http.server` dans ce dossier, puis http://localhost:8000

## Appli Android

`Croki.apk` s'installe sur Android 7 ou plus récent : https://github.com/Dreguel/Croki/raw/main/Croki.apk

Le jeu est dans l'APK, donc jouable hors ligne. À l'ouverture, l'appli lit `version.txt` ici, sur la branche `main`, télécharge les fichiers qui ont changé, vérifie leur empreinte et passe à la nouvelle version. **Le dépôt doit rester public pour que ça marche.**

- Mettre à jour le jeu : modifier les fichiers, lancer `python3 outils/publier.py`, puis commit et push. Sans `publier.py`, l'appli ne voit pas le changement.
- La nouvelle appli se propose toute seule dans le jeu, se télécharge et s'installe avec l'accord du joueur (`maj.js`, `Installeur.java`). Android refuse un APK signé avec une autre clé.
- Refaire l'APK (seulement si on touche au dossier `android/`) : augmenter `versionCode` dans le manifeste, `APK` dans `Jeu.java` et la ligne `apk` de `version.txt`, puis lancer `outils/apk.sh` avec la même clé de signature. La clé n'est pas dans ce dépôt et ne doit pas y être mise.

## Les fichiers

| Fichier | Rôle |
|---|---|
| `index.html` | Écrans et styles |
| `jeu.js` | Règles, score, missions. Les réglages de difficulté sont dans `REGLES` et `vitesse()` |
| `social.js` | Grille du jour, partage, classement, dressing |
| `rendu.js` | 3D : plateau, tuiles, Croki, effets |
| `tenues.js` | Accessoires et pelages, avec leur prix |
| `son.js` | Musique, sons et vibrations |
| `modes.js` | Série de jours, missions, duel, Zen, album, évolution de Croki |
| `monde.js` | Classement par pays et mondial (Supabase, base décrite dans `outils/classement.sql`) |
| `effets.js` | Pièces qui volent, mots géants, fête de niveau |
| `maj.js` | Écran de mise à jour de l'appli |
| `langues.js` | Textes et fréquence des lettres par langue |
| `dico.js`, `mots-*.txt` | Recherche de mots et dictionnaires |
| `outils/` | Scripts qui ont servi à fabriquer les dictionnaires et les lettres |

## Licences des éléments utilisés

- Three.js 0.160 : MIT. Police Lilita One : OFL 1.1.
- Mots français et anglais : an-array-of-french-words et an-array-of-english-words (MIT).
- Mots espagnols, portugais, allemands et italiens : filtrés avec les dictionnaires Hunspell (allemand GPL 2/3, italien GPL 3, espagnol GPL/LGPL/MPL, portugais LGPL/MPL).
- Mots courants repérés avec les données de fréquence de wordfreq.

À vérifier avant une sortie payante ou avec des pubs, surtout pour l'allemand et l'italien.
