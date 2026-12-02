// meu-bot · motor "Archive Light Table" (vertical 1080×1920). render(t) é função pura de t.
// Uma mesa de luz, uma câmera, uma lupa. Os objetos são os papéis do próprio negócio (recados, caixa de entrada, conta de luz,
// livro-caixa, ficha da Ana, cartão de ponto, pedido 1042); a lupa pousa, mergulha e lê; os agentes do meu-bot são discos de
// acetato azul (#1f6feb, "mb" vazado) que deslizam pela mesa e fazem o trabalho; quando a luz da mesa apaga, eles brilham.
// Imagem: um shader WebGL2 (mesa, papel retroiluminado, acetato, lupa com almofada e franja de cor, saia de acrílico);
// marcas, leituras e cartão final num canvas 2D por cima. Tempos em linha.json (o mix.py lê o mesmo arquivo).
// Técnica adaptada da demo archive-lighttable da Lemo-Opuscar (MIT, LemoLab): ver CREDITS.
import { makeDocs, INK, BLUE, wrap } from './docs.js';

const W = 1080, H = 1920, AX = 500, AY = 900, MAG = 2.5, LENS_RW = 260;
const SIG = BLUE, PLATE = 'rgba(14,15,17,0.78)';

// ——— roteiro (opcional) e linha do tempo ———
const RT = await fetch('./roteiro.json').then(r => r.ok ? r.json() : {}).catch(() => ({}));
const LN = await fetch('./linha.json').then(r => r.json());
const ORDENS = ['Responda quem perguntar preço e horário. Se pedirem desconto, me chame.', 'Paguei R$ 320 de luz hoje.', 'Anote que a Ana quer a proposta até sexta.',
  'Veja no site do fornecedor se o pedido 1042 já saiu.', 'Resuma os e-mails de hoje e me diga o que é urgente.', 'Faça do mesmo jeito da semana passada.'];
const TX = RT.textos || {};
const list = (v, d, n) => (Array.isArray(v) && v.filter(x => typeof x === 'string' && x.trim()).length >= 3 ? v.filter(x => typeof x === 'string' && x.trim()) : d).slice(0, n);
const R = {
  textos: {
    ordem: typeof TX.ordem === 'string' && TX.ordem.trim() ? TX.ordem.trim() : ORDENS[0],
    whatsapp: list(TX.whatsapp, ['Qual o preço?', 'Tem horário amanhã?', 'Vocês abrem sábado?', 'Faz desconto à vista?', 'Oi? Alguém aí?', 'Ainda tem vaga hoje?', 'Me liga quando puder', 'Já fechei com outro.'], 11),
    emails: list(TX.emails, ['Boleto vence amanhã', 'Orçamento: retorno?', 'Reunião remarcada', 'Ana: e a proposta?', 'Nota fiscal pendente', 'Pedido 1042: dúvida', 'Contrato para assinar', 'Novidades da semana'], 8),
    remetentes: Array.isArray(TX.remetentes) && TX.remetentes.length ? TX.remetentes : null,
    urgentes: Array.isArray(TX.urgentes) && TX.urgentes.length ? TX.urgentes.map(Number).filter(n => n >= 0 && n < 8).slice(0, 3) : [0, 3],
  },
  placas: RT.placas || {},
};
const ON = Object.fromEntries(LN.cenas.map(([k]) => [k, !(LN.opcionais.includes(k) && RT.cenas && RT.cenas[k] === false)]));
const T = {}, DD = {}; { let acc = 0; for (const [k, d] of LN.cenas) { T[k] = acc; DD[k] = d; if (ON[k]) acc += d; } T.END = acc; }
export const DUR = T.END;
const MG = LN.mergulhos, ES = LN.estacoes;
const L = (k, t) => ON[k] ? t - T[k] : -999;          // tempo local da cena (cena desligada: nunca acontece)

// ——— utilidades ———
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const seg = (t, a, b) => clamp((t - a) / (b - a), 0, 1);
const ss = x => x * x * (3 - 2 * x);
const eo = x => 1 - Math.pow(1 - x, 3);
const eio = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
const lerp = (a, b, x) => a + (b - a) * x;
const lerp2 = (a, b, x) => [lerp(a[0], b[0], x), lerp(a[1], b[1], x)];
const rot = (v, a) => { const c = Math.cos(a), s = Math.sin(a); return [c * v[0] - s * v[1], s * v[0] + c * v[1]]; };
function track(keys) {                              // cúbica monótona (Fritsch–Carlson) por chaves [t, v]
  const n = keys.length, d = [], m = [];
  if (n === 1) return () => keys[0][1];
  for (let i = 0; i < n - 1; i++) d.push((keys[i + 1][1] - keys[i][1]) / (keys[i + 1][0] - keys[i][0]));
  for (let i = 0; i < n; i++) m.push(i === 0 || i === n - 1 ? 0 : (d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2));
  for (let i = 0; i < n - 1; i++) {
    if (d[i] === 0) { m[i] = m[i + 1] = 0; continue; }
    const a = m[i] / d[i], b = m[i + 1] / d[i], s = a * a + b * b;
    if (s > 9) { const k = 3 / Math.sqrt(s); m[i] = k * a * d[i]; m[i + 1] = k * b * d[i]; }
  }
  return t => {
    if (t <= keys[0][0]) return keys[0][1];
    if (t >= keys[n - 1][0]) return keys[n - 1][1];
    let i = 0; while (t > keys[i + 1][0]) i++;
    const h = keys[i + 1][0] - keys[i][0], u = (t - keys[i][0]) / h, u2 = u * u, u3 = u2 * u;
    return (2 * u3 - 3 * u2 + 1) * keys[i][1] + (u3 - 2 * u2 + u) * h * m[i] + (-2 * u3 + 3 * u2) * keys[i + 1][1] + (u3 - u2) * h * m[i + 1];
  };
}
const track2 = keys => { const x = track(keys.map(k => [k[0], k[1][0]])), y = track(keys.map(k => [k[0], k[1][1]])); return t => [x(t), y(t)]; };
const clean = keys => { const o = []; for (const k of keys.sort((a, b) => a[0] - b[0])) { if (o.length && k[0] - o[o.length - 1][0] < 0.02) o[o.length - 1] = k; else o.push(k); } return o; };

