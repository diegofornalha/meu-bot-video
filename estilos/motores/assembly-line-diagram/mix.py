# meu-bot · motor "Assembly-Line Diagram" — som: música da biblioteca livre (dor → virada) + foley de fábrica sintetizado em numpy,
# nos mesmos tempos do main.js (tempos.json + roteiro.json). Sem narração. "A parada é um som": a banda abaixa no PARE e volta no Confirmar.
import os, json, subprocess, numpy as np, soundfile as sf
HERE = os.path.dirname(os.path.abspath(__file__))
def _json(nome, pad):
    try: return json.load(open(os.path.join(HERE, nome), encoding='utf-8'))
    except Exception: return pad
RT = _json('roteiro.json', {})
if not isinstance(RT, dict): RT = {}
TP = json.load(open(os.path.join(HERE, 'tempos.json'), encoding='utf-8'))   # a tabela única de tempos: a mesma que o main.js lê
CEN = RT.get('cenas') if isinstance(RT.get('cenas'), dict) else {}
ON = {k: not (k in TP['opcionais'] and CEN.get(k) is False) for k, _ in TP['cenas']}
for k in TP['opcionais']:
    if sum(ON[o] for o in TP['opcionais']) < TP['minimoOpcionais']: ON[k] = True
# Dois relógios, como no main.js: tudo aqui é escrito no tempo-base (durações do tempos.json) e a minutagem do roteiro
# (`tempos[cena]`, em segundos) entorta o relógio por cena. R() leva do tempo-base ao real e B() volta: cada som cai onde a imagem está.
TEMPOS = RT.get('tempos') if isinstance(RT.get('tempos'), dict) else {}
def _dur(k, d):
    v = TEMPOS.get(k)
    return float(v) if isinstance(v, (int, float)) and not isinstance(v, bool) and v > 0 else d
T, DUR, KB, KR, DURR = {}, 0.0, [0.0], [0.0], 0.0
for k, d in TP['cenas']:
    T[k] = DUR
    if ON[k]: DUR += d; DURR += _dur(k, d); KB.append(DUR); KR.append(DURR)
R = lambda tb: np.interp(tb, KB, KR)
B = lambda tr: np.interp(tr, KR, KB)
SR = 48000; N = int(round(SR * DURR)); rng = np.random.default_rng(7)
t_ = lambda d: np.arange(int(SR * d)) / SR
def env(d, a, r): t = t_(d); return np.minimum(1, t / a) * np.exp(-t / r)
def lp(x, a):
    y = np.empty_like(x); s = 0.0; a = np.broadcast_to(a, x.shape)
    for i, v in enumerate(x): s += a[i] * (v - s); y[i] = s
    return y
noise = lambda d: rng.standard_normal(int(SR * d))
def pop(f=700, d=0.12): t = t_(d); fr = f * (1 + 1.4 * np.exp(-t / 0.02)); return np.sin(2 * np.pi * np.cumsum(fr) / SR) * env(d, 0.002, 0.03)
def glock(f=1320, d=0.9): t = t_(d); return (np.sin(2*np.pi*f*t) + .45*np.sin(2*np.pi*f*2.76*t) + .2*np.sin(2*np.pi*f*5.4*t)) * env(d, .002, .22) * .5
def wood(f=820): t = t_(.09); return np.sin(2*np.pi*f*t) * env(.09, .0008, .012) + lp(noise(.09), .5) * env(.09, .0005, .004) * .5
def click(): return lp(noise(.03), .6) * env(.03, .0005, .006) * .8
def tick(): t = t_(.05); return np.sin(2*np.pi*2600*t) * env(.05, .0005, .008)
def thud(f=90, d=.3): t = t_(d); return np.sin(2*np.pi*f*t*(1+np.exp(-t/.03))) * env(d, .002, .06) + lp(noise(d), .3) * env(d, .001, .015) * .5
def press(): return np.concatenate([thud(70, .28), np.zeros(10)]) + np.pad(lp(noise(.16), .12) * env(.16, .01, .05) * .9, (0, int(SR * .28) + 10 - int(SR * .16)))
def paper(): return lp(noise(.18), .35) * env(.18, .01, .05) * 1.2
def whoosh(d=0.4): t = t_(d); sh = np.sin(np.pi * t / d) ** 2; return lp(noise(d), .06 + .28 * sh) * sh * 1.6
def chain(d=.4):
    o = np.zeros(int(SR * d))
    for k in range(9): s = tick() * (.5 + .5 * rng.random()); a = int(SR * (k / 9 * d * .8 + rng.random() * .01)); o[a:a + len(s)] += s[:len(o) - a]
    return o
