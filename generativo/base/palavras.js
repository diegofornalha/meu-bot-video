// O motor Palavras e cartões: a fala repartida em títulos e em palavras com instante, a quebra em linhas, os cartões prontos e as
// peças de desenho. O palco está em palco-palavras.js; o contrato da cena, em generativo/CONTRATO-PALAVRAS.md.
import { limita, mistura } from './mapa.js';

export const CORES = { fundo: '#0b0a0e', ponto: '#1b1922', cartao: '#17151d', linha: '#2b2834', campo: '#262330', branco: '#f7f4ef', cinza: '#9a95a3', coral: '#f2805a', sol: '#ffc857', verde: '#4ade80', azul: '#5aa9ff', rosa: '#ff6b9a', lilas: '#a98bff' };
export const VIVAS = ['coral', 'sol', 'azul', 'verde', 'lilas', 'rosa'];
export const SANS = '"Avenir Next", "Helvetica Neue", Arial, sans-serif', SERIFA = 'Georgia, "Times New Roman", serif', MONO = 'Menlo, Consolas, monospace';
/** O cartão é desenhado num espaço de 900 × 640, com (0, 0) no canto de cima. */
export const CARTAO = [900, 640];
const TAU = Math.PI * 2;
export const sai = u => 1 - (1 - limita(u)) ** 3, macio = u => { u = limita(u); return u * u * (3 - 2 * u); };
export const salta = u => { if (u <= 0) return 0; if (u >= 1) return 1; const v = u - 1; return 1 + 2.1 * v * v * v + 1.1 * v * v; };
const sorte = i => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
export const cor = (a, b, u) => { const p = rgb(a), q = rgb(b); return '#' + p.map((v, i) => Math.round(mistura(v, q[i], limita(u))).toString(16).padStart(2, '0')).join(''); };
const escura = k => cor(k, '#0a0508', 0.86);   // a letra em cima de uma cor viva

// ——— a fala ———
/** 'Dez páginas *por dia*. | E só.' → títulos, cada um com palavras { s, forte }. */
export function lerFala(texto) {
  let forte = false; return String(texto).split('|').map(p => p.trim().split(/\s+/).filter(Boolean).map(w => { const abre = w.startsWith('*'); if (abre) forte = true; const fecha = /\*[^\w*]*$/.test(abre ? w.slice(1) : w), r = { s: w.replaceAll('*', ''), forte }; if (fecha) forte = false; return r; }).filter(w => w.s)).filter(t => t.length);
}
/** Quando cada palavra entra: os `tempos` da gravação, ou a divisão do trecho pelo tamanho das palavras. */
export function temposDaFala(palavras, de, ate, tempos) { if (tempos) return [...tempos]; const peso = w => w.s.length + 2.5 + (/[.,:;?!…]$/.test(w.s) ? 3 : 0), fim = mistura(de, ate, 0.72), total = palavras.reduce((s, w) => s + peso(w), 0); let t = de + 0.05; return palavras.map(w => { const r = t; t += (fim - de) * peso(w) / total; return r; }); }
/** As falas prontas para o palco: a cor, o cartão e os títulos, cada um com começo, fim e palavras no tempo. */
export function monta(falas, D) {
  const F = falas.map((f, i) => { const ate = falas[i + 1]?.de ?? D, grupos = lerFala(f.texto), todas = grupos.flat(), T = temposDaFala(todas, f.de, f.ate ?? ate, f.tempos); let n = 0; return { ...f, ate, cor: f.cor || VIVAS[i % VIVAS.length], titulos: grupos.map(g => ({ palavras: g.map(w => ({ ...w, t: T[n++] })) })) }; });
  const L = F.flatMap(f => f.titulos); L.forEach((t, i) => { t.de = i ? t.palavras[0].t - 0.07 : -1; }); L.forEach((t, i) => { t.ate = L[i + 1]?.de ?? D + 9; }); return F;
}
/** Reparte um título em linhas que cabem em `larg`: as palavras fortes ficam juntas, numa linha só delas. `mede(palavra)` dá a largura. */
export function emLinhas(palavras, larg, mede, espaco) {
  const L = []; let w = 0; for (const p of palavras) { const m = mede(p), l = L.at(-1); if (l && l[0].forte === p.forte && w + espaco + m <= larg) { l.push(p); w += espaco + m; } else { L.push([p]); w = m; } }
  // palavra sozinha no fim de uma linha comum desce feio: puxa uma da linha de cima
  for (let i = 1; i < L.length; i++) if (L[i].length === 1 && !L[i][0].forte && !L[i - 1][0].forte && L[i - 1].length > 2) L[i].unshift(L[i - 1].pop());
  return L;
}

