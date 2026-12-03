// Minutagem: quantos segundos cada cena dura, para a tela, a etapa de Áudio e a conferência dos motores.
// O motor declara as cenas no estilo.json (campo `minutagem`: { passo, minimoOpcionais, cenas: [{ id, rotulo, parte, d, min, max, opcional }] },
// na ordem do filme) e lê `roteiro.tempos[id]` por cima da duração padrão `d`. A regra de empacotar é a de todos os motores:
// cenas ligadas, na ordem, somando as durações. Sem o campo `minutagem`, o motor é só leitura (não há o que editar).
const num = v => (typeof v === 'number' && Number.isFinite(v) ? v : null);
const arred = (v, passo) => Math.round(Math.round(v / passo) * passo * 1000) / 1000;

/** O campo `minutagem` do estilo.json, conferido; null se o motor não declara (ou declara errado). */
export function lerMinutagem(estilo) {
  const m = estilo?.minutagem;
  if (!m || !Array.isArray(m.cenas) || !m.cenas.length) return null;
  const passo = num(m.passo) > 0 ? m.passo : 0.1, vistos = new Set(), cenas = [];
  for (const c of m.cenas) {
    const d = num(c?.d);
    if (typeof c?.id !== 'string' || !/^[A-Za-z][\w-]{0,40}$/.test(c.id) || vistos.has(c.id) || !(d > 0)) return null;
    vistos.add(c.id);
    const min = num(c.min) > 0 ? Math.min(c.min, d) : d, max = num(c.max) > 0 ? Math.max(c.max, d) : d;
    cenas.push({ id: c.id, rotulo: String(c.rotulo || c.id).slice(0, 80), parte: String(c.parte || '').slice(0, 20), d, min, max, opcional: c.opcional === true });
  }
  return { passo, minimoOpcionais: Math.max(0, Math.floor(num(m.minimoOpcionais) || 0)), cenas };
}

/** Quais opcionais ficam ligadas: o que o roteiro pede e, se faltar para o mínimo do motor, as primeiras desligadas voltam (na ordem). */
export function cenasLigadas(mt, cenasDoRoteiro) {
  const lig = Object.fromEntries(mt.cenas.map(c => [c.id, !c.opcional || !(cenasDoRoteiro && cenasDoRoteiro[c.id] === false)]));
  let n = mt.cenas.filter(c => c.opcional && lig[c.id]).length;
  for (const c of mt.cenas) { if (n >= mt.minimoOpcionais) break; if (c.opcional && !lig[c.id]) { lig[c.id] = true; n++; } }
  return lig;
}

/** `tempos` do roteiro limpo: só cenas conhecidas, no passo do motor, dentro de min/max, e só o que difere do padrão. */
export function normalizaTempos(mt, tempos) {
  const o = {};
  if (!mt || !tempos || typeof tempos !== 'object') return o;
  for (const c of mt.cenas) {
    const v = num(Number(tempos[c.id])); if (v === null || tempos[c.id] === null || tempos[c.id] === '') continue;
    const d = Math.min(c.max, Math.max(c.min, arred(v, mt.passo)));
    if (Math.abs(d - c.d) > 1e-6) o[c.id] = d;
  }
  return o;
}

/** A linha do tempo deste roteiro: cada cena com `ligada`, `dur` e `ini` (segundos), e o `total`. */
export function minutagemDe(mt, roteiro) {
  if (!mt) return null;
  const lig = cenasLigadas(mt, roteiro?.cenas), tp = normalizaTempos(mt, roteiro?.tempos);
  let acc = 0;
  const cenas = mt.cenas.map(c => { const dur = tp[c.id] ?? c.d, ligada = lig[c.id], ini = acc; if (ligada) acc += dur; return { ...c, ligada, dur, ini: Math.round(ini * 1000) / 1000 }; });
  return { passo: mt.passo, minimoOpcionais: mt.minimoOpcionais, cenas, total: Math.round(acc * 1000) / 1000 };
}

/** `tempos` que aproximam o total do alvo: estica ou encolhe as cenas ligadas na mesma proporção, cada uma dentro do seu limite. */
export function ajustarAoAlvo(mt, roteiro, alvo) {
  if (!mt || !(alvo > 0)) return {};
  const lig = cenasLigadas(mt, roteiro?.cenas), on = mt.cenas.filter(c => lig[c.id]);
  const dur = Object.fromEntries(on.map(c => [c.id, c.d])), presa = new Set();
  for (let volta = 0; volta < 8; volta++) {
    const livres = on.filter(c => !presa.has(c.id)); if (!livres.length) break;
    const fixo = on.filter(c => presa.has(c.id)).reduce((s, c) => s + dur[c.id], 0), base = livres.reduce((s, c) => s + c.d, 0);
    const k = (alvo - fixo) / base; let prendeu = false;
    for (const c of livres) { const v = c.d * k; if (v < c.min) { dur[c.id] = c.min; presa.add(c.id); prendeu = true; } else if (v > c.max) { dur[c.id] = c.max; presa.add(c.id); prendeu = true; } else dur[c.id] = v; }
    if (!prendeu) break;
  }
  return normalizaTempos(mt, { ...(roteiro?.tempos || {}), ...dur });
}
