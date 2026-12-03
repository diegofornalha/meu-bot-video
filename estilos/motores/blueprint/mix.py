# Blueprint: só música + efeitos (sem narração). Mesma linha do tempo do main.js; foley de prancheta (pena, papel, engrenagem, carimbo).
import os, sys, json, subprocess, numpy as np, soundfile as sf
HERE = os.path.dirname(os.path.abspath(__file__))
try: RT = json.load(open(os.path.join(HERE, 'roteiro.json'), encoding='utf-8'))
except Exception: RT = {}
sys.path.insert(0, HERE); from relogio import relogio
TP = json.load(open(os.path.join(HERE, 'tempos.json'), encoding='utf-8'))      # a tabela única de tempos: a mesma que o main.js lê
BASE = [tuple(c) for c in TP['cenas']]; OPC = TP['opcionais']
cen = RT.get('cenas') or {}
ON = {k: not (k in OPC and cen.get(k) is False) for k, _ in BASE}
for k in OPC:
    if sum(ON[o] for o in OPC) < TP['minimoOpcionais']: ON[k] = True
T = {}; acc = 0.0
for k, d in BASE:
    T[k] = acc
    if ON[k]: acc += d
# minutagem: os sons são marcados no tempo-base e postos no segundo real pelo mesmo relógio do main.js
REL = relogio([(k, d) for k, d in BASE if ON[k]], RT.get('tempos'))
SR, DUR, DURR = 48000, acc, REL.dur; N = int(round(SR * DURR)); rng = np.random.default_rng(7)
t_ = lambda d: np.arange(int(SR * d)) / SR
noise = lambda d: rng.standard_normal(int(SR * d))
def env(d, a, r): t = t_(d); return np.minimum(1, t / a) * np.exp(-t / r)
def lp(x, a):
    y = np.empty_like(x); s = 0.0; a = np.broadcast_to(a, x.shape)
    for i, v in enumerate(x): s += a[i] * (v - s); y[i] = s
    return y
def hp(x, a): return x - lp(x, a)
def scratch(d=0.25): t = t_(d); return hp(lp(noise(d), .55), .22) * np.sin(np.pi * t / d) ** .6 * (.7 + .3 * np.sin(2 * np.pi * 37 * t)) * .9      # pena técnica no papel
def letters(d=0.6, rate=14):                                                                                                                    # letreiro: rajadas curtas
    o = np.zeros(int(SR * d)); n = max(1, int(d * rate))
    for k in range(n):
        s = scratch(.035 + .02 * rng.random()) * (.6 + .4 * rng.random()); i = int(SR * (k / rate + rng.random() * .02)); s = s[:max(0, len(o) - i)]; o[i:i + len(s)] += s
    return o
def click(f=3100): t = t_(.06); return (np.sin(2 * np.pi * f * t) + .6 * np.sin(2 * np.pi * f * 1.68 * t)) * env(.06, .0004, .008) * .6 + lp(noise(.06), .7) * env(.06, .0004, .004) * .5
def tick(): t = t_(.04); return np.sin(2 * np.pi * 2400 * t) * env(.04, .0005, .006) * .7
def paper(d=.18): return hp(lp(noise(d), .4), .05) * env(d, .008, d / 3.5) * 1.3
def pop(f=700, d=0.11): t = t_(d); fr = f * (1 + 1.2 * np.exp(-t / .02)); return np.sin(2 * np.pi * np.cumsum(fr) / SR) * env(d, .002, .03)
def ding(f=1320, d=0.7): t = t_(d); return (np.sin(2 * np.pi * f * t) + .4 * np.sin(2 * np.pi * f * 2.01 * t) + .2 * np.sin(2 * np.pi * f * 3 * t)) * env(d, .003, .18) * .5
def bell(): t = t_(.9); return (np.sin(2 * np.pi * 2093 * t) + .5 * np.sin(2 * np.pi * 4186 * 1.004 * t) + .3 * np.sin(2 * np.pi * 5580 * t)) * env(.9, .001, .22) * .45
def thud(f=90): t = t_(.35); return np.sin(2 * np.pi * f * t * (1 + np.exp(-t / .03))) * env(.35, .002, .07) + lp(noise(.35), .3) * env(.35, .001, .02) * .6
def whoosh(d=0.3): t = t_(d); sh = np.sin(np.pi * t / d) ** 2; return lp(lp(noise(d), .10 + .22 * sh), .3) * sh * 2.0
def sparkle():
    out = np.zeros(int(SR * .9))
    for i, f in enumerate([1568, 2093, 2637, 3136]): s = ding(f, .5) * .5; o = int(SR * i * .07); out[o:o + len(s)] += s
    return out