def bell(d=.8): t = t_(d); return (np.sin(2*np.pi*1760*t) + .6*np.sin(2*np.pi*2637*t) + .3*np.sin(2*np.pi*3520*t)) * env(d, .001, .2) * .4
def buzz(d=0.3): t = t_(d); return np.sign(np.sin(2*np.pi*150*t)) * .3 * env(d, .01, .2)
def hiss(d=.7): return (noise(d) - lp(noise(d), .3)) * np.sin(np.pi * t_(d) / d) ** 1.5 * .25
def snore(): t = t_(1.1); return lp(noise(1.1), .03) * (np.sin(np.pi * t / 1.1) ** 2) * 1.2
def sparkle():
    out = np.zeros(int(SR * 1.0))
    for i, f in enumerate([1568, 2093, 2637, 3136]): s = glock(f, .6) * .5; o = int(SR * i * .07); out[o:o + len(s)] += s
    return out
fx = np.zeros(N)
def at(cena, dt, s, g=1.0):
    if cena is not None and not ON.get(cena, True): return
    t = (T[cena] if cena else 0) + dt
    if t < 0 or t >= DUR: return
    o = int(SR * float(R(t))); s = s[:max(0, N - o)]; fx[o:o + len(s)] += s * g
V = T['ordem']
# o fundo da fábrica: a carga caindo (dor: papel; virada: esteira em marcha no pulso de 120 BPM)
for t in np.arange(0.1, V, 0.27): at(None, t + rng.random() * .05, paper(), .12)
for k, t in enumerate(np.arange(0.4, T['noite'] + 1.0, 0.86)): at(None, t, wood(700), .22)          # o carimbo do dono, um por vez
for k, t in enumerate(np.arange(T['stW'], T['fim'], 0.25)): at(None, t, wood(900 if k % 4 else 620), .10 if k % 2 else .16)
# abre
at('abre', 0, whoosh(.6), .4); at('abre', 1.25, chain(.4), .35); at('abre', 1.67, thud(80), .6); at('abre', 1.9, thud(120), .25)
for j in range(3): at('abre', 1.86 + j * .22, wood(600 + j * 90), .5)
at('abre', 2.2, click(), .8); at('abre', 2.85, whoosh(.5), .45)
# as caixas de entrada
for i in range(4): at('mensagens', .2 + i * .34 + .5, pop(820 + i * 60), .5); at('mensagens', .2 + i * .34 + .45, buzz(.18), .25)
for i in range(4): at('emails', .2 + i * .34 + .5, paper(), .7); at('emails', .2 + i * .34 + .52, thud(140, .15), .3)
at('contas', .85, thud(100), .5); at('contas', .3, paper(), .6); at('contas', 1.5, press(), .7)
for c in ('mensagens', 'emails', 'contas'):
    at(c, 0, whoosh(.4), .35); at(c, 1.6, whoosh(.35), .25)
    for k in range(16): at(c, .5 + k * .14, tick(), .22)
# espera
at('espera', 0, whoosh(.5), .4)
for k in (.25, 1.0, 1.75): at('espera', k, bell(), .5)
for k in range(11): at('espera', .8 + k * .14, tick(), .25)
at('espera', 2.45, press(), .75); at('espera', 2.5, buzz(.3), .3)
# gargalo
at('gargalo', 0, whoosh(.4), .35); at('gargalo', 1.25, whoosh(.5), .4); at('gargalo', 2.45, whoosh(.5), .4); at('gargalo', 1.6, hiss(1.6), .9)
for k in range(8): at('gargalo', .2 + k * .43, thud(70 + k * 6, .2), .22)
# noite
at('noite', 0, whoosh(.4), .3)
for k in range(22): at('noite', .1 + 1.9 * (k / 22) ** .8, tick(), .4)
at('noite', 1.3, click(), 1.0); at('noite', 1.35, whoosh(.5), .3); at('noite', 2.0, thud(110), .3); at('noite', 2.2, snore(), .5)
# ordem
at('ordem', 0, click(), 1.0); at('ordem', .05, pop(500), .5); at('ordem', .08, sparkle(), .3); at('ordem', .4, paper(), .5)
n = len(str((RT.get('textos') or {}).get('ordem') or 'x' * 70))
for k in range(min(n, 80)): at('ordem', .75 + 2.0 * k / max(n, 1) + (rng.random() - .5) * .012, click(), .45)
at('ordem', 2.87, press(), .6); at('ordem', 3.15, whoosh(.6), .7)
# agentes
at('agentes', -.2, sparkle(), .4); at('agentes', 0, thud(60), .4); at('agentes', 1.15, whoosh(.35), .3)
for i in range(5): at('agentes', .25 + i * .3, pop(600 + i * 110), .5); at('agentes', .93 + i * .3, pop(300, .1), .3)
# as cinco estações: chegada, o número acende (uma nota por estação), o cartão cai nas correntes, a máquina trabalha
for i, c in enumerate(['stW', 'stF', 'stC', 'stN', 'stE']):
    at(c, -.1, whoosh(.45), .5); at(c, .0, click(), .8); at(c, .05, glock([1047, 1175, 1319, 1397, 1568][i]), .55); at(c, .3, thud(150, .15), .4)
    at(c, .45, chain(.3), .3); at(c, .76, thud(110), .45); at(c, 1.22, whoosh(.35), .3)
