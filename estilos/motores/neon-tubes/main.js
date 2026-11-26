// meu-bot · motor "Neon Tubes" — filme vertical 1080×1920, sem narração e sem legenda; todo texto é tubo de neon ou tinta/papel na rua.
// Uma rua de letreiros de neon numa noite de chuva. O prédio do dono é uma coluna de placas: no letreiro do escritório ele (um tubo por pose,
// trocado no compasso) trabalha sem parar enquanto as placas em volta enchem de mensagens, e-mails e contas, e a cliente desiste na porta.
// Virada: ele escreve UMA frase (a luz corre pelo tubo, letra por letra), os agentes azuis "mb" acendem no notebook e saltam pela rua,
// acendendo, uma a uma, as placas WHATSAPP · FINANCEIRO · CRM · NAVEGADOR · GMAIL. "Aguardando você": ele confirma. Desce para a rua, vai para casa
// dormir; a câmera sobe até o painel do telhado: o cartão final.
// render(t) depende só de t. Tudo é guiado por ./roteiro.json (opcional). Técnica de vidro/rua adaptada da demo Neon Tubes (MIT, LemoLab).
import { clamp, lerp, seg, ss, hsh, track, tubeFromStrokes } from './lib.js';
import { FONT, layoutLine, lineUnits, wrap } from './font.js';
import { makeGL } from './gl.js';

const W = 1080, H = 1920;
const F = 2600;                          // distância focal em px
const RT = await fetch('./roteiro.json').then(r => r.ok ? r.json() : {}).catch(() => ({}));
const ART = await (await fetch('./art.json')).json();
const Q = new URLSearchParams(location.search);

// ================================================================== linha do tempo (tempos nominais; cenas desligadas somem e o resto encosta)
const BASE = [['abre', 0, 3], ['whats', 3, 4.5], ['emails', 7.5, 4], ['contas', 11.5, 4], ['espera', 15.5, 4], ['noite', 19.5, 3.5],
  ['ordem', 23, 5], ['agentes', 28, 2.5], ['fW', 30.5, 2.2], ['fF', 32.7, 2.2], ['fC', 34.9, 2.2], ['fN', 37.1, 2.2], ['fG', 39.3, 2.2],
  ['ok', 41.5, 4.5], ['sai', 46, 3], ['alivio', 49, 3], ['fim', 52, 5.5]];
const OPC = ['whats', 'emails', 'contas', 'espera'];
const ON = Object.fromEntries(BASE.map(([k]) => [k, !(OPC.includes(k) && RT.cenas && RT.cenas[k] === false)]));
const S0 = {}; { let a = 0; for (const [k, , d] of BASE) { S0[k] = a; if (ON[k]) a += d; } }
const NOM = Object.fromEntries(BASE.map(([k, s, d]) => [k, s]));
const DUR = S0.fim + 5.5;
const nominal = t => { for (let i = BASE.length - 1; i >= 0; i--) { const [k, s, d] = BASE[i]; if (ON[k] && t >= S0[k]) return s + (t - S0[k]); } return t; };
const sceneOn = k => ON[k];

// ================================================================== textos do roteiro (com padrões)
const TX = RT.textos || {};
const ORDEM = TX.ordem || 'Responda quem perguntar preço e horário. Se pedirem desconto, me chame.';
const WHATS = (TX.whatsapp && TX.whatsapp.length ? TX.whatsapp : ['Qual o preço?', 'Tem horário hoje?', 'Ainda está aberto?', 'Faz entrega?', 'Oi?? Alguém aí?', 'Vou ver em outro lugar']).slice(0, 6);
const EMAILS = (TX.emails && TX.emails.length ? TX.emails : ['Proposta da Ana', 'Fatura vencida', 'Pedido 1042', 'Reunião amanhã', 'Orçamento', 'Nota fiscal', 'Urgente!!']).slice(0, 7);
const LOJA = String((RT.placas && RT.placas.loja) || TX.loja || 'ESCRITÓRIO').toUpperCase().slice(0, 14);
const ABERTO = String((RT.placas && RT.placas.porta) || 'ABERTO').toUpperCase().slice(0, 8);

// ================================================================== gases (emissão linear). Vidro claro: neon = vermelho-laranja, argônio = azul; o resto é pó (fósforo)
const GAS = {
  neon: [1.0, 0.11, 0.035], argon: [0.24, 0.46, 1.0], agent: [0.12, 0.44, 1.0],
  green: [0.22, 1.0, 0.36], white: [0.92, 0.9, 1.0], pink: [1.0, 0.24, 0.62], purple: [0.66, 0.28, 1.0],
  turq: [0.12, 0.95, 0.85], yellow: [1.0, 0.72, 0.16], leak: [0.72, 0.6, 1.0], dull: [0.5, 0.08, 0.05],
};
const CLEAR = { neon: true, argon: true, agent: true };
const COR = RT.cores || {};
const pick = (v, d) => (GAS[v] && v !== 'agent' && v !== 'argon') ? v : d;
const HUE = { dono: pick(COR.dono, 'neon'), cliente: pick(COR.cliente, 'yellow'), loja: pick(COR.loja, 'turq') };

// ================================================================== potência: acender (dois flashes e rampa), apagar, cintilar
function strike(t, t0, sd = 0) {
  const d = t - t0; if (d < 0) return 0;
  const j = hsh(sd) * 0.03;
  if (d < 0.05 + j) return 1.0; if (d < 0.12 + j) return 0.0; if (d < 0.17 + j) return 0.7; if (d < 0.23 + j) return 0.08;
  return Math.min(1, 0.6 + (d - 0.23 - j) * 5);
}
const offAt = (t, t1) => { const d = t - t1; return d < 0 ? 1 : d < 0.04 ? 0.25 : d < 0.07 ? 0.7 : 0; };
const hum = (t, sd) => 1 - 0.03 * hsh(Math.floor(t * 30) * 1.7 + sd);
const fl = (t, sd, a = 0.28) => hsh(Math.floor(t * 24) * 3.7 + sd) > a ? 1 : 0.15;
const mixc = (a, b, w) => [lerp(a[0], b[0], w), lerp(a[1], b[1], w), lerp(a[2], b[2], w)];
// vida de um circuito: liga em on, desliga em off (tempos nominais)
const life = (on, off = 1e9, o = {}) => (tn, t) => {
  let p = strike(tn, on, on * 7.1 + (o.sd || 0)) * offAt(tn, off), col = null;
  if (o.warm) { const w = seg(tn, on, on + 1.0); p *= 0.35 + 0.65 * w; col = mixc([0.55, 0.3, 0.85], GAS[o.warm], w); }
  if (o.mod) p *= o.mod(tn);
  return { p: clamp(p * hum(t, on * 3.3)), fill: 1, col };
};

// ================================================================== geometria de tubos
const SIGNS = [];          // {id, board, tubes, z}
const ALL = [];
function T(strokes, gas, pw, opt = {}) {
  const tb = tubeFromStrokes(strokes, { col: GAS[gas], coat: !CLEAR[gas], fil: opt.fil ?? 0.01, D: opt.D ?? 0.015, z: opt.z ?? 0.05, ties: opt.ties ?? true, caps: opt.caps });
  tb.gas = gas; tb.pw = pw; return tb;
}
function textTubes(str, x0, ytop, h, gas, pw, opt = {}) {
  const L = layoutLine(str, x0, ytop, h), D = opt.D ?? clamp(h * 0.085, 0.0065, 0.02);
  const tubes = L.units.map(u => { const tb = T(u.strokes, gas, typeof pw === 'function' && pw.length === 1 ? pw(u.i) : pw, { D, fil: h * 0.04, ties: h > 0.12, ...opt }); tb.ci = u.i; return tb; });
  return { tubes, w: L.w };
}
// texto centrado em cx, ajustado à largura máxima
function textC(str, cx, ytop, h, maxW, gas, pw, opt = {}) {
  const u = lineUnits(str); const hh = Math.min(h, maxW / (u / 10)); const w = u / 10 * hh;
  return { ...textTubes(str, cx - w / 2, ytop, hh, gas, pw, opt), h: hh };
}
function textL(str, x0, ytop, h, maxW, gas, pw, opt = {}) { const u = lineUnits(str); const hh = Math.min(h, maxW / (u / 10)); return { ...textTubes(str, x0, ytop, hh, gas, pw, opt), h: hh }; }
function rrect(x0, y0, x1, y1, r, gapAt = 'bl') {
  const P = [], q = (cx, cy, a0) => { for (let k = 0; k <= 6; k++) { const a = (a0 + 90 * k / 6) * Math.PI / 180; P.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); } };
  P.push([x0 + r + 0.03, y0]); q(x1 - r, y0 + r, -90); q(x1 - r, y1 - r, 0); q(x0 + r, y1 - r, 90); q(x0 + r, y0 + r, 180); P.push([x0 + r + 0.005, y0]);
  return P;
}
function bubble(x0, y0, x1, y1, side) {      // balão com rabinho embaixo (side -1: esquerda, 1: direita)
  const r = Math.min(0.09, (y1 - y0) / 3), P = [], q = (cx, cy, a0) => { for (let k = 0; k <= 5; k++) { const a = (a0 + 90 * k / 5) * Math.PI / 180; P.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); } };
  P.push([x0 + 0.16, y0]); q(x1 - r, y0 + r, -90); q(x1 - r, y1 - r, 0); q(x0 + r, y1 - r, 90); P.push([x0, y0 + r]); P.push([x0 - 0.08, y0 - 0.07]); P.push([x0 + 0.12, y0 + 0.004]);
  return side < 0 ? P : P.map(([x, y]) => [x0 + x1 - x, y]);
}
const circ = (cx, cy, r, a0 = 95, a1 = 445, ry = r) => { const P = []; for (let a = a0; a <= a1 + 1e-6; a += 8) P.push([cx + r * Math.cos(a * Math.PI / 180), cy + ry * Math.sin(a * Math.PI / 180)]); return P; };
function envelope(x0, y0, w, h) { return [[[x0 + 0.02, y0], [x0 + w, y0], [x0 + w, y0 + h], [x0, y0 + h], [x0, y0 + 0.02]], [[x0 + 0.015, y0 + h - 0.01], [x0 + w / 2, y0 + h * 0.4], [x0 + w - 0.015, y0 + h - 0.01]]]; }
function sign(id, board, tubes, extra = {}) { const s = { id, board, tubes, ...extra }; SIGNS.push(s); ALL.push(...tubes); return s; }

// ================================================================== a rua (metros: x ao longo da fachada, y para cima a partir da calçada, z para fora da parede)
// prédios: [x0, x1, tipo (0 tijolo, 1 pastilha, 2 reboco), telhado], tom
const BUILDINGS = [
  [[-40, -10.8, 1, 8.6], [0.34, 0.4, 0.38]], [[-10.8, -4.3, 0, 7.6], [0.24, 0.14, 0.12]], [[-4.3, -3.4, 2, 6.6], [0.16, 0.16, 0.18]], [[-3.4, 3.4, 2, 9.15], [0.42, 0.38, 0.33]],
  [[3.4, 9.9, 1, 8.3], [0.36, 0.44, 0.48]], [[9.9, 15.9, 0, 9.6], [0.22, 0.14, 0.12]], [[15.9, 22, 2, 8.2], [0.33, 0.33, 0.36]], [[22, 60, 0, 8.8], [0.25, 0.16, 0.14]],
];
// fachadas térreas: [x0, y0, x1, y1, tipo, luz, grupo]
const FRONTS = [
  [-2.9, 0.35, 0.9, 2.42, 'win', [0.36, 0.24, 0.12], 'own'], [1.15, 0.0, 2.25, 2.42, 'door', [0.3, 0.2, 0.1], 'own'], [2.45, 0.35, 3.15, 2.42, 'win', [0.3, 0.2, 0.1], 'own'],
  [-10.5, 0.0, -9.6, 2.3, 'door', [0.16, 0.12, 0.08], 'home'], [-6.0, 0.0, -4.5, 2.4, 'shutter', null, 'none'], [-15, 0, -11.4, 2.4, 'shutter', null, 'none'],
  [3.8, 0.35, 6.6, 2.4, 'win', [0.08, 0.18, 0.2], 'f'], [6.9, 0.0, 7.9, 2.4, 'door', [0.08, 0.16, 0.18], 'f'], [8.1, 0.0, 9.6, 2.4, 'shutter', null, 'none'],
  [10.2, 0.0, 12.6, 2.4, 'shutter', null, 'none'], [12.9, 0.35, 15.5, 2.4, 'win', [0.18, 0.08, 0.22], 'f'],
  [16.3, 0.35, 18.9, 2.4, 'win', [0.08, 0.16, 0.1], 'f'], [19.2, 0.0, 20.2, 2.4, 'door', [0.1, 0.12, 0.1], 'f'], [20.5, 0.0, 21.7, 2.4, 'shutter', null, 'none'], [22.5, 0, 27, 2.4, 'shutter', null, 'none'],
];
const UPPER = [];
for (const [a, b] of [[-14, -12.8], [-10.3, -9.3], [-8.2, -7.1], [-5.9, -4.8], [4.0, 5.0], [5.9, 6.9], [7.8, 8.8], [10.3, 11.3], [12.0, 13.0], [13.8, 14.8], [16.6, 17.6], [18.6, 19.6], [20.4, 21.4], [23, 24], [25, 26]])
  for (const [y0, y1] of [[3.6, 4.6], [6.3, 7.3]]) {
    if (a > 3.4 && a < 22 && y0 < 6) continue;                // as placas das funções ocupam o 1º andar
    const i = UPPER.length, lit = (i * 7) % 5 === 1 ? [0.3, 0.2, 0.1] : (i * 3) % 7 === 2 ? [0.12, 0.16, 0.2] : null;
    UPPER.push([a, y0, b, y1, lit, i]);
  }
