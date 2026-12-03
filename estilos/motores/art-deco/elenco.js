// Art Deco · elenco: o dono (7 cabeças, corpo afunilado, planos facetados), a cliente e os agentes do meu-bot
// (azuis #1f6feb, ombros em zigurate, "mb" no peito, do tamanho de uma criança: 0,6 da altura do dono na mesma escala).
import { D, AZ } from './base.js';
const { C, TAU, clamp, lerp, mix, gline, airbrush, glow, toPath } = D;

export const ELENCO = { pele: '#eebd92', terno: '#c8553d', cabelo: '#1c140e', gravata: '#c9a24b', oculos: false, bigode: true };

// membro afunilado de p0 a p1
function membro(g, p0, p1, w0, w1, cor, rim = 1.5) {
  const dx = p1[0] - p0[0], dy = p1[1] - p0[1], L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
  const pts = [[p0[0] + nx * w0, p0[1] + ny * w0], [p1[0] + nx * w1, p1[1] + ny * w1], [p1[0] - nx * w1, p1[1] - ny * w1], [p0[0] - nx * w0, p0[1] - ny * w0]];
  airbrush(g, pts, { base: cor, dir: -2.3, rim });
}
function braco(g, ombro, lado, a1, a2, cores, o = {}) {
  const L1 = o.L1 ?? 118, L2 = o.L2 ?? 108;
  const cot = [ombro[0] + lado * Math.sin(a1) * L1, ombro[1] + Math.cos(a1) * L1];
  const mao = [cot[0] + lado * Math.sin(a1 + a2) * L2, cot[1] + Math.cos(a1 + a2) * L2];
  membro(g, ombro, cot, 24, 19, cores.manga); membro(g, cot, mao, 19, 14, cores.manga);
  g.beginPath(); g.arc(cot[0], cot[1], 19, 0, TAU); g.fillStyle = mix(cores.manga, '#000000', .12); g.fill();
  gline(g, [[mao[0] - 15, mao[1] - 6], [mao[0] + 15, mao[1] - 6]], { w: 3 });
  g.beginPath(); g.arc(mao[0], mao[1] + 8, o.mao ?? 17, 0, TAU); g.fillStyle = cores.luva; g.fill(); g.strokeStyle = 'rgba(80,50,20,.6)'; g.lineWidth = 1.4; g.stroke();
  return mao;
}
// rosto: cabeça oval alongada com plano de sombra, olhos amendoados, nariz de um traço
function cabeca(g, o, cr) {
  const { virar = 0, olho = 1, sobr = 0, boca = 0, olhar = [0, 0], feliz = false, bocaO = 0, costas = false, chapeu = false } = o;
  const p = new Path2D(); p.moveTo(-42, -10); p.bezierCurveTo(-42, -66, 42, -66, 42, -10); p.bezierCurveTo(42, 30, 20, 58, 0, 58); p.bezierCurveTo(-20, 58, -42, 30, -42, -10); p.closePath();
  for (const sg of [-1, 1]) { g.beginPath(); g.ellipse(sg * 43, 0, 7, 12, 0, 0, TAU); g.fillStyle = mix(cr.pele, '#000000', .18); g.fill(); }
  airbrush(g, p, { base: cr.pele, dark: mix(cr.pele, '#5a2a14', .5), light: mix(cr.pele, '#ffffff', .45), dir: -2.3, bbox: [-42, -62, 42, 58], rim: 1.6 });
  if (!costas) {
    g.save(); g.clip(p); g.fillStyle = 'rgba(120,55,25,.2)'; g.beginPath(); g.moveTo(10 + virar * 12, -70); g.lineTo(50, -70); g.lineTo(50, 70); g.lineTo(2 + virar * 8, 70); g.lineTo(16 + virar * 12, 8); g.closePath(); g.fill(); g.restore();
  }
  // cabelo assentado com um fio de brilho
  const h = new Path2D();
  if (costas) { h.moveTo(-44, 6); h.bezierCurveTo(-48, -72, 48, -72, 44, 6); h.bezierCurveTo(30, 34, -30, 34, -44, 6); }
  else { h.moveTo(-44, -8); h.bezierCurveTo(-48, -74, 48, -74, 44, -8); h.lineTo(36, -30); h.bezierCurveTo(20, -44, -6, -46, -20, -32); h.lineTo(-36, -24); h.closePath(); }
  airbrush(g, h, { base: cr.cabelo, dark: '#000000', light: mix(cr.cabelo, '#ffffff', .3), dir: -2.3, bbox: [-46, -70, 46, 0] });
  g.save(); g.strokeStyle = 'rgba(243,217,139,.75)'; g.lineWidth = 2; g.beginPath(); g.arc(0, -8, 50, -2.3, -1.25); g.stroke(); g.restore();
  if (chapeu) {
    const aba = new Path2D(); aba.ellipse(0, -36, 74, 14, 0, 0, TAU);
    const copa = [[-44, -38], [-38, -92], [-12, -100], [12, -100], [38, -92], [44, -38]];
    airbrush(g, copa, { base: '#2a2118', dark: '#070504', light: '#6a5434', dir: -2.3, rim: 1.4 });
    g.fillStyle = C.gold1; g.fillRect(-43, -52, 86, 10);
    airbrush(g, aba, { base: '#2a2118', dark: '#070504', light: '#6a5434', dir: -1.6, bbox: [-74, -50, 74, -22], rim: 1.4 });
  }
  if (costas) return;
  const fx = virar * 10;
  g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
  for (const sg of [-1, 1]) {
    const ex = fx + sg * 17, ey = -4;
    if (feliz || olho < .2) { g.strokeStyle = '#1a0f08'; g.lineWidth = 3; g.beginPath(); if (feliz) g.arc(ex, ey + 4, 9, Math.PI * 1.1, Math.PI * 1.9); else { g.moveTo(ex - 9, ey); g.quadraticCurveTo(ex, ey + 5, ex + 9, ey); } g.stroke(); }
    else {
      g.beginPath(); g.moveTo(ex - 10, ey); g.quadraticCurveTo(ex, ey - 9 * olho, ex + 10, ey); g.quadraticCurveTo(ex, ey + 7 * olho, ex - 10, ey); g.fillStyle = '#fbf6ea'; g.fill();
      g.save(); g.clip(); g.beginPath(); g.arc(ex + olhar[0] * 5, ey + olhar[1] * 3, 4.6, 0, TAU); g.fillStyle = '#1a0f08'; g.fill(); g.restore();
      g.strokeStyle = '#1a0f08'; g.lineWidth = 2.2; g.beginPath(); g.moveTo(ex - 11, ey); g.quadraticCurveTo(ex, ey - 9 * olho, ex + 11, ey); g.stroke();
    }
    g.strokeStyle = cr.cabelo; g.lineWidth = 4; g.beginPath(); g.moveTo(ex + sg * 11, ey - 15 + sobr * 5); g.lineTo(ex - sg * 9, ey - 19 - sobr * 6); g.stroke();
    if (cr.oculos) { g.strokeStyle = C.gold2; g.lineWidth = 2.4; g.beginPath(); g.arc(ex, ey, 14, 0, TAU); g.stroke(); }
  }
  if (cr.oculos) { g.strokeStyle = C.gold2; g.lineWidth = 2.4; g.beginPath(); g.moveTo(fx - 3, -4); g.lineTo(fx + 3, -4); g.stroke(); }
  g.strokeStyle = mix(cr.pele, '#5a2a14', .7); g.lineWidth = 2.6; g.beginPath(); g.moveTo(fx + 2, -2); g.lineTo(fx + 6 + virar * 3, 17); g.lineTo(fx - 3, 19); g.stroke();
  if (cr.bigode) { g.strokeStyle = cr.cabelo; g.lineWidth = 4; g.beginPath(); g.moveTo(fx - 14, 30); g.quadraticCurveTo(fx, 22, fx + 14, 30); g.stroke(); }
  const my = cr.bigode ? 40 : 36;
  if (bocaO > 0) { g.beginPath(); g.ellipse(fx, my + 2, 6 * bocaO + 2, 8 * bocaO + 1, 0, 0, TAU); g.fillStyle = '#3a1410'; g.fill(); }
  else { g.strokeStyle = '#5a1f18'; g.lineWidth = 3; g.beginPath(); g.moveTo(fx - 11, my - boca * 2); g.quadraticCurveTo(fx, my + boca * 10, fx + 11, my - boca * 2); g.stroke(); }
  g.restore();
}
// O dono. pose: 'sentado' (x, y = centro da cintura) | 'pe' | 'costas' (x, y = pés). s = 1 → 700 px de altura em pé.
// o: bE, bD = [ângulo do ombro, do cotovelo] (0 = braço caído, + abre para fora), cab (inclinação), virar, olho, sobr, boca, bocaO, olhar, feliz, suor, chapeu, passo, cores
export function dono(g, x, y, s, o = {}) {
  const cr = { ...ELENCO, ...(o.cores || {}) }, pose = o.pose || 'sentado', costas = pose === 'costas';
  const cores = { manga: '#f2e8d5', luva: cr.pele };
  g.save(); g.translate(x, y); g.scale(s, s);
  if (pose !== 'sentado') {
    const ph = o.passo ?? 0;
    for (const sg of [-1, 1]) {
      const lift = Math.max(0, Math.sin(ph + (sg > 0 ? 0 : Math.PI))) * 26, sw = Math.cos(ph + (sg > 0 ? 0 : Math.PI)) * 10;
      membro(g, [sg * 26, -335], [sg * 28 + sw, -14 - lift], 30, 17, '#241b12', 1.2);
      g.beginPath(); g.ellipse(sg * 30 + sw, -8 - lift, 26, 11, 0, 0, TAU); g.fillStyle = '#0d0906'; g.fill(); g.strokeStyle = C.gold1; g.lineWidth = 1.4; g.stroke();
    }
    g.translate(0, -330 - Math.abs(Math.sin(ph)) * 6);
  }
  const bE = o.bE || [.12, .1], bD = o.bD || [.12, .1], atras = o.bracosAtras;
  if (atras) { braco(g, [-88, -236], -1, bE[0], bE[1], cores); braco(g, [88, -236], 1, bD[0], bD[1], cores); }
  const torso = [[-54, 6], [-98, -232], [-72, -264], [72, -264], [98, -232], [54, 6]];
  airbrush(g, torso, { base: cr.terno, dir: -2.3, rim: 2 });
  g.save(); g.clip(toPath(torso, true)); g.fillStyle = 'rgba(0,0,0,.2)'; g.fillRect(4, -270, 120, 290); g.restore();
  if (!costas) {
    g.fillStyle = '#f6efe0'; g.beginPath(); g.moveTo(-30, -264); g.lineTo(30, -264); g.lineTo(0, -150); g.closePath(); g.fill();
    g.fillStyle = cr.gravata; g.beginPath(); g.moveTo(0, -256); g.lineTo(12, -232); g.lineTo(0, -156); g.lineTo(-12, -232); g.closePath(); g.fill();
    gline(g, [[-30, -264], [0, -150], [30, -264]], { w: 1.8 });
    for (const yy of [-112, -72, -32]) { g.beginPath(); g.arc(0, yy, 5, 0, TAU); g.fillStyle = C.gold2; g.fill(); }
  } else gline(g, [[0, -258], [0, 0]], { w: 1.6 });
  gline(g, [...torso, torso[0]], { w: 1.6 });
  airbrush(g, [[-17, -262], [17, -262], [14, -304], [-14, -304]], { base: mix(cr.pele, '#5a2a14', .3), dir: -2.3 });
  g.save(); g.translate(0, -352); g.rotate(o.cab || 0); cabeca(g, { ...o, costas }, cr); g.restore();
  if (o.suor && !costas) for (let i = 0; i < 3; i++) {
    const k = ((o.suor + i * .37) % 1), sx = (i - 1) * 62 + (i === 1 ? 70 : 0), sy = -420 + k * 60;
    g.save(); g.globalAlpha = 1 - k; g.fillStyle = '#dff0ff'; g.beginPath(); g.moveTo(sx, sy - 12); g.quadraticCurveTo(sx + 8, sy + 4, sx, sy + 8); g.quadraticCurveTo(sx - 8, sy + 4, sx, sy - 12); g.fill(); g.restore();
  }
  let mE = null, mD = null;
  if (!atras) { mE = braco(g, [-88, -236], -1, bE[0], bE[1], cores); mD = braco(g, [88, -236], 1, bD[0], bD[1], cores); }
  g.restore();
  return { mE, mD };
}

