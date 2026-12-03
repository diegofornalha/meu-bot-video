# crayon-book · som: música da biblioteca livre (huashu-motion) + foley sintetizado do material (giz = ruído de atrito em faixa,
# pincel molhado = ruído grave, sininhos de glockenspiel, piano de brinquedo, bloco de madeira). Sem narração.
# A linha do tempo é a MESMA do main.js/cenas.js: mesma tabela de cenas, mesmas cenas opcionais, mesmos instantes.
import os, sys, json, subprocess, numpy as np, soundfile as sf
HERE = os.path.dirname(os.path.abspath(__file__))
try: RT = json.load(open(os.path.join(HERE, 'roteiro.json'), encoding='utf-8'))
except Exception: RT = {}
sys.path.insert(0, HERE); from relogio import relogio
TP = json.load(open(os.path.join(HERE, 'tempos.json'), encoding='utf-8'))      # a tabela única de tempos: a mesma que o main.js lê
CENAS = [(k, d, int(k in TP['opcionais'])) for k, d in TP['cenas']]
rc = RT.get('cenas') or {}
off = {k for k, _, o in CENAS if o and rc.get(k) is False}
for k, _, o in CENAS:
    if o and len([1 for q, _, p in CENAS if p and q not in off]) < TP['minimoOpcionais']: off.discard(k)
T = {}; DUR = 0.0
for k, d, _ in CENAS:
    if k in off: continue
    T[k] = DUR; DUR += d
# minutagem: os sons são marcados no tempo-base (T[cena] + dt) e postos no segundo real pelo mesmo relógio do main.js
REL = relogio([(k, d) for k, d, _ in CENAS if k in T], RT.get('tempos')); DURR = REL.dur
SR = 48000; N = int(round(SR * DURR)); rng = np.random.default_rng(7)
L = np.zeros(N); Rr = np.zeros(N)
tt = lambda d: np.arange(int(SR * d)) / SR
def env(d, a, r): t = tt(d); return np.minimum(1, t / a) * np.exp(-t / r)
def band(x, lo, hi):   # passa-faixa por FFT (rápido, sem laço por amostra)
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR); m = 1 / (1 + (lo / np.maximum(f, 1)) ** 4) / (1 + (f / hi) ** 4); return np.fft.irfft(X * m, len(x))
def put(cena, dt, s, g=1.0, pan=0.0):
    if cena not in T: return
    o = int(SR * REL.R(T[cena] + dt));
    if o >= N or o < 0: return
    s = s[:N - o] * g; a = np.sqrt((1 - pan) / 2) * 1.414; b = np.sqrt((1 + pan) / 2) * 1.414
    L[o:o + len(s)] += s * a; Rr[o:o + len(s)] += s * b
# —— vozes do material ——
def risco(d=0.5, vel=1.0):   # giz: atrito "gruda-solta" cuja granulação segue a velocidade do traço
    t = tt(d); n = band(rng.standard_normal(len(t)), 1800, 6500); gr = 0.55 + 0.45 * np.sign(np.sin(2 * np.pi * (38 * vel) * t + rng.random() * 6)) * rng.random(len(t))
    return n * gr * np.sin(np.pi * t / d) ** 0.6 * 0.9
def rabisco(d=1.0, hz=7.0):  # pintar: vaivém ritmado
    t = tt(d); n = band(rng.standard_normal(len(t)), 1200, 5200); return n * (0.25 + 0.75 * np.abs(np.sin(np.pi * hz * t))) ** 2 * np.minimum(1, t / .05) * np.minimum(1, (d - t) / .08) * 0.9
def escreve(d=1.0):          # letras: risquinhos curtos
    o = np.zeros(int(SR * d)); k = 0.0
    while k < d - 0.08: s = risco(0.05 + rng.random() * 0.04, 1.6) * 0.8; i = int(SR * k); o[i:i + len(s)] += s[:len(o) - i]; k += 0.075 + rng.random() * 0.05
    return o
