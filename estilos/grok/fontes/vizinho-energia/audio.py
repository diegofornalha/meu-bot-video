import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, filtfilt, lfilter

SR = 48000
DUR = 120.0
N = int(SR * DUR)
BEAT = 60.0 / 96.0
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

# ===================== gentle-story -> wide-horizon =====================
def synth_piano(midi, dur_s=1.2, vel=1.0):
    n = int(SR*dur_s); t = np.arange(n)/SR; f = midi_to_hz(midi)
    env = (1-np.exp(-t/0.003))*np.exp(-t/0.45)
    s = (0.6*np.sin(2*np.pi*f*t) + 0.25*np.sin(2*np.pi*2*f*t)*np.exp(-t/0.25) + 0.1*np.sin(2*np.pi*3*f*t)*np.exp(-t/0.12))*env
    return lowpass(s, 3200)*vel

def synth_string(midis, dur_s, bright=0.5):
    n = int(SR*dur_s); t = np.arange(n)/SR; s = np.zeros(n)
    for m in midis:
        f = midi_to_hz(m)
        for d in (-0.004, 0.0, 0.004):
            ph = 2*np.pi*f*(1+d)*t
            s += (np.sin(ph) + 0.3*np.sin(2*ph) + 0.12*np.sin(3*ph))
    s /= (len(midis)*3)
    env = np.minimum(1, t/0.6)*np.minimum(1, (dur_s-t)/0.5)
    return lowpass(s*env, 900+bright*2200)

def synth_ring(dur=1.0):
    n = int(SR*dur); t = np.arange(n)/SR
    am = (np.sin(2*np.pi*22*t) > 0).astype(float)
    s = (np.sin(2*np.pi*1180*t) + 0.6*np.sin(2*np.pi*1560*t)) * am
    return s*0.22*np.minimum(1, t/0.01)*np.minimum(1, (dur-t)/0.02)

def synth_click():
    n = int(SR*0.025); t = np.arange(n)/SR
    rng = np.random.default_rng(int(t.size))
    return (bandpass(rng.standard_normal(n), 2000, 7000)*np.exp(-t/0.004) + np.sin(2*np.pi*1800*t)*np.exp(-t/0.003)*0.4)*0.5

def synth_splash():
    n = int(SR*0.7); t = np.arange(n)/SR
    rng = np.random.default_rng(21)
    return lowpass(rng.standard_normal(n), 1800)*np.exp(-t/0.18)*0.5

def synth_rustle(dur=0.8):
    n = int(SR*dur); t = np.arange(n)/SR
    rng = np.random.default_rng(31)
    am = 0.5+0.5*np.abs(np.sin(2*np.pi*9*t))
    return bandpass(rng.standard_normal(n), 1500, 6000)*am*np.sin(np.pi*t/dur)*0.35

def synth_coin(p=0):
    n = int(SR*0.45); t = np.arange(n)/SR
    f1, f2 = 2093*(1+p*0.03), 2637*(1+p*0.03)
    return (np.sin(2*np.pi*f1*t)*np.exp(-t/0.08) + 0.7*np.sin(2*np.pi*f2*t)*np.exp(-t/0.12))*0.28

def synth_step():
    n = int(SR*0.09); t = np.arange(n)/SR
    rng = np.random.default_rng(13)
    return (lowpass(rng.standard_normal(n), 700)*np.exp(-t/0.02) + np.sin(2*np.pi*90*t)*np.exp(-t/0.025))*0.5

music = np.zeros((N, 2)); sfx = np.zeros((N, 2))
kick = synth_kick(); rim = synth_rim(); hc = synth_hat(False); ho = synth_hat(True)
# chords (midi, bass)
GENTLE = [([60,64,67,71],48),([57,60,64,67],45),([53,57,60,64],41),([55,59,62,65],43)]     # Cmaj7 Am7 Fmaj7 G7
NIGHT  = [([57,60,64],45),([53,57,60],41),([52,55,59],40),([50,53,57],38)]                 # Am F Em Dm
WIDE   = [([60,64,67,72],48),([55,59,62,67],43),([57,60,64,69],45),([53,57,60,65],41)]     # C G Am F
TENSE  = [([57,60,64],45),([56,59,64],44)]
def section(tb):
    if tb < 40: return 'gentle'
    if tb < 55: return 'night'
    if tb < 64: return 'rise'
    if tb < 86: return 'wide'
    if tb < 91: return 'tense'
    if tb < 104: return 'wide'
    if tb < 111.5: return 'calm'
    return 'final'
