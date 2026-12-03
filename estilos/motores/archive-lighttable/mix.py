# Som do motor Archive Light Table: música da biblioteca (dor → virada) + efeitos sintetizados em numpy, nos mesmos tempos
# do main.js (os dois leem linha.json). Zumbido do reator da mesa (100 Hz e harmônicos), estalos do starter, lupa no vidro
# (clack + anel agudo), papel nas viagens, tique nos contadores, datilografia na ordem, caneta no OK, o clunk da luz apagando.
# Um silêncio (só o zumbido) antes da ordem: o primeiro som depois dele é a lupa.
import os, json, subprocess, numpy as np, soundfile as sf
HERE = os.path.dirname(os.path.abspath(__file__))
try: RT = json.load(open(os.path.join(HERE, 'roteiro.json'), encoding='utf-8'))
except Exception: RT = {}
import sys; sys.path.insert(0, HERE); from relogio import relogio
LN = json.load(open(os.path.join(HERE, 'linha.json'), encoding='utf-8'))
CEN = RT.get('cenas') or {}
ON = {k: not (k in LN['opcionais'] and CEN.get(k) is False) for k, _ in LN['cenas']}
T, D = {}, {}; acc = 0.0
for k, d in LN['cenas']: T[k] = acc; D[k] = d; acc += d if ON[k] else 0
DUR = acc; MG, ES = LN['mergulhos'], LN['estacoes']
# minutagem: os sons são marcados no tempo-base e postos no segundo real pelo mesmo relógio do main.js
REL = relogio([(k, d) for k, d in LN['cenas'] if ON[k]], RT.get('tempos')); DURR = REL.dur
ORDEM = ((RT.get('textos') or {}).get('ordem') or 'Responda quem perguntar preço e horário. Se pedirem desconto, me chame.').strip()

SR = 48000; N = int(SR * DURR); rng = np.random.default_rng(7)
t_ = lambda d: np.arange(int(SR * d)) / SR
def env(d, a, r): t = t_(d); return np.minimum(1, t / max(a, 1e-4)) * np.exp(-t / r)
noise = lambda d: rng.standard_normal(int(SR * d))
def lp(x, a):
    y = np.empty_like(x); s = 0.0; a = np.broadcast_to(a, x.shape)
    for i, v in enumerate(x): s += a[i] * (v - s); y[i] = s
    return y
def hp(x, a): return x - lp(x, a)
def clack():   # lupa pousando no vidro: batida seca + anel agudo
    t = t_(0.9); body = lp(noise(0.9), .5) * env(.9, .0005, .012) * 1.4
    ring = sum(np.sin(2 * np.pi * f * t) * g for f, g in ((3150, .5), (4720, .3), (6390, .18))) * env(.9, .001, .22) * .35
    return body + ring
def lift(): t = t_(.25); return lp(noise(.25), .3) * env(.25, .002, .03) * .8 + np.sin(2 * np.pi * 2600 * t) * env(.25, .001, .05) * .15
def paper(d=.45): t = t_(d); sh = np.sin(np.pi * t / d) ** 2; return hp(lp(noise(d), .35), .02) * sh * 1.2
def tick(f=2900): t = t_(.04); return np.sin(2 * np.pi * f * t) * env(.04, .0003, .006)
def key(): t = t_(.07); return hp(noise(.07), .2) * env(.07, .0003, .008) * .9 + np.sin(2 * np.pi * 180 * t) * env(.07, .0005, .015) * .4
def ding(f=1568, d=1.4): t = t_(d); return (np.sin(2*np.pi*f*t) + .35*np.sin(2*np.pi*f*2.76*t) + .15*np.sin(2*np.pi*f*5.4*t)) * env(d, .002, .45) * .4
def glass(f): return ding(f, 2.0) * .8
def pen(): d = .5; t = t_(d); sh = np.sin(np.pi * np.minimum(1, t / d)) ** .5; return hp(lp(noise(d), .25), .05) * sh * env(d, .01, .25) * 1.4
def mixs(*xs):
    o = np.zeros(max(len(x) for x in xs))
    for x in xs: o[:len(x)] += x
    return o
def click(): return lp(noise(.03), .6) * env(.03, .0005, .005) * .9
def starter(): return mixs(click() * 1.3, np.concatenate([np.zeros(int(SR * .012)), click() * .7]))
def clunk(): t = t_(.5); return np.sin(2*np.pi*70*t*(1+np.exp(-t/.02))) * env(.5, .001, .07) * .9 + lp(noise(.5), .4) * env(.5, .0005, .012)
def punch(): return mixs(clunk() * .7, np.concatenate([np.zeros(int(SR * .09)), tick(1800) * 2]))
def slide(d=.9): t = t_(d); sh = np.sin(np.pi * t / d) ** 2; return lp(noise(d), .05 + .1 * sh) * sh * 2.2   # acetato deslizando
def sparkle():
    o = np.zeros(int(SR * 1.2))
    for i, f in enumerate([1568, 2093, 2349, 3136]): s = ding(f, .9) * .5; k = int(SR * i * .06); o[k:k + len(s)] += s[:len(o) - k]
    return o
def riser(d=.7): t = t_(d); return lp(noise(d), .02 + .2 * (t / d) ** 2) * (t / d) ** 2 * 1.5
fx = np.zeros(N)
def at(t, s, g=1.0):
    if t is None or t < 0 or t >= DUR: return
    o = int(SR * REL.R(t)); s = s[:max(0, N - o)]; fx[o:o + len(s)] += s * g
def S(k, off): return T[k] + off if ON[k] else None