// ——— a mesa: centro (mundo), rotação (graus), documento ———
await Promise.all(['400 30px PM', '500 30px PM', '600 30px PM', '400 30px PS', '600 30px PS', '700 30px PS', '600 30px PSerif', '600 30px Hand'].map(f => document.fonts.load(f, 'Aãç9')));
const DOCS = makeDocs(R);
const IT = {
  folhaB: { c: [330, -1190], r: 7.5, d: 'folhaB' },
  folhaA: { c: [130, -1100], r: -4.5, d: 'folhaA' },
  inbox: { c: [200, -1150], r: 2.5, d: 'inbox' },
  recados: { c: [-820, -1060], r: -3, d: 'recados' },
  conta: { c: [-790, 330], r: -6, d: 'conta' },
  ledger: { c: [270, 300], r: 1.5, d: 'ledger' },
  ficha: { c: [-600, 1290], r: 4, d: 'ficha' },
  ponto: { c: [440, 1390], r: -3, d: 'ponto' },
  pedido: { c: [-470, 2190], r: -2, d: 'pedido' },
  ordem: { c: [470, 2260], r: -1.5, d: 'ordem' },
  card: { c: [-20, 640], r: -1.5, d: 'card' },
};
const ORDER = ['folhaB', 'folhaA', 'inbox', 'recados', 'conta', 'ledger', 'ficha', 'ponto', 'pedido', 'ordem'];
const size = it => [DOCS[it.d].w, DOCS[it.d].h];
const toW = (it, p) => { const [w, h] = size(it), o = rot([p[0] - w / 2, p[1] - h / 2], it.r * Math.PI / 180); return [it.c[0] + o[0], it.c[1] + o[1]]; };
const P = (name, p) => toW(IT[name], p);
const TABLE_C = [-50, 425];

// ——— câmera: chaves [t, centro, zoom, rolagem°] e os mergulhos da lupa ———
const CK = [[0, [-240, -420], 0.255, -3.2], [1.7, [-640, -880], 0.4, -1.6]];
const DIVES = [];
const DV = {   // onde a lupa pousa, zoom de pouso, leitura dentro da lente (escala px/unidade e centro, do início ao fim da leitura)
  whats: { lw: P('recados', [280, 600]), z: 0.74, roll: [-1.6, 1.0], read: [[1.18, P('recados', [280, 560])], [1.28, P('recados', [280, 1020])]] },
  emails: { lw: P('inbox', [450, 520]), z: 0.8, roll: [1.4, -0.8], read: [[0.95, P('inbox', [450, 560])], [1.0, P('inbox', [450, 860])]] },
  contas: { lw: P('conta', [310, 520]), z: 0.8, roll: [-1.2, 1.2], read: [[1.0, P('conta', [330, 500])], [1.05, P('ledger', [430, DOCS.ledger.luzY - 30])]] },
  ana: { lw: P('ficha', [400, 330]), z: 0.9, roll: [1.5, -0.6], read: [[1.0, P('ficha', [430, 230])], [1.12, P('ficha', [410, 330])]] },
  noite: { lw: P('ponto', [200, 380]), z: 0.85, roll: [-1.0, 1.4], read: [[1.3, P('ponto', [200, 330])], [1.55, P('ponto', [250, 390])]] },
  ordem: { lw: P('ordem', [450, 240]), z: 0.9, roll: [1.0, -0.6], read: [[1.0, P('ordem', [450, 230])], [1.04, P('ordem', [460, 250])]] },
  ok: { lw: P('card', [450, 380]), z: 0.86, roll: [-0.8, 0.6], read: [[0.95, P('card', [450, 370])], [1.0, P('card', [450, 410])]] },
};
const ZP = 6.0;
const ST = {   // estações da virada: ponto da câmera (início → fim), zoom
  stW: { a: P('recados', [300, 520]), b: P('recados', [300, 980]), z: 0.82, roll: [-1.4, 0.8] },
  stF: { a: P('ledger', [520, DOCS.ledger.luzY - 40]), b: P('ledger', [500, DOCS.ledger.luzY + 60]), z: 0.9, roll: [1.2, -0.8] },
  stC: { a: P('ficha', [460, 320]), b: P('ficha', [430, 360]), z: 1.0, roll: [-1.0, 1.0] },
  stN: { a: P('pedido', [460, 560]), b: P('pedido', [450, 760]), z: 0.9, roll: [1.2, -0.6] },
  stE: { a: P('inbox', [460, 420]), b: P('inbox', [450, 700]), z: 0.85, roll: [-1.2, 0.8] },
};
for (const [k] of LN.cenas) {
  if (!ON[k]) continue;
  const s = T[k];
  if (DV[k]) {
    const d = DV[k], m = MG[k];
    if (k === 'ok') CK.push([s + 0.45, lerp2(d.lw, [d.lw[0], d.lw[1] - 500], 0.5), 0.5, 0.5]);
    CK.push([s + m.drop - 0.05, [d.lw[0] + 30, d.lw[1] - 40], d.z, d.roll[0]]);
    CK.push([s + m.push, d.lw, d.z * 1.03, d.roll[0]]);
    CK.push([s + m.push + 0.7, d.lw, ZP, d.roll[0] * 0.7]);
    CK.push([s + m.rise, d.lw, ZP, d.roll[1]]);
    CK.push([s + m.rise + 0.55, d.lw, d.z, d.roll[1]]);
    d.k = k; d.tDrop = s + m.drop; d.tPush = s + m.push; d.tRead = s + m.push + 0.7; d.tRise = s + m.rise; d.tLift = s + m.lift;
    DIVES.push(d);
  } else if (ST[k]) {
    const d = ST[k];
    CK.push([s + ES.chega, d.a, d.z, d.roll[0]]);
    CK.push([s + DD[k] - 0.05, d.b, d.z * 1.08, d.roll[1]]);
  } else if (k === 'agentes') {
    CK.push([s + 0.7, [60, 1350], 0.34, 1.5]);
    CK.push([s + DD[k] - 0.05, [-40, 600], 0.27, -0.5]);
  } else if (k === 'alivio') {
    const p = P('ponto', [220, 470]);
    CK.push([s + 0.6, p, 0.85, -1.2]);
    CK.push([s + 1.3, [p[0] - 20, p[1] + 30], 0.9, 0.4]);
    CK.push([s + DD[k], [-60, 520], 0.33, 1.6]);
  } else if (k === 'fim') {
    CK.push([s + DD[k], [-40, 460], 0.285, -0.6]);
  }
}
const CAM = clean(CK);
const camC = track2(CAM.map(k => [k[0], k[1]]));
const camLZ = track(CAM.map(k => [k[0], Math.log(k[2])]));
const camR = track(CAM.map(k => [k[0], k[3]]));
const camAt = t => { const z = Math.exp(camLZ(t)), c = camC(t); return { c: [c[0] + Math.sin(t * 0.9) * 6 / z, c[1] + Math.cos(t * 0.7) * 5 / z], z, th: camR(t) * Math.PI / 180 }; };
function w2s(w, cam) { const d = rot([(w[0] - cam.c[0]) * cam.z, (w[1] - cam.c[1]) * cam.z], cam.th); return [AX + d[0], AY + d[1]]; }
for (const d of DIVES) {
  const ph = t => camAt(t).z * MAG, [r0, r1] = d.read;
  d.S = track([[d.tDrop, ph(d.tDrop)], [d.tPush, ph(d.tPush)], [d.tRead, r0[0]], [d.tRise, r1[0]], [d.tRise + 0.55, ph(d.tRise + 0.55)], [d.tLift, ph(d.tLift)]]);
  d.C = track2([[d.tDrop, d.lw], [d.tPush, d.lw], [d.tRead, r0[1]], [d.tRise, r1[1]], [d.tRise + 0.55, d.lw], [d.tLift, d.lw]]);
}
function shot(t) {
  const cam = camAt(t);
  let dv = null; for (const d of DIVES) if (t >= d.tDrop - 0.4 && t <= d.tLift + 0.4) dv = d;
  const st = { cam, t, on: 0, A: 0, lift: 1, ls: [0, 0], R: 0, S: 1, ic: [0, 0], k: 0.16, dev: 0, devA: 0, dive: dv };
  if (dv) {
    const inn = seg(t, dv.tDrop - 0.4, dv.tDrop), out = seg(t, dv.tLift, dv.tLift + 0.4);
    st.on = 1; st.A = eo(inn) * (1 - ss(out)); st.lift = 1 + 0.35 * (1 - eo(inn)) + 0.35 * eo(out);
    st.ls = w2s(dv.lw, cam); st.R = LENS_RW * cam.z * st.lift;
    const tt = clamp(t, dv.tDrop, dv.tLift); st.S = dv.S(tt); st.ic = dv.C(tt);
    if (t < dv.tDrop || t > dv.tLift) { st.S = cam.z * MAG * st.lift; st.ic = dv.lw; }
    st.k = 0.16 * (1 - ss(seg(t, dv.tPush + 0.1, dv.tPush + 0.6))) + 0.16 * ss(seg(t, dv.tRise, dv.tRise + 0.5));
    if (dv.k === 'ordem') { const r = T.ordem + MG.ordem.revela; st.dev = 0.85 * eo(seg(t, r, r + 0.55)); st.devA = seg(t, r, r + 0.08) * (1 - seg(t, r + 0.5, r + 0.75)); }
  }
  return st;
}
const int2s = (w, st) => { const q = rot([(w[0] - st.ic[0]) * st.S, (w[1] - st.ic[1]) * st.S], st.cam.th); return [st.ls[0] + q[0], st.ls[1] + q[1]]; };
// um ponto da mesa na tela: dentro da lente (se a lente cobre o ponto) ou na mesa; null se escondido sob a saia da lupa
function mp(w, st) {
  if (st.on && st.A > 0.5) {
    const p = int2s(w, st); if (Math.hypot(p[0] - st.ls[0], p[1] - st.ls[1]) < st.R * 0.97) return { p, lens: true };
    const q = w2s(w, st.cam); if (Math.hypot(q[0] - st.ls[0], q[1] - st.ls[1]) < st.R * 1.32) return null; return { p: q, lens: false };
  }
  return { p: w2s(w, st.cam), lens: false };
}

