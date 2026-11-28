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


# ===================== Dragão: forward-drive -> warm-luminance =====================
BEAT = 0.5; BAR = 2.0
def synth_roar(dur=1.0):
    n=int(SR*dur); t=np.arange(n)/SR
    rng=np.random.default_rng(21)
    f=95-35*(t/dur)+8*np.sin(2*np.pi*7*t)
    ph=2*np.pi*np.cumsum(f)/SR
    saw=sum(np.sin(k*ph)/k for k in range(1,9))
    trem=0.75+0.25*np.sin(2*np.pi*23*t)
    noise=bandpass(rng.standard_normal(n),180,1600)
    env=np.minimum(1,t/0.08)*np.exp(-np.maximum(0,t-dur*0.55)/(dur*0.18))
    s=(np.tanh(1.8*saw)*0.6+noise*0.7)*trem*env
    return lowpass(s,2200)*0.9
def synth_ring(dur=0.9):
    n=int(SR*dur); t=np.arange(n)/SR
    am=(np.sin(2*np.pi*20*t)>0).astype(float)
    s=(np.sin(2*np.pi*700*t)+0.6*np.sin(2*np.pi*1050*t))*am*np.minimum(1,t/0.01)*np.minimum(1,(dur-t)/0.02)
    return s*0.22
def synth_splash():
    n=int(SR*0.6); t=np.arange(n)/SR; rng=np.random.default_rng(31)
    s=lowpass(rng.standard_normal(n),1400)*np.exp(-t/0.16)
    s+=np.sin(2*np.pi*(300+600*np.exp(-t/0.05))*t)*np.exp(-t/0.06)*0.3
    return s*0.6
def synth_clink(f=2400):
    n=int(SR*0.35); t=np.arange(n)/SR
    return (np.sin(2*np.pi*f*t)+0.5*np.sin(2*np.pi*f*2.76*t))*np.exp(-t/0.07)*0.3
def synth_creak(dur=1.2):
    n=int(SR*dur); t=np.arange(n)/SR
    f=140+40*np.sin(2*np.pi*1.3*t)
    s=np.sign(np.sin(2*np.pi*np.cumsum(f)/SR))*(np.sin(2*np.pi*31*t)>0.3)
    return lowpass(s,900)*np.sin(np.pi*t/dur)*0.18
def synth_swish():
    n=int(SR*0.22); t=np.arange(n)/SR; rng=np.random.default_rng(8)
    return bandpass(rng.standard_normal(n),1500,6000)*np.sin(np.pi*t/0.22)**2*0.7
def synth_snore(dur=2.0):
    n=int(SR*dur); t=np.arange(n)/SR; rng=np.random.default_rng(12)
    env=np.maximum(0,np.sin(2*np.pi*t/dur))**2
    return lowpass(rng.standard_normal(n),500)*env*0.35+np.sin(2*np.pi*80*t)*env*0.08

music=np.zeros((N,2)); sfx=np.zeros((N,2))
# Dm Bb C Am (tense) | warm: D A Bm G (major luminous)
TENSE=[([50,53,57,62],38),([46,50,53,58],34),([48,52,55,60],36),([45,48,52,57],33)]
HOPE =[([50,53,57,62],38),([46,50,53,58],34),([48,52,55,60],36),([50,54,57,62],38)]
WARM =[([50,54,57,61,66],38),([45,52,57,61,64],33),([47,54,59,62,66],35),([43,50,55,59,62],31)]
MOT_W=[66,None,69,71,69,None,66,64,66,None,69,73,71,None,69,None]
MOT_W2=[69,None,71,73,74,None,73,71,69,None,66,64,66,None,None,None]
kick=synth_kick(); rim=synth_rim(); hc=synth_hat(False); ho=synth_hat(True)
def sty(tb):
    if tb<1.0: return 'intro'
    if tb<29.9: return 'drive'
    if tb<39.9: return 'night'
    if tb<49.9: return 'drive2'
    if tb<57.9: return 'hope'
    if tb<85.9: return 'warm'
    if tb<95.9: return 'build'
    if tb<103.9: return 'warm'
    if tb<111.9: return 'nightw'
    return 'final'