ARP = [0,1,2,3,2,1,2,3]
nb = int(np.ceil(DUR/BAR))
for bi in range(nb):
    tb = bi*BAR; st = section(tb)
    prog = {'gentle':GENTLE,'night':NIGHT,'rise':WIDE,'wide':WIDE,'tense':TENSE,'calm':GENTLE,'final':WIDE}[st]
    chord, bass = prog[bi % len(prog)]
    dur = min(BAR*1.02, DUR-tb)
    if st == 'final':
        add_stereo(music, tb, synth_string([60,64,67,72,76], min(BAR*3, DUR-tb), 0.8), 0.32)
        add_stereo(music, tb, synth_bass(36, 1.5), 0.25)
        for k,m in enumerate([72,76,79,84]): add_stereo(music, tb+k*0.18, synth_piano(m,1.6), 0.16, -0.3+0.2*k)
        if tb > 113: break
        continue
    # pad / strings
    if st in ('gentle','calm'):
        add_stereo(music, tb, synth_pad_chord(chord, dur, 0.3), 0.20)
    elif st == 'night':
        add_stereo(music, tb, synth_pad_chord(chord, dur, 0.12), 0.20)
    else:
        add_stereo(music, tb, synth_string(chord+[chord[0]+12], dur, 0.6 if st!='tense' else 0.4), 0.26, -0.15)
        add_stereo(music, tb, synth_string([c+12 for c in chord[:3]], dur, 0.5), 0.12, 0.25)
    # piano arpeggio (8ths)
    nstep = 8
    for k in range(nstep):
        if st == 'night' and k % 2 == 1: continue
        if st == 'tense' and k % 2 == 1: continue
        m = chord[ARP[k] % len(chord)] + (12 if st in ('wide','rise') and k in (3,5) else 0)
        g = {'gentle':0.13,'night':0.10,'rise':0.12,'wide':0.12,'tense':0.11,'calm':0.10}[st]
        add_stereo(music, tb+k*BEAT*0.5, synth_piano(m+12 if st!='night' else m, 0.9), g, -0.35 if k%2 else 0.35)
    # bass
    if st in ('gentle','calm','night'):
        add_stereo(music, tb, synth_bass(bass, 1.0), 0.16)
        if st != 'night': add_stereo(music, tb+2*BEAT, synth_bass(bass, 0.8), 0.12)
    else:
        for s in [0,1.5,2,3]: add_stereo(music, tb+s*BEAT, synth_bass(bass, 0.5), 0.22)
    # drums
    if st == 'gentle':
        for s8 in range(8):
            if s8 % 2 == 1: add_stereo(music, tb+s8*BEAT*0.5, hc, 0.035, 0.2)
        add_stereo(music, tb, kick, 0.10)
    elif st == 'rise':
        for s8 in range(8): add_stereo(music, tb+s8*BEAT*0.5, hc, 0.03+0.006*s8, 0.15)
        add_stereo(music, tb, kick, 0.2)
    elif st in ('wide','tense'):
        for s8 in range(8):
            ht = tb+s8*BEAT*0.5
            if s8 in (0,4) or (st=='wide' and s8==5): add_stereo(music, ht, kick, 0.27)
            if s8 in (2,6): add_stereo(music, ht, rim, 0.13, -0.1)
            add_stereo(music, ht, ho if s8==7 else hc, 0.06 if s8%2 else 0.04, 0.2)
    elif st == 'calm':
        for s8 in range(8):
            if s8 % 2 == 0: add_stereo(music, tb+s8*BEAT*0.5, hc, 0.03, -0.15)
