// meu-bot · motor "Rhythm Game Show" (vertical 1080×1920, 30 fps). Canvas 2D, render(t) é função pura de t.
// O filme é um programa de auditório em rodadas: o dono perde cada rodada do dia, escreve uma frase, os agentes do
// meu-bot vencem as rodadas deles, ele confirma a proposta da Ana e vai dormir. Tudo cai na grade de grade.json
// (a mesma tabela que o mix.py usa para o som), então imagem e som não se desencontram.
const W = 1080, H = 1920, INK = '#1B1B1B', CREAM = '#FFF6E5', MB = '#1f6feb';
const K = { yellow: '#FFD23F', orange: '#FF8C42', red: '#FF5A5F', pink: '#FF8FB1', green: '#5BD68A', lime: '#C6F16D', sky: '#8ED1FC',
  purple: '#6B4FBB', teal: '#3FB8AF', navy: '#26264A', wood: '#C98A52', woodD: '#8E5530', gray: '#C3CAD9', white: '#FFFFFF', blush: '#FF9FBE' };
const cv = document.getElementById('c'), X = cv.getContext('2d');

// ——— roteiro (opcional) + grade ———
const RT = await fetch('./roteiro.json').then(r => r.ok ? r.json() : {}).catch(() => ({}));
const G = await fetch('./grade.json').then(r => r.json());
const T = RT.textos || {}, EL = RT.elenco || {}, PL = RT.placas || {};
const B = 60 / G.bpm;
const OPC = G.segs.filter(s => s[2]).map(s => s[0]);
let on = OPC.filter(k => !(RT.cenas && RT.cenas[k] === false));
for (const k of OPC) if (on.length < G.minRodadas && !on.includes(k)) on.push(k);   // pelo menos 2 rodadas (40 s)
on = OPC.filter(k => on.includes(k));
const SEGS = []; { let acc = 0; for (const [k, n, opt] of G.segs) { if (opt && !on.includes(k)) continue; SEGS.push({ k, b0: acc, n, t0: acc * B, t1: (acc + n) * B }); acc += n; } }
const DUR = SEGS[SEGS.length - 1].t1;
const EV = k => G.ev[k] || [];
const evB = (k, name) => EV(k).filter(e => e[1] === name).map(e => e[0]);
const run = (k, lb) => { const r = EV(k).find(e => e[1] === 'typerun'); return r ? clamp((lb - r[0]) / r[2]) : 1; };
const PW = { land: .02, slam: .045, stamp: .03, jingle: .03, buzz: .03, msg: .008, mail: .014, paper: .007, pip: .01, pop: .008, cheer: .03, send: .035, press: .04, fanfare: .03, crash: .04, huff: .012, score: .015, coin: .012, brass: .02, foot: .006 };
const PUNCH = [];
for (const s of SEGS) for (const [b, n] of EV(s.k)) if (PW[n]) PUNCH.push([s.t0 + b * B, PW[n]]);

// ——— textos (com padrões) ———
const cut = (s, n) => (s = String(s ?? '')).length > n ? s.slice(0, n - 1).trimEnd() + '…' : s;
const list = (a, d, n, len) => (Array.isArray(a) && a.length ? a : d).slice(0, n).map(s => cut(s, len));
const TX = {
  titulo: cut(T.titulo || 'VOCÊ CONTRA O DIA', 32).toUpperCase(),
  ordem: T.ordem || 'Responda quem perguntar preço e horário. Se pedirem desconto, me chame.',
  whats: list(T.whatsapp, ['Qual o preço?', 'Tem horário hoje?', 'Oi?? Alguém aí?', 'Faz desconto?', 'Abre no sábado?', 'Responde, por favor!'], 6, 22),
  emails: list(T.emails, ['Orçamento urgente', 'Boleto vencendo', 'Reunião amanhã', 'Nota fiscal', 'Re: Re: Proposta', 'Pedido do fornecedor', 'Cobrança', 'Reclamação'], 8, 20),
  contas: list(T.contas, ['LUZ', 'ALUGUEL', 'FORNECEDOR', 'INTERNET', 'IMPOSTO', 'ÁGUA'], 6, 11).map(s => s.toUpperCase()),
  rod: Object.assign({ whats: 'MENSAGENS', emails: 'E-MAILS', contas: 'CONTAS', espera: 'CLIENTE ESPERANDO' }, T.rodadas || {}),
  loja: cut(PL.loja || 'ATENDIMENTO', 14).toUpperCase(),
};
const VOCE = Object.assign({ pele: '#FFD1A8', camisa: K.red, cabelo: '#4A3020', estilo: 'curto', oculos: false, gravata: true, nome: 'VOCÊ' }, EL.voce || {});
const CLI = Object.assign({ pele: '#C98E62', camisa: K.yellow, cabelo: '#2B1B12', estilo: 'longo', oculos: false, gravata: false, nome: 'CLIENTE' }, EL.cliente || {});
VOCE.nome = cut(VOCE.nome, 10).toUpperCase(); CLI.nome = cut(CLI.nome, 10).toUpperCase();

// ——— utilidades ———
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, u) => a + (b - a) * u, seg = (x, a, b) => clamp((x - a) / (b - a));
const Ez = { in: u => u * u * u, out: u => 1 - (1 - u) ** 3, io: u => u < .5 ? 4 * u * u * u : 1 - (-2 * u + 2) ** 3 / 2, back: u => { const c1 = 1.9, c3 = c1 + 1; return 1 + c3 * (u - 1) ** 3 + c1 * (u - 1) ** 2; } };
const rnd = i => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const D2R = Math.PI / 180;
const hop = (lb, h, ph = 0) => { const f = ((lb + ph) % 1 + 1) % 1; return -h * 4 * f * (1 - f); };            // salto por batida
const sqAt = (lb, hits, amt = .14) => { let s = 1; for (const h of hits) { const d = (lb - h) * B; if (d >= 0 && d < .35) s *= 1 - amt * Math.exp(-d * 9) * Math.cos(d * 30); } return s; };
const down = lb => 1 - .06 * Math.exp(-(((lb % 1) + 1) % 1) * B * 16);                                           // squash pequeno em cada batida
const popU = (lb, b0, d = .5) => lb < b0 ? 0 : Ez.back(seg(lb, b0, b0 + d));
const near = (lb, list, w = .5) => list.some(b => lb >= b && lb < b + w);
const last = (lb, list) => { let r = null; for (const b of list) if (b <= lb) r = b; return r; };

// ——— kit de desenho: tinta, sombra dura, letreiros ———
const rr = (x, y, w, h, r) => { X.beginPath(); X.roundRect(x, y, w, h, r); };
function ink(fill, lw = 8) { if (fill) { X.fillStyle = fill; X.fill(); } if (lw) { X.lineWidth = lw; X.strokeStyle = INK; X.lineJoin = 'round'; X.lineCap = 'round'; X.stroke(); } }
function box(x, y, w, h, r, fill, sh = 14, lw = 8) { rr(x + sh, y + sh, w, h, r); X.fillStyle = INK; X.fill(); rr(x, y, w, h, r); ink(fill, lw); }
const font = (sz, w = 700) => { X.font = `${w} ${sz}px Fredoka`; };
const tw = (s, sz, w = 700) => { font(sz, w); return X.measureText(s).width; };
function tel(s, x, y, sz, fill = '#fff', o = {}) {   // letreiro: tinta por baixo (≈14% do corpo), cor por cima
  const { w = 700, align = 'center', sw = .14, maxW = 0, stroke = INK } = o;
  font(sz, w); if (maxW) { const m = X.measureText(s).width; if (m > maxW) { sz *= maxW / m; font(sz, w); } }
  X.textAlign = align; X.textBaseline = 'middle';
  if (sw) { X.lineWidth = sz * sw * 2; X.strokeStyle = stroke; X.lineJoin = 'round'; X.strokeText(s, x, y); }
  X.fillStyle = fill; X.fillText(s, x, y); return sz;
}
function txt(s, x, y, sz, fill = INK, w = 600, align = 'left') { font(sz, w); X.textAlign = align; X.textBaseline = 'middle'; X.fillStyle = fill; X.fillText(s, x, y); }
function wrap(s, maxW, sz, w = 600) {
  font(sz, w); const L = []; let cur = '';
  for (const wd of String(s).split(/\s+/)) { const tr = cur ? cur + ' ' + wd : wd; if (X.measureText(tr).width > maxW && cur) { L.push(cur); cur = wd; } else cur = tr; }
  if (cur) L.push(cur); return L;
}
function typed(lines, u) { const tot = lines.reduce((a, l) => a + l.length + 1, 0); let r = Math.floor(u * tot + 1e-6); const out = []; for (const l of lines) { if (r <= 0) break; out.push(l.slice(0, r)); r -= l.length + 1; } return out; }
function chars(s, x, y, sz, fill, lb, b0, st = 1 / 16, o = {}) {   // título letra a letra, cada uma salta no seu 1/16
  const maxW = o.maxW || 900; let size = sz; if (tw(s, size) > maxW) size *= maxW / tw(s, size);
  const total = tw(s, size); let cx = x - total / 2; const g = [...s];
  const x0 = cx;
  for (const pass of [0, 1]) {   // contornos de todas as letras primeiro, depois o miolo (uma letra não come a vizinha)
    cx = x0;
    g.forEach((c, i) => { const cw = tw(c, size); const u = popU(lb, b0 + i * st, .5); if (u > 0) { X.save(); X.translate(cx + cw / 2, y); X.scale(u, u); tel(c, 0, 0, size, pass ? fill : 'rgba(0,0,0,0)', { sw: pass ? 0 : (o.sw ?? .16) }); X.restore(); } cx += cw; });
  }
}

