// Art Deco · base do motor meu-bot-video: paleta, texto, cartões, placas, fundos (um por "tom") e móveis do escritório.
// Tudo função pura do tempo. Quadro 1080×1920, eixo central em x = 540 (o eixo nunca sai do lugar).
import * as D from './engine/deco.js';
import * as Ty from './engine/type.js';
export { D, Ty };
const { C, TAU, clamp, lerp, seg, ss, eo, mix, rgba, gline, airbrush, sunburst, glow, hash, toPath } = D;

export const W = 1080, H = 1920, CX = 540;
export const AZ = '#1f6feb';                       // a única cor saturada fria do filme: os agentes do meu-bot
export const q = v => Math.floor(v * 12) / 12;     // personagens andam "em dois" (12 fps); câmera e luz, em um

// ---------- texto ----------
export function quebra(g, s, maxW) {
  const out = []; let cur = '';
  for (const w of String(s).split(' ')) {
    const t = cur ? cur + ' ' + w : w;
    if (cur && g.measureText(t).width > maxW) { out.push(cur); cur = w; } else cur = t;
  }
  if (cur) out.push(cur); return out;
}
// o: size, fam, weight, cor, align, maxW (quebra), lh, alpha, n (letras já escritas: máquina de escrever), track, sombra
export function texto(g, s, x, y, o = {}) {
  const { size = 40, fam = 'Josefin', weight = 600, cor = C.ivory, align = 'center', maxW = 0, lh = 1.22, alpha = 1, n = null, track = 0, sombra = false } = o;
  if (alpha <= 0) return 0;
  g.save(); g.globalAlpha *= alpha; g.font = `${weight} ${size}px ${fam}`; g.textBaseline = 'alphabetic'; g.textAlign = 'left';
  if ('letterSpacing' in g) g.letterSpacing = track + 'px';
  const lines = maxW ? quebra(g, s, maxW) : [String(s)]; let left = n == null ? Infinity : n;
  lines.forEach((ln, i) => {
    if (left <= 0) return; const part = ln.slice(0, left); left -= ln.length + 1;
    const wF = g.measureText(ln).width - track, xx = align === 'center' ? x - wF / 2 : align === 'right' ? x - wF : x, yy = y + i * size * lh;
    if (sombra) { g.fillStyle = 'rgba(0,0,0,.6)'; g.fillText(part, xx + size * .03, yy + size * .05); }
    g.fillStyle = cor; g.fillText(part, xx, yy);
  });
  g.restore(); return lines.length;
}
export function linhas(g, s, size, maxW, fam = 'Josefin', weight = 600) { g.save(); g.font = `${weight} ${size}px ${fam}`; const n = quebra(g, s, maxW); g.restore(); return n; }
export function largura(g, s, size, fam = 'Josefin', weight = 600) { g.save(); g.font = `${weight} ${size}px ${fam}`; const w = g.measureText(s).width; g.restore(); return w; }
// maior corpo (até `size`) em que o texto cabe em `maxLin` linhas de largura maxW
export function cabe(g, s, size, maxW, maxLin, fam = 'Josefin', weight = 600) {
  let z = size; while (z > 18 && linhas(g, s, z, maxW, fam, weight).length > maxLin) z -= 2; return z;
}

