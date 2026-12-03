// As páginas do livro. Cada cena desenha num quadro local 1080×1920 (o main.js põe as cenas lado a lado numa folha comprida e a
// câmera passeia por ela). lt = segundos desde o começo da cena (negativo = ainda não começou; depois do fim = estado final).
// Zona segura do conteúdo importante: x 100–880, y 360–1450.
import { line, fill, dab, text, para, measure, wrap, ellipse, handCircle, smooth, xf, rrect, solid, PEN, BOIL } from './crayon.js';
import { part, paper, tube, curve } from './rig.js';
import { pessoa, agente, K, cor } from './elenco.js';
import { clamp, lerp, hash, ss, eo, back } from './lib.js';

const pr = (t, a, b) => clamp((t - a) / (b - a));
const alt = (t, hz) => Math.floor(Math.max(0, t) * hz) % 2;
const rect = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
const pop = (t, t0, d = 0.22) => t < t0 ? 0 : back(pr(t, t0, t0 + d), 2.2);
const GA = { font: 'Mali', weight: 700 };
const brl = n => 'R$ ' + String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');

// ——————————————————— peças comuns ———————————————————
function chao(G) {
  fill(G.BG.f, rect(-210, 1500, 1500, 150), { col: K.ocre, p: 0.5, gap: 13, w: 14, ang: 0.12, seed: 11, boil: 0, over: 6 });
  line(G.BG.l, [[-210, 1500], [1290, 1500]], { w: 7, seed: 12, boil: 0.6 });
}
function janela(G, o = {}) {   // noite 0–1: a janela é riscada de violeta (anoitecer = pintar)
  const C = G.PR, n = o.noite ?? 0;
  part(C, rect(110, 800, 220, 240), { col: o.col || K.amarelo, p: 0.5, gap: 11, w: 12, ang: 0.9, seed: 21, boil: 0 }, { w: 8, seed: 22, boil: 0.6 });
  if (n > 0) {
    fill(C.f, rect(110, 800, 220, 240), { col: K.violeta, p: 1, gap: 8, w: 11, ang: 0.3, seed: 23, boil: 0, draw: n, cross: true, pen: false });
    if (n > 0.7) { part(C, ellipse(240, 880, 40, 40, 24), { col: K.amarelo, p: 1, gap: 5, w: 8, seed: 24, boil: 0 }, null, { kn: true }); part(C, ellipse(258, 868, 34, 34, 20), { col: K.violeta, p: 1, gap: 6, w: 9, seed: 25, boil: 0, cross: true }, null, { kn: false }); }
  }
  line(C.l, [[220, 800], [220, 1040]], { w: 6, seed: 26, boil: 0.6 }); line(C.l, [[110, 920], [330, 920]], { w: 6, seed: 27, boil: 0.6 });
  line(C.l, [[96, 1044], [344, 1044]], { w: 9, seed: 28, boil: 0.6 });
}
// relógio com cara (lógica de criança): h em horas (8.5 = 8h30)
function relogio(C, x, y, r, h, o = {}) {
  part(C, handCircle(x, y, r, 31, 0.06), o.fill || null, { w: 8, seed: 32, boil: 0.6 });
  for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2; line(C.l, [[x + Math.cos(a) * r * .8, y + Math.sin(a) * r * .8], [x + Math.cos(a) * r * .93, y + Math.sin(a) * r * .93]], { w: 5, seed: 33 + k, boil: 0.5 }); }
  if (PEN.line > 0.8) {
    const e = r * 0.3; [-1, 1].forEach((s, i) => dab(C.l, x + s * e, y - r * 0.22, r * 0.075, { col: K.tinta, p: 1, seed: 37 + i, gap: 2.5, w: 4 }));
    line(C.l, curve(o.triste ? [[x - e, y + r * .5], [x, y + r * .4], [x + e, y + r * .5]] : [[x - e, y + r * .38], [x, y + r * .5], [x + e, y + r * .38]]), { w: 5, seed: 39 });
    const am = (h % 1) * Math.PI * 2 - Math.PI / 2, ah = (h % 12) / 12 * Math.PI * 2 - Math.PI / 2;
    line(C.l, [[x, y], [x + Math.cos(am) * r * .72, y + Math.sin(am) * r * .72]], { w: 6, seed: 40, col: K.vermelho, p: 1, taper: 0.1 });
    line(C.l, [[x, y], [x + Math.cos(ah) * r * .46, y + Math.sin(ah) * r * .46]], { w: 8, seed: 41, taper: 0.1, p: 1 });
  }
}
function dono(G, R, o = {}) {
  pessoa(o.C || G.CH, { x: 500, y: 1290, s: 1.55, pernas: false, seed: 100, ...R.elenco.voce, cores: R.elenco.voce, expr: 'neutro', bracos: { L: 'mesa', R: 'mesa' }, ...o });
}
// mesa em perspectiva de criança (tampo levantado) + notebook visto de trás + celular em pé. o.frase = letreiro branco na frente da mesa
function mesa(G, o = {}) {
  const C = G.DK;
  part(C, [[190, 1110], [810, 1110], [850, 1192], [150, 1192]], { col: K.ocre, p: 0.8, gap: 10, w: 12, ang: 0.05, seed: 51, boil: 0 }, { w: 8, seed: 52, boil: 0.6 });
  part(C, rect(170, 1192, 660, 310), { col: K.marrom, p: 0.9, gap: 10, w: 13, ang: 0.5, seed: 53, boil: 0, cross: true, crossP: 0.6 }, { w: 8, seed: 54, boil: 0.6 });
  if (o.laptop !== false) {
    part(C, [[404, 992], [596, 992], [604, 1122], [396, 1122]], { col: K.violeta, p: 0.85, gap: 9, w: 11, ang: 1.0, seed: 55, boil: 0 }, { w: 6, seed: 56, boil: 0.6 });
    part(C, [[380, 1122], [620, 1122], [632, 1140], [368, 1140]], { col: K.violeta, p: 0.6, gap: 6, w: 8, seed: 57, boil: 0 }, { w: 5, seed: 58, boil: 0.6 });
    if (PEN.fill > 0.9) dab(C.f, 500, 1056, 15, { col: K.amarelo, p: 1, seed: 59, boil: 0 });
  }
  if (o.fone !== false) {
    const r = o.vibra ? (alt(o.vibra, 15) ? 0.09 : -0.09) : 0;
    const X = pts => xf(pts, { r, ox: 271, oy: 1150 });
    part(C, X(rrect(236, 1030, 70, 122, 14, 61)), { col: o.tela || K.verde, p: 0.75, gap: 7, w: 9, seed: 62, boil: 0 }, { w: 6, seed: 63 });
    if (o.selo != null) {
      part(G.UI, handCircle(326, 1016, 48, 64, 0.04), { col: K.vermelho, p: 1, gap: 6, w: 9, seed: 65, cross: true }, { w: 6, seed: 66 });
      text(G.UI.l, String(o.selo), 326, 1036, { ...GA, size: 58, col: K.branco, stroke: 2, seed: 67 });
    }
  }
  if (o.frase) text(C.l, o.frase, o.fx || 500, 1372, { ...GA, size: o.tam || 84, col: K.branco, stroke: 2.4, seed: 68, boil: 0.5, reveal: o.frv ?? 1 });
}
// balão de fala: papel em branco, contorno de cor, texto em tinta. x = borda esquerda (ou direita se o.dir); sc = estalo de entrada
function balao(C, str, x, y, o = {}) {
  const size = o.size || 40, w = Math.max(120, measure(str, { size }) + 64), h = o.h || 84, x0 = o.dir ? x - w : x, sc = o.sc ?? 1;
  if (sc <= 0.03) return;
  const tx = o.dir ? x0 + w - 70 : x0 + 70, X = pts => xf(pts, { s: sc, ox: tx, oy: y + h });
  const col = o.col || K.verde, fo = { col, p: 0.3, gap: 12, w: 12, ang: 0.4, seed: (o.seed || 70) + 1, boil: 0 };
  part(C, X([[tx - 20, y + h - 8], [tx + 20, y + h - 8], [tx + (o.dir ? 30 : -30), y + h + (o.cauda || 34)]]), fo, { w: 7, seed: (o.seed || 70) + 2, col });
  part(C, X(rrect(x0, y, w, h, Math.min(34, h / 2 - 3), o.seed || 70)), fo, { w: 8, seed: (o.seed || 70) + 3, col });
  const c = X([[x0 + w / 2, y + h / 2 + size * 0.34]])[0];
  text(C.l, str, c[0], c[1], { size: size * sc, seed: (o.seed || 70) + 4, stroke: 0.8, reveal: o.reveal ?? 1 });
}
// cartão de papel (tela, ficha): papel em branco + contorno; head = faixa de cor com título em cera branca
function cartao(C, x, y, w, h, o = {}) {
  const X = o.X || (p => p);
  part(C, X(rrect(x, y, w, h, o.r ?? 26, o.seed ?? 80)), o.fill || null, { w: o.w ?? 7, seed: (o.seed ?? 80) + 1, col: o.col || K.tinta, boil: 0.6 });
  if (o.head) {
    fill(C.f, X(rrect(x + 5, y + 5, w - 10, o.head, 20, (o.seed ?? 80) + 2)), { col: o.headCol || K.azul, p: 1, gap: 7, w: 10, ang: 0.3, seed: (o.seed ?? 80) + 3, boil: 0, cross: true, over: 0 });
    line(C.l, X([[x + 4, y + o.head + 8], [x + w - 4, y + o.head + 8]]), { w: 5, seed: (o.seed ?? 80) + 4, boil: 0.6 });
    if (o.titulo) { const c = X([[x + w / 2, y + o.head * 0.5 + (o.tsize || 62) * 0.33 + 4]])[0]; text(C.l, o.titulo, c[0], c[1], { ...GA, size: o.tsize || 62, col: K.branco, stroke: 2, seed: (o.seed ?? 80) + 5 }); }
  }
}
function icone(C, x, y, s, o = {}) {   // ícone do meu-bot: quadrado azul de cantos redondos com "mb" branco
  part(C, rrect(x - s / 2, y - s / 2, s, s, s * 0.22, 90), { col: K.azul, p: 1, gap: Math.max(4, s * 0.035), w: Math.max(6, s * 0.05), ang: 0.6, seed: 91, cross: true, over: 2, draw: o.draw ?? 1, boil: o.boil ?? 0 }, { w: Math.max(4, s * 0.03), seed: 92, boil: 0.6 });
  if ((o.draw ?? 1) > 0.9) text(C.l, 'mb', x, y + s * 0.2, { ...GA, size: s * 0.6, col: K.branco, stroke: s * 0.022, seed: 93, reveal: o.rv ?? 1, boil: 0.5 });
}
function check(L, x, y, s, d, o = {}) { line(L, [[x - 22 * s, y], [x - 6 * s, y + 18 * s], [x + 26 * s, y - 24 * s]], { w: 13 * Math.sqrt(s), col: o.col || K.verde, p: 1, seed: o.seed || 95, draw: d, taper: 0.12, pen: false }); }
function estrela(L, x, y, r, o = {}) { line(L, [[x - r, y], [x + r, y]], { w: o.w || 6, col: o.col || K.branco, p: o.p ?? 1, seed: (o.seed || 96), wob: 0.2, boil: o.boil ?? 0 }); line(L, [[x, y - r], [x, y + r]], { w: o.w || 6, col: o.col || K.branco, p: o.p ?? 1, seed: (o.seed || 96) + 1, wob: 0.2, boil: o.boil ?? 0 }); }
const conta = (lt, a, b, n) => Math.max(1, Math.round(n * eo(pr(lt, a, b))));

