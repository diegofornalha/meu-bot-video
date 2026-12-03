import { P } from './perfil.js';
// Personagens 2D próprios (cabeça de feijão, membros de palito, contorno ameixa), desenhados em Canvas2D.
// Espaço de desenho 600 x 1000, sola dos pés em y = 975 (mesma convenção do toon.ts da skill cartoon-3d-short).
export const INK = '#241726';
// Sombra de contato pintada no próprio desenho: só fora da cena 3D (cartão final). Na cena, a sombra é projetada de verdade (main.js).
export const SOMBRA = { pintada: true };
const rad = d => d * Math.PI / 180;

function superEll(cx, cy, rx, ry, nTop = 2.0, nBot = 2.4, k = 64) {
  const pts = [];
  for (let i = 0; i < k; i++) {
    const a = i / k * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), n = s < 0 ? nTop : nBot;
    // queixo um pouco mais estreito
    const taper = s > 0 ? 1 - 0.10 * s * s : 1;
    pts.push([cx + rx * taper * Math.sign(c) * Math.pow(Math.abs(c), 2 / n), cy + ry * Math.sign(s) * Math.pow(Math.abs(s), 2 / n)]);
  }
  return pts;
}
function path(g, pts) { g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); }
function fillInk(g, pts, fill, w = 12) { path(g, pts); if (fill) { g.fillStyle = fill; g.fill(); } if (w) { g.lineWidth = w; g.strokeStyle = INK; g.lineJoin = 'round'; g.stroke(); } }
function ell(g, cx, cy, rx, ry, fill, w = 12, rot = 0) { g.beginPath(); g.ellipse(cx, cy, rx, ry, rot, 0, Math.PI * 2); if (fill) { g.fillStyle = fill; g.fill(); } if (w) { g.lineWidth = w; g.strokeStyle = INK; g.stroke(); } }
function limb(g, pts, color, w) {
  g.lineCap = 'round'; g.lineJoin = 'round';
  g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]));
  g.strokeStyle = INK; g.lineWidth = w + 20; g.stroke();
  g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]));
  g.strokeStyle = color; g.lineWidth = w; g.stroke();
}
function stroke(g, pts, w, c = INK) { g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.strokeStyle = c; g.lineWidth = w; g.stroke(); }
function arc(g, cx, cy, rx, ry, a0, a1, w, c = INK) { const p = []; for (let i = 0; i <= 20; i++) { const a = rad(a0 + (a1 - a0) * i / 20); p.push([cx + rx * Math.cos(a), cy + ry * Math.sin(a)]); } stroke(g, p, w, c); }
function shadeGrad(g, x0, y0, x1, y1, a, b) { const gr = g.createLinearGradient(x0, y0, x1, y1); gr.addColorStop(0, a); gr.addColorStop(0.55, a); gr.addColorStop(1, b); return gr; }
const mix = (a, b, t) => { const A = parseInt(a.slice(1), 16), B = parseInt(b.slice(1), 16); const ch = s => Math.round(((A >> s) & 255) * (1 - t) + ((B >> s) & 255) * t).toString(16).padStart(2, '0'); return `#${ch(16)}${ch(8)}${ch(0)}`; };
const dk = (c, k) => mix(c, '#2a2350', k);

// um braço: ombro → cotovelo → mão; ang = ângulo a partir da vertical para baixo (rad, + = para fora), bend = dobra do cotovelo
function arm(g, sx, sy, side, ang, bend, color, skin, L = 120) {
  const a1 = ang * side, ex = sx + Math.sin(a1) * L, ey = sy + Math.cos(a1) * L;
  const a2 = a1 + bend * side, hx = ex + Math.sin(a2) * L, hy = ey + Math.cos(a2) * L;
  limb(g, [[sx, sy], [ex, ey], [hx, hy]], color, 30);
  ell(g, hx, hy, 19, 19, skin, 9);
  return [hx, hy];
}

