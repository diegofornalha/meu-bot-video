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

music = np.zeros((N, 2), dtype=np.float64)
sfx = np.zeros((N, 2), dtype=np.float64)

# Chord progressions per 4-bar section (4 chords per 7.5s section)
# Key: A major / F# minor
PROG_INTRO = [
    ([54, 61, 64, 69], 42),  # F#m7
    ([50, 57, 61, 66], 38),  # Dmaj7
    ([47, 54, 57, 62], 35),  # Bm7
    ([49, 56, 59, 64], 37),  # C#m7
]
PROG_UPBEAT = [
    ([57, 61, 64, 69], 45),  # Aadd9
    ([56, 59, 64, 68], 44),  # E/G#
    ([54, 57, 61, 64], 42),  # F#m7
    ([50, 57, 61, 66], 38),  # Dmaj7
]
PROG_CALM = [
    ([50, 57, 61, 66], 38),  # Dmaj7
    ([52, 56, 59, 64], 40),  # E6
    ([54, 61, 64, 69], 42),  # F#m9
    ([57, 61, 64, 69], 45),  # Aadd9
]

# Motif note offsets inside A major pentatonic [A4=69, B4=71, C#5=73, E5=76, F#5=78, A5=81]
MOTIF_A = [73, None, 76, 73, 71, None, 69, 71, 73, None, 76, 78, 76, None, 73, None]
MOTIF_B = [76, None, 78, 81, 76, None, 73, 71, 73, None, 76, 73, 69, None, 71, None]

kick_wav = synth_kick()
rim_wav = synth_rim()
hat_c = synth_hat(False)
hat_o = synth_hat(True)

for sec in range(16):
    sec_t = sec * SECTION
    is_intro = sec < 3
    is_calm = sec in (12, 13)
    is_finale = sec == 15

    prog = PROG_INTRO if is_intro else (PROG_CALM if is_calm else PROG_UPBEAT)
    bright = 0.25 if is_intro else (0.35 if is_calm else 0.72)

    for b in range(4):
        bar_t = sec_t + b * BAR
        chord, bass_m = prog[b]

        # Pad chord every bar (final bar holds smoothly)
        chord_dur = BAR * (1.8 if (is_finale and b == 3) else 0.98)
        pad = synth_pad_chord(chord, min(chord_dur, DUR - bar_t), bright=bright)
        pad_gain = 0.24 if is_intro else (0.28 if is_calm else 0.25)
        add_stereo(music, bar_t, pad, gain=pad_gain, pan=0.0)

        if is_finale and b == 3:
            # Final warm tonic bloom on bar 4 of section 15
            final_pad = synth_pad_chord([57, 64, 69, 73, 76], min(2.2, DUR - bar_t), bright=0.6)
            add_stereo(music, bar_t, final_pad, gain=0.22, pan=0.0)
            continue

        # Bass pattern (8th/quarter bounce)
        if not is_intro:
            bass_steps = [0.0, 1.5, 2.0, 3.0] if not is_calm else [0.0, 2.0]
            for bs in bass_steps:
                bt = bar_t + bs * BEAT
                b_sig = synth_bass(bass_m, 0.36)
                add_stereo(music, bt, b_sig, gain=0.24 if not is_calm else 0.17, pan=0.0)
        else:
            # Intro subtle root pulse on beat 1 & 3
            for bs in [0.0, 2.0]:
                add_stereo(music, bar_t + bs * BEAT, synth_bass(bass_m, 0.32), gain=0.14, pan=0.0)

        # Melodic pluck motif (16th grid)
        if sec >= 1 and not is_calm:
            motif = MOTIF_A if b % 2 == 0 else MOTIF_B
            for step, note in enumerate(motif):
                if note is not None:
                    pt = bar_t + step * (BEAT * 0.5) * 0.5  # wait: 16 steps over 4 beats = 0.25 beat each!
                    pt = bar_t + step * (BEAT * 0.25)
                    p_sig = synth_pluck(note, 0.32)
                    pan = -0.25 if step % 2 == 0 else 0.25
                    g = 0.10 if is_intro else 0.13
                    add_stereo(music, pt, p_sig, gain=g, pan=pan)

        # Light percussion
        for step in range(8):  # 8th notes per bar
            ht = bar_t + step * (BEAT * 0.5)
            if is_intro:
                if step % 2 == 1:
                    add_stereo(music, ht, hat_c, gain=0.055, pan=0.18)
            elif is_calm:
                if step % 2 == 0:
                    add_stereo(music, ht, hat_c, gain=0.05, pan=-0.12)
            else:
                # Upbeat clean groove
                if step in (0, 4):
                    add_stereo(music, ht, kick_wav, gain=0.26, pan=0.0)
                if step in (2, 6):
                    add_stereo(music, ht, rim_wav, gain=0.13, pan=-0.08)
                add_stereo(music, ht, hat_o if step == 7 else hat_c, gain=0.085 if step % 2 == 1 else 0.045, pan=0.2)

