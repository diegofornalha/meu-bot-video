import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, filtfilt, lfilter

SR = 48000
DUR = 120.0
N = int(SR * DUR)
BEAT = 60.0 / 128.0       # 0.46875 s
BAR = BEAT * 4.0          # 1.875 s
SECTION = BAR * 4.0       # 7.500 s

def midi_to_hz(m):
    return 440.0 * (2.0 ** ((m - 69.0) / 12.0))

def lowpass(sig, cutoff, order=3):
    b, a = butter(order, cutoff / (SR * 0.5), btype='low')
    return lfilter(b, a, sig)

def bandpass(sig, low, high, order=2):
    b, a = butter(order, [low / (SR * 0.5), high / (SR * 0.5)], btype='band')
    return lfilter(b, a, sig)

def add_stereo(buf, t_start, mono_sig, gain=1.0, pan=0.0):
    i0 = int(round(t_start * SR))
    if i0 >= N:
        return
    L = len(mono_sig)
    i1 = min(N, i0 + L)
    if i1 <= i0:
        return
    seg = mono_sig[:i1 - i0] * gain
    gl = np.cos((pan + 1.0) * np.pi * 0.25)
    gr = np.sin((pan + 1.0) * np.pi * 0.25)
    buf[i0:i1, 0] += seg * gl
    buf[i0:i1, 1] += seg * gr

def synth_pad_chord(midis, dur_s, bright=0.5):
    n = int(SR * dur_s)
    t = np.arange(n) / SR
    sig = np.zeros(n)
    for idx, m in enumerate(midis):
        f = midi_to_hz(m)
        # Warm electric piano / soft saw-sine blend
        det = 1.0 + (idx - 1.5) * 0.0012
        w = (
            0.55 * np.sin(2 * np.pi * f * det * t)
            + 0.25 * np.sin(2 * np.pi * f * 2.0 * det * t) * np.exp(-t * 1.4)
            + 0.12 * np.sin(2 * np.pi * f * 3.0 * det * t) * np.exp(-t * 2.6)
        )
        sig += w
    sig /= max(1, len(midis))
    atk = int(min(n * 0.2, 0.06 * SR))
    rel = int(min(n * 0.35, 0.25 * SR))
    env = np.ones(n)
    if atk > 0:
        env[:atk] = np.linspace(0, 1, atk) ** 1.5
    if rel > 0:
        env[-rel:] = np.linspace(1, 0, rel) ** 1.5
    sig = lowpass(sig * env, 1100 + bright * 1800)
    return sig

def synth_pluck(midi, dur_s=0.38):
    n = int(SR * dur_s)
    t = np.arange(n) / SR
    f = midi_to_hz(midi)
    env = (1 - np.exp(-t / 0.004)) * np.exp(-t / 0.11)
    sig = (
        0.70 * np.sin(2 * np.pi * f * t)
        + 0.22 * np.sin(2 * np.pi * f * 2.0 * t) * np.exp(-t / 0.04)
        + 0.08 * np.sin(2 * np.pi * f * 4.0 * t) * np.exp(-t / 0.015)
    ) * env
    return sig

def synth_bass(midi, dur_s=0.42):
    n = int(SR * dur_s)
    t = np.arange(n) / SR
    f = midi_to_hz(midi)
    env = (1 - np.exp(-t / 0.006)) * np.exp(-t / 0.19)
    sig = (0.78 * np.sin(2 * np.pi * f * t) + 0.22 * np.tanh(1.6 * np.sin(2 * np.pi * f * 2 * t))) * env
    return lowpass(sig, 420)

def synth_kick():
    n = int(SR * 0.18)
    t = np.arange(n) / SR
    freq = 48.0 + 95.0 * np.exp(-t / 0.022)
    phase = 2 * np.pi * np.cumsum(freq) / SR
    env = np.exp(-t / 0.055)
    return np.sin(phase) * env * 0.75

def synth_rim():
    n = int(SR * 0.07)
    t = np.arange(n) / SR
    rng = np.random.default_rng(123)
    noise = bandpass(rng.standard_normal(n), 900, 3200) * np.exp(-t / 0.018)
    tone = np.sin(2 * np.pi * 420 * t) * np.exp(-t / 0.012)
    return (noise * 0.65 + tone * 0.35) * 0.55

