# Som do motor Rhythm Game Show: lê a MESMA grade.json do main.js, então cada pop, carimbo, queda e julgamento da imagem
# vira um som no mesmo instante. Música da biblioteca huashu-motion (dor -> virada), levada a 120 BPM quando a faixa está
# perto disso (atempo) e com a fase da batida alinhada à grade; efeitos de brinquedo sintetizados em numpy.
# Uso: python mix.py  ->  out/mix.wav (48 kHz, estéreo, duração = DUR do main.js). Só numpy + soundfile (+ ffmpeg para ler o mp3).
import os, json, subprocess, numpy as np, soundfile as sf
HERE = os.path.dirname(os.path.abspath(__file__))
try: RT = json.load(open(os.path.join(HERE, 'roteiro.json'), encoding='utf-8'))
except Exception: RT = {}
G = json.load(open(os.path.join(HERE, 'grade.json'), encoding='utf-8'))
B = 60 / G['bpm']
# ——— mesma linha do tempo do main.js ———
OPC = [s[0] for s in G['segs'] if len(s) > 2 and s[2]]
cenas = RT.get('cenas') or {}
on = [k for k in OPC if cenas.get(k) is not False]
for k in OPC:
    if len(on) < G['minRodadas'] and k not in on: on.append(k)
on = [k for k in OPC if k in on]
SEGS = []; acc = 0
for s in G['segs']:
    k, n, opt = s[0], s[1], (len(s) > 2 and s[2])
    if opt and k not in on: continue
    SEGS.append((k, acc * B, n)); acc += n
DUR = acc * B
T0 = {k: t for k, t, _ in SEGS}
SR = 48000; N = int(SR * DUR) + 1; rng = np.random.default_rng(7)

# ——— instrumentos e efeitos (todos curtos, afinados, de brinquedo) ———
tt = lambda d: np.arange(int(SR * d)) / SR
def env(d, a, r): t = tt(d); return np.minimum(1, t / max(a, 1e-4)) * np.exp(-t / r)
def band(d, lo, hi):   # ruído filtrado por FFT (rápido, sem scipy)
    n = int(SR * d); x = rng.standard_normal(n); X = np.fft.rfft(x); f = np.fft.rfftfreq(n, 1 / SR); X[(f < lo) | (f > hi)] = 0; y = np.fft.irfft(X, n); return y / (np.abs(y).max() + 1e-9)
def sweep(f0, f1, d, k=.03): t = tt(d); fr = f1 + (f0 - f1) * np.exp(-t / k); return np.sin(2 * np.pi * np.cumsum(fr) / SR)
def mix_at(dst, src, o):
    o = int(o);
    if o >= len(dst) or o + len(src) <= 0: return
    a, b = max(0, o), min(len(dst), o + len(src)); dst[a:b] += src[a - o:b - o]
def sm(*xs):   # soma sons de durações diferentes
    o = np.zeros(max(len(x) for x in xs))
    for x in xs: o[:len(x)] += x
    return o
def kick(): return np.tanh(sweep(170, 52, .4, .035) * env(.4, .001, .12) * 2.2) * .9
def snare(): return sm(band(.2, 200, 6000) * env(.2, .001, .05) * .6, np.sin(2 * np.pi * 185 * tt(.2)) * env(.2, .001, .04) * .4)
def clap():
    o = np.zeros(int(SR * .25))
    for k in range(3): mix_at(o, band(.12, 900, 3500) * env(.12, .001, .02 if k < 2 else .06) * .7, k * SR * .011)
    return o
def pop(f=880): return sweep(f * 2.2, f, .12, .015) * env(.12, .001, .035) * .8
def pip(f=880): t = tt(.14); return (np.sin(2 * np.pi * f * t) + .3 * np.sin(2 * np.pi * 3 * f * t)) * env(.14, .002, .05) * .6
def bell(f=1568, d=1.0): t = tt(d); return (np.sin(2 * np.pi * f * t) + .5 * np.sin(2 * np.pi * f * 2.76 * t) * np.exp(-t / .1) + .25 * np.sin(2 * np.pi * f * 5.4 * t) * np.exp(-t / .05)) * env(d, .002, .3) * .45
def boing(): t = tt(.32); return np.sin(2 * np.pi * np.cumsum(220 + 90 * np.sin(2 * np.pi * 14 * t) * np.exp(-t / .15)) / SR) * env(.32, .003, .1) * .5
def land(): o = np.zeros(int(SR * .4)); mix_at(o, sweep(320, 110, .12, .02) * env(.12, .001, .04), 0); mix_at(o, boing(), SR * .02); return o
def thud(f=90, d=.25): return sweep(f * 2, f, d, .02) * env(d, .001, .06)
def stamp(): return sm(thud(85) * 1.1, band(.06, 1000, 5000) * env(.06, .0005, .01) * .5)
def click(): return sm(band(.02, 2500, 9000) * env(.02, .0003, .004) * .5, np.sin(2 * np.pi * 3200 * tt(.02)) * env(.02, .0003, .003) * .3)
def whoosh(d=.3): t = tt(d); sh = np.sin(np.pi * t / d) ** 2; n = len(t); return (band(d, 400, 2500)[:n] * .6 + band(d, 2500, 7000)[:n] * .4 * t / d) * sh * .5
def brass(notes, d=.35, close=.12):   # dente de serra desafinado com filtro que fecha (aditivo)
    t = tt(d); o = np.zeros(len(t))
    for f in notes:
        for det in (-.006, .006):
            for h in range(1, 14): o += (1 / h) * np.sin(2 * np.pi * f * (1 + det) * h * t) * np.exp(-t * h / (close * 14))
    return o / (len(notes) * 4) * env(d, .006, d * .6)
