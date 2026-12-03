// Narração opcional do vídeo. O roteiro leva `falas: { <cena>: "texto" }` e `voz: { ligada, provedor, voz, velocidade }`.
// A fala é gerada ANTES do som: a duração medida de cada uma entra na minutagem (a cena nunca dura menos que a fala dela) e só
// então o motor faz desenho e som. A voz é posta por cima do mix do motor em pagina/voz_mix.py, com a trilha abaixando.
// Provedor é plugável: cada um diz se está pronto neste Mac e transforma linhas em arquivos .wav. Hoje só o `kokoro` (local, sem
// conta nem rede); um provedor pago entra aqui sem mexer no resto do fluxo.
import fs from 'fs'; import path from 'path'; import crypto from 'crypto';

export const FOLGA = { antes: 0.15, depois: 0.35 };          // silêncio da cena antes e depois da fala (s)
export const LIMITE_FALA = 160;                              // caracteres por fala
const py = lemo => path.join(lemo, '.venv', 'bin', 'python');

export const PROVEDORES = {
  kokoro: {
    nome: 'Voz local (Kokoro)',
    vozes: [{ id: 'pf_dora', nome: 'Dora (feminina)' }, { id: 'pm_alex', nome: 'Alex (masculina)' }, { id: 'pm_santa', nome: 'Santa (masculina, grave)' }],
    pronta: ({ lemo }) => ['core/tts/kokoro-v1.0.onnx', 'core/tts/voices-v1.0.bin', '.venv/.lemo-voice'].every(f => fs.existsSync(path.join(lemo, f))),
    // linhas: [{ id, texto, voz, velocidade }] → grava <pasta>/<id>.wav e devolve { id: segundos }
    async falar(linhas, pasta, { lemo, rodar, job }) {
      const arq = path.join(pasta, 'linhas.json');
      fs.writeFileSync(arq, JSON.stringify(linhas.map(l => ({ id: l.id, text: l.texto, voice: l.voz, speed: l.velocidade, lang: 'pt-br' }))));
      await rodar(py(lemo), ['core/tts/tts.py', arq, pasta], { cwd: lemo }, job);
      return JSON.parse(fs.readFileSync(path.join(pasta, 'dur.json'), 'utf8'));
    },
  },
};
export const vozPronta = (ctx, provedor = 'kokoro') => !!PROVEDORES[provedor]?.pronta(ctx);
export const vozesDe = (provedor = 'kokoro') => PROVEDORES[provedor]?.vozes || [];

/** `voz` do roteiro, conferida. */
export function validaVoz(v) {
  const provedor = PROVEDORES[v?.provedor] ? v.provedor : 'kokoro', vozes = vozesDe(provedor).map(x => x.id), vel = Number(v?.velocidade);
  return { ligada: v?.ligada === true, provedor, voz: vozes.includes(v?.voz) ? v.voz : vozes[0], velocidade: Number.isFinite(vel) ? Math.min(1.2, Math.max(0.85, Math.round(vel * 100) / 100)) : 1 };
}
/** `falas` do roteiro, limpas: só cenas da minutagem, texto de uma linha, até LIMITE_FALA caracteres. */
export function validaFalas(mt, falas) {
  const o = {}; if (!mt || !falas || typeof falas !== 'object') return o;
  for (const c of mt.cenas) { const t = typeof falas[c.id] === 'string' ? falas[c.id].replace(/\s+/g, ' ').trim().slice(0, LIMITE_FALA) : ''; if (t) o[c.id] = t; }
  return o;
}

const chave = (v, texto) => crypto.createHash('sha1').update([v.provedor, v.voz, v.velocidade, texto].join('|')).digest('hex').slice(0, 16);
const lerIndice = pasta => { try { return JSON.parse(fs.readFileSync(path.join(pasta, 'indice.json'), 'utf8')); } catch { return {}; } };