# melody in wide sections
MEL = [72,None,74,76,None,79,76,None,74,None,72,74,76,None,None,None]
for bi in range(nb):
    tb = bi*BAR
    if section(tb) == 'wide' and bi % 2 == 0 and not (86 <= tb < 92):
        for k, m in enumerate(MEL):
            if m: add_stereo(music, tb+k*BEAT*0.25*2, synth_pluck(m, 0.5), 0.10, 0.1)
fi = int(0.4*SR); music[:fi] *= np.linspace(0,1,fi)[:,None]
fo = int(3.0*SR); music[-fo:] *= (np.linspace(1,0,fo)**1.5)[:,None]
# ducking in act 3-4 middle (night) handled by gains

# ---------- SFX ----------
def S(t, sig, g=0.2, p=0.0): add_stereo(sfx, t, sig, g, p)
for x in np.arange(0.5, 3.0, 0.42): S(x, synth_step(), 0.22, 0.4)
for i in range(8):
    t0 = 1.6+i*0.75
    S(t0, synth_whoosh(0.35), 0.10, -0.5); S(t0+0.3, synth_pop(700+i*30), 0.12, -0.2)
    S(t0+1.9, synth_ping(1320, 1760), 0.09, 0.3)
S(7.5, synth_whoosh(0.6), 0.16, 0.3)
for i in range(16): S(7.6+i*0.12, synth_pop(500+(i%5)*60), 0.08, 0.3)
S(8.4, synth_whoosh(0.7), 0.16, 0.5)
for x in np.arange(8.6, 15.0, 1.6): S(x, synth_ring(1.0), 0.32, -0.4)
for i, x in enumerate([9.0,9.8,10.6,12.7,13.0,13.3,13.6]): S(x, synth_ping(1046, 1396), 0.11, -0.6 if i%2 else 0.6)
S(9.0, synth_buzz(1.4), 0.18, 0.1); S(12.7, synth_buzz(1.2), 0.18, 0.1)
S(12.0, synth_pop(900), 0.12)
S(15.1, synth_thud(), 0.25, -0.2)
for i in range(7): S(15.4+i*0.42, synth_whoosh(0.4), 0.12, -0.6+0.2*i)
S(18.3, synth_knock(), 0.35, -0.1); S(18.4, synth_splash(), 0.4, -0.1)
for x in np.arange(21.0, 23.4, 0.09): S(x, synth_tick(), 0.05, -0.4)
for x in np.arange(23.3, 24.6, 0.22): S(x, synth_knock(), 0.10, -0.4)
S(24.6, synth_thud(), 0.6, -0.3); S(24.7, synth_rustle(1.2), 0.5, -0.2); S(25.0, synth_thud(), 0.3, 0.2)
S(25.8, synth_knock(), 0.4, 0.6); S(26.05, synth_knock(), 0.4, 0.6)
S(26.2, synth_pop(520), 0.18, 0.6)
for k in range(6): S(26.4+np.pi/24+k*2*np.pi/12, synth_step(), 0.22, 0.6)
S(29.6, synth_whoosh(0.8), 0.18)
for x in np.arange(30.9, 32.2, 0.42): S(x, synth_step(), 0.2, 0.6)
S(32.9, synth_chime((72,76,79)), 0.2, 0.4)
S(37.3, synth_whoosh(0.5), 0.15, 0.3); S(38.1, synth_pop(600), 0.16, 0.1)
for x in np.arange(38.4, 39.8, 0.42): S(x, synth_step(), 0.18, 0.7)
S(40.7, synth_click(), 0.4)
S(41.2, synth_whoosh(0.4), 0.08); S(42.0, synth_rustle(0.6), 0.25, 0.2); S(42.6, synth_rustle(0.8), 0.25, -0.3)
S(46.2, synth_thud()[:int(0.2*SR)], 0.15)
S(48.2, synth_rise(1.1), 0.35, 0.3)
S(49.3, synth_whoosh(0.9), 0.2); S(50.2, synth_chime((72,76,79,84)), 0.22); S(50.4, synth_chime((79,84,88)), 0.12)
S(52.6, synth_whoosh(0.8), 0.18); S(53.3, synth_chime((76,79,84)), 0.18)
S(53.6, synth_pop(760), 0.2)
S(55.2, synth_whoosh(0.6), 0.16)
rng = np.random.default_rng(5)
x = 56.0
while x < 60.4:
    S(x, synth_click(), 0.22+rng.random()*0.08, -0.2+rng.random()*0.4); x += 0.05+rng.random()*0.07
