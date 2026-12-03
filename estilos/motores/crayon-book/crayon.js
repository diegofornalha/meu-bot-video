// Motor de giz de cera (Canvas2D): desenha numa "camada de pressão" (RGB = cor, A = pressão); o gl.js decide onde a cera gruda no papel.
// Adaptado de lemo-opuscar/styles/crayon-book/demo/crayon.js (LemoLab, MIT) para quadro vertical 1080×1920, câmera com
// inclinação e traço/hachura presos à página (tudo escala junto com a câmera, então nada "escorrega" no zoom contínuo).
import { clamp, lerp, hash, vnoise } from './lib.js';
export const W = 1080, H = 1920;
export const CAM = { x: 540, y: 960, s: 1, r: 0 };   // centro (mundo), zoom, inclinação (rad)
export const BOIL = { step: 0, amp: 1 };             // step = floor(t*15): o traço "ferve" de 2 em 2 quadros
export const ORG = { x: 0, y: 0 };                      // origem da cena que está sendo desenhada (as cenas usam coordenadas locais 1080×1920)
export const PEN = { line: 1, fill: 1 };             // progresso global de "desenhar ao vivo" (multiplica draw de linhas e pinturas)

export function layer() { const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); g.lineCap = 'round'; g.lineJoin = 'round'; return { c, g, dirty: false }; }
export function clear(L) { if (!L.dirty) return; L.g.setTransform(1, 0, 0, 1, 0, 0); L.g.clearRect(0, 0, W, H); L.dirty = false; }

let _c = 1, _s = 0;
export function setCam(x, y, s, r = 0) { CAM.x = x; CAM.y = y; CAM.s = s; CAM.r = r; _c = Math.cos(r); _s = Math.sin(r); }
export const S = (x, y) => { const dx = (x + ORG.x - CAM.x) * CAM.s, dy = (y + ORG.y - CAM.y) * CAM.s; return [dx * _c - dy * _s + W / 2, dx * _s + dy * _c + H / 2]; };
export const ws = w => w * CAM.s;
const n1 = (seed, x) => vnoise(x + seed * 17.31) * 2 - 1;
function toScreen(pts) { return pts.map(p => S(p[0], p[1])); }
// fora da tela? (caixa do polígono em px de tela, com folga)
function off(sp, m = 60) { let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const q of sp) { if (q[0] < x0) x0 = q[0]; if (q[0] > x1) x1 = q[0]; if (q[1] < y0) y0 = q[1]; if (q[1] > y1) y1 = q[1]; } return x1 < -m || x0 > W + m || y1 < -m || y0 > H + m; }
function resample(sp, step = 3.5, closed = false) {
  const q = closed ? [...sp, sp[0]] : sp; const out = [q[0].slice()]; const L = [0]; let acc = 0, total = 0;
  for (let i = 1; i < q.length; i++) {
    const [ax, ay] = q[i - 1], [bx, by] = q[i]; const d = Math.hypot(bx - ax, by - ay); if (d < 1e-6) continue;
    let pos = step - acc;
    while (pos <= d) { const u = pos / d; out.push([ax + (bx - ax) * u, ay + (by - ay) * u]); total += step; L.push(total); pos += step; }
    acc = d - (pos - step);
  }
  const last = q[q.length - 1]; const lp = out[out.length - 1]; const rem = Math.hypot(last[0] - lp[0], last[1] - lp[1]);
  if (rem > 0.3) { out.push(last.slice()); total += rem; L.push(total); }
  return { p: out, L, total };
}