# Smooth master music fade in (0.4s) & fade out (117.6s -> 120.0s)
fade_in = int(0.4 * SR)
music[:fade_in] *= np.linspace(0, 1, fade_in)[:, None]
fade_out = int(2.4 * SR)
music[-fade_out:] *= (np.linspace(1, 0, fade_out) ** 1.6)[:, None]

# ==================== SYNCED SOUND EFFECTS ====================
# 1. Morph whooshes at every 7.5s transition (centered ~0.4s before beat boundary)
for sec in range(1, 16):
    wt = sec * SECTION - 0.55
    is_major_wipe = sec in (3, 12)
    w_sig = synth_whoosh(0.68 if is_major_wipe else 0.48)
    add_stereo(sfx, wt, w_sig, gain=0.22 if is_major_wipe else 0.14, pan=0.0)

# 2. Tactile pops & positive chimes synced to animation reveals
POP_TIMES = [
    (0.85, 580, -0.1), (2.1, 740, 0.2),                     # Dev 1: stack & clock
    (7.6, 560, -0.3), (8.3, 620, 0.3), (9.0, 680, 0.25), (9.7, 740, -0.25),  # Dev 2: 4 tokens
    (15.6, 480, -0.1), (16.4, 520, 0.1),                    # Dev 3: bottleneck blocks
    (31.2, 640, -0.25), (33.0, 720, -0.15),                 # Dev 5: message + doc enter
    (52.8, 760, 0.0),                                       # Dev 8: amber pin extraction
    (68.2, 660, 0.0), (70.1, 760, 0.1),                     # Dev 10: typing -> reply lines
    (83.2, 600, -0.3), (83.9, 660, 0.3), (84.6, 720, 0.3), (85.3, 780, -0.3), # Dev 12: 4 loop nodes
    (91.1, 660, -0.25), (91.9, 720, 0.0), (92.6, 780, 0.25), # Dev 13: 3 aligned blocks
    (105.9, 640, -0.2), (106.8, 700, 0.2), (107.7, 760, -0.2), (108.6, 820, 0.2), # Dev 15: 4 pillars
]
for pt, freq, pan in POP_TIMES:
    add_stereo(sfx, pt, synth_pop(freq), gain=0.14, pan=pan)

CHIME_TIMES = [
    (22.9, (69, 73, 76, 81)),   # Dev 4: meu-bot reveal
    (40.1, (73, 76, 81)),       # Dev 6: 3-track triage split
    (47.8, (76, 81, 85)),       # Dev 7: document summary highlights
    (63.4, (73, 76, 81)),       # Dev 9: calendar checkmark lock-in
    (79.1, (76, 81, 85)),       # Dev 11: client reply emerald check
    (113.0, (69, 73, 76, 81)),  # Dev 16: CTA finale bloom
]
for ct, notes in CHIME_TIMES:
    add_stereo(sfx, ct, synth_chime(notes), gain=0.16, pan=0.0)

# Mix Music + SFX with gentle headroom & soft limiter (no clipping!)
mix = (music + sfx) * 2.2
peak = np.max(np.abs(mix))
if peak > 0.86:
    mix = mix * (0.86 / peak)

# Gentle warm saturation ceiling well below 0 dBFS
mix = np.tanh(mix * 1.02) * 0.92
final_peak = np.max(np.abs(mix))
rms_db = 20 * np.log10(np.sqrt(np.mean(mix ** 2)) + 1e-12)
peak_db = 20 * np.log10(final_peak + 1e-12)
print(f"Synthesized 120s audio: Peak={peak_db:.2f} dBFS, RMS={rms_db:.2f} dBFS, Clipped={(final_peak >= 1.0)}")

pcm = np.int16(np.clip(mix, -1.0, 1.0) * 32767)
wavfile.write('/workspace/reels-grokbot-advogados/soundtrack.wav', SR, pcm)
print("Saved /workspace/reels-grokbot-advogados/soundtrack.wav")