S(60.6, synth_pop(820), 0.2); S(60.95, synth_chime((76,81,84)), 0.18)
S(61.6, synth_whoosh(0.6), 0.16)
for i in range(5): S(62.3+i*0.32, synth_pop(640+i*70), 0.18, -0.5+0.25*i)
S(62.2, synth_rise(0.9), 0.25)
S(64.6, synth_whoosh(0.4), 0.1)
for x, out in [(64.9,0),(66.0,1),(68.4,0),(69.4,1)]: S(x, synth_ping(1568, 2093) if out else synth_pop(620), 0.12 if out else 0.16, 0.2)
for i in range(7):
    tc = 72+i*0.6
    S(tc-0.3, synth_whoosh(0.3), 0.07, 0.2); S(tc+1.0, synth_coin(i), 0.5, -0.5)
S(76.6, synth_pop(700), 0.15)
x = 77.3
while x < 78.7: S(x, synth_click(), 0.16, 0.1); x += 0.08
S(78.9, synth_whoosh(0.3), 0.1); S(79.1, synth_pop(900), 0.14)
S(81.3, synth_whoosh(0.9), 0.2); S(81.6, synth_rustle(1.4), 0.3, -0.3)
for x in (82.5, 83.0, 83.6): S(x, synth_pop(700), 0.14)
S(83.0, synth_knock(), 0.12, -0.1)
S(86.6, synth_pop(560), 0.18); S(86.9, synth_ping(1046, 1318), 0.12)
S(89.4, synth_whoosh(0.8), 0.12)
S(90.9, synth_click(), 0.6); S(90.95, synth_pop(900), 0.2)
S(91.3, synth_chime((72,76,79,84)), 0.24); S(91.5, synth_chime((79,84,88)), 0.14)
S(92.0, synth_thud()[:int(0.15*SR)], 0.2)
S(95.2, synth_whoosh(0.8), 0.12)
for x in np.arange(97.5, 99.0, 0.42): S(x, synth_step(), 0.2, 0.2)
S(99.1, synth_whoosh(0.7), 0.16, 0.5)
for x in np.arange(100.4, 102.9, 0.42): S(x, synth_step(), 0.2, 0.6)
S(100.0, synth_chime((79,84)), 0.12, 0.6)
S(104.6, synth_click(), 0.35)
for k in range(6): S(105.4+k*0.1, synth_buzz(0.06), 0.12)
x = 106.5
while x < 111: S(x, synth_click(), 0.10, 0.3); x += 0.09+rng.random()*0.1
for x in (106.8, 108.4, 110.0): S(x, synth_ping(1568, 2093), 0.07, -0.4)
S(108.0, synth_coin(3), 0.25, -0.5)
S(111.5, synth_whoosh(1.0), 0.26); S(112.4, synth_chime((72,76,79,84)), 0.24); S(112.9, synth_chime((79,84,88,91)), 0.14)

mix = (music + sfx) * 2.0
pk = np.max(np.abs(mix))
if pk > 0.86: mix *= 0.86 / pk
mix = np.tanh(mix * 1.02) * 0.92
print("peak dBFS", 20*np.log10(np.max(np.abs(mix))), "rms dBFS", 20*np.log10(np.sqrt(np.mean(mix**2))))
wavfile.write('/workspace/reels-vizinho-energia/soundtrack.wav', SR, np.int16(np.clip(mix,-1,1)*32767))
print("saved")
