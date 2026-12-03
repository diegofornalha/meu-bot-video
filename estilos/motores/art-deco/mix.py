# Art Deco · som: duas faixas livres da biblioteca (dor → virada) + foley sintetizado por material (latão, relé, sino, papel),
# nos mesmos tempos do main.js: os dois leem tempos.json. Só numpy e soundfile.
import os, sys, json, subprocess, numpy as np, soundfile as sf
HERE = os.path.dirname(os.path.abspath(__file__))
try: RT = json.load(open(os.path.join(HERE, 'roteiro.json'), encoding='utf-8'))
except Exception: RT = {}
sys.path.insert(0, HERE); from relogio import relogio
TP = json.load(open(os.path.join(HERE, 'tempos.json'), encoding='utf-8'))
fora = [k for k in TP['opcionais'] if (RT.get('cenas') or {}).get(k) is False]
fora = fora[max(0, TP['minimoOpcionais'] - (len(TP['opcionais']) - len(fora))):]      # ficam pelo menos minimoOpcionais: os primeiros desligados voltam
T0 = {}; acc = 0.0
for p in TP['planos']:
    if p.get('g') in fora: continue
    T0[p['id']] = acc; acc += p['d']
# minutagem: os sons são marcados no tempo-base (T0 + dt) e postos no segundo real pelo mesmo relógio do main.js (relogio.py)
DB = {p['id']: p['d'] for p in TP['planos']}
REL = relogio([(gr['id'], sum(DB[i] for i in gr['planos'] if i in T0)) for gr in TP['grupos']], RT.get('tempos'))
SR, DUR, DURR = 48000, acc, REL.dur; N = int(round(SR * DURR)); rng = np.random.default_rng(30)
t_ = lambda d: np.arange(int(SR * d)) / SR
def env(d, a, r): t = t_(d); return np.minimum(1, t / a) * np.exp(-t / r)
def lp(x, a):
    y = np.empty_like(x); s = 0.0
    for i, v in enumerate(x): s += a * (v - s); y[i] = s
    return y