def synth_hat(open_hat=False):
    dur = 0.11 if open_hat else 0.045
    n = int(SR * dur)
    t = np.arange(n) / SR
    rng = np.random.default_rng(77)
    noise = bandpass(rng.standard_normal(n), 5500, 12000)
    tau = 0.032 if open_hat else 0.011
    return noise * np.exp(-t / tau) * 0.38

def synth_whoosh(dur_s=0.55, center_hz=1200):
    n = int(SR * dur_s)
    t = np.arange(n) / SR
    rng = np.random.default_rng(42)
    raw = rng.standard_normal(n)
    # Time-varying sweep via two blended bands
    lo = bandpass(raw, 220, 900)
    hi = bandpass(raw, 900, 3400)
    env = np.sin(np.pi * (t / dur_s)) ** 1.8
    sweep = t / dur_s
    sig = (lo * (1.0 - 0.5 * sweep) + hi * (0.3 + 0.7 * sweep)) * env
    return sig * 0.65

def synth_pop(pitch=680):
    n = int(SR * 0.065)
    t = np.arange(n) / SR
    freq = pitch + 320 * np.exp(-t / 0.008)
    phase = 2 * np.pi * np.cumsum(freq) / SR
    return np.sin(phase) * np.exp(-t / 0.014) * 0.55

def synth_chime(midis=(76, 81, 85)):
    dur = 0.55
    n = int(SR * dur)
    t = np.arange(n) / SR
    sig = np.zeros(n)
    for i, m in enumerate(midis):
        delay = int(i * 0.035 * SR)
        if delay < n:
            tl = t[:n - delay]
            f = midi_to_hz(m)
            tone = (0.75 * np.sin(2 * np.pi * f * tl) + 0.25 * np.sin(2 * np.pi * f * 2 * tl)) * np.exp(-tl / 0.16)
            sig[delay:] += tone
    return sig / len(midis) * 0.8

# ===================== Hero's Journey soundtrack =====================
def synth_tick():
    n = int(SR * 0.03); t = np.arange(n) / SR
    return np.sin(2*np.pi*2600*t) * np.exp(-t/0.004) * 0.5

def synth_ping(f1=1320, f2=1760):
    n = int(SR * 0.5); t = np.arange(n) / SR
    a = np.sin(2*np.pi*f1*t) * np.exp(-t/0.09)
    b = np.zeros(n); d = int(0.09*SR)
    b[d:] = np.sin(2*np.pi*f2*t[:n-d]) * np.exp(-t[:n-d]/0.14)
    return (a + b) * 0.35

def synth_thud():
    n = int(SR * 0.35); t = np.arange(n) / SR
    freq = 60 + 120*np.exp(-t/0.03)
    s = np.sin(2*np.pi*np.cumsum(freq)/SR) * np.exp(-t/0.09)
    rng = np.random.default_rng(5)
    s += lowpass(rng.standard_normal(n), 1500) * np.exp(-t/0.03) * 0.5
    return s * 0.8

def synth_alarm(beeps=3):
    seg = int(SR*0.16); gap = int(SR*0.09)
    out = []
    for i in range(beeps):
        t = np.arange(seg)/SR
        sq = np.sign(np.sin(2*np.pi*880*t)) * 0.5 + np.sin(2*np.pi*880*t)*0.5
        env = np.minimum(1, t/0.005) * np.minimum(1, (seg/SR - t)/0.01)
        out.append(lowpass(sq*env, 3500)*0.28); out.append(np.zeros(gap))
    return np.concatenate(out)

def synth_buzz(dur=1.6):
    n = int(SR*dur); t = np.arange(n)/SR
    am = (np.sin(2*np.pi*3.2*t) > -0.2).astype(float)
    s = np.tanh(3*np.sin(2*np.pi*150*t)) * am
    return lowpass(s, 600) * 0.35 * np.minimum(1, t/0.02)

