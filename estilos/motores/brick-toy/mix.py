# Trilha do motor brick-toy: música livre (dor → virada) + efeitos de brinquedo sintetizados em numpy, nos mesmos tempos do main.js.
# Lê roteiro.json (cenas ligadas/desligadas e músicas); grava out/mix.wav (48 kHz, estéreo, duração = DUR do main.js).
import os, json, subprocess, numpy as np, soundfile as sf
HERE = os.path.dirname(os.path.abspath(__file__))
try: RT = json.load(open(os.path.join(HERE, 'roteiro.json'), encoding='utf-8'))
except Exception: RT = {}
BASE = [('abre', 0, 2.4), ('mensagens', 2.4, 4.4), ('emails', 6.8, 4.6), ('contas', 11.4, 4.0), ('espera', 15.4, 3.8), ('noite', 19.2, 4.0),
  ('ordem', 23.2, 4.2), ('agentes', 27.4, 2.8), ('stW', 30.2, 2), ('stF', 32.2, 2), ('stC', 34.2, 2), ('stN', 36.2, 2), ('stE', 38.2, 2), ('ok', 40.2, 4.6), ('sai', 44.8, 3.6), ('fim', 48.4, 4.8)]
OPC = {'mensagens', 'emails', 'contas', 'espera', 'noite'}
ON = {k: not (k in OPC and (RT.get('cenas') or {}).get(k) is False) for k, _, _ in BASE}
START = {}; _a = 0
for k, _, d in BASE: START[k] = _a; _a += d if ON[k] else 0
def A(tb, keep=False):
    for k, s0, d in reversed(BASE):
        if tb >= s0: return START[k] + (tb - s0) if ON[k] else (START[k] if keep else None)
    return tb
SR = 48000; DUR = START['fim'] + 4.8; N = int(SR * DUR); rng = np.random.default_rng(7)
t_ = lambda d: np.arange(int(SR * d)) / SR
def env(d, a, r): t = t_(d); return np.minimum(1, t / a) * np.exp(-t / r)
def lp(x, a):
    y = np.empty_like(x); s = 0.0; a = np.broadcast_to(a, x.shape)
    for i, v in enumerate(x): s += a[i] * (v - s); y[i] = s
    return y
noise = lambda d: rng.standard_normal(int(SR * d))
def click(p=1.0):   # encaixe de peça: transiente + ressonâncias em ~2,9 e ~4,6 kHz
    d = .09; t = t_(d); x = (np.sin(2*np.pi*2900*p*t) * .6 + np.sin(2*np.pi*4600*p*t) * .4 + np.sin(2*np.pi*1300*p*t) * .3) * env(d, .0004, .012)
    x[:60] += rng.standard_normal(60) * np.linspace(1, 0, 60) * .8; return x
def clack(p=1.0):   # peça batendo na madeira/no chão
    d = .12; t = t_(d); return (np.sin(2*np.pi*1700*p*t) * .5 + np.sin(2*np.pi*620*p*t) * .5) * env(d, .0005, .02) + lp(noise(d), .5) * env(d, .0003, .006) * .6
def step(): return clack(rng.uniform(1.6, 2.0)) * .35
def whoosh(d=.35): t = t_(d); sh = np.sin(np.pi * t / d) ** 2; return lp(noise(d), .06 + .25 * sh) * sh * 1.4
def buzz(d=.3): t = t_(d); return np.sign(np.sin(2*np.pi*165*t)) * .12 * env(d, .005, .2) + np.sin(2*np.pi*165*t) * .2 * env(d, .005, .2)
def pop(f=900, d=.1): t = t_(d); fr = f * (1 + 1.2 * np.exp(-t / .015)); return np.sin(2*np.pi*np.cumsum(fr)/SR) * env(d, .001, .025)
def ding(f=1568, d=.8): t = t_(d); return (np.sin(2*np.pi*f*t) + .35*np.sin(2*np.pi*f*2.76*t) + .2*np.sin(2*np.pi*f*5.4*t)) * env(d, .002, .22) * .5   # glockenspiel
def tick(): t = t_(.04); return np.sin(2*np.pi*3200*t) * env(.04, .0003, .006)
def paper(d=.5): t = t_(d); return lp(noise(d), .35) * (np.sin(np.pi*t/d) ** 1.5) * .9
def creak(): t = t_(.45); return np.sign(np.sin(2*np.pi*(90 + 40*np.sin(t*9))*t)) * lp(noise(.45), .2) * env(.45, .05, .2) * .5
def crash():
    o = np.zeros(int(SR * 2.4))
    for k in range(30):
        s = clack(rng.uniform(.7, 1.4)) * (1 - k / 34); off = int(SR * (k / 30) ** 1.6 * 2.0 + rng.uniform(0, .03) * SR); o[off:off+len(s)] += s[:len(o)-off]
    return o
def sparkle():
    o = np.zeros(int(SR * 1.0))
    for i, f in enumerate([1568, 2093, 2637, 3136]): s = ding(f, .6) * .5; k = int(SR * i * .07); o[k:k+len(s)] += s
    return o
def key(): x = click(rng.uniform(1.4, 1.7)) * .5; q = pop(1400, .05) * .2; x[:len(q)] += q; return x
fx = np.zeros((N, 2))
def at(tb, s, g=1.0, pan=0.0):
    t = A(tb)
    if t is None or t >= DUR: return
    o = int(SR * t); s = s[:max(0, N - o)] * g; fx[o:o+len(s), 0] += s * (1 - pan) ; fx[o:o+len(s), 1] += s * (1 + pan)