// ---------- formas ----------
// retângulo com os cantos em degrau (zigurate)
export function degraus(cx, cy, w, h, s = 14) {
  const x0 = cx - w / 2, x1 = cx + w / 2, y0 = cy - h / 2, y1 = cy + h / 2; s = Math.min(s, w / 4, h / 4);
  return [[x0 + s, y0], [x1 - s, y0], [x1 - s, y0 + s], [x1, y0 + s], [x1, y1 - s], [x1 - s, y1 - s], [x1 - s, y1], [x0 + s, y1], [x0 + s, y1 - s], [x0, y1 - s], [x0, y0 + s], [x0 + s, y0 + s], [x0 + s, y0]];
}
// abre do centro: ponto → fio → as barras se afastam
const abre = p => [ss(seg(p, 0, .55)), ss(seg(p, .25, 1))];
// cartão de papel marfim com fio de ouro
export function cartao(g, cx, cy, w, h, o = {}) {
  const { p = 1, s = 14, cor = C.ivory, rot = 0, sombra = true, fio = 2.2, alpha = 1 } = o;
  const [kx, ky] = abre(p); if (kx <= 0) return;
  g.save(); g.globalAlpha *= alpha; g.translate(cx, cy); g.rotate(rot);
  const ww = w * kx, hh = Math.max(3, h * ky), pts = degraus(0, 0, ww, hh, s);
  if (sombra) { g.save(); g.translate(8, 12); g.fillStyle = 'rgba(0,0,0,.38)'; g.fill(toPath(pts, true)); g.restore(); }
  airbrush(g, pts, { base: cor, dark: mix(cor, '#7a643c', .42), light: mix(cor, '#ffffff', .5), dir: -2.3, spread: 1.1 });
  gline(g, pts, { w: fio, bb: [-ww / 2, -hh / 2, ww / 2, hh / 2] });
  if (hh > 40) g.save(), g.strokeStyle = 'rgba(111,82,32,.55)', g.lineWidth = 1.2, g.stroke(toPath(degraus(0, 0, ww - 18, hh - 18, s * .7), true)), g.restore();
  g.restore();
}
// placa de laca preta com fio duplo de ouro
export function placa(g, cx, cy, w, h, o = {}) {
  const { p = 1, s = 18, alpha = 1, brilho = .35, cor = null } = o;
  const [kx, ky] = abre(p); if (kx <= 0) return;
  g.save(); g.globalAlpha *= alpha;
  const ww = w * kx, hh = Math.max(3, h * ky), pts = degraus(cx, cy, ww, hh, s);
  const gr = g.createLinearGradient(0, cy - hh / 2, 0, cy + hh / 2); gr.addColorStop(0, cor ? mix(cor, '#ffffff', .12) : '#1b150d'); gr.addColorStop(.5, cor || '#070504'); gr.addColorStop(1, cor ? mix(cor, '#000000', .3) : '#15100a');
  g.fillStyle = gr; g.fill(toPath(pts, true));
  gline(g, pts, { w: 2.8, bb: [cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2], sheen: brilho });
  if (hh > 40) gline(g, degraus(cx, cy, ww - 22, hh - 22, s * .7), { w: 1.1, bb: [cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2], sheen: brilho + .2 });
  g.restore();
}
// ícone do meu-bot: losango-quadrado azul com "mb" branco
export function iconeMb(g, cx, cy, r, o = {}) {
  const { p = 1, brilho = 0 } = o; const k = D.back(clamp(p)); if (k <= 0) return;
  g.save(); g.translate(cx, cy); g.scale(k, k);
  if (brilho) glow(g, 0, 0, r * 2.6, AZ, .4 * brilho);
  const rr = r * .26, path = new Path2D(); path.roundRect(-r, -r, 2 * r, 2 * r, rr);
  airbrush(g, path, { base: AZ, dark: '#12408c', light: '#5c9bff', dir: -2.3, bbox: [-r, -r, r, r] });
  g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = Math.max(1.5, r * .03); g.stroke(path);
  g.font = `700 ${r * 1.02}px Josefin`; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillStyle = '#ffffff'; g.fillText('mb', 0, r * .36);
  g.restore();
}
// lâmpada de letreiro: v 0..1 (>1 = clarão ao acender)
export function lampada(g, x, y, r, v, cor = null) {
  g.save();
  g.beginPath(); g.arc(x, y, r, 0, TAU); g.fillStyle = v > 0 ? (cor || C.bulb) : '#3a2d18'; g.globalAlpha = v > 0 ? clamp(.35 + v * .65) : 1; g.fill();
  g.globalAlpha = 1; g.strokeStyle = C.gold0; g.lineWidth = 1.2; g.stroke();
  if (v > 0) { glow(g, x, y, r * (3.4 + v), cor || '#ffc45c', .42 * Math.min(1.5, v)); g.beginPath(); g.arc(x, y, r * .45, 0, TAU); g.fillStyle = C.bulbCore; g.globalAlpha = clamp(v); g.fill(); }
  g.restore();
}
// acende no instante t0 com clarão de ~0,18 s
export const acende = (t, t0) => t < t0 ? 0 : 1 + .6 * Math.exp(-(t - t0) / .07);
// rótulo de estação: barra de título que abre do centro
export function titulo(g, s, cy, p, o = {}) { Ty.titleBar(g, s, CX, cy, { p: clamp(p), size: o.size ?? 62, font: o.font ?? 'Limelight', track: o.track ?? 3, wings: o.wings ?? true, sub: o.sub ?? null, subSize: o.subSize ?? null, pad: o.pad ?? null }); }