// ——— as peças de desenho ———
/** As ferramentas de um cartão: `c` é o canvas; as cores aceitam nome da paleta ou #rrggbb. */
export function ferramentas(c, C) {
  const k = x => C[x] || x, d = {
    c, k, limita, mistura, sai, macio, salta, sorte, cor: (a, b, u) => cor(k(a), k(b), u),
    ret(x, y, w, h, r, pinta) { c.beginPath(); c.roundRect(x, y, Math.max(0, w), Math.max(0, h), r); if (pinta) { c.fillStyle = k(pinta); c.fill(); } },
    disco(x, y, r, pinta) { c.beginPath(); c.arc(x, y, Math.max(0, r), 0, TAU); c.fillStyle = k(pinta); c.fill(); },
    em({ x = 0, y = 0, escala = 1, giro = 0, some = 0 }, faz) { if (some >= 0.997 || escala <= 0) return; c.save(); c.globalAlpha *= limita(1 - some); c.translate(x, y); c.rotate(giro * Math.PI / 180); c.scale(escala, escala); faz(); c.restore(); },
    risco(pts, larg, pinta) { c.strokeStyle = k(pinta); c.lineWidth = larg; c.lineCap = c.lineJoin = 'round'; c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(...p) : c.moveTo(...p))); c.stroke(); },
    /** Texto que encolhe para caber em `larg`. Devolve a largura. */
    txt(s, x, y, { px = 40, cor: q = 'branco', peso = 600, al = 'left', larg = Infinity, fonte = SANS } = {}) { s = String(s); c.font = `${peso} ${px}px ${fonte}`; const w = c.measureText(s).width; if (w > larg) { px *= larg / w; c.font = `${peso} ${px}px ${fonte}`; } c.fillStyle = k(q); c.textAlign = al; c.textBaseline = 'alphabetic'; c.fillText(s, x, y); return Math.min(w, larg); },
    linhas(s, larg, px, peso = 500) { c.font = `${peso} ${px}px ${SANS}`; const L = ['']; for (const w of String(s).split(/\s+/)) { const n = `${L.at(-1)} ${w}`.trim(); if (c.measureText(n).width > larg && L.at(-1)) L.push(w); else L[L.length - 1] = n; } return L; },
    painel(x = 0, y = 0, w = CARTAO[0], h = CARTAO[1], r = 46, pinta = 'cartao') { c.save(); c.shadowColor = 'rgba(0,0,0,.55)'; c.shadowBlur = 60; c.shadowOffsetY = 24; d.ret(x, y, w, h, r, pinta); c.restore(); c.strokeStyle = C.linha; c.lineWidth = 2.5; d.ret(x, y, w, h, r); c.stroke(); },
    clarao(x, y, r, pinta, a) { const q = c.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, k(pinta)); q.addColorStop(1, k(pinta) + '00'); c.save(); c.globalAlpha *= a; c.fillStyle = q; c.fillRect(x - r, y - r, 2 * r, 2 * r); c.restore(); },
    visto(x, y, r, pinta, u) { d.em({ x, y, escala: salta(u) }, () => { d.disco(0, 0, r, pinta); d.risco([[-r * 0.42, r * 0.03], [-r * 0.1, r * 0.34], [r * 0.44, -r * 0.3]], r * 0.22, escura(k(pinta))); }); },
    cursor(x, y, aperta = 0) { d.em({ x, y, escala: 2.6 * (1 - 0.16 * aperta) }, () => { c.beginPath(); [[0, 0], [0, 30], [8, 23], [13.5, 35], [19, 32.5], [13.5, 21], [23, 21]].forEach((p, i) => (i ? c.lineTo(...p) : c.moveTo(...p))); c.closePath(); c.fillStyle = '#fff'; c.strokeStyle = '#111'; c.lineWidth = 2; c.lineJoin = 'round'; c.fill(); c.stroke(); }); },
    icone(nome, x, y, tam, pinta = 'branco') { if (!ICONES[nome]) throw new Error(`o ícone "${nome}" não existe (${Object.keys(ICONES).join(', ')})`); d.em({ x, y, escala: tam / 200 }, () => { c.strokeStyle = c.fillStyle = k(pinta); c.lineWidth = 13; c.lineCap = c.lineJoin = 'round'; ICONES[nome](d, c, k(pinta)); }); },
  }; return d;
}
const tra = (c, faz) => { c.beginPath(); faz(); c.stroke(); };
/** Ícones de linha, dentro de -100 a 100. */
export const ICONES = {
  livro: (d, c) => { tra(c, () => { c.moveTo(0, -52); c.quadraticCurveTo(-46, -78, -92, -62); c.lineTo(-92, 58); c.quadraticCurveTo(-46, 42, 0, 68); c.quadraticCurveTo(46, 42, 92, 58); c.lineTo(92, -62); c.quadraticCurveTo(46, -78, 0, -52); c.lineTo(0, 68); }); },
  relogio: (d, c) => { tra(c, () => c.arc(0, 0, 84, 0, TAU)); tra(c, () => { c.moveTo(0, -48); c.lineTo(0, 0); c.lineTo(34, 20); }); },
  alvo: (d, c, k) => { for (const r of [86, 50]) tra(c, () => c.arc(0, 0, r, 0, TAU)); d.disco(0, 0, 16, k); },
  camera: (d, c) => { d.ret(-90, -48, 180, 122, 24); c.stroke(); tra(c, () => { c.moveTo(-40, -50); c.lineTo(-24, -78); c.lineTo(24, -78); c.lineTo(40, -50); }); tra(c, () => c.arc(0, 12, 34, 0, TAU)); },
  celular: (d, c, k) => { d.ret(-52, -92, 104, 184, 22); c.stroke(); d.disco(0, 66, 8, k); },
  dinheiro: (d, c) => { d.ret(-94, -56, 188, 112, 18); c.stroke(); tra(c, () => c.arc(0, 0, 28, 0, TAU)); for (const s of [-1, 1]) tra(c, () => { c.moveTo(s * 64, -8); c.lineTo(s * 64, 8); }); },
  casa: (d, c) => tra(c, () => { c.moveTo(-90, -4); c.lineTo(0, -82); c.lineTo(90, -4); c.moveTo(-64, -24); c.lineTo(-64, 78); c.lineTo(64, 78); c.lineTo(64, -24); c.moveTo(-18, 78); c.lineTo(-18, 26); c.lineTo(18, 26); c.lineTo(18, 78); }),
  pessoa: (d, c) => { tra(c, () => c.arc(0, -40, 40, 0, TAU)); tra(c, () => { c.moveTo(-78, 82); c.quadraticCurveTo(-74, 22, 0, 22); c.quadraticCurveTo(74, 22, 78, 82); }); },
  coracao: (d, c) => tra(c, () => { c.moveTo(0, 74); c.bezierCurveTo(-120, 0, -82, -88, -34, -74); c.quadraticCurveTo(-8, -66, 0, -36); c.quadraticCurveTo(8, -66, 34, -74); c.bezierCurveTo(82, -88, 120, 0, 0, 74); }),
  estrela: (d, c) => tra(c, () => { for (let i = 0; i < 10; i++) { const a = i / 10 * TAU - Math.PI / 2, r = i % 2 ? 38 : 88; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.closePath(); }),
  xicara: (d, c) => tra(c, () => { c.moveTo(-74, -30); c.lineTo(50, -30); c.lineTo(42, 48); c.quadraticCurveTo(38, 72, 14, 72); c.lineTo(-38, 72); c.quadraticCurveTo(-62, 72, -66, 48); c.closePath(); c.moveTo(48, -10); c.quadraticCurveTo(92, -12, 82, 22); c.quadraticCurveTo(74, 44, 44, 40); for (const x of [-34, 8]) { c.moveTo(x, -54); c.quadraticCurveTo(x + 16, -70, x, -88); } }),
  onibus: (d, c, k) => { d.ret(-84, -72, 168, 126, 24); c.stroke(); tra(c, () => { c.moveTo(-84, 0); c.lineTo(84, 0); c.moveTo(0, -72); c.lineTo(0, 0); }); for (const s of [-1, 1]) d.disco(s * 46, 66, 18, k); },
  lua: (d, c) => tra(c, () => { c.arc(0, 0, 80, 0.5, 4.2); c.quadraticCurveTo(-26, 40, 70, 38); }),
  tela: (d, c) => { d.ret(-92, -70, 184, 116, 16); c.stroke(); tra(c, () => { c.moveTo(-36, 80); c.lineTo(36, 80); c.moveTo(0, 48); c.lineTo(0, 78); }); },
  planta: (d, c) => tra(c, () => { c.moveTo(0, 82); c.lineTo(0, -20); c.quadraticCurveTo(-74, -10, -72, -74); c.quadraticCurveTo(-4, -76, 0, -20); c.moveTo(0, 26); c.quadraticCurveTo(66, 30, 70, -28); c.quadraticCurveTo(6, -30, 0, 26); }),
  sino: (d, c, k) => { tra(c, () => { c.moveTo(-76, 46); c.quadraticCurveTo(-52, 22, -54, -16); c.quadraticCurveTo(-50, -72, 0, -74); c.quadraticCurveTo(50, -72, 54, -16); c.quadraticCurveTo(52, 22, 76, 46); c.closePath(); }); d.disco(0, 72, 15, k); },
};

// ——— os cartões prontos: (d, q, t, viva, D) — q é o que a cena escreveu; t, os segundos desde que o cartão entrou; D, quanto ele dura ———
export const CARTOES = {
  /** Conversa: { nome, mensagens: [{ eu, texto }] } */
  conversa(d, q, t, viva, D) {
    d.painel(); d.disco(74, 78, 34, viva); d.icone('pessoa', 74, 78, 38, escura(d.k(viva))); d.txt(q.nome || 'Conversa', 128, 92, { px: 42, peso: 700, larg: 700 }); d.c.fillStyle = d.k('linha'); d.c.fillRect(0, 142, 900, 2.5);
    const n = q.mensagens.length, passo = Math.min(1.5, D * 0.68 / n), B = q.mensagens.map(m => { let px = 46, L; do { L = d.linhas(m.texto, 520, px); px -= 3; } while (L.length > 3 && px > 28); return { ...m, px: px + 3, L, h: L.length * (px + 3) * 1.24 + 46 }; }), total = B.reduce((s, b) => s + b.h + 20, 0), k = Math.min(1, 470 / total); let y = 170;
    d.c.save(); d.c.beginPath(); d.c.rect(0, 145, 900, 490); d.c.clip(); B.forEach((b, i) => { const a = 0.2 + i * passo, u = sai((t - a) / 0.22); d.c.font = `500 ${b.px}px ${SANS}`; const w = Math.max(...b.L.map(l => d.c.measureText(l).width)) + 80; d.em({ x: b.eu ? 860 : 40, y: y + (1 - u) * 30, escala: k, some: 1 - u }, () => { const x = b.eu ? -w : 0; d.ret(x, 0, w, b.h, [38, 38, b.eu ? 10 : 38, b.eu ? 38 : 10], b.eu ? viva : 'campo'); let r = b.eu ? (t - a) * 46 : 999; b.L.forEach((l, j) => { d.txt(l.slice(0, Math.max(0, Math.floor(r))), x + 40, 23 + b.px * 0.95 + j * b.px * 1.24, { px: b.px, peso: 500, cor: b.eu ? escura(d.k(viva)) : 'branco' }); r -= l.length + 1; }); }); y += (b.h + 20) * k; }); d.c.restore();
  },
  /** Passos que se cumprem: { itens: [{ icone, texto }] } */
  passos(d, q, t, viva, D) { const n = q.itens.length, h = (640 - 24 * (n - 1)) / n, p = D * 0.62 / n; q.itens.forEach((it, i) => { const a = 0.05 + i * p, u = sai((t - a) / 0.35), k = VIVAS[(VIVAS.indexOf(viva) + i + VIVAS.length) % VIVAS.length] || viva, m = h / 2; d.em({ y: i * (h + 24) + (1 - u) * 60, some: 1 - u }, () => { d.painel(0, 0, 900, h, 40); const r = Math.min(58, h * 0.32); d.ret(36, m - r, 2 * r, 2 * r, r * 0.4, k); if (it.icone) d.icone(it.icone, 36 + r, m, r * 1.35, escura(d.k(k))); else d.txt(i + 1, 36 + r, m + r * 0.36, { px: r, peso: 700, al: 'center', cor: escura(d.k(k)) }); d.txt(it.texto, 36 + 2 * r + 34, m + 18, { px: 50, peso: 700, larg: 600 - r }); d.visto(840, m, 28, 'verde', (t - a - Math.min(0.5, p * 0.6)) / 0.35); }); }); },
  /** Duas colunas que se comparam: { esquerda: { titulo, itens }, direita: { titulo, itens } } */
  colunas(d, q, t) { [[q.esquerda, 'verde', 0], [q.direita, 'rosa', 462]].forEach(([col, k, x], i) => { const e = sai((t - i * 0.22) / 0.3), h = Math.min(140, 480 / col.itens.length); d.em({ x, y: (1 - e) * 60, some: 1 - e }, () => { d.painel(0, 0, 438, 640, 42); d.txt(col.titulo, 219, 88, { px: 48, peso: 700, al: 'center', cor: k, larg: 380 }); col.itens.forEach((s, j) => { const u = limita((t - 0.35 - i * 0.18 - j * 0.16) / 0.3), y = 130 + j * h, m = y + (h - 16) / 2; d.em({ some: 1 - u }, () => { d.ret(26, y, 386, h - 16, 24, 'campo'); if (i) { d.risco([[52, m - 13], [78, m + 13]], 8, k); d.risco([[78, m - 13], [52, m + 13]], 8, k); } else d.risco([[50, m + 1], [62, m + 13], [82, m - 13]], 8, k); const L = d.linhas(s, 285, 34, 600).slice(0, 2); L.forEach((l, z) => d.txt(l, 104, m + 12 + (z - (L.length - 1) / 2) * 40, { px: 34, larg: 290 })); }); }); }); }); },
  /** Um editor de texto ou de código: { titulo, linhas: ['…'] } */
  codigo(d, q, t, viva, D) { d.painel(); ['#ff6b6b', 'sol', 'verde'].forEach((k, i) => d.disco(52 + i * 36, 52, 11, k)); d.txt(q.titulo || '', 450, 64, { px: 32, al: 'center', cor: 'cinza', larg: 560 }); const n = q.linhas.length, h = Math.min(78, 500 / n), px = Math.min(38, h * 0.56), total = q.linhas.join('').length; let r = total * limita((t - 0.1) / (D * 0.6)); q.linhas.forEach((l, i) => { const y = 146 + i * h; d.txt(i + 1, 62, y, { px: px * 0.8, fonte: MONO, peso: 400, cor: '#4a4656', al: 'right' }); const s = l.slice(0, Math.floor(Math.max(0, r))), w = d.txt(s, 92, y, { px, fonte: MONO, peso: 400, larg: 770, cor: i % 3 === 0 ? viva : i % 3 === 1 ? 'branco' : 'sol' }); if (r > 0 && r <= l.length && t % 0.5 < 0.32) { d.c.fillStyle = d.k('branco'); d.c.fillRect(96 + w, y - px * 0.8, 4, px); } r -= l.length; }); },
  /** Quadradinhos que se enchem: { total, cheios, titulo, icone } */
  grade(d, q, t, viva, D) { d.painel(); const n = Math.min(40, q.total), col = n <= 8 ? 4 : n <= 15 ? 5 : n <= 28 ? 7 : 8, lin = Math.ceil(n / col), y0 = q.titulo ? 130 : 44, g = 18, w = Math.min((820 - g * (col - 1)) / col, (640 - y0 - 40 - g * (lin - 1)) / lin), x0 = (900 - col * w - (col - 1) * g) / 2; if (q.titulo) d.txt(q.titulo, 450, 88, { px: 48, peso: 700, al: 'center', larg: 800 }); for (let i = 0; i < n; i++) { const x = x0 + (i % col) * (w + g) + w / 2, y = y0 + Math.floor(i / col) * (w + g) + w / 2, u = salta((t - 0.1 - i * 0.25 / n) / 0.35), v = i < (q.cheios ?? n) ? limita((t - 0.4 - i * D * 0.55 / Math.max(1, q.cheios ?? n)) / 0.22) : 0; d.em({ x, y, escala: u * (1 + 0.14 * Math.sin(v * Math.PI)) }, () => { d.ret(-w / 2, -w / 2, w, w, w * 0.2, d.cor('campo', viva, v)); if (q.icone) d.icone(q.icone, 0, 0, w * 0.62, v > 0.5 ? escura(d.k(viva)) : '#5a5568'); }); } },
  /** Uma barra que chega a 100%: { titulo, icone, pronto } */
  progresso(d, q, t, viva, D) { d.painel(); const u = macio((t - 0.15) / (D * 0.55)), b = 0.15 + D * 0.55; d.clarao(450, 250, 260, viva, 0.28 + 0.2 * u); d.em({ x: 450, y: 245, escala: 1 + 0.1 * Math.sin(limita((t - b) / 0.35) * Math.PI) }, () => d.icone(q.icone || 'estrela', 0, 0, 230, d.cor('cinza', viva, u))); d.txt(t < b ? q.titulo : q.pronto || q.titulo, 450, 468, { px: 50, peso: 700, al: 'center', larg: 800 }); d.ret(90, 530, 580, 22, 11, '#34313e'); d.ret(90, 530, Math.max(22, 580 * u), 22, 11, viva); if (t < b) d.txt(`${Math.round(u * 100)}%`, 810, 557, { px: 48, peso: 700, al: 'right' }); else d.visto(770, 541, 32, viva, (t - b) / 0.4); },
  /** Um número grande que conta até o valor: { valor, antes, depois, texto, casas } */
  numero(d, q, t, viva, D) { d.painel(); const u = sai((t - 0.1) / Math.min(1.4, D * 0.5)), casas = q.casas || 0, s = (q.valor * u).toLocaleString('pt-BR', { minimumFractionDigits: casas, maximumFractionDigits: casas }); d.clarao(450, 280, 330, viva, 0.3); d.em({ x: 450, y: 370, escala: 1 + 0.06 * Math.sin(limita((t - Math.min(1.4, D * 0.5)) / 0.35) * Math.PI) }, () => d.txt(`${q.antes || ''}${s}${q.depois || ''}`, 0, 0, { px: 290, peso: 700, al: 'center', cor: viva, larg: 800 })); d.txt(q.texto, 450, 510, { px: 56, peso: 600, al: 'center', larg: 800 }); },
  /** Coisas que ficam de fora, riscadas uma a uma: { itens: [{ icone, texto }], risca } */
  icones(d, q, t, viva, D) { const n = q.itens.length, w = Math.min(420, (900 - 30 * (n - 1)) / n), x0 = (900 - n * w - (n - 1) * 30) / 2, p = D * 0.55 / n, H = Math.min(500, w + 110); q.itens.forEach((it, i) => { const a = i * p, e = salta((t - a) / 0.45), u = q.risca === false ? 0 : sai((t - a - Math.min(0.7, p * 0.7)) / 0.22); d.em({ x: x0 + i * (w + 30) + w / 2, y: 320, escala: e, giro: (i % 2 ? 1.5 : -1.5) * (1 + u) }, () => { d.painel(-w / 2, -H / 2, w, H, 52); d.icone(it.icone, 0, -36, w * 0.56, u > 0.5 ? 'cinza' : 'branco'); d.txt(it.texto, 0, H / 2 - 40, { px: 46, peso: 700, al: 'center', larg: w - 50, cor: u > 0.5 ? 'cinza' : 'branco' }); if (u) d.risco([[-w * 0.33, H * 0.26], [mistura(-w * 0.33, w * 0.33, u), mistura(H * 0.26, -H * 0.4, u)]], 22, viva); }); }); },
  /** Um botão que alguém aperta: { icone, titulo, texto, botao, depois } */
  botao(d, q, t, viva, D) { const c = Math.min(D * 0.55, 1.9), u = limita((t - c) / 0.18), m = macio((t - 0.35) / (c - 0.45)), ap = Math.sin(limita((t - c + 0.08) / 0.24) * Math.PI), f = macio((t - c - 0.55) / 0.5); d.painel(0, 40, 900, 560, 48); d.disco(150, 190, 84, viva); d.icone(q.icone || 'estrela', 150, 190, 104, escura(d.k(viva))); d.txt(q.titulo, 270, 184, { px: 56, peso: 700, larg: 580 }); d.txt(q.texto || '', 270, 244, { px: 38, peso: 500, cor: 'cinza', larg: 580 }); d.em({ x: 450, y: 440, escala: 1 - 0.04 * ap }, () => { d.ret(-380, -66, 760, 132, 34, d.cor(viva, '#2a2733', u)); d.txt(u < 0.5 ? q.botao : q.depois || q.botao, 0, 18, { px: 52, peso: 700, al: 'center', larg: 640, cor: u < 0.5 ? escura(d.k(viva)) : 'branco' }); d.visto(326, 0, 26, 'verde', (t - c - 0.15) / 0.35); }); if (t > c) { const o = limita((t - c) / 0.5); d.em({ some: o }, () => { d.c.strokeStyle = d.k('branco'); d.c.lineWidth = 5; d.c.beginPath(); d.c.arc(560, 452, 20 + o * 130, 0, TAU); d.c.stroke(); }); } d.em({ some: f }, () => d.cursor(mistura(880, 556, m) + f * 120, mistura(640, 448, m) + f * 120, ap)); },
  /** Barras que sobem: { barras: [{ texto, valor, mostra }], titulo } */
  grafico(d, q, t, viva, D) { d.painel(); const n = q.barras.length, M = Math.max(...q.barras.map(b => b.valor)), y0 = q.titulo ? 210 : 130, w = Math.min(190, 780 / n - 26), g = (820 - n * w) / n; if (q.titulo) d.txt(q.titulo, 450, 88, { px: 46, peso: 700, al: 'center', larg: 800 }); q.barras.forEach((b, i) => { const u = sai((t - 0.15 - i * D * 0.4 / n) / 0.6), h = Math.max(10, (548 - y0) * b.valor / M * u), x = 40 + g / 2 + i * (w + g), ult = i === n - 1; d.ret(x, 552 - h, w, h, Math.min(20, h / 2), ult ? viva : '#4a4656'); d.em({ some: 1 - u }, () => d.txt(b.mostra ?? b.valor.toLocaleString('pt-BR'), x + w / 2, 530 - h, { px: 44, peso: 700, al: 'center', larg: w + g - 8, cor: ult ? viva : 'branco' })); d.txt(b.texto, x + w / 2, 604, { px: 36, al: 'center', cor: 'cinza', larg: w + g - 12 }); }); },
  /** Um aviso que chega no alto da tela: { icone, titulo, texto, hora } — ou vários, em `avisos` */
  aviso(d, q, t, viva, D) { const A = q.avisos || [q], n = A.length, h = Math.min(190, 600 / n - 20), y0 = (640 - n * (h + 20) + 20) / 2; A.forEach((a, i) => { const u = salta((t - 0.1 - i * D * 0.5 / n) / 0.45), k = VIVAS[(Math.max(0, VIVAS.indexOf(viva)) + i) % VIVAS.length], m = h / 2; d.em({ x: 450, y: y0 + i * (h + 20) + m - (1 - u) * 90, escala: 0.8 + 0.2 * u, some: 1 - limita(u) }, () => { d.painel(-450, -m, 900, h, 42); d.ret(-418, -52, 104, 104, 28, k); d.icone(a.icone || 'sino', -366, 0, 70, escura(d.k(k))); d.txt(a.titulo, -284, a.texto ? -10 : 16, { px: 46, peso: 700, larg: a.hora ? 540 : 700 }); if (a.texto) d.txt(a.texto, -284, 44, { px: 36, peso: 500, cor: 'cinza', larg: 700 }); if (a.hora) d.txt(a.hora, 418, -14, { px: 32, al: 'right', cor: 'cinza' }); }); }); },
};
const PEDE = { conversa: q => Array.isArray(q.mensagens) && q.mensagens.length >= 1 && q.mensagens.length <= 4 && q.mensagens.every(m => m?.texto), passos: q => q.itens?.length >= 2 && q.itens.length <= 4 && q.itens.every(i => i?.texto), colunas: q => [q.esquerda, q.direita].every(c => c?.titulo && c.itens?.length >= 1 && c.itens.length <= 4), codigo: q => q.linhas?.length >= 1 && q.linhas.length <= 9, grade: q => q.total >= 2 && q.total <= 40, progresso: q => !!q.titulo, numero: q => Number.isFinite(q.valor) && !!q.texto, icones: q => q.itens?.length >= 1 && q.itens.length <= 3 && q.itens.every(i => ICONES[i?.icone] && i.texto), botao: q => !!(q.titulo && q.botao), grafico: q => q.barras?.length >= 2 && q.barras.length <= 6 && q.barras.every(b => b?.texto && b.valor >= 0) && q.barras.some(b => b.valor > 0), aviso: q => (q.avisos || [q]).length <= 3 && (q.avisos || [q]).every(a => a?.titulo) };

// ——— o que a cena tem de trazer ———
export function errosDaCena(f, D) {
  if (!f || typeof f !== 'object' || !Array.isArray(f.falas) || !f.falas.length) return ['criar(ctx) precisa devolver { falas: [{ de, texto, cartao }] }'];
  const sai = [], C = { ...CORES, ...(f.cores || {}) }; for (const [k, c] of Object.entries(f.cores || {})) if (!/^#[0-9a-f]{6}$/i.test(c)) sai.push(`cores.${k}: use #rrggbb`);
  if (f.falas[0].de > 0.6) sai.push('falas[0].de: a primeira fala começa até 0,6 s, para o vídeo não abrir vazio');
  f.falas.forEach((x, i) => { const q = `falas[${i}]`, prox = f.falas[i + 1]?.de ?? D, n = typeof x.texto === 'string' ? lerFala(x.texto).flat().length : 0; if (!n) return sai.push(`${q}.texto: falta o texto`);
    if (!Number.isFinite(x.de) || x.de < 0 || !(prox - x.de >= 0.8)) sai.push(`${q}.de: em segundos, em ordem, com pelo menos 0,8 s até a próxima (ou até o fim)`); if ((x.texto.match(/\*/g) || []).length % 2) sai.push(`${q}.texto: asterisco sem par`); if (x.ate !== undefined && !(x.ate > x.de && x.ate <= prox + 1e-6)) sai.push(`${q}.ate: entre o começo desta fala e o da próxima`);
    if (x.tempos && (x.tempos.length !== n || x.tempos.some((t, j) => !Number.isFinite(t) || t < x.de - 0.01 || t > prox || (j && t < x.tempos[j - 1])))) sai.push(`${q}.tempos: um instante por palavra (${n}), em ordem, dentro da fala`);
    if (lerFala(x.texto).some(t => t.length > 9)) sai.push(`${q}.texto: mais de 9 palavras de uma vez na tela: reparta com |`); if (x.cor && !/^#[0-9a-f]{6}$/i.test(C[x.cor] || x.cor)) sai.push(`${q}.cor: um nome (${VIVAS.join(', ')}) ou #rrggbb`);
    const c = x.cartao; if (c === undefined && i === 0) sai.push(`${q}.cartao: a primeira fala precisa de um cartão`); if (c && typeof c !== 'function') { if (!CARTOES[c.tipo]) sai.push(`${q}.cartao.tipo: "${c.tipo}" não existe (${Object.keys(CARTOES).join(', ')}), ou use uma função`); else if (!PEDE[c.tipo](c)) sai.push(`${q}.cartao: falta ou sobra alguma coisa no cartão "${c.tipo}" (veja a tabela do contrato)`); } });
  return sai;
}
export { limita, mistura };