// ——— luz da mesa, noite ———
function lightAt(t) {
  let l = 1;
  if (t < 0.6) { const F = [[0, 0.0], [0.17, 0.7], [0.25, 0.12], [0.42, 0.88], [0.5, 0.3], [0.55, 1]]; l = 0; for (const [a, v] of F) if (t >= a) l = v; }
  const a = T.alivio + LN.alivio.apaga;
  if (t >= a) { const u = t - a; l = u < 0.3 ? ([0.55, 0.12, 0.4, 0.06][Math.floor(u / 0.075)] ?? 0.06) : lerp(0.06, 0.035, seg(u, 0.3, 1.5)); }
  return l;
}
const nightAt = t => Math.max(ss(seg(t, T.noite, T.noite + 1.2)) * (1 - ss(seg(t, T.agentes, T.agentes + 1.6))), seg(t, T.alivio + LN.alivio.apaga, T.alivio + LN.alivio.apaga + 0.4));

// ——— os agentes (discos de acetato) ———
const AG = [['recados', [-70, 300], 'stW', 'WhatsApp'], ['ledger', [-80, 600], 'stF', 'Financeiro'], ['ficha', [-70, 80], 'stC', 'CRM'], ['pedido', [-80, 330], 'stN', 'Navegador'], ['inbox', [-80, 300], 'stE', 'Gmail']];
const LOOP = [P('recados', [560, 700]), P('inbox', [900, 700]), P('ledger', [960, 900]), P('ponto', [400, 700]), P('ordem', [700, 0]), P('pedido', [900, 600]), P('ficha', [860, 300]), P('conta', [0, 500])];
function loopAt(u) {
  const n = LOOP.length, x = ((u % 1) + 1) % 1 * n, i = Math.floor(x), f = x - i, p = k => LOOP[((i + k) % n + n) % n];
  const cr = (a, b, c, d) => 0.5 * ((2 * b) + (-a + c) * f + (2 * a - 5 * b + 4 * c - d) * f * f + (-a + 3 * b - 3 * c + d) * f * f * f);
  return [cr(p(-1)[0], p(0)[0], p(1)[0], p(2)[0]), cr(p(-1)[1], p(0)[1], p(1)[1], p(2)[1])];
}
function discAt(i, t) {
  const a0 = T.agentes + 0.12 * i, [doc, tp, stK] = AG[i];
  if (t < a0) return { a: 0, c: P('ordem', [450, 240]), r: 0, sc: 0.5 };
  let p = [...tp];
  const ls = L(stK, t);
  if (stK === 'stW') p[1] = lerp(300, DOCS.recados.lastY + 40, seg(ls, 0.5, 1.9));
  if (stK === 'stE') p[1] = lerp(300, 1000, seg(ls, 0.5, 1.6));
  if (stK === 'stF') p[1] = lerp(600, DOCS.ledger.luzY, seg(ls, 0.3, 0.8));
  if (stK === 'stN') p[1] = lerp(330, 760, seg(ls, 0.5, 1.4));
  const k = eio(seg(t, a0, a0 + 1.3));
  const src = P('ordem', [450 + (i - 2) * 70, 240]), dst = P(doc, p);
  let c = lerp2(src, dst, k);
  const bul = Math.sin(Math.PI * k) * 260 * (i % 2 ? 1 : -1); const dir = [dst[0] - src[0], dst[1] - src[1]], dl = Math.hypot(...dir) || 1;
  c = [c[0] - dir[1] / dl * bul, c[1] + dir[0] / dl * bul];
  c = [c[0] + Math.cos(t * 1.7 + i * 1.3) * 16 * k, c[1] + Math.sin(t * 1.3 + i * 2.1) * 12 * k];
  const l0 = T.alivio + LN.alivio.apaga - 0.3;
  if (t > l0) c = lerp2(c, loopAt(i / AG.length + (t - l0) * 0.055), ss(seg(t, l0, l0 + 1.4)));
  return { a: seg(t, a0, a0 + 0.2), c, r: 0.35 * Math.sin(t * 0.8 + i) + (ls > 0 && ls < DD[stK] ? (ls * 1.4) : 0), sc: 0.55 + 0.45 * eo(seg(t, a0, a0 + 0.35)) };
}

