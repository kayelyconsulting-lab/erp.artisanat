# Vidéos Kayely Group (pub et tutoriel)

Publicité en motion design pour Kayely Group / KAYELY GESTION PRO, réalisée avec [Remotion](https://www.remotion.dev) (React).
Voix off française, musique, sous-titres animés et vrai logo.

## Formats produits

| Composition | Fichier | Taille | Usage |
|---|---|---|---|
| `PubV` | `kayely-reseaux-9x16.mp4` | 1080×1920, 32 s | TikTok, Reels, Shorts |
| `PubV` (montage) | `kayely-reseaux-15s-9x16.mp4` | 1080×1920, 15 s | Stories, statuts WhatsApp |
| `Pub45` | `kayely-reseaux-4x5.mp4` | 1080×1350, 32 s | Fil Instagram / Facebook |
| `PubH` | `kayely-reseaux-16x9.mp4` | 1920×1080, 32 s | YouTube, LinkedIn |

## Utilisation

```bash
cd marketing/pub-video
npm install
npm run studio   # éditeur visuel Remotion dans le navigateur (aperçu image par image)
npm run rendu    # rend les 4 vidéos dans out/ (nécessite ffmpeg pour la version 15 s)
```

## Où modifier quoi

- `src/Pub.tsx` : toute l'animation.
  - `T` (en haut) : moment de chaque animation, en images (30 images = 1 s), calé sur la voix off.
  - `Intro`, `Problem`, `Product`, `Features`, `Values`, `Cta` : les 6 scènes.
  - `Cta` : écran de fin (site, téléphone, e-mail).
  - Chiffres du tableau de bord (fictifs) : `kpis` et `bars` dans `Product`.
- `src/captions.json` : sous-titres mot par mot (`s`/`e` = début/fin en images).
- `public/` : logo (versions couleur et blanche, symbole seul) et bande-son complète `mix.m4a`.
- `audio/` : sources de la bande-son.
  - `voix/` : les 6 phrases de voix off et leur texte (`textes.txt`), générées avec la voix libre Piper `fr_FR-siwis-medium`.
  - `musique.py` : musique de fond générée par programme, libre de droits (`python3 musique.py 32 musique.wav`).
  - `mix15.m4a` : bande-son de la version 15 s.

Si vous changez le texte de la voix off, régénérez les phrases, refaites le mixage, puis ajustez `T` et `captions.json`.

## Tutoriel vidéo de l'ERP (composition `Tuto`)

Vidéo de 2 min 15 (1920×1080) qui montre pas à pas l'accès à KAYELY GESTION PRO et son utilisation,
sur ordinateur puis sur mobile. Elle utilise de **vraies captures** de l'ERP de ce dépôt, sur une
société fictive « Akwaba Services SARL » (code `akwaba`) remplie de données de démonstration.

```bash
npm run rendu:tuto        # produit out/kayely-tutoriel-erp.mp4
```

- `src/Tuto.tsx` : l'animation (cadre navigateur et téléphone, curseur, clics, saisie simulée, zooms, surbrillances).
  - `PANEL` : numéro, titre et consigne de chaque étape (panneau de gauche).
  - `D_SHOTS`, `D_CAM`, `D_CURSOR`, `D_HLS`, `D_MASKS` : écrans, zooms, curseur, encadrés et saisie côté ordinateur ; `M_...` côté mobile.
  - `at(étape, secondes)` place une action par rapport au début de la phrase de voix off de cette étape.
- `src/tuto-timeline.json` : durée de chaque étape et sous-titres (généré par `tutoriel/chronologie.py`).
- `src/tuto-boxes.json` : position des boutons et champs sur chaque capture (généré par `tutoriel/preparer.py`).
- `public/tuto/` : captures (`d..` ordinateur, `m..` mobile) et bande-son `audio.m4a`.
- `tutoriel/` :
  - `voix/textes.txt` et `voix/0..15.m4a` : les 16 phrases de voix off (voix Piper `fr_FR-siwis-medium`).
  - `chronologie.py` : recalcule la chronologie, la musique (`musique_tuto.py`) et le mixage après un changement de voix off.
  - `capturer.sh` : refait toutes les captures après une évolution de l'ERP (serveur PHP local, société de démonstration, Playwright).

Après de nouvelles captures, vérifiez les images clés (`npm run apercu` ou `npm run studio`) : si un écran a changé de
mise en page, ajustez les zooms et les encadrés dans `src/Tuto.tsx`.

## Licence Remotion

Remotion est gratuit pour un particulier ou une entreprise de 3 salariés maximum ; au-delà, une licence entreprise est requise. Voir remotion.dev/license.
