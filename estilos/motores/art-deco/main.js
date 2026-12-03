// meu-bot-video · motor "Art Deco": laca preta, fio de ouro gravado e volumes a aerógrafo, tudo em torno de um eixo central.
// Lê ./roteiro.json (opcional) e ./tempos.json (a linha do tempo, a mesma do mix.py). window.render(t) é função pura de t.
import { camViva, aplicaCanvas } from './camera-viva.js';
import { relogio } from './relogio.js';
import { D, W, H, CX } from './base.js';
import { ELENCO } from './elenco.js';
import * as DOR from './cenas-dor.js';
import * as VIR from './cenas-virada.js';
const { clamp, ss, gline, toPath } = D;
const CENAS = { ...DOR, ...VIR };

const cv = document.getElementById('c'), g = cv.getContext('2d');
const off = document.createElement('canvas'); off.width = W; off.height = H; const go = off.getContext('2d');
await Promise.all(['80px Limelight', '80px Poiret', '600 40px Josefin', '400 40px Josefin', '700 40px Josefin', '80px Italiana'].map(f => document.fonts.load(f)));
const lê = async (u, pad) => { try { const r = await fetch(u); return r.ok ? await r.json() : pad; } catch { return pad; } };
const RT = await lê('./roteiro.json', {}), TP = await lê('./tempos.json', null);
if (!TP) throw new Error('falta tempos.json');

// ---------- roteiro com padrões ----------
const FRASES = ['Responda quem perguntar preço e horário. Se pedirem desconto, me chame.', 'Paguei R$ 320 de luz hoje.', 'Anote que a Ana quer a proposta até sexta.', 'Veja no site do fornecedor se o pedido 1042 já saiu.', 'Resuma os e-mails de hoje e me diga o que é urgente.', 'Faça do mesmo jeito da semana passada.'];
const tx = RT.textos || {}, lista = (v, pad) => Array.isArray(v) && v.length ? v.map(String) : pad, num = (v, pad) => Number.isFinite(+v) && +v > 0 ? Math.round(+v) : pad;
const hex = (v, pad) => /^#[0-9a-f]{6}$/i.test(v || '') ? v : pad, voce = (RT.elenco || {}).voce || {};
const R = {
  textos: {
    gancho: tx.gancho || 'Pare de ser o gargalo da sua empresa',
    whatsapp: lista(tx.whatsapp, ['Oi! Tem horário amanhã?', 'Qual o preço?', 'Vocês abrem sábado?', 'Pode me ligar hoje?', 'Cadê o meu pedido?', 'Tem desconto?']),
    emails: lista(tx.emails, ['Proposta urgente', 'Boleto vence hoje', 'Reunião remarcada', 'Orçamento pendente']),
    ordem: FRASES.includes(tx.ordem) ? tx.ordem : FRASES[0],
  },
  placas: { porta: ((RT.placas || {}).porta || 'Escritório').slice(0, 18) },
  numeros: { mensagens: num((RT.numeros || {}).mensagens, 40), emails: num((RT.numeros || {}).emails, 58), hora: /^\d{1,2}:\d{2}$/.test((RT.numeros || {}).hora || '') ? RT.numeros.hora : '22:00' },
  elenco: { voce: { pele: hex(voce.pele, ELENCO.pele), terno: hex(voce.terno, ELENCO.terno), cabelo: hex(voce.cabelo, ELENCO.cabelo), gravata: hex(voce.gravata, ELENCO.gravata), oculos: !!voce.oculos, bigode: voce.bigode !== false } },
};

