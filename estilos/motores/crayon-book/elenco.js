// Elenco do livro: a pessoa (dono, cliente Ana) e o agente do meu-bot. Desenho próprio deste motor (não é o elenco da demo):
// cabeça redonda (~2,6 cabeças de altura), olho de ponto com brilho de cera branca, bochecha rosa, braço de tubo, mão de luva.
// Atuação por substituição: cada pose/expressão é um desenho novo. Origem local = meio dos pés; altura da pessoa ≈ 330.
import { line, fill, dab, ellipse, smooth, xf, text, PEN } from './crayon.js';
import { part, tube, curve } from './rig.js';
import { hash } from './lib.js';

// a caixa de giz: 12 bastões (contorno índigo-ameixa, nunca preto; o branco é a cera que resiste à aguada)
export const K = { tinta: '#2f2a5a', azul: '#1f6feb', vermelho: '#d9463a', laranja: '#ee8b35', amarelo: '#f6c636', verde: '#5aa651', rosa: '#ef8fa6',
  pessego: '#f3c3a0', marrom: '#7b4a2f', ocre: '#e3b565', violeta: '#7a5fb0', branco: '#fbfaf4' };
export const cor = (n, d) => K[n] || (/^#[0-9a-f]{6}$/i.test(n || '') ? n : K[d] || d);
const mir = pts => pts.map(([x, y]) => [-x, y]);

export const BRACOS = {
  baixo: [[-44, -178], [-62, -140], [-58, -100]],
  mesa: [[-44, -176], [-70, -140], [-62, -112]],
  cabeca: [[-44, -178], [-96, -196], [-64, -268]],
  cima: [[-44, -182], [-84, -236], [-98, -296]],
  cima2: [[-44, -182], [-92, -228], [-116, -284]],
  acena: [[-44, -182], [-88, -224], [-104, -288]],
  acena2: [[-44, -182], [-96, -216], [-130, -270]],
  aponta: [[-44, -178], [-92, -172], [-134, -180]],
  cruza: [[-44, -176], [-58, -132], [10, -128]],
  dorme: [[-44, -168], [-92, -128], [-26, -112]],
  botao: [[-44, -182], [-82, -252], [-102, -340]],
};
const PERNAS = {
  pe: [[[-18, -96], [-20, -50], [-22, -8]], [[18, -96], [20, -50], [22, -8]]],
  anda1: [[[-10, -96], [-30, -52], [-44, -10]], [[10, -96], [26, -54], [40, -12]]],
  anda2: [[[-10, -96], [4, -52], [-6, -8]], [[10, -96], [0, -54], [10, -12]]],
  bate: [[[-18, -96], [-20, -50], [-22, -8]], [[18, -96], [26, -52], [34, -14]]],
};

// o: x, y, s, flip, r, cores {pele, camisa, calca, cabelo}, estilo 'curto'|'longo', oculos, expr, olhar [dx,dy], bracos {L,R} (nome ou pontos),
//    pernas (nome | false), cabeca [dx,dy], tilt, frente (braços na frente da cabeça), seed
export function pessoa(C, o) {
  const s = o.s || 1, sd = o.seed || 100, cr = o.cores || {};
  const T = pts => xf(pts, { x: o.x || 0, y: o.y || 0, s, r: o.r || 0, sx: o.flip ? -1 : 1 });
  const LW = 7 * Math.sqrt(s), lo = (seed, e = {}) => ({ w: LW, seed, ...e });
  const pele = cor(cr.pele, 'pessego'), camisa = cor(cr.camisa, 'vermelho'), calca = cor(cr.calca, 'violeta'), cabelo = cor(cr.cabelo, 'marrom');
  const skinF = { col: pele, p: pele === K.pessego ? 0.55 : 0.8, gap: 10, w: 12, ang: 0.5, seed: sd + 2, over: 4 };
  const shirtF = { col: camisa, p: 0.85, gap: 9.5, w: 12, ang: 0.4, seed: sd + 1, over: 5 };
  const hairF = { col: cabelo, p: 0.9, gap: 8, w: 11, ang: 1.15, seed: sd + 3, over: 3 };
  const hd = o.cabeca || [0, 0], tilt = o.tilt || 0;
  const Hd = pts => T(xf(pts, { x: hd[0], y: -250 + hd[1], r: tilt, ox: 0, oy: 55 }));
  const arm = (side) => { const a = (o.bracos || {})[side] ?? 'baixo'; const p = typeof a === 'string' ? BRACOS[a] || BRACOS.baixo : a; return side === 'R' && (typeof a === 'string' || o.espelha) ? mir(p) : p; };
  const drawArm = (side, k) => {
    const pts = arm(side); const c = curve(pts, 5);
    part(C, T(tube(c, 19, 17)), { ...shirtF, seed: sd + 60 + k, ang: 1.0 }, lo(sd + 61 + k));
    const h = pts[pts.length - 1]; part(C, T(ellipse(h[0], h[1], 14, 13, 18)), { ...skinF, seed: sd + 64 + k, gap: 7 }, lo(sd + 65 + k, { w: LW * .9 }));
  };
  // cabelo de trás (longo)
  if (o.estilo === 'longo') part(C, Hd(smooth([[-76, -14], [-72, -56], [-42, -82], [0, -90], [42, -82], [72, -56], [76, -14], [84, 44], [72, 90], [34, 74], [-34, 74], [-72, 90], [-84, 44]], 5)), hairF, lo(sd + 4));
  // pernas
  if (o.pernas !== false) {
    const lg = PERNAS[o.pernas || 'pe'] || PERNAS.pe;
    lg.forEach((pts, i) => {
      part(C, T(tube(curve(pts, 4), 24, 22)), { col: calca, p: 0.8, gap: 9, w: 11, ang: 1.3, seed: sd + 70 + i }, lo(sd + 72 + i));
      const f = pts[pts.length - 1]; part(C, T(ellipse(f[0] + 8, f[1] + 2, 22, 11, 16)), { col: K.tinta, p: 0.8, gap: 5, w: 7, seed: sd + 75 + i }, lo(sd + 77 + i));
    });
  }
  // tronco
  part(C, T(smooth([[-46, -190], [0, -196], [46, -190], [54, -130], [50, -90], [0, -84], [-50, -90], [-54, -130]], 5)), shirtF, lo(sd + 10));
  if (!o.frente) { drawArm('L', 0); drawArm('R', 4); }
  // cabeça
  part(C, Hd(ellipse(0, 0, 64, 60, 40)), skinF, null);
  line(C.l, Hd(ellipse(0, 0, 64, 60, 30, -0.2, Math.PI + 0.2)), lo(sd + 7));
  // cabelo da frente: contorno só na borda de fora
  const top = o.estilo === 'longo'
    ? [[-66, -4], [-70, -40], [-46, -70], [0, -80], [46, -70], [70, -40], [66, -4], [48, -34], [14, -46], [-8, -30], [-36, -40], [-54, -22]]
    : [[-64, -16], [-70, -44], [-46, -72], [-6, -84], [40, -76], [68, -46], [64, -16], [50, -34], [28, -44], [4, -34], [-22, -44], [-48, -30]];
  const ts = smooth(top, 4); part(C, Hd(ts), { ...hairF, seed: sd + 8, ang: 0.95 }, null);
  line(C.l, Hd(ts.slice(0, 6 * 4 + 1)), lo(sd + 9));
  if (o.estilo !== 'longo') line(C.l, Hd(curve([[-8, -82], [2, -104], [20, -102], [14, -88]])), lo(sd + 12, { col: cabelo, p: 0.95, w: LW * .9 }));
  // rosto
  const ex = o.expr || 'neutro', lk = o.olhar || [0, 0], fx = lk[0] * 7, fy = lk[1] * 5;
  if (PEN.line > 0.6) {
    [-22, 22].forEach((x0, i) => olho(C, Hd, x0 + fx, 4 + fy, ex, sd + 20 + i * 5, s, LW, i));
    [-40, 40].forEach((x0, i) => { const c = Hd([[x0 + fx * .6, 24 + fy * .5]])[0]; dab(C.f, c[0], c[1], 10 * s, { col: K.rosa, p: 0.75, seed: sd + 30 + i, sq: 0.75 }); });
    boca(C, Hd, fx, 31 + fy, ex, sd + 40, LW);
    if (o.oculos) { [-22, 22].forEach((x0, i) => line(C.l, Hd(ellipse(x0 + fx, 4 + fy, 18, 17, 22)), lo(sd + 50 + i, { w: LW * .55, p: 0.9 }))); line(C.l, Hd([[-5 + fx, 2 + fy], [5 + fx, 2 + fy]]), lo(sd + 53, { w: LW * .55 })); }
  }
  if (o.frente) { drawArm('L', 0); drawArm('R', 4); }
}
function olho(C, Hd, x, y, ex, sd, s, LW, i) {
  const lo = (seed, e = {}) => ({ w: LW * .7, seed, taper: 0.3, ...e }); const sg = i ? 1 : -1;
  if (ex === 'dorme') { line(C.l, Hd([[x - 10, y - 1], [x - 4, y + 6], [x + 4, y + 6], [x + 10, y - 1]]), lo(sd)); return; }
  if (ex === 'feliz') { line(C.l, Hd([[x - 10, y + 5], [x - 4, y - 4], [x + 4, y - 4], [x + 10, y + 5]]), lo(sd)); return; }
  const r = ex === 'surpreso' ? 9.5 : 7.5;
  part(C, Hd(ellipse(x, y, r * 0.85, r * 1.05, 14)), { col: K.tinta, p: 1, gap: 3.2, w: 5, over: 0.5, seed: sd, ang: 1.3 }, lo(sd + 1, { w: LW * .55 }), { occ: false });
  const c = Hd([[x + 2.6, y - 3.6]])[0]; dab(C.l, c[0], c[1], 2.5 * s, { col: K.branco, p: 1, seed: sd + 2, gap: 2, w: 3 });
  if (ex === 'cansado') { line(C.l, Hd([[x - r - 3, y - 4], [x + r + 3, y - 4]]), lo(sd + 3)); line(C.l, Hd(curve([[x - 9, y + 13], [x, y + 17], [x + 9, y + 13]])), lo(sd + 4, { w: LW * .45, p: 0.6 })); }
  if (ex === 'surpreso') line(C.l, Hd([[x - 9, y - 24], [x + 9, y - 26 + sg * 2]]), lo(sd + 3, { p: 0.85 }));
  if (ex === 'aflito') line(C.l, Hd([[x - 10, y - 19 - sg * 5], [x + 10, y - 19 + sg * 5]]), lo(sd + 3, { p: 0.9 }));
  if (ex === 'bravo') line(C.l, Hd([[x - 11, y - 17 + sg * 6], [x + 11, y - 17 - sg * 6]]), lo(sd + 3, { p: 1 }));
}
function boca(C, Hd, x, y, ex, sd, LW) {
  const lo = (seed, e = {}) => ({ w: LW * .7, seed, ...e });
  const red = { col: K.vermelho, p: 0.9, gap: 3, w: 4, over: 0.5, seed: sd };
  if (ex === 'feliz') { part(C, Hd([[x - 14, y - 4], [x - 7, y + 8], [x + 7, y + 8], [x + 14, y - 4]]), red, lo(sd + 1), { occ: false }); return; }
  if (ex === 'surpreso') { part(C, Hd(ellipse(x, y + 3, 7, 9, 14)), red, lo(sd + 1), { occ: false }); return; }
  if (ex === 'dorme') { part(C, Hd(ellipse(x + 3, y + 2, 5, 6, 12)), red, lo(sd + 1, { w: LW * .5 }), { occ: false }); return; }
  if (ex === 'aflito') { line(C.l, Hd([[x - 13, y + 3], [x - 6, y - 2], [x, y + 3], [x + 6, y - 2], [x + 13, y + 3]]), lo(sd)); return; }
  if (ex === 'bravo') { line(C.l, Hd(curve([[x - 11, y + 5], [x, y - 3], [x + 11, y + 5]])), lo(sd)); return; }
  if (ex === 'cansado') { line(C.l, Hd([[x - 9, y + 2], [x + 9, y + 3]]), lo(sd)); return; }
  line(C.l, Hd(curve([[x - 10, y - 2], [x, y + 5], [x + 10, y - 2]])), lo(sd));
}

// ——— o agente do meu-bot: gota azul #1f6feb com antena, olhos grandes e "mb" na barriga. Altura ≈ 205 (0,6 do dono). ———
// o: x, y, s, flip, seed, modo 'cor'|'cera' (cera = silhueta em giz branco, invisível até a aguada), pinta 0–1 (sendo colorido),
//    expr 'feliz'|'dorme'|'neutro', bracos {L,R} (pontos locais), olhar
const AB = { baixo: [[-56, -98], [-74, -78], [-72, -54]], cima: [[-54, -108], [-82, -138], [-88, -172]], cima2: [[-54, -108], [-90, -130], [-106, -160]], frente: [[-56, -100], [-84, -104], [-104, -116]], frente2: [[-56, -100], [-86, -112], [-100, -134]] };
export const corpoAgente = () => smooth([[0, -172], [42, -154], [64, -104], [58, -50], [0, -30], [-58, -50], [-64, -104], [-42, -154]], 6);
export function agente(C, o) {
  const s = o.s || 1, sd = o.seed || 500, cera = o.modo === 'cera';
  const T = pts => xf(pts, { x: o.x || 0, y: o.y || 0, s, r: o.r || 0, sx: o.flip ? -1 : 1 });
  const LW = 6.5 * Math.sqrt(s); const pinta = o.pinta ?? 1;
  const col = cera ? K.branco : K.azul, lc = cera ? K.branco : K.tinta;
  const F = (seed, e = {}) => ({ col, p: cera ? 1.1 : 1, gap: cera ? 5 : 7.5, w: cera ? 9 : 11, ang: 0.7, seed, over: cera ? 0 : 4, cross: !cera, crossP: 0.8, draw: pinta, boil: cera ? 0 : 1, ...e });
  const lo = (seed, e = {}) => ({ w: LW, seed, col: lc, p: cera ? 1 : 0.85, boil: cera ? 0 : 1, ...e });
  const arm = side => { const a = (o.bracos || {})[side] ?? 'baixo'; const p = typeof a === 'string' ? AB[a] || AB.baixo : a; return side === 'R' ? mir(p) : p; };
  [[-22, 1], [22, 2]].forEach(([x, i]) => part(C, T(tube([[x, -40], [x * 1.1, -8]], 20, 20)), F(sd + i, { cross: false }), lo(sd + 3 + i), { kn: !cera }));
  ['L', 'R'].forEach((sd_, i) => part(C, T(tube(curve(arm(sd_), 4), 16, 15)), F(sd + 6 + i, { cross: false, ang: 1.2 }), lo(sd + 8 + i), { kn: !cera }));
  line(C.l, T([[0, -168], [2, -198]]), lo(sd + 10));
  part(C, T(ellipse(2, -204, 10, 10, 14)), { ...F(sd + 11, { cross: false }), col: cera ? K.branco : K.amarelo, gap: 4, w: 6 }, lo(sd + 12, { w: LW * .8 }), { kn: !cera });
  part(C, T(corpoAgente()), F(sd + 13), lo(sd + 14), { kn: !cera });
  if (cera || pinta < 0.85) return;
  const ex = o.expr || 'feliz', lk = o.olhar || [0, 0];
  [-23, 23].forEach((x, i) => {
    if (ex === 'dorme') { line(C.l, T(curve([[x - 12, -112], [x, -104], [x + 12, -112]])), lo(sd + 20 + i, { col: K.branco, p: 1 })); return; }
    part(C, T(ellipse(x, -112, 15, 16, 20)), { col: K.branco, p: 1.1, gap: 4, w: 7, over: 0, seed: sd + 20 + i }, lo(sd + 22 + i, { w: LW * .7 }), { kn: true });
    part(C, T(ellipse(x + lk[0] * 5, -110 + lk[1] * 4, 6.5, 7.5, 12)), { col: K.tinta, p: 1, gap: 3, w: 5, over: 0.3, seed: sd + 24 + i }, null, { occ: false, kn: false });
    const c = T([[x + lk[0] * 5 + 2.4, -113 + lk[1] * 4]])[0]; dab(C.l, c[0], c[1], 2.2 * s, { col: K.branco, p: 1, seed: sd + 26 + i, gap: 2, w: 3 });
  });
  line(C.l, T(curve(ex === 'neutro' ? [[-9, -86], [0, -84], [9, -86]] : [[-12, -90], [0, -80], [12, -90]])), lo(sd + 30, { col: K.branco, p: 1, w: LW * .85 }));
  const c = T([[0, -42]])[0];
  text(C.l, 'mb', c[0], c[1], { font: 'Mali', weight: 700, size: 46 * s, col: K.branco, stroke: 2.2 * s, seed: sd + 31, rot: (o.r || 0), boil: 0.6 });
}
