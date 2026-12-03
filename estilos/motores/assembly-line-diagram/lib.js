// meu-bot · motor "Assembly-Line Diagram" — biblioteca de desenho (Canvas 2D, tudo vetor desenhado em código).
// Gramática do estilo: contorno de tinta com pontas redondas, cor chapada, sombra chapada deslocada (Holmes), cada chapa de cor
// com o seu fora-de-registro (a tinta fica parada), canos com filete de brilho, peso de linha que acompanha a câmera (KS) e
// nível de detalhe (o que fica pequeno demais não é desenhado). Técnica adaptada de lemo-opuscar/styles/assembly-line-diagram
// /demo/lib.js (MIT, LemoLab; ver CREDITS). O mundo, a história e as estações são deste motor.

export const PALS = {
  // vinho: o chão escuro "de dentro" é vinho (o azul do meu-bot separa bem dele; sobre índigo sumiria)
  vinho: {
    paper: '#F1E9DC', paperD: '#E1D5C2', shade: '#D9CAB2',
    ink: '#221A1E', ground: '#4A2632', groundL: '#5C3241', groundD: '#3B1E28',
    wall: '#FAF4EA', wallD: '#EEE3D2', wallS: '#E4D7C2',
    blush: '#E9A38C', blushD: '#C07760', blushL: '#F6CDBE',
    red: '#D9472B', redD: '#A2321C', redL: '#F09A80',
    sun: '#EDA936', sunD: '#C2841C', sunL: '#F8D68E',
    teal: '#3A928B', tealD: '#26655F', tealL: '#A7D6CF',
    blue: '#1f6feb', blueD: '#1650B0', blueL: '#9CC2FA',
    cream: '#FFF9EF', skin: '#F0D0BA', steel: '#4A4D5C',
  },
  // ameixa: mesmo desenho com chão roxo-ameixa e corpo mais frio
  ameixa: {
    paper: '#F0EBE3', paperD: '#DED6CB', shade: '#D5CABC',
    ink: '#1E1A24', ground: '#3F2A4E', groundL: '#51385F', groundD: '#32203F',
    wall: '#FAF6EE', wallD: '#ECE4D6', wallS: '#E2D8C8',
    blush: '#E2A796', blushD: '#B87B6B', blushL: '#F4D2C6',
    red: '#DB4B33', redD: '#A33521', redL: '#F2A089',
    sun: '#EFAE3A', sunD: '#C48820', sunL: '#F9DA94',
    teal: '#36988C', tealD: '#236A61', tealL: '#A6D9D0',
    blue: '#1f6feb', blueD: '#1650B0', blueL: '#9CC2FA',
    cream: '#FFFAF1', skin: '#F0D0BA', steel: '#4C4B5E',
  },
};
export let C = PALS.vinho;
const REG = { red: [1.6, 0.8], sun: [-1.2, 1.3], teal: [1.0, -1.2], blush: [-0.8, -0.6], blue: [1.1, 1.0] };
let PLATE = {};
export function setPal(name) {
  C = PALS[name] || PALS.vinho; PLATE = {};
  for (const k of Object.keys(C)) { const p = Object.keys(REG).find(s => k.startsWith(s)); if (p && !PLATE[C[k]]) PLATE[C[k]] = p; }
}
setPal('vinho');

export const W = 1080, H = 1920, SX = 500, SY = 895;         // centro da zona segura do Reels (o foco da câmera cai aqui)
export const cv = document.getElementById('c');
export const SC = cv.width / W;                              // a página pode ser aberta menor (prévia rápida)
export const g = cv.getContext('2d');
export const cam = { x: 0, y: 0, z: 1 };
export let KS = 1;
export const TAU = Math.PI * 2;

