// Relógio de dois tempos da minutagem (copie para a pasta do motor, ao lado do relogio.py, que faz a mesma conta para o som).
// O motor é escrito inteiro no TEMPO-BASE (as durações padrão). A minutagem do roteiro (`roteiro.tempos[cena]`, segundos) só
// entorta o relógio: cada cena ligada corre mais devagar ou mais depressa por igual. Como desenho e som passam pelo mesmo
// relógio, o que acontece na imagem e o som que o acompanha esticam juntos.
//   const rel = relogio(cenas, RT.tempos)        cenas: [{ id, d }] só as LIGADAS, na ordem, com a duração-base
//   window.DUR = rel.dur; window.render = t => frame(rel.paraBase(t)); window.MARCAS = rel.marcas({ nome: tempoBase })
export function relogio(cenas, tempos) {
  const KB = [0], KR = [0];
  for (const c of cenas) { if (!(c.d > 0)) continue; const v = Number((tempos || {})[c.id]); KB.push(KB[KB.length - 1] + c.d); KR.push(KR[KR.length - 1] + (Number.isFinite(v) && v > 0 ? v : c.d)); }
  const interp = (x, X, Y) => { const n = X.length - 1; let i = 0; while (i + 1 < n && X[i + 1] <= x) i++; return Y[i] + (x - X[i]) * (Y[i + 1] - Y[i]) / (X[i + 1] - X[i]); };
  const paraBase = t => interp(Math.min(Math.max(+t || 0, 0), KR[KR.length - 1]), KR, KB);
  const paraReal = tb => interp(Math.min(Math.max(+tb || 0, 0), KB[KB.length - 1]), KB, KR);
  return { dur: KR[KR.length - 1], base: KB[KB.length - 1], paraBase, paraReal,
    marcas: m => Object.fromEntries(Object.entries(m).filter(([, v]) => Number.isFinite(v)).map(([k, v]) => [k, Math.round(paraReal(v) * 1e4) / 1e4])) };
}