// ——— linha de giz ——— o: col, w (px de página), p (pressão), seed, wob, boil, taper, draw (0–1), streak
export function line(L, pts, o = {}) {
  const g = L.g, k = CAM.s;
  const col = o.col || '#2f2a5a', w = ws(o.w ?? 6), p = o.p ?? 0.8, seed = o.seed ?? 1, wob = o.wob ?? 1, boil = o.boil ?? 1;
  const draw = (o.draw ?? 1) * (o.pen === false ? 1 : PEN.line); if (draw <= 0) return;
  const sp = toScreen(pts); if (off(sp)) return;
  const R = resample(sp, 3, o.closed);
  const n = R.p.length; if (n < 2) return;
  const lim = R.total * draw;
  const st = BOIL.step, ba = BOIL.amp * boil;
  const jx = (hash(seed * 3.1 + st * 7.7) - .5) * 1.6 * ba * k, jy = (hash(seed * 5.3 + st * 3.9) - .5) * 1.6 * ba * k;
  const P = [], Wd = [];
  const taper = o.taper ?? 0.25, tl = Math.min(R.total * taper, 28 * k);
  for (let i = 0; i < n; i++) {
    const s = R.L[i]; if (s > lim) break; const sw = s / k;
    const a = R.p[Math.max(0, i - 1)], b = R.p[Math.min(n - 1, i + 1)];
    let tx = b[0] - a[0], ty = b[1] - a[1]; const tn = Math.hypot(tx, ty) || 1; tx /= tn; ty /= tn;
    const of = (n1(seed, sw / 85) * 1.7 * wob + n1(seed + st * 1.37 + 11, sw / 38) * 0.9 * ba) * k;
    P.push([R.p[i][0] - ty * of + jx, R.p[i][1] + tx * of + jy, -ty, tx]);
    const e0 = o.closed ? 1 : clamp(s / (tl + 1e-3)), e1 = o.closed ? 1 : clamp((Math.min(lim, R.total) - s) / (tl + 1e-3));
    Wd.push(w * (0.82 + 0.3 * n1(seed + 3, sw / 55)) * (0.45 + 0.55 * Math.min(e0, e1)));
  }
  if (P.length < 2) return;
  L.dirty = true;
  g.fillStyle = col; g.strokeStyle = col;
  ribbon(g, P, Wd, 1); g.globalAlpha = p * 0.5; g.fill();
  ribbon(g, P, Wd, 0.5); g.globalAlpha = p * 0.34; g.fill();
  const ns = o.streak ?? 2;
  for (let q = 0; q < ns; q++) {
    const side = (hash(seed + q * 9.1) - .5) * 0.9;
    g.beginPath();
    for (let i = 0; i < P.length; i++) { const e = P[i]; const d = side * Wd[i]; const x = e[0] + e[2] * d, y = e[1] + e[3] * d; i ? g.lineTo(x, y) : g.moveTo(x, y); }
    g.lineWidth = Math.max(1, w * 0.22); g.globalAlpha = p * 0.3; g.stroke();
  }
  g.globalAlpha = 1;
}
function ribbon(g, P, Wd, k) {
  g.beginPath();
  for (let i = 0; i < P.length; i++) { const q = P[i], d = Wd[i] * 0.5 * k; i ? g.lineTo(q[0] + q[2] * d, q[1] + q[3] * d) : g.moveTo(q[0] + q[2] * d, q[1] + q[3] * d); }
  for (let i = P.length - 1; i >= 0; i--) { const q = P[i], d = Wd[i] * 0.5 * k; g.lineTo(q[0] - q[2] * d, q[1] - q[3] * d); }
  g.closePath();
}

