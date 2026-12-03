// Art Deco · planos da VIRADA, do OK, do ALÍVIO e o CARTÃO FINAL. Mesmo contrato dos planos da dor: fn(g, u, d, T, R).
import { D, Ty, W, H, CX, AZ, q, texto, linhas, largura, cabe, cartao, placa, iconeMb, lampada, acende, titulo, degraus, fundoK, fundoA, fundoP, fundoI, fundoE, fundoN, piso, mesa, envelope, folha, faiscas } from './base.js';
import { dono, agente, agenteTopo, mao } from './elenco.js';
import { sala, torre, TINTA } from './cenas-dor.js';
const { C, TAU, clamp, lerp, seg, ss, eio, eo, ei, back, mix, rgba, gline, airbrush, sunburst, glow, hash, toPath } = D;

// a ordem escrita num cartão do meu-bot (n = letras já batidas; null = todas)
function cartaOrdem(g, cx, cy, sc, frase, n, T, p = 1) {
  g.save(); g.translate(cx, cy); g.scale(sc, sc);
  cartao(g, 0, 0, 800, 700, { p, s: 22, fio: 3 });
  if (p > .8) {
    g.globalAlpha *= seg(p, .8, 1);
    iconeMb(g, -205, -235, 50); texto(g, 'meu-bot', 55, -212, { size: 70, fam: 'Limelight', weight: 400, cor: '#4a3414' });
    gline(g, [[-330, -150], [330, -150]], { w: 2.4 }); gline(g, [[-330, -140], [330, -140]], { w: 1 });
    const size = cabe(g, frase, 58, 660, 5), ls = linhas(g, frase, size, 660), y0 = -40 - (ls.length - 3) * size * .3;
    texto(g, frase, 0, y0, { size, maxW: 660, lh: 1.3, cor: TINTA, n });
    if (n != null && Math.sin(T * 14) > -.3) {
      let left = Math.min(n, frase.length), li = 0; while (li < ls.length - 1 && left > ls[li].length) { left -= ls[li].length + 1; li++; }
      const wF = largura(g, ls[li], size), wP = largura(g, ls[li].slice(0, Math.max(0, left)), size);
      g.fillStyle = AZ; g.fillRect(-wF / 2 + wP + 4, y0 + li * size * 1.3 - size * .82, 6, size);
    }
  }
  g.restore();
}
// rótulo no alto + agente embaixo, comuns às cinco estações
function estacao(g, u, T, nome, o = {}) {
  titulo(g, nome, 440, seg(u, -.25, .4), { size: 64 });
  const tq = q(T);
  return agente(g, CX, 1450 + (o.dy ?? 0), 1, { passo: null, feliz: u > (o.feliz ?? 1.2), pisca: Math.sin(T * 9) > 0 ? 1 : 0, bE: o.bE || [1.9 + Math.sin(tq * 12) * .35, .9], bD: o.bD || [1.9 - Math.sin(tq * 12) * .35, .9], olhar: [Math.sin(tq * 5) * .6, -.6], incl: Math.sin(tq * 6) * .03 });
}
const lampRow = (g, T, y) => { for (let i = 0; i < 13; i++) lampada(g, CX + (i - 6) * 62, y, 9, Math.sin(T * 12 - Math.abs(i - 6) * 1.2) > .2 ? 1 : 0, i % 2 ? '#bcd6ff' : null); };

