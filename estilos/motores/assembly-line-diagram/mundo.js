// meu-bot · motor "Assembly-Line Diagram" — o mundo: o negócio como um prédio-fábrica cortado em elevação.
// Três cores de carga entram pelo telhado (verde-água = mensagens, vermelhão = e-mails, ocre = contas), tudo converge
// para UMA sala (o gargalo: você) e as cinco estações de baixo ficam apagadas até os agentes azuis do meu-bot assumirem.
// Tudo é função pura do estado S (montado no main.js a partir de t e do roteiro).
import {
  C, g, R, E, PL, shape, fillOnly, stroke, line, shadow, at, clipRect, txt, tw, wrap, fit, pipe, flange, num, plaque, tag,
  worker, agent, gear, gauge, clock, lamp, slab, room, belt, trestle, chain, counter, stopSign, CARGO, pacote, mbIcon, vis, inset,
  mix, clamp, lerp, seg, ss, eo, eio, backE, bounce, hash, pulse, TAU, FONT,
} from './lib.js';

export const BW = 1840, G = 2740;
export const RM = {
  A1: { x: 96, y: 100, w: 520, h: 540 }, A2: { x: 660, y: 100, w: 520, h: 540 }, A3: { x: 1224, y: 100, w: 520, h: 540 },
  B1: { x: 96, y: 760, w: 344, h: 620 }, B2: { x: 480, y: 760, w: 880, h: 620 }, B3: { x: 1400, y: 760, w: 344, h: 620 },
  C1: { x: 96, y: 1500, w: 784, h: 540 }, C2: { x: 960, y: 1500, w: 784, h: 540 },
  D1: { x: 96, y: 2160, w: 520, h: 480 }, D2: { x: 660, y: 2160, w: 520, h: 480 }, D3: { x: 1224, y: 2160, w: 520, h: 480 },
};
const HOP = [356, 920, 1484], KIND = ['m', 'e', 'c'];
const frac = x => x - Math.floor(x);
const col3 = j => [[C.teal, C.tealL, C.tealD], [C.red, C.redL, C.redD], [C.sun, C.sunL, C.sunD]][j];
const FLB = 1344;                    // piso do andar B

// ---------- peças próprias ----------
function bolha(x, y, w, h, col, o = {}) {     // balão de fala retangular com rabicho
  const tx = o.right ? x + w - 40 : x + 40, dir = o.right ? 1 : -1;
  shape(`M${tx - 13} ${y + h - 4}L${tx + dir * 20} ${y + h + 20}L${tx + 13} ${y + h - 4}Z`, col, 2.6);
  shape(R(x, y, w, h, 14), col, 2.6); fillOnly(R(tx - 11, y + h - 8, 22, 9), col);
}
function linhas(x, y, arr, size, o = {}) { arr.forEach((s, i) => txt(x, y + i * size * 1.22, s, size, { fam: FONT.s, w: 700, ...o })); }
function cartao(x, y, w, h, drop, fn, o = {}) {   // cartão pendurado em correntes; drop 0..1 (já com o quique)
  const dy = (drop - 1) * (o.fall || h + 120);
  at(0, dy, () => {
    chain(x + 34, y - (o.ch || 260), y); chain(x + w - 34, y - (o.ch || 260), y);
    shadow(R(x, y, w, h, 5), 9, 8, o.sh || C.wallS); shape(R(x, y, w, h, 5), o.bg || C.cream, 2.8); fn();
  });
}
function carimbo(x, y, s, size, col, p, rot = -8) {   // carimbo que bate (p 0..1)
  if (p <= 0) return; const k = lerp(1.9, 1, backE(p, 2.2));
  at(x, y, () => {
    const w = tw(s, size, 900, FONT.d, 2) + size * .7, h = size * 1.35;
    g.globalAlpha *= clamp(p * 3); stroke(R(-w / 2, -h / 2, w, h, 5), 4.5, col); txt(0, size * .36, s, size, { w: 900, anchor: 'center', fill: col, ls: 2, min: 5 });
  }, { rot, s: k });
}
const dono = (x, y, o = {}) => worker(x, y, { s: 2.5, coat: C.blushL, tie: C.ink, cap: C.ink, legs: C.steel, ...o });
const zzz = (x, y, t) => { for (let i = 0; i < 3; i++) { const p = frac(t * .45 + i / 3); g.globalAlpha *= (1 - p) * .9; txt(x + p * 46 + i * 6, y - p * 90, 'Z', 26 + p * 30, { w: 900, anchor: 'center' }); g.globalAlpha /= (1 - p) * .9 || 1; } };