// ——— pintura: hachura em zigue-zague que passa do contorno ——— o: col, p, ang, gap, w, over, seed, draw, boil, cross
export function fill(L, poly, o = {}) {
  const g = L.g;
  const col = o.col || '#f6c636', p = o.p ?? 0.62, seed = o.seed ?? 1, boil = o.boil ?? 1;
  const st = BOIL.step, ba = BOIL.amp * boil;
  const ang = (o.ang ?? 0.62) + CAM.r + (hash(seed + st * 1.9) - .5) * 0.035 * ba;
  const gap = ws(o.gap ?? 10.5), w = ws(o.w ?? 11), over = ws(o.over ?? 7);
  const draw = (o.draw ?? 1) * (o.pen === false ? 1 : PEN.fill); if (draw <= 0) return;
  const sp = toScreen(poly); if (off(sp)) return;
  const ca = Math.cos(ang), sa = Math.sin(ang);
  const rp = sp.map(([x, y]) => [x * ca + y * sa, -x * sa + y * ca]);
  let y0 = Infinity, y1 = -Infinity; for (const q of rp) { y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); }
  const rows = []; let y = y0 + gap * (0.35 + 0.3 * hash(seed + st * 0.7 * ba));
  let r = 0;
  while (y < y1) {
    const xs = [];
    for (let i = 0; i < rp.length; i++) {
      const a = rp[i], b = rp[(i + 1) % rp.length];
      if ((a[1] <= y && b[1] > y) || (b[1] <= y && a[1] > y)) xs.push(a[0] + (y - a[1]) / (b[1] - a[1]) * (b[0] - a[0]));
    }
    xs.sort((a, b) => a - b);
    const spans = []; for (let i = 0; i + 1 < xs.length; i += 2) spans.push([xs[i], xs[i + 1]]);
    rows.push({ y, spans, r }); r++;
    y += gap * (0.8 + 0.4 * hash(seed * 1.3 + r * 3.7));
  }
  const strokes = []; let curS = null, prev = null;
  for (const row of rows) {
    if (row.spans.length !== 1) { curS = null; prev = null; for (const s of row.spans) strokes.push([[s, row.y, row.r]]); continue; }
    const s = row.spans[0];
    if (curS && prev && s[0] < prev[1] && s[1] > prev[0]) curS.push([s, row.y, row.r]);
    else { curS = [[s, row.y, row.r]]; strokes.push(curS); }
    prev = s;
  }
  const paths = strokes.map((St, si) => {
    const pts = [];
    St.forEach(([s, yy, rr], k) => {
      const oA = over * (hash(seed + rr * 5.1 + 0.3) * 1.1 - 0.15), oB = over * (hash(seed + rr * 2.3 + 0.7) * 1.1 - 0.15);
      const yj = (hash(seed + rr * 1.7 + st * 0.31 * ba) - .5) * gap * 0.35 * Math.max(ba, .3);
      const a = [s[0] - oA, yy + yj], b = [s[1] + oB, yy + yj + (hash(seed + rr) - .5) * gap * 0.6];
      if ((k + si) % 2 === 0) pts.push(a, b); else pts.push(b, a);
    });
    return pts.map(([x, y]) => [x * ca - y * sa, x * sa + y * ca]);
  });
  let total = 0; const lens = paths.map(pp => { let l = 0; for (let i = 1; i < pp.length; i++) l += Math.hypot(pp[i][0] - pp[i - 1][0], pp[i][1] - pp[i - 1][1]); total += l; return l; });
  let budget = total * draw;
  L.dirty = true;
  g.strokeStyle = col; g.lineWidth = w;
  for (let k = 0; k < paths.length && budget > 0; k++) {
    const pp = paths[k];
    const cut = cutPath(pp, budget); budget -= lens[k];
    for (let i = 1; i < cut.length; i++) {
      const pr = p * (0.72 + 0.42 * hash(seed * 0.37 + k * 13.1 + i * 0.71));
      g.beginPath(); g.moveTo(cut[i - 1][0], cut[i - 1][1]); g.lineTo(cut[i][0], cut[i][1]);
      g.globalAlpha = Math.min(1, pr * 0.62); g.lineWidth = w; g.stroke();
      g.globalAlpha = Math.min(1, pr * 0.3); g.lineWidth = w * 0.42; g.stroke();
    }
  }
  g.globalAlpha = 1;
  if (o.cross) fill(L, poly, { ...o, cross: false, ang: (o.ang ?? 0.62) + (o.crossAng ?? 1.25), seed: seed + 101, p: p * (o.crossP ?? 0.7) });
}
function cutPath(pp, len) {
  const out = [pp[0]]; let acc = 0;
  for (let i = 1; i < pp.length; i++) {
    const d = Math.hypot(pp[i][0] - pp[i - 1][0], pp[i][1] - pp[i - 1][1]);
    if (acc + d >= len) { const u = (len - acc) / (d || 1); out.push([lerp(pp[i - 1][0], pp[i][0], u), lerp(pp[i - 1][1], pp[i][1], u)]); return out; }
    acc += d; out.push(pp[i]);
  }
  return out;
}
// mancha pequena e cheia (bochecha, pupila)
export function dab(L, x, y, r, o = {}) {
  fill(L, handCircle(x, y, r, o.seed ?? 1, 0, 20).map(([px, py]) => [px, y + (py - y) * (o.sq ?? 1)]), { col: o.col || '#ef8fa6', p: o.p ?? 0.7, gap: o.gap ?? 4.5, w: o.w ?? 6, over: o.over ?? 1.5, seed: o.seed ?? 1, ang: o.ang ?? 0.5, boil: o.boil ?? 1, pen: o.pen });
}
// preenchimento chapado na camada (para o recorte "papel em branco" e para a aguada)
export function solid(L, poly, a = 1, col = '#000') { const g = L.g; const sp = toScreen(poly); if (off(sp)) return; L.dirty = true; g.save(); g.globalAlpha = a; g.fillStyle = col; g.beginPath(); sp.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.fill(); g.restore(); }
export function eraseP(L, poly) { const g = L.g; const sp = toScreen(poly); if (off(sp)) return; g.save(); g.globalCompositeOperation = 'destination-out'; g.globalAlpha = 1; g.fillStyle = '#000'; g.beginPath(); sp.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.fill(); g.restore(); }

