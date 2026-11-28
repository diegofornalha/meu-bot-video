import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, filtfilt, lfilter

SR = 48000
DUR = 120.0
N = int(SR * DUR)
BEAT = 0.5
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


def synth_ring(dur=1.0):
    n=int(SR*dur); t=np.arange(n)/SR
    am=((t%0.5)<0.38).astype(float)
    s=(np.sin(2*np.pi*480*t)+np.sin(2*np.pi*620*t))*0.5*(0.6+0.4*np.sign(np.sin(2*np.pi*20*t)))
    return lowpass(s*am,3000)*0.35
def synth_tock():
    n=int(SR*0.04); t=np.arange(n)/SR
    return np.sin(2*np.pi*1500*t)*np.exp(-t/0.006)*0.5
def synth_splash():
    n=int(SR*0.7); t=np.arange(n)/SR; rng=np.random.default_rng(21)
    s=bandpass(rng.standard_normal(n),300,2500)*np.exp(-t/0.12)
    s+=np.sin(2*np.pi*np.cumsum(500*np.exp(-t/0.05)+180)/SR)*np.exp(-t/0.06)*0.6
    return s*0.6
def synth_step():
    n=int(SR*0.09); t=np.arange(n)/SR; rng=np.random.default_rng(31)
    return (lowpass(rng.standard_normal(n),900)*np.exp(-t/0.02)+np.sin(2*np.pi*110*t)*np.exp(-t/0.03))*0.5
def synth_key(seedv):
    n=int(SR*0.03); t=np.arange(n)/SR; rng=np.random.default_rng(seedv)
    return bandpass(rng.standard_normal(n),1800,6000)*np.exp(-t/0.005)*0.5
def synth_scribble(dur=0.25):
    n=int(SR*dur); t=np.arange(n)/SR; rng=np.random.default_rng(41)
    return bandpass(rng.standard_normal(n),2500,7000)*(0.5+0.5*np.sin(2*np.pi*14*t))*np.sin(np.pi*t/dur)*0.4
def synth_sad():
    out=[]
    for i,m in enumerate([67,66,65,63]):
        d=0.28 if i<3 else 0.7; n=int(SR*d); t=np.arange(n)/SR; f=midi_to_hz(m-12)
        out.append(lowpass(np.tanh(2*np.sin(2*np.pi*f*t))*np.exp(-t/(0.5 if i==3 else 0.2)),1400)*0.35)
    return np.concatenate(out)
def synth_rattle(dur):
    n=int(SR*dur); t=np.arange(n)/SR; rng=np.random.default_rng(51)
    s=lowpass(rng.standard_normal(n),500)*0.5*(0.6+0.4*np.sin(2*np.pi*7*t))
    return s*np.minimum(1,t/0.2)*np.minimum(1,(dur-t)/0.3)*0.5

music=np.zeros((N,2)); sfx=np.zeros((N,2))
PROG_TENSE=[([57,60,64,67],45),([53,57,60,64],41),([50,53,57,60],38),([52,56,59,64],40)]   # Am F Dm E
PROG_UP=[([60,64,67,72],48),([57,60,64,69],45),([53,57,60,65],41),([55,59,62,67],43)]     # C Am F G
MOT_UP_A=[72,None,76,79,77,None,76,74,72,None,74,76,79,None,76,None]
MOT_UP_B=[76,None,77,79,81,None,79,76,74,None,76,72,74,None,72,None]
MOT_T=[69,None,None,None,68,None,None,None,64,None,None,None,65,None,None,None]
kick=synth_kick(); rim=synth_rim(); hc=synth_hat(False); ho=synth_hat(True)
def style_at(tb):
    if tb<6: return 'hook'
    if tb<27: return 'tense'
    if tb<37: return 'night'
    if tb<50: return 'tense'
    if tb<58: return 'hope'
    if tb<68: return 'build'
    if tb<72: return 'up'
    if tb<80: return 'warm'
    if tb<105: return 'up'
    if tb<114: return 'warm'
    return 'final'