fx = np.zeros(N)
def at(t, s, g=1.0):
    if t is None or t < 0 or t >= DUR: return
    o = int(SR * REL.R(t)); s = s[:max(0, N - o)]; fx[o:o + len(s)] += s * g
def sc(k, off): return T[k] + off if ON[k] else None
def whips(k, offs):
    for o in offs: at(T[k] + o - .04, whoosh(.28), .32)
# —— a dor ——
for k in range(6): at(.05 + k * .13, scratch(.2 + .05 * (k % 3)), .5)                     # a máquina é traçada
t1 = T['noite'] + 1.7                                                                     # manivela: dente a dente, até parar
tt = 0.5
while tt < t1: at(tt, tick(), .22); tt += 1 / 7
d = 1 / 7
for k in range(9): at(t1 + sum(d * 1.35 ** j for j in range(k)), tick(), .3 * .85 ** k)   # perde o fôlego: os tiques espaçam ×1,35
for k in range(4): at(.35 + k * .62, pop(620 + 40 * k), .4)
whips('abre', [1.4, 2.7])
if ON['mensagens']:
    for k in range(24): at(T['mensagens'] + k * 3.0 / 24, pop(560 + (k % 6) * 55), .42); at(T['mensagens'] + k * 3.0 / 24 + .02, paper(.08), .2)
    whips('mensagens', [0, 1.8])
    for k in range(10): at(T['mensagens'] + 1.9 + k * .16, click(2600), .25)
if ON['emails']:
    for k in range(10): at(T['emails'] + .1 + k * .22, paper(.2), .6); at(T['emails'] + .12 + k * .22, thud(150), .12)
    whips('emails', [0, 1.8]); at(T['emails'] + 2.9, paper(.3), .7); at(T['emails'] + 3.2, paper(.3), .6)
if ON['papeis']:
    for k in range(28): at(T['papeis'] + k * .075, paper(.07), .32)
    whips('papeis', [0, 1.8]); at(T['papeis'] + .5, thud(120), .3)
    for k in range(12): at(T['papeis'] + 2.45 + k * .05, paper(.22), .55 * (1 - k / 16)); at(T['papeis'] + 2.5 + k * .05, thud(80 + k * 6), .16)
if ON['espera']:
    for k in range(9): at(T['espera'] + k * .4, bell(), .5)
    whips('espera', [0, 1.8]); at(T['espera'] + 2.1, scratch(.3), .9); at(T['espera'] + 2.35, scratch(.28), .9); at(T['espera'] + 2.6, letters(.6), .7)
whips('noite', [0, 1.5, 2.8])
for k in range(10): at(T['noite'] + .15 + k * .12, tick(), .5)                            # o relógio corre para as 22h
at(T['noite'] + 1.9, thud(60), .5); at(T['noite'] + 3.0, lp(noise(1.0), .03) * np.sin(np.pi * t_(1.0)) * 1.2, .6)
# —— a virada ——
at(T['ordem'], click(4200), .9); at(T['ordem'] + .02, ding(1175, .8), .3)                 # a luz volta
at(T['ordem'] + .3, letters(2.3, 15), .75)
at(T['ordem'] + 2.75, click(), 1.0); at(T['ordem'] + 2.78, pop(420, .1), .6); whips('ordem', [2.1])
for k in range(5): at(T['ordem'] + 2.9 + k * .16, pop(500 + k * 60, .08), .3)
whips('agentes', [0])
for i in range(5): at(T['agentes'] + .15 + i * .14, pop(680 + i * 130), .6); at(T['agentes'] + .17 + i * .14, ding(1568 + i * 196, .4), .22)
for i in range(5): at(T['agentes'] + 1.0 + i * .09, whoosh(.5), .22)
for k, f in zip(['stW', 'stF', 'stC', 'stN', 'stE'], [1320, 1480, 1568, 1760, 1976]):
    whips(k, [0]); at(T[k] + .25, letters(1.6, 16), .5); at(T[k] + 1.95, ding(f, .5), .32); at(T[k] + 1.93, click(), .5)