def buzz(): t = tt(.5); return np.tanh(3 * (np.sign(np.sin(2 * np.pi * 110 * t)) + np.sign(np.sin(2 * np.pi * 116 * t)))) * env(.5, .005, .3) * .22
def crash(d=1.2): return band(d, 3000, 14000) * env(d, .001, .35) * .45
def jingle():   # pancada + arpejo de metais subindo + rufada de caixa entrando na rodada
    o = np.zeros(int(SR * 1.2)); mix_at(o, crash(), 0); mix_at(o, kick(), 0)
    for i, f in enumerate([523, 659, 784, 1047]): mix_at(o, brass([f, f * 1.5], .22), SR * i * B / 4)
    for k in range(8): mix_at(o, snare() * (.3 + k * .06), SR * (1.5 * B + k * B / 16 - .02))
    return o
def fanfare(): o = np.zeros(int(SR * 1.4)); mix_at(o, crash(1.4), 0); mix_at(o, kick(), 0); mix_at(o, brass([523, 659, 784, 1047], .9, .3), 0); mix_at(o, brass([587, 740, 880, 1175], .7, .3), SR * B); return o
def sparkle(): o = np.zeros(int(SR * 1.2)); [mix_at(o, bell(f, .6) * .6, SR * i * B / 4) for i, f in enumerate([1047, 1319, 1568, 2093])]; return o
def cheer(): d = 1.3; t = tt(d); o = band(d, 500, 4000) * np.sin(np.pi * t / d) * .35; o = o.copy(); [mix_at(o, clap() * .6, SR * rng.uniform(0, 1.0)) for _ in range(14)]; return o
def zzz(): d = .8; t = tt(d); return sm(band(d, 150, 700) * np.sin(np.pi * t / d) ** 2 * .35, np.sin(2 * np.pi * np.cumsum(900 - 500 * t / d) / SR) * np.sin(np.pi * t / d) * .08)
def coin(): o = np.zeros(int(SR * .6)); mix_at(o, pip(988) * .8, 0); mix_at(o, bell(1319, .5) * .8, SR * .07); return o
def paper(): return band(.14, 1500, 7000) * env(.14, .005, .04) * .5
def tick(): return np.sin(2 * np.pi * 2600 * tt(.04)) * env(.04, .0003, .006) * .5
def huff(f): return sm(pop(f) * .6, band(.25, 200, 900) * env(.25, .01, .08) * .4)
def send(): o = np.zeros(int(SR * .6)); mix_at(o, whoosh(.25)[::-1] * .8, 0); mix_at(o, pop(1200), SR * .24); mix_at(o, bell(1760, .5) * .5, SR * .26); return o
def press(): o = np.zeros(int(SR * .5)); mix_at(o, click() * 2, 0); mix_at(o, thud(140, .15), 0); mix_at(o, pop(700), SR * .01); return o
def slam(): o = np.zeros(int(SR * .9)); mix_at(o, kick(), 0); mix_at(o, crash(.8) * .7, 0); mix_at(o, brass([196, 247, 294], .5, .1) * 1.3, 0); return o
def tumble(): o = np.zeros(int(SR * 1.3)); [mix_at(o, sm(thud(80 + k * 11, .2) * (1 - k / 12), paper() * .5), SR * k * .07) for k in range(11)]; return o

L = np.zeros(N); R = np.zeros(N)
def put(t, snd, g=1.0, pan=0.0):
    o = int(SR * (t - .006)); l, r = np.sqrt((1 - pan) / 2), np.sqrt((1 + pan) / 2)
    mix_at(L, snd * g * l * 1.414, o); mix_at(R, snd * g * r * 1.414, o)
