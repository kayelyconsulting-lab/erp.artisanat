# Convertit les captures en JPG pour Remotion et enregistre la position des éléments
# (src/tuto-boxes.json), la couleur des champs (pour simuler la saisie) et quelques
# zones du tableau de bord mesurées à la main.
import json, os, subprocess
from PIL import Image
ICI = os.path.dirname(os.path.abspath(__file__))
CAP, PUB, SRC = f'{ICI}/captures', f'{ICI}/../public/tuto', f'{ICI}/../src'
os.makedirs(PUB, exist_ok=True)
noms = [f'd{n:02d}' for n in (1, 2, 3, 4, 5, 6, 7, 9, 10, 12, 13, 14, 15, 16)] + [f'm{n:02d}' for n in (1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 17)]
for n in noms:
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', f'{CAP}/{n}.png', '-q:v', '2', f'{PUB}/{n}.jpg'], check=True)
b = json.load(open(f'{CAP}/positions.json'))
couleurs = {}
for cle, champs in [('d02', ['code']), ('d04', ['user', 'pass']), ('d05', ['p1', 'p2']), ('m02', ['code']), ('m04', ['user', 'pass']), ('m05', ['p1', 'p2'])]:
    im = Image.open(f'{CAP}/{cle}.png').convert('RGB'); W, H = im.size
    for c in champs:
        x, y, w, h = b[cle][c]
        couleurs[f'{cle}.{c}'] = '#%02x%02x%02x' % im.getpixel((int((x + w) * W) - int(0.06 * w * W), int((y + h / 2) * H)))
b['colors'] = couleurs
b['d06'].update({'kpi': [0.189, 0.306, 0.796, 0.115], 'chartCard': [0.189, 0.441, 0.393, 0.367], 'donut': [0.592, 0.441, 0.393, 0.367],
                 'logout': [0.011, 0.944, 0.151, 0.04], 'alerts': [0.189, 0.163, 0.796, 0.122]})
json.dump(b, open(f'{SRC}/tuto-boxes.json', 'w'))