function face(g, cx, cy, e, blink, look = 0) {
  const ex = 40, ey = cy + 10, lx = look * 8;
  if (blink || e === 'sleep') {
    arc(g, cx - ex, ey, 18, 10, 20, 160, 9); arc(g, cx + ex, ey, 18, 10, 20, 160, 9);
  } else if (e === 'happy') {
    arc(g, cx - ex, ey + 6, 18, 16, 200, 340, 10); arc(g, cx + ex, ey + 6, 18, 16, 200, 340, 10);
  } else if (e === 'angry') {
    ell(g, cx - ex + lx, ey + 2, 11, 16, INK, 0); ell(g, cx + ex + lx, ey + 2, 11, 16, INK, 0);
    stroke(g, [[cx - ex - 24, ey - 36], [cx - ex + 18, ey - 22]], 11); stroke(g, [[cx + ex - 18, ey - 22], [cx + ex + 24, ey - 36]], 11);
  } else if (e === 'surprised') {
    ell(g, cx - ex + lx, ey, 15, 23, INK, 0); ell(g, cx + ex + lx, ey, 15, 23, INK, 0);
    arc(g, cx - ex, ey - 40, 18, 8, 200, 340, 7); arc(g, cx + ex, ey - 40, 18, 8, 200, 340, 7);
  } else {
    ell(g, cx - ex + lx, ey + (e === 'focus' ? 4 : 0), 11, 18, INK, 0); ell(g, cx + ex + lx, ey + (e === 'focus' ? 4 : 0), 11, 18, INK, 0);
    if (e === 'tired') { // pálpebras pesadas + olheiras
      stroke(g, [[cx - ex - 20, ey - 4], [cx - ex + 20, ey - 1]], 9); stroke(g, [[cx + ex - 20, ey - 1], [cx + ex + 20, ey - 4]], 9);
      arc(g, cx - ex, ey + 22, 14, 6, 20, 160, 5, '#b77f6a'); arc(g, cx + ex, ey + 22, 14, 6, 20, 160, 5, '#b77f6a');
    }
  }
  // nariz
  arc(g, cx + 4, cy + 40, 12, 9, -60, 110, 8);
  const my = cy + 78;
  if (e === 'happy') {
    g.beginPath(); g.moveTo(cx - 38, my - 6); g.quadraticCurveTo(cx, my + 50, cx + 38, my - 6); g.closePath();
    g.fillStyle = '#5a1e28'; g.fill(); g.lineWidth = 8; g.strokeStyle = INK; g.stroke();
    g.save(); g.clip(); ell(g, cx, my + 30, 22, 14, '#e86e78', 0); g.restore();
  } else if (e === 'surprised') ell(g, cx, my + 6, 14, 18, '#5a1e28', 8);
  else if (e === 'sleep') ell(g, cx, my + 2, 9, 8, '#5a1e28', 6);
  else if (e === 'angry') arc(g, cx, my + 16, 26, 16, 200, 340, 9);
  else if (e === 'tired') stroke(g, [[cx - 24, my + 4], [cx - 8, my - 2], [cx + 8, my + 4], [cx + 24, my - 1]], 8);
  else if (e === 'focus') stroke(g, [[cx - 18, my], [cx + 18, my]], 8);
  else arc(g, cx, my - 14, 26, 18, 30, 150, 8);
}