// ---------- matemática ----------
export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const seg = (t, a, b) => clamp((t - a) / (b - a));
export const ss = t => { t = clamp(t); return t * t * (3 - 2 * t); };
export const eio = t => { t = clamp(t); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
export const eo = t => 1 - Math.pow(1 - clamp(t), 3);
export const ei = t => Math.pow(clamp(t), 3);
export const backE = (t, s = 1.8) => { t = clamp(t) - 1; return 1 + t * t * ((s + 1) * t + s); };
export const spring = (t, k = 7, z = .35) => { t = Math.max(0, t); return 1 - Math.exp(-z * k * t) * Math.cos(k * Math.sqrt(1 - z * z) * t * 1.6); };
export const hash = n => { n = Math.sin(n * 127.1 + 311.7) * 43758.5453; return n - Math.floor(n); };
export const pulse = (t, a, d) => (t >= a && t < a + d) ? Math.sin(Math.PI * (t - a) / d) : 0;
export const bounce = u => { u = clamp(u); return u < .6 ? (u / .6) * (u / .6) : 1 - Math.sin((u - .6) / .4 * Math.PI) * .12 * (1 - (u - .6) / .4); };   // cai e quica uma vez
const hx = c => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
export const mix = (a, b, k) => { const A = hx(a), B = hx(b); return '#' + A.map((v, i) => Math.round(lerp(v, B[i], clamp(k))).toString(16).padStart(2, '0')).join(''); };

// ---------- câmera: o retângulo de mundo que tem de caber na zona segura ----------
const kOf = z => z < 1 ? Math.pow(z, -0.6) : Math.pow(z, -0.8);   // folha impressa única: a linha afina ao abrir e quase não engrossa ao fechar
export function setCam(c) {
  cam.x = c.x; cam.y = c.y; cam.z = c.z; cam.r = c.r || 0; KS = kOf(c.z);
  g.setTransform(SC, 0, 0, SC, 0, 0); g.translate(SX, SY); g.rotate(cam.r * Math.PI / 180); g.scale(c.z, c.z); g.translate(-c.x, -c.y);
}
// desenho em miniatura dentro do mundo (a vigia): escala local com peso de linha e corte de texto corrigidos
export function inset(x, y, s, fn) {
  const z0 = cam.z, k0 = KS; g.save(); g.translate(x, y); g.scale(s, s); cam.z = z0 * s; KS = kOf(cam.z);
  try { fn(); } finally { g.restore(); cam.z = z0; KS = k0; }
}
export const screenSpace = () => g.setTransform(SC, 0, 0, SC, 0, 0);
export const vis = (x, y, w, h, m = 60) => {
  const x0 = cam.x - SX / cam.z, y0 = cam.y - SY / cam.z, x1 = x0 + W / cam.z, y1 = y0 + H / cam.z;
  return x + w + m > x0 && x - m < x1 && y + h + m > y0 && y - m < y1;
};
export const lod = px => px * cam.z >= 1;                       // lod(tamanho mínimo em px de mundo × z)

// ---------- formas ----------
const f1 = v => Math.round(v * 10) / 10;
export const R = (x, y, w, h, r = 0) => r ? `M${x + r} ${y}H${x + w - r}A${r} ${r} 0 0 1 ${x + w} ${y + r}V${y + h - r}A${r} ${r} 0 0 1 ${x + w - r} ${y + h}H${x + r}A${r} ${r} 0 0 1 ${x} ${y + h - r}V${y + r}A${r} ${r} 0 0 1 ${x + r} ${y}Z` : `M${x} ${y}h${w}v${h}h${-w}Z`;
export const E = (cx, cy, rx, ry = rx) => `M${cx - rx} ${cy}a${rx} ${ry} 0 1 0 ${2 * rx} 0a${rx} ${ry} 0 1 0 ${-2 * rx} 0Z`;
export const PL = pts => 'M' + pts.map(p => f1(p[0]) + ' ' + f1(p[1])).join('L');
export function rpoly(pts, r = 30) {
  let d = `M${pts[0][0]} ${pts[0][1]}`;
  for (let i = 1; i < pts.length - 1; i++) {
    const [ax, ay] = pts[i - 1], [bx, by] = pts[i], [cx, cy] = pts[i + 1];
    const l1 = Math.hypot(bx - ax, by - ay), l2 = Math.hypot(cx - bx, cy - by), rr = Math.min(r, l1 / 2, l2 / 2);
    const p1 = [bx - (bx - ax) / l1 * rr, by - (by - ay) / l1 * rr], p2 = [bx + (cx - bx) / l2 * rr, by + (cy - by) / l2 * rr];
    d += `L${f1(p1[0])} ${f1(p1[1])}Q${bx} ${by} ${f1(p2[0])} ${f1(p2[1])}`;
  }
  const L = pts[pts.length - 1]; return d + `L${L[0]} ${L[1]}`;
}
const P = d => (typeof d === 'string' ? new Path2D(d) : d);
function plate(fill) { const p = REG[PLATE[fill]]; return p ? [p[0] / cam.z, p[1] / cam.z] : null; }
export function fillOnly(d, fill, alpha = 1) {
  const p = P(d), o = plate(fill); g.fillStyle = fill; if (alpha < 1) g.globalAlpha *= alpha;
  if (o) { g.translate(o[0], o[1]); g.fill(p); g.translate(-o[0], -o[1]); } else g.fill(p);
  if (alpha < 1) g.globalAlpha /= alpha;
}
export function stroke(d, w = 3, col = C.ink, geo = false) {
  g.strokeStyle = col; g.lineWidth = geo ? w : w * KS; g.lineCap = 'round'; g.lineJoin = 'round'; g.stroke(P(d));
}
export function shape(d, fill, sw = 3) { const p = P(d); if (fill) fillOnly(p, fill); if (sw) stroke(p, sw); }
export const line = (pts, w = 3, col = C.ink) => stroke(PL(pts), w, col);
export const gline = (pts, w, col = C.ink) => stroke(PL(pts), w, col, true);
export function shadow(d, dx = 18, dy = 14, col = C.shade) { g.save(); g.translate(dx, dy); g.fillStyle = col; g.fill(P(d)); g.restore(); }
export function at(x, y, fn, o = {}) {   // grupo: translada, gira (graus), escala
  g.save(); g.translate(x, y); if (o.rot) g.rotate(o.rot * Math.PI / 180); if (o.s !== undefined || o.sx !== undefined) g.scale(o.sx ?? o.s, o.sy ?? o.s);
  if (o.a !== undefined) g.globalAlpha *= o.a; fn(); g.restore();
}
export function clipRect(x, y, w, h, fn) { g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); fn(); g.restore(); }