def synth_knock():
    n = int(SR*0.12); t = np.arange(n)/SR
    s = np.sin(2*np.pi*240*t)*np.exp(-t/0.025) + np.sin(2*np.pi*520*t)*np.exp(-t/0.012)*0.5
    rng = np.random.default_rng(9)
    s += bandpass(rng.standard_normal(n), 600, 2500)*np.exp(-t/0.008)*0.6
    return s*0.6

def synth_rise(dur=1.2):
    n = int(SR*dur); t = np.arange(n)/SR
    f = 300 * (2 ** (t/dur*2.0))
    s = np.sin(2*np.pi*np.cumsum(f)/SR) * (t/dur)**1.5
    rng = np.random.default_rng(3)
    s += bandpass(rng.standard_normal(n), 2000, 8000) * (t/dur)**2 * 0.3
    return s * np.minimum(1, (dur - t)/0.03) * 0.25

music = np.zeros((N, 2)); sfx = np.zeros((N, 2))
PROG_TENSE = [([54,57,61,64],42),([50,54,57,62],38),([47,50,54,59],35),([49,53,56,61],37)]  # F#m D Bm C#
PROG_HOPE  = [([50,57,61,66],38),([52,56,59,64],40),([54,61,64,69],42),([57,61,64,69],45)]
PROG_UP    = [([57,61,64,69],45),([56,59,64,68],44),([54,57,61,64],42),([50,57,61,66],38)]
MOTIF_A = [73,None,76,73,71,None,69,71,73,None,76,78,76,None,73,None]
MOTIF_B = [76,None,78,81,76,None,73,71,73,None,76,73,69,None,71,None]
MOTIF_T = [69,None,None,None,68,None,None,None,66,None,None,None,64,None,None,None]
kick = synth_kick(); rim = synth_rim(); hc = synth_hat(False); ho = synth_hat(True)

def style_at(tb):
    if tb < 35.6: return 'tense'
    if tb < 48.7: return 'hope'
    if tb < 78.7: return 'up'
    if tb < 89.9: return 'build'
    if tb < 112.4: return 'warm'
    return 'final'

nbars = int(np.ceil(DUR / BAR))
for bi in range(nbars):
    tb = bi * BAR
    st = style_at(tb)
    prog = PROG_TENSE if st == 'tense' else (PROG_HOPE if st in ('hope','warm') else PROG_UP)
    chord, bass = prog[bi % 4]
    bright = {'tense':0.15,'hope':0.4,'up':0.72,'build':0.85,'warm':0.5,'final':0.7}[st]
    last = tb + BAR >= DUR - 0.01
    pad = synth_pad_chord(chord, min(BAR*(2.2 if last else 0.98), DUR - tb), bright)
    add_stereo(music, tb, pad, 0.26 if st in ('tense','hope','warm') else 0.23)
    if st == 'final' and tb > 117:
        add_stereo(music, tb, synth_pad_chord([57,64,69,73,76], min(2.4, DUR-tb), 0.6), 0.22)
        continue
    # bass
    steps = {'tense':[0.0,2.0],'hope':[0.0,2.0],'up':[0.0,1.5,2.0,3.0],'build':[0.0,1.0,1.5,2.0,3.0,3.5],'warm':[0.0,2.0,3.0],'final':[0.0,1.5,2.0,3.0]}[st]
    for s in steps:
        add_stereo(music, tb+s*BEAT, synth_bass(bass, 0.36), 0.14 if st in ('tense','hope') else 0.22)
    # melody
    if st == 'tense':
        for k, nte in enumerate(MOTIF_T):
            if nte: add_stereo(music, tb+k*BEAT*0.25, synth_pluck(nte-12, 0.5), 0.10, -0.2)
    elif st != 'hope' or tb > 41.0:
        mot = MOTIF_A if bi % 2 == 0 else MOTIF_B
        g = {'hope':0.08,'up':0.12,'build':0.13,'warm':0.09,'final':0.13}[st]
        for k, nte in enumerate(mot):
            if nte and not (st=='warm' and k%4==2):
                add_stereo(music, tb+k*BEAT*0.25, synth_pluck(nte, 0.32), g, -0.25 if k%2==0 else 0.25)
    # drums
    for s8 in range(8):
        ht = tb + s8*BEAT*0.5
        if st == 'tense':
            if s8 == 0: add_stereo(music, ht, kick, 0.16)
            if s8 % 2 == 1: add_stereo(music, ht, hc, 0.04, 0.15)
        elif st in ('hope','warm'):
            if s8 % 2 == 0: add_stereo(music, ht, hc, 0.045, -0.12)
            if st == 'warm' and s8 in (0,4): add_stereo(music, ht, kick, 0.16)
        else:
            if s8 in (0,4) or (st=='build' and s8 in (3,7)): add_stereo(music, ht, kick, 0.26)
            if s8 in (2,6): add_stereo(music, ht, rim, 0.13, -0.08)
            add_stereo(music, ht, ho if s8==7 else hc, 0.085 if s8%2 else 0.045, 0.2)
            if st == 'build': add_stereo(music, ht+BEAT*0.25, hc, 0.035, -0.2)

