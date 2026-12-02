#!/usr/bin/env python3
"""Bande-son d'ambiance (libre de droits, générée) pour la vidéo Kayely Group.

    python3 video/musique.py video/musique.wav [durée_en_secondes]

Nappe douce + arpège léger + pulsation basse, progression la m - fa - do - sol.
"""
import sys, wave
import numpy as np

SR = 44100
out = sys.argv[1] if len(sys.argv) > 1 else "musique.wav"
dur = float(sys.argv[2]) if len(sys.argv) > 2 else 104.0
bpm = 100
beat = 60 / bpm
bar = 4 * beat
t = np.arange(int(SR * dur)) / SR
mix = np.zeros_like(t)

def hz(midi):
    return 440.0 * 2 ** ((midi - 69) / 12)

# accords (notes MIDI) : la m, fa, do, sol
CHORDS = [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]]
BASS = [45, 41, 48, 43]

def env(n, a, r):
    e = np.ones(n)
    a, r = min(int(a * SR), n // 2), min(int(r * SR), n // 2)
    if a: e[:a] = np.linspace(0, 1, a)
    if r: e[-r:] *= np.linspace(1, 0, r)
    return e

nbars = int(np.ceil(dur / bar))
for b in range(nbars):
    ch = CHORDS[b % 4]
    s0 = int(b * bar * SR)
    n = min(int(bar * SR * 1.25), len(t) - s0)
    if n <= 0: break
    tt = np.arange(n) / SR
    # nappe : sinus légèrement désaccordés
    pad = sum(np.sin(2 * np.pi * hz(m + 12) * tt * d) for m in ch for d in (1.0, 1.003))
    mix[s0:s0 + n] += 0.045 * pad * env(n, 0.8, 1.2)
    # basse pulsée sur chaque temps
    for k in range(4):
        p0 = s0 + int(k * beat * SR)
        m = min(int(beat * SR), len(t) - p0)
        if m <= 0: continue
        tb = np.arange(m) / SR
        mix[p0:p0 + m] += 0.12 * np.sin(2 * np.pi * hz(BASS[b % 4]) * tb) * np.exp(-tb * 5)
    # arpège en croches (à partir de la 3e mesure)
    if b >= 2:
        notes = [ch[0] + 24, ch[1] + 24, ch[2] + 24, ch[1] + 24] * 2
        for k, m_ in enumerate(notes):
            p0 = s0 + int(k * beat / 2 * SR)
            m = min(int(beat * SR), len(t) - p0)
            if m <= 0: continue
            tb = np.arange(m) / SR
            tone = np.sin(2 * np.pi * hz(m_) * tb) + 0.3 * np.sin(2 * np.pi * 2 * hz(m_) * tb)
            mix[p0:p0 + m] += 0.035 * tone * np.exp(-tb * 7)

# fondu d'entrée / de sortie et normalisation
mix *= env(len(mix), 2.0, 4.0)
mix /= np.max(np.abs(mix)) + 1e-9
mix *= 0.6
stereo = np.stack([mix, np.roll(mix, 300)], axis=1)
data = (stereo * 32767).astype(np.int16)
with wave.open(out, "wb") as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes(data.tobytes())
print(out)