// ---------- linha do tempo (planos opcionais saem; ficam pelo menos `minimoOpcionais` grupos: os primeiros desligados voltam, na ordem) ----------
let fora = TP.opcionais.filter(k => (RT.cenas || {})[k] === false);
fora = fora.slice(Math.max(0, TP.minimoOpcionais - (TP.opcionais.length - fora.length)));
const PL = []; let acc = 0;
for (const p of TP.planos) { if (p.g && fora.includes(p.g)) continue; if (!CENAS[p.id]) continue; PL.push({ ...p, t0: acc }); acc += p.d; }
const DUR = acc, TR = TP.tr;
// minutagem: o filme é desenhado no tempo-base (DUR, t0 e d dos planos); roteiro.tempos entorta o relógio por grupo de planos (relogio.js)
const noAr = Object.fromEntries(PL.map(p => [p.id, p]));
const REL = relogio(TP.grupos.map(gr => ({ id: gr.id, d: gr.planos.reduce((s, id) => s + (noAr[id] ? noAr[id].d : 0), 0) })), RT.tempos);
window.DUR = REL.dur;
window.EV = PL.map(p => ({ t: REL.paraReal(p.t0), type: p.id }));
window.MARCAS = REL.marcas({ ...Object.fromEntries(PL.map(p => [p.id, p.t0])), ...Object.fromEntries(Object.entries(TP.marcas || {}).filter(([, [id]]) => noAr[id]).map(([n, [id, dt]]) => [n, noAr[id].t0 + dt])) });

function plano(ctx, p, t) {
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = '#0d0b09'; ctx.fillRect(0, 0, W, H);
  // câmera viva: empurra, deriva e inclina de leve; o eixo central quase não sai do lugar (deriva pequena)
  if (p.cam !== false) aplicaCanvas(ctx, camViva(t, { inicio: p.t0, dur: p.d + TR, push: 1.1, pushGanho: .1, deriva: 13, roll: 1.1, folga: 24 }));
  CENAS[p.id](ctx, t - p.t0, p.d, t, R);
  ctx.restore();
}
// transições: sempre pelo eixo central (portas que se abrem, arco que cresce, íris do mostrador, leque, folhas que se fecham)
function transicao(a, b, t, k) {
  const e = ss(k), tipo = b.tr || 'portas';
  if (tipo === 'portas') {
    plano(g, b, t); plano(go, a, t);
    const dx = e * (CX + 30);
    for (const sg of [-1, 1]) {
      const sx = sg < 0 ? 0 : CX, x = sx + sg * dx;
      g.save(); g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = 40; g.drawImage(off, sx, 0, CX, H, x, 0, CX, H); g.restore();
      const xe = sg < 0 ? x + CX : x; gline(g, [[xe, 0], [xe, H]], { w: 6, glow: .5 }); gline(g, [[xe - sg * 16, 0], [xe - sg * 16, H]], { w: 2 });
    }
    return;
  }
  plano(g, a, t); plano(go, b, t);
  g.save();
  if (tipo === 'fecha') {
    const dx = (1 - e) * (CX + 30);
    for (const sg of [-1, 1]) {
      const sx = sg < 0 ? 0 : CX, x = sx + sg * dx;
      g.save(); g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = 40; g.drawImage(off, sx, 0, CX, H, x, 0, CX, H); g.restore();
      const xe = sg < 0 ? x + CX : x; gline(g, [[xe, 0], [xe, H]], { w: 6, glow: .5 });
    }
    g.restore(); return;
  }
  let borda;
  if (tipo === 'arco') { const s = Math.sqrt(e); borda = D.stepArchPts(CX, H + 80, 2700 * s + 2, 3600 * s + 2, { steps: 3 }); }
  else if (tipo === 'iris') { const r = Math.sqrt(e) * 1300 + 1; borda = []; for (let i = 0; i <= 8; i++) { const an = -Math.PI / 2 + Math.PI / 8 + i * Math.PI / 4; borda.push([CX + Math.cos(an) * r, 900 + Math.sin(an) * r]); } }
  else { const an = e * 1.9, r = 3200; borda = [[CX, H + 500]]; for (let i = 0; i <= 24; i++) { const q2 = -Math.PI / 2 - an + 2 * an * i / 24; borda.push([CX + Math.cos(q2) * r, H + 500 + Math.sin(q2) * r]); } borda.push([CX, H + 500]); }
  g.save(); g.clip(toPath(borda, true)); g.drawImage(off, 0, 0); g.restore();
  gline(g, borda, { w: 7, glow: .6 }); gline(g, borda, { w: 2, alpha: .9 });
  g.restore();
}
window.render = tReal => {
  const t = clamp(REL.paraBase(tReal), 0, DUR - 1e-4);
  let i = PL.length - 1; while (i > 0 && PL[i].t0 > t) i--;
  const p = PL[i], k = (t - p.t0) / TR;
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1;
  if (i > 0 && k < 1) transicao(PL[i - 1], p, t, k); else plano(g, p, t);
};
window.READY = true;
