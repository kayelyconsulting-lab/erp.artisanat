# Vidéo de présentation des services Kayely Group

Vidéo en motion design (1920×1080, 30 i/s, environ 1 min 44 s) qui présente les services de Kayely Group, dont le nouveau service **Gestion de projet**.

| Fichier | Rôle |
|---|---|
| `kayely-services.mp4` | La vidéo finale, avec sa musique d'ambiance |
| `kayely-services.html` | La source de l'animation. Ouverte dans un navigateur, elle se joue en direct (barre d'espace : pause, flèches : ±5 s) |
| `render.cjs` | Exporte la page en MP4, image par image (Playwright + ffmpeg) |
| `musique.py` | Génère la bande-son (une composition originale, sans droits à payer) |

## Déroulé

| Temps | Séquence | Ce qui est animé |
|---|---|---|
| 0:00 | Ouverture | Logo K, puis « KAYELY GROUP » lettre par lettre, puis l'accroche |
| 0:06 | Vue d'ensemble | Les 7 services apparaissent en tuiles. Badge **NOUVEAU** sur Gestion de projet |
| 0:14 | 01 Facturation & ventes | Chaîne Devis → Commande → Livraison → Facture, lignes de facture, total calculé, tampon « PAYÉE » |
| 0:25 | 02 Gestion des stocks | Les niveaux de stock montent, un article passe sous le seuil, une alerte de réapprovisionnement s'affiche |
| 0:36 | 03 Trésorerie & paiements | Soldes caisse, banque et mobile money, courbe sur 6 mois, paiement Orange Money rapproché |
| 0:47 | 04 Comptabilité OHADA & fiscalité | Écritures SYSCOHADA équilibrées, puis Bilan, Compte de résultat, TVA et DSF |
| 0:58 | 05 Ressources humaines & paie | L'équipe, puis un bulletin de paie (primes, CNPS, ITS) et le net à payer |
| 1:09 | **06 Gestion de projet (nouveau)** | Écran « Nouveau service », planning Gantt avec jalons et ligne « Aujourd'hui », avancement global, budget consommé, tableau Kanban dont les cartes changent de colonne |
| 1:27 | 07 Hébergement & accompagnement | Bouclier de sécurité et icônes en orbite : cloud, 2FA, sauvegardes, support |
| 1:37 | Conclusion | Logo, promesse, bouton « Demandez votre démonstration », kayelygroup.com |

## Modifier puis régénérer la vidéo

Les textes, les montants et les durées se trouvent dans `kayely-services.html`. Chaque scène porte `data-start` et `data-dur` (en secondes), et chaque élément animé porte `data-in`, son heure d'apparition dans la scène. Si vous changez la longueur d'une scène, mettez à jour `DURATION` et le `data-start` des scènes qui suivent.

```bash
python3 video/musique.py /tmp/musique.wav 104      # bande-son
node video/render.cjs --audio /tmp/musique.wav      # -> video/kayely-services.mp4
node video/render.cjs --stills 20,75                # contrôle rapide : captures PNG
```