// ——— estado de cada documento no instante t (o que muda no papel) ———
const q2 = x => Math.round(x * 50) / 50;
function docState(name, t) {
  switch (name) {
    case 'recados': { const l = L('whats', t), n = DOCS.recados.rows.length;
      return { lit: q2(n * seg(l, 1.5, 3.3)), dim: q2(ss(seg(l, 1.3, 1.8)) * (1 - ss(seg(l, 3.6, 4.1)))), rep: q2(n * seg(L('stW', t), 0.5, 1.9)) }; }
    case 'inbox': { const l = L('emails', t), n = DOCS.inbox.rows.length, e = L('stE', t);
      return { lit: q2(n * seg(l, 1.5, 3.1)), dim: q2(ss(seg(l, 1.3, 1.8)) * (1 - ss(seg(l, 3.4, 3.9)))), urg: q2(ss(seg(e, 0.5, 1.1))), sum: q2(seg(e, 1.0, 1.7)) }; }
    case 'ledger': { const l = L('contas', t), f = L('stF', t);
      return { dim: q2(ss(seg(l, 2.4, 2.9)) * (1 - ss(seg(l, 3.6, 4.1)))), lit: l > 2.4 && l < 4.1 ? 1 : 0, blue: q2(seg(f, 0.55, 1.1)), box: q2(seg(f, 1.0, 1.6)) }; }
    case 'ficha': { const l = L('ana', t);
      return { dim: q2(ss(seg(l, 1.4, 1.9)) * (1 - ss(seg(l, 3.2, 3.7)))), lit: q2(ss(seg(l, 1.8, 2.3)) * (1 - ss(seg(l, 3.2, 3.7)))), crm: q2(seg(L('stC', t), 0.55, 1.3)) }; }
    case 'ponto': { const l = L('noite', t), m = Math.round(lerp(18 * 60, 23 * 60 + 41, seg(l, 1.7, 2.6)));
      return { seg: l < 1.7 ? '' : `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`, ter: q2(seg(L('alivio', t), LN.alivio.ponto, LN.alivio.ponto + 0.15)) }; }
    case 'ordem': { const l = L('ordem', t), [a, b] = MG.ordem.digita, typing = l > a && l < b;
      return { n: Math.round(R.textos.ordem.length * seg(l, a, b)), caret: l > 0.4 && l < MG.ordem.revela && (typing || Math.floor(t * 3.2) % 2 === 0) ? 1 : 0, sent: q2(seg(l, MG.ordem.revela, MG.ordem.revela + 0.45)) }; }
    case 'pedido': { const l = L('stN', t); return { print: q2(seg(l, 0.55, 1.3)), note: q2(seg(l, 1.3, 1.9)) }; }
    case 'card': return { conf: L('ok', t) >= MG.ok.confirma ? 1 : 0 };
    default: return {};
  }
}
function cardItem(t) {   // o cartão "Aguardando você" desliza para a mesa
  const l = L('ok', t); if (l < 0) return { a: 0, c: IT.card.c, r: IT.card.r };
  const k = eo(seg(l, 0, 0.75));
  return { a: 1, c: lerp2([IT.card.c[0] + 300, IT.card.c[1] - 2600], IT.card.c, k), r: lerp(-14, IT.card.r, k) };
}