def glock(f=1568, d=1.0): t = tt(d); return (np.sin(2*np.pi*f*t) + .45*np.sin(2*np.pi*f*2.76*t) * np.exp(-t/.08) + .2*np.sin(2*np.pi*f*5.4*t) * np.exp(-t/.04)) * env(d, .002, .28) * .5
def toy(f=880, d=0.5): t = tt(d); return (np.sin(2*np.pi*f*t) + .5*np.sin(2*np.pi*f*3.01*t) * np.exp(-t/.05) + .25*np.sin(2*np.pi*f*6.2*t)*np.exp(-t/.02)) * env(d, .001, .12) * .5
def bloco(f=900): t = tt(.09); return np.sin(2*np.pi*f*t) * env(.09, .0005, .016) + band(rng.standard_normal(len(t)), 600, 3000) * env(.09, .0005, .004) * .5
def pop(f=600, d=0.13): t = tt(d); fr = f * (1 + 1.3 * np.exp(-t / 0.02)); return np.sin(2 * np.pi * np.cumsum(fr) / SR) * env(d, 0.002, 0.035)
def feltro(): t = tt(.22); return band(rng.standard_normal(len(t)), 150, 900) * env(.22, .004, .05) * 1.6
def papel(d=0.2): t = tt(d); return band(rng.standard_normal(len(t)), 900, 7000) * env(d, .01, d / 3.5)
def vento(d=0.5): t = tt(d); sh = np.sin(np.pi * t / d) ** 2; return (band(rng.standard_normal(len(t)), 300, 1400) * (1 - sh) + band(rng.standard_normal(len(t)), 700, 3600) * sh) * sh * 1.5   # a página correndo sob a câmera
def pincel(d=0.7):           # pincel molhado: ruído grave e macio com fio de cerda
    t = tt(d); return (band(rng.standard_normal(len(t)), 120, 900) * 1.6 + band(rng.standard_normal(len(t)), 2500, 6000) * 0.12 * (0.5 + 0.5 * np.sin(2*np.pi*23*t))) * np.sin(np.pi * t / d) ** 0.7
def buzz(d=0.3): t = tt(d); return np.sin(2*np.pi*150*t) * (np.sin(2*np.pi*24*t) > 0) * env(d, .01, .18) * .5
def carimbo(): t = tt(.25); return np.sin(2*np.pi*95*t*(1+np.exp(-t/.02))) * env(.25, .002, .05) + papel(.25) * .4
def ronco(): t = tt(1.1); return band(rng.standard_normal(len(t)), 90, 420) * np.sin(np.pi * t / 1.1) ** 2 * 1.5
def pan_sweep(cena, dt, s, g, a, b):   # som que anda no estéreo junto com o pincel
    if cena not in T: return
    o = int(SR * REL.R(T[cena] + dt)); s = s[:max(0, N - o)] * g; p = np.linspace(a, b, len(s)); L[o:o + len(s)] += s * np.sqrt((1 - p) / 2) * 1.414; Rr[o:o + len(s)] += s * np.sqrt((1 + p) / 2) * 1.414