// ---------- lá fora: céu de papel, rua, portaria, placa final ----------
function fora(S) {
  if (vis(-6000, G, 14000, 1800)) { fillOnly(R(-6000, G, 14000, 1800), mix(C.paperD, C.ground, S.dusk * .3)); line([[-6000, G], [8000, G]], 4); for (let x = -5960; x < 8000; x += 240) if (vis(x, G, 60, 60)) line([[x, G + 26], [x + 70, G + 26]], 2.4, C.shade); }
  // a carga chegando: chuva de mensagens, e-mails e contas sobre as três bocas
  if (vis(0, -1900, BW, 1700)) for (let j = 0; j < 3; j++) for (let i = 0; i < 6; i++) {
    const ph = frac(S.t * .42 + i / 6 + j * .37), y = lerp(-1850, -235, ph), x = HOP[j] + Math.sin(i * 2.1 + j) * 80 * (1 - ph);
    CARGO[KIND[j]](x, y, 1.15, (hash(i + j * 7) - .5) * 60 + S.t * 50 * (hash(i * 3 + j) - .5));
  }
}
function portaria(S) {
  if (!vis(1820, 2300, 420, 460)) return;
  shadow(R(1840, 2520, 180, 220), 14, 10, C.shade); shape(R(1840, 2520, 180, 220), C.blush, 3); shape(R(1826, 2500, 208, 26, 3), C.blushD, 3);
  const ab = S.porta; shape(R(1880, 2580, 100, 160), C.ground, 3); if (ab < 1) shape(R(1880, 2580, 100 * (1 - ab), 160), C.sun, 2.6);
  line([[1930, 2500], [1930, 2440]], 4); clock(1930, 2390, 52, S.hora);
  txt(1930, 2562, 'SAÍDA', 22, { w: 800, anchor: 'center', ls: 1 });
  if (S.in('alivio')) counter(2050, 2330, S.hhmm, 46);
}
function placaFinal(S) {
  const l = S.t - S.T.fim; if (l < -.2 || !vis(2100, 1300, 1000, 1500)) return;
  const X = 2140, Y = 1400, Wd = 920, Hd = 1130, cx = X + Wd / 2, p = bounce(seg(l, 0, .7));
  for (const px of [X + 110, X + Wd - 110]) { shape(R(px - 16, Y + Hd - 30, 32, G - Y - Hd + 30), C.sun, 3); shape(R(px - 34, G - 16, 68, 16, 3), C.sunD, 2.6); }
  at(0, (p - 1) * 1700, () => {
    shadow(R(X, Y, Wd, Hd, 10), 18, 16, C.shade); shape(R(X, Y, Wd, Hd, 10), C.cream, 4.5); stroke(R(X + 18, Y + 18, Wd - 36, Hd - 36, 5), 2.2);
    for (const [rx, ry] of [[40, 40], [Wd - 40, 40], [40, Hd - 40], [Wd - 40, Hd - 40]]) shape(E(X + rx, Y + ry, 9), C.sun, 2.4);
    const bob = Math.sin(S.t * 2.1) * 7, pop = backE(seg(l, .55, 1.05), 2.4);
    at(cx, Y + 190 + bob, () => mbIcon(0, 0, 210), { s: pop, rot: Math.sin(S.t * 1.3) * 2.5 });
    txt(cx, Y + 440, 'meu-bot', 150, { w: 900, anchor: 'center', ls: 2 });
    txt(cx, Y + 512, 'O sistema operacional agêntico', 42, { fam: FONT.s, w: 700, anchor: 'center' });
    txt(cx, Y + 564, 'do empresário', 42, { fam: FONT.s, w: 700, anchor: 'center' });
    pipe([[X + 90, Y + 616], [X + Wd - 90, Y + 616]], 16, C.blue, C.blueL, { flow: S.t, speed: 170, cap: 'round' });
    const bp = 1 + Math.sin(S.t * 3.2) * .018 + .12 * (1 - seg(l, 1.0, 1.4)) * (l > 1 ? 1 : 0);
    at(cx, Y + 722, () => { shadow(R(-370, -62, 740, 124, 16), 8, 8, C.shade); shape(R(-370, -62, 740, 124, 16), C.blue, 4); txt(0, 24, 'Testar grátis por 3 dias', 70, { w: 800, anchor: 'center', fill: '#ffffff', ls: 1 }); }, { s: bp });
    txt(cx, Y + 868, 'Sem cartão de crédito', 46, { fam: FONT.s, w: 700, anchor: 'center' });
    txt(cx, Y + 978, 'agentesgrok.com', 92, { w: 900, anchor: 'center', ls: 2, fill: C.blue });
    txt(cx, Y + 1052, 'Para Mac com chip Apple (M1 ou mais novo)', 32, { fam: FONT.s, w: 600, anchor: 'center' });
  });
}
function rua(S) {   // o dono saindo e descansando; agentes passando com carrinhos (o trabalho segue)
  const T = S.T, l = S.t - T.alivio;
  if (l > 0 && vis(1800, 2400, 4000, 500)) {
    for (let i = 0; i < 4; i++) {   // carrinhos
      const ph = frac(S.t * .16 + i / 4), cx2 = lerp(1960, 3500, ph); if (S.t - ph / .16 < T.alivio + 1.3 || !vis(cx2 - 100, G - 140, 220, 150)) continue;
      const w = Math.sin(S.t * 11 + i * 2);
      agent(cx2 - 74, G, { s: 1.5, walk: w * 6, front: [80, 10] });
      shape(R(cx2 - 30, G - 46, 84, 30, 3), C.wallD, 2.6); shape(E(cx2 - 10, G - 9, 9), C.steel, 2.4); shape(E(cx2 + 36, G - 9, 9), C.steel, 2.4);
      CARGO[KIND[i % 3]](cx2 + 12, G - 46, .6, (i - 1.5) * 6);
    }
    const xb = 2600, sat = S.t >= T.fim + .9, x = sat ? xb : Math.min(xb, 1930 + Math.max(0, l - .45) * 190);
    if (S.t >= T.fim - .3) { shape(R(xb - 110, G - 62, 230, 14, 3), C.sun, 2.6); line([[xb - 90, G - 48], [xb - 90, G]], 5); line([[xb + 100, G - 48], [xb + 100, G]], 5); }
    if (l > .45) {
      if (sat) dono(x - 20, G - 2, { sit: true, back: [200, -120], front: [205, -130 + Math.sin(S.t * 2) * 6], lean: -8 + Math.sin(S.t * 1.6) * 1.5 });
      else { const w = Math.sin(l * 9.5); dono(x, G - Math.abs(Math.cos(l * 9.5)) * 5, { walk: w * 7, front: [w * 38, 10], back: [-w * 38, 10] }); }
    }
  }
}

// ---------- o prédio: parede grossa, chão escuro de dentro, lajes ----------
function predio() {
  shadow(R(0, 0, BW, G), 20, 0, C.shade);
  shape(R(0, 0, BW, G), C.blush, 4.5); shape(R(56, 56, BW - 112, G - 112), C.ground, 3.5);
  for (const y of [716, 1456, 2122]) if (vis(56, y, BW - 112, 36)) slab(56, y, BW - 112, 32);
}
function canos(S) {
  const f = S.t, sp = S.vir ? 380 : 150, fa = S.vir ? 1 : .55;
  for (let j = 0; j < 3; j++) { const c = col3(j); pipe([[HOP[j], -80], [HOP[j], 106]], 46, c[0], c[1], { flow: f, speed: 330 }); flange(HOP[j], -4, 46, true); flange(HOP[j], 60, 46, true); }
  const P = (pts, w, c, on = 1, s2 = sp) => pipe(pts, w, c[0], c[1], on ? { flow: f, speed: s2, fa } : {});
  const gar = S.vir ? 0 : 1;          // na dor tudo desce para o gargalo; depois da virada segue direto para as estações
  P([[356, 634], [356, 676], [800, 676], [800, 768]], 30, col3(0), 1); P([[920, 634], [920, 768]], 30, col3(1), 1); P([[1484, 634], [1484, 676], [1040, 676], [1040, 768]], 30, col3(2), 1);
  P([[760, 1374], [760, 1418], [300, 1418], [300, 1506]], 26, col3(0), S.stOn[0] > 0 || gar, S.stOn[0] > 0 ? 380 : 60);
  P([[1080, 1374], [1080, 1418], [1540, 1418], [1540, 1506]], 26, col3(2), S.stOn[1] > 0 || gar, S.stOn[1] > 0 ? 380 : 60);
  P([[920, 1374], [920, 2066], [1484, 2066], [1484, 2166]], 26, col3(1), S.stOn[4] > 0 || gar, S.stOn[4] > 0 ? 380 : 60);
  const bl = [C.blue, C.blueL], bon = S.t >= S.T.agentes - .5;
  P([[1354, 1090], [1406, 1090]], 22, bl, bon, 420);
  P([[1650, 1374], [1650, 1470], [1764, 1470], [1764, 2100], [356, 2100], [356, 2166]], 18, bl, bon, 420); P([[920, 2100], [920, 2166]], 18, bl, bon, 420);
}