const AC = [[-8.6, 5.3], [-12.4, 5.3], [9.2, 7.6], [15.2, 7.6], [21.0, 5.4], [-3.85, 4.4]];
const PIPES = [-3.45, 3.45, 9.92, 15.92];

// ---------------------------------------------------------------- o prédio do dono: uma coluna de placas
const OX = -0.75, OY = 3.12;             // quadril do dono sentado no letreiro do escritório (chão do letreiro)
const DESK = 3.91;
const B_OFF = { x0: -1.5, y0: 3.0, x1: 1.5, y1: 5.0, col: '#0a1626', trim: '#2c4058' };
const B_CON = { x0: -1.5, y0: 5.3, x1: 1.5, y1: 6.3, col: '#2a0b0d', trim: '#5a2a24' };
const B_ORD = { x0: -1.5, y0: 6.6, x1: 1.5, y1: 8.6, col: '#0b1220', trim: '#2c4058' };
const B_WHA = { x0: -3.15, y0: 3.0, x1: -1.7, y1: 7.3, col: '#0c2219', trim: '#2c4a3c' };
const B_EML = { x0: 1.7, y0: 3.0, x1: 3.15, y1: 7.3, col: '#1a0a24', trim: '#4a2a5a' };
const CLOCK = [-2.42, 7.85, 0.34];
// roteiro de tempos nominais
const TN = {
  office: 0.35, owner: 0.6, loja: 1.4,
  bub: i => 3.25 + i * 0.6, env: i => 7.7 + i * 0.42, over: 10.6, fall: 10.95, bill: k => 11.7 + k * 0.45, drain: i => 12.5 + i * 0.5,
  cli0: 15.6, aberto: [17.4, 18.5, 18.85], sleep: 20.5,
  ordB: 23.3, write0: 23.6, write1: 26.0, sent: 26.0, ag: i => 28.1 + i * 0.4, agOut: i => 29.75 + i * 0.12,
  fn: k => [30.5, 32.7, 34.9, 37.1, 39.3][k], okIn: 41.5, okTap: 44.0, stand: 46.0, home: 49.0, card: 52.0,
};
const FN_X = [5.4, 8.4, 11.4, 14.4, 17.4];
const BB = { x0: 11.1, y0: 10.6, x1: 14.9, y1: 15.6 };   // painel do telhado (cartão final)

{ // escritório: mesa, notebook, cadeira, caneca
  const on = life(TN.office, 1e9), on2 = life(TN.office + 0.12, 1e9), on3 = life(TN.office + 0.2, 1e9, { sd: 4 });
  const desk = T([[[-0.38, 3.12], [-0.38, DESK], [-0.45, DESK], [1.25, DESK], [1.18, DESK], [1.18, 3.12]]], 'white', on, { fil: 0.02 });
  const lap = T([[[-0.4, DESK + 0.02], [-0.02, DESK + 0.02], [0.06, DESK + 0.32]]], 'white', on2, { D: 0.013 });
  const scr = T([[[0.005, DESK + 0.07], [0.05, DESK + 0.26]]], 'purple', (tn, t) => { const s = on3(tn, t); const sl = tn > TN.sleep && tn < 23.0 ? 0.35 : 1; return { ...s, p: s.p * sl * (0.85 + 0.15 * hsh(Math.floor(t * 8))) }; }, { D: 0.012, ties: false });
  const chair = T([[[-1.02, 4.32], [-1.0, 3.66], [-0.55, 3.66]], [[-0.78, 3.66], [-0.78, 3.15]], [[-1.0, 3.15], [-0.56, 3.15]]], 'purple', on2, { fil: 0.03 });
  const mug = T([[[0.92, DESK + 0.16], [0.94, DESK + 0.02], [1.08, DESK + 0.02], [1.1, DESK + 0.16]], [[1.1, DESK + 0.12], [1.15, DESK + 0.11], [1.15, DESK + 0.06], [1.1, DESK + 0.05]]], 'white', on2, { D: 0.011, fil: 0.015, ties: false });
  sign('office', B_OFF, [desk, lap, scr, chair, mug]);
}
// fumacinha do café: dois circuitos alternados no compasso
const STEAM = [0, 1].map(k => T([[[1.0 + k * 0.02, DESK + 0.22], [1.03 + k * 0.02, DESK + 0.3], [0.99 + k * 0.02, DESK + 0.38], [1.02 + k * 0.02, DESK + 0.46]]], 'pink',
  (tn, t) => ({ p: tn > TN.office + 0.4 && tn < TN.home && (Math.floor(tn * 2) % 2 === k) ? 0.75 * hum(t, k) : 0, fill: 1 }), { D: 0.009, ties: false }));
ALL.push(...STEAM); SIGNS[0].tubes.push(...STEAM);

