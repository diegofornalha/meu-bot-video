// Motor de desenho técnico (adaptado de lemo-opuscar/styles/blueprint/demo/draw.js, MIT LemoLab — ver CREDITS), recomposto para 1080×1920.
// Coordenadas da folha → câmera → tela; toda geometria é polilinha, para poder ser "traçada pelo comprimento".
// tinta (ink): branco = linha exposta, preto = papel (preencher de preto = remover linha escondida).
// fx: R sombra projetada / G (livre) / B carimbo. ov: camada colorida por cima (agentes azuis, ícone), alfa pré-multiplicado.
export const W = 1080, H = 1920;
const mk = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c; };
export const inkC = mk(), fxC = mk(), ovC = mk();
export const g = inkC.getContext('2d'), f = fxC.getContext('2d'), ov = ovC.getContext('2d');
export const TAU = Math.PI * 2;
export const cam = { x: 0, y: 0, z: 1, r: 0 };
export const LW = { out: 3.4, det: 2.2, thin: 1.4, hair: 1.0 };
let zp = 1;
export function setCam(c) { Object.assign(cam, c); zp = Math.pow(cam.z, .65); }
export const lw = w => w * zp;                       // largura na tela = largura na folha × zoom^0,65
export function clear() {
  for (const c of [g, f]) { c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-over'; c.filter = 'none'; c.globalAlpha = 1; c.fillStyle = '#000'; c.fillRect(0, 0, W, H); }
  ov.setTransform(1, 0, 0, 1, 0, 0); ov.globalAlpha = 1; ov.filter = 'none'; ov.clearRect(0, 0, W, H);
  NIBS.length = 0;
}
export function S(x, y) {
  const dx = x - cam.x, dy = y - cam.y, c = Math.cos(cam.r), s = Math.sin(cam.r);
  return [(c * dx - s * dy) * cam.z + W / 2, (s * dx + c * dy) * cam.z + H / 2];
}
export function camMatrix(ctx, x = 0, y = 0, rot = 0, sc = 1) {
  const [sx, sy] = S(x, y), c = Math.cos(cam.r + rot) * cam.z * sc, s = Math.sin(cam.r + rot) * cam.z * sc;
  ctx.setTransform(c, s, -s, c, sx, sy);
}
// retângulo da folha visível (com folga para a inclinação)
export function view(m = 0) { const hw = W / 2 / cam.z * 1.08 + m, hh = H / 2 / cam.z * 1.08 + m; return [cam.x - hw, cam.y - hh, cam.x + hw, cam.y + hh]; }
export function vis(x0, y0, x1, y1, m = 60) { const v = view(m); return x1 > v[0] && x0 < v[2] && y1 > v[1] && y0 < v[3]; }
export function plen(p) { let L = 0; for (let i = 1; i < p.length; i++) L += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); return L; }
export function trunc(p, u) {
  if (u >= 1) return [p, null]; if (u <= 0) return [[], null];
  const L = plen(p) * u; let acc = 0; const out = [p[0]];
  for (let i = 1; i < p.length; i++) {
    const l = Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]);
    if (acc + l >= L) { const k = (L - acc) / (l || 1); const q = [p[i - 1][0] + (p[i][0] - p[i - 1][0]) * k, p[i - 1][1] + (p[i][1] - p[i - 1][1]) * k]; out.push(q); return [out, q]; }
    acc += l; out.push(p[i]);
  }
  return [out, p[p.length - 1]];
}
const DASH = { center: [34, 7, 6, 7], hidden: [11, 7], phantom: [30, 6, 5, 6, 5, 6], dot: [2, 7] };
function pathScreen(ctx, pts, closed) {
  ctx.beginPath();
  for (let i = 0; i < pts.length; i++) { const [x, y] = S(pts[i][0], pts[i][1]); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
  if (closed) ctx.closePath();
}
const gray = v => { const k = Math.max(0, Math.min(255, v * 255 | 0)); return `rgb(${k},${k},${k})`; };
export const NIBS = [];   // pontas de pena desenhando neste quadro (pontos brilhantes)
// traço: o = {w, dash, closed, u (0–1 progresso), v (brilho), cap, nib}
export function line(pts, o = {}) {
  if (!pts || pts.length < 2) return;
  const u = o.u ?? 1; if (u <= 0) return;
  let P = pts, closed = o.closed;
  if (u < 1) { const [tp, nib] = trunc(closed ? [...pts, pts[0]] : pts, u); P = tp; closed = false; if (nib && o.nib !== false) NIBS.push([nib[0], nib[1]]); }
  if (P.length < 2) return;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.strokeStyle = gray(o.v ?? 1);
  g.lineWidth = lw(o.w ?? LW.det); g.lineCap = o.cap || 'round'; g.lineJoin = 'round';
  if (o.dash) { g.setLineDash((DASH[o.dash] || o.dash).map(x => x * cam.z)); g.lineDashOffset = (o.dashOff || 0) * cam.z; } else g.setLineDash([]);
  pathScreen(g, P, closed); g.stroke(); g.setLineDash([]);
}
export function knock(pts) { g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#000'; pathScreen(g, pts, true); g.fill(); }
export function fillV(pts, v) { g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = gray(v); pathScreen(g, pts, true); g.fill(); }
// sólido: preenche de "papel" (ou de um tom, o.fill = 0–1) e contorna — oclusão pela ordem do pintor
export function solid(pts, o = {}) {
  const u = o.u ?? 1; if (u <= 0) return;
  if (o.fill !== false) (o.fill ? fillV(pts, o.fill * Math.min(1, u * 1.5)) : knock(pts));
  line(pts, { w: o.w ?? LW.out, closed: true, u, v: o.v, nib: o.nib, dash: o.dash });
}
// hachura a 45° dentro do polígono
export function hatch(pts, o = {}) {
  const sp = o.sp ?? 12, ang = o.ang ?? Math.PI / 4, u = o.u ?? 1;
  if (u <= 0) return;
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); pathScreen(g, pts, true); g.clip();
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const [x, y] of pts) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, R = Math.hypot(x1 - x0, y1 - y0) / 2 + sp;
  const c = Math.cos(ang), s = Math.sin(ang), n = Math.ceil(2 * R / sp), off = (o.off || 0) % sp;
  g.strokeStyle = gray(o.v ?? .85); g.lineWidth = lw(o.w ?? LW.hair); g.setLineDash([]); g.lineCap = 'butt';
  g.beginPath();
  for (let i = 0; i <= n; i++) {
    const t = -R + i * sp + off; if (i / n > u) break;
    const A = S(cx + (-s) * t - c * R, cy + c * t - s * R), B = S(cx + (-s) * t + c * R, cy + c * t + s * R); g.moveTo(A[0], A[1]); g.lineTo(B[0], B[1]);
  }
  g.stroke(); g.restore(); g.lineCap = 'round';
}
export const circ = (cx, cy, r, n = 48, a0 = 0, a1 = TAU) => { const p = []; for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; p.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); } return p; };
export const ell = (cx, cy, rx, ry, rot = 0, n = 48, a0 = 0, a1 = TAU) => { const p = [], c = Math.cos(rot), s = Math.sin(rot); for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n, x = Math.cos(a) * rx, y = Math.sin(a) * ry; p.push([cx + c * x - s * y, cy + s * x + c * y]); } return p; };
export const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
export function rrect(x0, y0, x1, y1, r = 20, n = 6) {
  const p = [], cs = [[x1 - r, y0 + r, -Math.PI / 2], [x1 - r, y1 - r, 0], [x0 + r, y1 - r, Math.PI / 2], [x0 + r, y0 + r, Math.PI]];
  for (const [cx, cy, a0] of cs) for (let i = 0; i <= n; i++) { const a = a0 + Math.PI / 2 * i / n; p.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); }
  return p;
}
export const xf = (pts, tx, ty, rot = 0, sc = 1) => { const c = Math.cos(rot) * sc, s = Math.sin(rot) * sc; return pts.map(([x, y]) => [tx + c * x - s * y, ty + s * x + c * y]); };
export function gearPts(cx, cy, T, m, rot = 0) {   // dentes trapezoidais
  const r = m * T / 2, ra = r + m, rf = r - 1.25 * m, p = [];
  for (let i = 0; i < T; i++) {
    const a = rot + i * TAU / T, h = TAU / T;
    for (const [rr, fa] of [[rf, -.30], [ra, -.16], [ra, .16], [rf, .30]]) { const aa = a + fa * h; p.push([cx + Math.cos(aa) * rr, cy + Math.sin(aa) * rr]); }
    for (let k = 1; k <= 3; k++) { const aa = a + (.30 + .4 * k / 4) * h; p.push([cx + Math.cos(aa) * rf, cy + Math.sin(aa) * rf]); }
  }
  return p;
}
export const FONT = { hand: 'Architects', tech: 'B612', mono: 'B612Mono' };
// texto (tamanho em unidades da folha); u = progresso da escrita, da esquerda para a direita, com a ponta brilhando
export function text(str, x, y, o = {}) {
  const size = o.size ?? 28, u = o.u ?? 1; if (u <= 0 || !str) return 0;
  const ctx = o.ctx || g;
  camMatrix(ctx, x, y, o.rot || 0);
  ctx.font = `${o.weight || 400} ${size}px ${o.font || FONT.hand}`;
  ctx.textAlign = o.align || 'left'; ctx.textBaseline = o.base || 'alphabetic';
  ctx.letterSpacing = (o.ls || 0) + 'px';
  const wdt = ctx.measureText(str).width;
  ctx.fillStyle = o.color || gray(o.v ?? 1);
  if (u < 1) {
    const x0 = o.align === 'center' ? -wdt / 2 : o.align === 'right' ? -wdt : 0;
    ctx.save(); ctx.beginPath(); ctx.rect(x0 - 4, -size * 1.4, wdt * u + 4, size * 2.2); ctx.clip();
    ctx.fillText(str, 0, 0); ctx.restore();
    const nx = x0 + wdt * u, ny = -size * .35, c = Math.cos(o.rot || 0), s = Math.sin(o.rot || 0);
    if (o.nib !== false) NIBS.push([x + c * nx - s * ny, y + s * nx + c * ny]);
  } else ctx.fillText(str, 0, 0);
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.letterSpacing = '0px';
  return wdt;
}
export function textW(str, size, font = FONT.hand, ls = 0, weight = 400) { g.setTransform(1, 0, 0, 1, 0, 0); g.font = `${weight} ${size}px ${font}`; g.letterSpacing = ls + 'px'; const w = g.measureText(str).width; g.letterSpacing = '0px'; return w; }
export function wrap(str, size, maxW, font = FONT.hand, weight = 400) {
  const out = []; let cur = '';
  for (const w of String(str).split(/\s+/)) { const t = cur ? cur + ' ' + w : w; if (cur && textW(t, size, font, 0, weight) > maxW) { out.push(cur); cur = w; } else cur = t; }
  if (cur) out.push(cur); return out;
}
// parágrafo escrito linha a linha; devolve a posição da ponta [x, y] (ou null se terminou / não começou)
export function para(lines, x, y, lh, u, o = {}) {
  if (u <= 0) return null;
  const tot = lines.reduce((a, l) => a + l.length, 0) || 1; let acc = 0, tip = null;
  lines.forEach((l, i) => {
    const a = acc / tot, b = (acc + l.length) / tot, lu = Math.max(0, Math.min(1, (u - a) / (b - a || 1))); acc += l.length;
    if (lu <= 0) return;
    const w = text(l, x, y + i * lh, { ...o, u: lu });
    if (lu < 1) { const x0 = o.align === 'center' ? x - w / 2 : o.align === 'right' ? x - w : x; tip = [x0 + w * lu, y + i * lh - (o.size ?? 28) * .3]; }
  });
  return tip;
}
export function arrow(p, dir, len = 16, wid = 4.5) {
  const [tx, ty] = dir, nx = -ty, ny = tx;
  fillV([p, [p[0] + tx * len + nx * wid, p[1] + ty * len + ny * wid], [p[0] + tx * len - nx * wid, p[1] + ty * len - ny * wid]], 1);
}
// cota: p1–p2, afastada `off` na normal, com rótulo (pode mudar a cada quadro: anotação viva)
export function dim(p1, p2, off, label, o = {}) {
  const u = o.u ?? 1; if (u <= 0) return;
  const dx = p2[0] - p1[0], dy = p2[1] - p1[1], L = Math.hypot(dx, dy) || 1, tx = dx / L, ty = dy / L, nx = -ty, ny = tx;
  const gap = 8, ext = 14, sg = Math.sign(off) || 1;
  const a = [p1[0] + nx * off, p1[1] + ny * off], b = [p2[0] + nx * off, p2[1] + ny * off];
  line([[p1[0] + nx * gap * sg, p1[1] + ny * gap * sg], [a[0] + nx * ext * sg, a[1] + ny * ext * sg]], { w: LW.hair, u: Math.min(1, u * 2), nib: false });
  line([[p2[0] + nx * gap * sg, p2[1] + ny * gap * sg], [b[0] + nx * ext * sg, b[1] + ny * ext * sg]], { w: LW.hair, u: Math.min(1, u * 2), nib: false });
  const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], uu = Math.max(0, Math.min(1, u * 1.4 - .2));
  if (uu > 0) {
    const h = uu / 2;
    line([mid, [mid[0] - tx * L * h, mid[1] - ty * L * h]], { w: LW.hair, nib: false });
    line([mid, [mid[0] + tx * L * h, mid[1] + ty * L * h]], { w: LW.hair, nib: false });
    if (uu >= 1 && L > 40) { arrow(a, [tx, ty]); arrow(b, [-tx, -ty]); }
  }
  if (label && u > .6) {
    let ang = Math.atan2(ty, tx); if (ang > Math.PI / 2 + .01) ang -= Math.PI; if (ang < -Math.PI / 2 - .01) ang += Math.PI;
    const up = [Math.sin(ang), -Math.cos(ang)], k = o.side ?? 1;
    text(label, mid[0] + up[0] * 10 * k, mid[1] + up[1] * 10 * k + (k < 0 ? (o.size ?? 24) * .7 * Math.cos(ang) : 0), { size: o.size ?? 24, align: 'center', rot: ang, font: o.font || FONT.hand, u: Math.min(1, (u - .6) / .4), nib: false });
  }
}
// balão de peça: linha de chamada + círculo numerado
export function balloon(from, to, num, o = {}) {
  const u = o.u ?? 1; if (u <= 0) return;
  const r = o.r ?? 24, dx = to[0] - from[0], dy = to[1] - from[1], L = Math.hypot(dx, dy) || 1;
  const end = [to[0] - dx / L * r, to[1] - dy / L * r];
  line([from, end], { w: LW.hair, u: Math.min(1, u * 1.6), nib: false });
  const dot = S(from[0], from[1]); g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#fff'; g.beginPath(); g.arc(dot[0], dot[1], lw(3.4), 0, TAU); g.fill();
  if (u > .5) {
    const uu = Math.min(1, (u - .5) * 2);
    knock(circ(to[0], to[1], r, 28));
    line(circ(to[0], to[1], r, 36, -Math.PI / 2, -Math.PI / 2 + TAU), { w: LW.thin, u: uu, nib: false });
    if (uu > .5 && num !== '') text(String(num), to[0], to[1] + r * .36, { size: r * 1.05, align: 'center' });
  }
}
// brilho da ponta da pena onde algo está sendo traçado
export function nibs(a = 1) {
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'lighter';
  for (const [x, y] of NIBS.slice(-14)) { const [sx, sy] = S(x, y), R = 18 * zp; const gr = g.createRadialGradient(sx, sy, 0, sx, sy, R); gr.addColorStop(0, `rgba(255,255,255,${a})`); gr.addColorStop(.25, `rgba(255,255,255,${.45 * a})`); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(sx - R, sy - R, R * 2, R * 2); }
  g.globalCompositeOperation = 'source-over'; NIBS.length = 0;
}
// fx: sombra projetada (R) e recorte da sombra (um objeto não escurece a si mesmo)
export function fxShadow(pts, a, blur) { f.setTransform(1, 0, 0, 1, 0, 0); f.globalCompositeOperation = 'lighter'; f.filter = blur ? `blur(${Math.max(.5, blur * cam.z)}px)` : 'none'; f.fillStyle = `rgba(255,0,0,${a})`; pathScreen(f, pts, true); f.fill(); f.filter = 'none'; }
export function fxUnshadow(pts) { f.setTransform(1, 0, 0, 1, 0, 0); f.globalCompositeOperation = 'multiply'; f.filter = 'none'; f.fillStyle = 'rgb(0,255,255)'; pathScreen(f, pts, true); f.fill(); f.globalCompositeOperation = 'lighter'; }
// sombra da mão com a caneta: a ponta toca o papel em (nx, ny); quanto mais alto, mais longe cai a sombra (luz de cima-esquerda)
export function handShadow(nx, ny, a = 1, rot = 0, k = 1, lift = 0) {
  if (a <= 0) return;
  const P = (x, y, h) => { const c = Math.cos(rot), s = Math.sin(rot), hh = h + lift; return S(nx + 34 * hh * k + (c * x - s * y) * k, ny + 46 * hh * k + (s * x + c * y) * k); };
  f.setTransform(1, 0, 0, 1, 0, 0); f.globalCompositeOperation = 'lighter'; f.lineCap = 'round';
  const cap = (x0, y0, h0, x1, y1, h1, r, al) => { const A = P(x0, y0, h0), B = P(x1, y1, h1); f.strokeStyle = `rgba(255,0,0,${al})`; f.lineWidth = r * 2 * cam.z * k; f.beginPath(); f.moveTo(A[0], A[1]); f.lineTo(B[0], B[1]); f.stroke(); };
  f.filter = `blur(${Math.max(.5, (5 + lift * 8) * cam.z * k)}px)`;
  cap(0, 0, 0, 200, -330, 1.2, 7, .55 * a);                    // caneta
  f.filter = `blur(${Math.max(.5, (11 + lift * 14) * cam.z * k)}px)`;
  const al = .46 * a;
  cap(38, -62, .5, 120, -128, .9, 15, al); cap(56, -40, .5, 150, -96, .9, 16, al); cap(72, -22, .5, 160, -64, .9, 15, al);   // dedos
  cap(24, -80, .6, 70, -160, .9, 14, al);                      // polegar
  cap(150, -120, .9, 190, -150, 1, 64, al);                    // palma
  cap(200, -160, 1, 900, -560, 1.5, 62, al);                   // punho e antebraço (sai do quadro)
  f.filter = 'none'; f.lineCap = 'butt';
}
// carimbo de borracha (canal B do fx)
export function stamp(x, y, s, a, word, rot = -.14) {
  if (a <= 0) return;
  f.globalCompositeOperation = 'lighter';
  camMatrix(f, x, y, rot, s);
  f.font = `700 86px ${FONT.tech}`; f.letterSpacing = '10px';
  const hw = Math.max(190, f.measureText(word).width / 2 + 34);
  f.strokeStyle = `rgba(0,0,255,${a})`; f.lineWidth = 9; f.strokeRect(-hw, -62, hw * 2, 124);
  f.lineWidth = 3; f.strokeRect(-hw + 14, -49, hw * 2 - 28, 98);
  f.fillStyle = `rgba(0,0,255,${a})`; f.textAlign = 'center'; f.textBaseline = 'middle';
  f.fillText(word, 5, 4); f.letterSpacing = '0px';
  f.setTransform(1, 0, 0, 1, 0, 0);
}