// ---------- telhado: três bocas de carga, pórtico com a placa do negócio ----------
function telhado(S) {
  if (!vis(0, -900, BW, 900)) return;
  const T = S.T, la = S.t - T.abre, names = ['MENSAGENS', 'E-MAILS', 'CONTAS'];
  // pórtico
  for (const px of [610, 1230]) { shape(R(px - 13, -640, 26, 640), C.steel, 3); line([[px - 46, 0], [px, -120], [px + 46, 0]], 5); }
  shape(R(570, -664, 700, 30, 4), C.steel, 3);
  for (let j = 0; j < 3; j++) {
    const x = HOP[j], c = col3(j), sh = Math.sin(S.t * 13 + j * 2) * 2.5;
    line([[x - 150, 0], [x - 96, -210]], 6); line([[x + 150, 0], [x + 96, -210]], 6); line([[x - 136, -60], [x + 136, -60]], 3.5);
    at(sh, 0, () => {
      shadow(`M${x - 140} -280L${x + 140} -280L${x + 40} -96L${x + 40} -74L${x - 40} -74L${x - 40} -96Z`, 12, 10, C.shade);
      shape(`M${x - 140} -280L${x + 140} -280L${x + 40} -96L${x + 40} -74L${x - 40} -74L${x - 40} -96Z`, c[0], 3.4);
      stroke(`M${x - 112} -262L${x - 44} -128`, 9, c[1], true); shape(R(x - 152, -296, 304, 22, 4), c[2], 3);
    });
    const p = bounce(seg(la, 1.5 + j * .22, 2.1 + j * .22));
    if (p > 0) at(0, (p - 1) * 600, () => { line([[x + 84, -274], [x + 84, -200]], 3); tag(x + 60, -200, names[j], c[0], { size: 32 }); });
  }
  // placa do negócio cai nas correntes e quica; a segunda entra meio tempo depois
  const p1 = bounce(seg(la, 1.25, 1.95)), nm = S.RT.placas.negocio.toUpperCase(), noite = S.t >= T.alivio + 2.2;
  if (p1 > 0) at(0, (p1 - 1) * 700, () => {
    chain(690, -640, -590); chain(1150, -640, -590);
    shadow(R(640, -590, 560, 150, 6), 12, 10, C.shade); shape(R(640, -590, 560, 150, 6), C.cream, 4); stroke(R(652, -578, 536, 126, 3), 2);
    txt(920, -478 + (fit(nm, 500, 104, 900) - 104) * .3, nm, fit(nm, 500, 104, 900), { w: 900, anchor: 'center', ls: 2 });
  });
  const p2 = seg(la, 1.7, 2.5), sw = (1 - p2) * 16 * Math.cos(p2 * 11) + Math.sin(S.t * 1.7) * 1.2, s2 = noite ? 'TRABALHA ENQUANTO VOCÊ DORME' : 'TUDO PASSA POR VOCÊ';
  if (p2 > 0) at(920, -440, () => {
    const fl = noite ? clamp(Math.abs((S.t - T.alivio - 2.2) / .3 - .0)) : 1, sz = fit(s2, 470, 48, 800);
    at(0, 54, () => { shadow(R(-260, -32, 520, 64, 4), 8, 7, C.shade); shape(R(-260, -32, 520, 64, 4), noite ? C.blue : C.ink, 2.6); txt(0, sz * .35, s2, sz, { w: 800, anchor: 'center', fill: noite ? '#ffffff' : C.cream, ls: 1.5 }); }, { sy: clamp(fl, .05, 1), sx: 1 });
    line([[-200, 0], [-200, 24]], 3); line([[200, 0], [200, 24]], 3);
  }, { rot: sw });
}

// ---------- andar A: as três caixas de entrada ----------
function salaEntrada(S, j) {
  const r = RM['A' + (j + 1)]; if (!vis(r.x, r.y - 40, r.w, r.h + 60)) return;
  const k = KIND[j], c = col3(j), key = ['mensagens', 'emails', 'contas'][j], T = S.T, cx = HOP[j];
  const q = room(r.x, r.y, r.w, r.h, c[0], { lit: S.dia }), fl = q.fl, fill = S.fill[j];
  const t0 = S.on(key) ? T[key] : T.gargalo - 2.2, l = S.t - t0, sai = S.t - S.stT[[0, 4, 1][j]];
  // bica no teto, caçamba e monte
  shape(R(cx - 34, q.y, 68, 26, 3), c[2], 2.8);
  for (let i = 0; i < 3; i++) { const ph = frac(S.t * (S.vir ? 1.5 : 1.0) + i / 3 + j * .2); CARGO[k](cx + Math.sin(i * 3 + j) * 16, lerp(q.y + 40, fl - 150 - fill * 150, ph * ph), .62, i * 50 + S.t * 70); }
  const n = Math.round(fill * 16), lean = fill > .8 ? Math.sin(S.t * 3.1) * 2.2 * (fill - .8) * 5 : 0;
  at(cx, fl - 150, () => { for (let i = 0; i < n; i++) CARGO[k]((hash(i * 3.1 + j) - .5) * 230 * (1 - i / 22), -4 - i * 12.5 + hash(i + 9) * 10, .66, (hash(i * 7 + j) - .5) * 64); }, { rot: lean });
  shape(`M${cx - 160} ${fl - 150}L${cx + 160} ${fl - 150}L${cx + 112} ${fl}L${cx - 112} ${fl}Z`, C.wallS, 3); stroke(`M${cx - 132} ${fl - 132}L${cx - 100} ${fl - 18}`, 7, C.wall, true);
  shape(R(cx - 176, fl - 164, 352, 20, 4), c[2], 2.8);
  const nf = Math.round(clamp((fill - .55) * 2.4) * 7);
  for (let i = 0; i < nf; i++) CARGO[k](q.x + 30 + hash(i * 5 + j) * (q.w - 60), fl + 2, .58, (hash(i + j * 3) - .5) * 30);
  // os itens com texto: caem da bica e se amontoam à vista
  const itens = S.RT.textos[['whatsapp', 'emails'][j]] || [];
  if (j < 2) for (let i = 0; i < Math.min(4, itens.length); i++) {
    const a = l - .2 - i * .34; if (a < 0) continue; if (sai > .2 + i * .12) continue;
    const p = eo(seg(a, 0, .55)), sx = q.x + 14 + (i % 2) * 38, sy = q.y + 70 + i * 68, rot = ((i % 2) ? 4 : -5) * (1 + .15 * Math.sin(S.t * 2 + i));
    at(lerp(cx - 130, sx, p), lerp(q.y - 90, sy, p), () => {
      if (j == 0) { bolha(0, 0, 284, 58, C.teal); txt(16, 40, itens[i], fit(itens[i], 254, 30, 700, FONT.s), { fam: FONT.s, w: 700, fill: C.cream, min: 7 }); }
      else { shadow(R(0, 0, 284, 60, 4), 6, 5, C.wallS); shape(R(0, 0, 284, 60, 4), C.red, 2.6); stroke('M2 2L34 30L2 58', 2.6, C.cream); shape(R(44, 9, 232, 42, 3), C.cream, 2); txt(54, 40, itens[i], fit(itens[i], 214, 28, 700, FONT.s), { fam: FONT.s, w: 700, min: 7 }); }
    }, { rot: rot * .7 + (1 - p) * 40 });
  }
  if (j == 2) {   // a conta que vence hoje
    const a = l - .3, p = eo(seg(a, 0, .6));
    if (a > 0 && sai < .3) at(lerp(cx, q.x + 140, p), lerp(q.y - 200, q.y + 190, p), () => {
      shadow('M-112 -130H112V130L84 114L56 130L28 114L0 130L-28 114L-56 130L-84 114L-112 130Z', 8, 7, C.wallS);
      shape('M-112 -130H112V130L84 114L56 130L28 114L0 130L-28 114L-56 130L-84 114L-112 130Z', C.sun, 3);
      const nm = S.RT.textos.conta; txt(0, -84, nm, fit(nm, 200, 32, 700, FONT.s), { fam: FONT.s, w: 700, anchor: 'center', min: 7 }); line([[-90, -66], [90, -66]], 2.4);
      const v = 'R$ ' + Math.round(S.RT.numeros.conta * ss(seg(a, .5, 1.5))); at(-tw(v, 44, 900) * .5 - 28, -52, () => counter(0, 0, v, 44, { sh: C.sunD }));
      carimbo(0, 72, 'VENCE HOJE', 34, C.red, seg(a, 1.5, 1.8));
    }, { rot: -5 + (1 - p) * 30 + Math.sin(S.t * 2.3) * 1.2 });
  }
  // contador (todo número aparece como contador)
  const lab = ['NA FILA', 'NÃO LIDOS', 'A PAGAR'][j], val = String(S.fila[j]).padStart(2, '0');
  const wx = q.x + q.w - 22 - Math.max(tw(lab, 22, 700, FONT.s), val.length * 33.8 + 10);
  txt(wx, q.y + 100, lab, 22, { fam: FONT.s, w: 700 }); counter(wx, q.y + 112, val, 48, { sh: C.wallS });
  // o dono correndo de sala em sala
  if (S.dono == key) {
    const ll = S.t - T[key], w = Math.sin(ll * 11), ox = q.x + q.w - 96;
    if (j == 0) dono(ox, fl, { flip: true, walk: w * 5, front: [120 + w * 30, -60], back: [150 - w * 25, -70], lean: w * 2, prop: h => CARGO.m(h[0], h[1], .34, 10) });
    if (j == 1) dono(ox, fl, { flip: true, walk: 4, front: [70 + w * 35, -10], back: [50 + w * 35, -10], lean: -10 + w * 5, prop: h => { stroke(`M${h[0] - 6} ${h[1] - 30}L${h[0] + 14} ${h[1] + 26}`, 3, C.steel, true); shape(`M${h[0] + 6} ${h[1] + 22}l14 -4l6 16l-16 4Z`, C.wallD, 1.2); } });
    if (j == 2) dono(ox, fl - Math.abs(w) * 3, { flip: true, walk: w * 6, front: [95, -20], back: [80, -10], lean: -4 + w * 3, prop: h => { for (let i = 0; i < 7; i++) shape(R(h[0] - 6 + Math.sin(ll * 5 + i) * i * .9, h[1] - 6 - i * 7, 24, 7, 1), i % 2 ? C.sun : C.sunL, 1.2); } });
  }
  plaque(r.x + 20, r.y - 26, ['CAIXA DE MENSAGENS', 'CAIXA DE E-MAILS', 'CONTAS A PAGAR'][j], ['WhatsApp', 'Gmail', 'financeiro'][j], { size: 30, sh: C.groundD });
}