noise = lambda d: rng.standard_normal(int(SR * d))
def click(f=2600): t = t_(.05); return (np.sin(2*np.pi*f*t) + .5*np.sin(2*np.pi*f*1.51*t)) * env(.05, .0005, .008)          # latão
def chunk(): t = t_(.22); return np.sin(2*np.pi*95*t*(1+np.exp(-t/.02))) * env(.22, .001, .05) + lp(noise(.22), .5) * env(.22, .0005, .012) * .7   # relé / chave-faca
def lamp(f=1900): t = t_(.3); return np.sin(2*np.pi*f*t) * env(.3, .001, .05) * .5 + np.sin(2*np.pi*120*t) * env(.3, .01, .12) * .25      # lâmpada acende
def bell(f=466, d=1.6): t = t_(d); return sum(a*np.sin(2*np.pi*f*r*t) for r, a in [(1, 1), (2.76, .5), (5.4, .25), (8.9, .12)]) * env(d, .002, .45) * .4   # sino tubular
def ding(f=1568, d=.8): t = t_(d); return (np.sin(2*np.pi*f*t) + .4*np.sin(2*np.pi*f*2.01*t)) * env(d, .002, .2) * .5
def paper(): return lp(noise(.16), .4) * env(.16, .008, .045) * 1.2
def whoosh(d=.4): t = t_(d); sh = np.sin(np.pi * t / d) ** 2; return lp(noise(d), .12) * sh * 2.2
def door(): t = t_(.5); return np.sin(2*np.pi*70*t) * env(.5, .003, .1) * 1.2 + lp(noise(.5), .2) * env(.5, .002, .05)                  # folha de porta
def tick(): t = t_(.04); return np.sin(2*np.pi*3200*t) * env(.04, .0004, .006)
def thud(f=85): t = t_(.3); return np.sin(2*np.pi*f*t*(1+np.exp(-t/.03))) * env(.3, .002, .07)
def pluck(f, d=.5): t = t_(d); return (np.sin(2*np.pi*f*t) + .3*np.sin(4*np.pi*f*t)) * env(d, .002, .16) * .5                           # harpa
def gliss(up=True, n=12, f0=392):
    out = np.zeros(int(SR * 1.3)); sc = [0, 2, 4, 7, 9]
    for i in range(n):
        k = i if up else n - 1 - i; s = pluck(f0 * 2 ** ((12 * (k // 5) + sc[k % 5]) / 12)); o = int(SR * i * .055); out[o:o + len(s)] += s[:len(out) - o]
    return out
def buzz(): t = t_(.28); return np.sign(np.sin(2*np.pi*160*t)) * .25 * (np.sin(2*np.pi*19*t) > 0) * env(.28, .01, .2)
fx = np.zeros(N)
def at(cena, dt, s, g=1.0):
    if cena not in T0: return
    o = int(SR * REL.R(T0[cena] + dt));
    if o < 0 or o >= N: return
    s = s[:N - o]; fx[o:o + len(s)] += s * g
# transições: toda entrada de plano é uma porta (menos a primeira)
for p in TP['planos'][1:]: at(p['id'], 0, whoosh(.4), .4); at(p['id'], .3, door(), .22)
# --- a dor ---
at('abre', 0, gliss(True), .5); at('abre', .45, bell(233, 1.4), .6); at('abre', .9, chunk(), .5)
for i in range(15): at('salaCheia', i * .13, paper(), .4); at('salaCheia', i * .13 + .05, thud(140), .1)
for i in range(6): at('tuboMsgs', .05 + i * .25, whoosh(.2), .4); at('tuboMsgs', .3 + i * .25, buzz(), .5); at('tuboMsgs', .3 + i * .25, click(), .5)
for i in range(11): at('contador', .1 + (i + 1) * .1, lamp(1500 + i * 60), .35); at('contador', .1 + (i + 1) * .1, tick(), .5)
at('contador', 1.3, bell(311, 1.0), .4)
for i in range(30): at('caixa', i * .06, paper(), .3)
for i in range(4): at('caixa', .2 + i * .27, chunk(), .4)
for i in range(6): at('rosto', i * .22, tick(), .5); at('rosto', i * .22 + .11, thud(60), .3)
for i in range(26): at('pilha', i * .06, paper(), .25); at('pilha', i * .06, thud(110 + i * 2), .12)
for i in range(10): at('desaba', i * .05, thud(70 + i * 8), .5 - i * .03); at('desaba', i * .09, paper(), .5)
for i in range(4): at('espera', .15 + i * .45, ding(2093, .5), .4)
for i in range(7): at('espera', i * .27, thud(75), .25)
for i in range(14): at('relogio', .1 + i * .085, tick(), .6)
for i in range(5): at('relogio', .08 + i * .29, lamp(1700), .35)
at('relogio', 1.25, bell(233, 1.5), .6)
at('torreSo', .2, bell(175, 1.6), .35); at('torreSo', .5, chunk(), .35)
for i in range(6): at('cansado', i * .3, paper(), .22)
at('cansado', .4, lp(noise(1.2), .03) * np.sin(np.pi * t_(1.2) / 1.2) * 2.0, .5)
# --- a virada ---
fr = (RT.get('textos') or {}).get('ordem') or 'x' * 71
for i in range(min(len(fr), 60)): at('ordem1', .12 + i * 1.3 / max(1, min(len(fr), 60)), click(2200 + (i % 5) * 150), .4)
at('ordem2', .86, chunk(), 1.0); at('ordem2', .9, gliss(True, 14, 523), .5); at('ordem2', .9, lamp(900), .6)
for i in range(5): at('ordem2', 1.2 + i * .08, lamp(2000 + i * 120), .3)
for i in range(12): at('luzes', .08 + i * .075, lamp(1400 + i * 70), .4); at('luzes', .08 + i * .075, tick(), .35)
at('luzes', .95, door(), .7); at('luzes', 1.0, bell(466, 1.4), .6); at('luzes', 1.0, gliss(True), .4)
for i in range(10): at('agentes', .1 + i * .15, pluck(523 * 2 ** ((i % 5) * 2 / 12), .2), .5); at('agentes', .1 + i * .15, thud(180), .12)
at('agentes', 1.15, ding(1568), .4)
for i in range(18): at('whats', .6 + i * .05, click(2400), .3)
at('whats', .35, pluck(880), .5); at('whats', 1.5, ding(1760), .5)
for i in range(9): at('fin', .2 + i * .12, ding(2400 + i * 120, .25), .28); at('fin', .2 + i * .12, click(), .3)
at('fin', 1.05, thud(120), .9); at('fin', 1.08, chunk(), .5)
at('crm', .15, door(), .5); at('crm', .45, whoosh(.3), .4); at('crm', 1.35, ding(1568), .45)
for i in range(12): at('crm', .75 + i * .05, click(2300), .25)
for i in range(10): at('nav', .5 + i * .075, tick(), .4)
at('nav', .05, click(), .5); at('nav', 1.15, ding(1976), .5)
for i in range(14): at('gmail', i * .055, paper(), .32)
at('gmail', .35, whoosh(.3), .4); at('gmail', 1.1, chunk(), .5); at('gmail', 1.15, ding(1760), .45)
at('ciranda', 0, gliss(True, 16, 392), .5)
for i in range(8): at('ciranda', .35 + i * .08, lamp(1600 + i * 100), .3)
at('ciranda', 1.0, bell(466, 1.2), .5)
at('ok1', .05, whoosh(.4), .4); at('ok1', .4, bell(349, 1.2), .45)
at('ok2', .84, chunk(), 1.1); at('ok2', .9, ding(1320, 1.0), .6); at('ok2', .95, ding(1976, 1.0), .5); at('ok2', .92, gliss(True, 12, 523), .45); at('ok2', 1.12, thud(120), .7)
for i in range(6): at('sai', .9 + i * .2, thud(200), .2)
at('sai', .1, ding(1568, .6), .35); at('sai', .2, pluck(659), .4); at('sai', .45, pluck(784), .4)
for i in range(8): at('noiteAg', .2 + i * .2, pluck(784 * 2 ** ((i % 4) * 3 / 12), .3), .25)
at('noiteAg', .15, bell(233, 1.6), .4)
at('fim', .3, door(), 1.0); at('fim', .38, thud(60), .9); at('fim', .95, chunk(), .9); at('fim', 1.0, bell(466, 2.2), .6); at('fim', 1.0, gliss(True, 16, 392), .5)
for i in range(18): at('fim', .9 + i * .03, lamp(1500 + i * 50), .14)
at('fim', 1.4, ding(1568), .4); at('fim', 1.95, ding(2093), .35)
# --- música ---
def track(name, dur):
    f = os.path.expanduser(f'~/.cache/huashu-motion/music/tracks/{name}.mp3')
    if not os.path.exists(f): return np.zeros((int(SR * dur), 2))
    raw = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', f, '-t', str(dur), '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).reshape(-1, 2).astype(np.float64)
MUS = RT.get('musica') or {}
X = T0['ordem2'] + .86                       # a troca cai no botão
XR = REL.R(X); a = track(MUS.get('dor') or 'gentle-story', XR + 1.2); b = track(MUS.get('virada') or 'grand-reveal', DURR - XR + .7)
mus = np.zeros((N, 2)); tr = np.arange(N) / SR; t = REL.B(tr)      # tr: relógio real · t: o mesmo instante no tempo-base (os ganhos seguem as cenas)
na = min(len(a), N); mus[:na] += a[:na] * (np.clip((X + .5 - t[:na]) / 1.6, 0, 1) * np.clip(t[:na] / .4, 0, 1) * .8)[:, None]
o = int(SR * REL.R(X - .1)); nb = min(len(b), N - o); tb = t[o:o + nb]
mus[o:o + nb] += b[:nb] * (np.clip((tb - X + .1) / .5, 0, 1) * np.clip((DURR - .2 - tr[o:o + nb]) / 1.6, 0, 1))[:, None]
mix = mus * .62 + np.stack([fx, fx], 1) * .5
mix /= max(1.0, np.abs(mix).max() / .95)
os.makedirs(os.path.join(HERE, 'out'), exist_ok=True)
sf.write(os.path.join(HERE, 'out', 'mix.wav'), mix.astype(np.float32), SR)
REL.grava_marcas(os.path.join(HERE, 'out'), {**T0, **{n: T0[i] + dt for n, (i, dt) in (TP.get('marcas') or {}).items() if i in T0}})
print('mix ok', round(DURR, 2), 's')