nb=int(np.ceil(DUR/BAR))
for bi in range(nb):
    tb=bi*BAR; st=style_at(tb)
    prog=PROG_TENSE if st in ('hook','tense','night') else PROG_UP
    chord,bass=prog[bi%4]
    bright={'hook':0.1,'tense':0.15,'night':0.05,'hope':0.4,'build':0.6,'up':0.75,'warm':0.45,'final':0.7}[st]
    pad=synth_pad_chord(chord,min(BAR*0.98,DUR-tb),bright)
    add_stereo(music,tb,pad,{'night':0.16,'hook':0.2}.get(st,0.24))
    if st=='final' and tb>=118:
        add_stereo(music,tb,synth_pad_chord([60,64,67,72,76],min(2.0,DUR-tb),0.6),0.24); continue
    steps={'hook':[0,2],'tense':[0,1.5,2,3.5],'night':[0],'hope':[0,2],'build':[0,1,2,3],'up':[0,1.5,2,3],'warm':[0,2,3],'final':[0,1.5,2,3]}[st]
    for s in steps: add_stereo(music,tb+s*BEAT,synth_bass(bass,0.36),0.13 if st in ('night','hope','hook') else 0.2)
    if st in ('tense','hook'):
        for k,nte in enumerate(MOT_T):
            if nte: add_stereo(music,tb+k*BEAT*0.25,synth_pluck(nte-12,0.5),0.09,-0.2)
    elif st in ('up','warm','final','build') or (st=='hope' and tb>=52):
        mot=MOT_UP_A if bi%2==0 else MOT_UP_B
        g={'hope':0.07,'build':0.08,'up':0.12,'warm':0.08,'final':0.12}[st]
        for k,nte in enumerate(mot):
            if nte and not (st=='warm' and k%4==2) and not (st=='build' and k%2==1):
                add_stereo(music,tb+k*BEAT*0.25,synth_pluck(nte,0.32),g,-0.25 if k%2==0 else 0.25)
    for s8 in range(8):
        ht=tb+s8*BEAT*0.5
        if st in ('hook','tense'):
            # tick-tock clock pulse
            add_stereo(music,ht,synth_tick() if s8%2==0 else synth_tock(),0.11,0.25 if s8%2 else -0.25)
            if s8 in (0,4): add_stereo(music,ht,kick,0.18)
        elif st=='night':
            if s8%4==0: add_stereo(music,ht,synth_tock(),0.04)
        elif st=='hope':
            if s8%2==0: add_stereo(music,ht,hc,0.045,-0.12)
        elif st=='warm':
            if s8%2==0: add_stereo(music,ht,hc,0.045,-0.12)
            if s8 in (0,4): add_stereo(music,ht,kick,0.15)
        else:
            if s8 in (0,4) or (st=='build' and s8 in (2,6)): add_stereo(music,ht,kick,0.25)
            if s8 in (2,6) and st!='build': add_stereo(music,ht,rim,0.13,-0.08)
            add_stereo(music,ht,ho if s8==7 else hc,0.08 if s8%2 else 0.045,0.2)
fi=int(0.2*SR); music[:fi]*=np.linspace(0,1,fi)[:,None]
fo=int(2.0*SR); music[-fo:]*=(np.linspace(1,0,fo)**1.5)[:,None]
CLICK=68.0
env=np.ones(N); tt=np.arange(N)/SR
m=(tt>=67.2)&(tt<CLICK); env[m]=1-0.85*((tt[m]-67.2)/(CLICK-67.2))
music*=env[:,None]
S=lambda t,sig,g=0.2,p=0.0: add_stereo(sfx,t,sig,g,p)
# hook
for x in np.arange(0.0,1.7,0.09): S(x,synth_tick(),0.12,0.1)
S(1.7,synth_thud(),0.3); S(2.0,synth_whoosh(0.8),0.25); S(2.9,synth_pop(500),0.18)
S(3.0,synth_rattle(3.2),0.35)
for x in np.arange(3.0,6.0,0.21): S(x,synth_step(),0.18,0.2)
for x in (0.5,2.3,4.1,5.5): S(x,synth_ping(1320,1760),0.08,0.6)
# dor
S(6.0,synth_ring(1.0),0.4,-0.5); S(7.0,synth_knock(),0.25,-0.5); S(8.8,synth_knock(),0.3,-0.5)
for a,b in ((9.0,9.8),(11.8,12.6),(14.2,15.0),(19.4,20.2)):
    for x in np.arange(a,b,0.13): S(x,synth_step(),0.22)