// ——— cenários: fundo chapado + padrão do mesmo tom, chão com linha de tinta ———
function bg(c) { X.fillStyle = c; X.fillRect(-300, -300, W + 600, H + 600); }
function stripes(c, w, ang, off) { X.save(); X.translate(W / 2, H / 2); X.rotate(ang); X.fillStyle = c; const R = 1700, o = ((off % (2 * w)) + 2 * w) % (2 * w); for (let x = -R - 2 * w + o; x < R; x += 2 * w) X.fillRect(x, -R, w, 2 * R); X.restore(); }
function dots(c, step, r, off) { X.fillStyle = c; for (let j = -2; j * step < H + 2 * step; j++) for (let i = -2; i * step < W + 2 * step; i++) { const x = i * step + (((j % 2) + 2) % 2 ? step / 2 : 0) + (off % step), y = j * step + ((off * .5) % step); X.beginPath(); X.arc(x, y, r, 0, 7); X.fill(); } }
function rays(cx, cy, n, c, rot) { X.fillStyle = c; for (let i = 0; i < n; i++) { const a = rot + i * 2 * Math.PI / n, da = Math.PI / n; X.beginPath(); X.moveTo(cx, cy); X.lineTo(cx + 4000 * Math.cos(a), cy + 4000 * Math.sin(a)); X.lineTo(cx + 4000 * Math.cos(a + da), cy + 4000 * Math.sin(a + da)); X.closePath(); X.fill(); } }
function floor(y, c) { X.fillStyle = c; X.fillRect(-300, y, W + 600, H); X.save(); X.beginPath(); X.rect(-300, y, W + 600, H); X.clip(); X.globalAlpha = .3; stripes('#000', 70, .6, -FT * 160); X.globalAlpha = 1; X.restore(); X.fillStyle = INK; X.fillRect(-300, y - 4, W + 600, 8); }
const FLOOR = 1430; let FT = 0;
function set(kind, c, c2, fl, t, o = {}) {
  bg(c);
  if (kind === 'stripes') stripes(c2, 64, -.5, t * 150);
  if (kind === 'dots') dots(c2, 110, 18, t * 150);
  if (kind === 'rays') rays(o.cx ?? 500, o.cy ?? 900, o.n ?? 18, c2, t * .55);
  if (kind === 'stars') { for (let i = 0; i < 90; i++) { const x = ((rnd(i) * W + t * (90 + 60 * rnd(i + 5))) % (W + 40)) - 20, y = rnd(i + 99) * 1350, s = 3 + 4 * (.5 + .5 * Math.sin(t * 3 + i)); X.fillStyle = c2; X.beginPath(); X.arc(x, y, s, 0, 7); X.fill(); } }
  if (fl) floor(o.fy ?? FLOOR, fl);
}
// cena de falha: raios vermelhos girando atrás da palavra de julgamento
function failSet(t) { bg('#E8454A'); rays(500, 760, 20, '#FF6E72', -t * .5); }
function failIris(lb, t, b0 = 6) { if (lb < b0) return; const r = 2300 * seg(lb, b0, b0 + .65); X.save(); X.beginPath(); X.arc(490, 600, r, 0, 7); X.clip(); failSet(t); floor(FLOOR, '#B02E33'); X.restore(); X.beginPath(); X.arc(490, 600, r, 0, 7); X.lineWidth = 14; X.strokeStyle = INK; X.stroke(); }

// ——— personagens de brinquedo: mesmo feijão para todos ———
function beanPath() { X.beginPath(); X.moveTo(-80, -20); X.bezierCurveTo(-88, -112, -52, -172, 0, -172); X.bezierCurveTo(52, -172, 88, -112, 80, -20); X.bezierCurveTo(72, -2, -72, -2, -80, -20); X.closePath(); }
function arm(x, y, deg, col, item) { X.save(); X.translate(x, y); X.rotate(deg * D2R); rr(-14, -4, 28, 70, 14); ink(col); if (item) item(); X.beginPath(); X.arc(0, 70, 17, 0, 7); ink('#fff', 6); X.restore(); }
function tagPill(s, col = INK, y = 16) { font(34, 700); const w = X.measureText(s).width + 36; rr(-w / 2, y, w, 50, 25); X.fillStyle = col; X.fill(); X.lineWidth = 4; X.strokeStyle = '#fff'; X.stroke(); X.fillStyle = '#fff'; X.textAlign = 'center'; X.textBaseline = 'middle'; X.fillText(s, 0, y + 26); }
function face(cy, o, light, ex = 28, bx = 54) {
  const f = o.face;
  X.lineCap = 'round';
  if (f === 'x') { X.lineWidth = 7; X.strokeStyle = INK; for (const e of [-ex, ex]) { X.beginPath(); X.moveTo(e - 11, cy - 11); X.lineTo(e + 11, cy + 11); X.moveTo(e + 11, cy - 11); X.lineTo(e - 11, cy + 11); X.stroke(); } }
  else if (f === 'up' || f === 'sleep') { X.lineWidth = 7; X.strokeStyle = INK; for (const e of [-ex, ex]) { X.beginPath(); if (f === 'up') X.arc(e, cy + 6, 12, Math.PI * 1.15, Math.PI * 1.85); else X.arc(e, cy - 4, 12, Math.PI * .15, Math.PI * .85); X.stroke(); } }
  else for (const e of [-ex, ex]) {
    const dx = o.look || 0;
    if (light) { X.beginPath(); X.ellipse(e, cy, 14, 18, 0, 0, 7); ink('#fff', 5); X.beginPath(); X.arc(e + 2 + dx, cy + 3, 8, 0, 7); X.fillStyle = INK; X.fill(); X.beginPath(); X.arc(e + 5 + dx, cy - 1, 3, 0, 7); X.fillStyle = '#fff'; X.fill(); }
    else { X.beginPath(); X.ellipse(e + dx, cy, 11, 16, 0, 0, 7); X.fillStyle = INK; X.fill(); X.beginPath(); X.arc(e + 4 + dx, cy - 6, 4, 0, 7); X.fillStyle = '#fff'; X.fill(); }
  }
  X.fillStyle = K.blush; for (const b of [-bx, bx]) { X.beginPath(); X.ellipse(b, cy + 26, 13, 8, 0, 0, 7); X.fill(); }
  const my = cy + 34;
  if (o.open) { X.beginPath(); X.ellipse(0, my + 4, 16, 18, 0, 0, 7); X.fillStyle = INK; X.fill(); X.beginPath(); X.ellipse(0, my + 13, 9, 6, 0, 0, 7); X.fillStyle = K.red; X.fill(); }
  else { X.beginPath(); if (o.frown) { X.moveTo(-13, my + 7); X.quadraticCurveTo(0, my - 5, 13, my + 7); } else { X.moveTo(-14, my - 2); X.quadraticCurveTo(0, my + 11, 14, my - 2); } X.lineWidth = 6; X.strokeStyle = INK; X.stroke(); }
}
// agente do meu-bot: feijão azul #1f6feb, barriga branca com "mb", antena
function agent(x, y, s, o = {}) {
  const col = MB; X.save(); X.translate(x, y); X.scale(s, s);
  if (o.tag) tagPill(o.tag, INK);
  X.rotate((o.lean || 0) * D2R); const sq = o.sq || 1; X.scale(1 / Math.sqrt(sq), sq);
  const hey = o.hey || 0, aL = o.aL ?? lerp(18, 158, hey), aR = o.aR ?? lerp(18, 158, hey);
  arm(-72, -98, aL, col); arm(72, -98, -aR, col, o.item);
  for (const fx of [-34, 34]) { X.beginPath(); X.ellipse(fx, -8, 30, 15, 0, 0, 7); ink(col); }
  beanPath(); ink(col);
  X.beginPath(); X.ellipse(0, -46, 46, 32, 0, 0, 7); ink('#fff', 5);
  font(40, 700); X.fillStyle = col; X.textAlign = 'center'; X.textBaseline = 'middle'; X.fillText('mb', 0, -48);
  X.beginPath(); X.moveTo(0, -172); X.lineTo(0, -208); X.lineWidth = 7; X.strokeStyle = INK; X.stroke(); X.beginPath(); X.arc(0, -220, 15, 0, 7); ink('#fff', 6);
  face(-112, o, true, 28, 56);
  X.restore();
}
// gente: mesmo feijão como tronco (camisa) + cabeça redonda, cabelo, óculos opcionais
function human(x, y, s, P, o = {}) {
  X.save(); X.translate(x, y); X.scale(s * (o.flip ? -1 : 1), s);
  if (o.tag) { X.save(); if (o.flip) X.scale(-1, 1); tagPill(o.tag, INK); X.restore(); }
  X.rotate((o.lean || 0) * D2R); const sq = o.sq || 1; X.scale(1 / Math.sqrt(sq), sq);
  const hey = o.hey || 0, aL = o.aL ?? lerp(16, 160, hey), aR = o.aR ?? lerp(16, 160, hey);
  for (const fx of [-30, 30]) { X.beginPath(); X.ellipse(fx, -8, 28, 14, 0, 0, 7); ink('#3A3A4A'); }
  arm(-62, -84, aL, P.camisa, o.itemL); arm(62, -84, -aR, P.camisa, o.itemR);
  X.save(); X.scale(.92, .7); beanPath(); X.restore(); ink(P.camisa);
  if (P.gravata) { X.beginPath(); X.moveTo(-9, -116); X.lineTo(9, -116); X.lineTo(13, -50); X.lineTo(0, -36); X.lineTo(-13, -50); X.closePath(); ink(INK === P.camisa ? '#fff' : '#26264A', 5); }
  const hy = -172;
  if (P.estilo === 'longo') { X.beginPath(); X.ellipse(0, hy + 18, 70, 70, 0, Math.PI * .95, Math.PI * 2.05); ink(P.cabelo, 7); }
  X.beginPath(); X.arc(0, hy, 60, 0, 7); ink(P.pele);
  X.beginPath(); X.arc(0, hy, 60, Math.PI * 1.08, Math.PI * 1.92); X.quadraticCurveTo(20, hy - 30, -30, hy - 36); X.quadraticCurveTo(-52, hy - 30, -58, hy - 18); X.closePath(); ink(P.cabelo, 7);
  face(hy - 2, o, false, 22, 40);
  if (P.oculos && o.face !== 'x') { X.lineWidth = 5; X.strokeStyle = INK; for (const e of [-22, 22]) { X.beginPath(); X.arc(e, hy - 2, 18, 0, 7); X.stroke(); } X.beginPath(); X.moveTo(-4, hy - 4); X.lineTo(4, hy - 4); X.stroke(); }
  if (o.sweat) { X.save(); X.translate(66, hy - 40 + o.sweat * 30); X.beginPath(); X.moveTo(0, -18); X.quadraticCurveTo(14, 4, 0, 10); X.quadraticCurveTo(-14, 4, 0, -18); ink(K.sky, 5); X.restore(); }
  X.restore();
}