function sol(C, x, y, lt, d = 1, r = 62) {
  part(C, handCircle(x, y, r, 110, 0.05), { col: K.amarelo, p: 1, gap: 7, w: 10, seed: 111, draw: d, cross: true, boil: 0, pen: false }, { w: 7, seed: 112, col: K.laranja });
  for (let k = 0; k < 10; k++) { const a = k * Math.PI / 5 + lt * 1.1; line(C.l, [[x + Math.cos(a) * r * 1.32, y + Math.sin(a) * r * 1.32], [x + Math.cos(a) * r * 2, y + Math.sin(a) * r * 2]], { w: 9, col: K.laranja, p: 0.95, seed: 113 + k, taper: 0.15 }); }
  [-20, 20].forEach((dx, i) => dab(C.l, x + dx, y - 10, 5, { col: K.tinta, p: 1, seed: 125 + i, gap: 2.5, w: 4 })); line(C.l, curve([[x - 18, y + 14], [x, y + 26], [x + 18, y + 14]]), { w: 5, seed: 127 });
}
// nuvem de papel em branco que atravessa a página sem parar
function nuvem(C, x, y, k = 1, seed = 150) {
  const X = pts => xf(pts, { x, y, s: k });
  part(C, X(smooth([[-120, 30], [-110, -14], [-64, -30], [-30, -66], [26, -62], [56, -30], [104, -24], [124, 14], [96, 36], [0, 42], [-80, 40]], 5)), null, { w: 7, seed, p: 0.75, boil: 0.6 });
}
const vai = (lt, v, x0, span = 1700) => ((x0 + Math.max(0, lt + 3) * v) % span + span) % span - 300;
// "pintar é agir": um rabisco grande toma o fundo num instante (o humor da cena)
function humor(G, lt, t0, col, seed, p = 0.5) { const d = pr(lt, t0, t0 + 0.4); if (d > 0) fill(G.BG.f, rrect(-70, 330, 1210, 1150, 70, seed), { col, p, gap: 23, w: 23, ang: 0.35 + (seed % 3) * 0.3, seed, boil: 0, draw: d, over: 20, pen: false }); }
// risquinhos que irradiam sem parar em volta de um retângulo (chama atenção para um cartão)
function raios(L, x, y, w, h, lt, col, seed = 140) {
  for (let k = 0; k < 14; k++) { const a = k / 14 * Math.PI * 2 + 0.2, u = (lt * 1.3 + hash(k + seed)) % 1, cx = x + w / 2, cy = y + h / 2, rx = w / 2 + 26 + u * 60, ry = h / 2 + 26 + u * 60, c = Math.cos(a), sn = Math.sin(a);
    line(L, [[cx + c * rx, cy + sn * ry], [cx + c * (rx + 34), cy + sn * (ry + 34)]], { w: 8, col, p: 0.95 * Math.sin(u * Math.PI), seed: seed + k, taper: 0.2 }); }
}
// ——————————————————— 0 · abre: a página em branco, o dono é desenhado ao vivo ———————————————————
function abre(lt, D, R, G) {
  PEN.line = pr(lt, 0.0, 0.8); PEN.fill = pr(lt, 0.9, 1.8);
  chao(G); janela(G); relogio(G.PR, 800, 900, 70, 8 + lt / 60);
  PEN.line = pr(lt, 0.3, 1.1); PEN.fill = pr(lt, 1.1, 1.9);
  dono(G, R, { expr: lt > 1.9 ? 'feliz' : 'neutro', bracos: lt > 2.1 ? { L: 'mesa', R: alt(lt, 5) ? 'acena' : 'acena2' } : { L: 'mesa', R: 'mesa' } });
  PEN.line = pr(lt, 0.1, 0.9); PEN.fill = pr(lt, 1.0, 2.0);
  mesa(G, { tela: K.verde });
  PEN.line = PEN.fill = 1;
  // sol com cara, raios girando
  const sd = pr(lt, 1.0, 1.5);
  if (sd > 0) {
    part(G.PR, handCircle(790, 500, 62, 110, 0.05), { col: K.amarelo, p: 1, gap: 7, w: 10, seed: 111, draw: pr(lt, 1.3, 1.8), cross: true, boil: 0 }, { w: 7, seed: 112, col: K.laranja, draw: sd });
    for (let k = 0; k < 10; k++) { const a = k * Math.PI / 5 + lt * 1.1; line(G.PR.l, [[790 + Math.cos(a) * 82, 500 + Math.sin(a) * 82], [790 + Math.cos(a) * 124, 500 + Math.sin(a) * 124]], { w: 9, col: K.laranja, p: 0.95, seed: 113 + k, draw: sd, taper: 0.15 }); }
    if (lt > 1.8) { [-20, 20].forEach((x, i) => dab(G.PR.l, 790 + x, 490, 5, { col: K.tinta, p: 1, seed: 125 + i, gap: 2.5, w: 4 })); line(G.PR.l, curve([[772, 514], [790, 526], [808, 514]]), { w: 5, seed: 127 }); }
  }
  // placa do negócio, escrita letra por letra
  const pd = pr(lt, 1.3, 1.7);
  if (pd > 0) {
    const nome = R.placas.negocio, w = clamp(measure(nome, { ...GA, size: 84 }) + 80, 260, 560), x = 130;
    PEN.line = pd; cartao(G.UI, x, 430, w, 130, { seed: 130, fill: { col: K.rosa, p: 0.3, gap: 12, w: 12, seed: 133, boil: 0, draw: pr(lt, 1.7, 2.2) } });
    line(G.UI.l, [[x + 50, 430], [x + 70, 372]], { w: 5, seed: 134 }); line(G.UI.l, [[x + w - 50, 430], [x + w - 70, 372]], { w: 5, seed: 135 }); PEN.line = 1;
    text(G.UI.l, nome, x + w / 2, 524, { ...GA, size: 84, seed: 136, stroke: 1.5, reveal: pr(lt, 1.6, 2.4) });
  }
}