// ---------- texto ----------
export const FONT = { d: 'BSD', s: 'ARC' };   // d = Big Shoulders Display (placas), s = Archivo (rótulos pequenos)
export function tw(s, size, weight = 800, fam = FONT.d, ls = 0) { g.font = `${weight} ${size}px ${fam}`; g.letterSpacing = ls + 'px'; const w = g.measureText(s).width; g.letterSpacing = '0px'; return w; }
export function txt(x, y, s, size, o = {}) {
  if (size * cam.z < (o.min ?? 9)) return;   // corte do longe: texto miúdo não vira borrão
  const fam = o.fam || FONT.d, fill = o.fill || C.ink;
  g.font = `${o.w || 800} ${size}px ${fam}`; g.textAlign = o.anchor || 'left'; g.textBaseline = 'alphabetic'; g.letterSpacing = (o.ls || 0) + 'px';
  const p = fill !== C.ink ? plate(fill) : null;
  g.fillStyle = fill; g.fillText(s, x + (p ? p[0] : 0), y + (p ? p[1] : 0)); g.letterSpacing = '0px';
}
export function wrap(s, maxW, size, weight = 700, fam = FONT.s) {
  const out = []; let cur = '';
  for (const w of String(s).split(/\s+/)) { const n = cur ? cur + ' ' + w : w; if (cur && tw(n, size, weight, fam) > maxW) { out.push(cur); cur = w; } else cur = n; }
  if (cur) out.push(cur); return out;
}
// texto que cabe na largura (diminui a fonte até caber)
export function fit(s, maxW, size, weight = 800, fam = FONT.d, ls = 0) { let z = size; while (z > 8 && tw(s, z, weight, fam, ls) > maxW) z -= 1; return z; }

