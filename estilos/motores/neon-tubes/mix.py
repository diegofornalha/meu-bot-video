# Som do motor Neon Tubes: música da biblioteca (dor -> virada) + os sons do próprio meio, sintetizados em numpy:
# zumbido do transformador (100/120 Hz), estalo de cada acendimento, relés nas trocas de pose, crepitar do tubo que falha,
# vidro que quebra, chuva no asfalto. Os tempos são os mesmos do main.js (tempos nominais -> linha do tempo do roteiro).
import os, json, subprocess, numpy as np, soundfile as sf
HERE = os.path.dirname(os.path.abspath(__file__))
try: RT = json.load(open(os.path.join(HERE, 'roteiro.json'), encoding='utf-8'))
except Exception: RT = {}
BASE = [('abre', 0, 3), ('whats', 3, 4.5), ('emails', 7.5, 4), ('contas', 11.5, 4), ('espera', 15.5, 4), ('noite', 19.5, 3.5),
        ('ordem', 23, 5), ('agentes', 28, 2.5), ('fW', 30.5, 2.2), ('fF', 32.7, 2.2), ('fC', 34.9, 2.2), ('fN', 37.1, 2.2), ('fG', 39.3, 2.2),
        ('ok', 41.5, 4.5), ('sai', 46, 3), ('alivio', 49, 3), ('fim', 52, 5.5)]
OPC = {'whats', 'emails', 'contas', 'espera'}
ON = {k: not (k in OPC and (RT.get('cenas') or {}).get(k) is False) for k, _, _ in BASE}
S0 = {}; _a = 0
for k, _, d in BASE: S0[k] = _a; _a += d if ON[k] else 0
DUR = S0['fim'] + 5.5
def A(tn, keep=False):
    for k, s, d in reversed(BASE):
        if tn >= s: return S0[k] + (tn - s) if ON[k] else (S0[k] if keep else None)
    return tn
SR = 48000; N = int(SR * DUR); rng = np.random.default_rng(7)
t_ = lambda d: np.arange(int(SR * d)) / SR
def env(d, a, r): t = t_(d); return np.minimum(1, t / a) * np.exp(-t / r)
noise = lambda d: rng.standard_normal(int(SR * d))
def lp(x, a):
    y = np.empty_like(x); s = 0.0
    for i, v in enumerate(x): s += a * (v - s); y[i] = s
    return y
def hp(x, a): return x - lp(x, a)
def click(g=1.0): return hp(noise(.02), .5) * env(.02, .0003, .003) * g
def strike_snd(f=900):                      # estalo duplo + zumbido que sobe
    o = np.zeros(int(SR * .5)); c = click(1.2); o[:len(c)] += c; k = int(SR * .12); o[k:k + len(c)] += c * .7
    t = t_(.38); hum = (np.sign(np.sin(2 * np.pi * 120 * t)) * .25 + np.sin(2 * np.pi * 240 * t) * .3) * np.minimum(1, t / .1) * np.exp(-t / .2) * .5
    o[int(SR * .12):int(SR * .12) + len(hum)] += hum
    p = np.sin(2 * np.pi * f * t_(.25)) * env(.25, .002, .06) * .35; o[:len(p)] += p
    return o
def relay(): t = t_(.03); return (hp(noise(.03), .3) * .6 + np.sin(2 * np.pi * 2200 * t) * .3) * env(.03, .0004, .005)
def thump(f=70): t = t_(.25); return np.sin(2 * np.pi * f * t * (1 + np.exp(-t / .02))) * env(.25, .002, .05)
def crackle(d):
    x = np.zeros(int(SR * d)); idx = rng.integers(0, len(x) - 1000, int(d * 60))
    for i in idx: c = click(rng.uniform(.3, 1)); x[i:i + len(c)] += c
    return x * .8
def ting(): t = t_(1.0); return (np.sin(2 * np.pi * 3520 * t) + .6 * np.sin(2 * np.pi * 5280 * t) + .3 * np.sin(2 * np.pi * 7040 * t)) * env(1.0, .001, .2) * .35 + hp(noise(1.0), .4) * env(1.0, .002, .25) * .25
def pop(f=880): t = t_(.12); fr = f * (1 + .8 * np.exp(-t / .02)); return np.sin(2 * np.pi * np.cumsum(fr) / SR) * env(.12, .002, .03) * .6
def chime(fs):
    o = np.zeros(int(SR * 1.2))
    for i, f in enumerate(fs): t = t_(.9); s = (np.sin(2 * np.pi * f * t) + .3 * np.sin(2 * np.pi * f * 2 * t)) * env(.9, .003, .22) * .35; k = int(SR * i * .08); o[k:k + len(s)] += s
    return o
def whoosh(d=.4): t = t_(d); sh = np.sin(np.pi * t / d) ** 2; return lp(noise(d), .1) * sh * 1.4
fx = np.zeros(N)
def at(tn, s, g=1.0):
    t = A(tn)
    if t is None: return
    o = int(SR * t); s = s[:max(0, N - o)]; fx[o:o + len(s)] += s * g