{ // nome da loja no telhado
  const r = textC(LOJA, 0, 10.05, 0.5, 5.2, HUE.loja, i => life(TN.loja + i * 0.0625, 1e9, { sd: i }), { D: 0.02 });
  sign('loja', null, r.tubes, { roofSign: { x0: -r.w / 2 - 0.25, x1: r.w / 2 + 0.25, y: 9.15, top: 10.05 - r.h } });
}
// ---------------------------------------------------------------- coluna das mensagens (dor do WhatsApp)
const BUB = [];
{
  const tubes = [];
  WHATS.forEach((msg, i) => {
    const y0 = 3.15 + i * 0.66, y1 = y0 + 0.4, on = TN.bub(i);
    const alive = tn => ON.whats ? 1 : (tn >= NOM.fW ? 1 : 0);
    const pw = life(on, 1e9, { mod: tn => alive(tn) * (tn > TN.sleep && tn < 23 ? 0.55 : 1) });
    const b = T([bubble(-3.0, y0, -1.85, y1, -1)], 'green', pw, { D: 0.012, fil: 0.02 });
    const tx = textC(msg, -2.425, y1 - 0.13, 0.09, 1.0, 'white', life(on + 0.1, 1e9, { mod: tn => alive(tn) * (tn > TN.sleep && tn < 23 ? 0.55 : 1) }), { ties: false });
    const ck = T([[[-1.98, y0 + 0.15], [-1.94, y0 + 0.09], [-1.86, y0 + 0.24]]], 'agent', life(NOM.fW + 0.6 + i * 0.125, 1e9), { D: 0.01, ties: false });
    [b, ...tx.tubes].forEach(tb => { tb.hideCold = true; tb.showFrom = ON.whats ? on : NOM.fW; }); ck.hideCold = true; ck.showFrom = NOM.fW + 0.6 + i * 0.125;
    tubes.push(b, ...tx.tubes, ck); BUB.push({ y0, y1 });
  });
  sign('whats', B_WHA, tubes);
}
// ---------------------------------------------------------------- coluna dos e-mails
const ENV = [];
{
  const tubes = [];
  EMAILS.forEach((sub, i) => {
    const y0 = 3.15 + i * 0.47, on = TN.env(i), off = NOM.fG + 1.2 + (EMAILS.length - 1 - i) * 0.0625;
    const pw = life(on, off, { mod: tn => (ON.emails || tn >= NOM.fG) ? (tn > TN.sleep && tn < 23 ? 0.55 : 1) : 0 });
    const ev = envelope(1.8, y0, 0.34, 0.26).map(s => T([s], 'white', pw, { D: 0.011, fil: 0.012, ties: false }));
    const tx = textL(sub, 2.2, y0 + 0.2, 0.075, 0.85, 'pink', life(on + 0.08, off, { mod: tn => (ON.emails || tn >= NOM.fG) ? 1 : 0 }), { ties: false });
    [...ev, ...tx.tubes].forEach(tb => { tb.hideCold = true; tb.showFrom = ON.emails ? on : 1e9; tb.only = tn => tn < off + 0.1; });
    tubes.push(...ev, ...tx.tubes); ENV.push({ y0 });
  });
  sign('emails', B_EML, tubes);
}
// contador de e-mails: estados trocados (cada estado é um conjunto de tubos)
const COUNT_ST = [[0, '0'], [TN.env(0), '5'], [TN.env(1), '12'], [TN.env(2), '19'], [TN.env(3), '27'], [TN.env(4), '34'], [TN.env(5), '48'], [TN.env(6), '61'], [TN.over, '99+'], [NOM.fG + 1.7, '0']];
const COUNT = COUNT_ST.map(([t0, s], k) => {
  const t1 = k + 1 < COUNT_ST.length ? COUNT_ST[k + 1][0] : 1e9;
  const r = textC(s, 2.425, 7.12, 0.3, 1.2, s === '0' ? 'green' : 'yellow', (tn, t) => ({ p: tn >= Math.max(t0, TN.env(0)) && tn < t1 && (ON.emails || tn >= NOM.fG) ? (k === 8 ? fl(t, 8, 0.15) : 1) * hum(t, k) : 0, fill: 1 }), { D: 0.016 });
  r.tubes.forEach(tb => tb.only = tn => tn >= Math.max(t0, TN.env(0)) && tn < t1 && (ON.emails || tn >= NOM.fG));
  return r.tubes;
}).flat();
ALL.push(...COUNT); SIGNS[SIGNS.length - 1].tubes.push(...COUNT);
// ---------------------------------------------------------------- placa das contas: medidor que esvazia (e enche de novo no financeiro)
const BILLS = [[-1.25, 5.42, -0.1], [-0.2, 5.55, 0.12], [0.5, 5.36, -0.06], [-0.85, 5.75, 0.08], [0.95, 5.62, 0.1], [0.1, 5.9, -0.14]];
{
  const tubes = [];
  const lab = textL('CONTAS', -1.35, 6.08, 0.2, 1.3, 'yellow', life(0.9, 1e9));
  const rs = textL('R$', -1.35, 5.68, 0.2, 0.6, 'pink', (tn, t) => { const b = life(0.95, 1e9)(tn, t); const bad = ON.contas && tn > TN.bill(0) && tn < NOM.fF; return { ...b, p: b.p * (bad ? fl(t, 31, 0.35) : 1) }; });
  tubes.push(...lab.tubes, ...rs.tubes);
  for (let i = 0; i < 6; i++) {
    const x = 0.35 + i * 0.19, h = 0.25 + i * 0.07;
    tubes.push(T([[[x, 5.45], [x, 5.45 + h]]], 'green', (tn, t) => {
      let p = strike(tn, 1.0 + i * 0.0625, i), col = null;
      const dr = ON.contas ? TN.drain(5 - i) : 1e9;                    // o mais alto morre primeiro
      if (tn >= dr - 0.4 && tn < dr) { col = GAS.leak; p *= fl(t, i * 5, 0.4); }
      if (tn >= dr) p = 0;
      if (tn >= NOM.fF + 0.5 + i * 0.125) p = strike(tn, NOM.fF + 0.5 + i * 0.125, i + 9);
      return { p: clamp(p * hum(t, i)), fill: 1, col };
    }, { D: 0.02, ties: false }));
  }
  sign('contas', B_CON, tubes);
}
// ---------------------------------------------------------------- a placa da ordem (a frase do dono, escrita pela luz) e o "Aguardando você"
const ORD = (() => {
  let best = null;
  for (let n = 16; n <= 34; n++) {
    const lines = wrap(ORDEM, n); const mu = Math.max(...lines.map(lineUnits));
    const h = Math.min(2.7 / (mu / 10), 1.62 / (lines.length * 1.62), 0.2);
    if (!best || h > best.h) best = { lines, h };
  }
  const tubes = []; let ci = 0; const top = 7.6 + ((best.lines.length - 1) * best.h * 1.62 + best.h) / 2;
  best.lines.forEach((ln, li) => {
    const w = lineUnits(ln) / 10 * best.h;
    const r = textTubes(ln, -w / 2, top - li * best.h * 1.62, best.h, HUE.dono, null, { D: clamp(best.h * 0.09, 0.008, 0.016) });
    r.tubes.forEach(tb => { tb.ci += ci; }); ci += ln.length + 1; tubes.push(...r.tubes);
  });
  const total = tubes.reduce((a, tb) => a + tb.len, 0); let acc = 0;
  for (const tb of tubes) {
    const a0 = acc / total, a1 = (acc + tb.len) / total; acc += tb.len;
    tb.pw = (tn, t) => {
      if (tn < TN.write0 || tn >= TN.okIn + 0.07) return { p: tn >= TN.okIn && tn < TN.okIn + 0.07 ? 0.4 : 0, fill: 1 };
      const k = seg(tn, TN.write0, TN.write1), f = clamp((k - a0) / (a1 - a0));
      const flash = tn >= TN.sent && tn < TN.sent + 0.3 ? strike(tn, TN.sent, 3) : 1;
      return { p: (f > 0 ? 1 : 0) * flash * hum(t, 12), fill: f, glass: f > 0 };
    };
    tb.hideCold = true;
  }
  return { tubes, h: best.h };
})();
const ORD_BORDER = T([rrect(-1.42, 6.68, 1.42, 8.52, 0.08)], 'white', life(TN.ordB, 1e9, { sd: 2 }), { D: 0.011, fil: 0.04 });
sign('ordem', B_ORD, [ORD_BORDER, ...ORD.tubes]);
const OKV = (() => {
  const vis = (tn) => tn >= TN.okIn;
  const tubes = [];
  const head = textC('AGUARDANDO VOCÊ', -0.12, 8.42, 0.15, 2.4, 'white', life(TN.okIn + 0.35, 1e9));
  head.tubes.forEach(tb => tb.hideCold = true); tubes.push(...head.tubes);
  const confirmPw = (tn, t) => {
    if (tn < TN.okIn + 0.75) return { p: 0, fill: 1 };
    let p = strike(tn, TN.okIn + 0.75, 1);
    if (tn >= TN.okTap) p = strike(tn, TN.okTap, 5) * (1 + 0.25 * Math.max(0, 1 - (tn - TN.okTap) * 2));
    return { p: p * hum(t, 21), fill: 1, col: tn >= TN.okTap && tn < TN.okTap + 0.12 ? GAS.white : null };
  };
  const recPw = (tn, t) => ({ p: tn < TN.okIn + 0.85 ? 0 : strike(tn, TN.okIn + 0.85, 2) * (tn >= TN.okTap ? 0.12 : 1) * hum(t, 22), fill: 1 });
  const cb = T([rrect(-1.32, 6.8, -0.08, 7.2, 0.1)], 'green', confirmPw, { D: 0.012 });
  const ct = textC('Confirmar', -0.7, 7.08, 0.13, 1.0, 'green', confirmPw, { ties: false });
  const rb = T([rrect(0.08, 6.8, 1.32, 7.2, 0.1)], 'pink', recPw, { D: 0.012 });
  const rt = textC('Recusar', 0.7, 7.08, 0.13, 1.0, 'pink', recPw, { ties: false });
  const check = T([[[1.05, 8.32], [1.15, 8.2], [1.38, 8.5]]], 'green', life(TN.okTap + 0.25, 1e9, { sd: 7 }), { D: 0.016, ties: false });
  [cb, ...ct.tubes, rb, ...rt.tubes, check].forEach(tb => tb.hideCold = true);
  tubes.push(cb, ...ct.tubes, rb, ...rt.tubes, check);
  for (const tb of tubes) { const o = tb.pw; tb.pw = (tn, t) => vis(tn) ? o(tn, t) : { p: 0, fill: 1 }; tb.showFrom = TN.okIn + 0.3; }
  check.showFrom = TN.okTap + 0.2;
  return tubes;
})();
ALL.push(...OKV); SIGNS[SIGNS.length - 1].tubes.push(...OKV);
// ---------------------------------------------------------------- relógio (anel de pó branco) e placa ABERTO na vitrine
sign('clock', null, [T([circ(CLOCK[0], CLOCK[1], CLOCK[2] + 0.03, 100, 440)], 'white', life(0.7, 1e9), { D: 0.014, fil: 0.02 })]);
{
  const failing = (tn, t) => {
    if (!ON.espera) return { p: life(0.8, 1e9)(tn, t).p, fill: 1 };
    const [f0, pale, off] = TN.aberto; let p = strike(tn, 0.8, 3), col = null;
    if (tn >= f0) p *= fl(t, 17, 0.3);
    if (tn >= pale) col = GAS.leak;
    if (tn >= off) p = 0;
    if (tn >= TN.okIn - 0.5) p = strike(tn, TN.okIn - 0.5, 4);
    return { p: p * hum(t, 33), fill: 1, col };
  };
  const tx = textC(ABERTO, 0.05, 1.92, 0.24, 1.1, 'green', failing);
  const br = T([rrect(-0.62, 1.52, 0.72, 2.06, 0.08)], 'pink', failing, { D: 0.012 });
  sign('aberto', null, [...tx.tubes, br], { z: 0.0 });
}
// ---------------------------------------------------------------- a rua das funções: uma placa por agente
const FN = [];
{
  const mk = (k, gasLab, label, board, build) => {
    const cx = FN_X[k], s = TN.fn(k), land = s + 0.375;
    const tubes = [];
    const at = (d, i = 0) => life(land + d, 1e9, { sd: k * 10 + i });
    tubes.push(T([rrect(cx - 1.22, 3.38, cx + 1.22, 5.62, 0.1)], gasLab, at(0.0), { D: 0.012, fil: 0.04 }));
    const lab = textC(label, cx, 3.78, 0.24, 2.1, gasLab, i => at(0.3 + i * 0.0625, i));
    tubes.push(...lab.tubes);
    build(cx, at, tubes);
    FN.push(sign('fn' + k, { x0: cx - 1.3, y0: 3.3, x1: cx + 1.3, y1: 5.7, col: board[0], trim: board[1] }, tubes, { cx }));
  };
  mk(0, 'green', 'WHATSAPP', ['#0c2219', '#2c4a3c'], (cx, at, tb) => {
    tb.push(T([bubble(cx - 1.08, 4.78, cx + 0.62, 5.48, -1)], 'white', at(0.12), { D: 0.012 }));
    ['Oi! Vocês têm horário', 'amanhã à tarde?'].forEach((s, j) => tb.push(...textL(s, cx - 0.98, 5.36 - j * 0.17, 0.1, 1.55, 'white', at(0.2 + j * 0.06)).tubes));
    tb.push(T([bubble(cx - 0.62, 3.98, cx + 1.08, 4.62, 1)], 'green', at(0.85), { D: 0.012 }));
    ['Olá, Ana! Temos às', '14h e às 16h.'].forEach((s, j) => tb.push(...textL(s, cx - 0.52, 4.5 - j * 0.17, 0.1, 1.55, 'green', at(0.95 + j * 0.06)).tubes));
  });
  mk(1, 'yellow', 'FINANCEIRO', ['#2a0b0d', '#5a2a24'], (cx, at, tb) => {
    tb.push(...textL('R$ 320', cx - 1.08, 5.45, 0.32, 1.2, 'yellow', i => at(0.12 + i * 0.05, i)).tubes);
    ['Lançado em contas', 'da empresa. ✓'].forEach((s, j) => tb.push(...textL(s, cx - 1.08, 4.85 - j * 0.17, 0.1, 1.25, 'white', at(0.75 + j * 0.06)).tubes));
    for (let i = 0; i < 5; i++) { const x = cx + 0.32 + i * 0.17; tb.push(T([[[x, 4.05], [x, 4.3 + i * 0.22]]], 'green', at(0.45 + i * 0.0625, i), { D: 0.024, ties: false })); }
    tb.push(T([[[cx + 0.2, 4.0], [cx + 1.12, 4.0]]], 'white', at(0.4), { D: 0.01, ties: false }));
  });
  mk(2, 'purple', 'CRM', ['#1a0a24', '#4a2a5a'], (cx, at, tb) => {
    tb.push(T([rrect(cx - 1.1, 4.0, cx + 1.1, 5.5, 0.08)], 'purple', at(0.1), { D: 0.012 }));
    tb.push(T([circ(cx - 0.72, 4.98, 0.22)], 'pink', at(0.25), { D: 0.013 }));
    tb.push(T([circ(cx - 0.72, 5.04, 0.07)], 'pink', at(0.28), { D: 0.01 }));
    tb.push(T([circ(cx - 0.72, 4.8, 0.13, 20, 160)], 'pink', at(0.3), { D: 0.01, ties: false }));
    tb.push(...textL('Ana', cx - 0.38, 5.3, 0.2, 0.8, 'pink', at(0.42)).tubes);
    ['Quer a proposta', 'até sexta.'].forEach((s, j) => tb.push(...textL(s, cx - 0.38, 4.98 - j * 0.17, 0.1, 1.4, 'white', at(0.6 + j * 0.06)).tubes));
    tb.push(...textL('✓ anotado', cx - 0.95, 4.38, 0.14, 1.2, 'green', at(1.05)).tubes);
  });
  mk(3, 'turq', 'NAVEGADOR', ['#081418', '#24434a'], (cx, at, tb) => {
    tb.push(T([rrect(cx - 1.1, 4.0, cx + 1.1, 5.52, 0.07)], 'turq', at(0.1), { D: 0.012 }));
    tb.push(T([[[cx - 1.08, 5.28], [cx + 1.08, 5.28]]], 'turq', at(0.15), { D: 0.01, ties: false }));
    ['pink', 'yellow', 'green'].forEach((g, i) => tb.push(T([circ(cx - 0.95 + i * 0.12, 5.4, 0.035)], g, at(0.2 + i * 0.05), { D: 0.009, ties: false })));
    tb.push(T([rrect(cx - 0.5, 5.34, cx + 1.0, 5.47, 0.05)], 'white', at(0.25), { D: 0.008, ties: false }));
    tb.push(...textL('Pedido 1042', cx - 0.95, 5.12, 0.13, 1.8, 'white', at(0.5)).tubes);
    ['Saiu hoje às 9h40,', 'entrega na quinta.'].forEach((s, j) => tb.push(...textL(s, cx - 0.95, 4.85 - j * 0.17, 0.1, 1.9, 'turq', at(0.95 + j * 0.06)).tubes));
    for (let i = 0; i < 8; i++) tb.push(T([[[cx - 0.95 + i * 0.24, 4.2], [cx - 0.95 + i * 0.24 + 0.18, 4.2]]], 'turq', (tn, t) => {
      const l = life(TN.fn(3) + 0.375 + 0.3, 1e9)(tn, t); const ph = Math.floor((tn - TN.fn(3) - 0.7) / 0.0625);
      return { ...l, p: l.p * (tn < TN.fn(3) + 1.2 ? (i <= ph ? 1 : 0.0) : (Math.floor(tn * 8) % 8 === i ? 0.35 : 1)) };
    }, { D: 0.02, ties: false }));
  });
  mk(4, 'white', 'GMAIL', ['#141018', '#3a3044'], (cx, at, tb) => {
    envelope(cx - 1.05, 4.15, 0.9, 0.66).forEach((s, i) => tb.push(T([s], 'white', at(0.12 + i * 0.06), { D: 0.014 })));
    tb.push(...textL('Resumo', cx + 0.0, 5.42, 0.15, 1.05, 'white', at(0.45)).tubes);
    ['dos e-mails', 'de hoje'].forEach((s, j) => tb.push(...textL(s, cx + 0.0, 5.1 - j * 0.17, 0.1, 1.05, 'white', at(0.6 + j * 0.06)).tubes));
    tb.push(T([rrect(cx + 0.0, 4.08, cx + 1.08, 4.44, 0.08)], 'pink', at(0.9), { D: 0.011 }));
    tb.push(...textC('URGENTE', cx + 0.54, 4.34, 0.14, 0.9, 'pink', (tn, t) => { const l = at(0.98)(tn, t); return { ...l, p: l.p * (tn > TN.fn(4) + 1.6 && Math.floor(tn * 4) % 2 ? 0.25 : 1) }; }).tubes);
  });
}
// ---------------------------------------------------------------- a casa (o alívio): cama, lua, telhado
{
  const on = life(TN.home - 0.5, 1e9), on2 = life(TN.home - 0.38, 1e9);
  const roof = T([[[-9.25, 2.45], [-8.05, 3.05], [-6.85, 2.45]]], 'white', on, { fil: 0.03 });
  const bed = T([[[-9.0, 0.95], [-9.0, 1.65], [-9.0, 1.25], [-7.1, 1.25], [-7.1, 1.5], [-7.1, 0.95]]], 'purple', on2, { fil: 0.03 });
  const pillow = T([rrect(-7.62, 1.28, -7.18, 1.42, 0.06)], 'white', on2, { D: 0.011, ties: false });
  const moon = T([[...circ(-7.35, 2.35, 0.22, 60, 300), ...circ(-7.25, 2.35, 0.17, 290, 70).reverse()]], 'yellow', life(TN.home - 0.25, 1e9), { D: 0.013 });
  sign('home', { x0: -9.4, y0: 0.75, x1: -6.7, y1: 3.15, col: '#140c1e', trim: '#3a2a4a' }, [roof, bed, pillow, moon]);
}
// ---------------------------------------------------------------- o painel do telhado: cartão final
const CARD_PAINT = [];
{
  const cx = 13.0, at = (d, i = 0) => life(TN.card + d, 1e9, { sd: 50 + i });
  const tubes = [];
  // ícone: quadrado azul pintado (#1f6feb) com "mb" em tubo branco e moldura de tubo azul
  tubes.push(T([rrect(cx - 0.62, 14.28, cx + 0.62, 15.46, 0.24)], 'agent', at(0.05), { D: 0.018 }));
  { const u = lineUnits('mb'), h = 0.82 / (u / 10); tubes.push(...textTubes('mb', cx - u / 20 * h, 14.86 + h * 0.3, h, 'white', at(0.15), { D: 0.022 }).tubes); }
  tubes.push(...textC('meu-bot', cx, 14.08, 0.56, 3.3, 'white', i => at(0.35 + i * 0.0625, i), { D: 0.02 }).tubes);
  const cta = textC('Testar grátis por 3 dias', cx, 12.58, 0.23, 3.1, 'green', i => at(0.85 + i * 0.03, i), { D: 0.014 });
  tubes.push(...cta.tubes, T([rrect(cx - 1.75, 12.08, cx + 1.75, 12.78, 0.18)], 'green', at(0.8), { D: 0.014 }));
  tubes.push(...textC('agentesgrok.com', cx, 11.62, 0.3, 3.2, 'pink', i => at(1.3 + i * 0.03, i), { D: 0.016 }).tubes);
  // moldura que corre (chaser) em 16 avos
  const bx = [BB.x0 + 0.08, BB.y0 + 0.08, BB.x1 - 0.08, BB.y1 - 0.08], per = 2 * (bx[2] - bx[0] + bx[3] - bx[1]), NS = 28;
  const ptAt = s => { s = ((s % per) + per) % per; const w = bx[2] - bx[0], h = bx[3] - bx[1];
    if (s < w) return [bx[0] + s, bx[1]]; s -= w; if (s < h) return [bx[2], bx[1] + s]; s -= h; if (s < w) return [bx[2] - s, bx[3]]; s -= w; return [bx[0], bx[3] - s]; };
  for (let i = 0; i < NS; i++) {
    const a = ptAt(i * per / NS + 0.04), b = ptAt((i + 1) * per / NS - 0.04);
    if (Math.abs(a[0] - b[0]) > 0.01 && Math.abs(a[1] - b[1]) > 0.01) continue;
    tubes.push(T([[a, b]], i % 2 ? 'yellow' : 'pink', (tn, t) => { const l = at(1.6)(tn, t); return { ...l, p: l.p * (Math.floor(tn * 8) % 4 === i % 4 ? 0.2 : 1) }; }, { D: 0.012, ties: false }));
  }
  CARD_PAINT.push(['O sistema operacional agêntico do empresário', cx, 13.3, 0.22, 3.2], ['Sem cartão de crédito', cx, 11.84, 0.22, 3.2], ['Para Mac com chip Apple (M1 ou mais novo)', cx, 10.86, 0.18, 3.2]);
  sign('card', { x0: BB.x0, y0: BB.y0, x1: BB.x1, y1: BB.y1, col: '#0a1626', trim: '#2c4058', roof: 9.6 }, tubes);
}
for (const s of SIGNS) for (const tb of s.tubes) if (!tb.pw) tb.pw = () => ({ p: 0, fill: 1 });