// ——————————————————— 1 · mensagens: os balões sobem sem parar, o contador dispara ———————————————————
function mensagens(lt, D, R, G) {
  chao(G); humor(G, lt, 2.75, K.verde, 180, 0.42); janela(G); relogio(G.PR, 800, 900, 70, 9 + lt / 8);
  const n = lt < 0.2 ? 0 : conta(lt, 0.2, D - 0.4, R.numeros.mensagens);
  dono(G, R, lt < 1.3 ? { expr: 'surpreso', olhar: [-1, 0.7] } : lt < 2.7 ? { expr: 'aflito', olhar: [alt(lt, 2.5) ? -1 : 0.4, 0.6], cabeca: [0, alt(lt, 7) * 3] } : { expr: 'aflito', bracos: { L: 'cabeca', R: 'cabeca' }, frente: true, cabeca: [alt(lt, 6) ? -3 : 3, 0] });
  mesa(G, { vibra: lt > 0.1 ? lt : 0, selo: n || null, frase: n ? `${n} mensagens` : '', tam: 80 });
  const M = R.textos.whatsapp, v = 150;
  M.forEach((m, i) => {
    const ti = 0.25 + i * 0.6; if (lt < ti) return;
    const y = 700 - (Math.min(lt, D + 0.6) - ti) * v + Math.sin(lt * 3 + i) * 5; if (y < -60) return;
    balao(G.UI, m, i % 2 ? 866 : 134, y, { dir: i % 2 === 1, sc: pop(lt, ti), seed: 200 + i * 9, col: i % 3 === 2 ? K.azul : K.verde });
  });
}

// ——————————————————— 2 · e-mails: envelopes voam e viram uma torre ———————————————————
function envelope(C, x, y, r, seed, s = 1) {
  const X = pts => xf(pts, { x, y, r, s });
  part(C, X(rect(-88, -58, 176, 116)), { col: K.laranja, p: 0.42, gap: 11, w: 12, ang: 0.3, seed, boil: 0 }, { w: 7, seed: seed + 1, col: K.vermelho, p: 0.95 });
  line(C.l, X([[-86, -56], [0, 12], [86, -56]]), { w: 6, seed: seed + 2, col: K.vermelho, p: 0.9 });
  fill(C.f, X(rect(46, 14, 30, 32)), { col: K.vermelho, p: 1, gap: 5, w: 7, seed: seed + 3, over: 1 });
}
function emails(lt, D, R, G) {
  chao(G); humor(G, lt, 2.85, K.laranja, 181, 0.45); janela(G); relogio(G.PR, 800, 900, 70, 10.5 + lt / 8);
  const n = lt < 0.2 ? 0 : conta(lt, 0.2, D - 0.3, R.numeros.emails);
  dono(G, R, lt < 2.9 ? { expr: 'aflito', olhar: [alt(lt, 2) ? 1 : 0.2, -0.2], cabeca: [0, alt(lt, 8) * 3] } : { expr: 'surpreso', olhar: [1, -0.8], bracos: { L: 'cabeca', R: 'cabeca' }, frente: true });
  mesa(G, { frase: n ? `${n} e-mails` : '', tam: 84 });
  // caixa de entrada: assuntos escritos um a um
  const cs = pop(lt, 0.1), X = pts => xf(pts, { s: cs, ox: 360, oy: 560 });
  if (cs > 0.03) {
    cartao(G.UI, 110, 380, 520, 370, { seed: 300, head: 78, headCol: K.vermelho, titulo: 'Caixa de entrada', tsize: 52, X });
    R.textos.emails.slice(0, 4).forEach((s, i) => {
      const y = 520 + i * 62, rv = pr(lt, 0.45 + i * 0.7, 0.9 + i * 0.7); if (rv <= 0) return;
      dab(G.UI.f, 146, y - 13, 9, { col: K.vermelho, p: 1, seed: 310 + i });
      text(G.UI.l, s, 168, y, { size: 40, align: 'left', seed: 320 + i * 7, reveal: rv, stroke: 0.6 });
    });
  }
  const N = 12;
  for (let i = 0; i < N; i++) {
    const ti = 0.15 + i * 0.3, u = pr(lt, ti, ti + 0.62); if (u <= 0) continue;
    const ex = 700 + (hash(i * 3.1) - 0.5) * 50, ey = 1082 - i * 50, er = (hash(i * 7.7) - 0.5) * 0.34;
    const e = u * u, x = lerp(1330, ex, eo(u)), y = lerp(260 + hash(i) * 200, ey, e) - Math.sin(u * Math.PI) * 120, r = er + (1 - u) * (3 + i % 2 * 2);
    const sway = u >= 1 && lt > 3.2 ? Math.sin(lt * 9 + i * 0.4) * (i / N) * 7 : 0;
    envelope(G.FX, x + sway, y, r, 340 + i * 6);
  }
}