for i, (k, t0, n) in enumerate(SEGS):
    if i: put(t0 - .5 * B, whoosh(.28), .55)                      # cortina que cai antes de cada cena
    scores = 0
    for e in G['ev'].get(k, []):
        b, name, arg = e[0], e[1], (e[2] if len(e) > 2 else None); t = t0 + b * B; pan = float(np.clip((b % 2) - .5, -.4, .4))
        if name == 'score':
            scores += 1
            if scores > len(on): continue
        S = {
            'jingle': lambda: jingle(), 'lift': lambda: whoosh(.25), 'brass': lambda: brass([523, 659, 784], .35) * 1.4,
            'pop': lambda: pop(arg or 880), 'pip': lambda: pip(arg or 880), 'land': land, 'slam': slam, 'buzz': buzz,
            'msg': lambda: sm(pop(arg or 900) * .8, pip((arg or 900) * 1.5) * .3), 'mail': lambda: sm(thud(140, .15) * .6, paper() * .5, pip(arg or 700) * .4),
            'paper': paper, 'stamp': stamp, 'crash': tumble, 'foot': lambda: thud(70, .2) * .8, 'tick': tick, 'huff': lambda: huff(arg or 700),
            'whoosh': lambda: whoosh(.35), 'score': lambda: sm(bell(arg or 784, .6) * .9, pop(arg or 784) * .4), 'zzz': zzz, 'send': send,
            'sparkle': sparkle, 'cheer': cheer, 'coin': coin, 'press': press, 'fanfare': fanfare, 'bell': lambda: bell(1568, 1.2), 'step': lambda: thud(110, .15) * .5,
        }
        if name == 'typerun':   # tecla a cada 1/8 de batida durante a digitação (a imagem digita no mesmo intervalo)
            for j in range(int(arg / .125)): put(t + j * .125 * B, click(), .55, pan=(j % 3 - 1) * .2)
        elif name in S: put(t, S[name](), {'msg': .5, 'paper': .45, 'tick': .5, 'foot': .7}.get(name, .75), pan)
fx = np.stack([L, R], 1)

# ——— música da biblioteca, na grade ———
LIB = os.path.expanduser('~/.cache/huashu-motion/music')
try: BPMS = {x['id']: x.get('bpm') for x in json.load(open(os.path.join(LIB, 'library.json')))['tracks']}
except Exception: BPMS = {}
def track(name, dur):
    p = os.path.join(LIB, 'tracks', f'{name}.mp3')
    if not os.path.exists(p): return None
    bpm = BPMS.get(name) or G['bpm']; f = None
    for m in (1, 2, .5):
        r = G['bpm'] / (bpm * m)
        if .9 <= r <= 1.12: f = r; break
    af = ['-af', f'atempo={f:.5f}'] if f and abs(f - 1) > .002 else []
    raw = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', p, *af, '-t', str(dur + 4), '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    x = np.frombuffer(raw, np.float32).reshape(-1, 2).astype(np.float64)
    if f:   # fase da batida: onde, dentro de 0,5 s, caem os ataques mais fortes -> começa a faixa ali
        hop = SR // 200; e = np.abs(x[:len(x) // hop * hop, 0]).reshape(-1, hop).mean(1); on_ = np.maximum(0, np.diff(e, prepend=e[0]))[:200 * 30]
        P = int(round(B * 200)); score = [on_[ph::P].sum() for ph in range(P)]; ph = int(np.argmax(score)) / 200
        x = x[int(ph * SR):]
    return x[:int(dur * SR)]
MUS = RT.get('musica') or {}
tv = T0[G['virada']]
mus = np.zeros((N, 2)); t = np.arange(N) / SR
a = track(MUS.get('dor') or 'playful-spark', tv + .5)
if a is not None:
    n = min(len(a), N); g = np.clip((tv + .1 - t[:n]) / (2 * B), 0, 1) * np.where(t[:n] >= T0['noite'], .55, 1.0); mus[:n] += a[:n] * g[:, None]
b = track(MUS.get('virada') or 'forward-motion', DUR - tv)
if b is not None:
    o = int(SR * tv); n = min(len(b), N - o); tb = t[o:o + n]; g = np.clip((tb - tv) / .25, 0, 1) * np.clip((DUR - tb) / 1.2, 0, 1); mus[o:o + n] += b[:n] * g[:, None]
# duck: a música abaixa sob os efeitos (envelope de 12 Hz do bus de efeitos)
hop = SR // 12; m = np.abs(fx).max(1); m = np.pad(m, (0, (-len(m)) % hop)).reshape(-1, hop).max(1); m = np.repeat(m, hop)[:N]
duck = 1 - .4 * np.clip(m / (m.max() + 1e-9) * 2, 0, 1)
out = mus * .55 * duck[:, None] + fx * .8
out = np.tanh(out / max(1e-9, np.abs(out).max()) * 1.4) * .9
out *= np.clip((DUR - t) / .5, 0, 1)[:, None]
os.makedirs(os.path.join(HERE, 'out'), exist_ok=True)
sf.write(os.path.join(HERE, 'out', 'mix.wav'), out[:int(round(DUR * SR))].astype(np.float32), SR)
print(f'mix ok · {DUR:.2f} s · rodadas: {", ".join(on)}')