// ================================================================== personagens: um tubo por pose, trocado no compasso
const PS = 1.0, BS = 0.85;
function artTube(tb, s, ox, oy, gas, flip, opt = {}) {
  const sx = flip ? -s : s;
  return tubeFromStrokes([tb.p.map(([x, y]) => [ox + x * sx, oy + y * s])], { col: GAS[gas], coat: !CLEAR[gas], fil: opt.fil ?? 0.004, D: opt.D ?? 0.016, z: 0.05, ties: opt.ties ?? true, ends: true });
}
// dono
const OK_ = []; const K = (tn, pose, x, y, face = 1, o = {}) => OK_.push({ tn, pose, x, y, face, mv: o.mv ?? 0 });
{
  const typing = (a, b, dt = 0.25) => { let i = 0; for (let t = a; t < b - 1e-6; t += dt) K(t, i++ % 2 ? 'type_b' : 'type_a', OX, OY); };
  typing(0, 3.0);
  typing(3.0, 4.5, 0.125); K(4.5, 'look', OX, OY); K(5.0, 'phone', OX, OY); typing(6.0, 7.5, 0.125);
  K(7.5, 'look', OX, OY); typing(8.0, 9.5, 0.125); K(9.5, 'head', OX, OY); K(10.5, 'phone', OX, OY); K(11.0, 'head', OX, OY);
  K(11.5, 'phone', OX, OY); K(12.5, 'head', OX, OY); typing(13.5, 15.5, 0.125);
  typing(15.5, 19.5, 0.125);
  K(19.5, 'head', OX, OY); K(TN.sleep, 'slump', OX, OY);
  K(23.0, 'look', OX, OY); typing(23.5, 26.0, 0.125); K(26.0, 'look', OX, OY); K(26.5, 'up', OX, OY); K(27.0, 'look', OX, OY);
  K(28.0, 'look', OX, OY); K(29.0, 'up', OX, OY); K(29.75, 'look', OX, OY);
  K(30.5, 'look', OX, OY); K(TN.okIn, 'look', OX, OY); K(TN.okTap - 0.5, 'tap_up', OX, OY); K(TN.okTap, 'tap', OX, OY); K(TN.okTap + 0.5, 'up', OX, OY); K(TN.okTap + 1.25, 'look', OX, OY);
  // sai: levanta, anda pela placa, salta para a rua, anda para casa (para a esquerda, à beira d'água)
  K(TN.stand, 'stretch', OX + 0.05, OY, -1); K(TN.stand + 0.25, 'stand', OX, OY, -1);
  for (let i = 0; i < 4; i++) K(TN.stand + 0.5 + i * 0.125, 'walk_' + (1 + i % 4), OX - 0.12 - i * 0.13, OY, -1, { mv: 1 });
  K(46.875, 'jump', -1.55, OY + 0.15, -1, { mv: 1 }); K(47.0, 'jump', -1.95, 2.5, -1, { mv: 1 }); K(47.125, 'jump', -2.3, 1.2, -1, { mv: 1 }); K(47.25, 'land', -2.55, 0, -1, { mv: 1 });
  for (let i = 0; i < 12; i++) K(47.5 + i * 0.125, 'walk_' + (1 + i % 4), lerp(-2.75, -6.4, i / 11), 0, -1, { mv: 1 });
  K(49.0, 'stand', -6.6, 0, -1); K(49.25, 'jump', -7.1, 0.55, -1, { mv: 1 }); K(49.5, 'land', -7.6, 1.25, -1, { mv: 1 }); K(49.75, 'lie', -8.12, 1.17, 1);
}
const okAt = tn => { let i = 0; while (i + 1 < OK_.length && OK_[i + 1].tn <= tn) i++; return i; };
// agentes: 5 robôs azuis "mb"
const AG = [[], [], [], [], []];
const A_ = (i, tn, pose, x, y, face = 1, o = {}) => AG[i].push({ tn, pose, x, y, face, s: o.s ?? BS, hide: !!o.hide, z: o.z ?? 0.05 });
{
  const deskX = [-0.18, 0.12, 0.42, 0.72, 1.0];
  for (let i = 0; i < 5; i++) {
    A_(i, 0, 'stand', 0, -50, 1, { hide: true });
    const t0 = TN.ag(i);
    A_(i, t0, 'up', deskX[i], DESK, 1, { s: 0.7 }); A_(i, t0 + 0.25, 'stand', deskX[i], DESK, 1, { s: 0.7 });
    for (let k = 0; t0 + 0.5 + k * 0.25 < TN.agOut(i); k++) A_(i, t0 + 0.5 + k * 0.25, k % 2 ? 'blink' : 'wave', deskX[i], DESK, 1, { s: 0.7 });
    const o = TN.agOut(i);
    A_(i, o, 'crouch', deskX[i], DESK, 1, { s: 0.7 }); A_(i, o + 0.125, 'fly', deskX[i] + 0.6, 4.6, 1, { s: 0.7 }); A_(i, o + 0.25, 'fly', deskX[i] + 1.5, 5.0, 1, { s: 0.7 });
    A_(i, o + 0.375, 'fly', 0, -50, 1, { hide: true });
    // chega na sua placa
    const s = TN.fn(i), cx = FN_X[i], tx = cx + 0.72;
    A_(i, s, 'fly', cx - 1.4, 6.5); A_(i, s + 0.125, 'fly', cx - 0.5, 6.6); A_(i, s + 0.25, 'fly', tx - 0.2, 6.2);
    A_(i, s + 0.375, 'crouch', tx, 5.62); A_(i, s + 0.5, 'up', tx, 5.62);
    for (let k = 0; k < 10; k++) A_(i, s + 0.75 + k * 0.125, k % 2 ? 'type_b' : 'type', tx, 5.62);
    for (let k = 0; k < 120; k++) { const tt = s + 2.0 + k * 0.5; if (i === 0 && tt >= 41.6 && tt < 46.5) continue; if (i === 1 && tt >= TN.card - 0.6) break;
      A_(i, tt, ['stand', 'type', 'type_b', 'blink', 'wave', 'type'][(k + i * 2) % 6], tx, 5.62); }
  }
  // agente 0 leva o pedido de OK até o dono
  AG[0] = AG[0].filter(k => !(k.tn >= 41.6 && k.tn < 46.5));
  A_(0, 41.62, 'fly', 2.2, 9.2); A_(0, 41.75, 'fly', 1.6, 9.0); A_(0, 41.875, 'crouch', 1.18, 8.6); A_(0, 42.1, 'point', 1.18, 8.6, -1);
  A_(0, TN.okTap, 'up', 1.18, 8.6); A_(0, TN.okTap + 0.5, 'wave', 1.18, 8.6); A_(0, 45.5, 'stand', 1.18, 8.6);
  A_(0, 46.5, 'fly', 2.6, 8.0); A_(0, 46.625, 'fly', 4.5, 6.8); A_(0, 46.75, 'crouch', FN_X[0] + 0.72, 5.62);
  for (let k = 0; k < 24; k++) A_(0, 47.0 + k * 0.5, ['type', 'type_b', 'stand', 'blink'][k % 4], FN_X[0] + 0.72, 5.62);
  AG[0].sort((a, b) => a.tn - b.tn);
  // agente 1 sobe ao painel do telhado no fim
  A_(1, TN.card - 0.5, 'fly', 10.2, 11.0); A_(1, TN.card - 0.375, 'fly', 11.4, 14.2); A_(1, TN.card - 0.25, 'fly', 12.6, 15.9); A_(1, TN.card - 0.125, 'crouch', 14.1, BB.y1);
  for (let k = 0; k < 14; k++) A_(1, TN.card + k * 0.5, k % 2 ? 'blink' : 'wave', 14.1, BB.y1);
}
const agAt = (i, tn) => { const L = AG[i]; let j = 0; while (j + 1 < L.length && L[j + 1].tn <= tn) j++; return L[j]; };
// cliente na porta (espera)
const CL = [];
{
  const C = (tn, pose, x, face, mv = 0) => CL.push({ tn, pose, x, face, mv });
  C(0, 'wait', 99, 1);
  for (let i = 0; i < 5; i++) C(TN.cli0 + i * 0.125, 'walk_' + (1 + i % 4), lerp(3.3, 2.0, i / 4), -1, 1);
  C(16.25, 'wait', 1.95, -1);
  for (let k = 0; k < 6; k++) C(16.5 + k * 0.25, k % 2 ? 'wait' : 'tap_a', 1.95, -1);
  C(18.0, 'watch', 1.95, -1); C(18.5, 'wait', 1.95, -1);
  for (let i = 0; i < 8; i++) C(18.75 + i * 0.125, 'walk_' + (1 + i % 4), lerp(2.1, 3.6, i / 7), 1, 1);
  C(19.75, 'wait', 99, 1);
}
const clAt = tn => { let i = 0; while (i + 1 < CL.length && CL[i + 1].tn <= tn) i++; return CL[i]; };
const cache = new Map();
function cached(key, fn) { if (cache.has(key)) return cache.get(key); if (cache.size > 900) cache.clear(); const v = fn(); cache.set(key, v); return v; }
function ownerTubes(k) {
  return cached(['o', k.pose, k.x.toFixed(3), k.y.toFixed(3), k.face].join('|'), () => {
    const P = ART.owner[k.pose], fl_ = k.face < 0;
    return { outline: artTube(P.outline, PS, k.x, k.y, HUE.dono, fl_, { D: 0.017 }), eye: artTube(P.eye, PS, k.x, k.y, 'white', fl_, { D: 0.012, ties: false }),
      brow: P.brow ? artTube(P.brow, PS, k.x, k.y, HUE.dono, fl_, { D: 0.011, ties: false }) : null, head: [k.x + P.head[0] * PS * k.face, k.y + P.head[1] * PS] };
  });
}
function clientTubes(k) {
  return cached(['c', k.pose, k.x.toFixed(3), k.face].join('|'), () => {
    const P = ART.client[k.pose], fl_ = k.face < 0;
    return { outline: artTube(P.outline, PS, k.x, 0, HUE.cliente, fl_, { D: 0.017 }), eye: artTube(P.eye, PS, k.x, 0, 'white', fl_, { D: 0.012, ties: false }),
      brow: P.brow ? artTube(P.brow, PS, k.x, 0, HUE.cliente, fl_, { D: 0.011, ties: false }) : null, head: [k.x + P.head[0] * PS * k.face, P.head[1] * PS] };
  });
}
function botTubes(k) {
  return cached(['b', k.pose, k.x.toFixed(3), k.y.toFixed(3), k.face, k.s].join('|'), () => {
    const P = ART.bot[k.pose], s = k.s, fl_ = k.face < 0;
    const out = { outline: artTube(P.outline, s, k.x, k.y, 'agent', fl_, { D: 0.016 * s / 0.85 }), eyes: P.eyes.map(e => artTube(e, s, k.x, k.y, 'white', fl_, { D: 0.012 * s / 0.85, ties: false })) };
    const u = lineUnits('mb'), h = 0.15 * s / (u / 10), cy = k.y + P.chest[1] * s;
    out.mb = layoutLine('mb', k.x - u / 20 * h, cy + h * 0.3, h).units.map(un => tubeFromStrokes(un.strokes, { col: GAS.white, coat: true, D: 0.0085 * s / 0.85, fil: 0.003, ties: false }));
    out.top = [k.x, k.y + 0.68 * s];
    return out;
  });
}