/** Gera (ou reaproveita) a fala de cada cena ligada. Devolve { <cena>: { arquivo, dur, texto, ouvido?, confere? } }. */
export async function falar({ falas, voz, cenas, pasta, lemo, rodar, job }) {
  const prov = PROVEDORES[voz.provedor]; if (!prov) throw new Error(`não conheço o provedor de voz ${voz.provedor}`);
  if (!prov.pronta({ lemo })) throw new Error('a voz local ainda não foi preparada neste Mac (botão "Preparar a voz local")');
  fs.mkdirSync(pasta, { recursive: true });
  const indice = lerIndice(pasta), pedidos = cenas.filter(c => falas[c]).map(c => ({ cena: c, texto: falas[c], id: chave(voz, falas[c]) }));
  const novas = pedidos.filter((p, i) => !(indice[p.id]?.dur > 0 && fs.existsSync(path.join(pasta, p.id + '.wav'))) && pedidos.findIndex(q => q.id === p.id) === i);
  if (novas.length) {
    const durs = await prov.falar(novas.map(p => ({ id: p.id, texto: p.texto, voz: voz.voz, velocidade: voz.velocidade })), pasta, { lemo, rodar, job });
    for (const p of novas) indice[p.id] = { dur: durs[p.id], texto: p.texto };
    await conferir(novas, indice, pasta, { lemo, rodar });
    fs.writeFileSync(path.join(pasta, 'indice.json'), JSON.stringify(indice, null, 1));
  }
  return Object.fromEntries(pedidos.map(p => [p.cena, { arquivo: path.join(pasta, p.id + '.wav'), ...indice[p.id] }]));
}

// ——— conferência da fala: o reconhecimento de fala (Whisper, local) ouve cada arquivo; se o que ele entende fica longe do texto, vira aviso ———
const palavras = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/r\$/g, ' ').replace(/[^a-z0-9]+/g, ' ').trim().split(' ').filter(Boolean);
export function parecido(a, b) {      // 0..1: maior subsequência comum de palavras sobre a mais longa
  const x = palavras(a), y = palavras(b); if (!x.length || !y.length) return 0;
  const m = Array.from({ length: x.length + 1 }, () => new Array(y.length + 1).fill(0));
  for (let i = 1; i <= x.length; i++) for (let j = 1; j <= y.length; j++) m[i][j] = x[i - 1] === y[j - 1] ? m[i - 1][j - 1] + 1 : Math.max(m[i - 1][j], m[i][j - 1]);
  return m[x.length][y.length] / Math.max(x.length, y.length);
}
async function conferir(novas, indice, pasta, { lemo, rodar }) {
  const q = { log: [] };
  try { await rodar(py(lemo), ['core/tts/asr_check.py', path.join(pasta, 'linhas.json'), pasta, '--lang', 'pt'], { cwd: lemo }, q); } catch { /* sai com 1 quando alguma linha difere: o que importa é o que ele ouviu */ }
  for (const l of q.log) { const m = /^(?:OK|DIFF)\s+(\S+)\s+\|.*→\s*(.*)$/.exec(l); if (m && indice[m[1]]) { indice[m[1]].ouvido = m[2].trim(); indice[m[1]].confere = parecido(indice[m[1]].texto, m[2]) >= 0.7; } }
}

/** Minutagem com a voz: cada cena dura pelo menos a fala dela mais a folga, dentro do limite da cena. Devolve os `tempos` novos e os avisos. */
export function temposComVoz(mt, minutagem, tempos, feitas) {
  const novo = { ...(tempos || {}) }, avisos = [];
  for (const c of minutagem.cenas) { const f = feitas[c.id]; if (!c.ligada || !f) continue;
    const precisa = Math.ceil((f.dur + FOLGA.antes + FOLGA.depois) / mt.passo - 1e-6) * mt.passo;
    if (precisa > c.max + 1e-6) avisos.push(`"${c.rotulo}": a fala tem ${f.dur.toFixed(1).replace('.', ',')} s e a cena vai só até ${String(c.max).replace('.', ',')} s. Encurte o texto (a fala vai invadir a cena seguinte).`);
    if (c.dur < Math.min(precisa, c.max) - 1e-6) novo[c.id] = Math.min(precisa, c.max);
    if (f.confere === false) avisos.push(`"${c.rotulo}": confira a pronúncia. Texto: "${f.texto}". O reconhecimento de fala ouviu: "${f.ouvido}".`);
  }
  return { tempos: novo, avisos };
}
