# v12: só música + efeitos (sem narração). Duas faixas livres do huashu-motion: Calm Tech (tensa, a dor) → Forward Motion (a virada).
import os, json, subprocess, numpy as np, soundfile as sf
HERE = os.path.dirname(os.path.abspath(__file__))
try: RT = json.load(open(os.path.join(HERE, 'roteiro.json'), encoding='utf-8'))
except Exception: RT = {}
# mesma linha do tempo do main.js: tempos da v12 → tempos deste roteiro; cena desligada não toca (None)
TP = json.load(open(os.path.join(HERE, 'tempos.json'), encoding='utf-8'))
BASE = [tuple(c) for c in TP['cenas']]; OPC = set(TP['opcionais'])
ON = {k: not (k in OPC and (RT.get('cenas') or {}).get(k) is False) for k, _, _ in BASE}
def _dur(k, d):
    try: v = float((RT.get('tempos') or {}).get(k))
    except (TypeError, ValueError): return d
    return v if v > 0 and v == v else d
D = {k: _dur(k, d) for k, _, d in BASE}   # minutagem do roteiro por cima da duração padrão (igual ao main.js)
START = {}; _acc = 0
for k, _, d in BASE: START[k] = _acc; _acc += D[k] if ON[k] else 0
def A(t, keep=False):
    for k, s0, d in reversed(BASE):
        if t >= s0: return START[k] + (t - s0) * D[k] / d if ON[k] else (START[k] if keep else None)
    return t
SR, DUR = 48000, START['fim'] + D['fim']; N = int(SR * DUR); rng = np.random.default_rng(12)
t_ = lambda d: np.arange(int(SR * d)) / SR
def env(d, a, r): t = t_(d); return np.minimum(1, t / a) * np.exp(-t / r)
def add(a, b): o = a.copy(); o[:len(b)] += b[:len(o)]; return o
def pop(f=700, d=0.12): t = t_(d); fr = f * (1 + 1.4 * np.exp(-t / 0.02)); return np.sin(2 * np.pi * np.cumsum(fr) / SR) * env(d, 0.002, 0.03)
def ding(f=1320, d=0.7): t = t_(d); return (np.sin(2*np.pi*f*t) + .4*np.sin(2*np.pi*f*2.01*t) + .2*np.sin(2*np.pi*f*3*t)) * env(d, .003, .18) * .5
def buzz(d=0.35): t = t_(d); return np.sign(np.sin(2*np.pi*170*t)) * .3 * (np.sin(2*np.pi*18*t) > 0) * env(d, .01, .2)
def ring(d=0.9): t = t_(d); return (np.sin(2*np.pi*440*t) + np.sin(2*np.pi*480*t)) * .25 * (np.sin(2*np.pi*20*t) > 0) * np.minimum(1, (d - t) * 20)
def lp(x, a):
    y = np.empty_like(x); s = 0.0; a = np.broadcast_to(a, x.shape)
    for i, v in enumerate(x): s += a[i] * (v - s); y[i] = s
    return y
noise = lambda d: rng.standard_normal(int(SR * d))
def whoosh(d=0.35): t = t_(d); sh = np.sin(np.pi * t / d) ** 2; return lp(noise(d), .08 + .25 * sh) * sh * 1.6
def click(): return lp(noise(.03), .6) * env(.03, .0005, .006) * .8
def thud(f=90): t = t_(.3); return np.sin(2*np.pi*f*t*(1+np.exp(-t/.03))) * env(.3, .002, .06) + lp(noise(.3), .3) * env(.3, .001, .015) * .5
def paper(): return lp(noise(.18), .35) * env(.18, .01, .05) * 1.2
def tick(): t = t_(.05); return np.sin(2*np.pi*3000*t) * env(.05, .0005, .008)
def splash(): return lp(noise(.6), .25) * env(.6, .005, .15) * 1.6 + add(np.zeros(int(SR*.6)), pop(300, .2) * .5)
def crash():
    o = np.zeros(int(SR * 1.0))
    for k in range(12): s = thud(70 + k * 9) * (1 - k / 14); off = int(SR * k * 0.06); o[off:off + len(s)] += s[:len(o) - off]
    return o + lp(noise(1.0), .4) * env(1.0, .005, .3) * .6
def grunt(): t = t_(.4); return np.sin(2*np.pi*(150 - 60*t)*t) * env(.4, .02, .12) * .4   # "hmpf" do cliente (tom grave, sem voz)
def sigh(): return lp(noise(.9), .05) * np.sin(np.pi * t_(.9) / .9) * .8
def poof(): return add(lp(noise(.5), .12) * env(.5, .005, .12) * 2.2, pop(500, .15) * .4)
def sparkle():
    out = np.zeros(int(SR * .9))
    for i, f in enumerate([1568, 2093, 2637, 3136]): s = ding(f, .5) * .5; o = int(SR * i * .07); out[o:o + len(s)] += s
    return out
def snore(): t = t_(1.2); return lp(noise(1.2), .03) * (np.sin(np.pi * t / 1.2) ** 2) * 1.2
fx = np.zeros(N)
def at(t, s, g=1.0):
    t = A(t)
    if t is None: return
    o = int(SR * t); s = s[:max(0, N - o)]; fx[o:o + len(s)] += s * g