fi = int(0.3*SR); music[:fi] *= np.linspace(0,1,fi)[:,None]
fo = int(2.4*SR); music[-fo:] *= (np.linspace(1,0,fo)**1.6)[:,None]

# ---------- SFX synced to v2 scene ----------
CLICK = 48.75
# duck the music right before the click, then slam back in
env = np.ones(N); tt = np.arange(N)/SR
d0, d1 = 47.9, CLICK
m = (tt >= d0) & (tt < d1); env[m] = 1 - 0.85*((tt[m]-d0)/(d1-d0))
m2 = (tt >= CLICK) & (tt < CLICK+0.05); env[m2] = 0.15 + 0.85*((tt[m2]-CLICK)/0.05)
music *= env[:, None]
# hook: heartbeat-like low thumps
for x in np.arange(0.4, 6.5, 0.95):
    add_stereo(sfx, x, synth_kick(), 0.22); add_stereo(sfx, x+0.22, synth_kick(), 0.14)
add_stereo(sfx, 0.6, synth_pop(520), 0.14, 0.5)
add_stereo(sfx, 2.6, synth_whoosh(0.4), 0.10)
add_stereo(sfx, 4.4, synth_thud(), 0.25, 0.5)
add_stereo(sfx, 1.4, synth_pop(600), 0.10, -0.5)
for x in np.arange(6.8, 19.0, 0.5): add_stereo(sfx, x, synth_tick(), 0.10, 0.1)
for x in np.arange(33.0, 36.0, 0.25): add_stereo(sfx, x, synth_tick(), 0.08, 0.1)
add_stereo(sfx, 6.8, synth_pop(640), 0.14)
pings = [7.4, 8.1] + list(np.arange(8.6, 19.0, 0.6))
for k, x in enumerate(pings):
    p = -0.5 if k % 2 == 0 else 0.5
    add_stereo(sfx, x, synth_ping(1320 if p<0 else 1180, 1760 if p<0 else 1570), 0.09 + 0.03*min(1, x/18), p)
