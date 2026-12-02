#!/usr/bin/env python3
"""Synthétise la voix off française (Piper, hors ligne) et calcule le minutage.

    pip install piper-tts
    python3 video/voixoff.py [--voix DOSSIER_DES_MODELES]

Entrée  : video/voix-off.json
Sorties : video/timeline.js   (minutage lu par kayely-services.html)
          video/build/voixoff.wav (piste voix complète)

Les modèles Piper (fichiers .onnx et .onnx.json) se téléchargent depuis
https://huggingface.co/rhasspy/piper-voices (dossier fr/fr_FR/...).
"""
import json, os, subprocess, sys, wave
import numpy as np

ICI = os.path.dirname(os.path.abspath(__file__))
args = sys.argv[1:]
dossier_voix = args[args.index("--voix") + 1] if "--voix" in args else os.path.join(ICI, "build", "voices")
cfg = json.load(open(os.path.join(ICI, "voix-off.json"), encoding="utf-8"))
SR = 22050
os.makedirs(os.path.join(ICI, "build", "phrases"), exist_ok=True)
modele = os.path.join(dossier_voix, cfg["voix"] + ".onnx")


def synth(pid, texte):
    f = os.path.join(ICI, "build", "phrases", pid + ".wav")
    subprocess.run([sys.executable, "-m", "piper", "-m", modele, "-f", f,
                    "--length-scale", str(cfg["vitesse"])],
                   input=texte.encode("utf-8"), check=True, capture_output=True)
    with wave.open(f) as w:
        assert w.getframerate() == SR
        a = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float32)
    # retire les silences de début et de fin
    nz = np.where(np.abs(a) > 300)[0]
    return a[max(0, nz[0] - 200): nz[-1] + 400] if len(nz) else a


t = 0.0
piste = []
timeline = {"scenes": {}, "cues": {}}
for sc in cfg["scenes"]:
    debut = t
    curseur = sc["avant"]
    morceaux = []
    for pid, texte in sc["phrases"]:
        a = synth(pid, texte)
        timeline["cues"][pid] = round(curseur, 3)
        morceaux.append((curseur, a))
        curseur += len(a) / SR + cfg["pause_entre_phrases"]
    duree = max(sc["min"], curseur - cfg["pause_entre_phrases"] + sc["apres"])
    timeline["scenes"][sc["id"]] = {"start": round(debut, 3), "dur": round(duree, 3)}
    piste.append((debut, morceaux))
    t += duree
    print(f"{sc['id']:<11} {debut:6.1f} s  +{duree:5.1f} s")

timeline["duration"] = round(t, 3)
total = np.zeros(int((t + 0.5) * SR), dtype=np.float32)
for debut, morceaux in piste:
    for off, a in morceaux:
        i = int((debut + off) * SR)
        total[i:i + len(a)] += a
total = np.clip(total, -32767, 32767).astype(np.int16)
with wave.open(os.path.join(ICI, "build", "voixoff.wav"), "wb") as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes(total.tobytes())
with open(os.path.join(ICI, "timeline.js"), "w", encoding="utf-8") as f:
    f.write("// Généré par voixoff.py — ne pas modifier à la main.\nwindow.TIMELINE = "
            + json.dumps(timeline, indent=1, ensure_ascii=False) + ";\n")
print(f"Durée totale : {t:.1f} s")