// ---------- canos: borda de tinta → cor → filete de brilho; flow > 0 = tracinhos correndo (a carga passando) ----------
export function pipe(pts, w, col, colL, o = {}) {
  const d = P(o.d || rpoly(pts, o.r ?? 26));
  g.lineJoin = 'round'; g.lineCap = o.cap || 'butt';
  g.strokeStyle = C.ink; g.lineWidth = w + 6 * KS; g.stroke(d);
  const pl = plate(col); g.save(); if (pl) g.translate(pl[0], pl[1]);
  g.strokeStyle = col; g.lineWidth = w; g.stroke(d);
  const k = w * 0.2; g.translate(-k, -k); g.strokeStyle = colL; g.lineWidth = w * 0.16; g.stroke(d); g.translate(k, k);
  if (o.flow) {
    g.strokeStyle = o.flowCol || C.cream; g.lineWidth = w * 0.34; g.lineCap = 'round';
    g.setLineDash([w * 0.5, w * 1.5]); g.lineDashOffset = -(o.flow * (o.speed || 260)) % (w * 2); g.globalAlpha *= (o.fa ?? 1); g.stroke(d); g.setLineDash([]);
  }
  g.restore();
}
export function flange(x, y, w, vertical, col) {
  const t = 12, L = w + 16; shape(vertical ? R(x - L / 2, y - t / 2, L, t, 2) : R(x - t / 2, y - L / 2, t, L, 2), col || C.wallD, 2.5);
}
export function chev(x, y, rot, col = C.ink, k = 1, a = .85) { at(x, y, () => { g.globalAlpha *= a; stroke('M-10 -6L0 4L10 -6', 4, col); }, { rot, s: k }); }

// ---------- círculo de número + placa [n] MÁQUINA | o que é ----------
export function num(cx, cy, n, r = 22, on = true, pop = 1) {
  if (r * cam.z < 5) return;
  at(cx, cy, () => { shape(E(0, 0, r), on ? C.sun : C.cream, 2.8); txt(0, r * 0.42, String(n), r * 1.25, { w: 900, anchor: 'center', min: 7 }); }, { s: pop });
}
export function plaqueW(a, b, size = 34, n) { const pad = size * .5, bs = size * .66; return (n ? 52 : 0) + pad * 2 + tw(a, size, 800, FONT.d, 1.2) + (b ? pad * 1.5 + tw(b, bs, 700, FONT.s) : 0); }
export function plaque(x, y, a, b, o = {}) {
  const size = o.size || 34; if (size * cam.z < 10) return 0;
  const pad = size * .5, bs = size * .66, wa = tw(a, size, 800, FONT.d, 1.2), wb = b ? tw(b, bs, 700, FONT.s) : 0;
  const h = size * 1.42, w = pad * 2 + wa + (b ? pad * 1.5 + wb : 0); let x0 = x;
  if (o.n) { num(x + 22, y + h / 2, o.n, 22, o.on !== false, o.pop ?? 1); x0 = x + 52; }
  shadow(R(x0, y, w, h, 3), 6, 5, o.sh || C.shade);
  shape(R(x0, y, w, h, 3), o.bg || C.cream, 2.6);
  txt(x0 + pad, y + h / 2 + size * .36, a, size, { ls: 1.2, fill: o.fg });
  if (b) { const dx = x0 + pad + wa + pad * .75; g.globalAlpha *= .55; line([[dx, y + 9], [dx, y + h - 9]], 2); g.globalAlpha /= .55; txt(dx + pad * .75, y + h / 2 + bs * .36, b, bs, { fam: FONT.s, w: 700 }); }
  return (x0 - x) + w;
}
// etiqueta de legenda: chip de cor + nome (a cor é a legenda)
export function tag(x, y, s, col, o = {}) {
  const size = o.size || 30; if (size * cam.z < 10) return 0;
  const h = size * 1.7, w = h * .66 + 14 + tw(s, size, 800, FONT.d, 1.2) + 18;
  shadow(R(x, y, w, h, 4), 6, 5, o.sh || C.shade); shape(R(x, y, w, h, 4), C.cream, 2.6);
  fillOnly(R(x + 2, y + 2, h * .66 - 2, h - 4, 3), col); line([[x + h * .66, y], [x + h * .66, y + h]], 2.6);
  txt(x + h * .66 + 12, y + h / 2 + size * .36, s, size, { ls: 1.2 }); return w;
}
// chamada de Holmes: ponto → vertical → ângulo reto → palavras em negrito (no máximo uma por quadro)
export function callout(px, py, ty, len, s, size = 40, o = {}) {
  const dir = o.left ? -1 : 1, p = o.p ?? 1; if (p <= 0) return;
  fillOnly(E(px, py, 6 / Math.sqrt(cam.z)), C.ink);
  const a = clamp(p * 2), b = clamp(p * 2 - 1);
  line([[px, py], [px, lerp(py, ty, a)]], 3); if (b > 0) line([[px, ty], [px + dir * len * b, ty]], 3);
  if (p >= 1 || b > .6) txt(px + dir * (len + 14), ty + size * .34, s, size, { anchor: o.left ? 'right' : 'left', ls: 1, min: 6 });
}