// ——————————————————— 3 · contas: boletos caem, a conta vence hoje ———————————————————
function contas(lt, D, R, G) {
  chao(G); humor(G, lt, 1.9, K.vermelho, 182, 0.4); janela(G); relogio(G.PR, 800, 900, 70, 14 + lt / 6);
  dono(G, R, { expr: lt > 1.9 && lt < 2.9 ? 'surpreso' : 'aflito', bracos: { L: 'cabeca', R: 'cabeca' }, frente: true, olhar: [0, -0.8], cabeca: [alt(lt, 5) ? -3 : 3, 0] });
  mesa(G, { frase: 'contas sem lançar', tam: 70, frv: pr(lt, 0.4, 1.2) });
  for (let i = 0; i < 9; i++) {
    const ti = -0.5 + i * 0.42, u = pr(lt, ti, ti + 2.0); if (u <= 0) continue;
    const x0 = [150, 860, 300, 720, 110, 590, 420, 820, 210][i], yEnd = [1470, 1440, 1150, 1160, 1300, 1490, 1500, 1260, 1520][i];
    const y = lerp(120, yEnd, u), x = x0 + Math.sin(u * 7 + i) * 46 * (1 - u * 0.5), r = Math.sin(u * 9 + i * 2) * 0.5 * (1 - u) + (hash(i) - 0.5) * 0.5;
    const X = pts => xf(pts, { x, y, r });
    part(G.FX, X(rect(-58, -74, 116, 148)), { col: K.amarelo, p: 0.45, gap: 11, w: 12, seed: 400 + i * 5, boil: 0 }, { w: 6, seed: 401 + i * 5 });
    const c = X([[0, -8]])[0]; text(G.FX.l, 'R$', c[0], c[1], { ...GA, size: 54, col: K.vermelho, rot: r, seed: 402 + i * 5 });
    line(G.FX.l, X([[-36, 26], [36, 26]]), { w: 4, seed: 403 + i * 5, p: 0.7 }); line(G.FX.l, X([[-36, 46], [18, 46]]), { w: 4, seed: 404 + i * 5, p: 0.7 });
  }
  const cs = pop(lt, 0.15); if (cs > 0.03) {
    const X = pts => xf(pts, { s: cs, r: -0.03, ox: 500, oy: 560 });
    cartao(G.UI, 230, 380, 540, 350, { seed: 450, X, w: 8 });
    const c1 = X([[500, 462]])[0], c2 = X([[500, 598]])[0];
    text(G.UI.l, R.textos.conta, c1[0], c1[1], { ...GA, size: 60 * cs, seed: 455, rot: -0.03 });
    text(G.UI.l, brl(lt < 0.4 ? 0 : R.numeros.conta * eo(pr(lt, 0.4, 1.4))), c2[0], c2[1], { ...GA, size: 128 * cs, col: K.vermelho, stroke: 2.5, seed: 456, rot: -0.03, boil: 0.7 });
    line(G.UI.l, X([[290, 630], [710, 630]]), { w: 5, seed: 457, p: 0.6 });
  }
  const ss_ = pop(lt, 1.9, 0.18); if (ss_ > 0.03) {
    const sh = lt < 2.3 ? (alt(lt, 15) ? 0.03 : -0.03) : 0, X = pts => xf(pts, { s: ss_, r: -0.13 + sh, ox: 520, oy: 690 });
    cartao(G.UI, 330, 646, 380, 90, { seed: 460, col: K.vermelho, w: 10, X, r: 16 });
    const c = X([[520, 714]])[0]; text(G.UI.l, 'VENCE HOJE', c[0], c[1], { ...GA, size: 66 * ss_, col: K.vermelho, stroke: 2, rot: -0.13 + sh, seed: 465 });
  }
}

// ——————————————————— 4 · cliente: a Ana espera, o relógio gira ———————————————————
function cliente(lt, D, R, G) {
  chao(G); humor(G, lt, 2.6, K.rosa, 183, 0.55); janela(G);
  const n = lt < 0.3 ? 0 : conta(lt, 0.3, D - 0.4, R.numeros.espera);
  relogio(G.PR, 300, 560, 122, 15 + Math.max(0, lt) * 0.83, { fill: { col: K.amarelo, p: 0.35, gap: 12, w: 12, seed: 500, boil: 0 }, triste: true });
  dono(G, R, lt < 2.6 ? { expr: 'aflito', olhar: alt(lt, 1.6) ? [1, 0.4] : [-0.5, 0.6], cabeca: [0, alt(lt, 8) * 3] } : { expr: 'aflito', olhar: [1, 0.4], bracos: { L: 'cabeca', R: 'cabeca' }, frente: true });
  mesa(G, { frase: n ? `${n} min esperando` : '', tam: 56, fx: 392 });
  const ax = 748 + Math.sin(lt * 1.9) * 62, dirR = Math.cos(lt * 1.9) > 0;
  pessoa(G.FX, { x: ax, y: 1588, s: 1.5, seed: 520, estilo: 'longo', ...R.elenco.ana, cores: R.elenco.ana, expr: 'bravo', olhar: [dirR ? 0.6 : -0.8, -0.3], bracos: { L: 'cruza', R: 'cruza' }, pernas: alt(lt, 5) ? 'anda1' : 'anda2', flip: !dirR });
  const es = pop(lt, 0.7); if (es > 0.03) text(G.FX.l, '!', ax + 6, 1070 - Math.abs(Math.sin(lt * 7)) * 30, { ...GA, size: 170 * es, col: K.vermelho, stroke: 5, seed: 540 });
  balao(G.UI, R.textos.cliente, 890, 640, { dir: true, sc: pop(lt, 0.35), seed: 550, col: K.rosa, cauda: 60 });
  for (let j = 0; j < 3; j++) { const u = ((lt * 0.9 + j / 3) % 1); if (lt > 0.9) line(G.FX.l, handCircle(ax - 70 + j * 60, 1040 - u * 90, 10 + u * 12, 560 + j, 0.2, 14), { w: 5, p: 0.8 * (1 - u), seed: 561 + j, col: K.violeta }); }
}

// ——————————————————— 5 · noite: a noite é riscada por cima de tudo, 22:00, ele dorme na mesa ———————————————————
function noite(lt, D, R, G) {
  chao(G);
  const nd = pr(lt, 0.15, 1.5);
  if (nd > 0) fill(G.BG.f, rect(-150, 210, 1380, 1290), { col: K.violeta, p: 0.82, gap: 17, w: 19, ang: 0.16, seed: 600, boil: 0, draw: nd, over: 14, cross: true, crossP: 0.55, crossAng: 1.1 });
  nuvem(G.PR, vai(lt, 120, 200), 300, 1.1, 640); nuvem(G.PR, vai(lt, 95, 1100), 700 - 40, 0.8, 641);
  janela(G, { noite: pr(lt, 0.1, 0.9) }); relogio(G.PR, 800, 900, 70, 22 + Math.max(0, lt) / 30);
  const zz = lt >= 2.0;
  dono(G, R, zz ? { expr: 'dorme', cabeca: [10, 64], tilt: 0.3, bracos: { L: 'dorme', R: 'dorme' }, frente: true } : { expr: 'cansado', olhar: [0, 0.6], cabeca: [0, lt > 1.2 ? 18 : alt(lt, 4) * 3], tilt: lt > 1.2 ? 0.12 : 0 });
  mesa(G, { vibra: lt > 1.7 ? lt : 0, selo: lt > 1.7 ? R.numeros.mensagens + 1 : null, frase: 'fica para amanhã…', tam: 74, frv: pr(lt, 2.2, 3.0) });
  // relógio digital: 18:00 → 22:00
  const cs = pop(lt, 0.1); if (cs > 0.03) {
    const X = pts => xf(pts, { s: cs, ox: 500, oy: 480 }), m = Math.round(18 * 60 + 240 * ss(pr(lt, 0.3, 1.6))), hh = Math.floor(m / 60), mm = String(m % 60).padStart(2, '0');
    cartao(G.UI, 300, 392, 400, 170, { seed: 610, X, w: 9 });
    text(G.UI.l, `${hh}:${mm}`, 500, 528, { ...GA, size: 140 * cs, col: m >= 22 * 60 ? K.vermelho : K.tinta, stroke: 3, seed: 615, boil: 0.6 });
  }
  balao(G.UI, R.textos.noite, 890, 620, { dir: true, sc: pop(lt, 1.7), seed: 620, cauda: 40 });
  if (zz) for (let j = 0; j < 3; j++) {
    const u = ((lt - 2.0) / 1.5 + j / 3) % 1; if (lt - 2.0 < j * 0.5) continue;
    text(G.UI.l, 'z', 400 - 110 * u + Math.sin(u * 6 + j) * 16, 860 - 200 * u, { ...GA, size: 60 + 70 * u, col: K.branco, stroke: 3, p: 1 - pr(u, 0.75, 1), seed: 630 + j });
  }
}