# —— chicote de câmera entre as cenas ——
ks = [k for k, _, _ in CENAS if k in T]
for k in ks[1:]: put(k, -0.24, vento(.52), .30, 0.3 if k != 'final' else 0)
# —— 0 · abre: desenhado ao vivo ——
put('abre', 0.0, papel(.3), .5)
for dt, d, p in [(0.05, .7, -.3), (0.35, .7, 0), (0.75, .35, .3)]: put('abre', dt, risco(d, 1.0), .55, p)
put('abre', 0.95, rabisco(1.0, 8), .5, -.2); put('abre', 1.25, rabisco(.7, 9), .4, .3)
put('abre', 1.6, escreve(.8), .5, -.3); put('abre', 1.9, glock(1568, .8), .3, .5); put('abre', 2.1, glock(2093, .8), .25, .5)
# —— 1 · mensagens ——
for i in range(6): put('mensagens', 0.25 + i * 0.6, pop(760 + i * 45), .5, -.5 if i % 2 == 0 else .5); put('mensagens', 0.22 + i * 0.6, buzz(), .35, -.4)
for i in range(16): put('mensagens', 0.3 + i * 0.24, toy(988 * 2 ** (min(i, 9) / 12), .25), .13)
put('mensagens', 2.75, rabisco(.45, 12), .5)
# —— 2 · e-mails ——
put('emails', 0.1, pop(500), .4, -.3)
for i in range(12): put('emails', 0.15 + i * 0.3, papel(.3), .32, .6); put('emails', 0.15 + i * 0.3 + 0.6, feltro(), .5, .25)
for i in range(4): put('emails', 0.45 + i * 0.7, escreve(.45), .4, -.4)
put('emails', 2.85, rabisco(.45, 12), .5)
# —— 3 · contas ——
for i in range(9): put('contas', max(0, -0.5 + i * 0.42), papel(.35), .3, (i % 3 - 1) * .5); put('contas', -0.5 + i * 0.42 + 2.0, feltro(), .35, (i % 3 - 1) * .5)
put('contas', 0.15, pop(520), .45)
for i in range(10): put('contas', 0.4 + i * 0.1, toy(660 * 2 ** (i / 12), .2), .16)
put('contas', 1.9, carimbo(), 1.0); put('contas', 1.92, rabisco(.45, 12), .45)
# —— 4 · cliente ——
put('cliente', 0.35, pop(680), .5, .4); put('cliente', 0.7, toy(1976, .3), .35, .3); put('cliente', 0.7, bloco(1400), .6, .3)
for i in range(18): put('cliente', 0.2 + i * 0.2, bloco(1100 if i % 2 else 820), .28, -.5)       # tique-taque do relógio grande
for i in range(9): put('cliente', 0.4 + i * 0.4, feltro(), .3, .4)                                  # passos da Ana
put('cliente', 2.6, rabisco(.45, 12), .5)
# —— 5 · noite ——
put('noite', 0.15, rabisco(1.4, 6), .5, -.2); put('noite', 0.9, rabisco(1.0, 7), .35, .3)
for i in range(7): put('noite', 0.3 + i * 0.19, bloco(700 - i * 30), .3)
put('noite', 1.6, glock(784, 1.2), .3); put('noite', 1.7, buzz(), .5, -.4); put('noite', 1.7, pop(700), .45, .4)
put('noite', 2.0, feltro(), .7); put('noite', 2.3, ronco(), .5); put('noite', 3.1, ronco(), .4)
# —— 6 · virada ——
put('virada', 0.25, pop(640), .5); put('virada', 0.25, glock(1175, 1.0), .25)
put('virada', 0.6, escreve(2.4), .55, -.1)
put('virada', 3.12, bloco(1300), .8); put('virada', 3.14, pop(880), .5); put('virada', 3.2, glock(1568, 1.2), .4); put('virada', 3.32, glock(2093, 1.2), .35)
for k in range(4): pan_sweep('virada', 3.7 + k * 0.4, pincel(.7), .75, -.8 if k % 2 == 0 else .8, .8 if k % 2 == 0 else -.8)
for i, f in enumerate([1319, 1568, 1760, 2093, 2349, 2637, 3136]): put('virada', 3.95 + i * 0.2, glock(f, 1.0), .2, (i % 3 - 1) * .6)   # uma nota por coisa revelada
for i in range(4): put('virada', 5.25 + i * 0.26, rabisco(.4, 13), .5, -.6 + i * .4); put('virada', 5.65 + i * 0.26, pop(700 + i * 120), .5, -.6 + i * .4); put('virada', 5.67 + i * 0.26, glock([1568, 1760, 2093, 2637][i], .9), .3, -.6 + i * .4)
# —— 7 · trabalho: cinco postos ——
for i in range(5):
    a = i * 1.5
    if i: put('trabalho', a - 0.05, vento(.45), .2, .2)
    put('trabalho', a + 0.3, escreve(.8), .45, -.2)
    for k in range(3): put('trabalho', a + 0.2 + k * 0.42, pop(560 + k * 90 + i * 30, .1), .28, .35)
    put('trabalho', a + 1.0, risco(.22, 1.5), .5, .2); put('trabalho', a + 1.12, glock([1568, 1760, 1976, 2093, 2349][i], 1.0), .4, .2)
    for k in range(5): put('trabalho', a + 0.15 + k * 0.224, feltro(), .22, .4)