for bi in range(int(DUR/BAR)):
    tb=bi*BAR; st=sty(tb)
    prog=TENSE if st in('intro','drive','drive2','night') else (HOPE if st=='hope' else WARM)
    chord,bass=prog[bi%4]
    bright={'intro':0.1,'drive':0.2,'night':0.05,'drive2':0.25,'hope':0.35,'warm':0.6,'build':0.75,'nightw':0.35,'final':0.7}[st]
    last=tb+BAR>=DUR-0.01
    add_stereo(music,tb,synth_pad_chord(chord,min(BAR*(1.6 if last else 0.99),DUR-tb),bright),{'night':0.2,'nightw':0.2}.get(st,0.24))
    if st=='final' and tb>=118: continue
    if st in('drive','drive2'):
        for k in range(8):   # driving 8th bass
            add_stereo(music,tb+k*BEAT*0.5,synth_bass(bass if k%4!=3 else bass+7,0.22),0.2)
        for k in range(8):
            ht=tb+k*BEAT*0.5
            if k in(0,4) or (st=='drive2' and k==6): add_stereo(music,ht,kick,0.26)
            if k in(2,6): add_stereo(music,ht,rim,0.12)
            add_stereo(music,ht,hc,0.05,0.2)
            add_stereo(music,ht+BEAT*0.25,hc,0.025,-0.2)
        for k,nte in enumerate([74,None,72,None,69,None,72,None,74,None,77,None,76,None,72,None]):
            if nte and (bi%2==1 or k<8): add_stereo(music,tb+k*0.125,synth_pluck(nte-12,0.25),0.07,-0.3)
    elif st=='night':
        add_stereo(music,tb,synth_bass(bass,0.9),0.12)
        for k in (0,2): add_stereo(music,tb+k*BEAT*2,synth_pluck(chord[-1]+12,0.6),0.05,0.3)
    elif st=='intro':
        add_stereo(music,tb,synth_bass(bass,0.8),0.14)
    elif st=='hope':
        for k in (0,2,3): add_stereo(music,tb+k*BEAT,synth_bass(bass,0.4),0.14)
        for k,nte in enumerate([62,None,65,None,69,None,67,None]):
            if nte: add_stereo(music,tb+k*BEAT*0.5,synth_pluck(nte+12,0.4),0.07,0.2)
    else:
        steps={'warm':[0,1.5,2,3],'build':[0,1,1.5,2,3,3.5],'nightw':[0,2],'final':[0,1.5,2,3]}[st]
        for s in steps: add_stereo(music,tb+s*BEAT,synth_bass(bass,0.36),0.2 if st!='nightw' else 0.12)
        mot=MOT_W if bi%2==0 else MOT_W2
        g={'warm':0.1,'build':0.12,'nightw':0.06,'final':0.12}[st]
        for k,nte in enumerate(mot):
            if nte: add_stereo(music,tb+k*0.125,synth_pluck(nte,0.32),g,-0.25 if k%2 else 0.25)
        for k in range(8):
            ht=tb+k*BEAT*0.5
            if st=='nightw':
                if k%2==0: add_stereo(music,ht,hc,0.03,0.1)
                continue
            if k in(0,4) or (st=='build' and k in(3,7)): add_stereo(music,ht,kick,0.24)
            if k in(2,6): add_stereo(music,ht,rim,0.11,-0.08)
            add_stereo(music,ht,ho if k==7 else hc,0.07 if k%2 else 0.04,0.2)
fi=int(0.2*SR); music[:fi]*=np.linspace(0,1,fi)[:,None]
fo=int(2.0*SR); music[-fo:]*=(np.linspace(1,0,fo)**1.5)[:,None]
# duck music under roars
def duck(t0,d,amt=0.45):
    i0=int(t0*SR); i1=min(N,int((t0+d)*SR)); music[i0:i1]*=amt
duck(2.05,1.0); duck(44.4,1.0,0.5); duck(30.2,0.3,0.7)