// ---------- andar B: o balcão (vigia para a rua), o escritório-gargalo e a central meu-bot ----------
function balcao(S) {
  const r = RM.B1; if (!vis(r.x, r.y - 40, r.w, r.h + 60)) return;
  const q = room(r.x, r.y, r.w, r.h, C.teal, { lit: S.dia }), cx = 268, cy = 1030, rr = 124, T = S.T;
  shape(E(cx, cy, rr + 20), C.steel, 3.2); for (let i = 0; i < 10; i++) fillOnly(E(cx + Math.cos(i / 10 * TAU) * (rr + 10), cy + Math.sin(i / 10 * TAU) * (rr + 10), 3.4), C.ink);
  g.save(); g.beginPath(); g.arc(cx, cy, rr, 0, TAU); g.clip(); g.fillStyle = C.paper; g.fillRect(cx - rr, cy - rr, rr * 2, rr * 2);
  inset(cx, cy, .25, () => {
    const on = S.on('espera'), l = S.t - T.espera, gone = on ? l > 2.35 : S.t > T.noite;
    fillOnly(R(-560, 330, 1120, 240), C.paperD); line([[-560, 330], [560, 330]], 4);
    line([[330, 330], [330, 60]], 9); clock(330, -40, 100, S.hora);
    for (let i = 0; i < 3; i++) { const ph = frac(S.t * .2 + i / 3); CARGO[KIND[i]](lerp(-600, 600, ph), 330, .9, 0); }
    if (!S.vir) {
      const away = on ? Math.max(0, l - 2.35) : Math.max(0, S.t - T.noite), w = Math.sin(S.t * 10), x = -170 - away * 330;
      if (x > -760) worker(x, 330, { s: 5.2, coat: C.teal, cap: C.redD, flip: away > 0, walk: away > 0 ? w * 7 : Math.max(0, w) * 3, front: away > 0 ? [w * 35, 10] : [95, -100], back: [away > 0 ? -w * 35 : 20, 0] });
      if (on && l > 0 && !gone) {
        const p = backE(seg(l, .35, .7)), msg = wrap(S.RT.textos.cliente, 540, 50, 700, FONT.s).slice(0, 3);
        at(-110, -40, () => { bolha(-260, -330 - msg.length * 62 + 124, 600, msg.length * 62 + 40, C.teal); linhas(-230, -330 - msg.length * 62 + 182, msg, 50, { fill: C.cream }); }, { s: p });
      }
      if (on && l > .8) { const mn = Math.round(lerp(1, S.RT.numeros.espera, ss(seg(l, .8, 2.3)))); txt(60, 152, 'ESPERANDO', 42, { fam: FONT.s, w: 700 }); counter(60, 172, String(mn).padStart(2, '0'), 96, { sh: C.shade }); txt(210, 262, 'MIN', 64, { w: 900 }); }
      if (on && l > 2.45) carimbo(0, -230, 'FECHOU COM OUTRO', 84, C.red, seg(l, 2.45, 2.75), -7);
    } else if (S.stOn[0] > .5) {   // depois da virada: a cliente sai atendida
      worker(-170, 330, { s: 5.2, coat: C.teal, cap: C.redD, front: [150, -40], back: [10, 0] });
      at(-170, -60, () => { bolha(-200, -230, 400, 130, C.blue); txt(0, -140, 'Reservado às 16h', 46, { fam: FONT.s, w: 700, anchor: 'center', fill: '#ffffff' }); }, { s: backE(seg(S.t - S.stT[0], 1.6, 2.0)) });
    }
  });
  g.restore(); stroke(E(cx, cy, rr), 3.4);
  // sino do balcão
  shape(R(q.x + 40, FLB - 120, q.w - 80, 18, 3), C.blushD, 2.6); line([[q.x + 60, FLB - 102], [q.x + 60, FLB]], 5); line([[q.x + q.w - 60, FLB - 102], [q.x + q.w - 60, FLB]], 5);
  const ring = S.vir ? 0 : Math.sin(S.t * 24) * 5 * (frac(S.t * .9) < .35 ? 1 : 0);
  at(cx, FLB - 122, () => { shape('M-30 0Q-30 -34 0 -34Q30 -34 30 0Z', C.sun, 2.6); shape(E(0, -38, 6), C.sunD, 2); }, { rot: ring });
  plaque(r.x + 20, r.y - 26, 'BALCÃO', 'lá fora', { size: 30, sh: C.groundD });
}
function escritorio(S) {
  const r = RM.B2; if (!vis(r.x, r.y - 40, r.w, r.h + 60)) return;
  const T = S.T, q = room(r.x, r.y, r.w, r.h, C.red, { lit: S.dia }), fx = 920, fy = q.y;
  // funil onde os três canos se encontram, entupido
  const jam = S.jam, nj = Math.round(jam * 13);
  shape(`M${fx - 200} ${fy}L${fx + 200} ${fy}L${fx + 44} ${fy + 150}L${fx + 44} ${fy + 190}L${fx - 44} ${fy + 190}L${fx - 44} ${fy + 150}Z`, C.wallS, 3.2);
  clipRect(fx - 200, fy, 400, 150, () => { for (let i = 0; i < nj; i++) CARGO[KIND[i % 3]](fx + (hash(i * 2.3) - .5) * (60 + (13 - i) * 20), fy + 146 - i * 10 + Math.sin(S.t * 9 + i) * 1.5, .6, (hash(i * 5) - .5) * 70); });
  shape(R(fx - 54, fy + 186, 108, 16, 3), C.redD, 2.6);
  gauge(640, 930, 56, S.pressao + Math.sin(S.t * 17) * .025); txt(640, 1016, 'PRESSÃO', 20, { fam: FONT.s, w: 700, anchor: 'center' });
  clock(1220, 930, 62, S.hora); counter(1220 - 78, 1010, S.hhmm, 40, { sh: C.wallS });
  lamp(1080, q.y, q.y + 96, S.dia, Math.sin(S.t * 1.4) * 2);
  // bancada, esteira de saída
  shape(R(690, 1236, 450, 22, 3), C.blushD, 3); line([[720, 1258], [720, FLB]], 6); line([[1110, 1258], [1110, FLB]], 6); line([[720, 1300], [1110, 1300]], 3.4);
  shape(`M604 1250H690V${FLB}H624Z`, C.wallS, 3); shape(R(596, 1236, 100, 16, 3), C.redD, 2.6);
  const cena = S.cena, mesa = S.dono == 'mesa';
  if (!S.vir) {   // um por vez: cai do funil, leva o carimbo, sai pela esquerda
    const per = .86, ph = frac(S.t / per), i0 = Math.floor(S.t / per), k = KIND[((i0 % 3) + 3) % 3], slow = cena == 'noite' ? 0 : 1;
    if (slow) {
      if (ph < .3) CARGO[k](940, lerp(fy + 200, 1236, eio(ph / .3)), .7, 0);
      else if (ph < .62) CARGO[k](940, 1236 + (ph > .46 && ph < .56 ? 3 : 0), .7, 0);
      else CARGO[k](lerp(940, 650, eio((ph - .62) / .38)), 1236, .7, (ph - .62) * -60);
    } else CARGO.m(940, 1236, .7, 0);
    if (mesa) {
      if (cena == 'noite' && S.l('noite') > 1.2) { const d = eio(seg(S.l('noite'), 1.2, 1.9)); dono(1040, FLB, { flip: true, sit: false, lean: -36 * d, front: [95, -20], back: [90, 0], head: [0, 3 * d] }); if (d > .9) zzz(1010, 1150, S.t); }
      else { const b = ph > .4 && ph < .56 ? 1 : 0, a = lerp(150, 78, eio(seg(ph, .34, .46))) + (ph > .56 ? lerp(-72, 0, 1 - seg(ph, .56, .8)) * -1 : 0); dono(1040, FLB, { flip: true, front: [slow ? clamp(a, 78, 150) : 60, -25], back: [20 + Math.sin(S.t * 6) * 12, -40], lean: -5 - b * 4, prop: h => { shape(R(h[0] - 7, h[1] - 3, 14, 14, 2), C.red, 1.4); stroke(`M${h[0]} ${h[1] - 3}v-9`, 3.5, C.ink, true); } }); }
    }
  } else {
    // o terminal meu-bot sobe da bancada; o bilhete da ordem sai dele
    const lo = S.t - T.ordem, pt = backE(seg(lo, .05, .45), 2.2);
    at(940, 1236, () => { shape(R(-52, -72, 104, 72, 6), C.blue, 3); shape(R(-40, -62, 80, 40, 3), C.blueL, 2.2); txt(0, -32, 'mb', 30, { fam: FONT.s, w: 800, anchor: 'center', fill: C.blueD, min: 5 }); shape(R(-60, -8, 120, 12, 3), C.blueD, 2.2); fillOnly(E(38, -15, 4), Math.sin(S.t * 9) > 0 ? C.sun : C.cream); }, { s: pt });
    pipe([[1004, 1206], [1060, 1206], [1060, 1090], [1362, 1090]], 22, C.blue, C.blueL, S.t >= T.agentes - .5 ? { flow: S.t, speed: 420 } : {});
    if (mesa) {
      const typing = lo > .55 && lo < 2.75, w = Math.sin(S.t * 26);
      if (cena == 'ordem') dono(1040, FLB, { flip: true, front: [typing ? 82 + w * 9 : 80, -10], back: [typing ? 74 - w * 9 : 60, -10], lean: -6 });
      else if (cena != 'ok') { const sip = pulse(frac(S.t * .45), .1, .35); dono(1040, FLB, { flip: true, front: [60 + sip * 80, -30 - sip * 70], back: [-20, 30], lean: 3, prop: h => { shape(R(h[0] - 6, h[1] - 12, 12, 13, 2), C.cream, 1.4); } }); }
    }
  }
  plaque(r.x + 20, r.y - 26, S.vir ? 'SALA DO DONO' : 'GARGALO', 'você', { size: 34, sh: C.groundD, bg: S.vir ? C.cream : C.sun });
  if (S.vir) bilhete(S); if (S.t >= T.ok - .1 && S.t < T.alivio + 1.5) portao(S);
}
function bilhete(S) {    // a ordem: um bilhete de serviço datilografado, que depois é sugado pelo tubo azul
  const lo = S.t - S.T.ordem; if (lo < .35 || lo > 3.75) return;
  const up = eo(seg(lo, .35, .75)), go = eio(seg(lo, 3.15, 3.7)), X = 600, Y = 812, Wd = 640, Hd = 330;
  const s = S.RT.textos.ordem, size = s.length > 56 ? 40 : 46, ls = wrap(s, Wd - 150, size, 700, FONT.s), nch = Math.floor(seg(lo, .75, 2.75) * s.length);
  at(lerp(940, 1060, go), lerp(1164, 1100, go), () => {
    at(-340, -352, () => {
      const x = 0, y = 0;
      shadow(R(x, y, Wd, Hd, 6), 10, 9, C.wallS); shape(R(x, y, Wd, Hd, 6), C.cream, 3.2);
      shape(R(x, y, 96, Hd, 6), C.blue, 3.2); g.setLineDash([8, 8]); line([[x + 96, y + 8], [x + 96, y + Hd - 8]], 2.6, C.cream); g.setLineDash([]);
      at(x + 48, y + Hd / 2, () => txt(0, 14, 'ORDEM', 40, { w: 900, anchor: 'center', fill: '#ffffff', ls: 3 }), { rot: -90 });
      let left = nch, cxp = 0, cyp = 0;
      ls.forEach((ln, i) => { const part = ln.slice(0, Math.max(0, left)); left -= ln.length + 1; const yy = y + (Hd - ls.length * size * 1.24) / 2 + size * .9 + i * size * 1.24; if (part) { txt(x + 124, yy, part, size, { fam: FONT.s, w: 700 }); cxp = x + 124 + tw(part, size, 700, FONT.s); cyp = yy; } });
      if (nch < s.length && Math.sin(S.t * 14) > -.3 && cyp) fillOnly(R(cxp + 4, cyp - size * .8, 5, size), C.blue);
      if (lo > 2.85) carimbo(x + Wd - 130, y + Hd - 56, 'ENVIADA', 34, C.blue, seg(lo, 2.85, 3.1), -6);
    });
  }, { sy: up * (1 - go * .94), sx: (1 - go * .94) * lerp(.3, 1, up) });
}
function portao(S) {     // "Nada importante sem o seu OK": o agente segura o PARE; o cartão desce; o dono confirma
  const T = S.T, l = S.t - T.ok, CONF = 2.75, ok = l >= CONF, out = seg(S.t, T.alivio + .6, T.alivio + 1.3);
  // agente-porteiro e o pacote da proposta
  const up = ok ? 1 - eio(seg(l, CONF + .15, CONF + .5)) : backE(seg(l, .15, .5));
  const px = ok ? lerp(730, 640, eio(seg(l, CONF + .3, CONF + .9))) : lerp(1100, 730, eo(seg(l, 0, .5))), py = ok ? 1236 + eio(seg(l, CONF + .8, CONF + 1.2)) * 110 : 1236;
  if (l < CONF + 1.2) { pacote(px, py, 1.1, C.blueL); txt(px, py - 16, 'ANA', 18, { w: 900, anchor: 'center', min: 6 }); }
  agent(548, FLB, { s: 1.5, front: [lerp(40, 176, up), lerp(0, -6, up)], back: [20, 0], walk: 2, prop: h => { if (up > .05) { stroke(`M${h[0]} ${h[1]}v-26`, 3, C.ink, true); stopSign(h[0], h[1] - 46, 24); } } });
  // o cartão "Aguardando você"
  const X = 604, Y = 790, Wd = 680, Hd = 404, drop = bounce(seg(l, .35, 1.05)) * (1 - eio(out));
  clipRect(RM.B2.x + 14, RM.B2.y + 14, RM.B2.w - 28, RM.B2.h - 28, () => cartao(X, Y, Wd, Hd, drop, () => {
    shape(R(X, Y, Wd, 70, 5), C.blue, 2.8); mbIcon(X + 46, Y + 35, 44); txt(X + 84, Y + 50, 'Aguardando você', 46, { w: 800, fill: '#ffffff', ls: 1 });
    const body = wrap('A Ana pediu a proposta. Montei com a sua tabela: R$ 2.400 em 3 vezes. Envio?', Wd - 70, 38, 600, FONT.s);
    linhas(X + 36, Y + 124, body, 38, { w: 600 });
    const by = Y + Hd - 102, pr = pulse(l, CONF - .08, .3), hot = !ok && l > 1.4 ? 1 + Math.sin(S.t * 7) * .02 : 1;
    at(X + Wd - 36 - 150, by + 38 + pr * 5, () => { if (!pr) shadow(R(-150, -38, 300, 76, 10), 6, 6, C.wallS); shape(R(-150, -38, 300, 76, 10), ok ? C.blueD : C.blue, 3); txt(0, 15, 'Confirmar', 44, { w: 800, anchor: 'center', fill: '#ffffff', ls: 1 }); }, { s: hot });
    shadow(R(X + 36, by, 260, 76, 10), 6, 6, C.wallS); shape(R(X + 36, by, 260, 76, 10), C.cream, 3); txt(X + 166, by + 53, 'Recusar', 44, { w: 800, anchor: 'center', ls: 1 });
    if (ok) carimbo(X + Wd - 210, Y + 236, 'CONFIRMADO', 50, C.teal, seg(l, CONF + .05, CONF + .35), -8);
  }, { ch: 300, fall: 560 }));
  // o dono vai até o botão e aperta
  if (S.dono == 'ok') { const wk = seg(l, .6, 1.6), x = lerp(1040, 1196, eio(wk)), w = wk < 1 && wk > 0 ? Math.sin(l * 12) : 0, reach = eio(seg(l, 1.9, CONF)) * (1 - eio(seg(l, CONF + .25, CONF + .7))); dono(x, FLB, { walk: w * 6, front: [lerp(20, 176, reach), lerp(0, 8, reach)], back: [ok ? 150 * eio(seg(l, CONF + .4, CONF + .8)) : -w * 30, ok ? -40 : 10], lean: -2 * reach }); }
}
function central(S) {
  const r = RM.B3; if (!vis(r.x, r.y - 40, r.w, r.h + 60)) return;
  const T = S.T, la = S.t - T.agentes, on = S.cenOn, q = room(r.x, r.y, r.w, r.h, C.blue, { lit: lerp(.1, 1, on) }), cx = 1572;
  // o armário da central
  shape(R(cx - 120, 850, 240, 330, 8), on > .5 ? C.blue : C.blueD, 3.2); shape(R(cx - 100, 868, 200, 150, 5), C.blueL, 2.4);
  const pu = 1 + (on > .5 ? Math.sin(S.t * 6) * .04 : 0); at(cx, 943, () => mbIcon(0, 0, 104), { s: pu });
  for (let i = 0; i < 5; i++) shape(E(cx - 80 + i * 40, 1050, 11), on > .5 && Math.sin(S.t * 8 + i * 1.3) > 0 ? C.sun : C.cream, 2.2);
  gear(cx - 60, 1120, 30, 8, on * S.t * 160, C.sun); gear(cx + 10, 1132, 22, 7, -on * S.t * 220 + 20, C.blueL); shape(R(cx + 50, 1096, 50, 60, 3), C.ground, 2.4);
  for (let i = 0; i < 3; i++) fillOnly(R(cx + 56, 1104 + i * 16, 38 * (on > .5 ? .5 + .5 * Math.abs(Math.sin(S.t * 5 + i)) : .2), 8), C.teal);
  // porta e os cinco agentes saindo, um por um, e descendo pelo alçapão
  shape(R(cx - 54, FLB - 132, 108, 132, 3), C.ground, 3); shape(R(q.x + q.w - 76, FLB - 6, 64, 14, 2), C.ground, 2.2);
  clipRect(q.x, q.y, q.w, FLB + 6 - q.y, () => {
    for (let i = 0; i < 5; i++) {
      const a = la - .25 - i * .3; if (a < 0 || a > 1.5) continue;
      const wx = lerp(cx, q.x + q.w - 44, eio(seg(a, .1, .65))), fall = Math.max(0, a - .68), wy = FLB + fall * fall * 2200, w = Math.sin(a * 22);
      if (wy < FLB + 150) agent(wx, wy, { s: 1.5 * lerp(.6, 1, seg(a, 0, .15)), walk: fall ? 0 : w * 6, front: [fall ? 170 : w * 40, 0], back: [fall ? 170 : -w * 40, 0] });
    }
  });
  if (on < 1) vel(q, (1 - on) * .5);
  plaque(r.x + 20, r.y - 26, 'CENTRAL', 'meu-bot', { size: 30, sh: C.groundD, bg: on > .5 ? C.cream : C.wallS });
}
function vel(q, a) { if (a > .01) { g.globalAlpha *= a; g.fillStyle = C.ground; g.fillRect(q.x, q.y, q.w, q.h); g.globalAlpha /= a; } }

