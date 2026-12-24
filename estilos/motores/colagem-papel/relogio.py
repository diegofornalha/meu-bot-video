# Relógio de dois tempos da minutagem (copie para a pasta do motor, ao lado do relogio.js, que faz a mesma conta para o desenho).
# O mix.py é escrito no TEMPO-BASE (as durações padrão). A minutagem do roteiro (`roteiro.tempos[cena]`, segundos) só entorta o
# relógio por cena. Use R(tb) para saber em que segundo real cai um som marcado no tempo-base, B(tr) para avaliar um ganho que
# segue as cenas (tr = np.arange(N) / SR), e `dur` para o tamanho do arquivo.
#   rel = relogio(cenas, RT.get('tempos'))       cenas: [(id, d)] só as LIGADAS, na ordem, com a duração-base
#   N = int(round(SR * rel.dur)); o = int(SR * rel.R(T0[cena] + dt)); rel.grava_marcas(pasta_out, {nome: tempo_base})
import json, os
import numpy as np

class relogio:
    def __init__(self, cenas, tempos=None):
        tempos = tempos if isinstance(tempos, dict) else {}
        self.KB, self.KR = [0.0], [0.0]
        for k, d in cenas:
            if not d > 0: continue
            v = tempos.get(k)
            v = float(v) if isinstance(v, (int, float)) and not isinstance(v, bool) and v > 0 else d
            self.KB.append(self.KB[-1] + d); self.KR.append(self.KR[-1] + v)
        self.dur, self.base = self.KR[-1], self.KB[-1]
    def R(self, tb):
        r = np.interp(tb, self.KB, self.KR)
        return float(r) if np.ndim(r) == 0 else r
    def B(self, tr):
        r = np.interp(tr, self.KR, self.KB)
        return float(r) if np.ndim(r) == 0 else r
    def grava_marcas(self, pasta, marcas):
        os.makedirs(pasta, exist_ok=True)
        json.dump({k: round(self.R(v), 4) for k, v in marcas.items()}, open(os.path.join(pasta, 'marcas.json'), 'w'))
