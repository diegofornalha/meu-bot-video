// Art Deco · planos da DOR (o dono soterrado). Cada plano: fn(g, u, d, T, R) — u = tempo dentro do plano, d = duração,
// T = tempo do filme, R = roteiro já com padrões. Desenha o quadro inteiro (1080×1920) e é função pura do tempo.
import { D, Ty, W, H, CX, AZ, q, texto, linhas, cabe, cartao, placa, lampada, acende, titulo, fundoK, fundoA, fundoP, fundoI, fundoE, fundoN, piso, mesa, tubo, envelope, folha, janela, faiscas } from './base.js';
import { dono, cliente } from './elenco.js';
const { C, TAU, clamp, lerp, seg, ss, eio, eo, ei, back, mix, gline, airbrush, sunburst, glow, hash, toPath } = D;
export const TINTA = '#1c130a';

// ---------- cenários compartilhados ----------
// o escritório no alto da torre: parede esmeralda, janela-arco para a cidade, dois tubos pneumáticos, mesa de laca
export function sala(g, T, o = {}) {
  fundoE(g, T, { cy: 520 });
  piso(g, 1400, T);
  janela(g, CX, 1190, 540, 740, T, { acesas: o.acesas ?? .12, azul: o.azul });
  tubo(g, 250, 720, 1, T); tubo(g, 830, 720, -1, T);
}
// a torre em degraus vista de baixo, à noite. acesas 0..1 = quanto das janelas está aceso em azul; uma = a janela âmbar do dono
export function torre(g, T, o = {}) {
  const { acesas = 0, uma = true } = o;
  g.beginPath(); g.arc(CX, 500, 190, 0, TAU); g.fillStyle = '#f2e8d5'; g.fill(); glow(g, CX, 500, 620, '#f2e8d5', .3);
  for (let i = 1; i <= 3; i++) gline(g, D.arcPts(CX, 500, 190 + i * 46 + Math.sin(T * 1.5 + i) * 6, 0, TAU, 72), { w: 1.4, alpha: .5 - i * .1 });
  const jan = (x, y, w, h, id) => {
    const on = hash(id * 1.37) < acesas;
    if (on) { const k = .65 + .35 * Math.sin(T * 5 + id); g.fillStyle = `rgba(${90 + 70 * k | 0},${150 + 60 * k | 0},255,${.75 + .25 * k})`; }
    else g.fillStyle = 'rgba(3,8,16,.85)';
    g.fillRect(x, y, w, h);
  };
  for (let i = -3; i <= 3; i++) {
    if (!i) continue;
    const bw = 150, bh = 560 + hash(i * i * 3 + (i > 0 ? 1 : 5)) * 380 - Math.abs(i) * 30, bx = CX + i * 172 - bw / 2 + Math.sin(T * .4) * 5 * i;
    airbrush(g, [[bx, H + 60], [bx, H - bh], [bx + 30, H - bh], [bx + 30, H - bh - 40], [bx + bw - 30, H - bh - 40], [bx + bw - 30, H - bh], [bx + bw, H - bh], [bx + bw, H + 60]], { base: '#0d1b2e', dark: '#040810', light: '#2a4666', dir: -2.3, rim: 1.2 });
    for (let r = 0; r < 12; r++) for (let c2 = 0; c2 < 3; c2++) jan(bx + 24 + c2 * 40, H - bh + 30 + r * 62, 22, 36, i * 100 + r * 7 + c2);
  }
  const tiers = [[540, H + 60, 1320], [410, 1320, 960], [290, 960, 690], [176, 690, 520]];
  tiers.forEach(([w, y1, y0], k) => {
    const pts = [[CX - w / 2, y1], [CX - w / 2, y0], [CX + w / 2, y0], [CX + w / 2, y1]];
    airbrush(g, pts, { base: '#14263f', dark: '#050a14', light: '#44688e', dir: -2.3, rim: 1.6 });
    gline(g, [pts[0], pts[1], pts[2], pts[3]], { w: 2.2 });
    const cols = Math.round(w / 58), rows = Math.floor((y1 - y0 - 30) / 64), cw = w / cols;
    for (let c2 = 0; c2 < cols; c2++) for (let r = 0; r < rows; r++) {
      const x = CX - w / 2 + c2 * cw + cw * .28, y = y0 + 26 + r * 64;
      if (y > H) continue;
      if (uma && k === 1 && c2 === Math.floor(cols / 2) && r === 1) {
        const f = .8 + .2 * Math.sin(T * 9) * Math.sin(T * 3.1); g.fillStyle = `rgba(255,205,120,${f})`; g.fillRect(x - 3, y - 3, cw * .44 + 6, 44); glow(g, x + cw * .22, y + 20, 130, '#ffc86a', .5 * f);
      } else jan(x, y, cw * .44, 38, k * 1000 + c2 * 17 + r * 3);
    }
    gline(g, [[CX - w / 2 - 12, y0], [CX + w / 2 + 12, y0]], { w: 3.4, sheen: .3 + .3 * Math.sin(T * 1.2 + k) });
  });
  const sp = [[CX - 50, 520], [CX - 22, 440], [CX, 300], [CX + 22, 440], [CX + 50, 520]];
  airbrush(g, sp, { base: '#14263f', dark: '#050a14', light: '#44688e', dir: -2.3 }); gline(g, sp, { w: 2.2 });
  D.sparkle(g, CX, 296, 26 + 10 * Math.sin(T * 6), { rot: T });
}

