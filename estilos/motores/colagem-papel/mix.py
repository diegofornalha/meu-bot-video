# Colagem de papel: só música + efeitos (sem narração). Mesma linha do tempo do main.js (tempos.json + relogio.py).
# Foley de papel sintetizado em numpy: folha que bate na parede, folha que desliza, o ar do giro da câmera, o rasgo da
# virada, o tique do relógio, o toque no Confirmar. Tudo é marcado no TEMPO-BASE e posto no segundo real por REL.R.
import os, sys, json, subprocess, numpy as np, soundfile as sf
HERE = os.path.dirname(os.path.abspath(__file__))
try: RT = json.load(open(os.path.join(HERE, 'roteiro.json'), encoding='utf-8'))
except Exception: RT = {}
if not isinstance(RT, dict): RT = {}
sys.path.insert(0, HERE); from relogio import relogio
TP = json.load(open(os.path.join(HERE, 'tempos.json'), encoding='utf-8'))      # a tabela única de tempos: a mesma que o main.js lê
BASE = [tuple(c) for c in TP['cenas']]; OPC = TP['opcionais']
cen = RT.get('cenas') if isinstance(RT.get('cenas'), dict) else {}
ON = {k: not (k in OPC and cen.get(k) is False) for k, _ in BASE}
for k in OPC:
    if sum(ON[o] for o in OPC) < TP['minimoOpcionais']: ON[k] = True
T, D = {}, {}; acc = 0.0
for k, d in BASE:
    T[k] = acc; D[k] = d
    if ON[k]: acc += d
REL = relogio([(k, d) for k, d in BASE if ON[k]], RT.get('tempos'))
SR, DUR, DURR = 48000, acc, REL.dur; N = int(round(SR * DURR)); rng = np.random.default_rng(23)

# ——— a oficina de sons ———
t_ = lambda d: np.arange(int(SR * d)) / SR
ruido = lambda d: rng.standard_normal(int(SR * d))
def banda(x, lo, hi, ordem=2):                                       # filtro passa-faixa suave, pela transformada (sem laço por amostra)
    X = np.fft.rfft(x); f = np.maximum(np.fft.rfftfreq(len(x), 1 / SR), 1.0)
    return np.fft.irfft(X / np.sqrt(1 + (lo / f) ** (2 * ordem)) / np.sqrt(1 + (f / hi) ** (2 * ordem)), len(x))
def env(d, a, r): t = t_(d); return np.minimum(1, t / a) * np.exp(-t / r)
def pico(x, p=1.0): return x * (p / max(1e-9, float(np.abs(x).max())))      # todo som sai da oficina com o mesmo teto
def tapa(f=1.0, d=.16):                                              # papel que bate na parede: estalo de fibra + corpo curto e grave
    t = t_(d); corpo = np.sin(2 * np.pi * 140 * f * t * (1 + .8 * np.exp(-t / .012))) * env(d, .001, .03)
    return pico(banda(ruido(d), 700 * f, 6500) * env(d, .0008, .016) * 1.5 + corpo * .65)
def tecla(f=1.0): return tapa(2.4 * f, .07) * .75                     # letra de bilhete, palavra datilografada
def roce(d=.26, f=1.0):                                              # folha deslizando sobre folha
    t = t_(d); tremor = .65 + .35 * np.sin(2 * np.pi * (23 + 9 * rng.random()) * t + 6 * rng.random())
    return pico(banda(ruido(d), 1700 * f, 9000) * np.sin(np.pi * t / d) ** 1.4 * tremor, .7)
def zunido(d=.32):                                                   # o ar do giro da câmera ao longo da parede
    t = t_(d); sh = np.sin(np.pi * t / d) ** 2; n = ruido(d)
    return pico((banda(n, 150, 700) * (1 - sh) + banda(n, 380, 2300) * sh) * sh, .9)
def rasgo(d=.75):                                                    # papel rasgando: chiado áspero cheio de estalinhos
    n = int(SR * d); t = t_(d); graos = (rng.random(n) < .006) * rng.random(n) * 3
    graos = np.convolve(graos, np.exp(-np.arange(260) / 55), 'same')
    forma = np.minimum(1, t / .015) * np.minimum(1, (d - t) / .12) * (.55 + .45 * t / d)
    return pico(banda(ruido(d), 1100, 10000) * (.3 + graos) * forma * .8 + banda(ruido(d), 180, 600) * forma * .5)