// 13. ele escreve UMA frase
export function ordem1(g, u, d, T, R) {
  fundoI(g, T, { cy: 900 });
  const f = String(R.textos.ordem), z = 1.02 + .05 * u / d;
  cartaOrdem(g, CX + Math.sin(T * 1.7) * 5, 900, z, f, Math.floor(f.length * seg(u, .12, 1.42) + .001), T);
  faiscas(g, T, [[150, 480], [930, 480], [150, 1330], [930, 1330]], 22);
}
// 14. …e aperta o botão: a luz azul corre pelos fios
export function ordem2(g, u, d, T, R) {
  fundoP(g, T, { cy: 1010 });
  const tq = q(u), ap = eio(seg(tq, .5, .82)), ac = seg(u, .86, 1.0), pulso = Math.max(0, u - .9);
  cartaOrdem(g, CX, 610, .62, String(R.textos.ordem), null, T);
  const cons = [[CX - 330, 1500], [CX - 330, 1090], [CX - 250, 1090], [CX - 250, 1010], [CX - 150, 1010], [CX - 150, 930], [CX + 150, 930], [CX + 150, 1010], [CX + 250, 1010], [CX + 250, 1090], [CX + 330, 1090], [CX + 330, 1500]];
  airbrush(g, cons, { base: '#1c150d', dark: '#050403', light: '#5a4320', dir: -2.3 }); gline(g, cons, { w: 2.6 });
  for (const sg of [-1, 1]) {
    const fio = [[CX + sg * 70, 1000], [CX + sg * 200, 1000], [CX + sg * 200, 1060], [CX + sg * 300, 1060], [CX + sg * 300, 840], [CX + sg * 470, 840], [CX + sg * 470, 300]];
    gline(g, fio, { w: 3 });
    if (ac > 0) gline(g, fio, { w: 5, color: '#5c9bff', part: clamp(pulso / .55), glow: 1, alpha: .5 + .5 * Math.exp(-pulso * 1.2) });
    for (let i = 0; i < 5; i++) lampada(g, CX + sg * 470, 760 - i * 100, 12, acende(u, .9 + .3 + i * .08), '#9cc4ff');
  }
  const bx = CX, by = 1010 + ap * 0 + (ac > 0 ? 6 : 0);
  g.beginPath(); g.arc(bx, 1016, 64, 0, TAU); g.fillStyle = D.goldGrad(g, bx - 64, 952, bx + 64, 1080, { sheen: .35 }); g.fill();
  const bt = new Path2D(); bt.arc(bx, by, 50, 0, TAU);
  airbrush(g, bt, { base: ac > 0 ? '#3d86ff' : AZ, dark: '#0c2f73', light: '#a9cbff', dir: -2.3, bbox: [bx - 50, by - 50, bx + 50, by + 50] });
  if (ac > 0) glow(g, bx, by, 260, AZ, .7 * Math.exp(-pulso * 1.5) + .25);
  // o dono de costas alcança o botão (braço direito sobe)
  const a1 = lerp(2.3, 3.47, ap), a2 = lerp(1.0, .02, ap);
  dono(g, CX, 2010, 1.35, { pose: 'costas', bD: [a1, a2], bE: [.25, .3], cores: R.elenco.voce });
  if (ac > 0) for (let i = 0; i < 8; i++) { const a = i * TAU / 8 + T; D.sparkle(g, bx + Math.cos(a) * (90 + pulso * 260), by + Math.sin(a) * (90 + pulso * 260), 26 * Math.exp(-pulso * 2), { color: '#cfe2ff' }); }
}
// 15. luz contada: as lâmpadas do arco acendem uma a uma, as portas se abrem e os agentes saem
export function luzes(g, u, d, T, R) {
  const k = seg(u, .05, 1.0);
  fundoA(g, T, { k: .25 + .75 * k, cy: 900 });
  const base = 1500, w = 700, h = 1060, inner = D.stepArchPts(CX, base, w - 56, h - 28, { steps: 3 });
  const abre = eio(seg(u, .95, 1.4));
  g.save(); g.clip(toPath(inner, true));
  const gr = g.createLinearGradient(0, base - h, 0, base); gr.addColorStop(0, '#0b2a66'); gr.addColorStop(1, '#1f6feb'); g.fillStyle = gr; g.fillRect(CX - w, base - h, w * 2, h);
  sunburst(g, CX, base - 200, { rays: 30, r1: 1200, rot: T * .3, mode: 'wedges', colorA: 'rgba(200,225,255,.22)' });
  const tq = q(T), sai = eo(seg(u, 1.0, 1.75));
  for (const sg of [-1, 1]) agente(g, CX + sg * 165, base - 60 + sai * 20, .8, { passo: tq * 11 + sg, brilho: .3, bE: [.5, .4], bD: [.5, .4] });
  agente(g, CX, base - 30 + sai * 40, lerp(.86, 1.02, sai), { passo: tq * 11, feliz: true, bE: [2.6, .3], bD: [.4, .5], pisca: Math.sin(T * 10) > 0 ? 1 : 0 });
  for (const sg of [-1, 1]) {
    const x0 = sg < 0 ? CX - (w / 2) - abre * (w / 2 - 10) : CX + abre * (w / 2 - 10);
    airbrush(g, [[x0, base - h], [x0 + w / 2, base - h], [x0 + w / 2, base], [x0, base]], { base: '#145244', dark: '#06221b', light: '#3f9a7f', dir: -2.3 });
    g.save(); g.beginPath(); g.rect(x0, base - h, w / 2, h); g.clip(); D.chevrons(g, x0 - 40, x0 + w / 2 + 40, base - 640, { n: 6, h: 70, rows: 6, gap: 60, w: 2.4 }); g.restore();
    gline(g, [[x0 + (sg < 0 ? w / 2 : 0), base - h], [x0 + (sg < 0 ? w / 2 : 0), base]], { w: 4 });
  }
  g.restore();
  D.archFrame(g, CX, base, w, h, { rings: 2, gap: 14, steps: 3, burst: false, lw: 3, sheen: lerp(-.1, 1.1, k) });
  const arco = D.stepArchPts(CX, base, w + 64, h + 34, { steps: 3 }), L = D.polyLen(arco), nb = 12;
  for (let i = 0; i < nb; i++) for (const sg of [0, 1]) {
    const f = (i + .5) / nb / 2, pp = D.polyPart(arco, sg ? 1 - f : f), pt = pp[pp.length - 1];
    lampada(g, pt[0], pt[1], 15, u > 1.5 ? (Math.sin(T * 16 - i * 1.3) > -.4 ? 1 : .35) : acende(u, .08 + i * .075));
  }
  iconeMb(g, CX, base - h - 2, 58, { p: seg(u, .95, 1.25), brilho: 1 });
  piso(g, base, T, { a: '#241808', b: '#4a3416' });
}
// 16. os agentes entram no escritório em formação; o dono se levanta, de boca aberta
export function agentes(g, u, d, T, R) {
  sala(g, T, { acesas: .12 + .6 * seg(u, .3, 1.6), azul: true });
  const tq = q(T), feliz = u > 1.15;
  dono(g, CX, 1222 - back(seg(u, .2, .6)) * 34, 1.2, { bocaO: feliz ? 0 : .9, boca: 1.2, feliz, olho: 1.3, sobr: .6, olhar: [Math.sin(tq * 5) > 0 ? .8 : -.8, .7], bE: [feliz ? 2.6 + Math.sin(tq * 14) * .2 : 1.0, .4], bD: [feliz ? 2.6 - Math.sin(tq * 14) * .2 : 1.0, .4], cores: R.elenco.voce });
  mesa(g, CX, 1205, 700, 330, T);
  for (let i = 0; i < 5; i++) folha(g, CX + (i - 2) * 96, 1190 - i % 2 * 5, 150, 20, 0, {});
  [-2, 2, -1, 1, 0].forEach((i, n) => {
    const e = eo(seg(u, .1 + n * .1, .95 + n * .1)), x = i ? lerp(CX + Math.sign(i) * 700, CX + i * 182, e) : CX, y = i ? 1650 - Math.abs(i) * 14 : lerp(2150, 1672, e);
    agente(g, x, y, .93, { passo: e < 1 ? tq * 12 + n : null, feliz: e >= 1, bE: e >= 1 && n % 2 ? [2.7, .2 + Math.sin(tq * 13) * .3] : [.4, .4], bD: e >= 1 && !(n % 2) ? [2.7, .2 + Math.sin(tq * 13) * .3] : [.4, .4], pisca: Math.sin(T * 10 + n) > 0 ? 1 : 0, olhar: [-Math.sign(i) * .5, -.7] });
  });
}
// 17. WhatsApp: o agente responde a cliente; o contador de sem resposta desce a zero
export function whats(g, u, d, T, R) {
  fundoK(g, T, { cy: 1060 });
  const A = 'Oi! Vocês têm horário amanhã à tarde?', B = 'Olá, Ana! Temos às 14h e às 16h. Qual fica melhor para você?';
  cartao(g, CX - 44 + Math.sin(T * 2) * 4, 630, 640, 150, { p: seg(u, -.3, .15) }); texto(g, A, CX - 44, 618, { size: 38, maxW: 560, cor: TINTA });
  const p = seg(u, .35, .7);
  placa(g, CX + 44 - Math.sin(T * 2) * 4, 850, 660, 200, { p, cor: AZ });
  if (p > .8) texto(g, B, CX + 44, 808, { size: 38, maxW: 580, n: Math.floor(B.length * seg(u, .6, 1.5)) });
  estacao(g, u, T, 'WhatsApp');
  const N = R.numeros.mensagens, v = Math.round(N * (1 - eio(seg(u, .3, 1.5))));
  Ty.decoDigits(g, String(v), CX - 262, 1300, 96, { rules: true }); texto(g, 'sem resposta', CX - 262, 1362, { size: 30, cor: C.gold2 });
  const ok = back(seg(u, 1.45, 1.75));
  g.save(); g.translate(CX + 262, 1272); g.scale(ok, ok); g.beginPath(); g.arc(0, 0, 62, 0, TAU); g.fillStyle = '#0a0806'; g.fill(); gline(g, D.arcPts(0, 0, 62, 0, TAU, 48), { w: 3, glow: .5 }); gline(g, [[-28, 2], [-8, 24], [30, -22]], { w: 9, color: '#5c9bff' }); g.restore();
  lampRow(g, T, 1500);
}
// 18. Financeiro: o lançamento de R$ 320 de luz entra no livro-caixa
export function fin(g, u, d, T, R) {
  fundoI(g, T, { cy: 800 });
  cartao(g, CX, 790, 780, 560, { s: 20, fio: 3 });
  for (let i = 0; i < 4; i++) { g.strokeStyle = 'rgba(111,82,32,.5)'; g.lineWidth = 2; g.beginPath(); g.moveTo(190, 650 + i * 96); g.lineTo(890, 650 + i * 96); g.stroke(); }
  g.strokeStyle = 'rgba(142,27,46,.5)'; g.beginPath(); g.moveTo(600, 540); g.lineTo(600, 1050); g.stroke();
  const p = seg(u, .2, .5), val = Math.round(320 * eio(seg(u, .3, 1.05)));
  texto(g, 'Luz', 215, 630, { size: 58, weight: 700, align: 'left', cor: TINTA, alpha: p });
  texto(g, 'R$ ' + val, 870, 630, { size: 62, weight: 700, align: 'right', cor: TINTA, alpha: p });
  for (let i = 1; i < 4; i++) { g.fillStyle = 'rgba(111,82,32,.35)'; g.fillRect(215, 700 + i * 96 - 80, 250 - i * 30, 12); g.fillRect(760, 700 + i * 96 - 80, 110, 12); }
  const st = back(seg(u, 1.05, 1.3), 2.2);
  if (st > 0) { g.save(); g.translate(CX, 905); g.rotate(-.07); g.scale(lerp(1.7, 1, st), lerp(1.7, 1, st)); g.globalAlpha = Math.min(1, st);
    g.strokeStyle = AZ; g.lineWidth = 6; g.stroke(toPath(degraus(0, 0, 600, 150, 14), true)); g.lineWidth = 2; g.stroke(toPath(degraus(0, 0, 578, 128, 10), true));
    texto(g, 'Lançado em contas da empresa', 0, 14, { size: 37, weight: 700, cor: AZ }); g.restore(); }
  titulo(g, 'Financeiro', 440, seg(u, -.25, .4), { size: 64 });
  const tq = q(T);
  agente(g, CX, 1450, 1, { feliz: u > 1.2, bD: [2.3 + Math.sin(tq * 14) * .25, .5], bE: [.5, .6], olhar: [.3, -.8], pisca: Math.sin(T * 9) > 0 ? 1 : 0 });
  for (const sg of [-1, 1]) { const n = Math.floor(9 * seg(u, .2, 1.3));
    for (let i = 0; i < n; i++) { g.beginPath(); g.ellipse(CX + sg * 270, 1440 - i * 20, 62, 17, 0, 0, TAU); g.fillStyle = D.goldGrad(g, CX + sg * 270 - 62, 0, CX + sg * 270 + 62, 0, { sheen: .3 + .1 * i }); g.fill(); g.strokeStyle = C.gold0; g.lineWidth = 2; g.stroke(); }
    const k = (u * 2.6) % 1; if (n < 9) { g.beginPath(); g.ellipse(CX + sg * 270, lerp(1100, 1440 - n * 20, k * k), 62, 17, 0, 0, TAU); g.fillStyle = C.gold2; g.fill(); } }
}
// 19. CRM: a gaveta abre e a ficha da Ana sobe com o recado
export function crm(g, u, d, T, R) {
  fundoP(g, T, { cy: 800 });
  const ab = eio(seg(u, .15, .5));
  for (let r = 0; r < 3; r++) for (let c2 = -1; c2 <= 1; c2++) {
    const meio = r === 1 && c2 === 0, x = CX + c2 * 244, y = 600 + r * 150 + (meio ? ab * 16 : 0), z = meio ? 1 + ab * .1 : 1, osc = Math.sin(T * 2 + r + c2) * 2;
    g.save(); g.translate(x, y + osc); g.scale(z, z); placa(g, 0, 0, 226, 132, { s: 10 });
    g.fillStyle = D.goldGrad(g, -50, 14, 50, 44, { sheen: .3 + .3 * Math.sin(T * 2 + r * 2 + c2) }); g.beginPath(); g.roundRect(-46, 18, 92, 22, 11); g.fill();
    g.fillStyle = '#e6d9bd'; g.fillRect(-56, -40, 112, 34); g.fillStyle = 'rgba(28,19,10,.5)'; g.fillRect(-42, -27, 60 + hash(r * 3 + c2) * 24, 7); g.restore();
  }
  const sobe = back(seg(u, .4, .85), 1.3);
  if (sobe > 0) { const y = lerp(760, 700, sobe) + Math.sin(T * 2.4) * 5; g.save(); g.translate(CX, y); g.scale(lerp(.3, 1, sobe), lerp(.3, 1, sobe));
    g.fillStyle = C.ivory; g.fillRect(-230, -176, 170, 50); gline(g, [[-230, -128], [-230, -176], [-60, -176], [-60, -128]], { w: 2 });
    cartao(g, 0, 0, 600, 270, { s: 16, fio: 3 }); texto(g, 'CLIENTE', -145, -142, { size: 26, weight: 700, cor: '#4a3414', track: 3 });
    texto(g, 'Ana', 0, -22, { size: 86, fam: 'Limelight', weight: 400, cor: TINTA }); gline(g, [[-230, 8], [230, 8]], { w: 2 });
    texto(g, 'Proposta até sexta', 0, 74, { size: 46, weight: 700, cor: TINTA, n: Math.floor(18 * seg(u, .75, 1.35)) }); g.restore(); }
  estacao(g, u, T, 'CRM', { bE: [2.85, .15], bD: [2.85, .15], feliz: 1.0 });
  lampRow(g, T, 1500);
}
// 20. Navegador: o agente abre o site do fornecedor e acha o pedido 1042
export function nav(g, u, d, T, R) {
  fundoN(g, T);
  placa(g, CX, 790, 760, 560, { p: seg(u, -.3, .2), s: 22 });
  g.save(); g.beginPath(); g.roundRect(CX - 330, 556, 660, 66, 33); g.fillStyle = '#211a10'; g.fill(); g.strokeStyle = C.gold1; g.lineWidth = 2; g.stroke(); g.restore();
  for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(CX - 292 + i * 30, 589, 8, 0, TAU); g.fillStyle = i ? C.gold1 : AZ; g.fill(); }
  texto(g, 'site do fornecedor', CX + 40, 601, { size: 34, n: Math.floor(18 * seg(u, .05, .5)) });
  Ty.goldText(g, 'Pedido 1042', CX, 740, { size: 84, font: 'Limelight', sheen: lerp(-.2, 1.2, seg(u, .4, 1.3)), alpha: seg(u, .35, .6) });
  const rota = [[CX - 290, 850], [CX - 150, 850], [CX - 150, 810], [CX + 20, 810], [CX + 20, 850], [CX + 290, 850]], pr = eio(seg(u, .5, 1.25));
  gline(g, rota, { w: 2, alpha: .5 }); gline(g, rota, { w: 5, part: pr, color: '#5c9bff', glow: .8 });
  const pp = D.polyPart(rota, Math.max(.001, pr)), pt = pp[pp.length - 1];
  g.save(); g.translate(pt[0], pt[1] - 22); airbrush(g, [[-26, -18], [26, -18], [26, 18], [-26, 18]], { base: '#c9a24b', dir: -2.3 }); g.strokeStyle = C.gold0; g.lineWidth = 2; g.strokeRect(-26, -18, 52, 36); g.beginPath(); g.moveTo(-26, 0); g.lineTo(26, 0); g.moveTo(0, -18); g.lineTo(0, 18); g.stroke(); g.restore();
  for (const x of [CX - 290, CX + 290]) { g.beginPath(); g.arc(x, 850, 11, 0, TAU); g.fillStyle = C.gold2; g.fill(); }
  const sp = seg(u, 1.1, 1.4);
  texto(g, 'Saiu hoje às 9h40', CX, 990, { size: 56, weight: 700, alpha: sp, cor: '#ffffff' });
  estacao(g, u, T, 'Navegador', { bD: [2.9, .1], feliz: 1.25 });
  lampRow(g, T, 1500);
}
// 21. Gmail: os envelopes entram em ordem e viram o resumo do dia, com o urgente marcado
export function gmail(g, u, d, T, R) {
  fundoA(g, T, { cy: 800, k: .9 });
  for (let i = 0; i < 18; i++) {
    const k = seg(u, i * .055 - .15, i * .055 + .4); if (k <= 0 || k >= 1) continue;
    const sg = i % 2 ? 1 : -1, e = ei(k); envelope(g, lerp(CX + sg * 620, CX, e), lerp(420 + (i % 5) * 190, 800, e) - Math.sin(k * Math.PI) * 120, lerp(240, 60, e), (1 - k) * 2.4 * sg, {});
  }
  const p = seg(u, .3, .7);
  cartao(g, CX, 800, 720, 520, { p, s: 20, fio: 3 });
  if (p > .8) {
    const al = seg(p, .8, 1);
    texto(g, 'Resumo dos e-mails de hoje', CX, 626, { size: 46, weight: 700, cor: TINTA, alpha: al }); gline(g, [[CX - 300, 656], [CX + 300, 656]], { w: 2.4, alpha: al });
    for (let i = 0; i < 3; i++) {
      const y = 740 + i * 108, rp = seg(u, .75 + i * .14, 1.0 + i * .14); if (rp <= 0) continue;
      envelope(g, CX - 280, y, 78, 0, { sombra: false, selo: i ? null : AZ, alpha: rp });
      g.fillStyle = `rgba(28,19,10,${.55 * rp})`; g.fillRect(CX - 215, y - 22, (i ? 400 : 180) * rp, 13); g.fillRect(CX - 215, y + 8, (300 - i * 50) * rp, 13);
      if (!i) { const up = back(seg(u, 1.1, 1.35), 2); g.save(); g.translate(CX + 190, y - 4); g.scale(up, up); placa(g, 0, 0, 250, 78, { cor: AZ, s: 10 }); texto(g, 'Urgente', 0, 14, { size: 40, weight: 700, cor: '#ffffff' }); g.restore(); }
    }
  }
  estacao(g, u, T, 'Gmail', { bE: [2.8, .2], bD: [2.8, .2], feliz: 1.1 });
  lampRow(g, T, 1500);
}
// 22. caleidoscópio de máquina: os agentes vistos de cima giram e travam num raiado
export function ciranda(g, u, d, T, R) {
  fundoK(g, T, { cy: 900, a: .14 });
  const e = eo(seg(u, 0, .9)), rot = T * .85, Rr = lerp(640, 330, e), ab = ss(seg(u, .35, 1.0));
  glow(g, CX, 900, 700, AZ, .28);
  for (let i = 0; i < 8; i++) D.fan(g, CX, 900, 250 * ab + 1, { a0: rot + i * TAU / 8 - .36, a1: rot + i * TAU / 8 + .36, ribs: 5, open: ab, fill: i % 2 ? C.gold1 : C.emerald, ring: .42 });
  for (let k = 0; k < 3; k++) gline(g, D.arcPts(CX, 900, Rr + 120 + k * 46, 0, TAU, 90), { w: 2.4 - k * .6, alpha: .8 - k * .2 });
  for (let i = 0; i < 16; i++) { const a = -rot * .7 + i * TAU / 16; lampada(g, CX + Math.cos(a) * (Rr + 166), 900 + Math.sin(a) * (Rr + 166), 11, Math.sin(T * 10 + i * 1.6) > 0 ? 1 : .3, i % 2 ? '#bcd6ff' : null); }
  for (let i = 0; i < 8; i++) { const a = rot + (i + .5) * TAU / 8; agenteTopo(g, CX + Math.cos(a) * Rr, 900 + Math.sin(a) * Rr, 1.05, a + Math.PI / 2, ab); }
  g.beginPath(); g.arc(CX, 900, 118, 0, TAU); g.fillStyle = '#070504'; g.fill(); gline(g, D.arcPts(CX, 900, 118, 0, TAU, 60), { w: 3, glow: .6 });
  iconeMb(g, CX, 900, 70, { p: seg(u, .1, .5), brilho: 1 });
}
// o cartão "Aguardando você" (desenhado em 760×640 e escalado); press 0..1 = Confirmar afundando; feito = já confirmou
function cartaoOK(g, cx, cy, sc, o = {}) {
  const { p = 1, press = 0, feito = 0, T = 0 } = o;
  g.save(); g.translate(cx, cy); g.scale(sc, sc);
  cartao(g, 0, 0, 760, 640, { p, s: 22, fio: 3.2 });
  if (p > .75) {
    g.globalAlpha *= seg(p, .75, 1);
    placa(g, 0, -244, 700, 104, { s: 14, brilho: .3 + .3 * Math.sin(T * 2) });
    iconeMb(g, -286, -244, 32); Ty.goldText(g, 'Aguardando você', 30, -226, { size: 50, font: 'Limelight', sheen: .3 + .4 * Math.sin(T * 1.6) });
    texto(g, 'A Ana pediu a proposta. Montei com a sua tabela: R$ 2.400 em 3 vezes. Envio?', 0, -112, { size: 43, maxW: 660, lh: 1.3, cor: TINTA, weight: 600 });
    g.save(); g.translate(-178, 222 + press * 6); g.scale(1 - press * .05, 1 - press * .05);
    if (feito) glow(g, 0, 0, 280, AZ, .5 * feito);
    placa(g, 0, 0, 316, 104, { cor: mix(AZ, '#ffffff', .25 * feito), s: 14 }); texto(g, 'Confirmar', 0, 15, { size: 44, weight: 700, cor: '#ffffff' }); g.restore();
    placa(g, 178, 222, 316, 104, { s: 14 }); texto(g, 'Recusar', 178, 237, { size: 44, weight: 700, cor: C.gold2 });
  }
  g.restore();
}
// 23. "Nada importante sem o seu OK": os agentes erguem o cartão para o dono
export function ok1(g, u, d, T, R) {
  fundoE(g, T, { cy: 720 });
  piso(g, 1560, T);
  const tq = q(T);
  for (const sg of [-1, 1]) {
    const m = agente(g, CX + sg * 330, 1850, 1.2, { feliz: u > .8, bE: sg < 0 ? [.3, .3] : [2.95, .1], bD: sg < 0 ? [2.95, .1] : [.3, .3], olhar: [-sg * .8, -.6], pisca: Math.sin(T * 9 + sg) > 0 ? 1 : 0, incl: Math.sin(tq * 5 + sg) * .02 });
    const mm = m[sg < 0 ? 1 : 0]; gline(g, [[mm[0], mm[1]], [CX + sg * 300, 990]], { w: 5 });
  }
  dono(g, CX, 1905, 1.2, { pose: 'pe', olhar: [0, -1], olho: 1.25, sobr: .5, bocaO: u < .9 ? .7 : 0, boca: 1, bE: [.35, 2.3], bD: [.35 + seg(u, 1.1, 1.5) * .5, 2.3], cores: R.elenco.voce });
  cartaoOK(g, CX, 715 + Math.sin(T * 2.2) * 5, .88, { p: seg(u, -.05, .45), T });
}
// 24. …e ele confirma
export function ok2(g, u, d, T, R) {
  fundoI(g, T, { cy: 800 });
  const tq = q(u), sobe = eio(seg(tq, .3, .78)), press = seg(u, .84, .92) * (1 - seg(u, .98, 1.1)), feito = seg(u, .9, 1.0), z = 1.1 + .04 * u / d;
  cartaoOK(g, CX, 790, z, { press, feito, T });
  const bx = CX - 178 * z, by = 790 + 222 * z, dp = Math.max(0, u - .92);
  if (feito > 0) { for (let i = 0; i < 10; i++) { const a = i * TAU / 10 + .3; D.sparkle(g, bx + Math.cos(a) * (110 + dp * 420), by + Math.sin(a) * (80 + dp * 300), 34 * Math.exp(-dp * 2.2), { color: i % 2 ? '#cfe2ff' : C.goldHi }); }
    const st = back(seg(u, 1.1, 1.38), 2.2); if (st > 0) { g.save(); g.translate(CX + 150, 1245); g.rotate(-.1); g.scale(lerp(1.8, 1, st), lerp(1.8, 1, st)); g.globalAlpha = Math.min(1, st);
      g.strokeStyle = AZ; g.lineWidth = 7; g.stroke(toPath(degraus(0, 0, 330, 116, 14), true)); texto(g, 'Enviado', 0, 18, { size: 56, weight: 700, cor: AZ }); g.restore(); } }
  const sai = eio(seg(u, 1.15, 1.7));
  mao(g, bx + 26 + (1 - sobe) * 60 + sai * 120, lerp(2050, by + 6 + press * 8, sobe) + sai * 700, 1.25);
}
// 25. alívio: chapéu na cabeça, ele acena e vai embora; os agentes ficam
export function sai(g, u, d, T, R) {
  fundoA(g, T, { cy: 860, k: .85 });
  piso(g, 1520, T, { a: '#241808', b: '#4a3416' });
  const base = 1520, w = 600, h = 960, inner = D.stepArchPts(CX, base, w - 56, h - 28, { steps: 3 });
  g.save(); g.clip(toPath(inner, true)); const gr = g.createLinearGradient(0, base - h, 0, base); gr.addColorStop(0, '#ffe9b0'); gr.addColorStop(1, '#c98f32'); g.fillStyle = gr; g.fillRect(CX - w, base - h, 2 * w, h);
  sunburst(g, CX, base - 240, { rays: 28, r1: 1100, rot: -T * .25, mode: 'wedges', colorA: 'rgba(255,255,255,.3)' }); g.restore();
  D.archFrame(g, CX, base, w, h, { rings: 2, gap: 14, steps: 3, burst: false, lw: 3, sheen: .3 + .4 * Math.sin(T * 2) });
  Ty.dial(g, CX, 470, 118, .5 + .45 * Math.sin(T * 1.6), { labels: ['', '', ''], ticks: 12 });
  const tq = q(T), vai = seg(u, .75, d + .4), e = ss(vai);
  for (const sg of [-1, 1]) agente(g, CX + sg * 345, 1650, 1, { feliz: true, bE: sg > 0 ? [2.7, .2 + Math.sin(tq * 13) * .35] : [.3, .3], bD: sg < 0 ? [2.7, .2 + Math.sin(tq * 13) * .35] : [.3, .3], olhar: [-sg * .7, -.4], pisca: Math.sin(T * 9 + sg) > 0 ? 1 : 0 });
  if (vai <= 0) dono(g, CX, 1640, 1.02, { pose: 'pe', chapeu: true, feliz: true, boca: 1.3, bD: [2.55 + Math.sin(tq * 14) * .3, .35], bE: [.2, .2], cores: R.elenco.voce });
  else dono(g, CX, lerp(1640, 1530, e), lerp(1.02, .74, e), { pose: 'costas', chapeu: true, passo: tq * 11, bE: [.25 + Math.sin(tq * 11) * .25, .2], bD: [.25 - Math.sin(tq * 11) * .25, .2], cores: R.elenco.voce });
}
// 26. a torre à noite, agora toda acesa em azul: "Trabalha enquanto você dorme"
export function noiteAg(g, u, d, T, R) {
  fundoN(g, T);
  g.save(); g.translate(0, lerp(-20, 50, ss(u / d))); torre(g, T, { acesas: .25 + .65 * seg(u, 0, 1.2), uma: false }); g.restore();
  glow(g, CX, 1500, 900, AZ, .22);
  const p = seg(u, .15, .65), s = 'Trabalha enquanto você dorme', ls = linhas(g, s, 56, 620, 'Limelight', 400);
  placa(g, CX, 1180, 730, 250, { p });
  ls.forEach((ln, i) => Ty.goldText(g, ln, CX, 1168 - (ls.length - 1) * 36 + i * 72 + 18, { size: 56, sheen: lerp(-.2, 1.2, seg(u, .7, 1.7)), alpha: seg(p, .7, 1) }));
  if (p >= 1) for (let i = 0; i < 12; i++) for (const yy of [1040, 1320]) lampada(g, CX - 330 + i * 60, yy, 10, Math.sin(T * 12 - i * 1.1) > 0 ? 1 : .3, i % 2 ? '#bcd6ff' : null);
}
// 27. as portas se fecham e o cartão final fica de pé (textos exatos do contrato)
export function fim(g, u, d, T, R) {
  const z = 1 + .03 * seg(u, 0, d), luz = ss(seg(u, .95, 1.3));
  g.save(); g.translate(CX, 900); g.scale(z, z); g.translate(-CX, -900);
  fundoA(g, T, { k: .08 + .62 * luz, cy: 900 });
  for (const sg of [-1, 1]) { gline(g, [[CX + sg * 6, -60], [CX + sg * 6, H + 60]], { w: 3 }); gline(g, degraus(CX + sg * 285, 960, 470, 1780, 30), { w: 2, alpha: .6 }); }
  const p = seg(u, .3, .85);
  placa(g, CX, 900, 800, 1190, { p, s: 30, brilho: lerp(-.1, 1.1, (u * .35) % 1) });
  const per = [], x0 = CX - 372, x1 = CX + 372, y0 = 333, y1 = 1467;
  for (let i = 0; i <= 12; i++) per.push([lerp(x0, x1, i / 12), y0]); for (let i = 1; i <= 18; i++) per.push([x1, lerp(y0, y1, i / 18)]);
  for (let i = 1; i <= 12; i++) per.push([lerp(x1, x0, i / 12), y1]); for (let i = 1; i < 18; i++) per.push([x0, lerp(y1, y0, i / 18)]);
  if (p >= 1) per.forEach(([x, y], i) => { const dC = Math.abs(i - 6), on = acende(u, .9 + Math.min(dC, per.length - dC) * .012); lampada(g, x, y, 8, on ? (Math.sin(T * 9 - i * .7) > -.2 ? on : .4) : 0); });
  const a = (t0) => ss(seg(u, t0, t0 + .3)), sub = (t0) => (1 - a(t0)) * 26;
  iconeMb(g, CX, 480, 92, { p: seg(u, .7, 1.05), brilho: luz * (.7 + .3 * Math.sin(T * 3)) });
  Ty.goldText(g, 'meu-bot', CX, 722 + sub(.95), { size: 122, font: 'Limelight', sheen: lerp(-.2, 1.2, ((u - 1.2) * .45 + 10) % 1), alpha: a(.95) });
  texto(g, 'O sistema operacional agêntico do empresário', CX, 800 + sub(1.15), { size: 41, maxW: 640, lh: 1.24, alpha: a(1.15) });
  gline(g, [[CX - 300 * a(1.3), 912], [CX + 300 * a(1.3), 912]], { w: 2.4 }); D.sparkle(g, CX, 912, 20 * a(1.3) * (1 + .3 * Math.sin(T * 5)), { rot: T });
  const pb = seg(u, 1.4, 1.8), pul = 1 + .025 * Math.sin(T * 4.5);
  g.save(); g.translate(CX, 1010); g.scale(pul, pul); glow(g, 0, 0, 420, AZ, .3 * pb); placa(g, 0, 0, 660, 112, { p: pb, cor: AZ, s: 16 });
  texto(g, 'Testar grátis por 3 dias', 0, 17, { size: 48, weight: 700, cor: '#ffffff', alpha: seg(pb, .7, 1) }); g.restore();
  texto(g, 'Sem cartão de crédito', CX, 1132 + sub(1.75), { size: 40, alpha: a(1.75) });
  Ty.goldText(g, 'agentesgrok.com', CX, 1262 + sub(1.95), { size: 66, font: 'Josefin', weight: 700, sheen: lerp(-.2, 1.2, ((u - 2) * .5 + 10) % 1), alpha: a(1.95), track: 1 });
  texto(g, 'Para Mac com chip Apple (M1 ou mais novo)', CX, 1360 + sub(2.15), { size: 32, cor: C.ivoryD, alpha: a(2.15) });
  faiscas(g, T, [[CX - 300, 480], [CX + 300, 480], [CX - 330, 1262], [CX + 330, 1262]], 22 * luz);
  g.restore();
}