// ---------- planos ----------
// 1. a placa do gancho: um ponto de ouro vira raiado, arco em degraus e a barra de título
export function abre(g, u, d, T, R) {
  const k = ss(seg(u, .3, .62));
  fundoA(g, T, { k, cy: 880, r0: 60 });
  const pt = eo(seg(u, 0, .4));
  glow(g, CX, 880, 120 + 620 * pt, '#ffcf7a', .5 * (1 - k * .5));
  D.sparkle(g, CX, 880, (30 + 150 * pt) * (1 - k), { rot: T * 2 });
  D.archFrame(g, CX, 1560, 800, 1240, { part: eio(seg(u, .12, .95)), rings: 3, gap: 20, glow: .5, burst: false, lw: 3 });
  const s = String(R.textos.gancho).toUpperCase(), size = cabe(g, s, 60, 640, 3, 'Limelight', 400), ls = linhas(g, s, size, 640, 'Limelight', 400);
  const p = seg(u, .4, .95), hh = 90 + ls.length * size * 1.25;
  placa(g, CX, 880, 780, hh, { p, brilho: lerp(.1, .9, seg(u, .8, 1.6)) });
  ls.forEach((ln, i) => Ty.goldText(g, ln, CX, 880 - (ls.length - 1) * size * .62 + i * size * 1.25 + size * .34, { size, sheen: lerp(-.2, 1.2, seg(u, .8, 1.7)), alpha: ss(seg(p, .7, 1)), track: 2 }));
  const pp = seg(u, .75, 1.25);
  Ty.titleBar(g, String(R.placas.porta).toUpperCase(), CX, 1250, { p: pp, size: 40, font: 'Josefin', track: 8, wings: true });
  faiscas(g, T, [[230, 600], [850, 600], [540, 470], [300, 1380], [780, 1380]], 26 * k);
}
// 2. o escritório: os tubos cospem recados sem parar em cima do dono
export function salaCheia(g, u, d, T, R) {
  sala(g, T);
  const tq = q(T), vira = Math.sin(tq * 7) > 0 ? 1 : -1;
  dono(g, CX, 1222, 1.2, { virar: vira * .8, olhar: [vira, -.6], sobr: 1, boca: -1, suor: T * 1.3, bE: vira < 0 ? [2.5, .5] : [1.2, 1.5], bD: vira > 0 ? [2.5, .5] : [1.2, 1.5], cores: R.elenco.voce });
  mesa(g, CX, 1205, 700, 330, T);
  const pousados = [];
  for (let i = 0; i < 46; i++) {
    const ti = i * .13 - 2.6, k = (u - ti) / .75; if (k < 0) continue;
    const lado = i % 2 ? 1 : -1, x1 = CX + (hash(i * 3.7) - .5) * 600, y1 = 1196 - (i % 9) * 5, x0 = lado < 0 ? 250 : 830;
    if (k >= 1) { pousados.push([x1, y1, (hash(i) - .5) * .8]); continue; }
    folha(g, lerp(x0, x1, k), lerp(730, y1, k * k), 118, 76, k * 5 * lado, { sombra: false });
  }
  pousados.forEach(([x, y, r]) => folha(g, x, y, 118, 76, r));
  glow(g, 250, 730, 120, '#ffcf7a', .25 + .2 * Math.sin(T * 17)); glow(g, 830, 730, 120, '#ffcf7a', .25 + .2 * Math.cos(T * 17));
}
// 3. a boca do tubo, de perto: as mensagens do WhatsApp se empilham
export function tuboMsgs(g, u, d, T, R) {
  fundoK(g, T, { cy: 560 });
  const msgs = R.textos.whatsapp;
  g.save(); g.strokeStyle = '#3a2a12'; g.lineWidth = 168; g.beginPath(); g.moveTo(CX, -80); g.lineTo(CX, 300); g.stroke();
  g.strokeStyle = D.goldGrad(g, CX - 80, 0, CX + 80, 0, { sheen: .3 + .15 * Math.sin(T * 2) }); g.lineWidth = 156; g.stroke(); g.restore();
  for (let yy = 40 + ((T * 260) % 120); yy < 300; yy += 120) gline(g, [[CX - 78, yy], [CX + 78, yy]], { w: 5 });
  const boca = [[CX - 100, 296], [CX + 100, 296], [CX + 100, 322], [CX + 130, 322], [CX + 130, 348], [CX + 160, 348], [CX + 160, 380], [CX - 160, 380], [CX - 160, 348], [CX - 130, 348], [CX - 130, 322], [CX - 100, 322]];
  g.save(); g.fillStyle = D.goldGrad(g, CX - 160, 296, CX + 160, 380, { sheen: .35 }); g.fill(toPath(boca, true)); g.restore(); gline(g, [...boca, boca[0]], { w: 2 });
  for (let i = 0; i < 7; i++) for (const sg of [-1, 1]) lampada(g, CX + sg * (215 + i * 44), 352 - i * 9, 10, Math.sin(T * 14 - i * 1.1) > .3 ? 1 : 0);
  placa(g, CX, 452, 340, 78, { p: seg(u, -.3, .2) }); Ty.goldText(g, 'WhatsApp', CX, 468, { size: 44, font: 'Josefin', weight: 700, track: 2 });
  for (let i = 0; i < 6; i++) {
    const ti = .05 + i * .25, k = seg(u, ti, ti + .28); if (k <= 0) continue;
    const e = back(k, 1.2), y = lerp(400, 600 + i * 136, e), sh = Math.exp(-Math.max(0, u - ti - .28) * 5), x = CX + (i % 2 ? 22 : -22) + Math.sin(T * 46 + i) * 7 * sh + Math.sin(T * 2.2 + i * 1.3) * 5;
    g.save(); g.translate(x, y); g.rotate((i % 2 ? .025 : -.025) + Math.sin(T * 40 + i) * .012 * sh); g.scale(lerp(.3, 1, e), lerp(.3, 1, e));
    cartao(g, 0, 0, 660, 118, { s: 12 });
    g.beginPath(); g.arc(-272, 0, 30, 0, TAU); g.fillStyle = mix(C.emerald, '#000000', .1); g.fill(); gline(g, D.arcPts(-272, 0, 30, 0, TAU, 30), { w: 2 });
    g.beginPath(); g.arc(-272, -8, 10, 0, TAU); g.fillStyle = C.ivory; g.fill(); g.beginPath(); g.arc(-272, 24, 19, Math.PI, TAU); g.fill();
    const m = String(msgs[i % msgs.length]);
    texto(g, m, -222, 14, { size: cabe(g, m, 40, 520, 1), align: 'left', cor: TINTA });
    g.restore();
  }
}
// 4. o mostrador: as mensagens sem resposta sobem até o número do roteiro
export function contador(g, u, d, T, R) {
  fundoA(g, T, { cy: 900, r0: 380 });
  const N = R.numeros.mensagens, v = eio(seg(u, .1, 1.25)), trem = Math.sin(T * 38) * .012 * seg(u, 1.2, 1.4);
  g.save(); g.translate(CX, 900); const z = 1 + .07 * u / d; g.scale(z, z); g.translate(-CX, -900);
  for (let i = 0; i < 11; i++) { const a = Math.PI + Math.PI * (i + .5) / 11; lampada(g, CX + Math.cos(a) * 425, 900 + Math.sin(a) * 425, 15, acende(u, .1 + (i + 1) * 1.15 / 11.5)); }
  Ty.dial(g, CX, 900, 340, v * .96 + trem, { labels: [0, .25, .5, .75, 1].map(f => String(Math.round(N * f))), lit: v, needleColor: '#d9634a' });
  placa(g, CX, 1195, 560, 420, { s: 22 });
  Ty.decoDigits(g, String(Math.round(N * v)), CX, 1235, 200, { sheen: lerp(-.2, 1.2, seg(u, 1.1, 1.7)) });
  texto(g, 'MENSAGENS SEM RESPOSTA', CX, 1340, { size: 37, weight: 700, cor: C.gold2, track: 4, sombra: true });
  g.restore();
}
// 5. a caixa de entrada do Gmail transborda
export function caixa(g, u, d, T, R) {
  fundoI(g, T, { cy: 1000 });
  const subs = R.textos.emails, N = R.numeros.emails;
  for (let i = 0; i < 70; i++) {
    const ti = -1.2 + i * .045, k = (u - ti) / .5; if (k < 0) continue;
    const x = (hash(i * 2.7) * 1.1 - .05) * W, w = 240 + hash(i * 1.3) * 130, r1 = (hash(i * 9.1) - .5) * 1.1;
    const y1 = 1840 - (i / 70) * 1500 + (hash(i * 4.4) - .5) * 160, kk = Math.min(1, k), bob = k > 1 ? Math.sin(T * 3 + i) * 5 : 0;
    envelope(g, x + bob, lerp(-260, y1, 1 - (1 - kk) * (1 - kk)) + bob * .6, w, r1 + (1 - kk) * 3 * (i % 2 ? 1 : -1), { selo: i % 5 === 0 ? '#8e1b2e' : null });
  }
  for (let i = 0; i < 9; i++) { const k = ((T * .9 + i / 9) % 1); envelope(g, hash(i * 6.6) * W, -200 + k * (H + 400), 230, k * 7 + i, { alpha: .95 }); }
  titulo(g, 'Gmail', 440, seg(u, -.2, .45), { size: 66 });
  for (let i = 0; i < 4; i++) {
    const p = seg(u, .2 + i * .27, .5 + i * .27); if (p <= 0) continue;
    const y = 590 + i * 132, x = CX + (i % 2 ? 26 : -26) + Math.sin(T * 2.4 + i * 1.6) * 6, s = String(subs[i % subs.length]);
    placa(g, x, y, 640, 104, { p, s: 12 });
    if (p > .7) { envelope(g, x - 262, y, 62, 0, { sombra: false }); texto(g, s, x - 212, y + 14, { size: cabe(g, s, 40, 490, 1), align: 'left', alpha: seg(p, .7, 1) }); }
  }
  Ty.floorMedallion(g, String(Math.round(N * eio(seg(u, .15, 1.5)))), CX, 1255, 128, { sub: 'E-MAILS', lit: .6 });
}
// 6. o rosto do dono, de perto: olhos de um lado para o outro, mãos na cabeça
export function rosto(g, u, d, T, R) {
  fundoP(g, T, { cy: 900 });
  for (let i = 0; i < 10; i++) {
    const k = ((T * 1.1 + i / 10) % 1), sg = i % 2 ? 1 : -1, x = CX + sg * (60 + k * 700), y = 420 + hash(i * 3.1) * 900;
    D.speedLines(g, x, y, sg > 0 ? Math.PI : 0, { n: 4, len: 240, spread: 60, w: 5, alpha: .7, seed: i + 1 });
    folha(g, x, y, 150, 96, k * 3 * sg, { sombra: false });
  }
  const tq = q(T), vira = Math.sin(tq * 9) > 0 ? 1 : -1;
  dono(g, CX + vira * 8, 1990 + Math.sin(tq * 20) * 5, 3.05, { virar: vira * .7, olhar: [vira, 0], sobr: 1.2, boca: -1.2, olho: 1.25, suor: T * 1.5, bE: [2.62, 1.0], bD: [2.62, 1.0], cores: R.elenco.voce });
}
// 7. duas torres de papel sobem como arranha-céus e cercam o dono
export function pilha(g, u, d, T, R) {
  fundoK(g, T, { cy: 1000 });
  piso(g, 1440, T);
  const n = Math.floor(62 * Math.min(1, u / (d * .85)) ** .8), treme = seg(u, d * .6, d);
  const tq = q(T), vira = Math.sin(tq * 6) > 0 ? 1 : -1;
  dono(g, CX, 1335, 1.15, { virar: vira * .8, olhar: [vira, -1], sobr: 1, bocaO: .7, olho: 1.2, suor: T, bE: [.5, 1.9], bD: [.5, 1.9], cores: R.elenco.voce });
  mesa(g, CX, 1320, 300, 150, T);
  for (const sg of [-1, 1]) {
    for (let i = 0; i < n; i++) {
      const wv = 262 - Math.floor(i / 13) * 34 + hash(i * 3 + sg) * 16, x = CX + sg * 300 + (hash(i * 7 + sg * 2) - .5) * 14 + Math.sin(T * 7 + sg) * (i / 62) ** 2 * 44 * treme, y = 1440 - i * 16;
      g.fillStyle = i % 2 ? '#e6d9bd' : '#f4ead6'; g.fillRect(x - wv / 2, y - 16, wv, 15); g.fillStyle = 'rgba(111,82,32,.6)'; g.fillRect(x - wv / 2, y - 2, wv, 2);
      if (i % 13 === 12) gline(g, [[x - wv / 2 - 6, y - 16], [x + wv / 2 + 6, y - 16]], { w: 2.4 });
    }
    for (let j = 0; j < 3; j++) { const k = ((T * 2.2 + j / 3) % 1); folha(g, CX + sg * 300 + Math.sin(k * 5 + j) * 30, lerp(-100, 1440 - n * 16, k), 250, 60, Math.sin(k * 6 + j) * .25, { sombra: false }); }
  }
}
// 8. as torres desabam: papel por todo lado, o dono aparece no meio do monte
export function desaba(g, u, d, T, R) {
  fundoI(g, T, { cy: 1100 });
  const voa = (i, frente) => {
    const k = ((u * .62 + hash(i * 2.2) + 2) % 1), sg = i % 2 ? 1 : -1;
    folha(g, CX + sg * (90 + hash(i * 5.3) * 440) - sg * k * 160, -340 + k * (H + 700), 330 + hash(i) * 200, 430 + hash(i * 3) * 220, (hash(i * 8) - .5) * 2 + k * 2.4 * sg, { alpha: frente ? .97 : 1 });
  };
  for (let i = 0; i < 12; i++) voa(i, false);
  const sobe = back(seg(u, .25, .75), 1.4), tq = q(T);
  dono(g, CX, lerp(2150, 1500, sobe), 1.5, { bocaO: 1, olho: 1.35, sobr: 1, olhar: [Math.sin(tq * 8) > 0 ? .6 : -.6, -.4], bE: [2.75, .15 + Math.sin(tq * 16) * .2], bD: [2.75, .15 - Math.sin(tq * 16) * .2], suor: T * 1.4, cores: R.elenco.voce });
  if (sobe > .5) folha(g, CX + 14, lerp(2150, 1500, sobe) - 1.5 * 428, 190, 120, -.2 + Math.sin(tq * 9) * .06, {});
  for (let i = 0; i < 22; i++) { const x = (i / 21) * W + (hash(i * 4.4) - .5) * 90, y = 1440 + hash(i * 2.9) * 330 + Math.sin(T * 4 + i) * 6; folha(g, x, y, 330, 230, (hash(i * 6.1) - .5) * 1.6, {}); }
  for (let i = 12; i < 18; i++) voa(i, true);
}
// 9. o balcão: a cliente espera, bate o pé, olha o relógio; a plaquinha "JÁ VOLTO" balança
export function espera(g, u, d, T, R) {
  fundoE(g, T, { cy: 600, meio: false });
  piso(g, 1520, T);
  const inner = D.archFrame(g, CX, 1200, 640, 800, { rings: 2, gap: 14, fill: '#06110e', burst: true, lw: 2.6 });
  g.save(); g.clip(toPath(inner, true)); for (let i = -4; i <= 4; i++) gline(g, [[CX + i * 62, 380], [CX + i * 62, 1200]], { w: 2.2, alpha: .7 }); g.restore();
  const bal = Math.sin(T * 3.4) * .13;
  g.save(); g.translate(CX, 500); g.rotate(bal);
  gline(g, [[-110, 0], [-130, 130]], { w: 2 }); gline(g, [[110, 0], [130, 130]], { w: 2 });
  placa(g, 0, 190, 350, 124, {}); Ty.goldText(g, 'JÁ VOLTO', 0, 210, { size: 54, font: 'Josefin', weight: 700, track: 4, sheen: .3 + .4 * Math.sin(T * 2) });
  g.restore();
  airbrush(g, [[CX - 420, 1200], [CX + 420, 1200], [CX + 420, 1262], [CX - 420, 1262]], { base: '#3a2a14', dark: '#120c06', light: '#8a6a30', dir: -1.57 }); gline(g, [[CX - 420, 1200], [CX + 420, 1200]], { w: 3 });
  const toque = Math.max(0, Math.sin(T * 7)) ** 6;
  for (const sg of [-1, 1]) {
    g.beginPath(); g.arc(CX + sg * 290, 1200, 46, Math.PI, TAU); g.fillStyle = D.goldGrad(g, CX + sg * 290 - 46, 1150, CX + sg * 290 + 46, 1200, { sheen: .35 + toque * .3 }); g.fill();
    g.fillStyle = C.gold2; g.fillRect(CX + sg * 290 - 5, 1140 + toque * 6, 10, 14);
    for (let i = -1; i <= 1; i++) { const a = -Math.PI / 2 + i * .5; gline(g, [[CX + sg * 290 + Math.cos(a) * 64, 1180 + Math.sin(a) * 64], [CX + sg * 290 + Math.cos(a) * (76 + 26 * toque), 1180 + Math.sin(a) * (76 + 26 * toque)]], { w: 3, alpha: toque }); }
  }
  const tq = q(T);
  cliente(g, CX, 1660, 1.22, { bate: tq * 15, virar: Math.sin(tq * 4) > 0 ? .7 : -.7, sobr: 1.1, pulso: Math.max(0, Math.sin(tq * 3.2)) });
  for (const sg of [-1, 1]) for (let i = 0; i < 3; i++) { const a = -Math.PI / 2 + sg * (.75 + i * .26), r0 = 96, r1 = 118 + 16 * Math.abs(Math.sin(tq * 9 + i)); gline(g, [[CX + Math.cos(a) * r0, 850 + Math.sin(a) * r0], [CX + Math.cos(a) * r1, 850 + Math.sin(a) * r1]], { w: 4, color: '#d9634a' }); }
}
// 10. o relógio corre até a hora do roteiro; uma lâmpada por hora
export function relogio(g, u, d, T, R) {
  fundoA(g, T, { cy: 830, r0: 400 });
  const [hh, mm] = String(R.numeros.hora).split(':').map(Number), fim = (hh || 22) * 60 + (mm || 0), ini = fim - 240, v = eio(seg(u, .08, 1.25));
  const min = lerp(ini, fim, v) + Math.sin(T * 30) * .25 * seg(u, 1.25, 1.4), H2 = Math.floor(min / 60), M2 = Math.floor(min % 60);
  g.save(); g.translate(CX, 830); const z = 1 + .06 * u / d; g.scale(z, z); g.translate(-CX, -830);
  for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + (i - 2) * .36; lampada(g, CX + Math.cos(a) * 425, 830 + Math.sin(a) * 425, 16, acende(u, .08 + (i / 4) * 1.15)); }
  Ty.clockFace(g, CX, 830, 310, { h: H2 % 12, m: min % 60, lit: .7, roman: true });
  const s = String(((H2 % 24) + 24) % 24).padStart(2, '0') + ':' + String(M2).padStart(2, '0');
  placa(g, CX, 1340, 560, 250, { s: 20 });
  Ty.decoDigits(g, s, CX, 1400, 150, { sheen: lerp(-.2, 1.2, seg(u, 1.1, 1.7)) });
  g.restore();
}
// 11. a torre à noite: só a janela dele acesa
export function torreSo(g, u, d, T, R) {
  fundoN(g, T);
  g.save(); g.translate(0, lerp(70, -30, ss(u / d))); torre(g, T, { acesas: 0, uma: true }); g.restore();
  const [hh] = String(R.numeros.hora).split(':');
  placa(g, CX, 1270, 330, 150, { p: seg(u, .15, .6) });
  if (u > .45) Ty.decoDigits(g, String(R.numeros.hora), CX, 1305, 84, { alpha: seg(u, .45, .7), rules: false });
}
// 12. o dono vencido debaixo da lâmpada; os recados continuam caindo
export function cansado(g, u, d, T, R) {
  fundoK(g, T, { cy: 430, a: .08 });
  const fl = .85 + .15 * Math.sin(T * 23) * Math.sin(T * 7.3);
  D.beam(g, CX, 400, Math.PI / 2, 1250, 1150, .3 * fl, '#ffcf7a');
  gline(g, [[CX, -60], [CX, 330]], { w: 4 });
  const lu = [[CX - 150, 400], [CX - 96, 352], [CX - 40, 352], [CX - 40, 330], [CX + 40, 330], [CX + 40, 352], [CX + 96, 352], [CX + 150, 400]];
  g.save(); g.fillStyle = D.goldGrad(g, CX - 150, 330, CX + 150, 400, { sheen: .4 }); g.fill(toPath(lu, true)); g.restore(); gline(g, [...lu, lu[0]], { w: 2 });
  glow(g, CX, 410, 200, '#ffe6a3', .6 * fl);
  const tq = q(T), nod = Math.sin(tq * 2.4) * .05 + seg(u, .2, 1.4) * .12;
  dono(g, CX - 14, 1318 + seg(u, .2, 1.4) * 26, 1.25, { cab: .3 + nod, olho: Math.sin(tq * 3) > .8 ? .5 : .1, boca: -.7, sobr: .6, bD: [.5, 1.55], bE: [.5, 1.55], cores: R.elenco.voce });
  mesa(g, CX, 1250, 760, 330, T);
  for (let i = 0; i < 26; i++) {
    const ti = i * .21 - 3.2, k = (u - ti) / 1.1; if (k < 0) continue;
    const sg = i % 2 ? 1 : -1, x1 = CX + sg * (130 + hash(i * 3.3) * 250), kk = Math.min(1, k);
    folha(g, x1 + Math.sin(kk * 7 + i) * 40 * (1 - kk), lerp(-80, 1240 - (i % 7) * 5, kk * kk), 126, 82, (hash(i) - .5) * .7 + (1 - kk) * 3 * sg, { sombra: kk >= 1 });
  }
  for (let i = 0; i < 3; i++) { const k = ((T * .55 + i / 3) % 1); texto(g, 'z', CX + 110 + k * 120 + Math.sin(k * 8) * 14, 800 - k * 260, { size: 44 + k * 50, fam: 'Poiret', weight: 400, cor: C.gold2, alpha: Math.sin(k * Math.PI) }); }
}