// ================================================================== câmera: chaves por cena (tempo relativo ao início da cena), sem cortes
// [dt, lx, ly, K (px/m), E (altura do olho)]
const CAMK = {
  abre: [[0, 0.25, -0.55, 300, 1.6], [0.9, 0.15, -0.3, 300, 1.6], [2.1, -0.2, 3.2, 350, 1.6], [3.0, -0.35, 4.15, 380, 1.6]],
  whats: [[0.6, -1.4, 4.4, 335, 1.6], [2.5, -1.5, 4.95, 340, 1.6], [4.5, -1.45, 5.45, 330, 1.6]],
  emails: [[0.7, 1.4, 4.7, 332, 1.6], [2.2, 1.5, 5.2, 340, 1.6], [4.0, 1.42, 5.6, 330, 1.6]],
  contas: [[0.6, 0.05, 5.3, 430, 1.6], [2.2, 0.15, 5.55, 450, 1.6], [4.0, 0.0, 5.0, 410, 1.6]],
  espera: [[0.8, 1.05, 1.55, 400, 1.6], [2.3, 1.15, 1.5, 425, 1.6], [4.0, 1.4, 1.45, 415, 1.6]],
  noite: [[0.8, -1.25, 5.7, 355, 1.6], [2.0, -1.05, 5.35, 345, 1.6], [3.5, -0.55, 4.35, 440, 1.6]],
  ordem: [[0.5, -0.45, 4.35, 440, 1.6], [1.6, 0.0, 6.7, 360, 1.6], [5.0, 0.0, 6.95, 382, 1.6]],
  agentes: [[0.45, -0.05, 4.55, 430, 1.6], [1.9, 0.25, 4.65, 410, 1.6], [2.5, 1.9, 4.85, 370, 1.6]],
  fW: [[0.3, FN_X[0] - 0.15, 4.85, 340, 1.6], [2.2, FN_X[0] + 0.22, 4.95, 348, 1.6]],
  fF: [[0.3, FN_X[1] - 0.15, 4.85, 340, 1.6], [2.2, FN_X[1] + 0.22, 4.95, 348, 1.6]],
  fC: [[0.3, FN_X[2] - 0.15, 4.85, 340, 1.6], [2.2, FN_X[2] + 0.22, 4.95, 348, 1.6]],
  fN: [[0.3, FN_X[3] - 0.15, 4.85, 340, 1.6], [2.2, FN_X[3] + 0.22, 4.95, 348, 1.6]],
  fG: [[0.3, FN_X[4] - 0.15, 4.85, 340, 1.6], [2.2, FN_X[4] + 0.22, 4.95, 348, 1.6]],
  ok: [[0.45, 0.05, 6.8, 318, 1.6], [2.2, 0.05, 6.72, 326, 1.6], [4.5, 0.0, 6.5, 332, 1.6]],
  sai: [[0.6, -1.0, 3.6, 380, 1.6], [1.3, -2.0, 1.4, 360, 0.9], [2.0, -3.4, 0.45, 340, 0.3], [3.0, -5.6, 0.45, 340, 0.3]],
  alivio: [[0.4, -7.7, 1.1, 380, 0.6], [1.2, -7.9, 1.9, 400, 1.2], [3.0, 1.0, 6.5, 80, 1.6]],
  fim: [[1.0, 13.24, 13.02, 250, 1.6], [5.5, 13.3, 13.06, 254, 1.6]],
};
const CAM = (() => {
  const keys = [];
  for (const [k] of BASE) if (ON[k]) for (const [dt, lx, ly, K_, E] of CAMK[k]) keys.push([S0[k] + dt, lx, ly, Math.log(K_), E]);
  keys.sort((a, b) => a[0] - b[0]);
  return track(keys.filter((k, i) => i === 0 || k[0] > keys[i - 1][0] + 1e-3));
})();
function cam(t) {
  let [lx, ly, lk, E] = CAM(t);
  lx += 0.012 * Math.sin(t * 1.3) + 0.006 * Math.sin(t * 2.9 + 2); ly += 0.01 * Math.sin(t * 1.7 + 1);     // respiração de câmera na mão
  const K = Math.exp(lk);
  return { lx, ly, K, E, D: F / K };
}