// ——————————————————— 6 · virada: ele escreve UMA frase; a aguada revela os agentes que estavam em cera branca ———————————————————
const AG4 = [[212, 0], [334, 1], [666, 2], [788, 3]], AGY = 1152, AGS = 1.12;
export const BANDAS = [0, 1, 2, 3].map(k => ({ y0: 215 + k * 350, y1: 215 + k * 350 + 400, t0: 3.7 + k * 0.4, t1: 4.35 + k * 0.4, dir: k % 2 ? -1 : 1 }));
function aguada(L, lt) {
  const g = L.g, X0 = -190, X1 = 1270;
  for (const b of BANDAS) {
    const u = pr(lt, b.t0, b.t1); if (u <= 0) continue;
    const e = ss(u), fx = b.dir > 0 ? lerp(X0, X1, e) : lerp(X1, X0, e), a = b.dir > 0 ? X0 : fx, c = b.dir > 0 ? fx : X1;
    const top = [], bot = []; const n = 40;
    for (let i = 0; i <= n; i++) { const x = lerp(a, c, i / n); top.push([x, b.y0 + Math.sin(x / 23 + b.y0) * 5 + Math.sin(x / 7.3) * 2]); bot.push([x, b.y1 + Math.sin(x / 19 + b.y1) * 5 + Math.sin(x / 6.1) * 2]); }
    const edge = []; for (let i = 0; i <= 8; i++) { const y = lerp(b.y0, b.y1, i / 8); edge.push([fx + b.dir * (10 + 14 * hash(i * 3.3 + b.y0)), y]); }
    solid(L, b.dir > 0 ? [...top, ...edge, ...bot.reverse()] : [...top.reverse(), ...edge, ...bot], 0.8);
    for (let s = 0; s < 7; s++) { const y = lerp(b.y0 + 20, b.y1 - 20, (s + hash(s + b.y0)) / 7); line(L, [[a, y], [c, y + 6]], { w: 5, col: '#000', p: 0.22, seed: 700 + s, wob: 0.6, boil: 0, streak: 0, pen: false }); }
    if (u < 1) solid(L, [[fx - b.dir * 70, b.y0 + 8], [fx + b.dir * 14, b.y0 + 8], [fx + b.dir * 14, b.y1 - 8], [fx - b.dir * 70, b.y1 - 8]], 0.3);   // borda molhada
  }
}
function virada(lt, D, R, G) {
  chao(G);
  // em cera branca desde o primeiro quadro (invisível até a aguada passar)
  const H = G.HID;
  text(H.l, 'Você escreve uma frase.', 500, 692, { ...GA, size: 50, col: K.branco, stroke: 3.5, seed: 800, boil: 0, p: 1 });
  text(H.l, 'O agente faz o trabalho.', 500, 742, { ...GA, size: 50, col: K.branco, stroke: 3.5, seed: 801, boil: 0, p: 1 });
  AG4.forEach(([x, i]) => agente(H, { x, y: AGY, s: AGS, seed: 810 + i * 40, modo: 'cera' }));
  for (let k = 0; k < 16; k++) { const x = -120 + hash(k * 1.7) * 1300, y = 250 + hash(k * 5.3) * 420; if (x > 90 && x < 900 && y > 350) continue; estrela(H.l, x, y, 12 + hash(k) * 14, { seed: 830 + k, w: 7 }); }
  for (let k = 0; k < 8; k++) estrela(H.l, [70, 960, 40, 1010, 90, 985, 500, 20][k], [900, 860, 1250, 1180, 1420, 1400, 870, 1060][k], 14 + hash(k + 3) * 10, { seed: 850 + k, w: 7 });
  if (lt > BANDAS[0].t0) aguada(G.WASH, lt);
  if (lt > 4.2) { nuvem(G.PR, vai(lt, 130, 100), 300, 1.1, 890); nuvem(G.PR, vai(lt, 105, 900), 1010, 0.7, 891); nuvem(G.PR, vai(lt, 150, 1400), 1330, 0.8, 892); }
  // agentes: coloridos um a um (pintar = ganhar vida), depois pulam
  const posW = lt > 3.7 && lt < 5.3;
  AG4.forEach(([x, i]) => {
    const t0 = 5.25 + i * 0.26, pin = pr(lt, t0, t0 + 0.4); if (pin <= 0) return;
    const hop = lt > t0 + 0.45 ? Math.abs(Math.sin((lt - t0) * 6.5 + i)) * 34 : 0;
    agente(G.FX, { x, y: AGY - hop, s: AGS, seed: 810 + i * 40, pinta: pin, expr: 'feliz', bracos: lt > t0 + 0.5 ? { L: alt(lt + i * 0.1, 5) ? 'cima' : 'cima2', R: alt(lt + i * 0.1, 5) ? 'cima2' : 'cima' } : {}, olhar: [x < 500 ? 0.7 : -0.7, -0.3] });
  });
  if (lt < 3.7) { sol(G.PR, 150 + Math.max(0, lt) * 8, 1090 - 300 * eo(pr(lt, -0.2, 3.6)), lt * 1.6, 1, 56);
    for (let k = 0; k < 7; k++) { const a = -Math.PI * (0.12 + 0.76 * k / 6), u = (lt * 1.5 + k * 0.37) % 1; if (lt > 0.4) line(G.FX.l, [[500 + Math.cos(a) * (130 + u * 70), 890 + Math.sin(a) * (120 + u * 70)], [500 + Math.cos(a) * (168 + u * 70), 890 + Math.sin(a) * (158 + u * 70)]], { w: 8, col: K.amarelo, p: Math.sin(u * Math.PI), seed: 880 + k, taper: 0.2 }); } }
  dono(G, R, lt < 0.5 ? { expr: 'surpreso' } : lt < 3.5 ? { expr: 'neutro', olhar: [0, 0.7], cabeca: [0, alt(lt, 8) * 3] } : posW ? { expr: 'surpreso', olhar: [alt(lt, 2.5) ? -1 : 1, -0.6] } : lt < 5.5 ? { expr: 'surpreso', olhar: [-1, 0.2] } : { expr: 'feliz', bracos: { L: alt(lt, 4) ? 'cima' : 'cima2', R: alt(lt, 4) ? 'cima2' : 'cima' }, frente: true });
  mesa(G, { fone: false });
  // a tela do meu-bot: a ordem escrita letra por letra, botão de enviar
  const cs = pop(lt, 0.25); if (cs > 0.03) {
    const X = pts => xf(pts, { s: cs, ox: 500, oy: 520 }), o = { size: 46 }, lines = wrap(R.textos.ordem, o, 600).slice(0, 3);
    cartao(G.UI, 110, 372, 780, 274, { seed: 860, head: 84, headCol: K.azul, titulo: 'meu-bot', tsize: 64, X, w: 8 });
    if (cs > 0.95) {
      const y0 = lines.length > 2 ? 514 : 538;
      part(G.UI, rrect(136, 472, 620, 158, 22, 866), null, { w: 4, seed: 867, p: 0.6, boil: 0.5 });
      para(G.UI.l, '', 160, y0, { lines, size: 46, lh: 49, align: 'left', seed: 870, reveal: pr(lt, 0.6, 3.0), stroke: 0.7 });
      const bs = lt > 3.15 && lt < 3.35 ? 0.86 : 1, sent = pr(lt, 3.1, 3.3);
      part(G.UI, xf(handCircle(826, 552, 44, 875, 0.04), { s: bs, ox: 826, oy: 552 }), { col: K.azul, p: 1, gap: 6, w: 9, seed: 876, cross: true, draw: 0.35 + 0.65 * sent, pen: false }, { w: 6, seed: 877 });
      line(G.UI.l, [[806, 552], [846, 552]], { w: 8, col: K.branco, p: 1, seed: 878 }); line(G.UI.l, [[830, 534], [848, 552], [830, 570]], { w: 8, col: K.branco, p: 1, seed: 879 });
    }
  }
}