rng=np.random.default_rng(5)
for x in np.arange(9.8,11.8,0.075): S(x+rng.random()*0.02,synth_key(int(x*100)),0.14,0.1)
for x in (12.8,13.2,13.6,14.0): S(x,synth_thud()[:int(0.12*SR)],0.2,0.4)
for x in (15.2,15.8,16.4,17.0,17.6): S(x,synth_whoosh(0.5),0.2,-0.4)
for x in (16.8,17.4,18.0,19.2): S(x,synth_knock()[:int(0.06*SR)],0.12,0.3)
S(18.6,synth_splash(),0.5,0.2); S(18.6,synth_pop(900),0.2)
S(19.6,synth_ring(0.8),0.4,-0.5); S(20.4,synth_knock(),0.25,-0.5)
S(21.0,synth_knock(),0.3,0.6); S(21.2,synth_knock(),0.3,0.6)
S(21.5,synth_rise(4.0),0.35,0.5)
for x in (22.5,23.5,24.5,25.3): S(x,synth_pop(400+x*10),0.12,0.5)
S(26.4,synth_thud(),0.35,0.6)
# night
for x in (27.5,30.0,32.5,35.0): S(x,lowpass(np.random.default_rng(int(x)).standard_normal(int(SR*1.0)),400)*np.sin(np.pi*np.arange(int(SR*1.0))/(SR*1.0))*0.15,0.6,-0.3)
S(28.5,synth_buzz(0.8),0.3,-0.6); S(28.9,synth_ping(1180,1570),0.12,-0.6)
# recusa
S(37.4,synth_chime((76,79,84)),0.08); S(38.9,synth_ping(1180,1570),0.14,-0.5); S(39.3,synth_sad(),0.45)
S(42.2,synth_whoosh(0.5),0.12); S(43.0,synth_chime((79,84,88)),0.14,0.4)
for x in (45.5,45.9,46.3): S(x,synth_pop(300),0.12,-0.3)
for x in np.arange(46.9,48.1,0.3): S(x,synth_step(),0.2,-0.4)
S(48.0,synth_rattle(7.0),0.35,-0.4)
for x in np.arange(48.0,53.5,0.21): S(x,synth_step(),0.15,-0.3)
for x in (53.7,54.0,54.4,54.9,55.4): S(x,synth_step(),0.14,-0.3)
# mentor
S(50.0,synth_knock(),0.2,0.6)
for x in np.arange(50.2,51.8,0.3): S(x,synth_step(),0.18,0.5)
S(52.5,synth_whoosh(0.4),0.15); S(52.7,synth_chime((72,76,79,84)),0.2)
# travessia
for x in np.arange(57.9,59.6,0.3): S(x,synth_step(),0.18)
for x in np.arange(60.0,64.6,0.065): S(x+rng.random()*0.015,synth_key(int(x*1000)),0.16)
S(65.0,synth_pop(700),0.25); S(65.05,synth_whoosh(0.4),0.2)
S(65.5,synth_thud(),0.4); S(65.6,synth_chime((79,84,88)),0.22)
for i in range(4): S(66.6+i*0.22,synth_pop(600+i*120),0.2,-0.4+i*0.27)
S(67.0,synth_rise(1.0),0.5)
n=int(SR*0.05); t5=np.arange(n)/SR; r2=np.random.default_rng(11)
clk=(bandpass(r2.standard_normal(n),2500,9000)*np.exp(-t5/0.004)+np.sin(2*np.pi*1800*t5)*np.exp(-t5/0.006))*0.9
S(CLICK-0.02,clk,0.8)
n=int(SR*1.0); t9=np.arange(n)/SR
S(CLICK,np.sin(2*np.pi*np.cumsum(38+90*np.exp(-t9/0.08))/SR)*np.exp(-t9/0.35),0.85)
S(CLICK,bandpass(r2.standard_normal(int(SR*0.6)),800,6000)*np.exp(-np.arange(int(SR*0.6))/SR/0.12),0.35)
S(CLICK,synth_whoosh(0.9),0.35); S(CLICK+0.05,synth_chime((72,76,79,84)),0.3); S(CLICK+0.3,synth_chime((79,84,88,91)),0.22)
for i in range(8): S(CLICK+0.1+i*0.06,synth_pop(700+i*90),0.1,-0.7+i*0.2)
# provas night
S(72.9,synth_ping(1320,1760),0.12,-0.3)
for x in np.arange(73.5,74.5,0.12): S(x,synth_pop(1200),0.04)
S(74.6,synth_pop(650),0.2); S(76.1,synth_ping(1320,1760),0.12,-0.3)
for x in np.arange(76.7,77.5,0.12): S(x,synth_pop(1200),0.04)
S(77.6,synth_pop(650),0.2); S(77.8,synth_chime((76,79,84)),0.18)
# provas day
S(81.0,synth_pop(620),0.2)
for x in np.arange(81.7,82.6,0.12): S(x,synth_pop(1200),0.04)
S(82.7,synth_pop(680),0.2); S(82.9,synth_whoosh(0.5),0.15); S(84.0,synth_knock()[:int(0.08*SR)],0.2); S(84.3,synth_chime((76,79,84)),0.18)
for x in np.arange(87.6,90.0,0.3): S(x,synth_scribble(0.25),0.25,0.4)
S(90.3,synth_chime((79,84,88)),0.2)
# provação
S(94.6,synth_ping(1320,1760),0.13,-0.3)
for x in np.arange(95.2,95.9,0.12): S(x,synth_pop(1200),0.04)
S(95.95,synth_pop(320),0.25)
for i in range(4): S(96.1+i*0.18,synth_chime((88,91)),0.16,0.3)
S(96.8,synth_knock()[:int(0.06*SR)],0.15)
S(98.6,synth_whoosh(0.4),0.14); S(98.75,synth_pop(560),0.16)
S(101.3,clk,0.6); S(101.32,synth_chime((72,76,79,84)),0.3); S(101.6,synth_chime((79,84,88,91)),0.2)
for i in range(6): S(101.5+i*0.09,synth_pop(800+i*80),0.1,-0.5+i*0.2)
# recompensa
for x in np.arange(105.0,106.6,0.25): S(x,synth_tick() if int(x*4)%2==0 else synth_tock(),0.12)
S(106.6,synth_whoosh(0.9),0.25); S(106.8,synth_chime((72,76,79,84,88)),0.22)
for x in np.arange(107.5,110.5,0.3): S(x,synth_step(),0.14,0.4)
# retorno
S(111.0,synth_ping(1320,1760),0.08,-0.4)
for x in np.arange(111.6,112.4,0.12): S(x,synth_pop(1200),0.03)
S(112.5,synth_pop(650),0.14); S(112.7,synth_chime((76,79,84)),0.12)
# final
S(114.5,synth_whoosh(0.8),0.25); S(114.9,synth_chime((72,76,79,84)),0.25); S(115.5,synth_chime((84,88,91)),0.15)
mix=(music+sfx)
rms=np.sqrt(np.mean(mix**2)); g=10**((-17.5-20*np.log10(rms))/20)
mix=np.tanh(mix*g*1.1)/1.1*0.97
print("peak dBFS",20*np.log10(np.max(np.abs(mix))),"rms dBFS",20*np.log10(np.sqrt(np.mean(mix**2))))
wavfile.write('/workspace/reels-contra-relogio/soundtrack.wav',SR,np.int16(np.clip(mix,-1,1)*32767))
print("saved")
