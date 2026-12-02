# Calcule la chronologie du tutoriel à partir des phrases de voix off (voix/0..15.m4a) :
# durée de chaque étape, sous-titres, puis musique et mixage -> public/tuto/audio.m4a.
# Pour changer le texte : modifier voix/textes.txt, régénérer les phrases avec Piper
# (voix fr_FR-siwis-medium, --length-scale 0.97), puis relancer ce script.
import json, os, re, subprocess
ICI = os.path.dirname(os.path.abspath(__file__))
FPS = 30
lignes = open(f'{ICI}/voix/textes.txt').read().strip().split('\n')
remplacements = [('Kayéli', 'Kayely'), ('é, erre, pé, point kayéli group point com', 'erp.kayelygroup.com'), ('Syscoada', 'SYSCOHADA'),
                 ('zéro cinq, zéro zéro, soixante-dix, soixante-cinq, soixante', '05 00 70 65 60'), ('Étape un', 'Étape 1'), ('Étape deux', 'Étape 2'),
                 ('Étape trois', 'Étape 3'), ('Étape quatre', 'Étape 4'), ('huit caractères', '8 caractères'), ('quinze jours', '15 jours')]
def duree(f): return float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f], capture_output=True, text=True).stdout)
t, scenes = 0.0, []
for i, l in enumerate(lignes):
    for a, b in remplacements: l = l.replace(a, b)
    d = duree(f'{ICI}/voix/{i}.m4a')
    avant = 1.0 if i == 0 else 0.45
    apres = 4.5 if i == len(lignes) - 1 else 0.75
    morceaux = []
    for p in [p.strip() for p in re.split(r'(?<=[.?!])\s+', l) if p.strip()]:
        if len(p) <= 80: morceaux.append(p); continue
        cur = ''
        for s in re.split(r'(?<=[,:])\s+', p):
            if len(cur) + len(s) > 80 and cur: morceaux.append(cur); cur = s
            else: cur = (cur + ' ' + s).strip()
        if cur: morceaux.append(cur)
    tot, c0, subs = sum(len(m) for m in morceaux), 0, []
    for m in morceaux:
        s0, e0 = round((t + avant + d * c0 / tot) * FPS), round((t + avant + d * (c0 + len(m)) / tot) * FPS); c0 += len(m)
        # un morceau qui finit par « : » est fusionné avec le suivant s'il reste lisible
        if subs and subs[-1]['t'].endswith(':') and len(subs[-1]['t']) + len(m) <= 95:
            subs[-1] = {'t': subs[-1]['t'] + ' ' + m, 's': subs[-1]['s'], 'e': e0}
        else:
            subs.append({'t': m, 's': s0, 'e': e0})
    scenes.append({'i': i, 'start': round(t * FPS), 'dur': round((avant + d + apres) * FPS), 'voice': round((t + avant) * FPS), 'vdur': round(d * FPS), 'subs': subs})
    t += avant + d + apres
json.dump({'fps': FPS, 'total': round(t * FPS), 'scenes': scenes}, open(f'{ICI}/../src/tuto-timeline.json', 'w'), ensure_ascii=False, indent=0)
D = t
subprocess.run(['python3', f'{ICI}/musique_tuto.py', str(D + 0.1), '/tmp/kgp-musique-tuto.wav'], check=True)
ins, fl, lab = ['-i', '/tmp/kgp-musique-tuto.wav'], '', ''
for s in scenes:
    ins += ['-i', f"{ICI}/voix/{s['i']}.m4a"]; ms = int(s['voice'] / FPS * 1000)
    fl += f"[{s['i'] + 1}:a]aresample=44100,pan=stereo|c0=c0|c1=c0,adelay={ms}|{ms}[v{s['i']}];"; lab += f"[v{s['i']}]"
fl += (f"{lab}amix=inputs={len(scenes)}:normalize=0,apad=whole_dur={D},highpass=f=80,acompressor=threshold=-18dB:ratio=3,volume=1.6,asplit[vo][sc];"
       f"[0:a]volume=0.32[m];[m][sc]sidechaincompress=threshold=0.03:ratio=6:attack=20:release=500[md];[md][vo]amix=inputs=2:normalize=0,alimiter=limit=0.95,atrim=0:{D}[out]")
subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', *ins, '-filter_complex', fl, '-map', '[out]', '-c:a', 'aac', '-b:a', '192k', f'{ICI}/../public/tuto/audio.m4a'], check=True)
print(f'Durée : {D:.1f} s')