// ——————————————————— 7 · trabalho: a câmera corre a página por cinco postos, um agente em cada ———————————————————
export const POSTO = i => 500 + i * 640;
const POSTOS = [
  { t: 'WhatsApp', c: 'verde' }, { t: 'Financeiro', c: 'laranja' }, { t: 'CRM', c: 'rosa' }, { t: 'Navegador', c: 'violeta' }, { t: 'Gmail', c: 'vermelho' },
];
function trabalho(lt, D, R, G) {
  fill(G.BG.f, rect(-210, 1500, 3700, 150), { col: K.ocre, p: 0.5, gap: 13, w: 14, ang: 0.12, seed: 11, boil: 0, over: 6 });
  line(G.BG.l, [[-210, 1500], [3490, 1500]], { w: 7, seed: 12, boil: 0.6 });
  const passo = D / 5;
  POSTOS.forEach((P, i) => {
    const cx = POSTO(i), a = i * passo, l = lt - a, col = K[P.c], x0 = cx - 340, w = 590;
    if (lt < a - 1.2) { return; }
    fill(G.BG.f, rrect(cx - 420, 330, 750, 1140, 60, 890 + i), { col, p: 0.5, gap: 19, w: 20, ang: 0.5 + i * 0.5, seed: 891 + i, boil: 0, over: 18 });
    const rv = (k, n = 3) => pr(l, 0.3 + k * 0.6 / n, 0.3 + (k + 1) * 0.6 / n + 0.15);
    cartao(G.UI, x0, 440, w, 500, { seed: 900 + i * 20, head: 96, headCol: col, titulo: P.t, tsize: 68, w: 8 });
    const T = (s, y, o = {}) => text(G.UI.l, s, x0 + 36, y, { size: 46, align: 'left', seed: 905 + i * 20 + y, stroke: 0.7, ...o });
    if (i === 0) {
      balao(G.UI, 'Tem horário amanhã à tarde?', x0 + 26, 566, { sc: pop(l, 0.2), seed: 910, col: K.verde, size: 38, h: 76, cauda: 22 });
      balao(G.UI, 'Olá, Ana! Temos às 14h e às 16h.', x0 + w - 26, 690, { dir: true, sc: pop(l, 0.75), seed: 915, col: K.azul, size: 38, h: 76, cauda: 22 });
      balao(G.UI, '16h', x0 + 26, 812, { sc: pop(l, 1.1), seed: 918, col: K.verde, size: 38, h: 70, cauda: 20 });
    } else if (i === 1) {
      T('Contas da empresa', 610, { ...GA, size: 54, reveal: rv(0) }); line(G.UI.l, [[x0 + 30, 632], [x0 + w - 30, 632]], { w: 4, p: 0.6, seed: 921, draw: rv(0), pen: false });
      T(R.textos.conta, 712, { size: 42, reveal: rv(1) }); text(G.UI.l, brl(R.numeros.conta * eo(pr(l, 0.5, 1.0))), x0 + w - 36, 716, { ...GA, size: 58, align: 'right', col: K.vermelho, seed: 923, reveal: rv(1), stroke: 1.5 });
      line(G.UI.l, [[x0 + 30, 742], [x0 + w - 30, 742]], { w: 3, p: 0.5, seed: 924, draw: rv(1), pen: false });
      T('lançado', 830, { ...GA, size: 60, col: K.verde, reveal: rv(2) });
    } else if (i === 2) {
      T('Ana', 624, { ...GA, size: 76, reveal: rv(0) }); T('quer a proposta', 716, { reveal: rv(1) }); T('até sexta', 790, { ...GA, size: 66, col: K.vermelho, reveal: rv(2) });
      line(G.UI.l, [[x0 + 30, 812], [x0 + 300, 812]], { w: 6, col: K.vermelho, p: 0.9, seed: 931, draw: pr(l, 1.0, 1.2), pen: false });
    } else if (i === 3) {
      part(G.UI, rrect(x0 + 30, 556, w - 60, 66, 30, 940), null, { w: 4, seed: 941, p: 0.7 }); T('site do fornecedor', 604, { size: 40, reveal: rv(0), col: K.violeta });
      T('Pedido 1042', 716, { ...GA, size: 72, reveal: rv(1) }); T('saiu hoje às 9h40', 800, { reveal: rv(2) });
    } else {
      T('Resumo dos e-mails', 612, { ...GA, size: 54, reveal: rv(0) });
      dab(G.UI.f, x0 + 50, 700, 10, { col: K.vermelho, p: 1, seed: 951 }); text(G.UI.l, 'o que é urgente', x0 + 76, 714, { size: 46, align: 'left', reveal: rv(1), seed: 952, stroke: 0.7 });
      dab(G.UI.f, x0 + 50, 780, 10, { col: K.ocre, p: 1, seed: 953 }); text(G.UI.l, 'o resto, depois', x0 + 76, 794, { size: 46, align: 'left', reveal: rv(2), seed: 954, stroke: 0.7 });
    }
    const ck = pr(l, 1.0, 1.22); if (ck > 0) { check(G.UI.l, x0 + w - 130, 880, 1.5, ck, { seed: 960 + i }); }
    // objeto do posto + agente trabalhando
    const px = cx - 170, C = G.PR;
    if (i === 0) { part(C, rrect(px - 78, 1130, 156, 280, 24, 970), { col: K.verde, p: 0.7, gap: 9, w: 11, seed: 971, boil: 0 }, { w: 7, seed: 972, boil: 0.6 }); for (let k = 0; k < 3; k++) part(C, rrect(px - 56 + (k % 2) * 30, 1166 + k * 68, 84, 44, 16, 973 + k), null, { w: 5, seed: 976 + k, col: k % 2 ? K.azul : K.tinta, boil: 0.5 }); }
    if (i === 1) { part(C, [[px - 130, 1250], [px, 1280], [px, 1440], [px - 130, 1410]], { col: K.amarelo, p: 0.55, gap: 10, w: 11, seed: 980, boil: 0 }, { w: 7, seed: 981, boil: 0.6 }); part(C, [[px, 1280], [px + 130, 1250], [px + 130, 1410], [px, 1440]], { col: K.amarelo, p: 0.55, gap: 10, w: 11, seed: 982, boil: 0 }, { w: 7, seed: 983, boil: 0.6 }); for (let k = 0; k < 3; k++) { line(C.l, [[px - 110, 1296 + k * 36], [px - 20, 1316 + k * 36]], { w: 4, p: 0.7, seed: 984 + k, boil: 0.5 }); line(C.l, [[px + 20, 1316 + k * 36], [px + 110, 1296 + k * 36]], { w: 4, p: 0.7, seed: 987 + k, boil: 0.5, draw: pr(l, 0.4 + k * 0.25, 0.7 + k * 0.25), pen: false }); } }
    if (i === 2) { for (let k = 0; k < 3; k++) part(C, rrect(px - 100 + k * 26, 1196 + k * 22, 150, 130, 10, 990 + k), k === 2 ? { col: K.rosa, p: 0.5, gap: 10, w: 11, seed: 993, boil: 0 } : null, { w: 6, seed: 994 + k, boil: 0.6 }); part(C, rect(px - 120, 1320, 250, 120), { col: K.rosa, p: 0.9, gap: 9, w: 11, seed: 997, boil: 0, cross: true }, { w: 7, seed: 998, boil: 0.6 }); }
    if (i === 3) { part(C, handCircle(px, 1290, 118, 1000, 0.05), { col: K.violeta, p: 0.6, gap: 10, w: 11, seed: 1001, boil: 0 }, { w: 7, seed: 1002, boil: 0.6 }); const sp = l * 1.4; [0, 1, 2].forEach(k => { const rx = Math.abs(Math.cos(sp + k * 1.05)) * 116; line(C.l, ellipse(px, 1290, Math.max(4, rx), 116, 24), { w: 5, seed: 1003 + k, p: 0.8 }); }); line(C.l, [[px - 118, 1290], [px + 118, 1290]], { w: 5, seed: 1007, boil: 0.5 }); }
    if (i === 4) { part(C, smooth([[px - 110, 1420], [px - 110, 1250], [px - 60, 1190], [px + 60, 1190], [px + 110, 1250], [px + 110, 1420]], 4), { col: K.vermelho, p: 0.9, gap: 9, w: 11, seed: 1010, boil: 0, cross: true }, { w: 7, seed: 1011, boil: 0.6 }); part(C, rect(px - 70, 1270, 140, 26), null, { w: 5, seed: 1012, boil: 0.5 }); line(C.l, [[px, 1420], [px, 1500]], { w: 12, seed: 1013, boil: 0.5 }); }
    const on = l > 0 && l < passo + 0.6, hop = on ? Math.abs(Math.sin(l * 7 + i)) * 36 : 0, k2 = alt(lt, 6);
    agente(G.CH, { x: cx + 150, y: 1500 - hop, s: 1.4, seed: 1020 + i * 40, expr: 'feliz', olhar: [-0.8, on ? -0.5 : 0], bracos: on ? { L: k2 ? 'frente' : 'frente2', R: k2 ? 'cima' : 'cima2' } : {} });
    if (i === 4 && l > 0.2) for (let k = 0; k < 4; k++) { const u = pr(l, 0.2 + k * 0.28, 0.8 + k * 0.28); if (u > 0 && u < 1) envelope(G.FX, lerp(cx + 80, px, eo(u)), lerp(1250, 1240, u) - Math.sin(u * Math.PI) * 160, (1 - u) * 3, 1040 + k * 5, 0.5); }
  });
}