add_stereo(sfx, 19.0, synth_whoosh(0.5), 0.15)
add_stereo(sfx, 19.75, synth_thud(), 0.45)
add_stereo(sfx, 19.85, synth_alarm(4), 0.5)
add_stereo(sfx, 23.6, synth_buzz(1.6), 0.4, 0.5)
add_stereo(sfx, 26.0, synth_buzz(1.2), 0.4, 0.5)
add_stereo(sfx, 24.0, synth_pop(520), 0.16, 0.4)
add_stereo(sfx, 28.8, synth_ping(1500, 2000), 0.12, 0.4)
add_stereo(sfx, 32.4, synth_whoosh(0.55), 0.22, 0.6)
for i in range(5): add_stereo(sfx, 33.0+i*0.6+0.62, synth_thud()[:int(0.15*SR)], 0.15, -0.4 if i%2==0 else 0.4)
add_stereo(sfx, 35.6, synth_whoosh(0.8), 0.25)
add_stereo(sfx, 36.0, synth_rise(1.2), 0.45)
add_stereo(sfx, 37.3, synth_chime((69,73,76,81)), 0.2)
add_stereo(sfx, 41.8, synth_chime((81,85,88)), 0.16)
add_stereo(sfx, 46.3, synth_pop(600), 0.16)
add_stereo(sfx, 46.8, synth_rise(1.9), 0.55)
# THE CLICK
n = int(SR*0.05); t5 = np.arange(n)/SR
rng = np.random.default_rng(11)
clk = (bandpass(rng.standard_normal(n), 2500, 9000)*np.exp(-t5/0.004) + np.sin(2*np.pi*1800*t5)*np.exp(-t5/0.006))*0.9
add_stereo(sfx, CLICK-0.02, clk, 0.9)
n = int(SR*0.9); t9 = np.arange(n)/SR
boom = np.sin(2*np.pi*np.cumsum(38+90*np.exp(-t9/0.08))/SR)*np.exp(-t9/0.35)
add_stereo(sfx, CLICK, boom, 0.8)
add_stereo(sfx, CLICK, synth_whoosh(0.9), 0.35)
add_stereo(sfx, CLICK+0.05, synth_chime((69,73,76,81)), 0.30)
add_stereo(sfx, CLICK+0.25, synth_chime((76,81,85,88)), 0.22)
for i in range(4): add_stereo(sfx, CLICK+0.1+i*0.07, synth_pop(800+i*120), 0.10, -0.6+i*0.4)
for i, s0 in enumerate([54.4,59.2,64.0,68.8,73.6]):
    add_stereo(sfx, s0-0.3, synth_whoosh(0.5), 0.14)
    add_stereo(sfx, s0+0.45, synth_pop(620+i*40), 0.14, -0.4)
    add_stereo(sfx, s0+2.0, synth_chime((76,81,85)), 0.13, -0.3)
add_stereo(sfx, 78.5, synth_whoosh(0.6), 0.18)
for i in range(5): add_stereo(sfx, 79.3+i*0.6, synth_knock(), 0.35, -0.5+i*0.25)
for i in range(5): add_stereo(sfx, 85.0+i*0.35, synth_pop(700+i*60), 0.12, -0.5+i*0.25)
add_stereo(sfx, 84.4, synth_whoosh(0.6), 0.16)
for i in range(3): add_stereo(sfx, 85.4+i*0.7, synth_pop(680+i*60), 0.13, -0.4)
add_stereo(sfx, 89.4, synth_rise(0.8), 0.22)
add_stereo(sfx, 90.4, synth_chime((69,73,76,81)), 0.18)
add_stereo(sfx, 92.3, synth_whoosh(0.4), 0.12)
add_stereo(sfx, 95.0, synth_pop(560), 0.15, 0.4)
for i in range(5): add_stereo(sfx, 95.4+i*0.14, synth_pop(700+i*90), 0.13, 0.4)
add_stereo(sfx, 96.3, synth_chime((76,81,85,88)), 0.18)
add_stereo(sfx, 99.6, synth_whoosh(0.8), 0.22)
add_stereo(sfx, 100.5, synth_chime((69,73,76)), 0.14)
add_stereo(sfx, 107.0, synth_whoosh(0.5), 0.15)
for i in range(6): add_stereo(sfx, 107.3+i*0.5, synth_pop(560+i*70), 0.15, -0.4)
add_stereo(sfx, 111.6, synth_whoosh(0.9), 0.26)
add_stereo(sfx, 112.4, synth_chime((69,73,76,81)), 0.22)
add_stereo(sfx, 113.0, synth_chime((76,81,85,88)), 0.14)

mix = (music + sfx) * 2.2
pk = np.max(np.abs(mix))
if pk > 0.86: mix *= 0.86 / pk
mix = np.tanh(mix * 1.02) * 0.92
print("peak dBFS", 20*np.log10(np.max(np.abs(mix))), "rms dBFS", 20*np.log10(np.sqrt(np.mean(mix**2))))
wavfile.write('/workspace/reels-heroi-advogado-v2/soundtrack.wav', SR, np.int16(np.clip(mix,-1,1)*32767))
print("saved")