def tique(f=2300): t = t_(.035); return np.sin(2 * np.pi * f * t) * env(.035, .0004, .005) * .7 + banda(ruido(.035), 3000, 9000) * env(.035, .0003, .003) * .5
def estalo(): t = t_(.07); return pico((np.sin(2 * np.pi * 1900 * t) + .5 * np.sin(2 * np.pi * 3100 * t)) * env(.07, .0004, .009) * .6 + banda(ruido(.07), 1500, 8000) * env(.07, .0004, .006))
def baque(f=85, d=.34): t = t_(d); return pico(np.sin(2 * np.pi * f * t * (1 + np.exp(-t / .03))) * env(d, .002, .07) + banda(ruido(d), 60, 500) * env(d, .001, .03) * 1.4)
def sino(f=1320, d=.7): t = t_(d); return (np.sin(2 * np.pi * f * t) + .4 * np.sin(2 * np.pi * f * 2.01 * t) + .18 * np.sin(2 * np.pi * f * 3.02 * t)) * env(d, .003, d / 4) * .5
def aba(f=1.0):                                                      # agente de papel que se arma (livro que abre): sopro curto + estalinho
    return np.concatenate([roce(.09, 1.3) * .5, tapa(1.7 * f, .08) * .55])
def acorde(fs, passo=.07, d=.6):
    o = np.zeros(int(SR * (d + passo * len(fs))))
    for i, f in enumerate(fs): s = sino(f, d) * .5; k = int(SR * i * passo); o[k:k + len(s)] += s
    return o

fx = np.zeros(N)
def at(t, s, g=1.0):
    if t is None or t < 0 or t >= DUR: return
    o = int(SR * REL.R(t)); s = s[:max(0, N - o)]; fx[o:o + len(s)] += s * g
def giro(t, d=.44, g=.42): at(t - d * .42, zunido(max(.2, d)), g)     # o giro começa um pouco antes da troca de plano (como no papel.js)
def pousa(t, f=1.0, g=.6): at(t - .02, roce(.1, 1.2), g * .35); at(t, tapa(f), g)
def desliza(t, d=.3, g=.5, f=1.0): at(t, roce(d), g); at(t + d - .03, tapa(f * .8), g * .9)
def letreiro(t, n, passo, g=.34):
    for i in range(n): at(t + i * passo + .16, tecla(.85 + .3 * rng.random()), g)
def dor(k, extra=()):
    a, d = T[k], D[k]; giro(a, .46); giro(a + d * .5, .32, .3)
    for e in extra: e(a, d)

# ——— a dor: a parede enche ———
a = T['abre']
desliza(a + .05, .34, .7, .7); letreiro(a + .15, 6, .09); pousa(a + .77, .7, .8); pousa(a + 1.2, 1.1); pousa(a + 1.5, 1.2); pousa(a + 1.9, 1.5, .5)
desliza(a + 1.75, .34, .6, .7); pousa(a + 2.7, 1.3, .6); pousa(a + 3.2, 1.5, .5); giro(a + 2.2, .34, .3)
tt = a + .8
while tt < T['abre'] + D['abre'] - .2: at(tt, tique(), .2); tt += .125      # o ponteiro vermelho corre
if ON['mensagens']:
    a, d = T['mensagens'], D['mensagens']; dor('mensagens'); desliza(a + .1, .3, .55, .7); desliza(a + 1.9, .34, .55, .7); letreiro(a + .3, 9, .04, .25)
    for i in range(12): pousa(a + .45 + i * (d - 1.3) / 12 + .2, 1.2 + .5 * rng.random(), .6)
    pousa(a + 1.8, 1.5, .4); pousa(a + d - 1.0, 1.5, .4)