// ——— WebGL ———
const cv = document.getElementById('gl');
const gl = cv.getContext('webgl2', { preserveDrawingBuffer: true, antialias: false });
const ov = document.getElementById('ov').getContext('2d');
const NI = 16;
const VS = `#version 300 es
in vec2 p; void main(){ gl_Position = vec4(p, 0., 1.); }`;
const FS = `#version 300 es
precision highp float;
#define NI ${NI}
uniform sampler2D tA; uniform float uAtl;
uniform vec4 uIA[NI], uIR[NI], uIK[NI];
uniform int uN;
uniform vec4 uG[5];
uniform vec2 uCam; uniform float uZ, uRot, uT, uLight, uNight;
uniform vec2 uLensC; uniform float uLensR, uLensA, uLift;
uniform vec2 uIntC; uniform float uS, uK, uDev, uDevA;
out vec4 o;
const vec2 SCR = vec2(${W}., ${H}.), ANC = vec2(${AX}., ${AY}.);
float h21(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p+45.32); return fract(p.x*p.y); }
float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(h21(i),h21(i+vec2(1,0)),f.x), mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x), f.y); }
vec2 rot(vec2 v, float a){ float c=cos(a), s=sin(a); return vec2(c*v.x-s*v.y, s*v.x+c*v.y); }
float speck(vec2 p, float cell, float thr){
  vec2 g = floor(p/cell), f = p/cell - g;
  if (h21(g) < thr) return 0.;
  vec2 c = vec2(.2) + .6*vec2(h21(g+3.1), h21(g+7.7)); float r = .05 + .12*h21(g+1.3);
  return smoothstep(r, r*.35, length(f - c));
}
vec3 glow(vec2 w){ vec3 g = vec3(0.); for (int i=0;i<5;i++){ vec4 q = uG[i]; vec2 d = (w - q.xy)/q.w; g += vec3(0.12,0.40,0.95)*q.z*exp(-dot(d,d)); } return g; }
vec3 lightTable(vec2 w){
  vec2 lo = vec2(-1250., -2000.), hi = vec2(1150., 2850.);
  vec2 d = min(w - lo, hi - w); float e = min(d.x, d.y);
  vec2 cd = (w - vec2(-50., 425.)) / vec2(1900., 3300.);
  float Lf = (1. - 0.12*dot(cd, cd)) + (vn(w*0.03) - 0.5)*0.010 + (vn(w*0.004) - 0.5)*0.014;
  vec3 g = glow(w);
  vec3 lit = vec3(0.968, 0.976, 0.986)*Lf*uLight + vec3(0.030, 0.032, 0.036)*(1. - uLight) + g;
  vec3 frame = (vec3(0.33, 0.34, 0.35) + 0.05*vn(vec2(w.x*0.02, w.y*0.5)) - 0.14*smoothstep(0., 80., e + 80.))*mix(1., 0.4, uNight) + g*0.25;
  vec3 desk = (vec3(0.055, 0.058, 0.062) + 0.012*vn(w*0.01))*mix(1., 0.5, uNight) + g*0.12;
  return e > 0. ? lit : (e > -80. ? frame : desk);
}
vec3 scene(vec2 w, float fp){
  vec3 col = lightTable(w), Lt = col;
  for (int i=0;i<NI;i++){
    if (i >= uN) break;
    vec4 a = uIA[i]; if (a.w < 0.002) continue;
    vec4 r = uIR[i]; vec4 k = uIK[i];
    vec2 p = rot(w - a.xy, -a.z)/k.w + r.zw*0.5;
    if (p.x < 0. || p.y < 0. || p.x > r.z || p.y > r.w) continue;
    float f = fp/k.w/uAtl;
    vec4 tx = textureGrad(tA, (r.xy + p)/uAtl, vec2(f, 0.), vec2(0., f));
    float al = tx.a*a.w; if (al < 0.002) continue;
    vec3 c = tx.rgb/max(tx.a, 0.001);
    if (k.x > 1.5){                                                  // cartolina grossa: não deixa ver o que está embaixo
      col = mix(col, Lt*c*k.y, al);
    } else if (k.x < 0.5){
      vec2 ed = min(p, r.zw - p); float e = min(ed.x, ed.y);
      vec3 tr = c*k.y + vec3(0.07, 0.045, 0.0)*exp(-e/7.)*uLight;   // papel: transmite a luz de baixo; a borda brilha quente
      col = mix(col, col*tr, al);
    } else {
      col = mix(col, col*c, al) + c*al*k.z;                          // acetato: filtra azul; no escuro, emite
    }
  }
  float dd = speck(w, 26., 0.955)*0.5 + speck(w + 31., 9., 0.975)*0.35;
  return col*(1. - dd*0.35);
}
void main(){
  vec2 s = vec2(gl_FragCoord.x, SCR.y - gl_FragCoord.y);
  vec2 w = uCam + rot(s - ANC, -uRot)/uZ;
  vec3 table = scene(w, 1./uZ);
  vec3 col = table;
  if (uLensA > 0.001){
    vec2 dl = s - uLensC; float r = length(dl), rho = r/max(uLensR, 1.);
    vec2 sd = s - (uLensC + vec2(26., 34.)*(uLift - 1.)*uLensR/120.);
    float sr = length(sd)/uLensR;
    vec3 under = table*(1. - 0.22*(uLift - 1.)/0.35*uLensA*smoothstep(1.55, 1.05, sr));
    vec3 lc;
    if (rho < 1.0){
      vec3 c3;
      for (int i=0;i<3;i++){
        float k = uK*(1. + float(i-1)*0.10);
        vec2 q = dl/(1. + k*rho*rho)*(1. - float(i-1)*0.004*uK/0.16);
        vec2 wi = uIntC + rot(q, -uRot)/uS;
        c3[i] = scene(wi, 1./uS)[i];
      }
      lc = c3;
      if (uDevA > 0.001){
        float fr = exp(-pow((rho - uDev)/0.022, 2.));
        lc = mix(lc, lc*vec3(0.84, 0.92, 1.10), 0.35*uDevA*step(rho, uDev));
        lc += vec3(0.12, 0.43, 0.92)*0.95*fr*uDevA;
      }
      float edge = smoothstep(0.78, 1.0, rho)*step(uK, 0.159) + smoothstep(0.78, 1.0, rho)*step(0.159, uK);
      lc *= 1. - 0.30*edge*clamp(uK/0.16, 0., 1.);
      vec2 hp = dl/uLensR - vec2(-0.38, -0.46); lc += vec3(0.06)*exp(-dot(hp, hp)*7.)*clamp(uK/0.16, 0., 1.);
    } else if (rho < 1.065){
      float u = (rho - 1.0)/0.065; vec2 nd = dl/max(r, 1.);
      float lit = max(0., dot(nd, normalize(vec2(-0.55, -0.83))));
      float bev = exp(-pow((u - 0.18)/0.09, 2.))*0.9 + exp(-pow((u - 0.85)/0.07, 2.))*0.5;
      lc = vec3(0.040, 0.042, 0.046) + vec3(0.62, 0.64, 0.66)*pow(lit, 5.)*bev + 0.05*bev + vn(vec2(atan(dl.y, dl.x)*180., u*4.))*0.02;
    } else if (rho < 1.30){
      float u = (rho - 1.065)/0.235;
      vec2 s2 = uLensC + dl*(0.955 + 0.045*u);
      vec2 w2 = uCam + rot(s2 - ANC, -uRot)/uZ;
      lc = scene(w2, 1./uZ)*0.93 + 0.035*uLight;
      lc *= 1. - 0.45*exp(-pow(u/0.05, 2.));
      lc += vec3(0.20, 0.21, 0.22)*exp(-pow((u - 0.93)/0.035, 2.))*max(uLight, 0.25);
      lc *= 1. - 0.25*exp(-pow((u - 1.0)/0.015, 2.));
    } else {
      lc = under*(1. - (0.07*exp(-pow((rho - 1.31)/0.05, 2.)) + 0.03*exp(-pow((rho - 1.3)/0.25, 2.)))*(2. - uLift));
    }
    col = mix(under, lc, uLensA);
  }
  vec2 sv = (s - vec2(540., 960.))/vec2(820., 1250.);
  col *= 1. - 0.12*dot(sv, sv);
  float g = h21(s + fract(uT*30.*0.6180339)*vec2(311.7, 217.3)) - 0.5;
  col += g*0.02;
  o = vec4(clamp(col, 0., 1.), 1.);
}`;
function shd(type, src) { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; }
const prog = gl.createProgram();
gl.attachShader(prog, shd(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, shd(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(prog);
if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
gl.useProgram(prog);
gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
const aLoc = gl.getAttribLocation(prog, 'p'); gl.enableVertexAttribArray(aLoc); gl.vertexAttribPointer(aLoc, 2, gl.FLOAT, false, 0, 0);
const U = n => gl.getUniformLocation(prog, n);

// atlas: todos os documentos numa textura 4096² (prateleiras, 32 px de folga), cada um redesenhado só quando o estado muda
const ATL = 4096, PAD = 32;
const SLOT = {}; {
  const names = Object.keys(DOCS).sort((a, b) => DOCS[b].h - DOCS[a].h);
  let x = PAD, y = PAD, rowH = 0;
  for (const n of names) { const d = DOCS[n]; if (x + d.w + PAD > ATL) { x = PAD; y += rowH + PAD; rowH = 0; }
    SLOT[n] = [x, y, d.w, d.h]; x += d.w + PAD; rowH = Math.max(rowH, d.h); }
  if (y + rowH > ATL) throw new Error('atlas cheio');
}
const tex = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex);
gl.texStorage2D(gl.TEXTURE_2D, 13, gl.RGBA8, ATL, ATL);
gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
{ const ext = gl.getExtension('EXT_texture_filter_anisotropic'); if (ext) gl.texParameterf(gl.TEXTURE_2D, ext.TEXTURE_MAX_ANISOTROPY_EXT, 8); }
gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
{ const z = new Uint8Array(ATL * 64 * 4); for (let y = 0; y < ATL; y += 64) gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, y, ATL, 64, gl.RGBA, gl.UNSIGNED_BYTE, z); }
const CANV = {}, KEY = {};
for (const n of Object.keys(DOCS)) { const c = document.createElement('canvas'); c.width = DOCS[n].w; c.height = DOCS[n].h; CANV[n] = c; }
function updateDocs(t) {
  let dirty = false;
  for (const n of Object.keys(DOCS)) {
    const s = docState(n, t), k = JSON.stringify(s);
    if (KEY[n] === k) continue;
    KEY[n] = k; const g = CANV[n].getContext('2d'); g.clearRect(0, 0, DOCS[n].w, DOCS[n].h); DOCS[n].draw(g, s);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, SLOT[n][0], SLOT[n][1], gl.RGBA, gl.UNSIGNED_BYTE, CANV[n]); dirty = true;
  }
  if (dirty) gl.generateMipmap(gl.TEXTURE_2D);
}
gl.uniform1i(U('tA'), 0); gl.uniform1f(U('uAtl'), ATL);
const TRANS = { recados: 0.97, inbox: 0.93, folhaA: 0.9, folhaB: 0.9, conta: 0.93, ledger: 0.88, ficha: 0.8, ponto: 0.8, pedido: 0.93, ordem: 0.94, card: 0.95 };