// A cliente: chapéu cloche, casaco reto marfim com gola, braços cruzados, um pé batendo. (x, y) = pés; s = 1 → ~690 px
export function cliente(g, x, y, s, o = {}) {
  const { bate = 0, virar = 0, sobr = -1, pulso = 0 } = o, pele = '#f0c8a4';
  g.save(); g.translate(x, y); g.scale(s, s);
  for (const sg of [-1, 1]) {
    const up = sg > 0 ? Math.max(0, Math.sin(bate)) * 14 : 0;
    membro(g, [sg * 22, -90], [sg * 24, -18], 13, 9, pele, 1);
    g.save(); g.translate(sg * 24, -8); g.rotate(sg > 0 ? -up * .03 : 0); g.beginPath(); g.ellipse(sg * 6, -up * .4, 24, 9, 0, 0, TAU); g.fillStyle = '#1a120c'; g.fill(); g.strokeStyle = C.gold1; g.lineWidth = 1.3; g.stroke(); g.restore();
  }
  const casaco = [[-86, -78], [-70, -560], [-46, -590], [46, -590], [70, -560], [86, -78]];
  airbrush(g, casaco, { base: '#efe4cf', dark: '#8f7c58', light: '#ffffff', dir: -2.3, rim: 2 });
  g.save(); g.clip(toPath(casaco, true)); g.fillStyle = 'rgba(60,40,10,.2)'; g.fillRect(4, -600, 120, 540); g.restore();
  gline(g, [...casaco, casaco[0]], { w: 1.8 }); gline(g, [[0, -520], [0, -78]], { w: 1.4 });
  for (const yy of [-440, -380, -320]) { g.beginPath(); g.arc(-14, yy, 6, 0, TAU); g.fillStyle = C.gold1; g.fill(); }
  const gola = [[-58, -596], [58, -596], [34, -520], [0, -548], [-34, -520]];
  airbrush(g, gola, { base: '#2b2130', dark: '#0d0810', light: '#6d5878', dir: -2.3, rim: 1.4 });
  // braços cruzados
  const cores = { manga: '#efe4cf', luva: '#2b2130' };
  membro(g, [-72, -550], [-70, -440], 22, 18, cores.manga); membro(g, [72, -550], [70, -440], 22, 18, cores.manga);
  membro(g, [-70, -440], [34, -468 - pulso * 30], 18, 14, cores.manga); membro(g, [70, -440], [-30, -430], 18, 14, cores.manga);
  g.beginPath(); g.arc(40, -470 - pulso * 30, 15, 0, TAU); g.fillStyle = cores.luva; g.fill(); g.beginPath(); g.arc(-36, -430, 15, 0, TAU); g.fill();
  gline(g, [[18, -480 - pulso * 26], [26, -452 - pulso * 26]], { w: 5 });
  airbrush(g, [[-13, -590], [13, -590], [11, -622], [-11, -622]], { base: mix(pele, '#5a2a14', .3) });
  g.translate(0, -664);
  const p = new Path2D(); p.moveTo(-38, -8); p.bezierCurveTo(-38, -58, 38, -58, 38, -8); p.bezierCurveTo(38, 26, 18, 50, 0, 50); p.bezierCurveTo(-18, 50, -38, 26, -38, -8); p.closePath();
  airbrush(g, p, { base: pele, dark: mix(pele, '#5a2a14', .5), light: '#fff3e4', dir: -2.3, bbox: [-38, -56, 38, 50], rim: 1.4 });
  for (const sg of [-1, 1]) { g.beginPath(); g.moveTo(sg * 39, -12); g.lineTo(sg * 44, 22); g.lineTo(sg * 26, 12); g.closePath(); g.fillStyle = '#20140c'; g.fill(); }
  const fx = virar * 9; g.save(); g.lineCap = 'round';
  for (const sg of [-1, 1]) {
    const ex = fx + sg * 15, ey = 0;
    g.beginPath(); g.moveTo(ex - 9, ey); g.quadraticCurveTo(ex, ey - 6, ex + 9, ey); g.quadraticCurveTo(ex, ey + 5, ex - 9, ey); g.fillStyle = '#fbf6ea'; g.fill();
    g.beginPath(); g.arc(ex + virar * 4, ey, 3.8, 0, TAU); g.fillStyle = '#1a0f08'; g.fill();
    g.strokeStyle = '#1a0f08'; g.lineWidth = 2.4; g.beginPath(); g.moveTo(ex - 10, ey); g.quadraticCurveTo(ex, ey - 7, ex + 10, ey); g.stroke();
    g.lineWidth = 3; g.beginPath(); g.moveTo(ex + sg * 10, ey - 13 + sobr * 4); g.lineTo(ex - sg * 8, ey - 13 - sobr * 5); g.stroke();
  }
  g.strokeStyle = '#a0603c'; g.lineWidth = 2.2; g.beginPath(); g.moveTo(fx + 1, 2); g.lineTo(fx + 4, 16); g.lineTo(fx - 2, 17); g.stroke();
  g.strokeStyle = '#8e1b2e'; g.lineWidth = 4; g.beginPath(); g.moveTo(fx - 8, 32); g.quadraticCurveTo(fx, 28, fx + 8, 32); g.stroke(); g.restore();
  const cl = new Path2D(); cl.moveTo(-46, -16); cl.bezierCurveTo(-50, -84, 50, -84, 46, -16); cl.lineTo(30, -24); cl.bezierCurveTo(10, -32, -10, -32, -30, -24); cl.closePath();
  airbrush(g, cl, { base: '#2b2130', dark: '#0d0810', light: '#7a6488', dir: -2.3, bbox: [-48, -80, 48, -14], rim: 1.4 });
  gline(g, [[-44, -30], [-10, -40], [10, -40], [44, -30]], { w: 3 });
  g.restore();
}