if ON['emails']:
    a, d = T['emails'], D['emails']; dor('emails'); desliza(a + .1, .3, .55, .7); desliza(a + 1.7, .34, .55, .7); letreiro(a + .3, 7, .04, .25)
    for i in range(9): desliza(a + .45 + i * (d - 1.4) / 9, .24, .5, 1.1 + .3 * rng.random())
    pousa(a + 1.7, 1.5, .4); pousa(a + d - 1.0, 1.3, .5)
if ON['papeis']:
    a, d = T['papeis'], D['papeis']; dor('papeis'); letreiro(a + .3, 6, .06, .25)
    for i in range(5): pousa(a + .15 + i * .16 + .22, .9 + .3 * rng.random(), .5)
    desliza(a + 1.0, .3, .7, .7); letreiro(a + 1.5, 6, .07, .4); desliza(a + 1.95, .34, .5, .7)
    at(a + 2.3 - .2, roce(.2), .5); at(a + 2.3, tapa(.7), 1.3); at(a + 2.3, baque(95), .7)      # VENCE HOJE
    pousa(a + 3.1, 1.5, .45); pousa(a + 3.3, 1.5, .45)
if ON['espera']:
    a, d = T['espera'], D['espera']; dor('espera'); desliza(a + .1, .3, .5, .7); pousa(a + .52, .7, .8); desliza(a + .8, .24, .6); desliza(a + 1.9, .34, .5, .7)
    tt, passo = a + .6, .26
    while tt < a + 2.9: at(tt, tique(2100), .34); tt += passo; passo = max(.07, passo * .93)      # os minutos disparam
    at(a + 2.9 - .16, roce(.16), .6); at(a + 2.9, tapa(.8), 1.2); at(a + 3.12 - .16, roce(.16), .6); at(a + 3.12, tapa(.75), 1.3); at(a + 3.12, baque(110), .5)      # o X vermelho
    pousa(a + 3.55, 1.2, .7)

# ——— a virada: a frase, o rasgo, o mergulho ———
a, d = T['ordem'], D['ordem']; giro(a, .46); pousa(a + .5, .6, .9); giro(a + 1.7, .34, .28)
ordem = (RT.get('textos') or {}).get('ordem') if isinstance(RT.get('textos'), dict) else None
npal = len(str(ordem or 'Responda quem perguntar preço e horário. Se pedirem desconto, me chame.').split())
for i in range(npal): at(a + .6 + i * (1.5 / npal) + .15, tecla(1.0 + .25 * rng.random()), .62); at(a + .6 + i * (1.5 / npal) + .19, tique(1500), .1)
giro(a + 3.05, .34, .3)
at(a + 3.3, rasgo(.75), 1.25); at(a + 3.3, baque(70), .8); at(a + 3.85, roce(.5), .5); at(a + 4.05, baque(60, .3), .4)      # a folha do dia rasga e as metades caem
at(a + 3.75 + .2, aba(1.2), .6); at(a + 3.92 + .2, aba(1.4), .6)                                                             # dois agentes espiam
at(a + 4.5 - .35, zunido(1.25), .75)                                                                                         # o mergulho pelo buraco
a, d = T['agentes'], D['agentes']; pousa(a - .1, .7, .8); letreiro(a - .2, 7, .06, .3)
for i in range(5): at(a - .25 + i * .13 + .22, aba(1.0 + i * .12), .65)
at(a + .15, acorde([784, 988, 1175], .09, .7), .3)
for i, k in enumerate(['whats', 'fin', 'crm', 'nav', 'gmail']):
    a = T[k]; giro(a, .44); pousa(a + .15, .7, .5); letreiro(a + .22, 7, .045, .26); desliza(a + .45, .24, .55); at(a + .3, aba(1.2), .4)
    pousa(a + 1.2, 1.1, .7); pousa(a + 1.7, .8, .85); at(a + 1.72, sino(1175 + i * 131, .45), .2)