// ——— formas (mundo) ———
export function ellipse(cx, cy, rx, ry, n = 40, a0 = 0, a1 = Math.PI * 2, rot = 0) {
  const out = []; const c = Math.cos(rot), s = Math.sin(rot);
  for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; const x = Math.cos(a) * rx, y = Math.sin(a) * ry; out.push([cx + x * c - y * s, cy + x * s + y * c]); }
  return out;
}
export function handCircle(cx, cy, r, seed = 1, over = 0.12, n = 48) {
  const out = []; const a0 = hash(seed) * 6.28;
  for (let i = 0; i <= n; i++) { const u = i / n; const a = a0 + u * Math.PI * 2 * (1 + over); const rr = r * (1 + 0.035 * Math.sin(a * 2 + seed) + (u > 1 - over ? 0.04 * (u - (1 - over)) / over : 0)); out.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]); }
  return out;
}
export function smooth(pts, n = 8, closed = true) {
  const out = []; const m = pts.length; const N = closed ? m : m - 1;
  for (let i = 0; i < N; i++) {
    const p0 = pts[(i - 1 + m) % m], p1 = pts[i], p2 = pts[(i + 1) % m], p3 = pts[(i + 2) % m];
    const P0 = closed || i > 0 ? p0 : p1, P3 = closed || i + 2 < m ? p3 : p2;
    for (let k = 0; k < n; k++) { const t = k / n, t2 = t * t, t3 = t2 * t;
      out.push([0.5 * ((2 * p1[0]) + (-P0[0] + p2[0]) * t + (2 * P0[0] - 5 * p1[0] + 4 * p2[0] - P3[0]) * t2 + (-P0[0] + 3 * p1[0] - 3 * p2[0] + P3[0]) * t3),
                0.5 * ((2 * p1[1]) + (-P0[1] + p2[1]) * t + (2 * P0[1] - 5 * p1[1] + 4 * p2[1] - P3[1]) * t2 + (-P0[1] + 3 * p1[1] - 3 * p2[1] + P3[1]) * t3)]); }
  }
  if (!closed) out.push(pts[m - 1]); else out.push(out[0]);
  return out;
}
export function xf(pts, { x = 0, y = 0, r = 0, s = 1, sx: kx = 1, sy: ky = 1, ox = 0, oy = 0 } = {}) {
  const c = Math.cos(r), sn = Math.sin(r);
  return pts.map(([px, py]) => { const X = (px - ox) * s * kx, Y = (py - oy) * s * ky; return [x + ox + X * c - Y * sn, y + oy + X * sn + Y * c]; });
}
// retângulo de cantos redondos, meio torto (mão de criança)
export function rrect(x, y, w, h, r = 18, seed = 1, n = 5) {
  const out = []; const j = k => (hash(seed + k * 3.7) - .5) * 5;
  const cs = [[x + w - r, y + r, -Math.PI / 2], [x + w - r, y + h - r, 0], [x + r, y + h - r, Math.PI / 2], [x + r, y + r, Math.PI]];
  cs.forEach(([cx, cy, a0], q) => { for (let i = 0; i <= n; i++) { const a = a0 + Math.PI / 2 * i / n; out.push([cx + Math.cos(a) * r + j(q), cy + Math.sin(a) * r + j(q + 9)]); } });
  return out;
}
export const closed = poly => [...poly, poly[0], poly[1] || poly[0]];