// ——————————————————— 8 · ok: "Aguardando você", ele confirma ———————————————————
function ok(lt, D, R, G) {
  chao(G); humor(G, lt, 2.74, K.azul, 184, 0.4); relogio(G.PR, 800, 900, 70, 16.5 + lt / 30);
  const press = lt > 2.5 && lt < 3.05, done = pr(lt, 2.72, 3.0);
  const hop = Math.abs(Math.sin(lt * (lt > 3 ? 7 : 4.5))) * (lt > 3 ? 34 : 22), k2 = alt(lt, 4);
  agente(G.FX, { x: 222, y: 1152 - hop, s: 1.12, seed: 1100, expr: 'feliz', olhar: [0.6, -0.8], bracos: { L: k2 ? 'cima' : 'cima2', R: k2 ? 'cima2' : 'cima' } });
  dono(G, R, press ? { expr: 'feliz', olhar: [-0.8, -1], bracos: { L: 'botao', R: 'mesa' }, frente: true } : lt < 1.9 ? { expr: 'neutro', olhar: [alt(lt, 1.5) ? -0.5 : 0.5, -1] } : lt < 2.5 ? { expr: 'feliz', olhar: [-0.6, -1] } : { expr: 'feliz', bracos: { L: alt(lt, 4) ? 'cima' : 'cima2', R: alt(lt, 4) ? 'cima2' : 'cima' }, frente: true });
  mesa(G, { fone: false });
  const cs = pop(lt, 0.1); if (cs > 0.03) {
    const X = pts => xf(pts, { s: cs, ox: 300, oy: 800 });
    cartao(G.UI, 120, 372, 760, 420, { seed: 1150, head: 92, headCol: K.laranja, titulo: 'Aguardando você', tsize: 64, X, w: 9 });
    if (cs > 0.95) {
      para(G.UI.l, 'A Ana pediu a proposta. Montei com a sua tabela: R$ 2.400 em 3 vezes. Envio?', 500, 530, { size: 45, lh: 52, maxW: 700, seed: 1160, reveal: pr(lt, 0.35, 1.8), stroke: 0.7 });
      const bs = press && lt > 2.68 && lt < 2.86 ? 0.93 : 1, Xb = pts => xf(pts, { s: bs, ox: 310, oy: 728 });
      part(G.UI, Xb(rrect(150, 688, 330, 84, 40, 1170)), done > 0 ? { col: K.azul, p: 1, gap: 6, w: 10, seed: 1171, cross: true, draw: done, pen: false } : null, { w: 8, seed: 1172, col: K.azul, p: 1 });
      text(G.UI.l, 'Confirmar', 315, 746, { ...GA, size: 58 * bs, col: done > 0.5 ? K.branco : K.azul, stroke: 1.6, seed: 1173 });
      part(G.UI, rrect(520, 688, 300, 84, 40, 1175), null, { w: 5, seed: 1176, p: 0.7 });
      text(G.UI.l, 'Recusar', 670, 746, { ...GA, size: 58, p: 0.8, seed: 1177 });
    }
  }
  if (lt > 0.4 && lt < 2.75) raios(G.FX.l, 120, 372, 760, 420, lt, K.laranja, 1140);
  if (lt > 3.0) {
    balao(G.UI, 'Enviado!', 96, 812, { sc: pop(lt, 3.05), seed: 1180, col: K.azul, size: 46, h: 80, cauda: 24 });
    const u = lt - 3.0, px = 660 + u * 380, py = 880 - u * 260 + Math.sin(u * 6) * 24, X = pts => xf(pts, { x: px, y: py, r: -0.45 + Math.sin(u * 6) * 0.12 });
    part(G.FX, X([[-70, 10], [80, -30], [-10, 50]]), { col: K.azul, p: 0.4, gap: 9, w: 10, seed: 1190, boil: 0 }, { w: 6, seed: 1191 }); line(G.FX.l, X([[80, -30], [-26, 20], [-10, 50]]), { w: 5, seed: 1192 });
    for (let k = 1; k < 4; k++) line(G.FX.l, [[px - 70 - k * 38, py + 40 + k * 22], [px - 92 - k * 38, py + 52 + k * 22]], { w: 5, p: 0.6, seed: 1193 + k, col: K.azul });
  }
}

// ——————————————————— 9 · alívio: 18:00, ele vai embora; os agentes seguem ———————————————————
function alivio(lt, D, R, G) {
  chao(G); humor(G, lt, 1.5, K.amarelo, 185, 0.5); sol(G.PR, 150, 520 + Math.max(0, lt) * 22, lt * 1.6, 1, 60); janela(G, { col: K.laranja }); relogio(G.PR, 800, 900, 70, 18 + Math.max(0, lt) / 60);
  [[232, 0], [690, 1], [800, 2]].forEach(([x, i]) => { const k2 = alt(lt + i * 0.08, 6); agente(G.FX, { x, y: 1152 - Math.abs(Math.sin(lt * 5 + i * 1.3)) * 22, s: 1.12, seed: 1200 + i * 40, expr: 'feliz', olhar: [0, 0.8], bracos: { L: k2 ? 'frente' : 'baixo', R: k2 ? 'baixo' : 'frente' } }); });
  mesa(G, { fone: false });
  text(G.UI.l, 'Trabalha enquanto', 500, 640, { ...GA, size: 58, seed: 1240, reveal: pr(lt, 1.3, 1.9), stroke: 1.2 }); text(G.UI.l, 'você dorme', 500, 706, { ...GA, size: 58, seed: 1241, reveal: pr(lt, 1.8, 2.3), stroke: 1.2 });
  // porta (fora da zona segura, só cenário)
  part(G.PR, rect(930, 1120, 170, 380), { col: K.violeta, p: 0.7, gap: 11, w: 12, seed: 1250, boil: 0 }, { w: 8, seed: 1251, boil: 0.6 }); dab(G.PR.l, 960, 1320, 9, { col: K.amarelo, p: 1, seed: 1252 });
  const cs = pop(lt, 0.1); if (cs > 0.03) {
    const X = pts => xf(pts, { s: cs, ox: 500, oy: 480 }), m = Math.round(17 * 60 + 56 + 4 * pr(lt, 0.3, 1.3));
    cartao(G.UI, 300, 392, 400, 170, { seed: 1260, X, w: 9 });
    text(G.UI.l, `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`, 500, 528, { ...GA, size: 140 * cs, col: m >= 18 * 60 ? K.verde : K.tinta, stroke: 3, seed: 1265, boil: 0.6 });
  }
  for (let j = 0; j < 9; j++) { const t0 = 0.5 + j * 0.42, u = (lt - t0) / 1.3; if (u <= 0 || u >= 1) continue; check(G.UI.l, [232, 800, 690][j % 3] + Math.sin(u * 5 + j) * 14, 850 - u * 150, 1.3, pr(u, 0, 0.2), { seed: 1270 + j }); }
  const wx = Math.min(250 + Math.max(0, lt - 0.3) * 150, 800), walking = lt > 0.3 && wx < 800;
  pessoa(G.FX, { x: wx, y: 1592 - (walking ? alt(lt, 5) * 8 : 0), s: 1.5, seed: 100, ...R.elenco.voce, cores: R.elenco.voce, expr: 'feliz', olhar: [0.5, 0], pernas: walking ? (alt(lt, 5) ? 'anda1' : 'anda2') : 'pe', bracos: { L: 'baixo', R: alt(lt, 5) ? 'acena' : 'acena2' } });
  balao(G.UI, R.textos.tchau, 880, 770, { dir: true, sc: pop(lt, 2.4), seed: 1290, col: K.amarelo, size: 46, cauda: 50 });
}

