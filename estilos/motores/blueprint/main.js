// meu-bot · motor "Blueprint" — o dia do dono como desenho técnico vivo numa folha de cianótipo (1080×1920, sem narração).
// Uma folha só. A "máquina do negócio" (funil-gargalo, manivela, bandeja de e-mails, pilha de contas, campainha, relógio) é a
// personagem; o dono é a sombra da mão com a caneta. Na virada ele escreve UMA frase, os balões de peça saem do desenho e viram
// os agentes azuis "mb". Tudo é função pura de t e guiado pelo roteiro.json (funciona sem ele).
import { camViva } from './camera-viva.js';
import * as D from './draw.js';
import { makePaper } from './paper.js';
const { W, H, g, f, ov, line, solid, hatch, dim, balloon, text, para, wrap, circ, ell, rect, rrect, xf, gearPts, S, LW, FONT, knock, fillV, TAU, vis } = D;

await Promise.all(['400 40px Architects', '400 40px B612', '700 40px B612', '400 40px B612Mono'].map(s => document.fonts.load(s)));
   // antes de tudo: as quebras de linha medem o texto
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const sm = x => { x = clamp(x); return x * x * (3 - 2 * x); };
const lerp = (a, b, k) => a + (b - a) * k;
const U = (t, t0, d) => clamp((t - t0) / d);
const backOut = x => { x = clamp(x); const c = 1.9; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
const rnd = s => { const x = Math.sin(s * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const UP = s => String(s).toLocaleUpperCase('pt-BR');
const cut = (s, n) => { s = String(s ?? ''); return s.length > n ? s.slice(0, n - 1) + '…' : s; };

// ——— roteiro ———
const RT = await fetch('./roteiro.json').then(r => r.ok ? r.json() : {}).catch(() => ({}));
const rt = RT.textos || {}, rn = RT.numeros || {}, rp = RT.placas || {};
const lista = (v, def, n, max) => def.map((d, i) => cut((Array.isArray(v) && v[i]) || d, max)).slice(0, n);
const int = (v, d, a, b) => Number.isFinite(+v) && v !== null && v !== '' ? Math.round(clamp(+v, a, b)) : d;
const TX = {
  ordem: rt.ordem || 'Responda quem perguntar preço e horário. Se pedirem desconto, me chame.',
  whatsapp: lista(rt.whatsapp, ['Qual o preço?', 'Tem horário hoje?', 'Oi, tudo bem?', 'Manda a proposta?', 'Abrem no sábado?', 'Cadê meu pedido?'], 6, 18),
  emails: lista(rt.emails, ['Proposta até sexta', 'Boleto em aberto', 'Pedido 1042', 'Reunião amanhã 9h'], 4, 22),
  conta: cut(rt.conta || 'Conta de luz', 16),
  cliente: cut(rt.cliente || 'Oi! Vocês têm horário amanhã à tarde?', 44),
  titulo: cut(rp.titulo || 'Um dia no seu negócio', 26), negocio: cut(rp.negocio || 'Seu negócio', 18),
  carimbo: cut(UP(rp.carimbo || 'Confirmado'), 11),
};
const NUM = { mensagens: int(rn.mensagens, 40, 2, 999), emails: int(rn.emails, 86, 2, 999), conta: int(rn.conta, 320, 1, 99999), espera: int(rn.espera, 47, 2, 99) };
const STAMPS = { verde: [.13, .60, .36], vermelho: [.76, .22, .17], preto: [.05, .06, .08] };
const STAMP_C = STAMPS[rp.carimboCor] || STAMPS.verde;
const reais = n => 'R$ ' + Math.round(n).toLocaleString('pt-BR');

// ——— linha do tempo ———
// tempo-base: as durações do tempos.json (o mix.py lê o mesmo arquivo). O filme inteiro é desenhado nele; roteiro.tempos entorta o relógio (fim do arquivo).
const TP = await fetch('./tempos.json').then(r => r.json());
const BASE = TP.cenas, OPC = TP.opcionais;
const ON = Object.fromEntries(BASE.map(([k]) => [k, !(OPC.includes(k) && RT.cenas && RT.cenas[k] === false)]));
for (const k of OPC) if (OPC.filter(o => ON[o]).length < TP.minimoOpcionais) ON[k] = true;          // a dor fica com pelo menos uma cena (e o filme com ≥ 40 s)
const T = {}; let acc = 0; for (const [k, d] of BASE) { T[k] = acc; if (ON[k]) acc += d; }
const DUR = acc;
const INF = 1e9, tOn = k => ON[k] ? T[k] : INF;          // cena desligada: nunca acontece

// ——— folha ———
const SW = 5800, SH = 7700;
const ST = { W: [2900, 3250], F: [2900, 4650], C: [4700, 1500], N: [4700, 3250], E: [4700, 4650] };
const OKC = [1100, 4900], TB = [2900, 6250];
// mapa de exposição (tau): painéis mais claros (desbotados) e mais carregados; 20 unidades por pixel
const ZONES = [
  [420, 560, 1900, 1420, .60], [640, 1440, 1560, 2330, .22], [280, 2230, 960, 3040, .62], [1200, 2230, 1960, 3040, .26], [330, 3060, 1440, 3920, .60], [1440, 3330, 1960, 3960, .24],
  [2380, 700, 3420, 1500, .90], [2380, 1540, 3420, 2460, .06],
  [2440, 2640, 3360, 3860, .86], [2440, 4040, 3360, 5260, .10], [4240, 900, 5160, 2080, .86], [4240, 2640, 5160, 3860, .10], [4240, 4040, 5160, 5260, .86],
  [600, 4240, 1600, 5460, .10], [560, 5490, 1640, 6500, .88], [2400, 5600, 3400, 6900, .74],
];
const toneC = document.createElement('canvas'); toneC.width = SW / 20; toneC.height = SH / 20;
{ const c = toneC.getContext('2d'); c.fillStyle = 'rgb(105,105,105)'; c.fillRect(0, 0, toneC.width, toneC.height); c.filter = 'blur(5px)';
  for (const [x0, y0, x1, y1, v] of ZONES) { const k = v * 255 | 0; c.fillStyle = `rgb(${k},${k},${k})`; c.fillRect(x0 / 20, y0 / 20, (x1 - x0) / 20, (y1 - y0) / 20); } }

// ——— planos (retângulo da folha que cabe na zona segura) e câmera viva ———
const M1 = [300, 820, 1950, 3920];
const PLANOS = {   // sombra: o dono se debruça sobre a folha (a sombra do corpo entra no quadro)
  abre: [[0, M1, { push: 1.0, ganho: .09, sombra: 1 }], [1.4, [640, 760, 1600, 1800]], [2.7, [760, 1740, 1500, 2420], { sombra: 1 }]],
  mensagens: [[0, [600, 620, 1640, 1700]], [1.8, [640, 1400, 1620, 1900], { sombra: 1 }]],
  emails: [[0, [300, 2240, 1010, 3070]], [1.8, [330, 2160, 930, 2700], { sombra: 1 }]],
  papeis: [[0, [1190, 2240, 1960, 3070]], [1.8, [1260, 2160, 1960, 2760], { sombra: 1 }]],
  espera: [[0, [380, 3080, 1430, 3900]], [1.8, [720, 3080, 1440, 3700], { sombra: 1 }]],
  noite: [[0, [1330, 3390, 1950, 3960]], [1.5, [520, 1320, 1780, 2480], { sombra: 1 }], [2.8, M1, { push: 1.09, ganho: -.09 }]],
  ordem: [[0, [2420, 800, 3380, 1500], { corte: true }], [2.6, [2440, 1340, 3360, 2300]]],
  agentes: [[0, [2440, 1900, 3360, 2330]], [1.0, [2380, 1500, 5220, 5300], { push: 1.0, ganho: .05 }]],
  stW: [[0, [2470, 2700, 3340, 3830]]], stF: [[0, [2470, 4100, 3340, 5230]]], stC: [[0, [4270, 950, 5140, 2060]]],
  stN: [[0, [4270, 2700, 5140, 3830]]], stE: [[0, [4270, 4100, 5140, 5230]]],
  ok: [[0, [650, 4250, 1550, 5440]], [1.7, [670, 4930, 1530, 5440], { sombra: 1 }], [3.2, [650, 4330, 1550, 5440], { push: 1.09, ganho: -.08 }]],
  alivio: [[0, [660, 5400, 1540, 5780]], [1.9, [2380, 2600, 5220, 5300], { push: 1.0, ganho: .08 }]],
  fim: [[0, [2440, 5620, 3360, 6880], { corte: true }], [2.1, [2460, 5720, 3340, 6880]], [3.8, [2440, 5620, 3360, 6880], { push: 1.0, ganho: .06 }]],
};
const SHOTS = [];
for (const [k, d] of BASE) if (ON[k]) PLANOS[k].forEach(([off, r, o = {}], i, a) => {
  const z = Math.min(900 / (r[2] - r[0]), 1290 / (r[3] - r[1])) / 1.09;
  const mx = 620 / z, my = 1060 / z;                       // não mostrar a mesa: a janela fica dentro da folha quando cabe
  const cx = mx * 2 < SW ? clamp((r[0] + r[2]) / 2 + 30 / z, mx, SW - mx) : SW / 2, cy = my * 2 < SH ? clamp((r[1] + r[3]) / 2 + 65 / z, my, SH - my) : SH / 2;
  SHOTS.push({ t0: T[k] + off, len: (i + 1 < a.length ? a[i + 1][0] : d) - off, z, cx, cy, ...o });
});
const WHIP = 0.2;
function camOf(s, t) {
  const c = camViva(t, { inicio: s.t0, dur: s.len, push: s.push ?? 1.0, pushGanho: s.ganho ?? .09, deriva: 15, roll: 1.5, folga: -50, passo: 99 });
  const z = s.z * c.S;
  return { x: s.cx + (c.tx - 540) / z, y: s.cy + (c.ty - 960) / z, z, r: c.roll * Math.PI / 180 };
}
function camAt(t) {
  let i = 0; while (i + 1 < SHOTS.length && SHOTS[i + 1].t0 <= t) i++;
  const s = SHOTS[i], c = camOf(s, t), u = (t - s.t0) / WHIP;
  if (i > 0 && u < 1 && !s.corte) { const p = camOf(SHOTS[i - 1], t), k = sm(u); return { x: lerp(p.x, c.x, k), y: lerp(p.y, c.y, k), z: Math.exp(lerp(Math.log(p.z), Math.log(c.z), k)), r: lerp(p.r, c.r, k) }; }
  return c;
}
// batida do carimbo: um tranco pequeno de câmera
const T_STAMP = T.ok + 3.3, T_TAP = T.ok + 2.45;
function nightAt(t) {
  if (t < T.ordem) return .58 * sm(U(t, T.noite + 2.7, .5));
  if (t < T.fim) return .62 * sm(U(t, T.alivio + 1.9, 1.0));
  return .36 * (1 - sm(U(t, T.fim + 2.05, .3)));          // no cartão final a luminária acende de novo
}
// o dono debruçado: sombra grande e macia do corpo (cabeça e ombro), presa ao quadro, entra e sai junto com o plano
function leanAt(t) {
  let i = 0; while (i + 1 < SHOTS.length && SHOTS[i + 1].t0 <= t) i++;
  const s = SHOTS[i], v = s.sombra || 0, u = (t - s.t0) / .3;
  return i > 0 && u < 1 && !s.corte ? lerp(SHOTS[i - 1].sombra || 0, v, sm(u)) : v;
}
function debrucado(t) {
  const k = leanAt(t); if (k <= .01) return;
  const ox = (1 - k) * 620 + 16 * Math.sin(t * 1.1), oy = (1 - k) * 760 + 12 * Math.cos(t * .9);
  f.setTransform(1, 0, 0, 1, ox, oy); f.globalCompositeOperation = 'lighter'; f.filter = 'blur(64px)'; f.fillStyle = `rgba(255,0,0,${.86})`;
  f.beginPath(); f.ellipse(800, 1790, 760, 640, -.12, 0, TAU); f.fill();
  f.beginPath(); f.ellipse(690 + 10 * Math.sin(t * .7), 1010, 265, 300, -.1, 0, TAU); f.fill();
  f.filter = 'none'; f.setTransform(1, 0, 0, 1, 0, 0);
}

// ——— peças comuns ———
function label(fig, sub, x, y, u = 1, o = {}) {
  text(fig, x, y, { size: o.size ?? 54, ls: 3, u: U(u, 0, .6) });
  if (u > .3) line([[x, y + 16], [x + (o.w ?? 360), y + 16]], { w: LW.det, u: U(u, .3, .4), nib: false });
  if (sub) wrap(sub, 23, o.maxW ?? 820, FONT.tech).forEach((l, i) => text(l, x, y + 52 + i * 32, { size: 23, font: FONT.tech, ls: 1.5, u: U(u, .5 + i * .15, .5), nib: false, v: .92 }));
}
function counter(x, y, w, h, val, lab, o = {}) {
  solid(rect(x, y, x + w, y + h), { w: LW.det, u: o.u }); if ((o.u ?? 1) < 1) return;
  line(rect(x + 7, y + 7, x + w - 7, y + h - 7), { w: LW.hair, closed: true });
  text(String(val), x + w / 2, y + h * .74, { size: h * .66, font: FONT.mono, align: 'center' });
  if (lab) text(lab, x, y - 14, { size: o.ls ?? 21, font: FONT.tech, ls: 2, weight: 700 });
}
function bubble(cx, cy, w, h, rot, str, o = {}) {
  const pts = xf(rrect(-w / 2, -h / 2, w / 2, h / 2, Math.min(h * .4, 30), 4), cx, cy, rot);
  const tail = xf(o.right ? [[w / 2 - 50, h / 2 - 2], [w / 2 - 16, h / 2 + 22], [w / 2 - 22, h / 2 - 2]] : [[-w / 2 + 22, h / 2 - 2], [-w / 2 + 16, h / 2 + 22], [-w / 2 + 50, h / 2 - 2]], cx, cy, rot);
  solid(tail, { w: LW.thin, fill: o.fill, u: o.u }); solid(pts, { w: o.w ?? LW.det, fill: o.fill, u: o.u });
  if ((o.u ?? 1) < 1) return;
  knock(xf(o.right ? [[w / 2 - 48, h / 2 - 4], [w / 2 - 23, h / 2 - 4], [w / 2 - 30, h / 2 + 4]] : [[-w / 2 + 23, h / 2 - 4], [-w / 2 + 48, h / 2 - 4], [-w / 2 + 30, h / 2 + 4]], cx, cy, rot));
  if (!str) return;
  const c = Math.cos(rot), s = Math.sin(rot), size = o.size ?? 23;
  if (D.cam.z * size < 9) { for (const dy of [-8, 8]) line(xf([[-w * .32, dy], [w * (dy < 0 ? .32 : .12), dy]], cx, cy, rot), { w: LW.hair, v: .8 }); return; }
  text(str, cx - s * -size * .34, cy + c * size * .34, { size, align: 'center', rot, v: o.fill ? 0 : 1 });
}
function envelope(cx, cy, w, h, rot, subj) {
  const P = xf(rect(-w / 2, -h / 2, w / 2, h / 2), cx, cy, rot);
  solid(P, { w: LW.det });
  line(xf([[-w / 2, -h / 2 + 46], [0, h * .22], [w / 2, -h / 2 + 46]], cx, cy, rot), { w: LW.thin });
  line(xf([[-w / 2, -h / 2 + 46], [w / 2, -h / 2 + 46]], cx, cy, rot), { w: LW.hair, v: .8 });
  if (subj && D.cam.z * 21 >= 9) { const q = xf([[-w / 2 + 14, -h / 2 + 32]], cx, cy, rot)[0]; text(subj, q[0], q[1], { size: 21, rot }); }
}
function tick(x, y, s, u) { line([[x, y], [x + s * .35, y + s * .4], [x + s, y - s * .5]], { w: LW.out, u }); }
// agente do meu-bot: o balão de peça que saiu do papel — quadrado azul #1f6feb com "mb", brilho e sombra caindo nas linhas
function token(x, y, size, o = {}) {
  const k = o.k ?? 1, rot = o.rot || 0, lift = o.lift ?? 1, a = o.a ?? 1; if (k <= 0 || a <= 0) return;
  const h = size / 2 * k;
  if (lift > 0) D.fxShadow(xf(rrect(-h, -h, h, h, h * .44, 5), x + 16 * lift, y + 24 * lift, rot), .5 * a, 7);
  D.camMatrix(ov, x, y, rot, k); ov.globalAlpha = a;
  const R = size * 1.25, gr = ov.createRadialGradient(0, 0, size * .3, 0, 0, R);
  gr.addColorStop(0, 'rgba(180,215,255,.34)'); gr.addColorStop(1, 'rgba(180,215,255,0)'); ov.fillStyle = gr; ov.fillRect(-R, -R, R * 2, R * 2);
  const s2 = size / 2; ov.beginPath(); ov.roundRect(-s2, -s2, size, size, size * .22);
  const bg = ov.createLinearGradient(-s2, -s2, s2, s2); bg.addColorStop(0, '#3b86f5'); bg.addColorStop(.45, '#1f6feb'); bg.addColorStop(1, '#195fcf'); ov.fillStyle = bg; ov.fill();
  ov.lineWidth = Math.max(2.2, size * .028); ov.strokeStyle = 'rgba(231,240,249,.96)'; ov.stroke();
  ov.fillStyle = '#fff'; ov.font = `700 ${size * .47}px B612`; ov.textAlign = 'center'; ov.textBaseline = 'middle'; ov.fillText('mb', 0, size * .03);
  ov.globalAlpha = 1; ov.setTransform(1, 0, 0, 1, 0, 0);
}

// ——— moldura e cabeçalho da folha ———
function moldura(t) {
  line(rect(90, 90, SW - 90, SH - 90), { w: LW.out, closed: true }); line(rect(112, 112, SW - 112, SH - 112), { w: LW.hair, closed: true });
  if (!vis(300, 150, SW - 300, 640)) return;
  text(UP(TX.titulo), SW / 2, 380, { size: 150, ls: 10, align: 'center' });
  line([[SW / 2 - 1250, 430], [SW / 2 + 1250, 430]], { w: LW.out }); line([[SW / 2 - 1250, 446], [SW / 2 + 1250, 446]], { w: LW.hair });
  text('FOLHA 01  ·  ' + UP(TX.negocio) + '  ·  ESCALA 1:1  ·  DESENHO SEM COTAS DE FOLGA', SW / 2, 510, { size: 40, font: FONT.tech, ls: 6, align: 'center' });
}

// ——— FIG. 1: a máquina do negócio em operação manual ———
const X1 = 1100, GY = 2060;
const SLOTS = []; { const rows = [1, 1, 1, 2, 3, 3, 4, 4, 5, 4]; rows.forEach((n, r) => { for (let j = 0; j < n; j++) SLOTS.push([X1 + (j - (n - 1) / 2) * 184 + (rnd(r * 7 + j) - .5) * (n > 1 ? 14 : 30), 1492 - r * 76, (rnd(r * 3 + j * 5) - .5) * .22]); }); }
const NB = SLOTS.length;
const bArr = k => k < 4 ? .35 + k * .62 : (ON.mensagens ? T.mensagens + (k - 4) / (NB - 4) * 3.0 : INF);
const nMsg = t => t >= T.stW ? Math.round(NUM.mensagens * (1 - sm(U(t, T.stW + .2, 1.7)))) : ON.mensagens ? Math.round(lerp(Math.min(6, NUM.mensagens), NUM.mensagens, U(t, T.mensagens + .1, 3.0))) : Math.min(6, NUM.mensagens);
function crankT(t) { const t1 = T.noite + 1.7; if (t < t1) return t; let x = t1 + .5 * (1 - Math.exp(-(t - t1) / .5)); if (t > T.agentes + 1) x += (t - T.agentes - 1) * .55; return x; }
function gearA(t) { const n = crankT(t) * 7, fl = Math.floor(n), fr = n - fl; return (fl + 1 - Math.pow(1 - fr, 2.4)) * TAU / 24; }
const handle = t => { const a = gearA(t); return [X1 + Math.cos(a) * 235, GY + Math.sin(a) * 235]; };
function pressure(t) { const t1 = T.noite + 1.7; if (t < t1) return lerp(.22, 1.0, t / t1) + .035 * Math.sin(t * 17) + .02 * Math.sin(t * 31); if (t < T.agentes) return lerp(1.14, .0, sm(U(t, t1 + .15, 1.2))) + .1 * Math.exp(-(t - t1) * 4) * Math.sin(t * 40); return .24 + .03 * Math.sin(t * 3); }
function hourAt(t) { return t < T.noite ? 8 + 10 * t / T.noite : 18 + 4 * sm(U(t, T.noite + .15, 1.25)) + .012 * (t - T.noite); }
const hhmm = h => { const m = Math.floor(h * 60 + 1e-6); return String(Math.floor(m / 60) % 24).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); };

function fig1(t) {
  if (!vis(250, 560, 2000, 4000)) return;
  const a0 = t;                                   // tempos de traçado (ordem de prancheta: eixos → contornos → detalhe → cotas → balões)
  line([[X1, 640], [X1, 3080]], { w: LW.hair, dash: 'center', dashOff: -t * 170, v: .7, u: U(a0, 0, .45) });
  line([[330, GY], [1900, GY]], { w: LW.hair, dash: 'center', dashOff: t * 170, v: .6, u: U(a0, .1, .45) });
  line(rect(270, 600, 1990, 3990), { w: LW.thin, closed: true, dash: 'phantom', dashOff: -t * 170, v: .7, u: U(a0, 0, .8), nib: false });
  const uo = U(a0, .12, .6), ud = U(a0, .45, .6), uc = U(a0, .8, .6), ub = U(a0, 1.0, .6);
  const calm = t > T.noite + 1.7 ? 0 : 1, p = pressure(t);
  // funil de entrada + gargalo
  if (vis(500, 500, 2000, 1900)) {
    knock([[650, 900], [1550, 900], [1550, 960], [1160, 1560], [1160, 1770], [1040, 1770], [1040, 1560], [650, 960]]);
    hatch([[650, 900], [680, 900], [680, 955], [1066, 1552], [1066, 1770], [1040, 1770], [1040, 1560], [650, 960]], { sp: 10, u: ud });
    hatch([[1550, 900], [1520, 900], [1520, 955], [1134, 1552], [1134, 1770], [1160, 1770], [1160, 1560], [1550, 960]], { sp: 10, u: ud });
    line([[650, 900], [650, 960], [1040, 1560], [1040, 1770]], { w: LW.out, u: uo }); line([[1550, 900], [1550, 960], [1160, 1560], [1160, 1770]], { w: LW.out, u: uo });
    line([[680, 900], [680, 955], [1066, 1552], [1066, 1770]], { w: LW.thin, u: uo, nib: false }); line([[1520, 900], [1520, 955], [1134, 1552], [1134, 1770]], { w: LW.thin, u: uo, nib: false });
    line([[620, 900], [690, 900]], { w: LW.out, u: uo, nib: false }); line([[1510, 900], [1580, 900]], { w: LW.out, u: uo, nib: false });
    // mensagens: caem, empilham e se espremem no gargalo
    for (let k = 0; k < NB; k++) {
      const ta = bArr(k); if (t < ta - .6) continue;
      if (t > T.stW + .25 + (NB - 1 - k) * .055) continue;                    // o agente do WhatsApp esvazia a fila
      const [sx, sy, sr] = SLOTS[k], q = U(t, ta - .6, .6), land = t - ta;
      const y = lerp(sy - 900 - k * 9, sy, q * q) - (land > 0 ? 16 * Math.exp(-land * 7) * Math.abs(Math.sin(land * 16)) : 0);
      const sq = calm * p * (land > 0 ? 1 : 0);
      bubble(sx + sq * 3.2 * Math.sin(t * 9 + k * 2.1) + (1 - q) * (rnd(k) - .5) * 240, y + sq * 2.6 * Math.sin(t * 11 + k), 174, 60, sr + sq * .05 * Math.sin(t * 7 + k * 1.7) + (1 - q) * (rnd(k + 9) - .5), TX.whatsapp[k % 6], { right: k % 2 === 1, size: 19 });
    }
    // contador da fila
    if (uc > 0) counter(640, 1530, 290, 150, nMsg(t), 'MENSAGENS NA FILA', { u: uc });
    // manômetro
    if (ud > 0) {
      const mx = 1470, my = 1590, r = 118;
      line([[1160, 1660], [1290, 1660], [1290, my], [mx - r, my]], { w: LW.det, u: ud });
      solid(circ(mx, my, r), { u: ud }); line(circ(mx, my, r - 12), { w: LW.hair, u: ud, nib: false });
      if (ud >= 1) {
        const A = v => (-225 + 270 * v) * Math.PI / 180;
        for (let i = 0; i <= 10; i++) { const a = A(i / 10); line([[mx + Math.cos(a) * (r - 14), my + Math.sin(a) * (r - 14)], [mx + Math.cos(a) * (r - (i % 5 ? 30 : 42)), my + Math.sin(a) * (r - (i % 5 ? 30 : 42))]], { w: i % 5 ? LW.hair : LW.det }); }
        const zone = [...circ(mx, my, r - 16, 10, A(.8), A(1)), ...circ(mx, my, r - 46, 10, A(1), A(.8))]; fillV(zone, .0); hatch(zone, { sp: 7, v: 1 }); line(zone, { w: LW.hair, closed: true });
        const an = A(clamp(p, 0, 1.16)); line([[mx - Math.cos(an) * 20, my - Math.sin(an) * 20], [mx + Math.cos(an) * (r - 34), my + Math.sin(an) * (r - 34)]], { w: LW.out });
        fillV(circ(mx, my, 10, 16), 1); text('PRESSÃO', mx, my + 64, { size: 20, font: FONT.tech, ls: 2, align: 'center', weight: 700 });
      }
    }
    if (ub > 0) {
      const ux = U(ub, .2, .8); line([[1330, 1832], [1190, 1740]], { w: LW.thin, u: ux }); if (ux >= 1) D.arrow([1176, 1731], [.835, .55], 22, 7);
      text('GARGALO: VOCÊ', 1342, 1852, { size: 44, u: U(ub, .4, .6) });
      balloon([760, 1010], [520, 880], 1, { u: ub });
      text('FIG. 1', 330, 1900, { size: 84, ls: 4, u: ub }); line([[330, 1920], [610, 1920]], { w: LW.det, u: ub, nib: false });
      text('OPERAÇÃO MANUAL', 330, 1966, { size: 27, font: FONT.tech, ls: 4, u: ub, nib: false });
      text('TUDO PASSA', 330, 2150, { size: 38, u: U(a0, 1.5, .4) }); text('POR VOCÊ.', 330, 2198, { size: 38, u: U(a0, 1.8, .4) });
    }
  }
  // manivela e engrenagens (andam dente a dente, como um escapamento)
  if (vis(700, 1700, 1800, 2460)) {
    const th = gearA(t), hp = handle(t);
    line([[1040, 1770], [1040, 1850]], { w: LW.det, u: uo, nib: false }); line([[1160, 1770], [1160, 1850]], { w: LW.det, u: uo, nib: false });
    hatch(rect(840, 2296, 1620, 2336), { sp: 12, u: ud }); line([[820, 2296], [1640, 2296]], { w: LW.out, u: uo });
    solid(gearPts(X1 + 259, GY, 12, 14.5, -th * 2 + TAU / 24), { u: uo, w: LW.det }); line(circ(X1 + 259, GY, 30), { w: LW.thin, u: uo, nib: false });
    solid(gearPts(X1, GY, 24, 14.5, th), { u: uo }); line(circ(X1, GY, 120), { w: LW.hair, u: ud, nib: false, dash: 'hidden' });
    if (ud > 0) for (let i = 0; i < 6; i++) { const a = th + i * TAU / 6; line([[X1 + Math.cos(a) * 44, GY + Math.sin(a) * 44], [X1 + Math.cos(a) * 138, GY + Math.sin(a) * 138]], { w: LW.thin, u: ud, nib: false }); }
    solid(circ(X1, GY, 44), { w: LW.det, u: uo }); solid(circ(X1 + 259, GY, 13, 14), { w: LW.thin, u: uo });
    if (ud > 0) {
      const dx = Math.cos(th), dy = Math.sin(th), n = [-dy * 17, dx * 17];
      solid([[X1 + n[0], GY + n[1]], [hp[0] + n[0], hp[1] + n[1]], [hp[0] - n[0], hp[1] - n[1]], [X1 - n[0], GY - n[1]]], { w: LW.det, u: ud });
      solid(circ(hp[0], hp[1], 34, 24), { u: ud }); fillV(circ(hp[0], hp[1], 10, 12), 1); fillV(circ(X1, GY, 12, 12), 1);
      line(circ(X1, GY, 235, 60), { w: LW.hair, dash: 'phantom', v: .55, u: ud, nib: false });
    }
    if (ub > 0) { balloon([X1 - 120, GY + 120], [820, 2230], 2, { u: ub }); dim([X1, GY], hp, 0, '', { u: 0 }); }
    if (uc > 0) text('1 VOLTA = 1 TAREFA', 1390, 2262, { size: 27, u: uc });
  }
  // bandeja de e-mails
  if (vis(280, 2100, 1050, 3080)) {
    const bx = 600, by = 2950, te = tOn('emails');
    line([[390, by - 100], [390, by], [810, by], [810, by - 100]], { w: LW.out, u: uo }); hatch(rect(390, by, 810, by + 22), { sp: 9, u: ud });
    let top = by;
    for (let k = 0; k < 12; k++) {
      const ta = k < 2 ? .9 + k * .5 : te + .1 + (k - 2) * .22; if (t < ta - .45) continue;
      const q = sm(U(t, ta - .45, .45)), fall = k >= 10 ? U(t, te + 2.55 + (k - 10) * .3, .7) : 0;
      let x = bx + (rnd(k + 20) - .5) * 80, y = by - 96 - k * 44, r = (rnd(k + 31) - .5) * .26;
      x = lerp(x - 620, x, q); y = lerp(y - 260, y, q) - Math.sin(q * Math.PI) * 120; r += (1 - q) * -1.2;
      if (fall > 0) { x += 300 * fall; y = lerp(y, by - 70 - (k - 10) * 30, fall * fall) - Math.sin(fall * Math.PI) * 60; r += fall * (1.45 + (k - 10) * .2); }
      else if (q >= 1) top = Math.min(top, y - 85);
      const wob = ON.emails && t > te && t < T.noite + 1.7 ? Math.sin(t * 8 + k) * .012 * k : 0;
      envelope(x + wob * 60, y, 290, 170, r + wob, UP(TX.emails[k % 4]));
    }
    const ne = ON.emails ? Math.round(lerp(Math.min(3, NUM.emails), NUM.emails, U(t, te + .1, 2.5))) : Math.min(3, NUM.emails);
    if (uc > 0) { dim([345, by], [345, top], -34, String(ne), { u: uc, size: 30 }); text('NÃO LIDOS', 322, by + 62, { size: 21, font: FONT.tech, ls: 2, weight: 700, u: uc, nib: false }); }
    if (ub > 0) { balloon([790, by - 60], [940, 2560], 3, { u: ub }); text('CAIXA DE ENTRADA', 480, by + 62, { size: 30, u: ub }); }
  }
  // pilha de contas
  if (vis(1150, 2100, 2000, 3080)) {
    const bx = 1650, by = 2950, tp = tOn('papeis'), tl = t - (tp + 2.45);
    const n = ON.papeis ? Math.round(lerp(8, 36, U(t, tp, 2.1))) : 8;
    const lean = ON.papeis ? 70 * Math.pow(U(t, tp + .5, 1.9), 2) + 7 * Math.sin(t * 9) * U(t, tp + .5, 1) * (tl > 0 ? Math.exp(-tl * 3) : 1) : 0;
    line([[1440, by], [1900, by]], { w: LW.out, u: uo }); hatch(rect(1440, by, 1900, by + 22), { sp: 9, u: ud });
    let top = by;
    if (uo > 0) for (let k = 0; k < n; k++) {
      let x = bx + (rnd(k + 50) - .5) * 22 + lean * Math.pow(k / 36, 1.8), y = by - 7 - k * 13, r = 0;
      if (k >= 15 && tl > 0) { const q = U(tl, (k - 15) * .018, .7), e = q * q; x = lerp(x, bx + 60 + (k - 15) * 9 - rnd(k) * 30, e) + q * 40; y = lerp(y, by - 7 - ((k - 15) % 5) * 13 - (k > 25 ? 40 : 0), e) - Math.sin(q * Math.PI) * 60; r = (rnd(k + 3) - .3) * 1.1 * Math.sin(q * Math.PI) + (rnd(k + 8) - .5) * .12 * q; if (q < 1 || k <= 25) top = Math.min(top, by - 15 * 13); }
      else top = Math.min(top, y - 7);
      solid(xf(rect(-185, -6, 185, 6), x, y, r), { w: LW.thin });
    }
    if (ON.papeis && t > tp + .15) {   // a conta que vence
      const q = backOut(U(t, tp + .15, .4)), cx = 1352, cy = 2700, r = -.1 + (1 - q) * .5 + .02 * Math.sin(t * 6);
      const P = xf(rect(-118, -150, 118, 150), cx, cy - (1 - q) * 300, r); solid(P, { w: LW.det });
      const at = (x, y) => xf([[x, y]], cx, cy - (1 - q) * 300, r)[0];
      let a = at(0, -100); text(UP(TX.conta), a[0], a[1], { size: 21, align: 'center', rot: r, font: FONT.tech, weight: 700 });
      a = at(0, -78); line([at(-96, -78), at(96, -78)], { w: LW.hair });
      a = at(0, 10); text(reais(NUM.conta * sm(U(t, tp + .45, 1.1))), a[0], a[1], { size: 50, align: 'center', rot: r });
      a = at(0, 84); text('VENCE HOJE', a[0], a[1], { size: 24, align: 'center', rot: r, font: FONT.tech, ls: 2 });
      line([at(-80, 104), at(80, 104)], { w: LW.hair }); line([at(-80, 112), at(80, 112)], { w: LW.hair });
    }
    if (uc > 0) dim([1905, by], [1905, top], 34, String(Math.round((by - top) / 13)), { u: uc, size: 30 });
    if (ub > 0) { balloon([1500, by - 30], [1300, 2500], 4, { u: ub }); text('CONTAS A PAGAR', 1500, by + 62, { size: 30, u: ub }); }
  }
  // campainha do balcão, cliente esperando, relógio
  if (vis(330, 3040, 2000, 4000)) {
    const te = tOn('espera'), ring = ON.espera && t > te && t < te + 3.6 ? 1 : 0, ph = ((t - te) * 2.5) % 1, bxj = ring * 4 * Math.sin(t * 60) * (1 - ph);
    const bx = 620 + bxj, by = 3700;
    solid([...ell(bx, by, 150, 138, 0, 30, Math.PI, TAU), [bx + 150, by]], { u: uo }); solid(rect(bx - 180, by, bx + 180, by + 30), { w: LW.det, u: uo }); hatch(rect(bx - 180, by, bx + 180, by + 30), { sp: 8, u: ud });
    const press = ring * 14 * (ph < .25 ? Math.sin(ph * 4 * Math.PI) : 0);
    solid(rect(bx - 16, by - 178 + press, bx + 16, by - 136), { w: LW.det, u: uo }); solid(ell(bx, by - 180 + press, 32, 12), { w: LW.det, u: uo });
    line(ell(bx, by - 30, 130, 100, 0, 20, Math.PI * 1.15, Math.PI * 1.45), { w: LW.hair, u: ud, nib: false });
    if (ring) for (let i = 0; i < 3; i++) { const q = (ph + i / 3) % 1, r = 180 + q * 150; line(circ(620, by - 60, r, 16, -Math.PI * .8, -Math.PI * .58), { w: LW.thin, v: 1 - q }); line(circ(620, by - 60, r, 16, -Math.PI * .42, -Math.PI * .2), { w: LW.thin, v: 1 - q }); }
    if (ub > 0) { balloon([bx - 100, by - 70], [420, 3440], 5, { u: ub }); text('BALCÃO', 620, by + 84, { size: 30, align: 'center', u: ub }); }
    if (ON.espera && t > te) {
      const s = t - te, q = backOut(U(s, 0, .35)), L = wrap(TX.cliente, 31, 560);
      const bh = 70 + L.length * 44, cy = 3150 + bh / 2, jit = 2 * Math.sin(t * 13) * (s < 2.2 ? 1 : 0);
      if (q > 0) { bubble(1080 + jit, cy + (1 - q) * 40, 640 * q, bh * q, 0, '', { w: LW.out });
        if (q > .95) { L.forEach((l, i) => text(l, 800, cy - bh / 2 + 62 + i * 44, { size: 31, u: U(s, .3 + i * .25, .4) })); for (let i = 0; i < 3; i++) fillV(circ(1310 + i * 24, cy + bh / 2 - 26 - 6 * Math.max(0, Math.sin(t * 9 - i * .9)), 6, 10), 1); } }
      text('CLIENTE ESPERANDO HÁ', 770, cy + bh / 2 + 76, { size: 22, font: FONT.tech, ls: 2, weight: 700, u: U(s, .4, .4), nib: false });
      if (s > .5) counter(1130, cy + bh / 2 + 34, 150, 64, Math.round(NUM.espera * sm(U(s, .5, 1.9))), '', {}), text('MIN', 1296, cy + bh / 2 + 80, { size: 24, font: FONT.tech, weight: 700 });
      const sx = U(s, 2.1, .35);   // foi embora: a mensagem é riscada
      if (sx > 0) { line([[780, cy - bh / 2 + 14], [1380, cy + bh / 2 - 14]], { w: LW.out, u: sx }); line([[1380, cy - bh / 2 + 14], [780, cy + bh / 2 - 14]], { w: LW.out, u: U(s, 2.35, .3) });
        text('JÁ FECHOU COM OUTRO.', 830, 3520, { size: 40, u: U(s, 2.55, .6) }); line([[830, 3538], [1290, 3538]], { w: LW.thin, u: U(s, 3.0, .3), nib: false }); }
    }
    // relógio
    const cx = 1640, cy = 3640, r = 165, h = hourAt(t);
    solid(circ(cx, cy, r), { u: uo }); line(circ(cx, cy, r - 14), { w: LW.hair, u: ud, nib: false });
    if (ud >= 1) {
      for (let i = 0; i < 12; i++) { const a = i * TAU / 12; line([[cx + Math.cos(a) * (r - 18), cy + Math.sin(a) * (r - 18)], [cx + Math.cos(a) * (r - (i % 3 ? 34 : 50)), cy + Math.sin(a) * (r - (i % 3 ? 34 : 50))]], { w: i % 3 ? LW.thin : LW.out }); }
      const ah = (h % 12) / 12 * TAU - Math.PI / 2, am = (h % 1) * TAU - Math.PI / 2, as = t * TAU / 4;
      line([[cx, cy], [cx + Math.cos(ah) * 78, cy + Math.sin(ah) * 78]], { w: LW.out * 1.5 }); line([[cx, cy], [cx + Math.cos(am) * 118, cy + Math.sin(am) * 118]], { w: LW.out });
      if (t < T.noite + 1.7 || t > T.agentes) line([[cx - Math.cos(as) * 20, cy - Math.sin(as) * 20], [cx + Math.cos(as) * 128, cy + Math.sin(as) * 128]], { w: LW.hair });
      fillV(circ(cx, cy, 9, 12), 1);
      counter(cx - 130, cy + r + 34, 260, 92, hhmm(h), '', {});
    }
    if (ub > 0) balloon([cx + 110, cy - 110], [1870, 3440], 6, { u: ub });
  }
}

// ——— FIG. 2: a ordem (uma frase) e a central do meu-bot ———
const ORD = wrap(TX.ordem, 48, 790), ORD_LH = 68, ORD_Y0 = 1245 - (ORD.length - 1) * ORD_LH / 2;
const ordU = t => U(t, T.ordem + .3, 2.3);
const BAL = i => [2500 + 200 * i, 2140];
const NOMES = ['WHATSAPP', 'FINANCEIRO', 'CRM', 'NAVEGADOR', 'GMAIL'];
let penTip = [2500, 1200];
function fig2(t) {
  if (!vis(2350, 720, 3450, 2360)) return;
  const s = t - T.ordem;
  line(rect(2400, 790, 3400, 2330), { w: LW.thin, closed: true, dash: 'phantom', dashOff: -t * 170, v: .75 });
  label('FIG. 2 · A ORDEM', 'VOCÊ ESCREVE UMA FRASE. O AGENTE FAZ O TRABALHO.', 2440, 880, 1, { w: 470 });
  // caixa da ordem (campo de texto com régua dupla)
  solid(rect(2440, 1010, 3360, 1440), { w: LW.out }); line(rect(2452, 1022, 3348, 1428), { w: LW.hair, closed: true });
  line([[2452, 1082], [3348, 1082]], { w: LW.thin }); text('ORDEM', 2476, 1064, { size: 26, font: FONT.tech, weight: 700, ls: 4 }); text('1 FRASE', 3324, 1064, { size: 22, font: FONT.tech, ls: 2, align: 'right' });
  const u = s < 0 ? 0 : ordU(t), tip = para(ORD, 2490, ORD_Y0, ORD_LH, u, { size: 48 });
  penTip = tip || (u <= 0 ? [2490, ORD_Y0 - 14] : [3290, 1395]);
  if (s > 0 && u < 1 && !tip) line([[2490, ORD_Y0 - 46], [2490, ORD_Y0 + 8]], { w: LW.det, v: .5 + .5 * Math.sin(t * 14) });
  // tecla "enviar": é tocada quando a frase termina
  const sent = s - 2.75, k = sent > 0 ? 1 : 0;
  solid(rrect(3210, 1356, 3330, 1412, 14, 3), { w: LW.det, fill: k ? Math.max(.0, 1 - sent * 2.5) || false : false }); line([[3240, 1384], [3296, 1384]], { w: LW.det }); D.arrow([3302, 1384], [-1, 0], 18, 8);
  // tubo da ordem até a central, com o pulso descendo
  line([[2900, 1440], [2900, 1620]], { w: LW.out }); line([[2876, 1440], [2876, 1620]], { w: LW.hair }); line([[2924, 1440], [2924, 1620]], { w: LW.hair });
  if (sent > 0) for (let i = 0; i < 4; i++) { const q = ((sent * 1.6 + i / 4) % 1); fillV(circ(2900, 1440 + q * 180, 9 * Math.sin(q * Math.PI) + 2, 10), 1); }
  // central meu-bot
  const pulse = sent > 0 ? Math.exp(-sent * 3) : 0;
  solid(rrect(2580, 1620, 3220, 1900, 36), { w: LW.out }); line(rrect(2596, 1636, 3204, 1884, 26), { w: LW.hair, closed: true });
  if (pulse > .02) line(rrect(2580 - 30 * (1 - pulse), 1620 - 30 * (1 - pulse), 3220 + 30 * (1 - pulse), 1900 + 30 * (1 - pulse), 44), { w: LW.thin, closed: true, v: pulse });
  text('meu-bot', 2900, 1778, { size: 108, font: FONT.tech, weight: 700, align: 'center' }); text('AGENTES · 5 UN.', 2900, 1846, { size: 24, font: FONT.tech, ls: 5, align: 'center' });
  hatch(rect(2580, 1900, 3220, 1926), { sp: 9 }); line([[2580, 1926], [3220, 1926]], { w: LW.det });
  // balões de peça 1–5 (os agentes ainda no papel) — depois sobra a marca clara de onde saíram
  for (let i = 0; i < 5; i++) {
    const [bx, by] = BAL(i), from = [2700 + i * 100, 1926], gone = t > T.agentes + .15 + i * .14;
    if (!gone) balloon(from, [bx, by], i + 1, { r: 58 });
    else { line([from, [bx, by - 58]], { w: LW.hair, v: .7 }); fillV(rrect(bx - 58, by - 58, bx + 58, by + 58, 26, 4), .09); line(rrect(bx - 58, by - 58, bx + 58, by + 58, 26, 4), { w: LW.hair, closed: true, v: .4, dash: 'hidden' }); }
    text(NOMES[i], bx, by + 104, { size: 21, font: FONT.tech, ls: 1, align: 'center', weight: 700 });
  }
}

// ——— agentes ———
const HOME = [[3215, 3480], [3225, 4860], [5020, 1350], [5040, 3560], [4420, 4990]], STK = ['stW', 'stF', 'stC', 'stN', 'stE'];
const WORK = [null, null, null, null, null];
function borda(q) {   // caminho em volta do cartão final (fora dos textos)
  const hw = 470, hh = 642, P = 2 * (2 * hw + 2 * hh); let d = ((q % 1) + 1) % 1 * P;
  if (d < 2 * hw) return [TB[0] - hw + d, TB[1] - hh]; d -= 2 * hw; if (d < 2 * hh) return [TB[0] + hw, TB[1] - hh + d]; d -= 2 * hh;
  if (d < 2 * hw) return [TB[0] + hw - d, TB[1] + hh]; d -= 2 * hw; return [TB[0] - hw, TB[1] + hh - d];
}
function agentes(t) {
  for (let i = 0; i < 5; i++) {
    const tp = T.agentes + .15 + i * .14; if (t < tp) continue;
    const [bx, by] = BAL(i), tf = T.agentes + 1.0 + i * .09, pop = backOut(U(t, tp, .32));
    const hov = [HOME[i][0] + 16 * Math.sin(t * 2.3 + i * 1.3), HOME[i][1] + 13 * Math.cos(t * 2.9 + i)];
    let x = bx + 5 * Math.sin(t * 9 + i), y = by - 34 * sm(U(t, tp, .4)) + 5 * Math.cos(t * 8 + i), rot = .1 * Math.sin(t * 6 + i), lift = sm(U(t, tp, .4));
    const q = sm(U(t, tf, 1.15));
    if (q > 0) { const mx = (bx + hov[0]) / 2 + (i - 2) * 90, my = Math.min(by, hov[1]) - 260 + i * 30, a = 1 - q;
      x = a * a * x + 2 * a * q * mx + q * q * hov[0]; y = a * a * y + 2 * a * q * my + q * q * hov[1]; rot += Math.sin(q * Math.PI) * .5 * (i % 2 ? 1 : -1); }
    // trabalhando: a ponta do agente segue o que está sendo escrito no posto
    const s = t - T[STK[i]], wk = sm(U(s, 0, .3)) * (1 - sm(U(s, 2.05, .35)));
    if (wk > 0 && WORK[i]) { x = lerp(x, WORK[i][0] + 120, wk); y = lerp(y, WORK[i][1] + 100, wk); if (wk > .5) line([[x - 50, y - 50], WORK[i]], { w: LW.det }); }
    // noite: seguem trabalhando, em ronda pelos postos
    const nq = sm(U(t, T.alivio + 1.3, 1.0)) * (1 - sm(U(t, T.fim - .25, .5)));
    if (nq > 0) { const a = t * (1.5 + i * .13) + i * 1.9; x = lerp(x, HOME[i][0] - (i === 4 ? -160 : 240) + 300 * Math.cos(a), nq); y = lerp(y, HOME[i][1] - 150 + 330 * Math.sin(a * .8 + i), nq); rot += nq * .2 * Math.sin(a * 2); }
    // cartão final: dão a volta na moldura, sem passar pelos textos
    const fq = t > T.fim - .3 ? (t < T.fim ? 0 : 1) : 0;
    if (t >= T.fim) { const b = borda(i / 5 + (t - T.fim) * .045 + .06), e = backOut(U(t, T.fim + .1 + i * .08, .5)); x = b[0] + 6 * Math.sin(t * 5 + i); y = b[1] + 6 * Math.cos(t * 4 + i); rot = .12 * Math.sin(t * 3 + i * 2); token(x, y, 104, { k: e, rot, lift: 1 }); continue; }
    if (fq) continue;
    token(x, y, 116, { k: pop * (1 + .05 * Math.sin(t * 7 + i)), rot, lift });
  }
}

// ——— postos (FIG. 3–7) ———
const dimv = on => on ? 1 : .8;
function stW(t) {
  const [cx, cy] = ST.W; if (!vis(cx - 450, cy - 580, cx + 450, cy + 600)) return;
  const s = t - T.stW;
  line(rect(cx - 448, cy - 565, cx + 448, cy + 600), { w: LW.thin, closed: true, dash: 'phantom', dashOff: -t * 170, v: .75 });
  label('FIG. 3 · WHATSAPP', 'ATENDE NA HORA, COM AS SUAS REGRAS.', cx - 420, cy - 480, 1, { w: 500 });
  solid(rrect(cx - 420, cy - 380, cx + 110, cy + 560, 44), { w: LW.out }); line(rrect(cx - 400, cy - 360, cx + 90, cy + 540, 30), { w: LW.hair, closed: true });
  line([[cx - 400, cy - 280], [cx + 90, cy - 280]], { w: LW.thin }); solid(circ(cx - 350, cy - 320, 24, 20), { w: LW.thin }); text('ANA', cx - 310, cy - 308, { size: 30 });
  line([[cx - 200, cy + 510], [cx - 110, cy + 510]], { w: LW.det });
  const B = [[0, 'Oi! Vocês têm horário amanhã à tarde?', -1e3, 0], [1, 'Olá, Ana! Temos às 14h e às 16h. Qual fica melhor para você?', .2, .65], [0, '16h', 1.0, 0], [1, 'Pronto, reservado para amanhã às 16h. Te mando um lembrete de manhã.', 1.2, .75]];
  let y = cy - 250, tip = [cx - 150, cy];
  for (const [out, str, t0, dw] of B) {
    const L = wrap(str, 23, 320), bw = Math.min(360, Math.max(...L.map(l => D.textW(l, 23))) + 44), bh = 34 + L.length * 31, bx = out ? cx + 70 - bw / 2 : cx - 380 + bw / 2;
    if (s > t0) { const q = out ? 1 : backOut(U(s, t0, .25));
      bubble(bx, y + bh / 2, bw * q, bh * q, 0, '', { right: !!out, fill: out ? .13 : false, w: LW.det });
      if (q > .95) { const tp = para(L, bx - bw / 2 + 22, y + 40, 31, out ? U(s, t0 + .05, dw) : 1, { size: 23, nib: !!out }); if (tp) tip = tp; else if (out && s < t0 + dw + .2) tip = [bx + bw / 2 - 30, y + bh - 20]; } }
    y += bh + 34;
  }
  WORK[0] = tip;
  counter(cx + 180, cy - 330, 240, 130, nMsg(Math.max(t, T.stW - 1)), 'FILA', {});
  const v = NUM.mensagens ? nMsg(Math.max(t, T.stW - 1)) / NUM.mensagens : 0;
  solid(rect(cx + 180, cy - 160, cx + 420, cy - 120), { w: LW.det }); hatch(rect(cx + 180, cy - 160, cx + 180 + 240 * v, cy - 120), { sp: 8, off: t * 30 });
  text('SE PEDIREM DESCONTO,', cx + 160, cy - 60, { size: 21, v: .95 }); text('O AGENTE TE CHAMA.', cx + 160, cy - 30, { size: 21, v: .95 });
}
function stF(t) {
  const [cx, cy] = ST.F; if (!vis(cx - 450, cy - 580, cx + 450, cy + 600)) return;
  const s = t - T.stF;
  line(rect(cx - 448, cy - 565, cx + 448, cy + 600), { w: LW.thin, closed: true, dash: 'phantom', dashOff: -t * 170, v: .75 });
  label('FIG. 4 · FINANCEIRO', '“PAGUEI ' + UP(reais(320)) + ' DE LUZ HOJE.”', cx - 420, cy - 480, 1, { w: 530 });
  const x0 = cx - 420, x1 = cx + 420, y0 = cy - 370, rh = 82;
  solid(rect(x0, y0, x1, y0 + rh * 4), { w: LW.out });
  for (let i = 1; i < 4; i++) line([[x0, y0 + rh * i], [x1, y0 + rh * i]], { w: i === 1 ? LW.det : LW.hair });
  line([[x0 + 170, y0], [x0 + 170, y0 + rh * 4]], { w: LW.hair }); line([[x1 - 230, y0], [x1 - 230, y0 + rh * 4]], { w: LW.hair });
  [['DATA', x0 + 20], ['LANÇAMENTO', x0 + 190], ['VALOR', x1 - 210]].forEach(([l, x]) => text(l, x, y0 + 52, { size: 23, font: FONT.tech, weight: 700, ls: 2 }));
  const ry = y0 + rh + 56; let tip = [x0 + 60, ry];
  const a = U(s, .15, .2), b = U(s, .35, .55), c = U(s, .9, .3);
  text('HOJE', x0 + 20, ry, { size: 32, u: a }); if (a > 0 && a < 1) tip = [x0 + 20 + 90 * a, ry - 10];
  text('LUZ · CONTAS DA EMPRESA', x0 + 190, ry, { size: 27, u: b }); if (b > 0 && b < 1) tip = [x0 + 190 + 400 * b, ry - 10];
  if (c > 0) { text(reais(320 * sm(U(s, .9, .6))), x1 - 20, ry, { size: 36, align: 'right' }); if (s < 1.5) tip = [x1 - 30, ry - 10]; }
  if (s > 1.45) { tick(x1 + 18, ry - 14, 34, U(s, 1.45, .2)); }
  // energia: outubro × novembro
  const by = cy + 480, h2 = 300 * sm(U(s, 1.1, .8)), h1 = 300 / 1.12;
  line([[x0 + 40, by], [x1 - 40, by]], { w: LW.out }); text('ENERGIA', x0 + 40, cy + 40, { size: 25, font: FONT.tech, weight: 700, ls: 4 });
  solid(rect(cx - 280, by - h1, cx - 110, by), { w: LW.det }); hatch(rect(cx - 280, by - h1, cx - 110, by), { sp: 14, v: .7 });
  if (s > 1.1) { solid(rect(cx - 30, by - h2, cx + 140, by), { w: LW.out }); hatch(rect(cx - 30, by - h2, cx + 140, by), { sp: 9, off: t * 24 }); text(reais(940 * sm(U(s, 1.1, .8))), cx + 55, by - h2 - 18, { size: 34, align: 'center' }); if (s < 1.95) tip = [cx + 55, by - h2]; }
  text('OUT', cx - 195, by + 40, { size: 26, align: 'center' }); text('NOV', cx + 55, by + 40, { size: 26, align: 'center' });
  if (s > 1.7) dim([cx + 190, by - h1], [cx + 190, by - 300], 50, '+12%', { u: U(s, 1.7, .4), size: 30 });
  if (s > 1.7) line([[cx - 110, by - h1], [cx + 190, by - h1]], { w: LW.hair, dash: 'hidden', u: U(s, 1.7, .3), nib: false });
  WORK[1] = tip;
}
function stC(t) {
  const [cx, cy] = ST.C; if (!vis(cx - 450, cy - 580, cx + 450, cy + 600)) return;
  const s = t - T.stC;
  line(rect(cx - 448, cy - 565, cx + 448, cy + 600), { w: LW.thin, closed: true, dash: 'phantom', dashOff: -t * 170, v: .75 });
  label('FIG. 5 · CRM', '“ANOTE QUE A ANA QUER A PROPOSTA ATÉ SEXTA.”', cx - 420, cy - 480, 1, { w: 350 });
  for (let k = 2; k >= 1; k--) { const o = k * 26; solid([[cx - 400 + o, cy - 330 - o], [cx - 250 + o, cy - 330 - o], [cx - 230 + o, cy - 290 - o], [cx + 200 + o, cy - 290 - o], [cx + 200 + o, cy + 80], [cx - 400 + o, cy + 80]], { w: LW.thin, v: .8 }); }
  const lift = 44 * backOut(U(s, .05, .4)), yy = cy - lift;   // a ficha da Ana sobe da gaveta
  solid([[cx - 400, yy - 330], [cx - 200, yy - 330], [cx - 180, yy - 285], [cx + 200, yy - 285], [cx + 200, cy + 80], [cx - 400, cy + 80]], { w: LW.out });
  text('ANA', cx - 380, yy - 292, { size: 30, font: FONT.tech, weight: 700, ls: 3 });
  let tip = [cx - 300, yy - 180];
  [['CLIENTE:', 'ANA', .3], ['QUER:', 'A PROPOSTA', .7], ['PRAZO:', 'ATÉ SEXTA', 1.1]].forEach(([k, v, t0], i) => {
    const y = yy - 190 + i * 92; text(k, cx - 370, y, { size: 22, font: FONT.tech, ls: 2 }); line([[cx - 240, y + 10], [cx + 170, y + 10]], { w: LW.hair, v: .7 });
    const u = U(s, t0, .35); text(v, cx - 230, y, { size: 40, u }); if (u > 0 && u < 1) tip = [cx - 230 + D.textW(v, 40) * u, y - 14];
  });
  solid(rect(cx - 430, cy + 80, cx + 290, cy + 150), { w: LW.out }); hatch(rect(cx - 430, cy + 80, cx + 290, cy + 150), { sp: 11 }); solid(rrect(cx - 130, cy + 98, cx - 10, cy + 132, 12, 3), { w: LW.det });
  // semana: a sexta é circulada
  ['SEG', 'TER', 'QUA', 'QUI', 'SEX'].forEach((d, i) => { const x = cx - 420 + i * 150; solid(rect(x, cy + 230, x + 150, cy + 340), { w: LW.det }); text(d, x + 75, cy + 300, { size: 34, align: 'center' }); });
  const uc = U(s, 1.5, .4); if (uc > 0) { const E = ell(cx + 255, cy + 285, 96, 72, -.1, 40, -2, -2 + TAU * 1.06); line(E, { w: LW.out, u: uc }); if (uc < 1) tip = D.trunc(E, uc)[1] || tip; }
  if (s > 1.85) tick(cx + 215, cy + 420, 44, U(s, 1.85, .2)), text('ANOTADO', cx + 80, cy + 432, { size: 26, font: FONT.tech, weight: 700, ls: 2, align: 'right', u: U(s, 1.8, .3), nib: false });
  WORK[2] = tip;
}
function stN(t) {
  const [cx, cy] = ST.N; if (!vis(cx - 450, cy - 580, cx + 450, cy + 600)) return;
  const s = t - T.stN;
  line(rect(cx - 448, cy - 565, cx + 448, cy + 600), { w: LW.thin, closed: true, dash: 'phantom', dashOff: -t * 170, v: .75 });
  label('FIG. 6 · NAVEGADOR', '“VEJA NO SITE DO FORNECEDOR SE O PEDIDO 1042 JÁ SAIU.”', cx - 420, cy - 480, 1, { w: 530 });
  const x0 = cx - 420, x1 = cx + 290, y0 = cy - 340, y1 = cy + 420;
  solid(rrect(x0, y0, x1, y1, 26), { w: LW.out }); line([[x0, y0 + 84], [x1, y0 + 84]], { w: LW.det });
  for (let i = 0; i < 3; i++) solid(circ(x0 + 40 + i * 34, y0 + 42, 11, 14), { w: LW.thin });
  solid(rrect(x0 + 150, y0 + 18, x1 - 24, y0 + 66, 22, 3), { w: LW.thin }); text('SITE DO FORNECEDOR', x0 + 176, y0 + 51, { size: 22, font: FONT.tech, ls: 2, u: U(s, .1, .4) });
  let tip = [x0 + 176 + 300 * U(s, .1, .4), y0 + 44];
  const a = U(s, .5, .3); text('PEDIDO 1042', x0 + 50, y0 + 190, { size: 56, u: a }); if (a > 0 && a < 1) tip = [x0 + 50 + 330 * a, y0 + 170];
  // trilha: pedido → saiu 9h40 → entrega quinta
  const ty = y0 + 330, xs = [x0 + 90, cx - 65, x1 - 90], pr = sm(U(s, .8, .9));
  line([[xs[0], ty], [xs[2], ty]], { w: LW.hair, dash: 'hidden' }); line([[xs[0], ty], [lerp(xs[0], xs[1], pr), ty]], { w: LW.out });
  if (pr > 0 && pr < 1) tip = [lerp(xs[0], xs[1], pr), ty];
  xs.forEach((x, i) => { const on = i === 0 ? s > .7 : i === 1 ? pr >= 1 : false; solid(circ(x, ty, 26, 22), { w: LW.det, fill: on ? 1 : false }); if (i === 2) line(circ(x, ty, 14, 16), { w: LW.hair, dash: 'dot' }); });
  if (pr >= 1) { const q = (t * 1.4) % 1; line(circ(xs[1], ty, 30 + q * 30, 22), { w: LW.thin, v: 1 - q }); }
  text('PEDIDO', xs[0], ty + 74, { size: 23, font: FONT.tech, align: 'center', ls: 1 }); text('SAIU', xs[1], ty + 74, { size: 23, font: FONT.tech, align: 'center', ls: 1, weight: 700 }); text('ENTREGA', xs[2], ty + 74, { size: 23, font: FONT.tech, align: 'center', ls: 1 });
  const b = U(s, 1.45, .35), c = U(s, 1.8, .35);
  text('SAIU HOJE ÀS 9H40.', x0 + 50, y0 + 540, { size: 42, u: b }); if (b > 0 && b < 1) tip = [x0 + 50 + 400 * b, y0 + 525];
  text('ENTREGA PREVISTA: QUINTA.', x0 + 50, y0 + 610, { size: 34, u: c }); if (c > 0 && c < 1) tip = [x0 + 50 + 440 * c, y0 + 598];
  if (s > 2.1) tip = [x0 + 500, y0 + 598];
  WORK[3] = tip;
}
function stE(t) {
  const [cx, cy] = ST.E; if (!vis(cx - 450, cy - 580, cx + 450, cy + 600)) return;
  const s = t - T.stE;
  line(rect(cx - 448, cy - 565, cx + 448, cy + 600), { w: LW.thin, closed: true, dash: 'phantom', dashOff: -t * 170, v: .75 });
  label('FIG. 7 · GMAIL', '“RESUMA OS E-MAILS DE HOJE E ME DIGA O QUE É URGENTE.”', cx - 420, cy - 480, 1, { w: 390, maxW: 780 });
  const nx0 = cx - 70, nx1 = cx + 425, ny0 = cy - 340;
  solid(rect(nx0, ny0, nx1, cy + 300), { w: LW.out }); line([[nx0, ny0 + 74], [nx1, ny0 + 74]], { w: LW.det }); text('RESUMO DE HOJE', nx0 + 24, ny0 + 50, { size: 25, font: FONT.tech, weight: 700, ls: 3 });
  let tip = [nx0 + 60, ny0 + 140];
  for (let i = 0; i < 4; i++) {
    const t0 = .25 + i * .42, q = sm(U(s, t0, .4)), y = ny0 + 148 + i * 132;
    // envelope sai da pilha bagunçada e entra na pilha em ordem
    const mx = cx - 290 + (rnd(i + 70) - .5) * 120, my = cy - 240 + i * 34 + (rnd(i + 80) - .5) * 60, mr = (rnd(i + 90) - .5) * 1.1;
    envelope(lerp(mx, cx - 260, q), lerp(my, cy + 300 - i * 50, q) - Math.sin(q * Math.PI) * 70, 250, 150, lerp(mr, 0, q), '');
    const u = U(s, t0 + .1, .32); solid(rect(nx0 + 24, y - 28, nx0 + 56, y + 4), { w: LW.thin });
    text(UP(TX.emails[i]), nx0 + 72, y, { size: 25, u }); if (u > 0 && u < 1) tip = [nx0 + 72 + D.textW(UP(TX.emails[i]), 25) * u, y - 10];
    if (u >= 1) { if (i === 0) { fillV(rect(nx0 + 72, y + 18, nx0 + 222, y + 58), 1); text('URGENTE', nx0 + 147, y + 47, { size: 22, font: FONT.tech, weight: 700, ls: 2, align: 'center', v: 0 }); line([[nx0 + 28, y - 24], [nx0 + 52, y]], { w: LW.det }); line([[nx0 + 52, y - 24], [nx0 + 28, y]], { w: LW.det }); }
      else { text('DEPOIS', nx0 + 72, y + 46, { size: 21, font: FONT.tech, ls: 2, v: .85 }); tick(nx0 + 30, y - 12, 20, 1); } }
  }
  line([[cx - 400, cy + 380], [cx - 120, cy + 380]], { w: LW.out }); hatch(rect(cx - 400, cy + 380, cx - 120, cy + 400), { sp: 8 });
  WORK[4] = tip;
}

// ——— "Nada importante sem o seu OK": o cartão Aguardando você ———
const OKL = wrap('A Ana pediu a proposta. Montei com a sua tabela: R$\u00a02.400 em 3\u00a0vezes. Envio?', 52, 780);
function okCard(t) {
  const [cx, cy] = OKC; if (!vis(cx - 520, cy - 700, cx + 520, cy + 820)) return;
  const s = t - T.ok;
  text('NADA IMPORTANTE', cx - 430, cy - 590, { size: 50, ls: 2, u: U(s, .0, .35) }); text('SEM O SEU OK', cx - 430, cy - 532, { size: 50, ls: 2, u: U(s, .3, .3) });
  const uo = U(s, .05, .45);
  solid(rect(cx - 430, cy - 480, cx + 430, cy + 520), { w: LW.out, u: uo, fill: .05 }); if (uo < 1) return;
  line(rect(cx - 416, cy - 466, cx + 416, cy + 506), { w: LW.hair, closed: true }); line(rect(cx - 452, cy - 502, cx + 452, cy + 542), { w: LW.thin, closed: true, dash: 'phantom', dashOff: -t * 170, v: .75 });
  line([[cx - 416, cy - 370], [cx + 416, cy - 370]], { w: LW.det });
  // ampulheta: a areia corre enquanto espera
  const hx = cx - 366, hy = cy - 418, fl = s < 2.45 ? 1 : 0;
  line([[hx - 20, hy - 28], [hx + 20, hy - 28], [hx - 20, hy + 28], [hx + 20, hy + 28]], { w: LW.det, closed: true }); if (fl) line([[hx, hy - 4], [hx, hy + 22]], { w: LW.hair, dash: 'dot', dashOff: -t * 40 });
  text('AGUARDANDO VOCÊ', cx - 320, cy - 402, { size: 42, font: FONT.tech, weight: 700, ls: 4, u: U(s, .4, .4), nib: false });
  para(OKL, cx - 385, cy - 280, 76, U(s, .55, .95), { size: 52 });
  // botões
  const press = s > 2.45 ? 1 : 0, dip = press ? 6 * Math.exp(-(s - 2.45) * 9) : 0;
  const b1 = rrect(cx - 390 + dip, cy + 340 + dip, cx - 15 - dip, cy + 458 - dip, 24, 4), b2 = rrect(cx + 15, cy + 340, cx + 390, cy + 458, 24, 4), ub = U(s, 1.3, .35);
  solid(b1, { w: LW.out, u: ub, fill: press ? 1 : .16 }); solid(b2, { w: LW.det, u: ub });
  if (ub >= 1) { text('Confirmar', cx - 202, cy + 416, { size: 46, font: FONT.tech, weight: 700, align: 'center', v: press ? 0 : 1 }); text('Recusar', cx + 202, cy + 416, { size: 46, font: FONT.tech, align: 'center', v: press ? .55 : 1 });
    if (!press) { const q = (t * 1.3) % 1; line(rrect(cx - 390 - 16 * q, cy + 340 - 16 * q, cx - 15 + 16 * q, cy + 458 + 16 * q, 30, 4), { w: LW.thin, closed: true, v: 1 - q }); }
    else { const q = U(s, 2.45, .5); if (q < 1) line(rrect(cx - 390 - 60 * q, cy + 340 - 60 * q, cx - 15 + 60 * q, cy + 458 + 60 * q, 40, 4), { w: LW.det, closed: true, v: 1 - q }); } }
  // carimbo: a única cor fora do azul, usada uma vez
  const ts = t - T_STAMP; if (ts > 0) D.stamp(cx + 130, cy + 190, .92 + .5 * Math.exp(-ts * 22), Math.min(1, ts * 12), TX.carimbo);
  if (ts > .25) text('PROPOSTA ENVIADA À ANA.', cx - 385, cy + 290, { size: 30, u: U(ts, .25, .5) });
  // relógio de ponto: a saída
  const sa = t - T.alivio;
  if (sa > -.2) { const u = U(sa, 0, .4); solid(rect(cx - 430, cy + 590, cx + 430, cy + 740), { w: LW.out, u }); if (u >= 1) { line([[cx - 60, cy + 590], [cx - 60, cy + 740]], { w: LW.hair });
    text('SAÍDA', cx - 400, cy + 650, { size: 30, font: FONT.tech, weight: 700, ls: 6 }); text('VOCÊ VAI PARA CASA.', cx - 400, cy + 706, { size: 30, u: U(sa, .6, .7) });
    text(hhmm(17 + 52 / 60 + 8 / 60 * sm(U(sa, .3, 1.1))), cx + 185, cy + 700, { size: 96, font: FONT.mono, align: 'center' }); } }
}
// nota da noite, no meio dos postos
function notaNoite(t) {
  const s = t - (T.alivio + 2.0); if (s < 0 || !vis(3380, 3500, 4260, 4300)) return;
  ['TRABALHA', 'ENQUANTO', 'VOCÊ DORME.'].forEach((l, i) => text(l, 3800, 3840 + i * 150, { size: 124, align: 'center', u: U(s, .1 + i * .35, .4) }));
  line([[3440, 4190], [4160, 4190]], { w: LW.out, u: U(s, 1.2, .4), nib: false }); line([[3440, 4208], [4160, 4208]], { w: LW.hair, u: U(s, 1.3, .4), nib: false });
}

// ——— cartão final: o carimbo (legenda) da folha ———
function cartaoFinal(t) {
  const [cx, cy] = TB; if (!vis(cx - 560, cy - 720, cx + 560, cy + 720)) return;
  const s = t - T.fim, x0 = cx - 440, x1 = cx + 440, y0 = cy - 610, y1 = cy + 610, da = -t * 170;
  solid(rect(x0, y0, x1, y1), { w: LW.out * 1.3, fill: .045 }); line(rect(x0 + 16, y0 + 16, x1 - 16, y1 - 16), { w: LW.hair, closed: true });
  line(rect(x0 - 26, y0 - 26, x1 + 26, y1 + 26), { w: LW.thin, closed: true, dash: 'phantom', dashOff: da, v: .8 });
  for (const y of [cy - 150, cy + 30, cy + 350, cy + 492]) line([[x0 + 16, y], [x1 - 16, y]], { w: LW.thin, u: U(s, .05, .4), nib: false });
  for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const px = cx + sx * 400, py = cy + sy * 570; line([[px - 14, py], [px + 14, py]], { w: LW.hair }); line([[px, py - 14], [px, py + 14]], { w: LW.hair }); }
  if (s < 0) return;
  // ícone: quadrado azul #1f6feb com "mb" branco
  const ki = backOut(U(s, .1, .45)); token(cx, cy - 420, 216, { k: ki * (1 + .018 * Math.sin(t * 2.6)), rot: .02 * Math.sin(t * 1.7), lift: .7 });
  for (let i = 0; i < 2; i++) { const q = ((t * .45 + i * .5) % 1); line(circ(cx, cy - 420, 150 + q * 70, 40), { w: LW.hair, v: (1 - q) * .8 * ki, dash: 'dot', dashOff: da }); }
  text('meu-bot', cx, cy - 188, { size: 128, font: FONT.tech, weight: 700, align: 'center', u: U(s, .3, .4) });
  text('O sistema operacional', cx, cy - 82, { size: 47, align: 'center', u: U(s, .6, .3) }); text('agêntico do empresário', cx, cy - 22, { size: 47, align: 'center', u: U(s, .85, .3) });
  const ub = U(s, 1.0, .35), pu = .5 + .5 * Math.sin(t * 3.2);
  solid(rrect(cx - 392, cy + 82, cx + 392, cy + 226, 30, 5), { w: LW.out, u: ub, fill: 1 });
  if (ub >= 1) { text('Testar grátis por 3 dias', cx, cy + 173, { size: 55, font: FONT.tech, weight: 700, align: 'center', v: 0 });
    line(rrect(cx - 392 - 8 - 6 * pu, cy + 82 - 8 - 6 * pu, cx + 392 + 8 + 6 * pu, cy + 226 + 8 + 6 * pu, 36, 5), { w: LW.thin, closed: true, v: .5 + .5 * pu }); }
  text('Sem cartão de crédito', cx, cy + 306, { size: 46, align: 'center', u: U(s, 1.25, .3) });
  text('agentesgrok.com', cx, cy + 448, { size: 80, font: FONT.tech, weight: 700, align: 'center', u: U(s, 1.45, .35) });
  text('Para Mac com chip Apple (M1 ou mais novo)', cx, cy + 562, { size: 34, font: FONT.tech, align: 'center', u: U(s, 1.7, .35), nib: false });
}

// ——— a mão do dono (sombra com a caneta) ———
const HAND = [];
{ const add = (t0, fn) => HAND.push([t0, fn]);
  add(0, t => { const h = handle(t), q = sm(U(t, .5, .6)); return [lerp(1900, h[0], q), lerp(3100, h[1], q), .95, .1, .3 * (1 - q)]; });
  if (ON.mensagens) add(T.mensagens + 1.7, t => [X1 + 16 * Math.sin(t * 9), 1500 + 46 * Math.sin(t * 14), 1, .35, 0]);
  if (ON.emails) add(T.emails - .1, t => [640 + 60 * Math.sin(t * 5.2), 2420 + 110 * Math.abs(Math.sin(t * 3.4)), 1, -.1, .1]);
  if (ON.papeis) add(T.papeis - .1, t => [1690 + 70 * Math.pow(U(t, T.papeis + .5, 1.9), 2) + 8 * Math.sin(t * 21), 2520 - 40 * U(t, T.papeis, 2) + 200 * sm(U(t, T.papeis + 2.45, .5)) + 5 * Math.sin(t * 17), 1, .2, 0]);
  if (ON.espera) add(T.espera - .1, t => [1200 + 150 * Math.sin(t * 2.6), 3560 + 34 * Math.sin(t * 7.3), 1, .1, .15]);
  add(T.noite - .05, t => [1640 + 60 * Math.sin(t * 3), 3760 + 20 * Math.sin(t * 5), .9, .2, .3]);
  add(T.noite + 1.3, t => { const h = handle(t), d = sm(U(t, T.noite + 2.0, 1.6)); return [h[0] + d * 160, h[1] + d * 380, 1 - d * .55, .1 + d * .5, d * .8]; });
  add(T.ordem - .01, t => [penTip[0], penTip[1], 1, 0, 0]);
  add(T.ordem + 2.72, t => { const q = sm(U(t, T.ordem + 2.72, .22)), d = sm(U(t, T.ordem + 3.1, .9)); return [lerp(penTip[0], 3270, q) + d * 500, lerp(penTip[1], 1384, q) + d * 500, 1 - d, 0, d]; });
  add(T.ok + 1.5, t => { const q = sm(U(t, T.ok + 1.6, .7)), tap = Math.exp(-Math.pow((t - T_TAP) * 9, 2)), d = sm(U(t, T_STAMP - .3, .5)); return [lerp(1900, OKC[0] - 190, q) + d * 380, lerp(5900, OKC[1] + 405, q) + d * 300, q * (1 - d * .4), .05, .35 * (1 - tap) + d * .5]; });
  add(T.alivio, t => { const d = sm(U(t, T.alivio + .2, 1.5)); return [OKC[0] + 190 + d * 700, OKC[1] + 705 + d * 600, .6 * (1 - d), .05 + d * .3, .85 + d]; });
}
function mao(t) {
  let i = 0; while (i + 1 < HAND.length && HAND[i + 1][0] <= t) i++;
  let h = HAND[i][1](t); const u = (t - HAND[i][0]) / .32;
  if (i > 0 && u < 1) { const p = HAND[i - 1][1](t), k = sm(u); h = h.map((v, j) => lerp(p[j], v, k)); }
  if (h[2] > .01) D.handShadow(h[0], h[1], h[2], h[3], 1.7, h[4]);
}

// ——— quadro ———
const comp = makePaper(document.getElementById('c'), W, H, toneC);
function render(t) {
  t = clamp(t, 0, DUR - 1e-4);
  const c = camAt(t), ts = t - T_STAMP, tt = t - T_TAP;
  if (ts > 0 && ts < .4) { const k = Math.exp(-ts * 11); c.y += 16 * k * Math.cos(ts * 55) / c.z; c.r += .006 * k * Math.sin(ts * 48); c.z *= 1 + .022 * k; }
  if (tt > 0 && tt < .3) c.z *= 1 + .008 * Math.exp(-tt * 14);
  D.setCam(c); D.clear();
  moldura(t); fig1(t); fig2(t); stW(t); stF(t); stC(t); stN(t); stE(t); okCard(t); notaNoite(t); cartaoFinal(t);
  agentes(t); mao(t); debrucado(t); D.nibs();
  comp(D.inkC, D.fxC, D.ovC, { sheet: [SW, SH], cam: c, seed: 5, night: nightAt(t), stampC: STAMP_C });
}
// minutagem: o relógio real entortado por cena para o tempo-base (a mesma conta do mix.py, em relogio.py)
const { relogio } = await import('./relogio.js');
const REL = relogio(BASE.filter(([k]) => ON[k]).map(([k, d]) => ({ id: k, d })), RT.tempos);
window.DUR = REL.dur; window.render = t => render(REL.paraBase(t)); window.T = T; window.SHOTS = SHOTS;
window.MARCAS = REL.marcas({ ...Object.fromEntries(BASE.filter(([k]) => ON[k]).map(([k]) => [k, T[k]])), ...Object.fromEntries(Object.entries(TP.marcas || {}).filter(([, [k]]) => ON[k]).map(([n, [k, dt]]) => [n, T[k] + dt])) });
window.READY = true;