// ——— peças de interface: estouro, palavra de julgamento, adesivo, ícones ———
function star(n, r1, r2) { X.beginPath(); for (let i = 0; i < 2 * n; i++) { const a = i * Math.PI / n - Math.PI / 2, r = i % 2 ? r2 : r1; X.lineTo(r * Math.cos(a), r * Math.sin(a)); } X.closePath(); }
function burst(x, y, lb, b0, col = K.yellow, size = 1) {
  const d = (lb - b0) * B; if (d < 0 || d > .34) return; const u = d / .34;
  X.save(); X.translate(x, y); X.scale(size, size);
  X.beginPath(); X.arc(0, 0, 50 + 230 * Ez.out(u), 0, 7); X.lineWidth = 16 * (1 - u); X.strokeStyle = '#fff'; X.stroke();
  const s = 1 - u * .8; star(8, 120 * s, 52 * s); ink(col, 6);
  X.lineWidth = 9; X.strokeStyle = INK; X.lineCap = 'round';
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + .39, r0 = 130 + 190 * Ez.out(u), r1 = r0 + 70 * (1 - u); X.beginPath(); X.moveTo(r0 * Math.cos(a), r0 * Math.sin(a)); X.lineTo(r1 * Math.cos(a), r1 * Math.sin(a)); X.stroke(); }
  X.restore();
}
function judge(word, x, y, lb, b0, col = K.yellow, dur = 2, sz = 128) {
  if (lb < b0 || lb > b0 + dur) return;
  const u = popU(lb, b0, .5), out = Ez.in(seg(lb, b0 + dur - .35, b0 + dur)), wob = 1 + .04 * Math.sin((lb - b0) * Math.PI * 2);
  X.save(); X.translate(x, y); X.rotate(-6 * D2R); X.scale(u * (1 - out) * wob, u * (1 - out) * wob); tel(word, 0, 0, sz, col, { sw: .17, maxW: 860 }); X.restore();
}
function sticker(s, x, y, col, lb, b0, b1, sz = 46) {   // adesivo do canto: entra pela esquerda, sai para cima
  if (lb < b0 - .01) return; const w = tw(s, sz) + 56, hh = sz + 44;
  const u = Ez.back(seg(lb, b0, b0 + .5)), o = Ez.in(seg(lb, b1 - .4, b1));
  X.save(); X.translate(lerp(-w - 60, x, u), y - o * 400); X.rotate(-2 * D2R); box(0, 0, w, hh, 22, col, 10, 7); tel(s, 28, hh / 2 + 2, sz, '#fff', { align: 'left', sw: .16 }); X.restore();
}
function mbIcon(x, y, sz) { box(x - sz / 2, y - sz / 2, sz, sz, sz * .24, MB, Math.max(4, sz * .06), Math.max(4, sz * .05)); tel('mb', x, y + sz * .02, sz * .5, '#fff', { sw: 0 }); }
function check(x, y, s, col = '#fff') { X.save(); X.translate(x, y); X.scale(s, s); X.beginPath(); X.moveTo(-16, 0); X.lineTo(-4, 13); X.lineTo(18, -14); X.lineWidth = 16; X.strokeStyle = INK; X.lineCap = 'round'; X.lineJoin = 'round'; X.stroke(); X.lineWidth = 8; X.strokeStyle = col; X.stroke(); X.restore(); }
const IC = {
  phone() { rr(-32, -52, 64, 104, 14); ink('#fff', 7); rr(-22, -40, 44, 70, 6); ink(K.green, 0); X.beginPath(); X.arc(0, 40, 5, 0, 7); X.fillStyle = INK; X.fill(); },
  chat() { X.beginPath(); X.roundRect(-46, -38, 92, 64, 22); X.moveTo(-26, 24); X.lineTo(-34, 44); X.lineTo(-6, 26); ink('#fff', 7); for (const d of [-20, 0, 20]) { X.beginPath(); X.arc(d, -6, 6, 0, 7); X.fillStyle = INK; X.fill(); } },
  mail() { rr(-50, -34, 100, 68, 10); ink(CREAM, 7); X.beginPath(); X.moveTo(-46, -30); X.lineTo(0, 6); X.lineTo(46, -30); ink(null, 7); },
  bill() { rr(-38, -50, 76, 100, 8); ink(CREAM, 7); tel('R$', 0, -18, 30, INK, { sw: 0 }); X.fillStyle = INK; for (let i = 0; i < 9; i++) X.fillRect(-26 + i * 6, 12, i % 3 ? 3 : 5, 26); },
  clock() { X.beginPath(); X.arc(0, 0, 48, 0, 7); ink('#fff', 7); X.lineWidth = 7; X.strokeStyle = INK; X.beginPath(); X.moveTo(0, 0); X.lineTo(0, -32); X.moveTo(0, 0); X.lineTo(22, 8); X.stroke(); },
  coin() { X.beginPath(); X.arc(0, 0, 46, 0, 7); ink(K.yellow, 7); tel('R$', 0, 2, 36, INK, { sw: 0 }); },
  card() { rr(-50, -36, 100, 72, 12); ink('#fff', 7); X.beginPath(); X.arc(-22, -4, 14, 0, 7); ink(K.pink, 5); X.fillStyle = INK; X.fillRect(2, -14, 34, 7); X.fillRect(2, 2, 26, 7); X.fillRect(-36, 18, 72, 6); },
  globe() { X.beginPath(); X.arc(0, 0, 46, 0, 7); ink(K.sky, 7); X.lineWidth = 5; X.strokeStyle = INK; X.beginPath(); X.ellipse(0, 0, 20, 46, 0, 0, 7); X.moveTo(-46, 0); X.lineTo(46, 0); X.moveTo(-40, -22); X.lineTo(40, -22); X.moveTo(-40, 22); X.lineTo(40, 22); X.stroke(); },
};
function icon(k, x, y, s = 1, rot = 0) { X.save(); X.translate(x, y); X.rotate(rot); X.scale(s, s); IC[k](); X.restore(); }
function bubble(x, y, maxW, s, fill, side = 'l', sz = 36, sc = 1) {   // balão; (x,y) = canto do lado do rabo, base
  const L = wrap(s, maxW - 52, sz, 600), lh = sz * 1.22, h = L.length * lh + 34; let w = 0; for (const l of L) w = Math.max(w, tw(l, sz, 600)); w += 52;
  X.save(); X.translate(x, y); X.scale(sc, sc); const bx = side === 'l' ? 0 : -w;
  rr(bx + 7, -h + 7, w, h, 26); X.fillStyle = INK; X.fill();
  X.beginPath(); X.roundRect(bx, -h, w, h, 26); ink(fill, 6);
  L.forEach((l, i) => txt(l, bx + 26, -h + 17 + lh * (i + .5), sz, INK, 600));
  X.restore(); return h;
}
const DONO = (x, y, s, o = {}) => human(x, y, s, VOCE, o);