// ---------- fundos: cada tom tem um desenho vivo (o raiado gira, as faixas correm) ----------
function grad(g, c0, c1, c2 = null) { const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, c0); if (c2) { gr.addColorStop(.55, c1); gr.addColorStop(1, c2); } else gr.addColorStop(1, c1); g.fillStyle = gr; g.fillRect(-60, -60, W + 120, H + 120); }
function radial(g, cx, cy, r, c0, c1) { const gr = g.createRadialGradient(cx, cy, 0, cx, cy, r); gr.addColorStop(0, c0); gr.addColorStop(1, c1); g.fillStyle = gr; g.fillRect(-60, -60, W + 120, H + 120); }
export function fundoK(g, T, o = {}) {           // laca preta
  const cy = o.cy ?? 900;
  grad(g, '#17120b', '#060504');
  sunburst(g, CX, cy, { rays: 28, r1: 1700, rot: T * .42, mode: 'wedges', colorA: `rgba(201,162,75,${o.a ?? .13})` });
  sunburst(g, CX, cy, { rays: 56, r0: o.r0 ?? 120, r1: 1700, rot: -T * .2, w: 1.6, alpha: o.l ?? .34 });
  D.vignette(g, W, H, .5);
}
export function fundoA(g, T, o = {}) {           // âmbar (luz acesa)
  const cy = o.cy ?? 900, k = o.k ?? 1;
  radial(g, CX, cy, 1300, mix('#17120b', '#8a5f22', k), mix('#060504', '#2c1b0a', k));
  sunburst(g, CX, cy, { rays: 32, r1: 1700, rot: -T * .4, mode: 'wedges', colorA: `rgba(255,214,130,${.16 * k + .05})` });
  sunburst(g, CX, cy, { rays: 64, r0: o.r0 ?? 100, r1: 1700, rot: T * .18, w: 1.8, alpha: .5 });
  D.vignette(g, W, H, .38);
}
export function fundoP(g, T, o = {}) {           // ameixa
  const cy = o.cy ?? 900;
  radial(g, CX, cy, 1250, '#553c60', '#1d1326');
  sunburst(g, CX, cy, { rays: 24, r1: 1700, rot: T * .44, mode: 'wedges', colorA: 'rgba(243,217,139,.12)' });
  sunburst(g, CX, cy, { rays: 48, r0: o.r0 ?? 140, r1: 1700, rot: -T * .2, w: 1.4, alpha: .3 });
  D.vignette(g, W, H, .4);
}
export function fundoI(g, T, o = {}) {           // papel marfim
  grad(g, '#f6eddc', '#dccdaf');
  const cy = o.cy ?? 900;
  sunburst(g, CX, cy, { rays: 28, r1: 1700, rot: T * .4, mode: 'wedges', colorA: 'rgba(150,110,40,.13)' });
  g.save(); g.strokeStyle = 'rgba(111,82,32,.22)'; g.lineWidth = 1.5; const off = (T * 170) % 64;
  for (let y = -64 + off; y < H + 64; y += 64) { g.beginPath(); g.moveTo(-60, y); g.lineTo(W + 60, y); g.stroke(); }
  g.restore();
}
export function fundoE(g, T, o = {}) {           // parede esmeralda com pilastras, chevrons e escamas
  grad(g, '#1b6a58', '#124a3d', '#0a2b24');
  const dx = Math.sin(T * 1.3) * 26;
  sunburst(g, CX, o.cy ?? 500, { rays: 26, r1: 1900, rot: T * .36, mode: 'wedges', colorA: 'rgba(240,232,200,.1)' });
  for (let i = -3; i <= 3; i++) {
    if (i === 0 && !o.meio) continue;
    const x = CX + i * 172 + dx * (1 + Math.abs(i) * .25) * Math.sign(i || 1);
    g.fillStyle = 'rgba(4,22,18,.42)'; g.fillRect(x - 26, -60, 52, H + 120);
    D.rules(g, x, -60, x, H + 60, 3, 9, 1.5, { alpha: .8 });
  }
  const sh = (T * 160) % 135;
  g.save(); g.translate(-135 + sh, 0); D.chevrons(g, -135, W + 270, 120, { n: 22, h: 46, rows: 3, gap: 16, w: 2 }); g.restore();
  g.save(); g.translate(-sh, 0); D.chevrons(g, -135, W + 270, 1790, { n: 22, h: 46, rows: 3, gap: 16, w: 2 }); g.restore();
  D.vignette(g, W, H, .42);
}
export function fundoN(g, T, o = {}) {           // noite: céu azul-negro que vai ao esmeralda, estrelas, holofotes, nuvens em faixa
  grad(g, '#0a1436', '#103a52', '#145247');
  sunburst(g, CX, o.cy ?? 500, { rays: 26, r1: 2000, rot: T * .4, mode: 'wedges', colorA: 'rgba(170,205,240,.085)' });
  for (let i = 0; i < 70; i++) { const x = hash(i * 3.3) * W, y = hash(i * 7.1 + 2) * 1300, tw = .5 + .5 * Math.sin(T * (2 + hash(i) * 4) + i); D.sparkle(g, x, y, 5 + hash(i * 1.7) * 9 * tw, { alpha: .35 + .6 * tw, glow: 0 }); }
  if (o.holofotes !== false) for (const sg of [-1, 1]) for (let k = 0; k < 2; k++) {
    const a = -Math.PI / 2 + sg * (.32 + k * .3 + Math.sin(T * (1.1 + k * .5) + k * 2) * .24);
    D.beam(g, CX + sg * (330 + k * 150), H + 60, a, 2300, 300, .17);
  }
  for (let i = 0; i < 10; i++) {
    const y = 200 + i * 150 + hash(i) * 70, w = 300 + hash(i + 9) * 260, sp = (i % 2 ? 1 : -1) * (110 + hash(i + 4) * 80), x = ((hash(i + 2) * 1700 + T * sp) % 1700 + 1700) % 1700 - 300;
    g.save(); g.fillStyle = 'rgba(190,215,235,.12)';
    for (let k = 0; k < 3; k++) { g.beginPath(); g.roundRect(x + k * 34, y + k * 15, w - k * 68, 9, 4.5); g.fill(); }
    g.restore();
  }
}
export const FUNDOS = { K: fundoK, A: fundoA, P: fundoP, I: fundoI, E: fundoE, N: fundoN };