# ---- a dor
at(0.35, strike_snd(660), .6); at(0.6, strike_snd(880), .5); at(1.4, strike_snd(990), .45); at(0.8, strike_snd(1175), .3)
for tn in np.arange(0, 3, .25): at(tn, relay(), .25)
for i in range(6): at(3.25 + i * .6, pop(700 + i * 60), .55); at(3.25 + i * .6, strike_snd(1320), .2)
for tn in np.arange(3, 7.5, .125): at(tn, relay(), .22)
for i in range(7): at(7.7 + i * .42, pop(500 + i * 40), .5); at(7.7 + i * .42, click(), .5)
at(10.6, crackle(.35), .4); at(10.95, whoosh(.5), .35)
at(10.95 + (3.15 + 7 * .47 + .13 - .12) ** .5 / 4.9 ** .5, ting(), .8)
for k in range(6): at(11.7 + k * .45, thump(160), .35); at(11.7 + k * .45, hp(noise(.08), .3) * env(.08, .001, .02), .3)
for i in range(6): at(12.1 + i * .5, crackle(.4), .35); at(12.5 + i * .5, thump(55), .3)
for k in range(8): at(16.5 + k * .25, thump(90), .35)
at(17.4, crackle(1.4), .4); at(18.85, click(1.5), .5)
for i in range(8): at(18.75 + i * .125, relay(), .25)
at(19.7, whoosh(1.2), .3)
for k in range(10): at(19.8 + k * .13, click(.6), .4)        # relógio girando
# ---- a virada
at(23.0, strike_snd(523), .6)
for tn in np.arange(23.6, 26.0, .065): at(tn + rng.uniform(-.01, .01), relay(), .3)
at(26.0, chime([1047, 1319, 1568, 2093]), .6)
for i in range(5): at(28.1 + i * .4, strike_snd([523, 587, 659, 784, 880][i]), .55); at(28.1 + i * .4, pop(1200 + i * 120), .4)
for i in range(5): at(29.75 + i * .12, whoosh(.3), .25)
for k, s in enumerate([30.5, 32.7, 34.9, 37.1, 39.3]):
    at(s, whoosh(.4), .4); at(s + .375, thump(80), .5)
    for j, f in enumerate([523, 659, 784, 1047]): at(s + .375 + j * .125, strike_snd(f * (1 + k * .06)), .35)
    for j in range(10): at(s + .75 + j * .125, relay(), .25)
at(41.5, crackle(.2), .3); at(41.85, strike_snd(784), .5); at(42.25, strike_snd(988), .45)
at(43.5, relay(), .6); at(44.0, click(2), .7); at(44.0, strike_snd(1175), .6); at(44.25, chime([1319, 1568, 2093, 2637]), .7)
# ---- alívio
for i in range(4): at(46.5 + i * .125, relay(), .3)
at(47.25, thump(60), .6); at(47.25, hp(noise(.4), .2) * env(.4, .002, .08), .5)  # aterrissa na poça
for i in range(12): at(47.5 + i * .125, hp(noise(.06), .25) * env(.06, .001, .015), .35)  # passos molhados
at(48.5, strike_snd(440), .4); at(48.75, strike_snd(554), .35); at(49.5, thump(50), .4)
at(51.0, whoosh(1.6), .3)
for i, f in enumerate([523, 659, 784, 1047, 1319]): at(52.05 + i * .3, strike_snd(f), .45)
at(53.3, chime([1047, 1319, 1568, 2093]), .5)
# ---- ambiente: zumbido de transformador contínuo e chuva
t = np.arange(N) / SR
humbed = (np.sin(2 * np.pi * 120 * t) * .5 + np.sign(np.sin(2 * np.pi * 120 * t)) * .08 + np.sin(2 * np.pi * 240 * t) * .2) * .025
rain = lp(rng.standard_normal(N), .35) * .05
rain *= np.interp(t, [0, A(19.5, True), A(23, True), A(49, True), DUR], [.8, 1.1, .6, .6, .2])
for i in range(int(DUR * 5)): o = int(rng.integers(0, N - 3000)); fx[o:o + 1200] += pop(rng.uniform(1500, 3500))[:1200] * rng.uniform(.02, .06)   # gotas
amb = humbed + rain
def track(name, dur):
    raw = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', os.path.expanduser(f'~/.cache/huashu-motion/music/tracks/{name}.mp3'), '-t', str(dur), '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).reshape(-1, 2).astype(np.float64)
MUS = RT.get('musica') or {}
X0 = A(22.0, True); X1 = A(23.0, True)            # um compasso de quase-silêncio (só o zumbido) antes da virada
a = track(MUS.get('dor', 'calm-tech'), X1 + .2); b = track(MUS.get('virada', 'city-groove'), DUR - X1 + .5)
mus = np.zeros((N, 2))
na = min(len(a), N); ga = np.clip((X0 - t[:na]) / 1.0, 0, 1) * .6 * np.clip(t[:na] / 1.5, 0, 1); mus[:na] += a[:na] * ga[:, None]
o = int(SR * X1); nb = min(len(b), N - o); tb = t[o:o + nb]; gb = np.clip((tb - X1) / .4, 0, 1) * np.clip((DUR - .2 - tb) / 1.8, 0, 1) * .75; mus[o:o + nb] += b[:nb] * gb[:, None]
duck = 1 - .35 * np.clip(lp(np.abs(fx), .002) * 6, 0, 1)
mix = mus * duck[:, None] * .7 + np.stack([fx + amb, fx * .95 + amb], 1) * .55
mix = np.tanh(mix * 2.2) / np.tanh(2.2) * .89   # limitador suave: chega perto de -16 LUFS sem estourar
os.makedirs(os.path.join(HERE, 'out'), exist_ok=True)
sf.write(os.path.join(HERE, 'out', 'mix.wav'), mix.astype(np.float32), SR); print('mix ok', round(DUR, 2), 's')