// ——————————————————— 10 · cartão final (textos exatos do contrato) ———————————————————
function final(lt, D, R, G) {
  icone(G.UI, 500, 425, 250, { draw: pr(lt, 0.1, 0.55), rv: pr(lt, 0.5, 0.7), boil: 0.4 });
  text(G.UI.l, 'meu-bot', 500, 708, { ...GA, size: 150, stroke: 3, seed: 1300, reveal: pr(lt, 0.55, 0.95) });
  text(G.UI.l, 'O sistema operacional', 500, 790, { size: 54, seed: 1301, reveal: pr(lt, 0.9, 1.2), stroke: 0.8 });
  text(G.UI.l, 'agêntico do empresário', 500, 850, { size: 54, seed: 1302, reveal: pr(lt, 1.15, 1.45), stroke: 0.8 });
  const pd = pr(lt, 1.3, 1.7);
  if (pd > 0) { part(G.UI, rrect(110, 908, 780, 124, 58, 1310), { col: K.azul, p: 1, gap: 7, w: 11, seed: 1311, cross: true, draw: pd, pen: false, boil: 0.4 }, { w: 8, seed: 1312 }); text(G.UI.l, 'Testar grátis por 3 dias', 500, 992, { ...GA, size: 68, col: K.branco, stroke: 2.2, seed: 1313, reveal: pr(lt, 1.6, 2.0) }); }
  text(G.UI.l, 'Sem cartão de crédito', 500, 1108, { size: 54, seed: 1320, reveal: pr(lt, 1.9, 2.2), stroke: 0.8 });
  text(G.UI.l, 'agentesgrok.com', 500, 1222, { ...GA, size: 96, col: K.azul, stroke: 2.2, seed: 1321, reveal: pr(lt, 2.15, 2.55) });
  line(G.UI.l, curve([[210, 1244], [360, 1252], [520, 1242], [790, 1250]]), { w: 7, col: K.azul, p: 0.9, seed: 1322, draw: pr(lt, 2.5, 2.8), pen: false });
  text(G.UI.l, 'Para Mac com chip Apple (M1 ou mais novo)', 500, 1318, { size: 40, seed: 1323, reveal: pr(lt, 2.6, 3.0), stroke: 0.6 });
  { const P = [[70, 215], [1010, 215], [1010, 1585], [70, 1585]], per = 2 * (940 + 1370), n = 34, on = pr(lt, 0.2, 1.4);
    for (let k = 0; k < n * on; k++) { let d = ((k / n) * per + lt * 150) % per, a, b;
      const seg = (dd) => { let q = dd % per; if (q < 940) return [70 + q, 215]; q -= 940; if (q < 1370) return [1010, 215 + q]; q -= 1370; if (q < 940) return [1010 - q, 1585]; q -= 940; return [70, 1585 - q]; };
      a = seg(d); b = seg(d + 62); if (Math.abs(a[0] - b[0]) > 1 && Math.abs(a[1] - b[1]) > 1) continue;
      line(G.FX.l, [a, [(a[0] + b[0]) / 2 + (k % 2 ? 9 : -9) * (a[1] === b[1] ? 0 : 1), (a[1] + b[1]) / 2 + (k % 2 ? 9 : -9) * (a[1] === b[1] ? 1 : 0)], b], { w: 15, col: [K.amarelo, K.laranja, K.rosa, K.verde][k % 4], p: 0.95, seed: 1380 + k, taper: 0.2, boil: 0.5 }); } }
  // dois agentes acenando embaixo, longe dos textos; estrelinhas piscando nas margens
  [[138, 0], [862, 1]].forEach(([x, i]) => { const t0 = 2.5 + i * 0.25, pin = pr(lt, t0, t0 + 0.4); if (pin <= 0) return; const k2 = alt(lt + i * 0.13, 4); agente(G.CH, { x, y: 1506 - Math.abs(Math.sin((lt - t0) * 5.5)) * 22 * (lt > t0 + 0.4 ? 1 : 0), s: 0.66, seed: 1340 + i * 40, pinta: pin, expr: 'feliz', olhar: [i ? -0.6 : 0.6, -0.6], flip: !!i, bracos: { L: k2 ? 'cima' : 'cima2', R: 'baixo' } }); });
  for (let k = 0; k < 10; k++) { const x = [130, 880, 170, 850, 110, 890, 280, 730, 150, 860][k], y = [330, 350, 560, 600, 800, 780, 300, 310, 1150, 1130][k], u = (lt * 0.8 + hash(k) * 3) % 1.6; if (lt < 0.8 + k * 0.15 || u > 1) continue; const a = Math.sin(u * Math.PI); estrela(G.FX.l, x, y, 10 + 22 * a, { col: [K.amarelo, K.laranja, K.rosa][k % 3], p: a, seed: 1360 + k, w: 6, boil: 1 }); }
}

// cenas na ordem. opc = pode desligar pelo roteiro. shots: reenquadramentos (at em s; z = zoom por cima do empurrão; f = foco local)
const W0 = [540, 950];
export const CENAS = [
  { id: 'abre', parte: 'dor', dur: 3.4, draw: abre, shots: [{ at: 0, z: 1, f: W0 }, { at: 1.5, z: 1.3, f: [500, 900] }, { at: 2.5, z: 1, f: W0 }] },
  { id: 'mensagens', parte: 'dor', opc: true, dur: 4.4, draw: mensagens, shots: [{ at: 0, z: 1, f: W0 }, { at: 1.4, z: 1.3, f: [500, 1000] }, { at: 2.9, z: 1, f: W0 }] },
  { id: 'emails', parte: 'dor', opc: true, dur: 4.2, draw: emails, shots: [{ at: 0, z: 1, f: W0 }, { at: 1.4, z: 1.3, f: [470, 700] }, { at: 2.8, z: 1.05, f: [560, 900] }] },
  { id: 'contas', parte: 'dor', opc: true, dur: 4.0, draw: contas, shots: [{ at: 0, z: 1, f: W0 }, { at: 1.3, z: 1.32, f: [500, 660] }, { at: 2.7, z: 1.3, f: [500, 980] }] },
  { id: 'cliente', parte: 'dor', opc: true, dur: 4.0, draw: cliente, shots: [{ at: 0, z: 1, f: W0 }, { at: 1.3, z: 1.3, f: [520, 1150] }, { at: 2.7, z: 1, f: W0 }] },
  { id: 'noite', parte: 'dor', dur: 3.8, draw: noite, shots: [{ at: 0, z: 1, f: W0 }, { at: 1.5, z: 1.3, f: [500, 640] }, { at: 2.6, z: 1.32, f: [500, 1010] }] },
  { id: 'virada', parte: 'virada', dur: 7.4, draw: virada, shots: [{ at: 0, z: 1.05, f: [500, 900] }, { at: 0.9, z: 1.2, f: [500, 640] }, { at: 3.5, z: 1, f: W0 }, { at: 5.5, z: 1.3, f: [500, 990] }, { at: 6.6, z: 1.04, f: [530, 930] }] },
  { id: 'trabalho', parte: 'virada', dur: 7.5, draw: trabalho, largura: 3700, shots: [0, 1, 2, 3, 4].flatMap(i => [{ at: i * 1.5, z: 1, f: [POSTO(i) - 40, 950] }, { at: i * 1.5 + 0.85, z: 1.22, f: [POSTO(i) - 40, 760] }]) },
  { id: 'ok', parte: 'ok', dur: 4.6, draw: ok, shots: [{ at: 0, z: 1.15, f: [500, 680] }, { at: 2.0, z: 1, f: W0 }, { at: 3.3, z: 1.3, f: [480, 940] }] },
  { id: 'alivio', parte: 'alivio', dur: 4.2, draw: alivio, shots: [{ at: 0, z: 1, f: W0 }, { at: 1.5, z: 1.3, f: [540, 1080] }, { at: 2.9, z: 1, f: W0 }] },
  { id: 'final', parte: 'final', dur: 5.6, draw: final, abaixo: true, calma: true, shots: [{ at: 0, z: 1, f: [520, 905] }] },
];