// Dono da loja. p = {e, blink, armL, armR, bendL, bendR, walk, bob, lean, phone, look, sleepTilt}
export function drawOwner(g, p, D = P.dono) {
  const skin = D.pele, shirt = D.camisa, apron = D.avental, pants = D.calca, hair = D.cabelo;
  g.clearRect(0, 0, 600, 1000);
  g.save();
  // sombra de contato
  if (SOMBRA.pintada) { g.fillStyle = 'rgba(30,20,40,.32)'; g.beginPath(); g.ellipse(300, 975, 150, 18, 0, 0, Math.PI * 2); g.fill(); }
  const bob = (p.bob || 0) * 1000, lean = rad(p.lean || 0);
  g.translate(300, 975); g.rotate(lean); g.translate(-300, -975 + bob);
  // pernas
  const w = p.walk || 0, st = Math.sin(w) * 40;
  limb(g, [[262, 690], [262 + st, 950]], pants, 34); limb(g, [[338, 690], [338 - st, 950]], pants, 34);
  ell(g, 252 + st, 958, 36, 18, INK, 0); ell(g, 348 - st, 958, 36, 18, INK, 0);
  // tronco
  const torso = superEll(300, 560, 128, 160, 2.2, 2.6);
  fillInk(g, torso, shadeGrad(g, 220, 420, 400, 720, shirt, dk(shirt, .35)), 0);
  g.save(); path(g, torso); g.clip();
  if (D.terno) { // camisa branca em V + gravata + lapelas
    g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(250, 400); g.lineTo(350, 400); g.lineTo(300, 560); g.closePath(); g.fill();
    g.fillStyle = D.gravata || '#c0353a'; g.beginPath(); g.moveTo(288, 420); g.lineTo(312, 420); g.lineTo(320, 530); g.lineTo(300, 560); g.lineTo(280, 530); g.closePath(); g.fill();
    g.lineWidth = 7; g.strokeStyle = INK; g.stroke();
    g.beginPath(); g.moveTo(250, 400); g.lineTo(300, 560); g.lineTo(350, 400); g.stroke();
    g.fillStyle = dk(shirt, .25); g.beginPath(); g.arc(300, 610, 9, 0, 7); g.arc(300, 660, 9, 0, 7); g.fill();
  } else {
  g.fillStyle = shadeGrad(g, 220, 520, 420, 720, apron, dk(apron, .3)); g.fillRect(180, 505, 240, 300);
  g.fillStyle = dk(apron, .2); g.fillRect(250, 600, 100, 60); g.lineWidth = 7; g.strokeStyle = INK; g.strokeRect(250, 600, 100, 60);
  stroke(g, [[205, 505], [395, 505]], 7);
  }
  g.restore();
  fillInk(g, torso, null, 12);
  // braços
  const hl = arm(g, 196, 455, -1, p.armL ?? 0.25, p.bendL ?? 0.15, shirt, skin);
  const hr = arm(g, 404, 455, 1, p.armR ?? 0.25, p.bendR ?? 0.15, shirt, skin);
  if (p.phone) { // celular na mão direita
    g.save(); g.translate(hr[0] - 6, hr[1] - 40); g.rotate(-0.15);
    g.fillStyle = '#1b2430'; g.beginPath(); g.roundRect(-34, -58, 68, 116, 12); g.fill(); g.lineWidth = 8; g.strokeStyle = INK; g.stroke();
    g.fillStyle = p.phoneGlow ? '#bfe8cf' : '#9fb7cf'; g.beginPath(); g.roundRect(-25, -48, 50, 90, 6); g.fill();
    g.restore(); ell(g, hr[0], hr[1], 19, 19, skin, 9);
  }
  // cabeça
  g.save();
  if (p.sleepTilt) { g.translate(300, 420); g.rotate(p.sleepTilt); g.translate(-300, -420); }
  if (D.estilo === 'longo') { // cabelo comprido por trás da cabeça
    g.beginPath(); g.moveTo(140, 230); g.quadraticCurveTo(120, 470, 190, 500); g.lineTo(410, 500); g.quadraticCurveTo(480, 470, 460, 230); g.quadraticCurveTo(300, 80, 140, 230); g.closePath();
    g.fillStyle = hair; g.fill(); g.lineWidth = 12; g.strokeStyle = INK; g.stroke();
  }
  ell(g, 152, 300, 22, 32, skin, 10); ell(g, 448, 300, 22, 32, skin, 10);
  const head = superEll(300, 275, 150, 140, 1.85, 2.3);
  fillInk(g, head, shadeGrad(g, 220, 180, 420, 400, skin, mix(skin, '#c98a7a', .45)), 0);
  g.save(); path(g, head); g.clip();
  g.fillStyle = hair; g.beginPath(); g.moveTo(130, 120); g.lineTo(470, 120); g.lineTo(470, 232);
  if (D.estilo === 'longo') { g.lineTo(460, 300); g.quadraticCurveTo(420, 200, 330, 215); g.quadraticCurveTo(250, 190, 170, 240); g.lineTo(140, 300); }
  else { g.quadraticCurveTo(420, 190, 360, 205); g.quadraticCurveTo(300, 175, 240, 212); g.quadraticCurveTo(180, 192, 130, 240); }
  g.closePath(); g.fill();
  g.restore();
  fillInk(g, head, null, 12);
  face(g, 300, 275, p.e || 'neutral', p.blink, p.look);
  if (D.oculos) { g.lineWidth = 8; g.strokeStyle = INK; g.beginPath(); g.ellipse(260, 286, 34, 28, 0, 0, 7); g.moveTo(374, 286); g.ellipse(340, 286, 34, 28, 0, 0, 7); g.moveTo(294, 282); g.lineTo(306, 282); g.stroke(); }
  if (D.estilo === 'bone') { // boné
    g.beginPath(); g.moveTo(152, 215); g.quadraticCurveTo(300, 40, 448, 215); g.closePath(); g.fillStyle = D.bone; g.fill(); g.lineWidth = 12; g.strokeStyle = INK; g.stroke();
    g.beginPath(); g.ellipse(250, 218, 150, 26, -0.05, 0, Math.PI * 2); g.fillStyle = D.bone; g.fill(); g.stroke();
  }
  // bigode
  if (D.bigode) g.fillStyle = hair; else g.fillStyle = 'rgba(0,0,0,0)'; g.beginPath(); g.ellipse(282, 340, 30, 11, 0.15, 0, Math.PI * 2); g.ellipse(318, 340, 30, 11, -0.15, 0, Math.PI * 2); g.fill();
  if (p.sweat) { // gota de suor
    g.fillStyle = '#9fd3f2'; g.beginPath(); g.moveTo(430, 180); g.quadraticCurveTo(452, 222, 440, 236); g.quadraticCurveTo(420, 240, 420, 222); g.closePath(); g.fill(); g.lineWidth = 6; g.strokeStyle = INK; g.stroke();
  }
  g.restore();
  g.restore();
}