# abertura: teclado de peças
for k in range(16): at(.1 + k * 1 / 6, key(), .35, -.1)
# mensagens: o celular vibra na mesa, notificações
for k in range(8): at(2.6 + k * .55, buzz(), .55, .3); at(2.62 + k * .55, ding(2093, .3), .12, .3)
for k in range(10): at(2.95 + k * .1, step(), 1, .1)
# e-mails: voam do celular (whoosh) e encaixam na torre (click); range; desaba
for i in range(22): at(6.8 + .45 + i * .13 - .3, whoosh(.3), .12, .2); at(6.8 + .45 + i * .13, click(1 + (i % 4) * .05), .5)
for k in range(4): at(9.2 + k * .25, creak(), .25 + k * .08)
at(10.3, crash(), .9)
# contas: papéis caindo
for i in range(3): at(11.6 + i * .4, paper(1.2), .5, (i - 1) * .4)
at(13.25, paper(.4), .8); at(14.5, whoosh(.5), .4); at(14.55, paper(.6), .6)
# espera: pé batendo, relógio correndo
for k in range(10): at(16.2 + k * .33, clack(.8), .3, -.2)
for k in range(40): at(15.4 + k * .095, tick(), .25, .3)
# noite: só o relógio (silêncio)
for k in range(8): at(19.4 + k * .5, tick(), .35, .3)
# ordem: acorda, corre, digita pulando, envia
at(23.25, ding(1175, .5), .25)
for k in range(14): at(23.7 + k * .09, step(), 1)
for k in range(9): at(24.95 + k / 6, key(), .55)
at(26.7, pop(700), .6); at(26.75, sparkle(), .35)
# agentes: 4 × 8 peças voam e encaixam
for i in range(4):
    for j in range(8): tj = 27.65 + i * .12 + j * .22; at(tj, whoosh(.25), .06, .3); at(tj + .45, click(.95 + j * .03), .45, (i - 1.5) * .25)
# postos de trabalho
at(30.4, ding(1760, .5), .25); at(31.1, pop(1000), .3); at(31.6, pop(1000), .3)
for i in range(12): at(32.5 + i * .12 + .3, click(1.3), .4, .3)          # moedas
at(33.0, ding(2349, .6), .25)
at(34.3, whoosh(.3), .3); at(34.6, click(.9), .7); at(34.9, ding(1568, .5), .2)   # cartão no CRM
for k in range(8): at(36.3 + k / 6, key(), .4)
at(36.8, ding(1976, .5), .2)
at(38.25, click(.8), .6)
for i in range(22): at(38.45 + i * .055 + .4, click(1.1), .22, -.2)    # e-mails na bandeja
at(39.4, whoosh(.3), .3)
# OK
at(40.3, ding(1318, .6), .3)
for k in range(10): at(40.3 + k * .16, step(), 1)
at(42.95, click(.7), 1.0); at(42.97, pop(500, .08), .6); at(43.05, ding(1568, .9), .45); at(43.2, ding(2093, .9), .35); at(43.1, sparkle(), .4)
for k in range(14): at(43.6 + k * .07, clack(1.5), .15, rng.uniform(-.5, .5))
# sai
for k in range(16): at(44.85 + k * .145, step(), 1)
at(47.3, clack(.7), .4)
# cartão final: peças sendo colocadas
for k, d in enumerate([.1, .3, .65, 1.0]): at(48.4 + d, click(.9 + k * .08), .8)
at(48.5, sparkle(), .3)
# música
def track(name, dur):
    p = os.path.expanduser(f'~/.cache/huashu-motion/music/tracks/{name}.mp3')
    if not os.path.exists(p): return np.zeros((int(SR * dur), 2))
    raw = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', p, '-t', str(dur), '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).reshape(-1, 2).astype(np.float64)
MUS = RT.get('musica') or {}
X = A(26.7, True)   # a frase enviada: troca de música
a = track(MUS.get('dor', 'calm-tech'), X + .5); b = track(MUS.get('virada', 'playful-spark'), DUR - X + .5)
t = np.arange(N) / SR; mus = np.zeros((N, 2))
ga = np.clip((X + .15 - t) / .3, 0, 1) * .7
for c, d in ((A(10.3), 1.1),):   # corte seco no desabamento: só os estalos
    if c is not None: ga *= 1 - ((t >= c) & (t < c + d)) * 1.0
if ON['noite']:                     # noite: a música quase some, sobra o relógio
    n0, n1 = A(19.2), A(23.2); ga *= 1 - .8 * np.clip((t - n0) / .5, 0, 1) * np.clip((n1 + .3 - t) / .3, 0, 1)
na = min(len(a), N); mus[:na] += a[:na] * ga[:na, None]
o = int(SR * X); nb = min(len(b), N - o); tt = t[o:o+nb]; gb = np.clip((tt - X) / .25, 0, 1) * np.clip((DUR - .2 - tt) / 1.5, 0, 1) * .75
mus[o:o+nb] += b[:nb] * gb[:, None]
room = lp(noise(DUR), .02)[:N] * .02   # tom de sala
mix = mus * .6 + fx * .5 + np.stack([room, room], 1)
mix /= max(1.0, np.abs(mix).max() / .95)
os.makedirs(os.path.join(HERE, 'out'), exist_ok=True)
sf.write(os.path.join(HERE, 'out', 'mix.wav'), mix.astype(np.float32), SR); print('mix ok', round(DUR, 2), 's')