# —— 8 · ok ——
put('ok', 0.1, pop(600), .5); put('ok', 0.12, glock(1319, 1.0), .3); put('ok', 0.35, escreve(1.45), .5)
for k in range(5): put('ok', 0.5 + k * 0.42, toy(1319, .2), .1)
put('ok', 2.7, bloco(1500), 1.0); put('ok', 2.72, rabisco(.3, 14), .55); put('ok', 2.95, glock(1568, 1.2), .45); put('ok', 3.07, glock(2093, 1.2), .4); put('ok', 3.19, glock(2637, 1.4), .35)
put('ok', 3.05, pop(820), .45, -.5); put('ok', 3.05, vento(.7), .22, .6)
# —— 9 · alívio ——
for i in range(5): put('alivio', 0.3 + i * 0.22, bloco(900), .3)
put('alivio', 1.3, glock(1047, 1.4), .4); put('alivio', 1.3, glock(1319, 1.4), .3); put('alivio', 1.5, rabisco(.45, 11), .4)
for j in range(9): put('alivio', 0.5 + j * 0.42, glock([1568, 2093, 1760][j % 3], .6), .16, (j % 3 - 1) * .5)
for k in range(14): put('alivio', 0.35 + k * 0.26, feltro(), .28, -.5 + k * .08)
put('alivio', 2.4, pop(760), .45, .4)
# —— 10 · final ——
put('final', 0.1, rabisco(.45, 12), .5); put('final', 0.55, escreve(.9), .45); put('final', 1.3, rabisco(.4, 12), .45); put('final', 1.6, escreve(1.4), .35)
for i, f in enumerate([1047, 1319, 1568, 2093]): put('final', 0.5 + i * 0.5, glock(f, 1.6), .32, (i % 2 - .5) * .6)
put('final', 2.6, glock(2637, 2.0), .3); put('final', 2.5, pop(700), .4, -.6); put('final', 2.75, pop(820), .4, .6)

# —— música: a faixa da dor some com um respiro de silêncio; a da virada entra com a frase ——
def track(name, start, dur):
    p = os.path.expanduser(f'~/.cache/huashu-motion/music/tracks/{name}.mp3')
    if not os.path.exists(p): return np.zeros((int(SR * dur), 2))
    raw = subprocess.run(['ffmpeg', '-loglevel', 'error', '-ss', str(start), '-i', p, '-t', str(dur), '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).reshape(-1, 2).astype(np.float64)
MUS = RT.get('musica') or {}
X = T['virada']; XR = REL.R(X); tr = np.arange(N) / SR; t = REL.B(tr); mus = np.zeros((N, 2))      # tr: relógio real · t: tempo-base (os ganhos seguem as cenas)
a = track(MUS.get('dor') or 'gentle-story', 0, XR + 0.2); na = min(len(a), N)
ga = np.clip(t[:na] / 0.6, 0, 1) * np.clip((X - 0.25 - t[:na]) / 1.1, 0, 1); mus[:na] += a[:na] * ga[:, None] * 0.8
b = track(MUS.get('virada') or 'playful-spark', 0, DURR - XR); o = int(SR * REL.R(X + 0.2)); nb = min(len(b), N - o)
gb = np.clip((t[o:o + nb] - X - 0.2) / 0.9, 0, 1) * np.clip((DURR - 0.25 - tr[o:o + nb]) / 1.6, 0, 1); mus[o:o + nb] += b[:nb] * gb[:, None]
fx = np.stack([L, Rr], 1)
mix = mus * 0.55 + fx * 0.5
mix /= max(1.0, np.abs(mix).max() / 0.95)
os.makedirs(os.path.join(HERE, 'out'), exist_ok=True)
sf.write(os.path.join(HERE, 'out', 'mix.wav'), mix.astype(np.float32), SR)
REL.grava_marcas(os.path.join(HERE, 'out'), {**T, **{n: T[k] + dt for n, (k, dt) in (TP.get('marcas') or {}).items() if k in T}})
print('mix ok', round(DURR, 2), 's')