// Agente: feijão azul do ícone (#1f6feb), visor branco, antena com luz verde, "mb" na barriga.
export function drawAgent(g, p) {
  const body = '#1f6feb', skin = '#ffffff';
  g.clearRect(0, 0, 600, 1000);
  g.save();
  const air = Math.max(0, p.hop || 0) * 1000;
  if (SOMBRA.pintada) { g.fillStyle = `rgba(30,20,40,${.3 * (1 - Math.min(1, air / 300))})`; g.beginPath(); g.ellipse(300, 975, 140 * (1 - air / 900), 16, 0, 0, Math.PI * 2); g.fill(); }
  g.translate(300, 975); g.rotate(rad(p.lean || 0)); g.scale(1 + (p.squash || 0), 1 - (p.squash || 0)); g.translate(-300, -975 - air + (p.bob || 0) * 1000);
  const w = p.walk || 0, st = Math.sin(w) * 34;
  limb(g, [[250, 840], [250 + st, 950]], '#173f8f', 30); limb(g, [[350, 840], [350 - st, 950]], '#173f8f', 30);
  ell(g, 242 + st, 958, 34, 17, INK, 0); ell(g, 358 - st, 958, 34, 17, INK, 0);
  // antena
  stroke(g, [[300, 420], [300 + (p.ant || 0) * 30, 330]], 22); stroke(g, [[300, 420], [300 + (p.ant || 0) * 30, 330]], 9, '#8db4f5');
  ell(g, 300 + (p.ant || 0) * 30, 318, 30, 30, p.glow ? '#5df08f' : '#2bd47a', 10);
  if (p.glow) { g.fillStyle = 'rgba(93,240,143,.35)'; g.beginPath(); g.arc(300 + (p.ant || 0) * 30, 318, 60, 0, Math.PI * 2); g.fill(); }
  // corpo
  const b = superEll(300, 640, 200, 245, 1.9, 2.6);
  fillInk(g, b, shadeGrad(g, 200, 420, 430, 880, body, '#1546a8'), 0);
  fillInk(g, b, null, 13);
  // visor
  g.fillStyle = skin; g.beginPath(); g.roundRect(170, 470, 260, 170, 80); g.fill(); g.lineWidth = 10; g.strokeStyle = INK; g.stroke();
  const e = p.e || 'happy', lx = (p.look || 0) * 10;
  if (p.blink) { arc(g, 252, 548, 20, 8, 20, 160, 9); arc(g, 348, 548, 20, 8, 20, 160, 9); }
  else if (e === 'happy') { arc(g, 252, 556, 20, 18, 200, 340, 11); arc(g, 348, 556, 20, 18, 200, 340, 11); }
  else { ell(g, 252 + lx, 545, 13, 21, INK, 0); ell(g, 348 + lx, 545, 13, 21, INK, 0); }
  if (e === 'happy' || e === 'focus') arc(g, 300, 586, 30, 20, 20, 160, 9); else ell(g, 300, 600, 12, 14, '#5a1e28', 7);
  // "mb"
  g.fillStyle = '#ffffff'; g.font = '800 92px Inter'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('mb', 300, 752);
  // braços
  arm(g, 112, 660, -1, p.armL ?? 0.35, p.bendL ?? 0.2, body, skin, 95);
  arm(g, 488, 660, 1, p.armR ?? 0.35, p.bendR ?? 0.2, body, skin, 95);
  g.restore();
}