// ---------- andares C e D: as cinco estações que os agentes assumem ----------
const ST = [
  { r: 'C1', col: 'teal', a: 'ATENDE', b: 'WhatsApp', px: 450 }, { r: 'C2', col: 'sun', a: 'LANÇA', b: 'financeiro', px: 1670 },
  { r: 'D1', col: 'teal', a: 'ANOTA', b: 'CRM', px: 250 }, { r: 'D2', col: 'sun', a: 'CONSULTA', b: 'navegador', px: 1100 }, { r: 'D3', col: 'red', a: 'RESUME', b: 'Gmail', px: 1290 },
];
function estacao(S, i) {
  const st = ST[i], r = RM[st.r]; if (!vis(r.x, r.y - 40, r.w, r.h + 60)) return;
  const on = S.stOn[i], l = S.t - S.stT[i], q = room(r.x, r.y, r.w, r.h, C[st.col], { lit: lerp(.1, 1, on) }), m = Math.max(0, l);
  line([[st.px, q.y], [st.px, q.fl]], 4, C.blue);     // o poste por onde o agente desce
  const drop = bounce(seg(l, .4, 1.0));
  clipRect(q.x, q.y, q.w, q.h, () => [est1, est2, est3, est4, est5][i](S, q, m, l, drop));
  if (l >= 0) { const d = bounce(seg(l, 0, .5)); EST_AG[i](S, st.px, lerp(q.y + 70, q.fl, d), m, d < 1); }
  if (on < 1) vel(q, (1 - on) * .55);
  const pop = l >= 0 ? lerp(.6, 1, backE(seg(l, 0, .4), 4)) * (1 + .25 * pulse(S.t - S.T.alivio, 1.9 + i * .22, .35)) : 1;
  plaque(r.x + 20, r.y - 26, st.a, st.b, { n: i + 1, on: l >= 0, pop, size: 32, sh: C.groundD });
  if (l < 0) { shape(E(r.x + r.w - 46, r.y + 46, 11), Math.sin(S.t * 5 + i) > .3 ? C.red : C.redD, 2.2); txt(r.x + r.w - 66, r.y + 54, 'PARADA', 22, { w: 800, anchor: 'right', fill: C.cream, ls: 1 }); }
}
const EST_AG = [
  (S, x, y, m, cai) => agent(x, y, { s: 1.5, flip: true, front: cai ? [170, 0] : [70 + 50 * Math.abs(Math.sin(m * 9)), -20], back: cai ? [170, 0] : [30, -20] }),
  (S, x, y, m, cai) => agent(x, y, { s: 1.5, flip: true, front: cai ? [170, 0] : [110 + 40 * Math.sin(m * 7.3), -30], back: cai ? [170, 0] : [20, 0] }),
  (S, x, y, m, cai) => agent(x, y, { s: 1.5, flip: true, front: cai ? [170, 0] : [85 + 14 * Math.sin(m * 16), -30], back: cai ? [170, 0] : [70, -40], prop: h => { if (!cai) shape(R(h[0] - 2, h[1] - 12, 16, 12, 1), C.cream, 1.2); } }),
  (S, x, y, m, cai) => agent(x, y, { s: 1.5, flip: true, front: cai ? [170, 0] : [100 + 20 * Math.sin(m * 5), -20], back: cai ? [170, 0] : [60, -30] }),
  (S, x, y, m, cai) => agent(x, y, { s: 1.5, front: cai ? [170, 0] : [80 + 12 * Math.sin(m * 20), -10], back: cai ? [170, 0] : [70 - 12 * Math.sin(m * 20), -10] }),
];
function est1(S, q, m, l, drop) {      // ① ATENDE | WhatsApp
  const fl = q.fl, by = fl - 74;
  shape(R(266, q.y, 68, 24, 3), C.tealD, 2.6); trestle(170, by, fl, 22); trestle(400, by, fl, 22); belt([150, by], [420, by], 1, m * 150);
  for (let j = 0; j < 4; j++) {
    const ph = frac(m * .75 + j / 4);
    if (l < 0) { if (j < 3) CARGO.m(190 + j * 70, by - 11, .6, (j - 1) * 8); continue; }
    if (ph < .28) CARGO.m(300, lerp(q.y + 30, by - 11, (ph / .28) ** 2), .6, 0);
    else if (ph < .7) CARGO.m(lerp(300, 410, (ph - .28) / .42), by - 11, .6, 0);
    else { const u = (ph - .7) / .3; at(lerp(420, 470, u), lerp(by - 30, q.y + 30, u), () => { g.globalAlpha *= 1 - u * u; shape('M-40 -52H40A8 8 0 0 1 48 -44V-14A8 8 0 0 1 40 -6H14L30 8L0 -6H-40A8 8 0 0 1 -48 -14V-44A8 8 0 0 1 -40 -52Z', C.blue, 2.6); stroke('M-30 -36l12 12l22 -24', 5, '#ffffff', true); }, { s: .62 }); }
  }
  txt(q.x + 26, q.y + 118, 'NA FILA', 20, { fam: FONT.s, w: 700 }); counter(q.x + 26, q.y + 128, String(S.fila[0]).padStart(2, '0'), 44, { sh: C.wallS });
  if (l < 0) return;
  cartao(520, 1596, 338, 318, drop, () => {
    const a = wrap('Vocês têm horário amanhã à tarde?', 236, 26, 700, FONT.s), b = wrap('Temos às 14h e às 16h.', 220, 26, 700, FONT.s);
    const p1 = backE(seg(l, .95, 1.2)), p2 = backE(seg(l, 1.45, 1.7));
    at(536, 1614, () => { bolha(0, 0, 270, a.length * 32 + 26, C.tealL); linhas(16, 36, a, 26); }, { s: p1 });
    at(842, 1900, () => { const h = b.length * 32 + 26; bolha(-256, -h - 22, 256, h, C.blue, { right: true }); linhas(-240, -h + 14, b, 26, { fill: '#ffffff' }); }, { s: p2 });
  });
}
function est2(S, q, m, l, drop) {      // ② LANÇA | financeiro
  const fl = q.fl, by = fl - 74, per = 1.1, ph = frac(m / per), dn = l < 0 ? 0 : pulse(ph, .28, .16);
  shape(R(1506, q.y, 68, 24, 3), C.sunD, 2.6); trestle(1440, by, fl, 22); trestle(1620, by, fl, 22); belt([1410, by], [1640, by], 1, -m * 150);
  // a prensa de lançar
  line([[1490, q.y + 120], [1490, by - 12]], 6); line([[1590, q.y + 120], [1590, by - 12]], 6); shape(R(1474, q.y + 96, 132, 30, 4), C.steel, 3);
  line([[1540, q.y + 126], [1540, q.y + 190 + dn * 92]], 9, C.steel); shape(R(1500, q.y + 190 + dn * 92, 80, 26, 4), C.sun, 3);
  if (l < 0) CARGO.c(1540, by - 11, .62, 0);
  else {
    if (ph < .25) CARGO.c(1540 + 60 * (1 - ph / .25), lerp(q.y + 240, by - 11, 1), .62, 0), 0;
    else if (ph < .5) CARGO.c(1540, by - 11, .62, 0);
    else CARGO.c(lerp(1540, 1400, (ph - .5) / .5), by - 11 + Math.max(0, ph - .9) * 600, .62, 0);
    if (ph > .36 && ph < 1) stroke(`M${lerp(1540, 1400, Math.max(0, (ph - .5) / .5)) - 9} ${by - 34}l7 7l12 -14`, 4, C.blue, true);
  }
  shape(`M1376 ${fl - 54}H1436L1428 ${fl}H1384Z`, C.wallS, 2.8);
  gear(1690, q.y + 120, 34, 9, m * 140, C.sun);
  if (l < 0) return;
  cartao(992, 1596, 372, 318, drop, () => {
    txt(1014, 1644, 'FINANCEIRO', 36, { w: 900, ls: 2 }); line([[1012, 1660], [1344, 1660]], 2.6);
    const nm = S.RT.textos.conta, v = 'R$ ' + Math.round(S.RT.numeros.conta * ss(seg(l, .95, 1.5)));
    txt(1014, 1708, nm, fit(nm, 330, 30, 700, FONT.s), { fam: FONT.s, w: 700 }); counter(1014, 1730, v, 52, { sh: C.wallS });
    g.globalAlpha *= .5; line([[1014, 1836], [1344, 1836]], 2); line([[1014, 1866], [1240, 1866]], 2); g.globalAlpha /= .5;
    carimbo(1240, 1852, 'LANÇADO', 40, C.blue, seg(l, 1.55, 1.85), -8);
  });
}
function est3(S, q, m, l, drop) {      // ③ ANOTA | CRM
  const fl = q.fl;
  shadow(R(126, fl - 250, 96, 250, 4), 8, 7, C.wallS); shape(R(126, fl - 250, 96, 250, 4), C.teal, 3);
  for (let i = 0; i < 3; i++) { const o = l >= 0 && i == (Math.floor(m / .8) % 3) ? pulse(frac(m / .8), 0, .9) * 30 : 0; shape(R(134 + o, fl - 242 + i * 80, 80, 70, 3), C.tealL, 2.4); shape(R(160 + o, fl - 216 + i * 80, 28, 10, 2), C.cream, 1.8); if (o > 6) for (let k = 0; k < 3; k++) shape(R(140 + k * 8, fl - 252 + i * 80, 16, 12, 1), C.cream, 1.4); }
  if (l < 0) return;
  cartao(292, 2222, 304, 196, drop, () => {
    shape(R(292, 2222, 304, 44, 5), C.teal, 2.8); txt(308, 2255, 'FICHA DA CLIENTE', 26, { w: 800, fill: C.cream, ls: 1 });
    shape(E(338, 2318, 26), C.tealL, 2.4); shape(E(338, 2310, 9), C.skin, 1.8); stroke('M322 2334Q338 2318 354 2334', 2, C.ink);
    txt(378, 2330, 'ANA', 52, { w: 900, ls: 2 });
    const s = 'quer a proposta até sexta', n = Math.floor(seg(l, 1.0, 1.7) * s.length);
    txt(308, 2390, s.slice(0, n), 22, { fam: FONT.s, w: 700 });
  }, { ch: 120, fall: 320 });
}
function est4(S, q, m, l, drop) {      // ④ CONSULTA | navegador
  const fl = q.fl; line([[855, fl], [855, 2440]], 7); line([[800, fl], [910, fl]], 7);
  gear(1140, q.y + 60, 26, 8, m * 180, C.sun);
  if (l < 0) { shape(R(700, 2240, 310, 200, 6), C.steel, 3); return; }
  cartao(690, 2216, 330, 226, drop, () => {
    shape(R(690, 2216, 330, 46, 5), C.sun, 2.8); for (let i = 0; i < 3; i++) shape(E(710 + i * 20, 2239, 6), [C.red, C.cream, C.teal][i], 1.6);
    shape(R(772, 2225, 236, 28, 14), C.cream, 2); txt(890, 2246, 'site do fornecedor', 19, { fam: FONT.s, w: 700, anchor: 'center' });
    const p = seg(l, .95, 1.3); if (p > 0) { txt(708, 2316, 'PEDIDO 1042', 46, { w: 900, ls: 1.5 }); }
    const s = 'saiu hoje às 9h40', n = Math.floor(seg(l, 1.2, 1.8) * s.length); txt(708, 2352, s.slice(0, n), 25, { fam: FONT.s, w: 700 });
    line([[712, 2410], [1000, 2410]], 4, C.wallS); const u = ss(seg(l, 1.0, 2.2)); line([[712, 2410], [lerp(712, 940, u), 2410]], 4, C.teal);
    at(lerp(712, 940, u), 2410, () => { shape(R(-22, -26, 30, 20, 2), C.teal, 2); shape(R(8, -20, 14, 14, 2), C.tealL, 2); shape(E(-12, -3, 5), C.ink, 0); shape(E(12, -3, 5), C.ink, 0); });
    const lx = 760 + 200 * (.5 + .5 * Math.sin(m * 2.6)); if (l > 1) { stroke(E(lx, 2392, 20), 4.5, C.ink); stroke(`M${lx + 15} 2407l14 16`, 6, C.ink); }
  }, { ch: 120, fall: 340 });
}
function est5(S, q, m, l, drop) {      // ⑤ RESUME | Gmail
  const fl = q.fl, sh = l < 0 ? 0 : Math.sin(m * 30) * 4;
  shape(R(1450, q.y, 68, 24, 3), C.redD, 2.6);
  at(sh, 0, () => { shape('M1356 2452L1620 2484L1620 2500L1356 2468Z', C.steel, 2.8); for (let i = 0; i < 9; i++) line([[1376 + i * 28, 2456 + i * 3.4], [1376 + i * 28, 2470 + i * 3.4]], 2.4, C.wallD); line([[1356, 2460], [1318, 2452]], 6); });
  shape(`M1380 ${fl - 70}H1560L1544 ${fl}H1396Z`, C.wallS, 2.8); txt(1470, fl - 24, 'DEPOIS', 24, { w: 800, anchor: 'center', ls: 1 });
  shape(R(1636, fl - 52, 76, 14, 3), C.red, 2.6); line([[1674, fl - 38], [1674, fl]], 5);
  if (l >= 0) for (let j = 0; j < 5; j++) {
    const ph = frac(m * .7 + j / 5), urg = j == 0;
    if (ph < .35) CARGO.e(1484, lerp(q.y + 250, 2450, (ph / .35) ** 2), urg ? .62 : .44, j * 40);
    else if (!urg) CARGO.e(1484 + (j - 2) * 22, lerp(2476, fl - 30, ((ph - .35) / .65)), .44, j * 40 + ph * 200);
    else { const u = (ph - .35) / .65; at(lerp(1484, 1674, eio(u)), lerp(2452, fl - 52, eio(u)), () => { CARGO.e(0, 0, .62, 0); txt(0, -8, '!', 30, { w: 900, anchor: 'center', fill: C.cream, min: 5 }); }); }
  }
  if (l < 0) return;
  cartao(1296, 2212, 388, 186, drop, () => {
    txt(1318, 2262, 'RESUMO DE HOJE', 40, { w: 900, ls: 1.5 }); line([[1316, 2278], [1664, 2278]], 2.6);
    const p = backE(seg(l, 1.0, 1.3)); at(1318, 2316, () => { shape(R(0, -24, 150, 44, 5), C.red, 2.4); txt(75, 9, 'URGENTE', 28, { w: 900, anchor: 'center', fill: C.cream, ls: 1 }); }, { s: p });
    const u = seg(l, 1.2, 1.6); if (u > 0) line([[1484, 2316], [1484 + 176 * u, 2316]], 6, C.ink);
    const s = 'o resto fica para depois', n = Math.floor(seg(l, 1.4, 2.0) * s.length); txt(1318, 2378, s.slice(0, n), 24, { fam: FONT.s, w: 700 });
  }, { ch: 120, fall: 320 });
}

export function mundo(S) {
  fora(S); placaFinal(S); portaria(S);
  if (vis(-40, -40, BW + 80, G + 80, 0)) {
    predio(); canos(S);
    for (let j = 0; j < 3; j++) salaEntrada(S, j);
    balcao(S); central(S); escritorio(S);
    for (let i = 0; i < 5; i++) estacao(S, i);
  }
  telhado(S); rua(S);
}