# ATO 1 — a dor
for i in range(26): at(0.05 + i * 0.09 + 0.5, paper(), .35)
at(0.0, whoosh(.5), .5); at(0.5, thud(), .3); at(1.2, thud(), .3)
for k in range(10): at(2.6 + k * 0.14, click(), .4)
for i in range(6): at(4.0 + i * 0.45, buzz(), .5); at(4.02 + i * 0.45, pop(900 + i * 40), .45)
for k in range(4): at(4.0 + k * 0.455 * 2, ring(), .35)
at(7.3, whoosh(.3), .3)
for k in range(9): at(7.4 + k * 0.13, tick(), .35)
for k in range(31): at(8.5 + k * 0.1, thud(100 + (k % 4) * 8), .16); at(8.5 + k * 0.1, paper(), .2)
at(11.6, crash(), .75)
at(13.0, whoosh(.4), .4)
for k in range(14): at(13.0 + k * 0.17, paper(), .45)
at(15.6, splash(), .7); at(15.65, thud(140), .3)
for k in range(8): at(17.5 + k * 0.5, thud(60), .35)          # pé batendo
for k in range(4): at(17.5 + k * 0.91, ring(), .3)
at(18.0, grunt(), .7); at(19.6, grunt(), .7)
at(21.5, whoosh(.4), .35); at(22.9, whoosh(.45), .45); at(23.5, ding(1568, .5), .25)
at(24.8, sigh(), .5)
at(26.0, whoosh(.5), .3); at(27.7, buzz(), .45); at(28.3, buzz(), .45)
at(29.3, snore(), .4); at(30.5, snore(), .3)
# ATO 2 — a virada
at(31.0, sparkle(), .35)
for t in np.arange(31.6, 34.0, 0.07): at(t + (rng.random() - .5) * .02, click(), .5)
at(34.35, whoosh(.25), .4); at(34.5, poof(), .6)
for i in range(3): at(34.5 + i * .12, pop(600 + i * 150), .5); at(35.05 + i * .12, pop(300, .1), .35)
at(36.45, whoosh(.3), .4)
for k in range(4): at(36.6 + k * .45, pop(1000), .45)
at(37.5, ding(1760, .5), .3)
at(38.45, whoosh(.3), .4)
for i in range(26): at(38.8 + i * .045 + .5, add(ding(2400 + (i % 5) * 180, .25) * .5, click() * .4), .28)
for i in range(14): at(38.5 + i * 0.03, paper(), .25)
at(40.45, whoosh(.3), .4); at(40.7, pop(650), .5); at(41.5, pop(800), .45); at(41.95, ding(1568, .5), .35)
at(42.45, whoosh(.3), .4)
for i in range(26): at(42.5 + i * .05 + .2, paper(), .3)
for i in range(40): at(42.65 + i * 0.025 + .25, thud(180), .07)
at(44.45, whoosh(.35), .4); at(44.5, pop(800), .45)
at(46.0, click(), 1.2); at(46.02, pop(400, .08), .6); at(46.2, ding(1320, .9), .5); at(46.35, ding(1760, .9), .4); at(46.25, sparkle(), .35)
# ATO 3
at(47.45, whoosh(.4), .35); at(48.0, ding(1175, .6), .25)
for k in range(5): at(48.9 + k * 0.25, thud(220), .12)    # passos
at(49.95, whoosh(.5), .4)
for k in range(5): at(50.3 + k * .48, pop(1150 + (k % 3) * 120, .1), .3)
fim = 52.6; at(fim - .35, whoosh(.4), .6)
for k, f in enumerate([700, 850, 1000, 1150]): at(fim + .05 + k * .25, pop(f), .45)
at(fim + .9, sparkle(), .4)
# onde o som pôs cada instante com nome: a conferência compara com o window.MARCAS do desenho (som casado com a imagem)
os.makedirs(os.path.join(HERE, 'out'), exist_ok=True)
json.dump({k: round(A(v, True), 4) for k, v in TP.get('marcas', {}).items()}, open(os.path.join(HERE, 'out', 'marcas.json'), 'w'))
def track(name, start, dur):
    raw = subprocess.run(['ffmpeg', '-loglevel', 'error', '-ss', str(start), '-i', os.path.expanduser(f'~/.cache/huashu-motion/music/tracks/{name}.mp3'), '-t', str(dur), '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).reshape(-1, 2).astype(np.float64)
MUS = RT.get('musica') or {}
X0, X1 = A(30.6, True), A(32.2, True)
a = track(MUS.get('dor', 'calm-tech'), 0, X1 + 0.3); b = track(MUS.get('virada', 'forward-motion'), 0, DUR - X0)
mus = np.zeros((N, 2)); t = np.arange(N) / SR
na = min(len(a), N); ga = np.clip((X1 - t[:na]) / 1.4, 0, 1) * 0.75; mus[:na] += a[:na] * ga[:, None]
o = int(SR * X0); nb = min(len(b), N - o); gb = np.clip((t[o:o + nb] - X0) / 1.0, 0, 1) * np.clip((DUR - .3 - t[o:o + nb]) / 1.5, 0, 1); mus[o:o + nb] += b[:nb] * gb[:, None]
mix = mus * 0.6 + np.stack([fx, fx], 1) * 0.55
mix /= max(1.0, np.abs(mix).max() / 0.95)
sf.write(os.path.join(HERE, 'out', 'mix.wav'), mix.astype(np.float32), SR); print('mix ok')