// ——— cartão de rodada (1 compasso: cai na batida 0, sobe na 1,5–2) ———
const RC = { whats: [K.green, '#7BE3A2', 'chat'], emails: [K.purple, '#7E64CC', 'mail'], contas: ['#FFB870', '#FFA85A', 'bill'], espera: [K.pink, '#FFA9C4', 'clock'] };
function roundCard(k, lb, t) {
  const [c, c2, ic] = RC[k], n = on.indexOf(k) + 1;
  set('stripes', c, c2, null, t);
  const u = popU(lb, -.5, .45);
  icon(ic, 500, 640 + hop(lb, 30), 2.2 * u, Math.sin(lb * Math.PI) * .12);
  X.save(); X.translate(490, 1000); X.scale(u, u); X.rotate(-1.5 * D2R);
  box(-420, -230, 840, 460, 50, CREAM, 14, 10);
  const pu = popU(lb, -.25, .45); X.save(); X.scale(pu, pu); const pw = tw(`RODADA ${n}`, 48) + 70; rr(-pw / 2, -270, pw, 84, 42); ink(c, 8); tel(`RODADA ${n}`, 0, -226, 48, '#fff', { sw: .16 }); X.restore();
  X.restore();
  chars(TX.rod[k].toUpperCase(), 490, 1010, 112, '#fff', lb, -.4, 1 / 40, { maxW: 740 });
  DONO(490, FLOOR + 210, 1.0, { hey: lb < 1 ? 1 : 0, open: lb < 1, sq: down(lb) });
}