S=add_stereo
# hook
S(sfx,0.15,synth_ping(),0.14,0.3); S(sfx,0.45,synth_ping(1180,1570),0.12,0.4); S(sfx,0.7,synth_ping(),0.12,0.2)
S(sfx,0.3,synth_rise(0.75),0.35); S(sfx,0.95,synth_whoosh(1.0),0.3)
S(sfx,2.05,synth_roar(1.0),0.95); S(sfx,2.1,synth_ping(1320,1760),0.2,0.3); S(sfx,2.05,synth_thud(),0.4)
S(sfx,2.85,synth_whoosh(0.6),0.2)
S(sfx,3.6,synth_snore(1.8),0.6); S(sfx,5.4,synth_snore(1.8),0.6)
for x in np.arange(3.5,7.2,1.0): S(sfx,x,synth_tick(),0.06,-0.3)
S(sfx,7.25,synth_ping(),0.22,0.2)
for i in range(6): S(sfx,7.4+i*0.55,synth_whoosh(0.45),0.16,-0.5); S(sfx,8.35+i*0.55,synth_ping(1320 if i%2 else 1180,1760 if i%2 else 1570),0.1,0.2)
for i in range(18): S(sfx,7.6+i*0.1,synth_pop(900+(i%5)*60),0.05,-0.6+i*0.06)
for i in range(30): S(sfx,9.4+i*0.11,synth_pop(500+(i%7)*40),0.06,0.3)
S(sfx,11.9,synth_roar(0.7),0.55)
for i in range(4): S(sfx,12.35+i*0.8,synth_whoosh(0.35),0.2,0.2); S(sfx,12.6+i*0.8,synth_pop(640),0.18,-0.2)
for x in (12.6,13.8,15.0): S(sfx,x,synth_ring(0.9),0.5,-0.5)
for x in np.arange(7.2,30,0.5): S(sfx,x,synth_tick(),0.035,-0.3)
# boletos & coffee
S(sfx,16.2,synth_knock(),0.4,-0.4)
for i in range(6): S(sfx,16.3+i*0.18,synth_whoosh(0.3),0.1,-0.3+i*0.12)
S(sfx,17.2,synth_whoosh(0.6),0.25,0.4); S(sfx,18.0,synth_thud(),0.8); S(sfx,18.05,synth_clink(1900),0.35,0.4); S(sfx,18.2,synth_splash(),0.45,0.3)
S(sfx,19.4,synth_whoosh(0.5),0.12)
# tower
for i in range(28): S(sfx,20+i*0.13,synth_knock(),0.12+0.004*i,-0.3)
S(sfx,21.8,synth_creak(1.8),0.6,-0.3)
for i in range(10): S(sfx,23.6+i*0.07+(i%3)*0.03,synth_thud(),0.35-i*0.02,-0.5+i*0.1)
S(sfx,23.6,synth_whoosh(0.7),0.3)
# Ana
S(sfx,24.9,synth_creak(0.7),0.5,0.6)
for x in np.arange(25.8,29.6,0.5): S(sfx,x,synth_knock(),0.2,0.6)
for x in (26,27.6): S(sfx,x,synth_ring(0.8),0.35,-0.5)
S(sfx,30.2,synth_whoosh(0.7),0.2); S(sfx,30.3,synth_creak(0.5),0.3,0.6)
# ACT2 phone
S(sfx,30.9,synth_whoosh(0.5),0.18); S(sfx,31.2,synth_buzz(1.2),0.38,0.1); S(sfx,31.3,synth_ping(),0.2)
S(sfx,32.0,synth_snore(1.8),0.5); S(sfx,33.8,synth_snore(1.4),0.45)
S(sfx,35.2,synth_whoosh(0.6),0.2); S(sfx,35.3,synth_chime((69,74,77)),0.12)
S(sfx,35.5,synth_ping(1180,1570),0.2); S(sfx,35.9,synth_thud(),0.5); S(sfx,36.0,synth_alarm(2),0.25)
# ACT3 fight
S(sfx,40.3,synth_rise(1.1),0.35); S(sfx,41.5,synth_clink(3200),0.25)
for x in (42.85,43.45,44.05): S(sfx,x,synth_swish(),0.5,0.3); S(sfx,x+0.08,synth_knock(),0.25,0.4)
S(sfx,44.4,synth_roar(1.0),0.95); S(sfx,44.6,synth_whoosh(0.6),0.35); S(sfx,44.75,synth_thud(),0.6); S(sfx,45.0,synth_clink(2600),0.2,-0.4)
S(sfx,47.8,synth_snore(1.6),0.5); S(sfx,49.2,synth_snore(1.5),0.45)
# ACT4 mentor
S(sfx,50.1,synth_creak(0.5),0.35,0.6); S(sfx,50.2,synth_rise(1.0),0.4); S(sfx,51.0,synth_chime((74,78,81,86)),0.2,0.5)
for x in np.arange(50.7,52.6,0.45): S(sfx,x,synth_knock(),0.12,0.5)
S(sfx,53.6,synth_roar(1.2)*0.5,0.4)
S(sfx,53.8,synth_whoosh(0.8),0.25); S(sfx,54.6,synth_chime((69,73,76,81)),0.2)
# ACT5 typing
for i,x in enumerate(np.arange(58.9,61.9,3.0/52)): S(sfx,x,synth_tick(),0.08,(i%3-1)*0.2)
S(sfx,62.1,synth_pop(700),0.22); S(sfx,62.3,synth_whoosh(0.6),0.2)
S(sfx,62.9,synth_rise(0.9),0.45); S(sfx,63.0,synth_whoosh(1.0),0.3); S(sfx,63.8,synth_chime((74,78,81,86)),0.25)
for i in range(4): S(sfx,63.3+i*0.4,synth_pop(600+i*90),0.2,-0.4+i*0.27)
# ACT6
S(sfx,67.3,synth_whoosh(0.6),0.15); S(sfx,67.9,synth_pop(700),0.18,0.2)
for i in range(4): S(sfx,68.7+i*0.3,synth_chime((81,85,88)),0.12,-0.3+i*0.2)
S(sfx,70.0,synth_whoosh(0.5),0.15)
S(sfx,70.4,synth_pop(560),0.16,-0.5)
for i in range(6): S(sfx,71.4+i*0.5,synth_clink(2300+i*120),0.35,-0.5)
S(sfx,74.4,synth_pop(650),0.18); S(sfx,74.6,synth_chime((76,81,85)),0.14)
for x in np.arange(75.2,77.6,0.16): S(sfx,x,synth_tick(),0.05,0.3)
S(sfx,78.0,synth_whoosh(0.7),0.2,-0.4)
for i in range(12): S(sfx,78.1+i*0.12,synth_knock(),0.08,-0.4)
S(sfx,78.4,synth_splash()*0.5,0.15,0.3)
for i in range(60): S(sfx,66.4+i*(18.4/60),synth_pop(820+(i%6)*50),0.035,0.35)
S(sfx,82.0,synth_whoosh(0.8),0.2); S(sfx,82.7,synth_chime((74,78,81,86)),0.18)
# ACT7
S(sfx,87.4,synth_whoosh(0.9),0.22); S(sfx,88.3,synth_ping(),0.16)
S(sfx,88.3,synth_rise(0.8),0.25); S(sfx,89.6,synth_clink(3400),0.25,0.3)
S(sfx,90.6,synth_swish(),0.6,0.3); S(sfx,91.0,synth_thud(),0.7); S(sfx,91.02,synth_chime((74,78,81,86)),0.28); S(sfx,91.15,synth_chime((81,86,90)),0.18)
for i in range(6): S(sfx,91.05+i*0.06,synth_pop(900+i*80),0.08,-0.4+i*0.16)
S(sfx,92.5,synth_whoosh(0.4),0.15); S(sfx,92.85,synth_knock(),0.4); S(sfx,92.95,synth_chime((69,74,78)),0.15)
# ACT8
S(sfx,96.3,synth_pop(600),0.18); S(sfx,97.0,synth_whoosh(0.8),0.2); S(sfx,97.8,synth_whoosh(0.3),0.16); S(sfx,98.2,synth_pop(700),0.2)
S(sfx,98.4,synth_whoosh(0.8),0.25,-0.5); S(sfx,98.8,synth_creak(0.5),0.3,0.6)
S(sfx,98.9,synth_chime((62,66,69)),0.2); S(sfx,99.5,synth_chime((62,66,69)),0.16)
for x in np.arange(99.7,102.6,0.35): S(sfx,x,synth_knock(),0.12,0.2+(x-99.7)*0.2)
S(sfx,103.6,synth_thud()*0.6,0.3,0.6)
# ACT9
S(sfx,104.1,synth_chime((74,78,81)),0.12); S(sfx,105.0,synth_whoosh(0.4),0.14); S(sfx,105.35,synth_knock(),0.3); S(sfx,105.45,synth_chime((69,74,78,81)),0.16)
for x in np.arange(106,111.5,0.21): S(sfx,x,synth_tick(),0.035,0.2)
for x in (107.0,108.6,110.2): S(sfx,x,synth_pop(700),0.1,-0.4)
# CTA
S(sfx,111.9,synth_whoosh(0.8),0.25); S(sfx,112.4,synth_rise(1.2),0.4); S(sfx,113.5,synth_chime((74,78,81,86)),0.26); S(sfx,113.7,synth_chime((81,86,90)),0.16)
S(sfx,114.2,synth_pop(640),0.15)

mix_=(music+sfx)*2.0
pk=np.max(np.abs(mix_))
if pk>0.9: mix_*=0.9/pk
mix_=np.tanh(mix_*1.05)*0.92
print("peak dBFS",20*np.log10(np.max(np.abs(mix_))),"rms dBFS",20*np.log10(np.sqrt(np.mean(mix_**2))))
wavfile.write('/workspace/reels-dragao-caixa-entrada/soundtrack.wav',SR,np.int16(np.clip(mix_,-1,1)*32767))
print("saved")