// ================================================================== camadas (Canvas 2D) -> gl.js
const mkc = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const TOP = 2 * H, CHT = H + TOP;
const EW = W >> 1, EH = CHT >> 1;
const C = { prof: mkc(W, CHT), tcol: mkc(W, CHT), ovl: mkc(W, CHT), add: mkc(W, CHT), emit: mkc(EW, EH), rain: mkc(W, H) };
const X = Object.fromEntries(Object.entries(C).map(([k, c]) => [k, c.getContext('2d')]));
const rgb = (c, m = 1) => `rgb(${Math.round(clamp(c[0] * m) * 255)},${Math.round(clamp(c[1] * m) * 255)},${Math.round(clamp(c[2] * m) * 255)})`;
function tfStreet(c, z) { const d = c.D - z; if (d < 0.15) return null; const Kz = F / d; return { m: [Kz, 0, 0, -Kz, W / 2 - c.lx * Kz, TOP + H / 2 + c.K * (c.ly - c.E) + Kz * c.E], K: Kz }; }
function setT(ctx, tf) { const m = tf.m; ctx.setTransform(m[0], m[1], m[2], m[3], m[4], m[5]); }
function setE(tf) { const m = tf.m; X.emit.setTransform(m[0] / 2, m[1] / 2, m[2] / 2, m[3] / 2, m[4] / 2, m[5] / 2); }
function wtext(ctx, str, x, y, size, font, maxW) {
  ctx.save(); ctx.font = font.replace('#', '100px'); let s = size / 100; const w = ctx.measureText(str).width * s; if (maxW && w > maxW) s *= maxW / w;
  ctx.translate(x, y); ctx.scale(s, -s); ctx.textAlign = 'center'; ctx.fillText(str, 0, 0); ctx.restore();
}
const MAT = { clear: 0, coat: 85, paint: 170, metal: 255 };
function bands(ctx, path, D, K, mat) {
  const N = clamp(Math.round(D * K / 2.2), 2, 28);
  for (let i = 0; i < N; i++) {
    const f = 1 - i / N, r = 1 - (i + 0.5) / N, h = Math.sqrt(Math.max(0, 1 - r * r));
    ctx.strokeStyle = `rgb(${Math.round((0.1 + 0.9 * h) * 255)},${mat},0)`; ctx.lineWidth = Math.max(D * f, (i ? 0.6 : 1.3) / K); ctx.stroke(path);
  }
}
function dome(ctx, x, y, R, K, mat) {
  const N = clamp(Math.round(R * 2 * K / 2.2), 2, 24);
  for (let i = 0; i < N; i++) { const f = 1 - i / N, r = 1 - (i + 0.5) / N, h = Math.sqrt(Math.max(0, 1 - r * r)); ctx.fillStyle = `rgb(${Math.round((0.1 + 0.9 * h) * 255)},${mat},0)`; ctx.beginPath(); ctx.arc(x, y, Math.max(R * f, 0.7 / K), 0, 6.2832); ctx.fill(); }
}
// passo 0: dobras pintadas (atrás); passo 1: traços acesos, amarras, eletrodos. st.fill acende do começo do tubo
function drawTube(Tb, tf, st, pass, opt = {}) {
  const K = tf.K, D = Tb.D, P = X.prof, Cc = X.tcol, E = X.emit;
  const p = st.p, col = st.col || Tb.col, lit1 = Tb.len * st.fill;
  setT(P, tf); setT(Cc, tf); setE(tf);
  P.lineCap = Cc.lineCap = E.lineCap = 'round'; P.lineJoin = Cc.lineJoin = E.lineJoin = 'round';
  const glassTo = opt.glassTo ?? Tb.len;
  for (const g of Tb.paths) {
    if (g.paint !== (pass === 0)) continue;
    if (g.a >= glassTo) continue;
    const mat = g.paint ? MAT.paint : Tb.coat ? MAT.coat : MAT.clear;
    if (glassTo < Tb.len && g.b > glassTo) { P.setLineDash([0, 0, glassTo - g.a, 1e4]); Cc.setLineDash([0, 0, glassTo - g.a, 1e4]); }
    bands(P, g.path, D, K, mat);
    Cc.strokeStyle = '#000'; Cc.lineWidth = D + 1 / K; Cc.stroke(g.path);
    P.setLineDash([]); Cc.setLineDash([]);
    if (g.paint) continue;
    const a = g.a, b = Math.min(g.b, lit1);
    if (b <= a || p < 0.003) continue;
    const dash = b < g.b ? [0, 0, b - a, 1e4] : [];
    Cc.setLineDash(dash); Cc.strokeStyle = rgb(col, p); Cc.lineWidth = D + 0.5 / K; Cc.stroke(g.path);
    E.setLineDash(dash); E.globalAlpha = Math.min(1, p);
    E.strokeStyle = rgb(col, 0.55 * Math.max(1, p)); E.lineWidth = Math.max(D * 1.9, 2.4 / K); E.stroke(g.path);
    E.strokeStyle = rgb(col, Math.max(1, p)); E.lineWidth = Math.max(D * 0.8, 1.2 / K); E.stroke(g.path);
    E.globalAlpha = 1;
  }
  Cc.setLineDash([]); E.setLineDash([]);
  if (pass === 1 && glassTo >= Tb.len) {
    if (Tb.ties && !opt.noTies) {
      P.strokeStyle = 'rgb(150,255,0)'; P.lineWidth = Math.max(D * 0.11, 0.7 / K); P.lineCap = 'butt'; P.beginPath();
      for (const [x, y, tx, ty] of Tb.tiesAt) { P.moveTo(x - ty * D * 0.62, y + tx * D * 0.62); P.lineTo(x + ty * D * 0.62, y - tx * D * 0.62); }
      P.stroke(); P.lineCap = 'round';
    }
    if (Tb.ends) [Tb.pts[0], Tb.pts[Tb.pts.length - 1]].forEach((q, i) => {
      if (!Tb.caps[i]) return;
      const cr = D * (D < 0.013 ? 0.62 : 0.78); dome(P, q[0], q[1], cr, K, MAT.paint);
      Cc.fillStyle = '#000'; Cc.beginPath(); Cc.arc(q[0], q[1], cr * 1.02, 0, 6.2832); Cc.fill();
    });
  }
}
function rect(ctx, x0, y0, x1, y1) { ctx.fillRect(x0, y0, x1 - x0, y1 - y0); }
const clockHM = tn => {
  if (tn < NOM.noite) return lerp(21 * 60 + 40, 23 * 60 + 5, tn / NOM.noite);
  if (tn < NOM.noite + 1.5) return lerp(23 * 60 + 5, 26 * 60 + 10, ss(seg(tn, NOM.noite + 0.2, NOM.noite + 1.5)));
  return 26 * 60 + 10 + (tn - NOM.noite - 1.5) * 1.2;
};
function drawClock(O, [x, y, r], tn) {
  O.fillStyle = '#d8d2c2'; O.beginPath(); O.arc(x, y, r, 0, 6.2832); O.fill();
  O.fillStyle = '#b8b2a2'; O.beginPath(); O.arc(x, y, r * 0.95, 0, 6.2832); O.fill();
  O.fillStyle = '#d6d0c0'; O.beginPath(); O.arc(x, y, r * 0.92, 0, 6.2832); O.fill();
  O.strokeStyle = '#1a1a1a';
  for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6; O.lineWidth = k % 3 ? 0.012 : 0.026; O.beginPath(); O.moveTo(x + Math.sin(a) * r * 0.76, y + Math.cos(a) * r * 0.76); O.lineTo(x + Math.sin(a) * r * 0.88, y + Math.cos(a) * r * 0.88); O.stroke(); }
  const m = clockHM(tn), ah = (m / 60 % 12) / 12 * 2 * Math.PI, am = (m % 60) / 60 * 2 * Math.PI;
  O.lineCap = 'round'; O.strokeStyle = '#141414';
  O.lineWidth = 0.03; O.beginPath(); O.moveTo(x, y); O.lineTo(x + Math.sin(ah) * r * 0.5, y + Math.cos(ah) * r * 0.5); O.stroke();
  O.lineWidth = 0.018; O.beginPath(); O.moveTo(x, y); O.lineTo(x + Math.sin(am) * r * 0.76, y + Math.cos(am) * r * 0.76); O.stroke();
  O.fillStyle = '#141414'; O.beginPath(); O.arc(x, y, 0.022, 0, 6.3); O.fill(); O.lineCap = 'butt';
}
function drawFacade(c, tn, t) {
  const tf = tfStreet(c, 0); if (!tf) return;
  const O = X.ovl, Ad = X.add; setT(O, tf); setT(Ad, tf); setE(tf);
  const vx0 = c.lx - W / 2 / tf.K - 1, vx1 = c.lx + W / 2 / tf.K + 1, vis = (a, b) => b > vx0 && a < vx1;
  X.emit.globalCompositeOperation = 'lighter';
  for (const [x0, y0, x1, y1, kind, lc, grp] of FRONTS) {
    if (!vis(x0, x1)) continue;
    O.fillStyle = '#26262a'; rect(O, x0 - 0.06, y0 - 0.02, x1 + 0.06, y1 + 0.06);
    if (kind !== 'shutter') { O.fillStyle = '#3a3a3e'; rect(O, x0 - 0.1, 2.42, x1 + 0.1, 2.68); O.fillStyle = '#2a2a2e'; rect(O, x0 - 0.1, 2.42, x1 + 0.1, 2.45); }
    if (kind === 'shutter') {
      O.fillStyle = '#5a5a5c'; rect(O, x0, 0, x1, y1);
      for (let y = 0.04; y < y1; y += 0.075) { O.fillStyle = 'rgba(20,20,22,0.55)'; rect(O, x0, y, x1, y + 0.012); O.fillStyle = 'rgba(160,160,165,0.25)'; rect(O, x0, y + 0.014, x1, y + 0.022); }
      O.fillStyle = '#3c3c3e'; rect(O, x0, 0, x1, 0.06); continue;
    }
    O.fillStyle = '#050608'; rect(O, x0, y0, x1, y1);
    O.fillStyle = '#2c2c30';
    if (kind === 'win') { const n = Math.max(1, Math.round((x1 - x0) / 1.3)); for (let k = 1; k < n; k++) { const xx = x0 + (x1 - x0) * k / n; rect(O, xx - 0.03, y0, xx + 0.03, y1); } }
    else rect(O, x0 + 0.04, 1.0, x1 - 0.04, 1.06);
    let on = 0.55;
    if (grp === 'own') on *= tn < TN.office ? 0.15 : (ON.espera && tn >= TN.aberto[2] && tn < TN.okIn - 0.5) ? 0.25 : 1;
    if (lc && on > 0) {
      const gr = Ad.createLinearGradient(0, y1, 0, y0); gr.addColorStop(0, rgb(lc, 0.42 * on)); gr.addColorStop(0.3, rgb(lc, 0.18 * on)); gr.addColorStop(1, rgb(lc, 0.05 * on));
      Ad.fillStyle = gr; rect(Ad, x0 + 0.02, y0 + 0.02, x1 - 0.02, y1 - 0.02);
      for (let xx = x0 + 0.35; xx < x1 - 0.2; xx += 0.9) { const lg = Ad.createRadialGradient(xx, y1 - 0.12, 0, xx, y1 - 0.12, 0.5); lg.addColorStop(0, rgb(lc, 1.5 * on)); lg.addColorStop(0.15, rgb(lc, 0.45 * on)); lg.addColorStop(1, rgb(lc, 0)); Ad.fillStyle = lg; rect(Ad, xx - 0.5, y1 - 0.62, xx + 0.5, y1 - 0.02); }
      Ad.fillStyle = '#000';
      if (grp === 'own' && kind === 'win') { rect(Ad, x0, 0.35, x1, 0.95); for (const sx of [-2.2, -1.2]) rect(Ad, sx, 0.95, sx + 0.5, 1.35); }   // balcão e prateleira
      X.emit.fillStyle = rgb(lc, 0.22 * on); rect(X.emit, x0, y0, x1, y1);
    }
    O.fillStyle = 'rgba(120,130,150,0.06)'; O.beginPath(); O.moveTo(x0 + 0.2, y0); O.lineTo(x0 + 0.6, y0); O.lineTo(x0 + 1.1, y1); O.lineTo(x0 + 0.7, y1); O.fill();
  }
  for (const [x0, y0, x1, y1, lit, i] of UPPER) {
    if (!vis(x0, x1)) continue;
    O.fillStyle = '#323034'; rect(O, x0 - 0.08, y0 - 0.1, x1 + 0.08, y1 + 0.06);
    O.fillStyle = '#07080b'; rect(O, x0, y0, x1, y1);
    O.fillStyle = '#2a2a2e'; rect(O, (x0 + x1) / 2 - 0.025, y0, (x0 + x1) / 2 + 0.025, y1); rect(O, x0, y0 + 0.62, x1, y0 + 0.66);
    const offT = TN.home + 0.8 + hsh(i * 3.3) * 2.0;
    if (lit && tn < offT) {
      const gr = Ad.createLinearGradient(0, y0, 0, y1); gr.addColorStop(0, rgb(lit, 0.18)); gr.addColorStop(1, rgb(lit, 0.32));
      Ad.fillStyle = gr; rect(Ad, x0 + 0.03, y0 + 0.03, x1 - 0.03, y1 - 0.03); Ad.fillStyle = '#000'; rect(Ad, x0 + 0.03, y0 + 0.03, x0 + 0.03 + (x1 - x0) * 0.28, y1 - 0.03);
      X.emit.fillStyle = rgb(lit, 0.18); rect(X.emit, x0, y0, x1, y1);
    }
  }
  for (const [x, y] of AC) {
    if (!vis(x - 1, x + 1)) continue;
    O.fillStyle = '#8a8a86'; rect(O, x - 0.4, y - 0.28, x + 0.4, y + 0.28);
    O.fillStyle = '#5a5a58'; O.beginPath(); O.arc(x + 0.12, y, 0.2, 0, 6.3); O.fill();
    O.strokeStyle = '#3a3a38'; O.lineWidth = 0.012; for (let k = -3; k <= 3; k++) { O.beginPath(); O.moveTo(x + 0.12 + k * 0.05, y - 0.2); O.lineTo(x + 0.12 + k * 0.05, y + 0.2); O.stroke(); }
  }
  for (const x of PIPES) if (vis(x, x)) { O.fillStyle = '#3a3836'; rect(O, x - 0.05, 0, x + 0.05, 9.0); O.fillStyle = '#2a2826'; for (let y = 0.6; y < 9; y += 1.2) rect(O, x - 0.07, y, x + 0.07, y + 0.05); }
  // placas: fundo pintado, borda, parafusos
  for (const sg of SIGNS) {
    const b = sg.board;
    if (sg.roofSign && vis(sg.roofSign.x0, sg.roofSign.x1)) {     // armação do letreiro do telhado
      const r = sg.roofSign; O.strokeStyle = '#2a2a2c'; O.lineWidth = 0.04;
      for (let x = r.x0; x <= r.x1 + 1e-6; x += (r.x1 - r.x0) / 6) { O.beginPath(); O.moveTo(x, r.y); O.lineTo(x, r.top + 0.1); O.stroke(); }
      O.beginPath(); O.moveTo(r.x0, r.top - 0.05); O.lineTo(r.x1, r.top - 0.05); O.moveTo(r.x0, r.y + 0.05); O.lineTo(r.x1, r.y + 0.05); O.stroke();
    }
    if (!b || !vis(b.x0, b.x1)) continue;
    if (b.roof) { O.strokeStyle = '#26262a'; O.lineWidth = 0.06; for (const x of [b.x0 + 0.4, (b.x0 + b.x1) / 2, b.x1 - 0.4]) { O.beginPath(); O.moveTo(x, b.roof); O.lineTo(x, b.y0); O.stroke(); O.beginPath(); O.moveTo(x - 0.35, b.roof); O.lineTo(x, b.y0 + 0.4); O.lineTo(x + 0.35, b.roof); O.stroke(); } }
    O.fillStyle = b.trim; rect(O, b.x0 - 0.035, b.y0 - 0.035, b.x1 + 0.035, b.y1 + 0.035);
    O.fillStyle = b.col; rect(O, b.x0, b.y0, b.x1, b.y1);
    O.fillStyle = 'rgba(0,0,0,0.25)'; for (let k = 0; k < 5; k++) { const xx = b.x0 + (b.x1 - b.x0) * hsh(k * 2.1 + b.x0); rect(O, xx, b.y0, xx + 0.012, b.y0 + (b.y1 - b.y0) * (0.3 + 0.5 * hsh(k + b.y0))); }
    O.fillStyle = 'rgba(200,200,200,0.35)'; for (const [rx, ry] of [[b.x0 + 0.05, b.y0 + 0.05], [b.x1 - 0.05, b.y0 + 0.05], [b.x0 + 0.05, b.y1 - 0.05], [b.x1 - 0.05, b.y1 - 0.05]]) { O.beginPath(); O.arc(rx, ry, 0.012, 0, 6.3); O.fill(); }
  }
  // transformadores
  for (const [x, y] of [[-1.72, 2.85], [3.3, 2.85], [FN_X[1] + 1.45, 3.15], [FN_X[3] + 1.45, 3.15], [-6.55, 0.6]]) if (vis(x - 0.3, x + 0.3)) { O.fillStyle = '#4c4e50'; rect(O, x - 0.12, y - 0.18, x + 0.12, y + 0.18); O.fillStyle = '#2c2e30'; rect(O, x - 0.12, y + 0.14, x + 0.12, y + 0.18); }
  if (vis(CLOCK[0] - 0.5, CLOCK[0] + 0.5)) drawClock(O, CLOCK, tn);
  // papel: boletos colados na placa das contas (somem quando o financeiro resolve)
  if (ON.contas) BILLS.forEach(([bx, by, rot], k) => {
    const t0 = TN.bill(k), t1 = NOM.fF + 0.55 + k * 0.0625; if (tn < t0 || tn >= t1 || !vis(bx - 0.5, bx + 0.5)) return;
    const sc = tn < t0 + 0.06 ? 1.25 : 1;
    O.save(); O.translate(bx, by); O.rotate(rot); O.scale(sc, sc);
    O.fillStyle = 'rgba(0,0,0,0.35)'; rect(O, -0.19, -0.15, 0.23, 0.13);
    O.fillStyle = '#e9e3d2'; rect(O, -0.21, -0.13, 0.21, 0.15);
    O.fillStyle = '#2a2622'; O.save(); O.scale(1, -1); O.font = '700 9px Barlow'; O.scale(0.01, 0.01); O.fillText('BOLETO', -17, -5); O.restore();
    for (let j = 0; j < 22; j++) rect(O, -0.17 + j * 0.016, -0.1, -0.17 + j * 0.016 + (hsh(j + k * 9) > 0.5 ? 0.008 : 0.004), -0.02);
    O.restore();
  });
  // papel do "Aguardando você", preso na placa da ordem
  if (tn >= TN.okIn + 0.2 && vis(-1.4, 1.4)) {
    const pop = tn < TN.okIn + 0.27 ? 1.06 : 1;
    O.save(); O.translate(0, 7.72); O.scale(pop, pop); O.rotate(-0.008);
    O.fillStyle = 'rgba(0,0,0,0.4)'; rect(O, -1.33, -0.37, 1.37, 0.37);
    O.fillStyle = '#efe9da'; rect(O, -1.36, -0.34, 1.36, 0.38);
    O.fillStyle = '#9a2a24'; O.beginPath(); O.arc(-1.26, 0.3, 0.025, 0, 6.3); O.arc(1.26, 0.3, 0.025, 0, 6.3); O.fill();
    O.fillStyle = '#1c1a1e';
    wtext(O, 'A Ana pediu a proposta. Montei com a sua', 0, 0.11, 0.135, '600 # Inter', 2.55);
    wtext(O, 'tabela: R$ 2.400 em 3 vezes. Envio?', 0, -0.13, 0.135, '600 # Inter', 2.55);
    O.restore();
    X.add.save(); setT(X.add, tf); X.add.globalCompositeOperation = 'lighter'; X.add.fillStyle = 'rgba(40,36,30,1)'; rect(X.add, -1.36, 7.38, 1.36, 8.1); X.add.restore();
  }
  // cartão final: tinta no painel do telhado
  if (tn >= TN.card - 1 && vis(BB.x0, BB.x1)) {
    O.fillStyle = '#1f6feb'; O.beginPath(); O.roundRect(13.0 - 0.58, 14.32, 1.16, 1.1, 0.22); O.fill();
    O.fillStyle = 'rgba(238,234,226,0.96)';
    for (const [s, x, y, sz, mw] of CARD_PAINT) wtext(O, s, x, y, sz, '700 # Barlow', mw);
    X.add.save(); setT(X.add, tf); X.add.globalCompositeOperation = 'lighter'; X.add.fillStyle = 'rgba(22,62,150,1)'; rect(X.add, 13.0 - 0.58, 14.32, 13.0 + 0.58, 15.42);
    X.add.fillStyle = 'rgba(120,118,110,1)';
    for (const [s, x, y, sz, mw] of CARD_PAINT) wtext(X.add, s, x, y, sz, '700 # Barlow', mw);
    X.add.restore();
  }
}
function spark(c, [ex, ey], age, life_, R = 0.02, n = 14) {
  const tf = tfStreet(c, 0.05); if (!tf || age < 0 || age > life_) return;
  const a = 1 - age / life_;
  setT(X.add, tf); X.add.globalCompositeOperation = 'lighter';
  const g = X.add.createRadialGradient(ex, ey, 0, ex, ey, R); g.addColorStop(0, `rgba(235,245,255,${a})`); g.addColorStop(0.4, `rgba(170,190,255,${0.5 * a})`); g.addColorStop(1, 'rgba(100,120,255,0)');
  X.add.fillStyle = g; X.add.beginPath(); X.add.arc(ex, ey, R, 0, 6.3); X.add.fill();
  X.add.strokeStyle = `rgba(255,240,210,${a})`; X.add.lineWidth = Math.max(0.0012, 1 / tf.K); X.add.lineCap = 'round';
  for (let i = 0; i < n; i++) { const an = hsh(i * 3.1 + ex) * 6.28, v = (0.3 + hsh(i * 7.7) * 0.5) * R / 0.02, dt = age + 0.02, x = ex + Math.cos(an) * v * dt, y = ey + Math.sin(an) * v * dt - 4.9 * dt * dt; X.add.beginPath(); X.add.moveTo(x, y); X.add.lineTo(x - Math.cos(an) * 0.4 * R, y - Math.sin(an) * 0.4 * R); X.add.stroke(); }
  setE(tf); X.emit.fillStyle = `rgba(200,220,255,${a})`; X.emit.beginPath(); X.emit.arc(ex, ey, R * 0.6, 0, 6.3); X.emit.fill();
  X.add.globalCompositeOperation = 'source-over';
}
// chuva
const NR = 7000;
const RAIN = Array.from({ length: NR }, (_, i) => [lerp(-14, 26, hsh(i * 1.13)), lerp(0.05, 12, Math.pow(hsh(i * 2.71 + 5), 0.9)), hsh(i * 3.97 + 1) * 6, 6.5 + hsh(i * 5.3) * 2.0]);
const rainAmt = tn => tn < NOM.noite ? 0.75 : tn < 23 ? 1.0 : tn < TN.home ? 0.7 : lerp(0.7, 0.45, seg(tn, TN.home, TN.home + 2));
function drawRain(c, tn, t) {
  const R = X.rain; R.setTransform(1, 0, 0, 1, 0, 0); R.clearRect(0, 0, W, H);
  const amt = rainAmt(tn); if (amt <= 0) return;
  const c0 = H / 2 + c.K * (c.ly - c.E);
  R.lineCap = 'round';
  const buckets = [[], [], []], n = Math.floor(NR * amt);
  for (let i = 0; i < n; i++) {
    const [x, z, y0, v] = RAIN[i];
    const dist = c.D - z; if (dist < 0.15) continue;
    const top = c.ly + (H / 2) / c.K + 2, span = Math.max(6, top + 1);
    const y = top - ((y0 / 6 * span + v * t) % span);
    if (y < -0.05) continue;
    const kd = F / dist, sx = W / 2 + (x - c.lx) * kd; if (sx < -20 || sx > W + 20) continue;
    const sy = c0 - (y - c.E) * kd, len = v * 0.018 * kd;
    if (sy < -len || sy - len > H) continue;
    const wpx = 0.0025 * kd, b = wpx < 1.6 ? 0 : wpx < 5 ? 1 : 2;
    buckets[b].push(sx, sy - len, sx, sy);
  }
  // chuva bem perto da lente: riscos largos e suaves (dão profundidade e vida a todo o quadro)
  const nf = Math.floor(300 * amt);
  for (let i = 0; i < nf; i++) {
    const dist = lerp(0.7, 2.6, hsh(i * 9.13 + 2)), kd = F / dist, v = 6.5 + hsh(i * 4.1) * 2;
    const sx = (hsh(i * 7.7 + 1) * 1.3 - 0.15) * W + (c.lx * kd * 0.02) % W;
    const span = (H + 600) / kd, y = (hsh(i * 3.3) * span + v * t) % span, sy = y * kd - 300, len = v * 0.03 * kd;
    buckets[2].push(((sx % W) + W) % W, sy - len, ((sx % W) + W) % W, sy);
  }
  const al = [0.5, 0.26, 0.055];
  buckets.forEach((B, bi) => {
    if (!B.length) return;
    R.strokeStyle = `rgba(255,255,255,${al[bi]})`; R.lineWidth = bi === 0 ? 0.8 : bi === 1 ? 3.5 : 12;
    R.beginPath(); for (let i = 0; i < B.length; i += 4) { R.moveTo(B[i], B[i + 1]); R.lineTo(B[i + 2], B[i + 3]); } R.stroke();
  });
}