// ---------- cenário ----------
// piso em ponto de fuga (xadrez de laca), do horizonte yH até embaixo
export function piso(g, yH, T, o = {}) {
  const cA = o.a || '#15110b', cB = o.b || '#2a2013';
  g.save(); g.beginPath(); g.rect(-60, yH, W + 120, H - yH + 60); g.clip();
  g.fillStyle = cA; g.fillRect(-60, yH, W + 120, H);
  const zs = []; for (let k = 0; k < 14; k++) zs.push(yH + (H + 200 - yH) / (1 + k * .55 + ((T * .0) % 1)));
  for (let k = 0; k < zs.length - 1; k++) for (let i = -9; i < 9; i++) {
    if ((i + k) & 1) continue;
    const ya = zs[k], yb = zs[k + 1], fa = (ya - yH) / 420, fb = (yb - yH) / 420;
    g.beginPath(); g.moveTo(CX + i * 150 * fa, ya); g.lineTo(CX + (i + 1) * 150 * fa, ya); g.lineTo(CX + (i + 1) * 150 * fb, yb); g.lineTo(CX + i * 150 * fb, yb); g.closePath(); g.fillStyle = cB; g.fill();
  }
  gline(g, [[-60, yH], [W + 60, yH]], { w: 2.4 });
  const gr = g.createLinearGradient(0, yH, 0, yH + 260); gr.addColorStop(0, 'rgba(0,0,0,.55)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(-60, yH, W + 120, 260);
  g.restore();
}
// mesa de laca com raiado embutido; (cx, y) = centro do tampo
export function mesa(g, cx, y, w, h, T = 0) {
  const top = [[cx - w / 2 - 26, y], [cx + w / 2 + 26, y], [cx + w / 2 + 26, y + 30], [cx - w / 2 - 26, y + 30]];
  const corpo = [[cx - w / 2, y + 30], [cx + w / 2, y + 30], [cx + w / 2 - 30, y + h * .5], [cx + w / 2 - 30, y + h], [cx - w / 2 + 30, y + h], [cx - w / 2 + 30, y + h * .5]];
  airbrush(g, corpo, { base: '#1c150d', dark: '#050403', light: '#4a3518', dir: -2.3 });
  g.save(); g.clip(toPath(corpo, true)); sunburst(g, cx, y + h + 40, { rays: 30, r0: 40, r1: h * 1.5, a0: Math.PI, a1: TAU, w: 2, alpha: .8, sheen: .3 + .3 * Math.sin(T * 1.3) }); g.restore();
  gline(g, [...corpo, corpo[0]], { w: 2.4 });
  airbrush(g, top, { base: '#3a2a14', dark: '#120c06', light: '#8a6a30', dir: -1.57 });
  gline(g, [...top, top[0]], { w: 2.2, sheen: .3 + .25 * Math.sin(T * 1.7) });
}
// tubo pneumático dourado descendo do teto até a boca (x, y); lado = -1 esquerda / 1 direita
export function tubo(g, x, y, lado, T, o = {}) {
  const xe = x - lado * (o.dx ?? 120), pts = [[xe, -60], [xe, y - 200]];
  for (let i = 1; i <= 10; i++) { const a = i / 10 * Math.PI / 2; pts.push([xe + lado * (o.dx ?? 120) * (1 - Math.cos(a)), y - 200 + 120 * Math.sin(a)]); }
  pts.push([x, y - 30]);
  g.save(); g.lineCap = 'butt'; g.lineJoin = 'round';
  g.strokeStyle = '#3a2a12'; g.lineWidth = 44; g.stroke(toPath(pts));
  g.strokeStyle = D.goldGrad(g, xe - 40, 0, xe + 40, 0, { sheen: .35 }); g.lineWidth = 36; g.stroke(toPath(pts));
  g.strokeStyle = 'rgba(255,246,214,.5)'; g.lineWidth = 5; g.save(); g.translate(-9 * lado, 0); g.stroke(toPath(pts)); g.restore();
  g.restore();
  for (let yy = 80 + ((T * 120) % 150); yy < y - 220; yy += 150) gline(g, [[xe - 24, yy], [xe + 24, yy]], { w: 4 });
  const boca = [[x - 26, y - 34], [x + 26, y - 34], [x + 26, y - 20], [x + 38, y - 20], [x + 38, y - 6], [x + 50, y - 6], [x + 50, y + 10], [x - 50, y + 10], [x - 50, y - 6], [x - 38, y - 6], [x - 38, y - 20], [x - 26, y - 20]];
  g.save(); g.fillStyle = D.goldGrad(g, x - 50, y - 34, x + 50, y + 10, { sheen: .3 + .2 * Math.sin(T * 3) }); g.fill(toPath(boca, true)); g.restore();
  gline(g, [...boca, boca[0]], { w: 1.6 });
}
// envelope marfim (cx, cy = centro)
export function envelope(g, cx, cy, w, rot = 0, o = {}) {
  const h = w * .62; g.save(); g.translate(cx, cy); g.rotate(rot); g.globalAlpha *= o.alpha ?? 1;
  const pts = [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]];
  if (o.sombra !== false) { g.fillStyle = 'rgba(40,25,5,.3)'; g.fillRect(-w / 2 + 6, -h / 2 + 9, w, h); }
  airbrush(g, pts, { base: o.cor || '#f7efdf', dark: '#c9b78f', light: '#ffffff', dir: -2.3 });
  g.strokeStyle = C.gold0; g.lineWidth = 2; g.lineJoin = 'miter';
  g.beginPath(); g.moveTo(-w / 2, -h / 2); g.lineTo(0, h * .12); g.lineTo(w / 2, -h / 2); g.stroke(); g.strokeRect(-w / 2, -h / 2, w, h);
  if (o.selo) { g.beginPath(); g.arc(0, h * .12, w * .075, 0, TAU); g.fillStyle = o.selo; g.fill(); g.strokeStyle = C.gold2; g.lineWidth = 1.5; g.stroke(); }
  g.restore();
}
// folha de papel com linhas
export function folha(g, cx, cy, w, h, rot = 0, o = {}) {
  g.save(); g.translate(cx, cy); g.rotate(rot); g.globalAlpha *= o.alpha ?? 1;
  if (o.sombra !== false) { g.fillStyle = 'rgba(30,20,5,.3)'; g.fillRect(-w / 2 + 6, -h / 2 + 8, w, h); }
  airbrush(g, [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]], { base: o.cor || '#f4ead6', dark: '#bfae88', light: '#ffffff', dir: -2.3 });
  g.strokeStyle = 'rgba(111,82,32,.75)'; g.lineWidth = 1.6; g.strokeRect(-w / 2, -h / 2, w, h);
  if (h > 60) { g.strokeStyle = 'rgba(111,82,32,.4)'; g.lineWidth = Math.max(1.5, h * .02); for (let i = 1; i <= 4; i++) { const y = -h / 2 + h * i / 5.4 + h * .06; g.beginPath(); g.moveTo(-w * .36, y); g.lineTo(w * (i === 4 ? .05 : .36), y); g.stroke(); } }
  g.restore();
}
// janela-arco com a cidade à noite (fundo do escritório); acesas = quantas janelas azuis acendem ao longe (0..1)
export function janela(g, cx, base, w, h, T, o = {}) {
  const inner = D.stepArchPts(cx, base, w - 56, h - 28, { steps: 3 });
  g.save(); g.clip(toPath(inner, true));
  const gr = g.createLinearGradient(0, base - h, 0, base); gr.addColorStop(0, '#0a1436'); gr.addColorStop(1, '#14524a'); g.fillStyle = gr; g.fillRect(cx - w, base - h - 20, w * 2, h + 40);
  for (let i = 0; i < 26; i++) { const tw = .5 + .5 * Math.sin(T * 3 + i * 1.7); D.sparkle(g, cx - w / 2 + hash(i * 2.3) * w, base - h + hash(i * 5.1) * h * .7, 4 + 6 * tw, { alpha: .4 + .5 * tw, glow: 0 }); }
  g.beginPath(); g.arc(cx + w * .2, base - h * .8, w * .07, 0, TAU); g.fillStyle = '#f2e8d5'; g.fill(); glow(g, cx + w * .2, base - h * .8, w * .3, '#f2e8d5', .25);
  for (let i = -3; i <= 3; i++) {
    const bw = w * .12, bh = h * (.18 + .3 * hash(i * 3 + 20)) * (i === 0 ? .6 : 1), bx = cx + i * w * .135 - bw / 2 + Math.sin(T * .5) * 6 * i;
    g.fillStyle = '#081019'; g.fillRect(bx, base - bh, bw, bh); g.fillRect(bx + bw * .25, base - bh - 18, bw * .5, 18);
    for (let r = 0; r < 6; r++) for (let c2 = 0; c2 < 2; c2++) { const on = hash(i * 31 + r * 7 + c2 * 3) < (o.acesas ?? .15); if (!on) continue; g.fillStyle = o.azul ? 'rgba(90,150,255,.9)' : 'rgba(255,200,110,.75)'; g.fillRect(bx + bw * (.2 + c2 * .38), base - bh + 12 + r * bh / 7, bw * .2, bh / 12); }
  }
  g.restore();
  D.archFrame(g, cx, base, w, h, { rings: 2, gap: 14, steps: 3, burst: false, lw: 2.6, sheen: .3 + .25 * Math.sin(T) });
  for (let i = -1; i <= 1; i++) gline(g, [[cx + i * (w - 56) / 3.2, base], [cx + i * (w - 56) / 3.2, base - h * (i ? .62 : .93)]], { w: 1.6 });
  gline(g, [[cx - w / 2 + 30, base - h * .36], [cx + w / 2 - 30, base - h * .36]], { w: 1.6 });
}
// faísca de quatro pontas que pisca
export function faiscas(g, T, pts, r = 20) { pts.forEach(([x, y], i) => { const k = Math.max(0, Math.sin(T * 5 + i * 2.1)); D.sparkle(g, x, y, r * k, { rot: T + i, alpha: k }); }); }