// ——— letra de giz ——— (x, y em coordenadas de página; size em px de página)
const MC = document.createElement('canvas').getContext('2d');
const FK = { Mali: 0.82 };   // a Mali Bold (títulos; tem os acentos do português) é mais larga: mesma caixa de texto com corpo menor
export const fontOf = o => `${o.weight ?? 400} ${(o.size ?? 52) * (FK[o.font] || 1)}px "${o.font ?? 'Patrick Hand'}"`;
export function measure(str, o = {}) { MC.font = fontOf(o); return MC.measureText(str).width + (o.track ?? 0) * ([...str].length - 1); }
export function wrap(str, o = {}, maxW = 600) {
  const out = []; let cur = '';
  for (const wd of String(str).split(/\s+/)) { const t = cur ? cur + ' ' + wd : wd; if (cur && measure(t, o) > maxW) { out.push(cur); cur = wd; } else cur = t; }
  if (cur) out.push(cur); return out;
}
export function text(L, str, x, y, o = {}) {
  const g = L.g, st = BOIL.step, seed = o.seed ?? 7, ba = BOIL.amp * (o.boil ?? 1), k = CAM.s;
  const size = o.size ?? 52; str = String(str);
  const chars = [...str]; MC.font = fontOf(o); const widths = chars.map(c => MC.measureText(c).width); const tw = widths.reduce((a, b) => a + b, 0) + (o.track ?? 0) * (chars.length - 1);
  const reveal = (o.reveal ?? 1); if (reveal <= 0) return tw;
  const c0 = S(x, y); if (c0[0] < -1500 || c0[0] > W + 1500 || c0[1] < -300 || c0[1] > H + 300) return tw;
  let cx = o.align === 'left' ? 0 : o.align === 'right' ? -tw : -tw / 2;
  const nShow = reveal * chars.length;
  L.dirty = true;
  g.save(); g.translate(c0[0], c0[1]); g.rotate(CAM.r + (o.rot ?? 0)); g.scale(k, k);
  g.font = fontOf(o); g.textBaseline = 'alphabetic'; g.fillStyle = o.col || '#2f2a5a';
  chars.forEach((ch, i) => {
    const vis = clamp(nShow - i); if (vis <= 0 || ch === ' ') { cx += widths[i] + (o.track ?? 0); return; }
    const jx = (hash(seed + i * 3.3 + st * 1.1) - .5) * 1.4 * ba, jy = (hash(seed + i * 7.1 + st * 2.3) - .5) * 1.4 * ba;
    const rot = (hash(seed + i * 1.9) - .5) * 0.07 + (hash(seed + i + st * .7) - .5) * 0.02 * ba;
    const by = (hash(seed + i * 5.5) - .5) * size * 0.05;
    g.save(); g.translate(cx + widths[i] / 2 + jx, by + jy); g.rotate(rot);
    g.globalAlpha = (o.p ?? 1) * vis;
    g.fillText(ch, -widths[i] / 2, 0);
    if (o.stroke) { g.lineWidth = o.stroke; g.strokeStyle = o.col || '#2f2a5a'; g.globalAlpha = (o.p ?? 1) * vis * 0.6; g.strokeText(ch, -widths[i] / 2, 0); }
    g.restore();
    cx += widths[i] + (o.track ?? 0);
  });
  g.restore();
  return tw;
}
// parágrafo com quebra de linha; reveal 0–1 escreve letra por letra, linha após linha
export function para(L, str, x, y, o = {}) {
  const lines = o.lines || wrap(str, o, o.maxW ?? 600); const lh = o.lh ?? (o.size ?? 52) * 1.12;
  const tot = lines.reduce((a, l) => a + l.length, 0) || 1; let acc = 0; const rv = o.reveal ?? 1;
  lines.forEach((ln, i) => { const r = clamp((rv * tot - acc) / (ln.length || 1)); acc += ln.length; if (r > 0) text(L, ln, x, y + i * lh, { ...o, reveal: r, seed: (o.seed ?? 7) + i * 13 }); });
  return lines.length;
}