// Agente do meu-bot. (x, y) = pés; s = 1 → 420 px (0,6 do dono na mesma escala).
// o: bE, bD, olhar [-1..1], feliz, passo (fase da marcha), pisca (lâmpada da antena 0..1), brilho, costas
export function agente(g, x, y, s, o = {}) {
  const { bE = [.2, .15], bD = [.2, .15], olhar = [0, 0], feliz = false, passo = null, pisca = 1, brilho = .5, incl = 0 } = o;
  g.save(); g.translate(x, y); g.scale(s, s);
  if (brilho) glow(g, 0, -220, 330, AZ, .3 * brilho);
  const ph = passo ?? 0, bob = passo == null ? 0 : Math.abs(Math.sin(ph)) * 10;
  for (const sg of [-1, 1]) {
    const lift = passo == null ? 0 : Math.max(0, Math.sin(ph + (sg > 0 ? 0 : Math.PI))) * 20;
    airbrush(g, [[sg * 30 - 13, -80], [sg * 30 + 13, -80], [sg * 30 + 11, -16 - lift], [sg * 30 - 11, -16 - lift]], { base: '#154aa6', dir: -2.3 });
    g.beginPath(); g.ellipse(sg * 32, -9 - lift, 25, 10, 0, 0, TAU); g.fillStyle = D.goldGrad(g, sg * 32 - 25, -20, sg * 32 + 25, 0, { sheen: .4 }); g.fill();
  }
  g.translate(0, -bob); g.rotate(incl);
  const maos = [];
  const arm = (lado, a) => {
    const om = [lado * 74, -196], cot = [om[0] + lado * Math.sin(a[0]) * 62, om[1] + Math.cos(a[0]) * 62], mao = [cot[0] + lado * Math.sin(a[0] + a[1]) * 58, cot[1] + Math.cos(a[0] + a[1]) * 58];
    membro(g, om, cot, 12, 10, '#1a5bd0', 1); membro(g, cot, mao, 10, 8, '#1a5bd0', 1);
    g.beginPath(); g.arc(mao[0], mao[1], 15, 0, TAU); g.fillStyle = '#f2e8d5'; g.fill(); g.strokeStyle = C.gold0; g.lineWidth = 1.4; g.stroke(); maos.push(mao);
  };
  arm(-1, bE); arm(1, bD);
  const corpo = [[-68, -72], [-78, -200], [-60, -200], [-60, -226], [-40, -226], [-40, -252], [40, -252], [40, -226], [60, -226], [60, -200], [78, -200], [68, -72]];
  airbrush(g, corpo, { base: AZ, dark: '#0c2f73', light: '#7db0ff', dir: -2.3, rim: 2 });
  g.save(); g.clip(toPath(corpo, true)); g.fillStyle = 'rgba(4,20,60,.25)'; g.fillRect(6, -260, 90, 200); g.restore();
  gline(g, [...corpo, corpo[0]], { w: 2 });
  gline(g, [[-50, -92], [0, -76], [50, -92]], { w: 2.4 });
  g.font = '700 66px Josefin'; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillStyle = '#ffffff'; g.fillText('mb', 0, -122);
  const cab = new Path2D(); cab.moveTo(-58, -262); cab.lineTo(-58, -330); cab.bezierCurveTo(-58, -424, 58, -424, 58, -330); cab.lineTo(58, -262); cab.closePath();
  airbrush(g, cab, { base: '#2f7cf2', dark: '#0f3a8a', light: '#a5c9ff', dir: -2.3, bbox: [-58, -400, 58, -262], rim: 2 });
  g.strokeStyle = C.gold1; g.lineWidth = 2; g.stroke(cab);
  const vis = new Path2D(); vis.roundRect(-45, -356, 90, 54, 22); g.fillStyle = '#081a3f'; g.fill(vis); g.strokeStyle = C.gold2; g.lineWidth = 1.6; g.stroke(vis);
  for (const sg of [-1, 1]) {
    const ex = sg * 20 + olhar[0] * 6, ey = -329 + olhar[1] * 4;
    if (feliz) { g.strokeStyle = '#ffffff'; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); g.arc(ex, ey + 6, 10, Math.PI * 1.12, Math.PI * 1.88); g.stroke(); }
    else { g.beginPath(); g.ellipse(ex, ey, 9, 12, 0, 0, TAU); g.fillStyle = '#ffffff'; g.fill(); }
  }
  gline(g, [[0, -398], [0, -436]], { w: 3 });
  g.beginPath(); g.arc(0, -444, 9, 0, TAU); g.fillStyle = pisca > .5 ? '#fffaf0' : C.gold1; g.fill(); if (pisca > .5) glow(g, 0, -444, 44, '#ffe6a3', .6);
  g.restore();
  return maos.map(([mx, my]) => [x + mx * s, y + (my - bob) * s]);
}
// agente visto de cima (para o caleidoscópio)
export function agenteTopo(g, x, y, s, rot = 0, abre = 1) {
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s);
  for (const sg of [-1, 1]) { membro(g, [sg * 50, 0], [sg * (58 + 62 * abre), -30 * abre], 12, 9, '#1a5bd0', 1); g.beginPath(); g.arc(sg * (58 + 62 * abre), -30 * abre, 14, 0, TAU); g.fillStyle = '#f2e8d5'; g.fill(); }
  const b = new Path2D(); b.ellipse(0, 0, 70, 52, 0, 0, TAU);
  airbrush(g, b, { base: AZ, dark: '#0c2f73', light: '#7db0ff', dir: -2.3, bbox: [-70, -52, 70, 52], rim: 2 }); g.strokeStyle = C.gold1; g.lineWidth = 2; g.stroke(b);
  const h = new Path2D(); h.arc(0, -4, 40, 0, TAU);
  airbrush(g, h, { base: '#2f7cf2', dark: '#0f3a8a', light: '#b5d3ff', dir: -2.3, bbox: [-40, -44, 40, 36], rim: 1.5 }); g.strokeStyle = C.gold2; g.lineWidth = 1.6; g.stroke(h);
  g.beginPath(); g.arc(0, -4, 9, 0, TAU); g.fillStyle = '#fffaf0'; g.fill();
  g.restore();
}
// mão de luva marfim apontando para cima; (x, y) = ponta do dedo
export function mao(g, x, y, s = 1, cor = '#f2e8d5') {
  g.save(); g.translate(x, y); g.scale(s, s);
  const p = new Path2D(); p.moveTo(-17, 8); p.quadraticCurveTo(0, -14, 17, 8); p.lineTo(19, 110); p.lineTo(64, 100); p.quadraticCurveTo(90, 110, 90, 150); p.lineTo(86, 260); p.lineTo(-58, 260); p.lineTo(-60, 170); p.quadraticCurveTo(-58, 130, -19, 120); p.closePath();
  airbrush(g, p, { base: cor, dark: mix(cor, '#5a4520', .5), light: '#ffffff', dir: -2.3, bbox: [-60, -10, 90, 260], rim: 2 });
  g.strokeStyle = C.gold0; g.lineWidth = 2; g.stroke(p);
  airbrush(g, [[-74, 250], [100, 250], [112, 520], [-86, 520]], { base: '#f2e8d5', dark: '#9c8a64', dir: -2.3 });
  gline(g, [[-74, 262], [100, 262]], { w: 4 });
  g.restore();
}