at('stW', .95, pop(700), .5); at('stW', 1.45, pop(1000), .55)
for k in range(8): at('stW', .5 + k * .22, wood(1000), .2)
for k in range(8): at('stF', .95 + k * .07, tick(), .3)
at('stF', 1.55, press(), .8); at('stF', .4, press(), .35)
for k in range(3): at('stC', .1 + k * .8, thud(180, .12), .35)
for k in range(12): at('stC', 1.0 + k * .058, click(), .35)
for k in range(10): at('stN', 1.2 + k * .06, click(), .35)
at('stN', .95, pop(900), .45); at('stN', 2.2, glock(1760, .4), .25)
for k in range(20): at('stE', .1 + k * .1, paper(), .16)
at('stE', 1.0, pop(600), .5); at('stE', 1.3, wood(500), .5)
# o OK
at('ok', 0, whoosh(.5), .45); at('ok', .35, buzz(.25), .5); at('ok', .4, thud(70), .6); at('ok', .45, chain(.35), .3); at('ok', .77, thud(100), .55)
for k in range(4): at('ok', .7 + k * .22, thud(220, .1), .15)
at('ok', 1.75, whoosh(.35), .3); at('ok', 2.75, click(), 1.3); at('ok', 2.77, pop(420, .1), .7); at('ok', 2.82, press(), .7); at('ok', 2.95, glock(1320), .5); at('ok', 3.1, glock(1760), .45); at('ok', 3.0, sparkle(), .35); at('ok', 3.6, whoosh(.5), .45)
# alívio
at('alivio', 0, whoosh(.45), .4); at('alivio', .12, thud(130, .2), .4)
for k in range(8): at('alivio', .5 + k * .33, thud(200, .08), .14)
at('alivio', 1.55, whoosh(.8), .6); at('alivio', 2.2, click(), .8); at('alivio', 2.25, whoosh(.6), .3)
for i, f in enumerate([1047, 1175, 1319, 1397, 1568]): at('alivio', 1.9 + i * .22, glock(f, .8), .45)
# cartão final
at('fim', -.1, whoosh(.7), .6); at('fim', .42, thud(70, .4), .8); at('fim', .47, chain(.3), .3); at('fim', .6, pop(700), .5); at('fim', 1.0, sparkle(), .45); at('fim', 1.05, glock(2093, 1.2), .4)

def track(nome, dur):
    for n in (nome, None):
        if not n: return np.zeros((int(SR * dur), 2))
        p = os.path.expanduser(f'~/.cache/huashu-motion/music/tracks/{os.path.basename(str(n))}.mp3')
        if not os.path.exists(p): continue
        try:
            raw = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', p, '-t', str(dur), '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
            return np.frombuffer(raw, np.float32).reshape(-1, 2).astype(np.float64)
        except Exception: continue
MUS = RT.get('musica') if isinstance(RT.get('musica'), dict) else {}
def faixa(chave, pad):
    a = track(MUS.get(chave) or pad, DURR + 1)
    return a if np.abs(a).max() > 0 else track(pad, DURR + 1)
tr = np.arange(N) / SR; t = B(tr); mus = np.zeros((N, 2))   # tr: relógio real · t: o mesmo instante no tempo-base (os ganhos seguem as cenas)
a = faixa('dor', 'calm-tech'); b = faixa('virada', 'bright-step')
ga = np.clip((V + .3 - t) / 1.2, 0, 1) * (1 - .55 * np.clip((t - T['noite'] - 1.2) / .5, 0, 1)) * 0.8
na = min(len(a), N); mus[:na] += a[:na] * ga[:na, None]
x0 = V - .1; o = int(SR * float(R(x0))); nb = min(len(b), N - o); tb = t[o:o + nb]
gb = np.clip((tb - x0) / .7, 0, 1) * np.clip((DURR - .2 - tr[o:o + nb]) / 1.4, 0, 1)
gb *= 1 - .72 * np.clip((tb - T['ok'] - .3) / .12, 0, 1) * np.clip((T['ok'] + 2.78 - tb) / .06, 0, 1)      # a banda para no PARE e volta no Confirmar
mus[o:o + nb] += b[:nb] * gb[:, None]
pan = .5 + .18 * np.sin(2 * np.pi * tr / 7.0)
mix = mus * 0.6 + np.stack([fx * (1 - pan) * 2, fx * pan * 2], 1) * 0.5
mix = np.tanh(mix * 1.1) / 1.1                      # segura os transientes das prensas
mix /= max(1.0, np.abs(mix).max() / 0.92)
os.makedirs(os.path.join(HERE, 'out'), exist_ok=True)
sf.write(os.path.join(HERE, 'out', 'mix.wav'), mix.astype(np.float32), SR)
# os mesmos instantes com nome que o main.js publica em window.MARCAS, em segundos reais (ferramentas/conferir-minutagem.mjs compara)
json.dump({n: round(float(R(T[c] + dt)), 4) for n, (c, dt) in (TP.get('marcas') or {}).items() if ON[c]}, open(os.path.join(HERE, 'out', 'marcas.json'), 'w'))
print(f'mix ok {DURR:.2f}s')