# ——— abertura: starter e a mesa acendendo ———
for x in (0.0, 0.17, 0.42, 0.55): at(x, starter(), .6)
at(1.0, paper(.8), .35)
# ——— mergulhos ———
for k, m in MG.items():
    if not ON[k]: continue
    s = T[k]
    if k != 'ordem': at(s + .05, paper(.6), .35)
    at(s + m['drop'], clack(), .7)
    at(s + m['push'], riser(.7), .35)
    at(s + m['push'] + .7, glass(1175 if k != 'ordem' else 1568), .25)
    at(s + m['lift'], lift(), .45)
    if k in ('whats', 'emails'):
        for x in np.arange(1.8, 3.1, .11): at(s + x, tick(), .35)
    if k == 'contas': at(s + 1.75, pen(), .35); at(s + 2.65, pen(), .4)
    if k == 'ana': at(s + 2.0, pen(), .45)
    if k == 'noite':
        for x in np.arange(1.7, 2.6, .045): at(s + x, tick(2400), .25)
        at(s + 2.6, punch(), .6)
# ordem: datilografia, um toque por letra; depois a revelação azul
a, b = MG['ordem']['digita']; n = len(ORDEM)
for i, ch in enumerate(ORDEM):
    if ch != ' ': at(T['ordem'] + a + (b - a) * i / max(1, n), key(), .55)
at(T['ordem'] + MG['ordem']['revela'], sparkle(), .45)
# agentes saindo da ficha
for i in range(5): at(T['agentes'] + .12 * i, slide(1.2), .22); at(T['agentes'] + .12 * i + .02, tick(1600 + 200 * i), .35)
# estações
for i, k in enumerate(('stW', 'stF', 'stC', 'stN', 'stE')):
    s = T[k]; at(s, slide(.6), .2); at(s + ES['marca'], click(), .5); at(s + ES['le'], ding(1319 + 110 * i, 1.0), .22)
    for x in np.arange(.55, 1.5, .07 if k in ('stW', 'stN', 'stE') else .05): at(s + x, key() if k != 'stW' else tick(2200), .18)
# aguardando você → confirmar
s = T['ok']; at(s, paper(.8), .5); at(s + MG['ok']['confirma'], pen(), .6); at(s + MG['ok']['confirma'] + .05, ding(1760, 1.6), .4); at(s + MG['ok']['confirma'] + .1, ding(2349, 1.6), .25)
# alívio: o ponto das 18h e a luz apagando
s = T['alivio']; at(s + LN['alivio']['ponto'], punch(), .7); at(s + LN['alivio']['apaga'], clunk(), .8)
for x in (.075, .15, .225): at(s + LN['alivio']['apaga'] + x, starter(), .35)
fim = T['fim']; at(fim + LN['fim']['cartao'], sparkle(), .35); at(fim + LN['fim']['cartao'], paper(.6), .3)

# ——— zumbido do reator da mesa (some quando a mesa apaga) ———
tr = np.arange(N) / SR; t = REL.B(tr)      # tr: relógio real (o zumbido não muda de tom) · t: o mesmo instante no tempo-base (os ganhos seguem as cenas)
hum = sum(np.sin(2 * np.pi * f * tr + ph) * g for f, g, ph in ((100, .5, 0), (200, .25, 1), (300, .12, 2), (120, .08, .5)))
on = np.clip((t - .55) / .05, 0, 1) * (1 - np.clip((t - (T['alivio'] + LN['alivio']['apaga'])) / .3, 0, 1))
room = lp(rng.standard_normal(N), .02) * .6
bed = hum * on * .035 + room * .04

# ——— música: dor até o silêncio antes da ordem; virada a partir da revelação ———
def track(name, dur):
    p = os.path.expanduser(f'~/.cache/huashu-motion/music/tracks/{name}.mp3')
    if not os.path.exists(p): p = os.path.expanduser('~/.cache/huashu-motion/music/tracks/calm-tech.mp3')
    raw = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', p, '-t', str(dur), '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).reshape(-1, 2).astype(np.float64)
MUS = RT.get('musica') or {}
X0 = T['ordem'] - .1                       # a dor some em 0,6 s até aqui
X1 = T['ordem'] + MG['ordem']['revela']    # a virada entra aqui
A_ = track(MUS.get('dor', 'focus-minimal'), REL.R(X0) + .2); B_ = track(MUS.get('virada', 'warm-luminance'), DURR - REL.R(X1) + .2)
mus = np.zeros((N, 2))
na = min(len(A_), N); ga = np.clip(t[:na] / 1.2, 0, 1) * np.clip((X0 - t[:na]) / .6, 0, 1); mus[:na] += A_[:na] * ga[:, None]
o = int(SR * REL.R(X1)); nb = min(len(B_), N - o); tb = t[o:o + nb]
gb = np.clip((tb - X1) / .5, 0, 1) * np.clip((DURR - .2 - tr[o:o + nb]) / 1.8, 0, 1); mus[o:o + nb] += B_[:nb] * gb[:, None]
mix = mus * .55 + np.stack([fx + bed, fx + bed], 1) * .6
mix /= max(1.0, np.abs(mix).max() / .95)
os.makedirs(os.path.join(HERE, 'out'), exist_ok=True)
sf.write(os.path.join(HERE, 'out', 'mix.wav'), mix.astype(np.float32), SR)
REL.grava_marcas(os.path.join(HERE, 'out'), {**{k: T[k] for k, _ in LN['cenas'] if ON[k]}, **{n: T[k] + dt for n, (k, dt) in (LN.get('marcas') or {}).items() if ON[k]}})
print('mix ok', round(DURR, 2), 's')