// ——— marcas e leituras (canvas 2D) ———
function T2(c, s, x, y, font, color, align = 'left', base = 'alphabetic') { c.font = font; c.fillStyle = color; c.textAlign = align; c.textBaseline = base; c.fillText(s, x, y); c.textAlign = 'left'; c.textBaseline = 'alphabetic'; }
function ringAt(c, p, r, k, lw = 3, col = SIG) { c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); c.arc(p[0], p[1], r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * k); c.stroke(); }
function dotAt(c, p, r = 5, col = SIG) { c.fillStyle = col; c.beginPath(); c.arc(p[0], p[1], r, 0, Math.PI * 2); c.fill(); }
function line(c, a, b, k = 1, lw = 2.5, col = SIG) { c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(lerp(a[0], b[0], k), lerp(a[1], b[1], k)); c.stroke(); }
// leitura: placa escura com rótulo em cima, leitura grande e a fonte embaixo; âncora (ponto + anel) e fio vertical até ela
function reading(c, a, o) {
  if (a <= 0) return;
  const x = 70, w = 850, y = o.y ?? 1290, big = o.big ?? '', bigSz = o.bigSz ?? 104;
  c.save(); c.font = `400 30px PS`;
  const quote = o.quote ? o.quote.flatMap(q => wrap(c, q, w - 70)) : [];
  const h = o.h ?? (quote.length ? 70 + quote.length * 42 + (o.src ? 40 : 0) : 92 + bigSz * 0.95 + (o.src ? 40 : 0));
  if (o.anchor) { const p = o.anchor, k = eo(seg(a, 0, 0.5)); ringAt(c, p, 16, k, 3); dotAt(c, p, 5); const lx = clamp(p[0], x + 20, x + w - 20);
    line(c, [p[0], p[1] + 16], [lx, y], k, 2.5); }
  c.globalAlpha = Math.min(1, a * 2.2);
  c.beginPath(); c.rect(x - 4, y - 4, (w + 8) * eo(Math.min(1, a * 1.6)), h + 8); c.clip();
  c.fillStyle = PLATE; c.beginPath(); c.roundRect(x, y, w, h, 4); c.fill();
  c.fillStyle = SIG; c.fillRect(x, y, 4, h);
  T2(c, o.label, x + 32, y + 44, `500 25px PS`, 'rgba(246,246,242,0.82)');
  if (quote.length) quote.forEach((l, i) => T2(c, l, x + 32, y + 92 + i * 42, `400 30px PS`, i >= (o.split ?? 99) ? '#8fb8ff' : 'rgba(250,250,247,0.97)'));
  else T2(c, big, x + 28, y + 52 + bigSz * 0.95, `600 ${bigSz}px PM`, 'rgba(250,250,247,0.98)');
  if (o.src) T2(c, o.src, x + 32, y + h - 22, `400 23px PM`, 'rgba(232,232,228,0.66)');
  c.restore();
}
function tag(c, p, a, no, label, dark) {   // etiqueta da mesa: âncora, fio vertical, número e nome
  if (!p || a <= 0) return;
  c.save(); c.globalAlpha = a; const col = dark ? '#8fb8ff' : SIG, ink = dark ? 'rgba(240,244,255,0.92)' : INK;
  ringAt(c, p, 9, 1, 2); dotAt(c, p, 3.5, col); line(c, [p[0], p[1] - 9], [p[0], p[1] - 46], eo(a), 2, col);
  T2(c, no, p[0] - 2, p[1] - 56, `600 24px PM`, col); c.font = `600 24px PM`; const wn = c.measureText(no + ' ').width;
  T2(c, label, p[0] - 2 + wn, p[1] - 56, `500 24px PS`, ink); c.restore();
}
const fmtN = n => String(Math.round(n));
function overlay(t, st) {
  const c = ov; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, W, H);
  const lensClip = () => { if (st.on && st.A > 0.5) { c.beginPath(); c.arc(st.ls[0], st.ls[1], st.R * 0.985, 0, Math.PI * 2); c.clip(); } };
  // abertura: etiquetas dos objetos
  const ta = seg(t, 0.7, 1.0) * (1 - seg(t, T.abre + 0.9, T.abre + 1.3));
  if (ta > 0) {
    const TAGS = [['recados', [80, 0], '01', 'recados'], ['inbox', [120, 0], '02', 'caixa de entrada'], ['conta', [60, 0], '03', 'conta de luz'], ['ledger', [80, 0], '04', 'contas da empresa'], ['ficha', [60, 0], '05', 'ficha · Ana'], ['ponto', [40, 0], '06', 'cartão de ponto']];
    TAGS.forEach(([n, pt, no, lab], i) => { const m = mp(P(n, pt), st); tag(c, m && m.p, ta * seg(t, 0.7 + i * 0.12, 1.0 + i * 0.12), no, lab, false); });
  }
  // ——— leituras da dor (dentro da lente) ———
  let l;
  if ((l = L('whats', t)) > 0 && l < DD.whats + 0.3) {
    const n = DOCS.recados.rows.length, lit = n * seg(l, 1.5, 3.3), i = clamp(Math.ceil(lit) - 1, 0, n - 1), row = DOCS.recados.rows[i];
    const m = mp(P('recados', [40, row.y + 46]), st), m2 = mp(P('recados', [500, row.y + 46]), st);
    if (m && m2 && m.lens && lit > 0.1) { c.save(); lensClip(); line(c, m.p, m2.p, seg(lit % 1 || 1, 0, 0.6), 3); c.restore(); }
    reading(c, seg(l, 1.8, 2.1) * (1 - seg(l, 3.7, 3.95)), { label: 'SEM RESPOSTA', big: fmtN(lit), src: 'recados · seg 18 nov · 07:12 → 22:04' });
  }
  if ((l = L('emails', t)) > 0 && l < DD.emails + 0.3) {
    const n = DOCS.inbox.rows.length, lit = n * seg(l, 1.5, 3.1), i = clamp(Math.ceil(lit) - 1, 0, n - 1), row = DOCS.inbox.rows[i];
    const m = mp(P('inbox', [92, row.y + 50]), st), m2 = mp(P('inbox', [820, row.y + 50]), st);
    if (m && m2 && m.lens && lit > 0.1) { c.save(); lensClip(); line(c, m.p, m2.p, seg(lit % 1 || 1, 0, 0.6), 3); c.restore(); }
    reading(c, seg(l, 1.8, 2.1) * (1 - seg(l, 3.5, 3.75)), { label: 'NÃO LIDAS', big: fmtN(lerp(0, 47, eo(seg(l, 1.8, 3.0)))), src: 'caixa de entrada · impresso 07:30' });
  }
  if ((l = L('contas', t)) > 0 && l < DD.contas + 0.3) {
    const v = mp(P('conta', [310, 528]), st), e = mp(P('ledger', [260, DOCS.ledger.luzY - 14]), st);
    c.save(); lensClip();
    if (v && v.lens) { c.save(); c.translate(...v.p); c.scale(1, 0.42); ringAt(c, [0, 0], 190 * st.S, seg(l, 1.7, 2.1), 3 / 0.42 * 0.5 + 1.5); c.restore(); }
    if (e && e.lens) { ringAt(c, e.p, 86 * st.S, seg(l, 2.6, 2.9), 3); }
    c.restore();
    reading(c, seg(l, 2.7, 3.0) * (1 - seg(l, 3.7, 3.95)), { label: 'PAGO, MAS NÃO LANÇADO', big: 'R$ 320,00', src: 'conta de energia → contas da empresa: “luz ???”', bigSz: 96 });
  }
  if ((l = L('ana', t)) > 0 && l < DD.ana + 0.3) {
    const a = mp(P('ficha', [48, 378]), st), b = mp(P('ficha', [560, 378]), st);
    if (a && b && a.lens) { c.save(); lensClip(); line(c, a.p, b.p, eo(seg(l, 2.0, 2.4)), 3.5); c.restore(); }
    reading(c, seg(l, 2.2, 2.5) * (1 - seg(l, 3.3, 3.55)), { label: 'PRAZO DA PROPOSTA', big: 'SEXTA', src: 'ficha de cliente · Ana · nº 0231 · a lápis' });
  }
  if ((l = L('noite', t)) > 0 && l < DD.noite + 0.3) {
    const a = mp(P('ponto', [307, 390]), st);
    if (a && a.lens) { c.save(); lensClip(); ringAt(c, a.p, 70 * st.S, seg(l, 1.7, 2.1), 3); c.restore(); }
    const m = Math.round(lerp(18 * 60, 23 * 60 + 41, seg(l, 1.7, 2.6)));
    reading(c, seg(l, 1.75, 2.0) * (1 - seg(l, 2.95, 3.2)), { label: 'SAÍDA', big: `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`, src: 'cartão de ponto · seg · entrada 07:02' });
  }
  // ——— a ordem: anel azul no fim ———
  if ((l = L('ordem', t)) > MG.ordem.revela - 0.1 && l < DD.ordem) {
    const a = mp(P('ordem', [52, 380]), st), b = mp(P('ordem', [850, 380]), st);
    if (a && b && a.lens) { c.save(); lensClip(); line(c, a.p, b.p, eo(seg(l, MG.ordem.revela, MG.ordem.revela + 0.4)), 3); c.restore(); }
  }
  // ——— agentes: etiquetas junto dos discos ———
  const dark = lightAt(t) < 0.5;
  for (let i = 0; i < AG.length; i++) {
    const d = discAt(i, t); if (d.a <= 0) continue;
    const ls = L(AG[i][2], t);
    const a = Math.max(seg(t, T.agentes + 0.9 + i * 0.1, T.agentes + 1.2 + i * 0.1) * (1 - seg(t, T.agentes + DD.agentes, T.agentes + DD.agentes + 0.3)),
      ls > 0.3 && ls < DD[AG[i][2]] ? seg(ls, 0.3, 0.6) * (1 - seg(ls, DD[AG[i][2]] - 0.25, DD[AG[i][2]])) : 0,
      seg(t, T.alivio + LN.alivio.apaga + 0.6, T.alivio + LN.alivio.apaga + 1.0) * (1 - seg(t, T.fim, T.fim + 0.4)));
    const m = mp([d.c[0], d.c[1] - 130 * d.sc], st); if (!m) continue;
    tag(c, m.p, a, 'mb', AG[i][3], dark);
  }
  // ——— estações: anéis e leituras ———
  if ((l = L('stW', t)) > 0 && l < DD.stW + 0.2) {
    reading(c, seg(l, 0.7, 1.0) * (1 - seg(l, 2.0, 2.2)), { label: 'WHATSAPP · RESPONDIDO NA HORA', quote: ['“Oi! Vocês têm horário amanhã à tarde?”', '“Olá, Ana! Temos às 14h e às 16h. Qual fica melhor para você?”'], split: 1, src: 'agente mb · com as suas regras' });
  }
  if ((l = L('stF', t)) > 0 && l < DD.stF + 0.2) {
    const a = mp(P('ledger', [880, DOCS.ledger.luzY - 12]), st);
    if (a) ringAt(c, a.p, 62 * st.cam.z, seg(l, 0.9, 1.2), 3);
    reading(c, seg(l, 1.0, 1.3) * (1 - seg(l, 2.0, 2.2)), { label: 'ENERGIA EM NOVEMBRO', big: 'R$ 940', src: '“12% acima de outubro” · lançado pelo mb' });
  }
  if ((l = L('stC', t)) > 0 && l < DD.stC + 0.2) {
    reading(c, seg(l, 0.9, 1.2) * (1 - seg(l, 2.0, 2.2)), { label: 'CRM · ANA', big: 'SEXTA', src: 'prazo da proposta anotado pelo mb' });
  }
  if ((l = L('stN', t)) > 0 && l < DD.stN + 0.2) {
    const a = mp(P('pedido', [215, 420 + 2 * 116 + 32]), st);
    if (a) ringAt(c, a.p, 120 * st.cam.z, seg(l, 0.9, 1.2), 3);
    reading(c, seg(l, 1.0, 1.3) * (1 - seg(l, 2.0, 2.2)), { label: 'PEDIDO 1042 · SAIU HOJE', big: '9h40', src: 'site do fornecedor · entrega prevista: quinta' });
  }
  if ((l = L('stE', t)) > 0 && l < DD.stE + 0.2) {
    reading(c, seg(l, 1.0, 1.3) * (1 - seg(l, 2.0, 2.2)), { label: 'E-MAILS DE HOJE · URGENTES', big: String(DOCS.inbox.urg.length), src: 'resumo pronto · o resto fica para depois' });
  }
  // ——— "Aguardando você": o toque no Confirmar ———
  if ((l = L('ok', t)) > 0 && l < DD.ok) {
    const cf = MG.ok.confirma, b = DOCS.card.btn[0], m = mp(P('card', [b[0] + b[2] / 2, b[1] + b[3] / 2]), st);
    if (m && m.lens && l > cf - 0.5) { c.save(); lensClip(); const k = seg(l, cf - 0.5, cf);
      if (l < cf) { c.globalAlpha = k; ringAt(c, m.p, lerp(120, 46, eo(k)), 1, 4); }
      else { const u = seg(l, cf, cf + 0.6); c.globalAlpha = 1 - u; ringAt(c, m.p, lerp(46, 220, eo(u)), 1, 5); }
      c.restore(); }
  }
  // ——— alívio: a saída às 18h ———
  if ((l = L('alivio', t)) > 0 && l < DD.alivio + 0.3) {
    const p = LN.alivio.ponto, a = mp(P('ponto', [307, 490]), st);
    if (a) ringAt(c, a.p, 70 * st.cam.z, seg(l, p + 0.1, p + 0.45), 3, lightAt(t) < 0.5 ? '#8fb8ff' : SIG);
    reading(c, seg(l, p + 0.2, p + 0.5) * (1 - seg(l, DD.alivio - 0.4, DD.alivio)), { label: 'TER · SAÍDA', big: '18:00', src: 'os agentes continuam trabalhando' });
  }
  // ——— cartão final ———
  if ((l = L('fim', t)) > LN.fim.cartao - 0.01 || t >= T.fim) endCard(c, t, Math.max(0, t - T.fim - LN.fim.cartao));
}
function endCard(c, t, u) {
  const a = eo(seg(u, 0, 0.7)); if (a <= 0) return;
  const cx = 480, w = 800, h = 880, x = cx - w / 2, y0 = 470 + (1 - a) * 60 + Math.sin(t * 1.1) * 4;
  c.save(); c.globalAlpha = a;
  c.translate(cx, y0 + h / 2); c.rotate((Math.sin(t * 0.6) * 0.25 - 0.4) * Math.PI / 180); c.scale(1 + 0.006 * Math.sin(t * 0.9), 1 + 0.006 * Math.sin(t * 0.9)); c.translate(-cx, -(y0 + h / 2));
  c.shadowColor = 'rgba(31,111,235,0.35)'; c.shadowBlur = 60;
  c.fillStyle = '#f6f6f2'; c.beginPath(); c.roundRect(x, y0, w, h, 14); c.fill(); c.shadowBlur = 0;
  const k = i => eo(seg(u, 0.25 + i * 0.12, 0.6 + i * 0.12));
  c.globalAlpha = a * k(0); c.fillStyle = BLUE; c.beginPath(); c.roundRect(cx - 80, y0 + 70, 160, 160, 36); c.fill();
  T2(c, 'mb', cx, y0 + 178, `700 78px PS`, '#ffffff', 'center');
  c.globalAlpha = a * k(1); T2(c, 'meu-bot', cx, y0 + 330, `600 84px PSerif`, INK, 'center');
  c.globalAlpha = a * k(2); c.font = `400 34px PS`; wrap(c, 'O sistema operacional agêntico do empresário', w - 120).forEach((s, i) => T2(c, s, cx, y0 + 395 + i * 44, `400 34px PS`, '#3a3d42', 'center'));
  c.globalAlpha = a * k(3); c.fillStyle = BLUE; c.fillRect(cx - 60, y0 + 490, 120 * eo(seg(u, 0.6, 1.0)), 3);
  T2(c, 'Testar grátis por 3 dias', cx, y0 + 572, `600 52px PS`, BLUE, 'center');
  c.globalAlpha = a * k(4); T2(c, 'Sem cartão de crédito', cx, y0 + 628, `400 34px PS`, INK, 'center');
  c.globalAlpha = a * k(5); T2(c, 'agentesgrok.com', cx, y0 + 730, `500 50px PM`, INK, 'center');
  c.globalAlpha = a * k(6); T2(c, 'Para Mac com chip Apple (M1 ou mais novo)', cx, y0 + 800, `400 27px PS`, '#55585e', 'center');
  c.restore();
}