# ——— o OK: nada importante sem ele ———
a = T['ok']; tq = a + 2.6; giro(a, .44); desliza(a + .3, .28, .7, .6); at(a + .56, baque(90), .5); letreiro(a + .85, 7, .07, .4)
pousa(a + 1.45, 1.2, .6); pousa(a + 1.6, 1.3, .6); giro(a + 1.9, .36, .28); at(a + 1.95, roce(.4, .8), .35)
at(tq, estalo(), 1.3); at(tq, baque(75), .9); at(tq + .05, acorde([1047, 1319, 1568, 2093], .06, .7), .42)                  # o toque no Confirmar
at(tq + .2, zunido(.4), .4); at(tq + .34, roce(.55), .7); letreiro(tq + .5, 7, .05, .4); giro(tq + .55, .36, .28)

# ——— alívio e cartão final ———
a = T['alivio']; giro(a, .44); letreiro(a + .3, 5, .08, .3)
for i in range(5): pousa(a + .15 + i * .1 + .2, 1.2, .45); at(a + .5 + i * .1 + .22, aba(1.3 + i * .1), .35)
for i in range(8): at(a + .9 + i * .36, roce(.3, 1.3), .25)
desliza(a + 2.2, .34, .6, .6); desliza(a + 2.3, .34, .5, .6); pousa(a + 2.72, 1.0, .7); pousa(a + 2.85, 1.6, .5); at(a + 2.9, sino(880, 1.1), .22)
a = T['fim']; at(a - .3, zunido(.3), .5); at(a - .04, tapa(.6), 1.0); at(a + .03, tapa(.75), .8); at(a + .06, zunido(.34), .4)      # a cortina: dois papéis batem na lente e saem
pousa(a + .46, .6, .7); at(a + .25, roce(.3), .6); at(a + .55, tapa(.55), 1.2); at(a + .55, baque(80), .8)                          # o cartão final pousa
pousa(a + 1.17, 1.0, .8); at(a + 1.2, acorde([784, 988, 1175, 1568], .08, .9), .4); at(a + 1.72, aba(1.2), .5); at(a + 2.02, aba(1.4), .5)

# ——— música: a da dor some no rasgo; a da virada entra no rasgo ———
def faixa(nome, dur):
    p = os.path.expanduser(f'~/.cache/huashu-motion/music/tracks/{nome}.mp3')
    if not os.path.exists(p) or dur <= 0: return np.zeros((0, 2))
    try: raw = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', p, '-t', str(dur), '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    except Exception: return np.zeros((0, 2))
    return np.frombuffer(raw, np.float32).reshape(-1, 2).astype(np.float64)
MUS = RT.get('musica') if isinstance(RT.get('musica'), dict) else {}
X0 = T['ordem'] + 3.3; XR = REL.R(X0)                                # o rasgo, no tempo-base e no relógio real
ma = faixa(str(MUS.get('dor', 'focus-minimal')), XR + .3); mb = faixa(str(MUS.get('virada', 'forward-motion')), DURR - XR + .2)
mus = np.zeros((N, 2)); tr = np.arange(N) / SR; tb = REL.B(tr)       # tr: relógio real · tb: o mesmo instante no tempo-base (os ganhos seguem as cenas)
na = min(len(ma), N)
ga = np.clip(tb[:na] / .4, 0, 1) * np.clip((X0 + .05 - tb[:na]) / .5, 0, 1) * (1 - .45 * np.clip((tb[:na] - T['ordem']) / .6, 0, 1)) * .8      # abaixa quando ele escreve
mus[:na] += ma[:na] * ga[:, None]
o = int(SR * XR); nb = max(0, min(len(mb), N - o))
gb = np.clip((tb[o:o + nb] - X0) / .3, 0, 1) * np.clip((DURR - .1 - tr[o:o + nb]) / 1.6, 0, 1)
mus[o:o + nb] += mb[:nb] * gb[:, None]
fx = np.tanh(fx * .7) / .7                                           # teto macio: vários papéis batendo juntos não estouram
mix = mus * .55 + np.stack([fx, fx], 1) * .5
mix /= max(1.0, np.abs(mix).max() / .95)
os.makedirs(os.path.join(HERE, 'out'), exist_ok=True)
sf.write(os.path.join(HERE, 'out', 'mix.wav'), mix.astype(np.float32), SR)
REL.grava_marcas(os.path.join(HERE, 'out'), {n: T[k] + dt for n, (k, dt) in TP['marcas'].items() if ON[k]})
print('mix ok', round(DURR, 2), 's')
