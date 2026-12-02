# Vidéo de présentation — Kayely Group, nos trois métiers

Vidéo en motion design avec voix off française (1920×1080, 30 i/s, environ 2 min). Elle présente les trois métiers de Kayely Group et met en avant le nouveau métier **Gestion de projets**.

| Fichier | Rôle |
|---|---|
| `kayely-services.mp4` | La vidéo finale : animation, voix off et musique |
| `voix-off.json` | **Le texte de la voix off**, phrase par phrase. C'est ici qu'on modifie ce qui est dit |
| `kayely-services.html` | La source de l'animation. Chaque élément se cale sur une phrase de la voix off |
| `timeline.js` | Le minutage, généré automatiquement à partir de la voix off |
| `logo-kayely.png`, `logo-kayely-blanc.png` | Le logo officiel, et sa version claire pour les fonds bleus |
| `voixoff.py` | Synthétise la voix off française avec Piper, une voix neuronale qui fonctionne hors ligne |
| `musique.py` | Génère la musique d'ambiance (une composition originale, sans droits à payer) |
| `render.cjs` | Exporte l'animation en MP4, image par image |
| `fabriquer.sh` | Enchaîne toutes les étapes ci-dessus |

## Déroulé

1. **Ouverture** : le logo se dévoile, puis l'accroche « Conseil · Formation · Gestion de projets ».
2. **Nos trois métiers** : trois cartes apparaissent, et le badge **NOUVEAU** se pose sur Gestion de projets.
3. **01 Conseil et stratégie d'entreprise.** Cinq étapes s'allument au rythme de la voix :
   - Création : statut juridique, formalités, plan d'affaires.
   - Organisation : un organigramme se construit.
   - Financement : plan de financement et accord.
   - Relance : la courbe du chiffre d'affaires repart à la hausse.
   - Logiciels sur mesure : un écran de Kayely Gestion Pro.
4. **02 Formation** : quatre parcours (finance et comptabilité, gestion de projet, logiciels, IA), puis une attestation de formation.
5. **03 Gestion de projets (NOUVEAU).** Un écran « Nouveau métier », puis :
   - Cadrage : fiche de cadrage.
   - Planification : planning avec jalons et ressources.
   - Suivi-évaluation : indicateurs, avancement, prévu face au réalisé.
   - Rapports : un rapport envoyé à la direction, aux partenaires et aux bailleurs.
6. **Conclusion** : le logo, « Contactez-nous » et kayelygroup.com.

Les chiffres et le projet d'exemple (« Centre de formation ») servent uniquement d'illustration.

## Modifier le texte puis régénérer la vidéo

1. Modifiez les phrases dans `voix-off.json`.
2. Lancez `bash video/fabriquer.sh`.

L'animation se recale toute seule sur la nouvelle voix off : dans le HTML, `data-in="c2+1.5"` signifie « 1,5 s après le début de la phrase c2 ».

Prérequis : python3 avec numpy, `pip install piper-tts`, Playwright (Chromium) et ffmpeg. Il faut aussi la voix Piper `fr_FR-siwis-medium` (fichiers `.onnx` et `.onnx.json`) dans `video/build/voices/`. Elle se télécharge sur [huggingface.co/rhasspy/piper-voices](https://huggingface.co/rhasspy/piper-voices/tree/main/fr/fr_FR). Pour une voix masculine, prenez `fr_FR-tom-medium` et changez `"voix"` dans `voix-off.json`.