// ——— cenas ———
const SC = {};
SC.abre = (lb, t) => {
  set('rays', K.navy, '#3D3D80', '#1A1A36', t, { cy: 1000 });
  const L = wrap(TX.titulo, 860, 140, 700); const sz = L.length > 2 ? 104 : 140;
  L.slice(0, 3).forEach((l, i) => chars(l, 490, 470 + i * sz * 1.05 - (L.length - 1) * 20, sz, i % 2 ? K.yellow : '#fff', lb, i * .4, 1 / 16, { maxW: 880 }));
  on.forEach((r, i) => { const u = popU(lb, 2 + i * .25, .4), x0 = 490 - (on.length - 1) * 115; if (u > 0) { X.save(); X.translate(x0 + i * 230, 900 + hop(lb, 18, i * .25)); X.scale(u, u); X.beginPath(); X.arc(0, 0, 80, 0, 7); ink(RC[r][0], 8); icon(RC[r][2], 0, 0, 1); X.restore(); } });   // as rodadas que vêm aí
  const y = lb < 1 ? lerp(-400, FLOOR, Ez.in(seg(lb, .5, 1))) : FLOOR + hop(lb, 22);
  DONO(490, y, 1.3, { tag: VOCE.nome, hey: near(lb, [3], .6) ? 1 : 0, open: near(lb, [3], .6), sq: sqAt(lb, [1, 3]) * down(lb) });
  judge('VALENDO!', 500, 1045, lb, 3, K.yellow, 1.2, 110);
};
function playOrCard(k, lb, t, play) {
  if (lb >= 1.5) play(Math.max(lb, 2), t);
  if (lb < 2) { const o = seg(lb, 1.4, 2) ** 2; X.save(); X.translate(0, -H * 1.1 * o); roundCard(k, lb, t); X.fillStyle = INK; X.fillRect(-300, H - 6, W + 600, 14); X.restore(); }
}
function failing(lb) { return lb >= 6; }
SC.whats = (lb, t) => playOrCard('whats', lb, t, (lb, t) => {
  const fail = failing(lb); set('stripes', K.green, '#7BE3A2', '#3FAE6A', t); failIris(lb, t);
  sticker(`${on.indexOf('whats') + 1} · ${TX.rod.whats.toUpperCase()}`, 40, 262, '#2F9E5E', lb, 2, 8.2, 40);
  const A = evB('whats', 'msg'), n = A.filter(b => b <= lb).length, lastB = last(lb, A) ?? 2;
  const sh = fail ? Math.sin(lb * 40) * 10 * (1 - seg(lb, 6, 7)) : 0;
  X.save(); X.translate(410 + sh, 830); X.rotate((fail ? -4 : 0) * D2R + Math.sin(lb * Math.PI) * .01);
  const pw = 600, ph = 860; box(-pw / 2, -ph / 2, pw, ph, 56, '#fff', 14, 9);
  rr(-pw / 2 + 22, -ph / 2 + 22, pw - 44, ph - 44, 38); X.fillStyle = '#E4F6EA'; X.fill();
  X.save(); rr(-pw / 2 + 22, -ph / 2 + 22, pw - 44, ph - 44, 38); X.clip();
  X.fillStyle = INK; X.fillRect(-pw / 2, -ph / 2, pw, 128); txt('Mensagens', -pw / 2 + 50, -ph / 2 + 78, 44, '#fff', 700);
  let y = ph / 2 - 50; const scroll = (1 - Ez.out(seg(lb, lastB, lastB + .35)));
  for (let i = n - 1; i >= 0 && y > -ph / 2 + 100; i--) {
    const isNew = i === n - 1, sc = isNew ? popU(lb, A[i], .4) : 1;
    const yy = isNew ? y : y + scroll * 110;
    const h = bubble(-pw / 2 + 46 + (i % 2) * 30, yy, 470, TX.whats[i % TX.whats.length], '#fff', 'l', 36, sc);
    y -= (h + 22);
  }
  X.restore();
  const cnt = lb >= 5.75 ? '99+' : String(Math.min(99, Math.round(n ** 1.75)));
  const bu = 1 + .25 * Math.exp(-((lb - lastB) * B) * 10);
  X.save(); X.translate(pw / 2 - 40, -ph / 2 + 30); X.scale(bu, bu); const bw = Math.max(84, tw(cnt, 44) + 40); rr(-bw / 2, -42, bw, 84, 42); ink(K.red, 7); tel(cnt, 0, 2, 44, '#fff', { sw: 0 }); X.restore();
  X.restore();
  const typing = !fail, ph2 = lb * 4;
  DONO(800, FLOOR + hop(lb, 14, .5), 1.05, { aL: typing ? 70 + 25 * Math.sin(ph2 * Math.PI) : 160, aR: typing ? 70 - 25 * Math.sin(ph2 * Math.PI) : 160, frown: !fail, open: fail, face: fail ? 'x' : null, look: -6, sweat: (lb * 2) % 1, sq: sqAt(lb, A, .06) * down(lb) });
  burst(480, 560, lb, 6, K.yellow, 1.2); judge('ATRASOU!', 480, 560, lb, 6, K.yellow, 2.2);
});
SC.emails = (lb, t) => playOrCard('emails', lb, t, (lb, t) => {
  const fail = failing(lb); set('dots', K.purple, '#7E64CC', '#46318F', t); failIris(lb, t);
  sticker(`${on.indexOf('emails') + 1} · ${TX.rod.emails.toUpperCase()}`, 40, 262, '#4E3699', lb, 2, 8.2, 40);
  const A = evB('emails', 'mail'), deskY = 1300;
  box(90, deskY, 640, 60, 14, K.wood, 10, 8); X.fillStyle = K.woodD; X.fillRect(130, deskY + 64, 34, FLOOR - deskY - 64); X.fillRect(660, deskY + 64, 34, FLOOR - deskY - 64);
  // notebook com o contador
  const n = A.filter(b => b <= lb).length, cnt = lb >= 5.75 ? '99+' : String(Math.min(99, n * 11 + 3));
  X.save(); X.translate(590, deskY); box(-110, -190, 220, 160, 16, '#2C2C3C', 8, 7); txt('NÃO LIDOS', 0, -160, 24, '#fff', 700, 'center'); tel(cnt, 0, -95, 64 * (1 + .2 * Math.exp(-((lb - (last(lb, A) ?? 0)) * B) * 10)), K.yellow, { sw: .1 }); rr(-140, -30, 280, 30, 10); ink(K.gray, 7); X.restore();
  // torre de e-mails caindo do céu
  const tip = fail ? -.95 * Ez.in(seg(lb, 6, 6.7)) : Math.sin(lb * Math.PI * 2) * .012 * n;
  X.save(); X.translate(310, deskY); X.rotate(tip);
  A.forEach((b, i) => {
    if (lb < b - .5) return; const rest = -60 - i * 104; let y = lb < b ? rest - 1100 * (1 - Ez.in(seg(lb, b - .5, b))) : rest;
    let x = (rnd(i) - .5) * 40, r = (rnd(i + 7) - .5) * .14;
    if (fail) { const d = Math.max(0, (lb - 6.5) * B); x += (rnd(i + 3) - .3) * 900 * d; y += 1400 * d * d; r += (rnd(i + 5) - .5) * 6 * d; }
    X.save(); X.translate(x, y); X.rotate(r); X.scale(1 / Math.sqrt(sqAt(lb, [b], .2)), sqAt(lb, [b], .2));
    box(-170, -52, 340, 104, 12, CREAM, 8, 7); X.beginPath(); X.moveTo(-164, -46); X.lineTo(0, 6); X.lineTo(164, -46); ink(null, 6);
    rr(-130, 4, 260, 40, 10); ink('#fff', 4); tel(TX.emails[i % TX.emails.length], 0, 25, 26, INK, { sw: 0, w: 600, maxW: 240 });
    X.restore();
  });
  X.restore();
  DONO(870, FLOOR + hop(lb, 12, .5), 1.0, { face: fail ? 'x' : 'up', open: true, aL: fail ? 160 : 120, aR: fail ? 160 : 120, sweat: (lb * 2) % 1, sq: down(lb) });
  burst(490, 640, lb, 6, K.yellow, 1.2); judge('TRANSBORDOU!', 490, 640, lb, 6, K.yellow, 2.2, 116);
});
SC.contas = (lb, t) => playOrCard('contas', lb, t, (lb, t) => {
  const fail = failing(lb); set('stripes', '#FFB870', '#FFA85A', '#E08A4A', t); failIris(lb, t);
  sticker(`${on.indexOf('contas') + 1} · ${TX.rod.contas.toUpperCase()}`, 40, 262, '#D9702A', lb, 2, 8.2, 40);
  const A = evB('contas', 'paper'), S = evB('contas', 'stamp'), deskY = 1290;
  const stampDown = S.some(b => lb >= b && lb < b + .35), stampUp = S.some(b => lb >= b - .5 && lb < b);
  const stampItem = () => { X.save(); X.translate(0, 84); X.rotate(Math.PI); rr(-14, -60, 28, 50, 10); ink(K.woodD, 6); rr(-40, -16, 80, 30, 8); ink(K.red, 6); X.restore(); };
  DONO(490, 1300 + hop(lb, 8), 1.25, { aR: stampUp ? 165 : stampDown ? 40 : 70, aL: fail ? 160 : 30, itemR: stampItem, frown: !fail, open: fail || stampDown, face: fail ? 'x' : null, sweat: (lb * 2) % 1, sq: sqAt(lb, S, .1) * down(lb) });
  box(70, deskY, 820, 150, 16, K.wood, 10, 8);
  const paper = (i, x, y, r, s = 1) => { X.save(); X.translate(x, y); X.rotate(r); X.scale(s, s); box(-120, -78, 240, 156, 10, CREAM, 8, 6); tel(TX.contas[i % TX.contas.length], 0, -40, 34, INK, { sw: 0, maxW: 200 }); X.fillStyle = INK; for (let k = 0; k < 18; k++) X.fillRect(-90 + k * 10, 4, k % 3 ? 4 : 7, 44); X.restore(); };
  A.forEach((b, i) => {
    if (lb < b - .5) return; const side = i % 2 ? 1 : -1;
    const tx = (i % 2 ? 760 : 215) + (rnd(i) - .5) * 60, ty = deskY - 20 - Math.floor(i / 2) * 24, tr = (rnd(i + 2) - .5) * .4;
    let x, y, r;
    if (lb < b) { const u = seg(lb, b - .5, b); x = lerp(490 + side * 760, tx, u); y = lerp(500 + rnd(i) * 400, ty, u) - Math.sin(u * Math.PI) * 300; r = tr + (1 - u) * side * 3; }
    else { x = tx; y = ty; r = tr; }
    if (fail) { const d = Math.max(0, (lb - 6) * B); x += (tx - 490) * 4 * d; y += -900 * d + 2600 * d * d; r += side * 8 * d; }
    paper(i, x, y, r, .8);
    if (!fail) S.forEach((sb, j) => { if (lb >= sb && last(sb, A) === b) { X.save(); X.translate(x, y + 30); X.rotate(r - .2); const u = popU(lb, sb, .3); X.scale(u, u); rr(-80, -30, 160, 60, 10); X.lineWidth = 7; X.strokeStyle = K.red; X.stroke(); tel('PAGO?', 0, 2, 36, K.red, { sw: 0 }); X.restore(); } });
  });
  // papéis voando em volta da cabeça (o caos não para)
  if (!fail) for (let i = 0; i < 3; i++) { const a = lb * Math.PI * .5 + i * 2.1; paper(i + 3, 490 + Math.cos(a) * 340, 820 + Math.sin(a) * 160, Math.sin(a * 2) * .5, .6); }
  burst(490, 640, lb, 6, K.yellow, 1.2); judge('BAGUNÇA!', 490, 640, lb, 6, K.yellow, 2.2);
});
SC.espera = (lb, t) => playOrCard('espera', lb, t, (lb, t) => {
  const fail = failing(lb); set('dots', K.pink, '#FFA9C4', '#D9668C', t); failIris(lb, t);
  sticker(`${on.indexOf('espera') + 1} · ${TX.rod.espera.toUpperCase()}`, 40, 262, '#C94F78', lb, 2, 8.2, 40);
  // placa da loja pendurada + relógio que dispara
  X.save(); X.translate(490, 470 + Math.sin(lb * Math.PI) * 6); X.rotate(Math.sin(lb * Math.PI) * .03); X.lineWidth = 7; X.strokeStyle = INK; X.beginPath(); X.moveTo(-250, -120); X.lineTo(-250, -40); X.moveTo(250, -120); X.lineTo(250, -40); X.stroke();
  box(-330, -50, 660, 110, 24, CREAM, 10, 8); tel(TX.loja, 0, 6, 64, INK, { sw: 0, maxW: 600 }); X.restore();
  const cx = 760, cy = 800; X.save(); X.translate(cx, cy); X.beginPath(); X.arc(8, 8, 120, 0, 7); X.fillStyle = INK; X.fill(); X.beginPath(); X.arc(0, 0, 120, 0, 7); ink('#fff', 9);
  for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; X.fillStyle = INK; X.beginPath(); X.arc(Math.cos(a) * 96, Math.sin(a) * 96, i % 3 ? 5 : 9, 0, 7); X.fill(); }
  const m = (lb - 2) * Math.PI * 2, hA = (lb - 2) * Math.PI / 2; X.lineCap = 'round'; X.strokeStyle = INK; X.lineWidth = 12; X.beginPath(); X.moveTo(0, 0); X.lineTo(Math.sin(hA) * 55, -Math.cos(hA) * 55); X.stroke(); X.lineWidth = 8; X.beginPath(); X.moveTo(0, 0); X.lineTo(Math.sin(m) * 88, -Math.cos(m) * 88); X.stroke();
  X.beginPath(); X.arc(0, 0, 10, 0, 7); ink(K.red, 5); X.restore();
  // cliente esperando: bate o pé, bufa, vai embora
  const F = evB('espera', 'foot'), Hf = evB('espera', 'huff');
  const gone = seg(lb, 5.5, 6.25), cxp = lerp(270, -260, Ez.in(gone));
  Hf.forEach((b, i) => { if (lb >= b && !fail) { const u = popU(lb, b, .4); X.save(); X.translate(cxp + 60 + i * 40, 1040 - i * 120); X.scale(u, u); X.rotate((i - 1) * .15); X.beginPath(); X.arc(0, 0, 52, 0, 7); ink('#fff', 7); tel('!', 0, 4, 76, K.red, { sw: .1 }); X.restore(); } });
  human(cxp, FLOOR + (gone > 0 ? hop(lb * 2, 20) : 0), 1.05, CLI, { tag: gone > 0 ? null : CLI.nome, flip: gone > 0, aL: gone > 0 ? 20 + 30 * Math.sin(lb * 12) : -62, aR: gone > 0 ? 20 - 30 * Math.sin(lb * 12) : -62, frown: true, sq: sqAt(lb, F, .12), lean: gone > 0 ? -8 : Math.sin(lb * Math.PI * 2) * 3 });
  DONO(800, FLOOR + hop(lb, 10, .5), 1.0, { aL: 110, aR: 60, itemL: () => { X.save(); X.translate(0, 70); X.rotate(Math.PI); IC.phone(); X.restore(); }, frown: !fail, open: fail, face: fail ? 'x' : null, look: 8, sweat: (lb * 2) % 1, sq: down(lb) });
  burst(490, 560, lb, 6, K.yellow, 1.2); judge('FOI EMBORA!', 490, 560, lb, 6, K.yellow, 2.2);
});
SC.noite = (lb, t) => {
  set('stars', K.navy, '#FFE58A', '#1A1A36', t);
  X.beginPath(); X.arc(800, 330, 80, 0, 7); ink(K.yellow, 8); X.beginPath(); X.arc(838, 306, 70, 0, 7); X.fillStyle = K.navy; X.fill();
  // placar
  const n = on.length, Sc = evB('noite', 'score').slice(0, n), dia = Sc.filter(b => b <= lb).length;
  X.save(); X.translate(470, 640); X.rotate(-1 * D2R); box(-390, -200, 780, 400, 40, INK, 12, 0); rr(-390, -200, 780, 400, 40); X.lineWidth = 8; X.strokeStyle = '#fff'; X.stroke();
  txt('DIA', -190, -130, 56, '#fff', 700, 'center'); txt(VOCE.nome, 190, -130, 56, '#fff', 700, 'center');
  const bu = 1 + .3 * Math.exp(-(((lb - (last(lb, Sc) ?? -9)) * B) * 9));
  X.save(); X.translate(-190, 40); X.scale(bu, bu); tel(String(dia), 0, 0, 220, K.red, { sw: .08 }); X.restore(); tel('×', 0, 30, 110, '#fff', { sw: 0 }); tel('0', 190, 40, 220, K.yellow, { sw: .08 });
  X.restore();
  sticker('22H', 60, 880, K.purple, lb, 0, 9, 56);
  // dono dormindo em cima do notebook
  box(100, 1280, 760, 60, 14, K.wood, 10, 8);
  DONO(600, 1400, 1.15, { lean: 18, face: 'sleep', aL: 95, aR: 95, sq: 1 + .03 * Math.sin(lb * Math.PI) });
  X.save(); X.translate(330, 1280); box(-120, -150, 240, 150, 14, '#2C2C3C', 6, 7); rr(-150, -10, 300, 24, 8); ink(K.gray, 6); X.restore();
  evB('noite', 'zzz').forEach((b, i) => { if (lb >= b) { const u = seg(lb, b, b + 2); X.save(); X.translate(700 + u * 80, 1100 - u * 260); X.scale(popU(lb, b, .4) * (1 - u * .4), popU(lb, b, .4) * (1 - u * .4)); tel('Z', 0, 0, 90 - i * 20, '#fff', { sw: .16 }); X.restore(); } });
  burst(490, 1090, lb, 3, K.pink, 1); judge('GAME OVER?', 490, 1090, lb, 3, K.pink, 1.2, 120);
};
SC.ordem = (lb, t) => {
  set('stripes', K.teal, '#5CCAC2', '#2B8F88', t);
  const L = wrap('Você escreve uma frase.', 860, 72, 700); L.forEach((l, i) => chars(l, 490, 320 + i * 80, 72, '#fff', lb, -.45 + i * .2, 1 / 64));
  const p = typed(wrap(TX.ordem, 700, 50, 600), run('ordem', lb));
  const sent = lb >= 7, su = sqAt(lb, [7], .25);
  X.save(); X.translate(490, 830); X.rotate(Math.sin(lb * Math.PI / 2) * .008);
  box(-420, -330, 840, 660, 46, CREAM, 14, 9);
  mbIcon(-330, -250, 96); txt('meu-bot', -262, -250, 56, INK, 700);
  rr(-380, -170, 760, 380, 30); ink('#fff', 6);
  p.forEach((l, i) => txt(l, -350, -115 + i * 62, 50, INK, 600));
  if (!sent && Math.floor(lb * 2) % 2 === 0) { const ll = p[p.length - 1] || '', cx = -350 + tw(ll, 50, 600) + 6, cy = -115 + Math.max(0, p.length - 1) * 62; X.fillStyle = MB; X.fillRect(cx, cy - 26, 6, 52); }
  X.save(); X.translate(320, 270); X.scale(1 / Math.sqrt(su), su); X.beginPath(); X.arc(0, 0, 52, 0, 7); ink(MB, 8); X.beginPath(); X.moveTo(-18, -22); X.lineTo(22, 0); X.lineTo(-18, 22); X.lineTo(-10, 0); X.closePath(); ink('#fff', 5); X.restore();
  txt('Enviar', 240, 270, 40, INK, 700, 'right');
  X.restore();
  burst(810, 1100, lb, 7, K.yellow, .9);
  const typing = run('ordem', lb) < 1;
  X.save(); X.translate(0, 0); DONO(490, FLOOR + 80 + hop(lb, 10), 1.15, { aL: typing ? 120 + 20 * Math.sin(lb * 4 * Math.PI) : sent ? 160 : 40, aR: typing ? 120 - 20 * Math.sin(lb * 4 * Math.PI) : sent ? 160 : 40, open: sent, face: typing ? 'up' : null, sq: down(lb) * sqAt(lb, [7]) }); X.restore();
  rr(250, 1395, 480, 40, 12); ink('#2C2C3C', 7);
};
const AG = [['WHATSAPP', 'chat', K.lime, '#D9F79A', '#9CC74A'], ['FINANCEIRO', 'coin', K.yellow, '#FFE27A', '#D9A91F'], ['CRM', 'card', K.pink, '#FFB0C8', '#D9668C'], ['NAVEGADOR', 'globe', K.teal, '#5CCAC2', '#2B8F88'], ['GMAIL', 'mail', K.orange, '#FFA668', '#D9692A']];
const AGPOS = [[210, 1170], [490, 1170], [770, 1170], [350, FLOOR], [630, FLOOR]];
SC.agentes = (lb, t) => {
  set('rays', K.sky, '#CDEDFF', '#5AA8E0', t, { cy: 650 });
  X.fillStyle = '#A8DBFB'; X.fillRect(-300, 1170, W + 600, 300); X.fillStyle = INK; X.fillRect(-300, 1166, W + 600, 8); floor(FLOOR, '#5AA8E0');
  const L = wrap('O agente faz o trabalho.', 860, 72, 700); L.forEach((l, i) => chars(l, 490, 300 + i * 80, 72, '#fff', lb, -.45 + i * .2, 1 / 64));
  // notebook de onde saem os agentes
  X.save(); X.translate(490, 760); box(-230, -170, 460, 300, 26, '#2C2C3C', 12, 8); rr(-200, -140, 400, 240, 16); ink(MB, 0); mbIcon(0, -20, 120 * (1 + .08 * Math.sin(lb * Math.PI * 2))); rr(-280, 130, 560, 40, 14); ink(K.gray, 8); X.restore();
  const P = evB('agentes', 'pip');
  AG.forEach(([nm], i) => {
    const b = P[i]; if (lb < b - .5) return; const [px, py] = AGPOS[i];
    let x = px, y = py, s = .78;
    if (lb < b) { const u = seg(lb, b - .5, b); x = lerp(490, px, u); y = lerp(760, py, u) - Math.sin(u * Math.PI) * 420; s = lerp(.3, .78, u); }
    else y += hop(lb, 18, i % 2 ? .5 : 0);
    const hey = lb >= 3 ? 1 : 0;
    agent(x, y, s, { tag: lb >= b ? nm : null, hey, open: hey > 0 || near(lb, [b], .4), sq: sqAt(lb, [b, 3]) });
  });
  burst(490, 700, lb, 3, K.yellow, 1);
};
function slots(k, lb) {   // os 5 trabalhos no alto, acendendo um a um (mapa de fases)
  const cur = +k.slice(1) - 1;
  AG.forEach(([, ic], i) => {
    const x = 125 + i * 168, y = 305, done = i < cur || (i === cur && lb >= 3), act = i === cur;
    const u = i === cur && lb >= 3 ? popU(lb, 3, .4) : 1, bob = act ? hop(lb, 10) : 0;
    X.save(); X.translate(x, y + bob); X.scale(u, u); X.beginPath(); X.arc(5, 5, 58, 0, 7); X.fillStyle = INK; X.fill(); X.beginPath(); X.arc(0, 0, 58, 0, 7); ink(done ? MB : act ? '#fff' : '#EDEDF2', 8);
    icon(ic, 0, 0, .78); if (done) { X.save(); X.translate(36, 36); X.beginPath(); X.arc(0, 0, 24, 0, 7); ink(K.green, 6); check(0, 0, .8); X.restore(); }
    X.restore();
  });
}
function panel(title, col) { box(-420, -360, 840, 720, 40, '#fff', 14, 9); rr(-420, -360, 840, 104, [40, 40, 0, 0]); ink(col, 0); X.fillStyle = INK; X.fillRect(-420, -260, 840, 8); rr(-420, -360, 840, 720, 40); ink(null, 9); mbIcon(-350, -308, 66); tel(title, -296, -306, 48, '#fff', { sw: .16, align: 'left' }); }
const JUD = ['RESPONDIDO!', 'LANÇADO!', 'ANOTADO!', 'CONFERIDO!', 'RESUMIDO!'];
const PROP = [
  (lb, u) => {   // WhatsApp: a Ana pergunta, o agente responde (conversa do site)
    panel('WhatsApp · Ana', '#2F9E5E');
    if (lb >= .25) bubble(-380, -90, 560, 'Oi! Vocês têm horário amanhã à tarde?', '#fff', 'l', 38, popU(lb, .25, .4));
    const R = wrap('Olá, Ana! Temos às 14h e às 16h. Qual fica melhor para você?', 520, 38, 600), p = typed(R, u);
    if (lb >= 1.5) { const h = R.length * 46 + 34, w = Math.max(...R.map(l => tw(l, 38, 600))) + 52; X.save(); X.translate(380, 300); rr(-w + 7, -h + 7, w, h, 26); X.fillStyle = INK; X.fill(); rr(-w, -h, w, h, 26); ink('#D6E6FF', 6); p.forEach((l, i) => txt(l, -w + 26, -h + 17 + 46 * (i + .5), 38, INK, 600)); if (lb >= 3) { check(-60, -18, .7, MB); check(-40, -18, .7, MB); } X.restore(); }
  },
  (lb, u) => {   // Financeiro: lança a luz e compara com outubro
    panel('Financeiro', '#B8860B');
    if (lb >= .25) bubble(380, -130, 560, 'Paguei R$ 320 de luz hoje.', '#D6E6FF', 'r', 38, popU(lb, .25, .4));
    const p = typed(['Lançado em contas da empresa.', 'Energia em novembro: R$ 940,', '12% acima de outubro.'], u);
    p.forEach((l, i) => txt(l, -370, -60 + i * 50, 38, INK, i ? 600 : 700));
    const g = Ez.out(seg(lb, 1.5, 3)), bh = 150;
    [['OUT', 1, K.gray], ['NOV', 1.12, MB]].forEach(([lab, v, c], i) => { const x = 120 + i * 140, hh = bh * v * g; rr(x - 45, 300 - hh, 90, Math.max(1, hh), 10); ink(c, 6); txt(lab, x, 328, 30, INK, 700, 'center'); });
    if (lb >= 2.5) tel('+12%', 330, 120, 46, K.red, { sw: .14 });
    X.fillStyle = INK; X.fillRect(50, 300, 340, 6);
  },
  (lb, u) => {   // CRM: anota que a Ana quer a proposta até sexta
    panel('CRM', '#C94F78');
    const s = popU(lb, .25, .4); X.save(); X.translate(-200, -80); X.scale(s, s); X.beginPath(); X.arc(0, 0, 90, 0, 7); ink(K.pink, 8); tel('A', 0, 6, 100, '#fff', { sw: .14 }); X.restore();
    if (lb >= .25) tel('Ana', 40, -100, 80, INK, { sw: 0, align: 'left' });
    if (lb >= .25) txt('cliente', 44, -40, 36, '#666', 600);
    const rows = [['Quer', 'a proposta'], ['Prazo', 'até sexta']]; const p = typed(rows.map(r => r[1]), u);
    rows.forEach(([k], i) => { if (lb < 1.5) return; const y = 90 + i * 110; rr(-370, y - 44, 740, 88, 20); ink('#F4F6FB', 5); txt(k, -340, y, 38, '#666', 700); txt(p[i] || '', -150, y, 42, INK, 700); });
  },
  (lb, u) => {   // Navegador: confere o pedido 1042 no site do fornecedor
    panel('Navegador', '#2B8F88');
    rr(-380, -230, 760, 70, 35); ink('#F4F6FB', 5); txt('site do fornecedor › pedidos', -350, -195, 32, '#555', 600);
    const s = popU(lb, -.3, .4); X.save(); X.translate(0, -70); X.scale(s, s); tel('Pedido 1042', 0, 0, 84, INK, { sw: 0 }); X.restore();
    const p = typed(['Saiu hoje às 9h40', 'Entrega prevista: quinta'], u);
    p.forEach((l, i) => { const y = 60 + i * 100; rr(-370, y - 40, 740, 80, 20); ink(i ? '#F4F6FB' : '#DDF5E6', 5); txt(l, -340, y, 42, INK, 700); });
    const cu = seg(lb, .5, 1.4), cx = lerp(300, 120, Ez.io(cu)), cy = lerp(300, -40, Ez.io(cu)), cs = sqAt(lb, [1.4], .3);
    X.save(); X.translate(cx, cy); X.scale(cs, cs); X.beginPath(); X.moveTo(0, 0); X.lineTo(0, 64); X.lineTo(16, 50); X.lineTo(28, 76); X.lineTo(40, 70); X.lineTo(28, 44); X.lineTo(48, 44); X.closePath(); ink('#fff', 6); X.restore();
  },
  (lb, u) => {   // Gmail: lê os e-mails do dia e separa o que é urgente
    panel('Gmail', '#D9692A');
    TX.emails.slice(0, 4).forEach((s, i) => {
      const y = -190 + i * 108, su = popU(lb, .75 + i * .12, .4); if (su <= 0) return;
      X.save(); X.translate(0, y); X.scale(1, su); rr(-380, -44, 760, 88, 20); ink('#F7F7FA', 5); icon('mail', -320, 0, .6); txt(s, -260, 0, 36, INK, 600);
      const tb = 1.5 + i * .375; if (lb >= tb) { const urg = i < 2, tu = popU(lb, tb, .35), lab = urg ? 'URGENTE' : 'DEPOIS'; X.save(); X.translate(290, 0); X.scale(tu, tu); const w = tw(lab, 28) + 30; rr(-w / 2, -24, w, 48, 24); ink(urg ? K.red : K.gray, 5); tel(lab, 0, 2, 28, urg ? '#fff' : INK, { sw: 0 }); X.restore(); }
      X.restore();
    });
    if (lb >= 3) { const s = popU(lb, 3, .4); X.save(); X.translate(0, 270); X.scale(s, s); rr(-370, -50, 740, 100, 24); ink('#D6E6FF', 6); txt('Resumo de hoje: 2 urgentes no topo.', -340, 0, 36, INK, 700); X.restore(); }
  },
];
for (let k = 1; k <= 5; k++) SC['a' + k] = (lb, t) => {
  const [nm, , c, c2, fl] = AG[k - 1];
  set(k % 2 ? 'stripes' : 'dots', c, c2, fl, t);
  slots('a' + k, lb);
  X.save(); X.translate(500, 800 + Math.sin(lb * Math.PI / 2) * 8); X.rotate((k % 2 ? -1 : 1) * .8 * D2R + Math.sin(lb * Math.PI) * .006);
  const pu = popU(lb, -.5, .45); X.scale(lerp(.6, 1, pu), lerp(.6, 1, pu)); PROP[k - 1](lb, run('a' + k, lb)); X.restore();
  const land = .5, y = lb < land ? lerp(-500, FLOOR, Ez.in(seg(lb, 0, land))) : FLOOR + hop(lb, 16, .5);
  const typing = lb >= 1.5 && lb < 3, done = lb >= 3;
  agent(190, y, 1.0, { tag: nm, hey: done ? 1 : 0, aL: typing ? 100 + 30 * Math.sin(lb * 4 * Math.PI) : undefined, aR: typing ? 100 - 30 * Math.sin(lb * 4 * Math.PI) : undefined, open: done, look: 6, sq: sqAt(lb, [land, 3]) * down(lb) });
  burst(620, 1320, lb, 3, K.yellow, .8); judge(JUD[k - 1], 620, 1330, lb, 3, K.yellow, 1.1, 96);
};
SC.ok = (lb, t) => {
  set('rays', K.purple, '#8B72D9', '#46318F', t, { cy: 900 });
  const L = wrap('Nada importante sem o seu OK', 880, 76, 700); L.forEach((l, i) => chars(l, 490, 300 + i * 84, 76, i ? K.yellow : '#fff', lb, -.45 + i * .2, 1 / 64));
  const pu = popU(lb, -.5, .45), pressed = lb >= 6;
  X.save(); X.translate(490, 860); X.scale(pu, pu); X.rotate(-1 * D2R);
  box(-420, -330, 840, 660, 44, CREAM, 14, 9);
  mbIcon(-340, -256, 84); txt('Aguardando você', -280, -256, 56, INK, 700);
  X.fillStyle = INK; X.fillRect(-380, -196, 760, 5);
  const p = typed(wrap('A Ana pediu a proposta. Montei com a sua tabela: R$ 2.400 em 3 vezes. Envio?', 740, 46, 600), run('ok', lb));
  p.forEach((l, i) => txt(l, -380, -140 + i * 60, 46, INK, 600));
  const b1 = popU(lb, 3, .4), b2 = popU(lb, 3.5, .4), ps = sqAt(lb, [6], .3);
  X.save(); X.translate(-200, 220); X.scale(b1 / Math.sqrt(ps), b1 * ps); box(-180, -56, 360, 112, 56, pressed ? K.green : MB, 10, 8); tel('Confirmar', 0, 3, 50, '#fff', { sw: .12 }); X.restore();
  X.save(); X.translate(200, 220); X.scale(b2, b2); box(-180, -56, 360, 112, 56, '#fff', 10, 8); tel('Recusar', 0, 3, 50, INK, { sw: 0 }); X.restore();
  if (pressed) { const s = popU(lb, 6.25, .4); X.save(); X.translate(200, 95); X.rotate(-8 * D2R); X.scale(s, s); rr(-150, -50, 300, 100, 16); X.lineWidth = 10; X.strokeStyle = K.green; X.stroke(); tel('ENVIADO', 0, 4, 54, K.green, { sw: 0 }); X.restore(); }
  X.restore();
  // a mão do dono sobe e aperta Confirmar na batida 6
  const hu = Ez.out(seg(lb, 4.5, 5.75)), press = lb >= 5.75 && lb < 6.3 ? Math.sin(seg(lb, 5.75, 6.3) * Math.PI) * 30 : 0;
  const hx = lerp(380, 300, hu), hy = lerp(2100, 1175, hu) + press - (lb > 6.3 ? Ez.in(seg(lb, 6.8, 7.6)) * -900 : 0);
  X.save(); X.translate(hx, hy); X.rotate(-12 * D2R); rr(-50, 60, 100, 700, 30); ink(VOCE.camisa); X.beginPath(); X.ellipse(0, 20, 62, 70, 0, 0, 7); ink('#fff', 8); rr(-14, -90, 30, 100, 15); ink('#fff', 7); X.restore();
  burst(290, 1080, lb, 6, K.yellow, 1);
  DONO(820, FLOOR + hop(lb, 14, .5), .9, { hey: pressed ? 1 : 0, open: pressed, look: -8, sq: down(lb) });
  judge('CONFIRMADO!', 490, 1300, lb, 6, K.yellow, 2, 110);
};
SC.sai = (lb, t) => {
  set('stripes', K.orange, '#FFA668', null, t);
  X.save(); X.translate(490, FLOOR); rays(0, 0, 14, '#FFB37A', t * .6); X.restore();
  X.beginPath(); X.arc(490, FLOOR, 300, Math.PI, 0); ink(K.yellow, 9); floor(FLOOR, '#D9692A');
  sticker('18H', 40, 270, K.purple, lb, 0, 9, 64);
  // dois agentes seguem trabalhando no notebook
  X.save(); X.translate(250, 1290); box(-130, -130, 260, 130, 14, '#2C2C3C', 6, 7); mbIcon(0, -66, 70); rr(-170, 0, 340, 24, 8); ink(K.gray, 6); X.restore();
  agent(120, FLOOR + hop(lb, 14), .7, { tag: 'WHATSAPP', aL: 100 + 30 * Math.sin(lb * 4 * Math.PI), aR: 100, open: false });
  agent(380, FLOOR + hop(lb, 14, .5), .7, { tag: 'FINANCEIRO', aR: 100 + 30 * Math.sin(lb * 4 * Math.PI), aL: 100 });
  const S = evB('sai', 'step'), x = lerp(620, 1300, Ez.in(seg(lb, 1, 4)) * .6 + seg(lb, 1, 4) * .4);
  const bag = () => { X.save(); X.translate(0, 84); rr(-36, 0, 72, 54, 10); ink(K.woodD, 6); X.restore(); };
  DONO(x, FLOOR + hop(lb, 26), 1.05, { tag: lb < 1 ? VOCE.nome : null, hey: 0, aL: lb >= .75 && lb < 2 ? 160 + 15 * Math.sin(lb * 20) : 30, aR: 25, itemR: bag, open: lb >= .75 && lb < 2, sq: sqAt(lb, S, .1) });
  if (lb >= 1 && lb < 3.2) { const u = popU(lb, 1, .4); X.save(); X.translate(Math.min(x, 820) - 140, 1060); X.scale(u, u); X.rotate(-5 * D2R); bubble(-120, 0, 300, 'Tchau!', '#fff', 'l', 54); X.restore(); }
};
SC.dorme = (lb, t) => {
  set('stars', K.navy, '#FFE58A', '#1A1A36', t);
  const L = wrap('Trabalha enquanto você dorme', 880, 70, 700); L.forEach((l, i) => chars(l, 490, 300 + i * 78, 70, i ? K.yellow : '#fff', lb, -.45 + i * .2, 1 / 64));
  // quarto: cama com o dono dormindo
  X.save(); X.translate(490, 760 + Math.sin(lb * Math.PI / 2) * 6);
  box(-380, -250, 760, 420, 36, '#3B3B6E', 12, 8); X.beginPath(); X.arc(250, -130, 54, 0, 7); ink(K.yellow, 6); X.beginPath(); X.arc(274, -146, 46, 0, 7); X.fillStyle = '#3B3B6E'; X.fill();
  rr(-320, 40, 640, 90, 20); ink(K.wood, 8); rr(-330, -10, 60, 150, 16); ink(K.woodD, 7);
  rr(-260, -20, 170, 80, 36); ink('#fff', 7);
  X.save(); X.translate(-170, 20); X.rotate(-80 * D2R); human(0, 0, .72, VOCE, { face: 'sleep', aL: 0, aR: 0 }); X.restore();
  const br = 1 + .03 * Math.sin(lb * Math.PI); X.save(); X.translate(40, 40); X.scale(1, br); rr(-160, -70, 440, 100, 40); ink(VOCE.camisa === K.red ? K.sky : K.red, 8); X.restore();
  X.restore();
  evB('dorme', 'zzz').forEach((b, i) => { if (lb >= b) { const u = seg(lb, b, b + 2); X.save(); X.translate(300 + u * 60, 700 - u * 130); const s = popU(lb, b, .4) * (1 - u * .4); X.scale(s, s); tel('Z', 0, 0, 70, '#fff', { sw: .16 }); X.restore(); } });
  // os cinco seguem trabalhando, cada um com seu trabalho saltando
  const P = evB('dorme', 'pip');
  AG.forEach(([nm, ic], i) => {
    const x = 110 + i * 190, y = FLOOR + hop(lb, 16, i % 2 ? .5 : 0);
    agent(x, y, .62, { tag: nm, aL: 100 + 30 * Math.sin((lb + i * .3) * 4 * Math.PI), aR: 100 - 30 * Math.sin((lb + i * .3) * 4 * Math.PI) });
    const b = P[i]; if (b !== undefined && lb >= b) { const u = seg(lb, b, b + 1.2); X.save(); X.translate(x, 1180 - u * 120); const s = popU(lb, b, .4) * (1 - Ez.in(u)); X.scale(s * .9, s * .9); icon(ic, 0, 0, 1); X.restore(); }
  });
};
SC.fim = (lb, t) => {
  set('rays', K.sky, '#CDEDFF', '#5AA8E0', t, { cy: 860 });
  const pu = popU(lb, -.5, .45), bob = Math.sin(lb * Math.PI / 4) * 10;
  burst(490, 830, lb, 1.25, K.yellow, 3.2);   // estouro atrás do cartão no fanfarra
  X.save(); X.translate(490, 830 + bob); X.scale(pu * (1 + .008 * Math.sin(lb * Math.PI / 2)), pu * (1 + .008 * Math.sin(lb * Math.PI / 2))); X.rotate(-1 * D2R);
  box(-420, -500, 840, 1000, 50, CREAM, 14, 10);
  const s1 = popU(lb, -.25, .45); X.save(); X.translate(0, -340); X.scale(s1, s1); X.rotate(Math.sin(lb * Math.PI / 2) * .04); mbIcon(0, 0, 200); X.restore();
  const s2 = popU(lb, 0, .45); X.save(); X.translate(0, -150); X.scale(s2, s2); tel('meu-bot', 0, 0, 120, INK, { sw: 0 }); X.restore();
  const s3 = popU(lb, .25, .45); X.save(); X.translate(0, -30); X.scale(s3, s3); const L = wrap('O sistema operacional agêntico do empresário', 700, 44, 600); L.forEach((l, i) => txt(l, 0, i * 54 - (L.length - 1) * 27, 44, INK, 600, 'center')); X.restore();
  const s4 = popU(lb, .5, .45); X.save(); X.translate(0, 140); X.scale(s4 * (1 + .03 * Math.max(0, Math.sin(lb * Math.PI))), s4 * (1 + .03 * Math.max(0, Math.sin(lb * Math.PI)))); box(-340, -62, 680, 124, 62, K.yellow, 10, 8); tel('Testar grátis por 3 dias', 0, 3, 52, INK, { sw: 0, maxW: 620 }); X.restore();
  const s5 = popU(lb, .75, .45); X.save(); X.translate(0, 250); X.scale(s5, s5); txt('Sem cartão de crédito', 0, 0, 42, INK, 700, 'center'); X.restore();
  const s6 = popU(lb, 1, .45); X.save(); X.translate(0, 340); X.scale(s6, s6); tel('agentesgrok.com', 0, 0, 64, MB, { sw: 0 }); X.restore();
  const s7 = popU(lb, 1.25, .45); X.save(); X.translate(0, 430); X.scale(s7, s7); txt('Para Mac com chip Apple (M1 ou mais novo)', 0, 0, 32, '#555', 600, 'center'); X.restore();
  X.restore();
  for (let i = 0; i < 5; i++) { const b = .5 + i * .25; if (lb < b) continue; agent(140 + i * 175, FLOOR + 60 + hop(lb, 14, i % 2 ? .5 : 0), .5, { hey: Math.floor(lb) % 4 === 3 ? 1 : 0, open: Math.floor(lb) % 4 === 3, sq: sqAt(lb, [b]) }); }
};

