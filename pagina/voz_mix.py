"""Põe a narração por cima do som do motor: python voz_mix.py <mix.wav> <plano.json> [--baixa 9]
plano.json = [{"arquivo": "<fala.wav>", "t": <segundo em que começa>}]. O mix.wav (48 kHz, estéreo) é regravado no lugar; o original
fica ao lado como mix-sem-voz.wav. Sob cada fala a trilha e os efeitos abaixam --baixa dB (entrada em 80 ms, volta em 300 ms).
Só numpy e soundfile."""
import sys, os, json, shutil
import numpy as np, soundfile as sf

mix_p, plano_p = sys.argv[1], sys.argv[2]
baixa = float(sys.argv[sys.argv.index('--baixa') + 1]) if '--baixa' in sys.argv else 9.0
plano = json.load(open(plano_p, encoding='utf-8'))
mix, SR = sf.read(mix_p, dtype='float64', always_2d=True)
if mix.shape[1] == 1: mix = np.repeat(mix, 2, 1)
N = len(mix); voz = np.zeros(N); presenca = np.zeros(N)
ALVO = 10 ** (-20 / 20)                                   # todas as falas no mesmo volume (RMS de −20 dBFS, medido onde há voz)
for p in plano:
    a, sr = sf.read(p['arquivo'], dtype='float64', always_2d=True); a = a.mean(1)
    if sr != SR: a = np.interp(np.arange(int(len(a) * SR / sr)) * sr / SR, np.arange(len(a)), a)
    alto = a[np.abs(a) > np.abs(a).max() * .05] if len(a) else a
    if len(alto): a = a * ALVO / max(np.sqrt(np.mean(alto ** 2)), 1e-6)
    o = int(round(p['t'] * SR))
    if o >= N or o < 0: continue
    a = a[:N - o]; voz[o:o + len(a)] += a; presenca[max(0, o - int(.05 * SR)):o + len(a)] = 1
# envelope da baixa: sobe rápido, volta devagar (um polo por lado)
env = np.empty(N); s = 0.0; ka, kr = 1 - np.exp(-1 / (.08 * SR)), 1 - np.exp(-1 / (.30 * SR))
for i in range(N):
    x = presenca[i]; s += (ka if x > s else kr) * (x - s); env[i] = s
ganho = 1 - (1 - 10 ** (-baixa / 20)) * env
out = mix * ganho[:, None] + voz[:, None]
out /= max(1.0, np.abs(out).max() / .95)
sem = os.path.join(os.path.dirname(mix_p), 'mix-sem-voz.wav'); shutil.copyfile(mix_p, sem)
sf.write(mix_p, out.astype(np.float32), SR)
print(f'voz ok · {len(plano)} fala(s) · trilha {baixa:g} dB abaixo sob a voz')