// ---------- operário sem rosto: pés em (x,y), ~64·s de altura. Ângulos: 0 = braço caído, 90 = para a frente, 180 = para cima ----------
export function worker(x, y, o = {}) {
  const s = o.s || 1; if (64 * s * cam.z < 16) return;
  const coat = o.coat || C.cream, flip = o.flip ? -1 : 1, k = 1 / Math.sqrt(s);   // traço não engrossa com a escala da figura
  g.save(); g.translate(x, y); if (o.lean) g.rotate(o.lean * Math.PI / 180); g.scale(s * flip, s);
  const r = Math.PI / 180;
  const arm = (side, a, b = 0, L1 = 13, L2 = 12) => {
    const sx = side * 8, sy = -47, ex = sx + Math.sin(a * r) * L1, ey = sy + Math.cos(a * r) * L1, hx2 = ex + Math.sin((a + b) * r) * L2, hy2 = ey + Math.cos((a + b) * r) * L2;
    const d = `M${sx} ${sy}L${f1(ex)} ${f1(ey)}L${f1(hx2)} ${f1(hy2)}`;
    stroke(d, 8.5, C.ink, true); stroke(d, 4.5, o.sleeve || coat, true);
    shape(E(hx2, hy2, 3.4), C.skin, 1.8 * k); return [hx2, hy2];
  };
  const w = o.walk || 0;
  if (o.back !== undefined) arm(-1, o.back[0], o.back[1] || 0);
  if (o.backProp) o.backProp();
  if (o.sit) stroke('M-4 -24L14 -22L14 -2M4 -24L20 -22L20 -2', 6, o.legs || C.ink, true);
  else { stroke(`M-4 -24L${-6 - w} 0M4 -24L${6 + w} 0`, 6, o.legs || C.ink, true); stroke(`M${-9 - w} 0h7M${3 + w} 0h7`, 4, C.ink, true); }
  shape('M-8 -51Q0 -54 8 -51L12 -21Q0 -18 -12 -21Z', coat, 2.2 * k);
  if (o.mb) { /* o "mb" vai por cima do braço, mais abaixo */ }
  else if (o.tie) { fillOnly('M-2 -51L2 -51L3 -36L0 -32L-3 -36Z', o.tie); }
  else if (coat === C.cream) { g.globalAlpha *= .7; stroke('M0 -50V-22', 1.4 * k); g.globalAlpha /= .7; }
  const hd = o.head || [0, 0];
  shape(E(hd[0], -60 + hd[1], 7.6), C.skin, 2.2 * k);
  if (o.cap) shape(`M${-8.6 + hd[0]} ${-61 + hd[1]}Q${-8.4 + hd[0]} ${-71 + hd[1]} ${hd[0]} ${-71 + hd[1]}Q${8.4 + hd[0]} ${-71 + hd[1]} ${8.6 + hd[0]} ${-61 + hd[1]}Z`, o.cap, 2 * k);
  if (o.capBrim) stroke(`M${hd[0] + 6} ${-61.5 + hd[1]}h7`, 3, o.cap, true);
  let hand = null;
  if (o.front !== undefined) hand = arm(1, o.front[0], o.front[1] || 0);
  if (o.prop) o.prop(hand);
  if (o.mb) { g.font = `800 10.5px ${FONT.s}`; g.textAlign = 'center'; g.fillStyle = '#fff'; g.save(); g.scale(flip, 1); g.fillText('mb', 0, -29); g.restore(); }
  g.restore();
}
// agente do meu-bot: operário azul #1f6feb com "mb" no peito, do tamanho de uma criança ao lado do dono
export const agent = (x, y, o = {}) => worker(x, y, { coat: C.blue, cap: C.blue, capBrim: true, mb: true, ...o });

