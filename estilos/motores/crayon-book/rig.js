// Peças para desenhar personagens e objetos: grupo de 3 camadas (recorte de papel, pintura, contorno), peça que esconde o que
// está atrás dela, tubos de braço/perna. Adaptado de lemo-opuscar/styles/crayon-book/demo/rig.js (LemoLab, MIT).
import { layer, clear, line, fill, solid, eraseP, PEN } from './crayon.js';

export function group() { return { k: layer(), f: layer(), l: layer() }; }
export function clearGroup(C) { clear(C.k); clear(C.f); clear(C.l); }

// fo: pintura (null = sem), lo: contorno (null = sem). occ: apaga o que está atrás; kn: deixa o papel em branco atrás
export function part(C, poly, fo, lo, { occ = true, kn = true } = {}) {
  const vis = Math.max(PEN.line, PEN.fill) > 0.02;
  if (occ && vis) { eraseP(C.l, poly); eraseP(C.f, poly); }
  if (kn && vis) solid(C.k, poly);
  if (fo) fill(C.f, poly, fo);
  if (lo) { const a = poly[0], b = poly[poly.length - 1], fechado = Math.hypot(a[0] - b[0], a[1] - b[1]) < 1e-3; line(C.l, fechado ? [...poly, poly[1]] : [...poly, a, poly[1]], lo); }
}
// só o papel em branco (cartões, telas): apaga o que está atrás e deixa o papel
export function paper(C, poly) { eraseP(C.l, poly); eraseP(C.f, poly); solid(C.k, poly); }

export function tube(pts, w0, w1 = w0) {
  const n = pts.length; const L = [], R = []; const dirs = [];
  for (let i = 0; i < n; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)];
    let dx = b[0] - a[0], dy = b[1] - a[1]; const d = Math.hypot(dx, dy) || 1; dx /= d; dy /= d; dirs.push([dx, dy]);
    const w = (w0 + (w1 - w0) * i / (n - 1)) / 2;
    L.push([pts[i][0] - dy * w, pts[i][1] + dx * w]); R.push([pts[i][0] + dy * w, pts[i][1] - dx * w]);
  }
  const cap = (c, d, w, from) => { const out = []; const a0 = Math.atan2(d[1], d[0]); for (let k = 1; k < 8; k++) { const a = a0 + from + Math.PI * k / 8; out.push([c[0] + Math.cos(a) * w, c[1] + Math.sin(a) * w]); } return out; };
  return [...L, ...cap(pts[n - 1], dirs[n - 1], w1 / 2, Math.PI / 2), ...R.reverse(), ...cap(pts[0], dirs[0], w0 / 2, -Math.PI / 2)];
}
export function curve(pts, n = 6) {
  if (pts.length < 3) return pts;
  const out = [pts[0]];
  for (let i = 1; i < pts.length - 1; i++) {
    const a = mid(pts[i - 1], pts[i]), b = mid(pts[i], pts[i + 1]);
    for (let k = 0; k <= n; k++) { const t = k / n, u = 1 - t; out.push([u * u * a[0] + 2 * u * t * pts[i][0] + t * t * b[0], u * u * a[1] + 2 * u * t * pts[i][1] + t * t * b[1]]); }
  }
  out.push(pts[pts.length - 1]); return out;
}
const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