// ================================================================== quadro
const cvs = document.getElementById('c'); cvs.width = W; cvs.height = H;
const gl = makeGL(cvs, W, H, TOP);
const bldU = new Float32Array(32), bldC = new Float32Array(24);
BUILDINGS.forEach(([b, c], i) => { bldU.set(b, i * 4); bldC.set(c, i * 3); });
function clearLayers() {
  for (const k of ['prof', 'tcol', 'add']) { const x = X[k]; x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1; x.fillStyle = '#000'; x.fillRect(0, 0, W, CHT); }
  X.ovl.setTransform(1, 0, 0, 1, 0, 0); X.ovl.clearRect(0, 0, W, CHT);
  X.emit.setTransform(1, 0, 0, 1, 0, 0); X.emit.globalCompositeOperation = 'source-over'; X.emit.fillStyle = '#000'; X.emit.fillRect(0, 0, EW, EH); X.emit.globalCompositeOperation = 'lighter';
}
const ENVFALL = envelope(-0.17, -0.13, 0.34, 0.26);
function drawChars(c, tn, t) {
  const tf = tfStreet(c, 0.05); if (!tf) return;
  const vx0 = c.lx - W / 2 / tf.K - 1, vx1 = c.lx + W / 2 / tf.K + 1;
  const both = (tb, st, o) => { drawTube(tb, tf, st, 0, o); drawTube(tb, tf, st, 1, o); };
  // dono
  const oi = okAt(tn), k = OK_[oi], ot = ownerTubes(k);
  if (k.x > vx0 && k.x < vx1) {
    const h = hum(t, 5.1);
    const wake = tn < TN.owner + 0.6, pOut = tn < TN.owner ? 0 : 1, fill = wake ? ss(seg(tn, TN.owner, TN.owner + 0.55)) : 1;
    const pRest = tn < TN.owner + 0.5 ? 0 : strike(tn, TN.owner + 0.5, 3);
    // sono (noite): o dono vai apagando um degrau por batida até um vermelho fosco, e reacende na virada
    let col = null, dim = 1;
    if (tn >= TN.sleep && tn < 23.0) { const st = Math.min(3, Math.floor((tn - TN.sleep) / 0.5)); dim = [0.85, 0.7, 0.55, 0.45][st]; col = mixc(GAS[HUE.dono], GAS.dull, st / 3); }
    if (tn >= 23.0 && tn < 23.3) dim = strike(tn, 23.0, 9);
    both(ot.outline, { p: pOut * h * dim, fill, col });
    both(ot.eye, { p: pRest * h * (k.pose === 'slump' ? 0.5 : 1), fill: 1 }, { noTies: true });
    if (ot.brow) both(ot.brow, { p: pRest * h * dim, fill: 1 }, { noTies: true });
    // marcas de aflição (fone, cabeça nas mãos) e Zz do sono
    const [hx, hy] = ot.head;
    if (tn < 23 && (k.pose === 'phone' || k.pose === 'head')) for (let j = 0; j < 3; j++) {
      const an = 0.9 + j * 0.45, on = Math.floor(tn * 8 + j) % 3 !== 0;
      const tb = cached('st' + j + hx.toFixed(2) + hy.toFixed(2), () => tubeFromStrokes([[[hx + Math.cos(an) * 0.17, hy + Math.sin(an) * 0.17], [hx + Math.cos(an) * 0.27, hy + Math.sin(an) * 0.27]]], { col: GAS.white, coat: true, D: 0.01, ties: false }));
      both(tb, { p: on ? 0.9 * h : 0, fill: 1 }, { noTies: true });
    }
    if ((k.pose === 'slump' && tn > TN.sleep + 0.4) || (k.pose === 'lie' && tn > TN.home + 1.0)) {
      const base = k.pose === 'lie' ? [hx + 0.05, hy + 0.2] : [hx + 0.02, hy + 0.2];
      ['z', 'z', 'Z'].forEach((ch, j) => {
        const on = Math.floor(tn * 2) % 4 >= j;
        const hh = 0.1 + j * 0.05, tb = cached('zz' + j + base[0].toFixed(2) + base[1].toFixed(2), () => layoutLine(ch, base[0] + j * 0.12, base[1] + j * 0.17 + hh * (ch === 'z' ? 0.4 : 1), hh).units.map(u => tubeFromStrokes(u.strokes, { col: GAS.white, coat: true, D: 0.01, fil: 0.004, ties: false })));
        tb.forEach(x => both(x, { p: on ? 0.85 * h : 0, fill: 1 }, { noTies: true }));
      });
    }
  }
  // cliente
  if (ON.espera && tn >= TN.cli0 - 0.1 && tn < 20) {
    const ck = clAt(tn);
    if (ck.x < 50) {
      const ct = clientTubes(ck), p = strike(tn, TN.cli0, 12) * hum(t, 3.3);
      both(ct.outline, { p, fill: 1 }); both(ct.eye, { p, fill: 1 }, { noTies: true }); if (ct.brow) both(ct.brow, { p, fill: 1 }, { noTies: true });
      if (tn >= 16.4 && tn < 18.6) {
        const [hx, hy] = ct.head, on = Math.floor(tn * 4) % 2 === 0;
        const q = cached('q' + hx.toFixed(2), () => layoutLine('?', hx - 0.1, hy + 0.42, 0.22).units.map(u => tubeFromStrokes(u.strokes, { col: GAS.white, coat: true, D: 0.012, fil: 0.006, ties: false })));
        q.forEach(x => both(x, { p: on ? hum(t, 2) : 0.08, fill: 1 }, { noTies: true }));
      }
    }
  }
  // e-mail que não coube: escorrega, cai na rua e quebra
  if (ON.emails && tn >= TN.over && tn < TN.fall + 1.4) {
    const y0 = 3.15 + 7 * 0.47 + 0.13, a = Math.max(0, tn - TN.fall), x = 1.97 + a * 0.35, y = Math.max(0.12, y0 - 4.9 * a * a), rot = a * 5;
    if (y > 0.12) {
      const P = ENVFALL.map(s => s.map(([u, v]) => [x + u * Math.cos(rot) - v * Math.sin(rot), y + u * Math.sin(rot) + v * Math.cos(rot)]));
      const p = tn < TN.fall ? strike(tn, TN.over, 8) * fl(t, 4, 0.2) : a < 0.3 ? 0.6 : 0;
      P.forEach(s => both(tubeFromStrokes([s], { col: GAS.white, coat: true, D: 0.011, fil: 0.005, ties: false }), { p, fill: 1 }, { noTies: true }));
    }
  }
  // agentes
  for (let i = 0; i < 5; i++) {
    const kk = agAt(i, tn); if (kk.hide || kk.x < vx0 || kk.x > vx1) continue;
    const bt = botTubes(kk), h = hum(t, 7 + i);
    const born = TN.ag(i), p = tn < born ? 0 : tn < born + 0.3 ? strike(tn, born, 20 + i) : 1;
    both(bt.outline, { p: p * h, fill: 1 }); bt.eyes.forEach(e => both(e, { p: p * h, fill: 1 }, { noTies: true })); bt.mb.forEach(m => both(m, { p: p * h * 0.95, fill: 1 }, { noTies: true }));
  }
}
function drawSigns(c, tn, t) {
  const tf = tfStreet(c, 0.05); if (!tf) return;
  const vx0 = c.lx - W / 2 / tf.K - 0.5, vx1 = c.lx + W / 2 / tf.K + 0.5, vy0 = c.ly - 1.5 * H / tf.K - 1, vy1 = c.ly + (TOP + H) / tf.K + 1;
  const list = ALL.filter(tb => tb.bb[2] > vx0 && tb.bb[0] < vx1 && tb.bb[3] > vy0 && tb.bb[1] < vy1);
  const st = list.map(tb => tb.pw(tn, t));
  for (const pass of [0, 1]) list.forEach((tb, i) => {
    const s = st[i];
    if (tb.only && !tb.only(tn)) return;
    if (tb.hideCold) {        // tubos que só existem depois de instalados (a frase, o pedido de OK)
      if (tb.showFrom !== undefined) { if (tn < tb.showFrom) return; }
      else { if (!s.glass) return; if (s.fill < 1) { drawTube(tb, tf, s, pass, { glassTo: Math.max(0.001, tb.len * s.fill) }); return; } }
    }
    drawTube(tb, tf, s, pass);
  });
  // faíscas: eletrodos ao acender os agentes; o e-mail quebrando na calçada
  for (let i = 0; i < 5; i++) spark(c, [[-0.18, 0.12, 0.42, 0.72, 1.0][i], DESK + 0.25], tn - TN.ag(i), 0.22, 0.05);
  if (ON.emails) spark(c, [1.97 + Math.sqrt((3.15 + 7 * 0.47 + 0.13 - 0.12) / 4.9) * 0.35, 0.15], tn - (TN.fall + Math.sqrt((3.15 + 7 * 0.47 + 0.13 - 0.12) / 4.9)), 0.35, 0.08, 18);
  spark(c, [-0.7, 7.0], tn - TN.okTap, 0.25, 0.06);
}
function cables(c) {
  for (const [z, ys] of [[4.6, [7.95, 8.25]], [7.5, [8.8]]]) {
    const tf = tfStreet(c, z); if (!tf) continue;
    setT(X.prof, tf); setT(X.tcol, tf);
    const x0 = c.lx - W / 2 / tf.K - 1, x1 = c.lx + W / 2 / tf.K + 1;
    for (const y of ys) {
      X.prof.strokeStyle = `rgb(${Math.round(0.55 * 255)},${MAT.paint},0)`; X.prof.lineWidth = Math.max(0.014, 1.2 / tf.K); X.prof.beginPath();
      for (let x = Math.floor(x0); x <= x1; x += 0.25) { const u = ((x % 9) + 9) % 9 / 9; const yy = y - 0.35 * 4 * u * (1 - u); x === Math.floor(x0) ? X.prof.moveTo(x, yy) : X.prof.lineTo(x, yy); }
      X.prof.stroke();
    }
  }
}
function mirrorFloor(c, x, y) {
  const sy = H / 2 + c.K * c.ly + c.K * y, c0 = H / 2 + c.K * (c.ly - c.E), tf = c.E / Math.max(1e-3, (sy - c0) / F);
  const sx = W / 2 + (x - c.lx) * c.K;
  return [c.lx + (sx - W / 2) / F * tf, c.D - tf];
}
function uniformsFor(c, tn, t) {
  const u = { mode: 0, K: c.K, t, F, gain: 2.5, envC: [0.1, 0.11, 0.14], bld: bldU, bldC, exposure: 1.05, lift: [0, 0, 0], vig: 0.5, bloomGain: 1, lightGain: 1.35, tubeD: 0.015,
    drop: [0, 0, -9, 0], floorAmb: [0.008, 0.01, 0.016], pud1: [-2.0, 1.0, 6.0, 0.9], pud2: [0, -99, 1, 1], wet: 0.9, rain: rainAmt(tn), calm: 0 };
  u.A = [1 / c.K, 0, 0, -1 / c.K]; u.B = [c.lx - W / 2 / c.K, c.ly + (TOP + H / 2) / c.K]; u.lx = c.lx; u.ly = c.ly; u.E = c.E;
  u.amb = [0.016, 0.018, 0.032];
  if (c.E < 0.6) u.wet += 0.35;
  if (tn >= 47.25 && tn < 49) { const p = mirrorFloor(c, -2.55, 0.05); u.drop = [p[0], Math.max(0.3, p[1]), S0.sai + (47.25 - NOM.sai), 1.1]; }
  if (tn >= TN.card - 0.5) { u.amb = [0.05, 0.05, 0.08]; u.lightGain = 1.7; }
  if (tn >= TN.okTap && tn < TN.okTap + 0.12) { u.exposure = 1.18; u.bloomGain = 1.5; }
  return u;
}
let prevC = null;
function render(t) {
  t = clamp(t, 0, DUR);
  const tn = nominal(t), c = cam(t), cp = cam(Math.max(0, t - 0.5 / 30));
  clearLayers();
  drawFacade(c, tn, t);
  X.emit.globalCompositeOperation = 'lighter';
  drawSigns(c, tn, t);
  drawChars(c, tn, t);
  if (tn < TN.card - 1.2) cables(c);
  drawRain(c, tn, t);
  const u = uniformsFor(c, tn, t);
  Object.assign(u, { mT: [(c.lx - cp.lx) * cp.K * 0.45, -(c.ly - cp.ly) * cp.K * 0.45], mS: (1 - cp.K / c.K) * 0.45, mR: 0 });
  gl.frame(C, u);
}
// ================================================================== fontes e pronto
const ff = [new FontFace('Barlow', 'url(fonts/BarlowCondensed-Bold.ttf)', { weight: '700' }), new FontFace('Inter', 'url(fonts/Inter.ttf)', { weight: '100 900' })];
for (const f of ff) { await f.load(); document.fonts.add(f); }
window.DUR = DUR; window.render = render; window.TL = { S0, ON, NOM, DUR };
if (Q.get('sheet')) {        // folha de conferência da fonte de tubos
  const g = cvs.getContext('webgl2'); const d = document.createElement('canvas'); d.width = W; d.height = H; document.body.appendChild(d); d.style.cssText = 'position:absolute;left:0;top:0;background:#000';
  const x = d.getContext('2d'); x.strokeStyle = '#ff6a3a'; x.lineWidth = 3; x.lineCap = x.lineJoin = 'round';
  const rows = ['ABCDEFGHIJKLM', 'NOPQRSTUVWXYZ', 'abcdefghijklm', 'nopqrstuvwxyz', '0123456789.,:?!-$%✓', 'ÁÀÂÃÉÊÍÓÔÕÚÇ', 'áàâãéêíóôõúç', 'Aguardando você', 'Testar grátis por 3 dias', 'agentesgrok.com meu-bot'];
  rows.forEach((r, ri) => { const L = layoutLine(r, 0, 0, 1); const s = Math.min(70, 1000 / Math.max(1, L.w)); for (const u of L.units) for (const st of u.strokes) { x.beginPath(); st.forEach(([px, py], i) => { const X_ = 40 + px * s, Y_ = 120 + ri * 180 - py * s; i ? x.lineTo(X_, Y_) : x.moveTo(X_, Y_); }); x.stroke(); } });
} else render(0);
window.READY = true;