// ---------- peças de fábrica ----------
export function gear(cx, cy, r, teeth, ang, col) {
  if (r * cam.z < 4) return; let d = ''; const n = teeth * 2;
  for (let i = 0; i <= n; i++) { const a = (i / n) * TAU + ang * Math.PI / 180, rr = i % 2 ? r : r * .8; d += (i ? 'L' : 'M') + f1(cx + Math.cos(a) * rr) + ' ' + f1(cy + Math.sin(a) * rr); }
  shape(d + 'Z', col || C.sun, 2.6); shape(E(cx, cy, r * .42), C.wall, 2.4); fillOnly(E(cx, cy, r * .12), C.ink);
  const a = ang * Math.PI / 180; line([[cx, cy], [cx + Math.cos(a) * r * .4, cy + Math.sin(a) * r * .4]], 2.4);
}
export function gauge(cx, cy, r, v) {
  shape(E(cx, cy, r), C.cream, 2.6);
  g.beginPath(); g.arc(cx, cy, r * .72, -20 * Math.PI / 180, 30 * Math.PI / 180); g.strokeStyle = C.red; g.lineWidth = r * .2; g.lineCap = 'butt'; g.stroke();
  const a = (-210 + 240 * clamp(v)) * Math.PI / 180; line([[cx, cy], [cx + Math.cos(a) * r * .7, cy + Math.sin(a) * r * .7]], 2.8); fillOnly(E(cx, cy, r * .1), C.ink);
}
export function clock(cx, cy, r, hours) {   // hours = hora decimal (ex.: 18.5)
  shadow(E(cx, cy, r), 6, 5, C.wallS); shape(E(cx, cy, r), C.cream, 3);
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; line([[cx + Math.cos(a) * r * .8, cy + Math.sin(a) * r * .8], [cx + Math.cos(a) * r * .92, cy + Math.sin(a) * r * .92]], i % 3 ? 1.6 : 3); }
  const ah = (hours % 12) / 12 * TAU - TAU / 4, am = (hours % 1) * TAU - TAU / 4;
  line([[cx, cy], [cx + Math.cos(ah) * r * .5, cy + Math.sin(ah) * r * .5]], 5); line([[cx, cy], [cx + Math.cos(am) * r * .76, cy + Math.sin(am) * r * .76]], 3, C.red); fillOnly(E(cx, cy, r * .09), C.ink);
}
export function lamp(x, y0, y1, on = 0, swing = 0) {
  at(x, y0, () => {
    line([[0, 0], [0, y1 - y0 - 12]], 2);
    if (on > 0) { g.globalAlpha *= .2 * on; fillOnly(`M-16 ${y1 - y0}L-110 ${y1 - y0 + 260}H110L16 ${y1 - y0}Z`, C.sunL); g.globalAlpha /= .2 * on; }
    const yy = y1 - y0; shape(`M-18 ${yy}Q-18 ${yy - 14} 0 ${yy - 14}Q18 ${yy - 14} 18 ${yy}Z`, C.sun, 2.4); shape(E(0, yy + 2, 5), on > .5 ? C.sunL : C.wallS, 1.8);
  }, { rot: swing });
}
export function slab(x, y, w, h) {
  shape(R(x, y, w, h), C.blush, 3); fillOnly(R(x + 2, y + h - 9, w - 4, 7), C.blushD);
  if (cam.z > .34) for (let xx = x + 18; xx < x + w - 6; xx += 46) fillOnly(E(xx, y + 10, 2.6), C.ink);
}
// sala: moldura de cor + parede clara + faixa de piso. lit 0..1 = luz apagada → acesa (a parede clareia)
export function room(x, y, w, h, frame, o = {}) {
  const lit = o.lit ?? 1;
  shadow(R(x, y, w, h), 14, 10, C.groundD); shape(R(x, y, w, h), frame, 3);
  shape(R(x + 14, y + 14, w - 28, h - 28), mix(C.groundL, C.wall, lit), 2.2);
  if (o.floor !== false) shape(R(x + 14, y + h - 36, w - 28, 22), mix(C.ground, C.wallD, lit), 2.2);
  return { x: x + 14, y: y + 14, w: w - 28, h: h - 28, fl: y + h - 36 };
}
export function veil(x, y, w, h, a) { if (a > .01) { g.globalAlpha *= a; g.fillStyle = C.groundL; g.fillRect(x, y, w, h); g.globalAlpha /= a; } }
export function belt(a, b, k = 1, phase = 0) {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  gline([a, b], 22 * k + 6 * KS, C.ink); gline([a, b], 18 * k, C.steel);
  const st = 32 * k, off = ((phase % st) + st) % st;
  for (let s = off; s <= len; s += st) { const t = s / len; shape(E(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, 6.5 * k), C.wallD, 2); }
}
export function trestle(x, ytop, yfl, spread = 26) { line([[x - spread, yfl], [x, ytop], [x + spread, yfl]], 5.5); line([[x - spread * .6, (ytop + yfl) / 2 + 8], [x + spread * .6, (ytop + yfl) / 2 + 8]], 3.5); }
export function chain(x, y0, y1) { g.setLineDash([7 * KS, 6 * KS]); line([[x, y0], [x, y1]], 3.4); g.setLineDash([]); }
// contador de palhetas (todo número da história aparece como contador)
export function counter(x, y, s, size = 44, o = {}) {
  if (size * cam.z < 12) return 0;
  const cw = size * .62, h = size * 1.3, w = s.length * (cw + 4) + 10;
  shadow(R(x, y, w, h, 4), 6, 5, o.sh || C.shade); shape(R(x, y, w, h, 4), C.ink, 2.4);
  [...s].forEach((ch, i) => { const cx = x + 7 + i * (cw + 4); fillOnly(R(cx, y + 6, cw, h - 12, 3), o.bg || C.cream); txt(cx + cw / 2, y + h / 2 + size * .34, ch, size, { w: 900, anchor: 'center', fill: o.fg, min: 6 }); });
  g.globalAlpha *= .5; line([[x + 6, y + h / 2], [x + w - 6, y + h / 2]], 1.4); g.globalAlpha /= .5; return w;
}
// placa "PARE" no cabo
export function stopSign(x, y, r = 16, label = 'PARE') {
  let d = ''; for (let i = 0; i < 8; i++) { const a = (i + .5) / 8 * TAU; d += (i ? 'L' : 'M') + f1(x + Math.cos(a) * r) + ' ' + f1(y + Math.sin(a) * r); }
  shape(d + 'Z', C.red, 2.2); txt(x, y + r * .26, label, r * .72, { w: 900, anchor: 'center', fill: C.cream, min: 5 });
}