for k in range(4): at(T['stW'] + .2 + k * .4, pop(980, .08), .35)
for k in range(12): at(T['stF'] + .9 + k * .05, tick(), .3)
for k in range(4): at(T['stE'] + .25 + k * .42, paper(.2), .5)
# —— o OK ——
whips('ok', [0, 1.7, 3.2]); at(T['ok'] + .55, letters(.95, 16), .6); at(T['ok'] + 1.3, pop(800), .4)
at(T['ok'] + 2.45, click(), 1.3); at(T['ok'] + 2.47, pop(400, .08), .6)
at(T['ok'] + 3.3, thud(70), 1.5); at(T['ok'] + 3.3, paper(.12), .9); at(T['ok'] + 3.45, sparkle(), .35)
# —— alívio e cartão final ——
at(T['alivio'] + .3, letters(.9, 12), .4); at(T['alivio'] + 1.4, ding(1175, .7), .3); whips('alivio', [0, 1.9]); at(T['alivio'] + 1.9, click(1800), .8)
for k in range(8): at(T['alivio'] + 2.2 + k * .22, pop(1100 + (k % 3) * 140, .07), .22)
at(T['fim'], thud(110), .5); at(T['fim'] + .1, pop(700), .5); at(T['fim'] + .3, letters(1.6, 16), .45); at(T['fim'] + 1.0, sparkle(), .4); whips('fim', [2.1, 3.8])
at(DUR - .9, click(2200), .7)                                                              # a tampa da caneta
def track(name, start, dur):
    p = os.path.expanduser(f'~/.cache/huashu-motion/music/tracks/{name}.mp3')
    if not os.path.exists(p): return np.zeros((int(SR * dur), 2))
    raw = subprocess.run(['ffmpeg', '-loglevel', 'error', '-ss', str(start), '-i', p, '-t', str(dur), '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).reshape(-1, 2).astype(np.float64)
MUS = RT.get('musica') or {}
X0 = T['ordem']; S0 = T['noite'] + 2.0                                                    # a música da dor some com a máquina; silêncio de papel; a virada entra no corte
XR = REL.R(X0); a = track(MUS.get('dor', 'focus-minimal'), 0, XR + .2); b = track(MUS.get('virada', 'bright-step'), 0, DURR - XR + .1)
mus = np.zeros((N, 2)); tr = np.arange(N) / SR; t = REL.B(tr)      # tr: relógio real · t: o mesmo instante no tempo-base (os ganhos seguem as cenas)
na = min(len(a), N); ga = np.clip(t[:na] / .4, 0, 1) * np.clip((S0 + 1.4 - t[:na]) / 1.4, 0, 1) * .8; mus[:na] += a[:na] * ga[:, None]
o = int(SR * XR); nb = min(len(b), N - o); gb = np.clip((t[o:o + nb] - X0) / .25, 0, 1) * np.clip((DURR - .15 - tr[o:o + nb]) / 1.6, 0, 1); mus[o:o + nb] += b[:nb] * gb[:, None]
mix = mus * .6 + np.stack([fx, fx], 1) * .5
mix /= max(1.0, np.abs(mix).max() / .95)
os.makedirs(os.path.join(HERE, 'out'), exist_ok=True)
sf.write(os.path.join(HERE, 'out', 'mix.wav'), mix.astype(np.float32), SR)
REL.grava_marcas(os.path.join(HERE, 'out'), {**{k: T[k] for k, _ in BASE if ON[k]}, **{n: T[k] + dt for n, (k, dt) in (TP.get('marcas') or {}).items() if ON[k]}})
print('mix ok', round(DURR, 2), 's')
