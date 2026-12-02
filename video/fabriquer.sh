#!/usr/bin/env bash
# Fabrique la vidéo complète : voix off -> musique -> mixage -> export MP4.
#   bash video/fabriquer.sh
# Prérequis : python3 + numpy, pip install piper-tts, Playwright (Chromium), ffmpeg,
# et la voix Piper dans video/build/voices/ (fr_FR-siwis-medium.onnx et .onnx.json,
# depuis https://huggingface.co/rhasspy/piper-voices/tree/main/fr/fr_FR/siwis/medium).
set -euo pipefail
cd "$(dirname "$0")"
mkdir -p build
python3 voixoff.py                                   # build/voixoff.wav + timeline.js
DUREE=$(python3 -c "import re;print(re.search(r'\"duration\": ([\d.]+)',open('timeline.js').read()).group(1))")
python3 musique.py build/musique.wav "$DUREE"        # musique d'ambiance
# mixage : la musique baisse automatiquement quand la voix parle
ffmpeg -loglevel error -y -i build/musique.wav -i build/voixoff.wav -filter_complex \
  "[1:a]aresample=44100,pan=stereo|c0=c0|c1=c0,volume=1.6,asplit=2[v1][v2];[0:a]volume=0.45[m];\
   [m][v1]sidechaincompress=threshold=0.02:ratio=8:attack=30:release=600[md];\
   [md][v2]amix=inputs=2:normalize=0,alimiter=limit=0.95" build/bande-son.wav
node render.cjs --audio build/bande-son.wav           # -> kayely-services.mp4