// ---------- a carga: três coisas, três cores (a cor é a legenda) ----------
export function balao(x, y, k = 1, rot = 0) {      // mensagem (verde-água)
  at(x, y, () => { shape('M-40 -52H40A8 8 0 0 1 48 -44V-14A8 8 0 0 1 40 -6H-14L-30 8L-26 -6H-40A8 8 0 0 1 -48 -14V-44A8 8 0 0 1 -40 -52Z', C.teal, 2.6); if (k * cam.z > .5) { stroke('M-32 -38H30M-32 -24H12', 4, C.tealL, true); } }, { s: k, rot });
}
export function envelope(x, y, k = 1, rot = 0) {   // e-mail (vermelhão)
  at(x, y, () => { shape(R(-46, -56, 92, 56, 4), C.red, 2.6); if (k * cam.z > .5) stroke('M-44 -54L0 -24L44 -54', 3.2, C.cream, true); }, { s: k, rot });
}
export function conta(x, y, k = 1, rot = 0) {      // conta a pagar (ocre)
  at(x, y, () => { shape('M-36 -62H36V0L24 -8L12 0L0 -8L-12 0L-24 -8L-36 0Z', C.sun, 2.6); if (k * cam.z > .5) { txt(0, -34, 'R$', 24, { w: 900, anchor: 'center', min: 4 }); stroke('M-22 -22H22', 3, C.sunD, true); } }, { s: k, rot });
}
export const CARGO = { m: balao, e: envelope, c: conta };
export const pacote = (x, y, k = 1, col) => at(x, y, () => { shape(R(-26, -44, 52, 44, 3), col || C.blushL, 2.4); stroke('M0 -44V0', 3, C.blushD, true); }, { s: k });
// ícone do meu-bot: quadrado azul de canto redondo com "mb" branco
export function mbIcon(cx, cy, s) {
  shadow(R(cx - s / 2, cy - s / 2, s, s, s * .22), s * .06, s * .05, C.shade);
  shape(R(cx - s / 2, cy - s / 2, s, s, s * .22), C.blue, 3);
  txt(cx, cy + s * .17, 'mb', s * .5, { fam: FONT.s, w: 800, anchor: 'center', fill: '#ffffff', min: 4 });
}