// ——— render(t) ———
const uIA = new Float32Array(NI * 4), uIR = new Float32Array(NI * 4), uIK = new Float32Array(NI * 4), uG = new Float32Array(20);
function render(t) {
  t = clamp(t, 0, DUR);
  const st = shot(t), light = lightAt(t), night = nightAt(t);
  updateDocs(t);
  let n = 0;
  const put = (cx, cy, rr, a, slot, kind, tr, emit, sc) => { uIA.set([cx, cy, rr, a], n * 4); uIR.set(slot, n * 4); uIK.set([kind, tr, emit, sc], n * 4); n++; };
  for (const name of ORDER) {
    const it = IT[name]; let c = it.c, r = it.r, a = 1;
    put(c[0], c[1], r * Math.PI / 180, a, SLOT[it.d], (name === 'card' || name === 'inbox') ? 2 : 0, TRANS[name] ?? 0.92, 0, 1);
  }
  for (let i = 0; i < AG.length; i++) {
    const d = discAt(i, t);
    put(d.c[0], d.c[1], d.r, d.a, SLOT.disc, 1, 1, 0.03 + 0.85 * (1 - light), d.sc);
    uG.set([d.c[0], d.c[1], d.a * (0.02 + 0.5 * (1 - light)), 430], i * 4);
  }
  { const k = cardItem(t); put(k.c[0], k.c[1], k.r * Math.PI / 180, k.a, SLOT.card, 2, TRANS.card, 0, 1); }   // o cartão fica por cima de tudo
  gl.viewport(0, 0, W, H);
  gl.uniform4fv(U('uIA'), uIA); gl.uniform4fv(U('uIR'), uIR); gl.uniform4fv(U('uIK'), uIK); gl.uniform1i(U('uN'), n); gl.uniform4fv(U('uG'), uG);
  gl.uniform2f(U('uCam'), st.cam.c[0], st.cam.c[1]); gl.uniform1f(U('uZ'), st.cam.z); gl.uniform1f(U('uRot'), st.cam.th);
  gl.uniform1f(U('uT'), t); gl.uniform1f(U('uLight'), light); gl.uniform1f(U('uNight'), night);
  gl.uniform2f(U('uLensC'), st.ls[0], st.ls[1]); gl.uniform1f(U('uLensR'), st.R); gl.uniform1f(U('uLensA'), st.A); gl.uniform1f(U('uLift'), st.lift);
  gl.uniform2f(U('uIntC'), st.ic[0], st.ic[1]); gl.uniform1f(U('uS'), st.S); gl.uniform1f(U('uK'), st.k); gl.uniform1f(U('uDev'), st.dev); gl.uniform1f(U('uDevA'), st.devA);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  overlay(t, st);
}
// minutagem: o filme é desenhado no tempo-base (linha.json); roteiro.tempos entorta o relógio por cena (a mesma conta do mix.py, em relogio.py)
const { relogio } = await import('./relogio.js');
const REL = relogio(LN.cenas.filter(([k]) => ON[k]).map(([k, d]) => ({ id: k, d })), RT.tempos);
window.DUR = REL.dur;
window.T = T;
window.MARCAS = REL.marcas({ ...Object.fromEntries(LN.cenas.filter(([k]) => ON[k]).map(([k]) => [k, T[k]])), ...Object.fromEntries(Object.entries(LN.marcas || {}).filter(([, [k]]) => ON[k]).map(([n, [k, dt]]) => [n, T[k] + dt])) });
window.render = t => render(REL.paraBase(t));
render(0);
window.READY = true;