// ——— câmera, cortinas e render(t) ———
function punch(t) { let p = 0; for (const [te, a] of PUNCH) { const d = t - te; if (d >= 0 && d < .4) p += a * Math.exp(-d / .06); } return Math.min(p, .06); }
function drawSeg(s, t) {   // câmera do quadro: respiração + punch na batida + zoom próprio da cena (ZS)
  const lb = Math.max(s.t0 > 0 ? -.5 : 0, (t - s.t0) / B);   // a cena começa a se montar durante a cortina
  X.save(); X.translate(W / 2, H / 2); X.rotate(.01 * Math.sin(t * .9)); const z = 1.04 + .015 * Math.sin(t * 1.3) + punch(t); X.scale(z, z); X.translate(-W / 2, -H / 2);
  const f = ZS[s.k] && ZS[s.k](lb); if (f && f[2]) { X.translate(f[0], f[1]); X.scale(1 + f[2], 1 + f[2]); X.translate(-f[0], -f[1]); }
  SC[s.k](lb, t);
  X.restore();
}
// zoom próprio de cada cena: [foco x, foco y, zoom extra]
const ZS = {
  ordem: lb => [490, 860, .12 * Ez.io(seg(lb, 3.5, 4.1)) - .12 * Ez.io(seg(lb, 7, 7.8))],
  ok: lb => [400, 1050, .1 * Ez.io(seg(lb, 4, 4.6)) - .1 * Ez.io(seg(lb, 7, 7.9))],
  a1: lb => [500, 800, .025 * Ez.out(seg(lb, 0, 4))], a2: lb => [500, 800, .025 * Ez.out(seg(lb, 0, 4))], a3: lb => [500, 800, .025 * Ez.out(seg(lb, 0, 4))], a4: lb => [500, 800, .025 * Ez.out(seg(lb, 0, 4))], a5: lb => [500, 800, .025 * Ez.out(seg(lb, 0, 4))],
  fim: lb => [490, 830, .03 * Math.sin(lb * Math.PI / 8)],
};
function render(t) {
  t = clamp(t, 0, DUR - 1e-4); FT = t;
  let i = SEGS.findIndex(s => t < s.t1); if (i < 0) i = SEGS.length - 1;
  X.setTransform(1, 0, 0, 1, 0, 0); X.clearRect(0, 0, W, H);
  drawSeg(SEGS[i], t);
  const nx = SEGS[i + 1], WD = .5 * B;   // cortina: a próxima cena cai do céu em 0,25 s (sem corte seco)
  if (nx && t > nx.t0 - WD) {
    const h = H * seg(t, nx.t0 - WD, nx.t0) ** 2;
    X.save(); X.beginPath(); X.rect(0, 0, W, h); X.clip(); X.translate(0, h - H); drawSeg(nx, t); X.restore();
    X.fillStyle = INK; X.fillRect(0, h - 6, W, 14);
  }
}
await document.fonts.load('700 60px Fredoka'); await document.fonts.load('600 60px Fredoka'); await document.fonts.load('500 60px Fredoka'); await document.fonts.ready;
window.DUR = DUR; window.render = render; window.SEGS = SEGS; render(0); window.READY = true;
