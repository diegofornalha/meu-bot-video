"""Som do motor: copia a trilha procedural pronta (trilha.flac, 48 kHz estéreo, 120 s) para out/mix.wav.

Só usa numpy e soundfile (contrato). A trilha foi gerada por audio_procedural.py, que precisa de scipy
(não está no .venv); para refazer: pip install scipy no .venv, rode audio_procedural.py e converta
trilha-gerada.wav para trilha.flac. As músicas do roteiro (musica.dor / musica.virada) não são usadas:
a música procedural é parte da identidade deste estilo e já está sincronizada com a cena.
"""
import os
import numpy as np
import soundfile as sf

AQUI = os.path.dirname(os.path.abspath(__file__))
SR, DUR = 48000, 120.0
x, sr = sf.read(os.path.join(AQUI, 'trilha.flac'), dtype='float32', always_2d=True)
if sr != SR:
    raise SystemExit(f'trilha.flac com {sr} Hz; esperado {SR}')
if x.shape[1] == 1:
    x = np.repeat(x, 2, axis=1)
n = int(SR * DUR)
x = x[:n] if len(x) >= n else np.vstack([x, np.zeros((n - len(x), 2), dtype='float32')])
os.makedirs(os.path.join(AQUI, 'out'), exist_ok=True)
sf.write(os.path.join(AQUI, 'out', 'mix.wav'), x, SR, subtype='PCM_16')
print('out/mix.wav', f'{len(x) / SR:.1f}s')
