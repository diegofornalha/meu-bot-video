// As peças do motor Luz no escuro: um herói que brilha num mundo violeta, desenhado em 2D. Contrato em
// generativo/CONTRATO-LUZ.md. Tudo é função do instante: nada se acumula entre quadros. Medidas em unidades: o lado
// menor do quadro tem 1000, o centro é (0, 0) e y cresce para baixo.
const TAU = Math.PI * 2, CREME = '#FFF6DC', PUPILA = '#1B1147', TRACO = '#4A1550', SOMBRA = '#26043A';
const lim = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t;
export const passo = (t, a, b) => { const u = lim((t - a) / (b - a || 1e-9)); return u * u * (3 - 2 * u); };
export const chega = (t, a, b) => 1 - (1 - lim((t - a) / (b - a || 1e-9))) ** 3;
/** Passa do alvo e assenta. `s` segundos desde o começo; `volta` = duração de um balanço; `amortece` 0 (solto) a 1 (firme). */
export const mola = (s, volta = 0.5, amortece = 0.5) => { if (s <= 0) return 0; const w = TAU / volta; return 1 - Math.exp(-amortece * w * s) * (Math.cos(w * s) + amortece * Math.sin(w * s)); };
export const treme = (s, dura = 0.12) => s < 0 ? 0 : Math.exp(-1.6 * s / dura) * Math.cos(s * 114);
export const acaso = i => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
/** 0 aberto, 1 fechado: uma piscada em cada instante da lista (0,07 s fechando, 0,03 fechado, 0,12 abrindo). */
export const pisca = (t, ...quando) => quando.reduce((m, q) => { const s = t - q; return s < 0 || s > 0.22 ? m : Math.max(m, s < 0.07 ? s / 0.07 : s < 0.1 ? 1 : 1 - (s - 0.1) / 0.12); }, 0);
/** O raio do círculo que troca a cena, em unidades, `s` segundos depois do começo. */
export const raioDaTroca = s => s <= 0 ? 0 : 1000 * s + 6200 * s * s;
/** Quanto a troca em círculo dura até o buraco cobrir um quadro com essa meia diagonal (o buraco abre 0,13 s depois). */
export const tempoDaTroca = r => (-1000 + Math.sqrt(1e6 + 4 * 6200 * r)) / (2 * 6200) + 0.13;
/** Qual cena está no ar em `t` (as cenas vêm em ordem de t). */
export const cenaEm = (cenas, t) => { let i = 0; while (i + 1 < cenas.length && t >= cenas[i + 1].t - 1e-9) i++; return i; };
/** O que está errado na lista de cenas e de textos (lista vazia = nada). */
export function errosDoRoteiro(cenas, legendas, etiquetas, D) {
  const e = []; if (!cenas.length) e.push('chame kit.cenas([...]) em criar, com pelo menos uma cena'); if (cenas.length && cenas[0].t !== 0) e.push('a primeira cena começa em t: 0');
  cenas.forEach((c, i) => { if (typeof c.desenha !== 'function') e.push(`cenas[${i}]: falta desenha(u, s, t)`); if (i && !(c.t > cenas[i - 1].t)) e.push(`cenas[${i}]: t tem de crescer`); if (c.t >= D) e.push(`cenas[${i}]: começa depois do fim (${D} s)`); if (c.troca && !['corte', 'circulo'].includes(c.troca)) e.push(`cenas[${i}]: troca é "corte" ou "circulo"`); });
  for (const [nome, l] of [['legenda', legendas], ['etiqueta', etiquetas]]) l.forEach((x, i) => { if (!Array.isArray(x.t) || !(x.t[1] > x.t[0])) e.push(`${nome}[${i}]: t é [entra, sai]`); if (!String(x.texto || '').trim()) e.push(`${nome}[${i}]: falta texto`); });
  return e;
}
/** O que vale olhar de novo: leitura corrida, círculo demais, fim curto. */
export function avisosDoRoteiro(cenas, legendas, etiquetas, D) {
  const a = []; for (const l of legendas) { const n = l.texto.trim().split(/\s+/).length, s = l.t[1] - l.t[0]; if (n / s > 2.8) a.push(`legenda "${l.texto.slice(0, 40)}": ${n} palavras em ${s.toFixed(1)} s, não dá tempo de ler`); }
  legendas.slice(1).forEach((l, i) => { if (l.t[0] < legendas[i].t[1] - 1e-6) a.push(`a legenda "${l.texto.slice(0, 30)}" entra antes de a anterior sair`); });
  for (const e of etiquetas) { if (e.t[1] - e.t[0] < 1) a.push(`etiqueta "${e.texto}": menos de 1 s na tela`); if (e.texto.trim().split(/\s+/).length > 3) a.push(`etiqueta "${e.texto}": até 3 palavras`); }
  const c = cenas.filter(x => x.troca === 'circulo'); if (c.length > Math.max(2, D / 7)) a.push(`${c.length} trocas em círculo: use menos, e cortes nas outras`);
  if (cenas.length && D - cenas.at(-1).t < 1.8) a.push('a última cena tem menos de 1,8 s: dê tempo ao fim'); return a;
}
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
export const cor = (a, b, k) => { const p = hex(a), q = hex(b); return '#' + p.map((v, i) => Math.round(mix(v, q[i], lim(k))).toString(16).padStart(2, '0')).join(''); };
export const alfa = (h, a) => { const p = hex(h); return `rgba(${p[0]},${p[1]},${p[2]},${lim(a)})`; };

/** O rosto em números; duas caras se misturam: cara: ['triste', 'feliz', k]. */
export const CARAS = {
  calmo: { fecha: 0, bravo: 0, triste: 0, sobe: 0, abre: 0, sorri: 0.25, larg: 50, rubor: 0, tam: 1 },
  feliz: { fecha: 0, bravo: 0, triste: 0, sobe: 10, abre: 0.36, sorri: 0.7, larg: 76, rubor: 0.7, tam: 1.04 },
  ri: { fecha: 0, bravo: 0, triste: 0, sobe: 22, abre: 0.9, sorri: 0.5, larg: 112, rubor: 0.7, tam: 1.06 },
  sono: { fecha: 1, bravo: 0, triste: 0, sobe: 0, abre: 0, sorri: 0.3, larg: 40, rubor: 0, tam: 1 },
  tedio: { fecha: 0.45, bravo: 0, triste: 0, sobe: -4, abre: 0, sorri: -0.1, larg: 44, rubor: 0, tam: 1 },
  triste: { fecha: 0.36, bravo: 0, triste: 0.85, sobe: 4, abre: 0, sorri: -0.6, larg: 42, rubor: 0, tam: 1.04 },
  bravo: { fecha: 0.3, bravo: 0.8, triste: 0, sobe: -6, abre: 0, sorri: -0.4, larg: 50, rubor: 0.3, tam: 0.94 },
  forca: { fecha: 0.62, bravo: 0.7, triste: 0, sobe: -6, abre: 0, sorri: -0.25, larg: 48, rubor: 1, tam: 0.94 },
  medo: { fecha: 0, bravo: 0, triste: 0.7, sobe: 16, abre: 0.18, sorri: -0.3, larg: 52, rubor: 0, tam: 0.72 },
  espanto: { fecha: 0, bravo: 0, triste: 0, sobe: 24, abre: 0.6, sorri: 0, larg: 44, rubor: 0, tam: 0.82 },
  encanto: { fecha: 0, bravo: 0, triste: 0.25, sobe: 18, abre: 0.3, sorri: 0.4, larg: 46, rubor: 0.4, tam: 1.16 },
};
export function rosto(cara = 'calmo') {
  const [a, b, k = 1] = Array.isArray(cara) ? cara : [cara, cara, 0]; for (const n of [a, b]) if (!CARAS[n]) throw new Error(`não conheço a cara "${n}"; tem: ${Object.keys(CARAS).join(', ')}`);
  return Object.fromEntries(Object.keys(CARAS.calmo).map(c => [c, mix(CARAS[a][c], CARAS[b][c], lim(k))]));
}
/** O contorno de cada forma de herói, com raio 150 (o rosto fica em volta de 0, 0). */
export const FORMAS = {
  bola: g => g.arc(0, 0, 150, 0, TAU),
  pedra: g => { g.moveTo(-165, 45); g.bezierCurveTo(-174, -24, -147, -105, -93, -141); g.bezierCurveTo(-45, -171, 24, -159, 75, -126); g.bezierCurveTo(129, -93, 171, -30, 171, 39); g.bezierCurveTo(171, 108, 126, 140, 60, 141); g.lineTo(-75, 141); g.bezierCurveTo(-135, 140, -159, 102, -165, 45); },
  gota: g => { g.moveTo(10, -252); g.bezierCurveTo(26, -168, 156, -96, 156, 18); g.bezierCurveTo(156, 106, 88, 152, 0, 152); g.bezierCurveTo(-88, 152, -156, 106, -156, 18); g.bezierCurveTo(-156, -80, -22, -150, 10, -252); },
  chama: (g, t = 0) => { const q = Math.sin(t * 7) * 16, w = Math.sin(t * 9.3 + 1) * 12; g.moveTo(q * 1.6, -272 + w); g.bezierCurveTo(20 + q, -190, 92, -150, 122, -96 + w); g.bezierCurveTo(134, -112, 140, -132, 138, -158 + q); g.bezierCurveTo(182, -86, 178, 20, 150, 74); g.bezierCurveTo(118, 134, 62, 152, 0, 152); g.bezierCurveTo(-70, 152, -132, 128, -156, 66); g.bezierCurveTo(-182, -12, -160, -86, -112, -142 - w); g.bezierCurveTo(-110, -118, -100, -102, -84, -94); g.bezierCurveTo(-64, -150, -10, -196, q * 1.6, -272 + w); },
  estrela: g => { const p = []; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 142 : 232; p.push([Math.cos(a) * r, Math.sin(a) * r + 6]); } const m = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; g.moveTo(...m(p[9], p[0])); p.forEach((q, i) => g.quadraticCurveTo(...q, ...m(q, p[(i + 1) % 10]))); },
  lampada: g => { g.moveTo(-62, 176); g.bezierCurveTo(-66, 128, -166, 92, -164, -28); g.bezierCurveTo(-162, -120, -90, -178, 0, -178); g.bezierCurveTo(90, -178, 162, -120, 164, -28); g.bezierCurveTo(166, 92, 66, 128, 62, 176); },
  caixa: g => g.roundRect(-150, -146, 300, 292, 52),
  coracao: g => { g.moveTo(0, 172); g.bezierCurveTo(-120, 96, -186, 24, -178, -62); g.bezierCurveTo(-170, -146, -60, -176, 0, -98); g.bezierCurveTo(60, -176, 170, -146, 178, -62); g.bezierCurveTo(186, 24, 120, 96, 0, 172); },
};
export const PELES = { clara: ['#F0B48E', '#C06A74', '#6E2A60'], media: ['#D98A6A', '#A8506A', '#5E2458'], escura: ['#A8604E', '#7A3558', '#421848'] };
export const ROUPAS = { vermelha: ['#FF7A4D', '#E23A4E', '#8E1354'], rosa: ['#F0589C', '#B81E86', '#5D0F66'], turquesa: ['#7DF3E6', '#23AFC2', '#1C4A93'], lilas: ['#D3BBE4', '#8E6BB8', '#4B3790'], azul: ['#6D8CF0', '#3A55BC', '#1A1457'] };
export const CABELOS = ['curto', 'longo', 'coque', 'marias', 'crespo', 'careca', 'lenco'];
export const BICHOS = ['gato', 'cabrito', 'passaro', 'peixe', 'baleia'];
export const FUNDOS = { noite: ['#120A38', '#2A1268', '#4A1A78'], mar: ['#26379C', '#20216F', '#120A38'], sala: ['#3A1460', '#5C2076', '#3A1460'], brasa: ['#5A0A54', '#8E1250', '#2C065C'], gruta: ['#1C0D48', '#3A1666', '#2A0F4E'] };

export function pecasDeLuz({ g, L, A, D, novaTela, avisa }) {   // L e A em unidades
  const roteiro = { cenas: [], legendas: [], etiquetas: [] }, olhosNoAr = []; let agora = 0, anotando = true, noEstouro = false;
  const grupo = ({ x = 0, y = 0, gira = 0, sx = 1, sy = sx }, f) => { g.save(); g.translate(x, y); g.rotate(gira); g.scale(sx, sy); f(); g.restore(); };
  const oval = (x, y, rx, ry, k, gira = 0) => { g.beginPath(); g.ellipse(x, y, Math.max(0, rx), Math.max(0, ry), gira, 0, TAU); g.fillStyle = k; g.fill(); };
  const radial = (x, y, r, ps) => { const d = g.createRadialGradient(x, y, 0, x, y, Math.max(0.01, r)); ps.forEach(([p, k]) => d.addColorStop(p, k)); return d; };
  const linear = (a, b, c, d, ks) => { const q = g.createLinearGradient(a, b, c, d); ks.forEach((k, i) => q.addColorStop(ks.length > 1 ? i / (ks.length - 1) : 0, k)); return q; };
  const nome = (v, lista, que) => { const l = Array.isArray(lista) ? lista : Object.keys(lista); if (!l.includes(v)) throw new Error(`não conheço ${que} "${v}"; tem: ${l.join(', ')}`); return v; };
  const naTela = (x, y, r, que) => { if (!anotando) return; const m = g.getTransform(), k = Math.hypot(m.a, m.b), w = g.canvas.width, h = g.canvas.height, X = m.a * x + m.c * y + m.e, Y = m.b * x + m.d * y + m.f; if (X < -r * k || X > w + r * k || Y < -r * k || Y > h + r * k) avisa(`${que} está fora do quadro em ${agora.toFixed(1)} s`); };

  // ——— rosto ———
  function olhos({ d, rx, ry, olhar = [0, 0], fecha = 0, umSo = 0, bravo = 0, tam = 1, pele, deitada = false, um = false, noEscuro = false }) {
    for (const l of um ? [0] : [-1, 1]) { const f = lim(l > 0 ? Math.max(fecha, umSo) : fecha); g.save(); g.translate(l * d, 0);
      if (f > 0.93) { if (!noEscuro) { g.strokeStyle = TRACO; g.lineWidth = rx * 0.24; g.lineCap = 'round'; g.beginPath(); g.arc(0, -ry * 0.12, rx * 0.78, 0.2 * Math.PI, 0.8 * Math.PI); g.stroke(); } g.restore(); continue; }
      g.beginPath(); g.ellipse(0, 0, rx, ry, 0, 0, TAU); g.clip(); g.fillStyle = CREME; g.fillRect(-rx, -ry, 2 * rx, 2 * ry);
      const o = Array.isArray(olhar[0]) ? olhar[l > 0 ? 1 : 0] : olhar, px = lim(o[0], -1, 1) * rx * 0.42 - (deitada ? 0 : l * rx * 0.08), py = lim(o[1], -1, 1) * ry * 0.36, pr = (deitada ? 0.58 : 0.52) * tam, ps = (deitada ? 0.33 : 0.6) * tam;
      oval(px, py, rx * pr, ry * ps, PUPILA); oval(px - rx * 0.16, py - ry * (deitada ? 0.1 : 0.24) * tam, rx * 0.15, rx * (deitada ? 0.12 : 0.17), CREME);
      if (f > 0 || bravo) { const y = -ry * 1.05 + 2.1 * ry * f; g.fillStyle = noEscuro ? '#1E0D3E' : pele; g.beginPath(); g.moveTo(-rx * 1.2, -ry * 1.6); g.lineTo(rx * 1.2, -ry * 1.6); g.lineTo(rx * 1.2, y - l * bravo * ry * 0.4); g.lineTo(-rx * 1.2, y + l * bravo * ry * 0.4); g.fill(); }
      g.restore(); }
  }
  const guardaOlhos = o => { const m = g.getTransform(); olhosNoAr.push(() => { g.save(); g.setTransform(m); olhos({ ...o, noEscuro: true }); g.restore(); }); olhos(o); };
  function sobrancelhas(d, y, w, { sobe = 0, bravo = 0, triste = 0 }, k = TRACO) { g.strokeStyle = k; g.lineWidth = w * 0.3; g.lineCap = 'round'; for (const l of [-1, 1]) grupo({ x: l * d, y: y - sobe, gira: l * (triste - bravo) * 0.45 }, () => { g.beginPath(); g.moveTo(-w / 2, 3); g.quadraticCurveTo(0, -w * 0.16, w / 2, 3); g.stroke(); }); }
  function boca(y, w, abre, sorri) {
    if (abre > 0.06) { const h = w * 1.05 * abre; g.save(); g.beginPath(); g.moveTo(-w / 2, y); g.quadraticCurveTo(0, y + w * 0.12 * sorri, w / 2, y); g.bezierCurveTo(w * 0.5, y + h, -w * 0.5, y + h, -w / 2, y); g.closePath(); g.fillStyle = '#5D0F3E'; g.fill(); g.clip(); oval(0, y + h * 0.8, w * 0.32, h * 0.34, '#F0589C'); if (abre > 0.3) { g.fillStyle = CREME; g.fillRect(-w * 0.36, y - 4, w * 0.72, h * 0.17 + 4); } g.restore(); }
    else { g.strokeStyle = TRACO; g.lineWidth = Math.max(4, w * 0.1); g.lineCap = 'round'; g.beginPath(); g.moveTo(-w / 2, y); g.quadraticCurveTo(0, y + w * 0.5 * sorri, w / 2, y); g.stroke(); }
  }
  /** O corpo de qualquer coisa: um caminho com um degradê (do claro ao escuro) e uma sombra de borda nítida do lado oposto à luz. */
  function corpo(caminho, { cores = ROUPAS.lilas, caixa = [-150, -150, 150, 150], lado = -1, sombra = 0.3 } = {}) {
    const [a, b, c, d] = caixa, w = c - a, h = d - b; g.save(); g.beginPath(); caminho(g); g.fillStyle = linear(lado < 0 ? a + w * 0.2 : c - w * 0.2, b, lado < 0 ? c : a, d, cores); g.fill(); g.clip();
    if (sombra) oval(lado < 0 ? c + w * 0.12 : a - w * 0.12, d - h * 0.12, w * 0.5, h * 0.72, alfa(SOMBRA, sombra)); g.restore();
  }

  // ——— luz ———
  const halo = ({ x = 0, y = 0, r = 400, forca = 1 } = {}) => { g.save(); g.globalCompositeOperation = 'screen'; g.fillStyle = radial(x, y, r, [[0, alfa('#FFBE50', 0.85 * forca)], [0.28, alfa('#FF7A1E', 0.5 * forca)], [0.6, alfa('#E2282C', 0.2 * forca)], [1, alfa('#780A5A', 0)]]); g.fillRect(x - r, y - r, 2 * r, 2 * r); g.restore(); };
  const estrelinha = (x, y, r, a = 1, k = '#FFF3C4') => { if (r <= 0 || a <= 0) return; g.save(); g.translate(x, y); g.globalAlpha *= lim(a); g.fillStyle = k; g.beginPath(); for (let i = 0; i < 4; i++) { const p = i * Math.PI / 2; g.lineTo(Math.cos(p) * r, Math.sin(p) * r); g.quadraticCurveTo(0, 0, Math.cos(p + Math.PI / 2) * r, Math.sin(p + Math.PI / 2) * r); } g.fill(); g.restore(); };
  /** A luz que desce do alto até (x, y). k: 0 longe, 1 chegou. */
  function feixe({ x = 0, y = 0, k = 1 } = {}) { if (k <= 0) return; const a = lim(k), topo = -A * 0.62, l = mix(300, 74, a), pt = mix(topo, y, a ** 2.1); g.save(); g.globalCompositeOperation = 'screen'; g.filter = 'blur(14px)'; g.fillStyle = linear(0, topo, 0, y + 240, [alfa('#FFF2AE', 0.8 * a), alfa('#FFB23C', 0.3 * a), alfa('#FF7A1E', 0)]); g.beginPath(); g.moveTo(x - l / 2, topo); g.lineTo(x + l / 2, topo); g.lineTo(x + l * 1.5, y + 240); g.lineTo(x - l * 1.5, y + 240); g.fill(); g.restore(); halo({ x, y: pt, r: 300, forca: 0.85 * a }); estrelinha(x, pt, 70 + 9 * Math.sin(agora * 30)); for (let i = 0; i < 12; i++) { const q = (agora * 84 + i * 31) % 180; estrelinha(x + Math.sin(i * 2.4 + agora * 2) * (18 + q * 0.35), pt - q * 1.6, 11 * (1 - q / 180), a); } }
  /** O maior momento: raios, labaredas e respingos atrás do herói. s: segundos desde o estouro. */
  function estouro({ x = 0, y = 0, r = 260, s = 0 } = {}) {
    if (s < 0) return; noEstouro = true; const longe = Math.hypot(L, A), k = chega(s, 0, 0.45), e = mola(s, 0.57, 0.62);
    g.fillStyle = radial(x, y, longe * 0.62, [[0, '#8E1250'], [0.5, '#5A0A54'], [1, '#2C065C']]); g.fillRect(-longe, -longe, 2 * longe, 2 * longe);
    grupo({ x, y, gira: s * 0.21 }, () => { for (let i = 0; i < 18; i++) { const p = i / 18 * TAU, l = (i % 2 ? 0.075 : 0.045) * (1 + 0.2 * Math.sin(agora * 4.8 + i)), R = longe * 0.7 * k + 1; g.fillStyle = radial(0, 0, R, [[0, alfa('#FFB23C', 0.8)], [0.55, alfa('#E8432E', 0.42)], [1, alfa('#8E1250', 0)]]); g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, R, p - l, p + l); g.fill(); } });
    [[1.95, '#8E1250'], [1.67, '#E8432E'], [1.42, '#FF9A34'], [1.22, '#FFD98A']].forEach(([m, c], j) => { g.fillStyle = c; g.beginPath(); for (let i = 0; i <= 200; i++) { const p = i / 200 * TAU, q = r * m * e * (1 + 0.1 * Math.sin(p * 9 + agora * 4 + j) + 0.07 * Math.sin(p * 5 - agora * 3 + j * 3)); g.lineTo(x + Math.cos(p) * q, y + Math.sin(p) * q); } g.fill(); });
    for (let i = 0; i < 44; i++) { const p = acaso(i) * TAU, d = r * 0.7 + (540 + 900 * acaso(i + 0.4)) * s * Math.exp(-s / 2), q = (6 + 11 * acaso(i + 0.8)) * (1 - lim((s - 0.7) / 1)), X = x + Math.cos(p) * d, Y = y + Math.sin(p) * d + 180 * s * s; if (i % 3) oval(X, Y, q * 1.6, q * 0.8, ['', '#FFB23C', '#E8482A'][i % 3], p); else estrelinha(X, Y, q * 2.2); }
  }
  const clarao = s => { if (s < 0 || s > 0.12) return; g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = alfa('#FFFDF2', 1 - s / 0.12); g.fillRect(0, 0, g.canvas.width, g.canvas.height); g.restore(); };
  function poeira({ n = 40, forca = 0.45, tinta = '#FFE296', vx = 12, vy = -16, semente = 1 } = {}) { const w = L * 1.25, h = A * 1.25, m = (v, k) => ((v % k) + k) % k; for (let i = 0; i < n; i++) { const q = i + semente * 100, grande = i % 9 === 0, r = grande ? 11 + 18 * acaso(q) : 2.2 + 4.5 * acaso(q + 0.3), p = 0.5 + acaso(q + 0.7), x = m(acaso(q + 0.1) * w + agora * vx * p, w) - w / 2, y = m(acaso(q + 0.2) * h + agora * vy * p, h) - h / 2, a = forca * (0.6 + 0.4 * Math.sin(agora * 3 + i)); oval(x, y, r, r, grande ? radial(x, y, r, [[0, alfa(tinta, a * 0.4)], [1, alfa(tinta, 0)]]) : alfa(tinta, a)); } }
  const bolhas = ({ n = 34 } = {}) => { const h = A * 1.2; for (let i = 0; i < n; i++) { const q = (agora * (130 + acaso(i) * 170) + acaso(i + 1) * h) % h, x = (acaso(i + 2) - 0.5) * L * 1.1 + Math.sin(q * 0.03 + i) * 14, y = h / 2 - q, r = 4 + acaso(i + 3) * 11; g.strokeStyle = alfa('#BFD0FF', 0.55); g.lineWidth = 3; g.beginPath(); g.arc(x, y, r, 0, TAU); g.stroke(); oval(x - r * 0.3, y - r * 0.35, r * 0.22, r * 0.22, alfa('#FFFDF2', 0.8)); } };
  const puf = ({ x = 0, y = 0, s = 0, tamanho = 1 } = {}) => { if (s < 0 || s > 0.6) return; const u = s / 0.6, q = 1 - (1 - u) ** 3; g.save(); g.translate(x, y - 60 * q * tamanho); g.scale(tamanho, tamanho); g.fillStyle = alfa('#B79BE0', 0.85 * (1 - u)); g.beginPath(); for (const [a, b, r] of [[0, 0, 44], [-46, 10, 32], [48, 8, 34], [-22, -26, 34], [26, -28, 36], [2, 22, 34]]) { const R = r * (0.5 + 0.5 * q); g.moveTo(a * q + R, b * q); g.arc(a * q, b * q, R, 0, TAU); } g.fill(); g.restore(); };   // uma nuvem só: os círculos num caminho único

  // ——— lugares ———
  const cantos = (forca = 0.7, k = '#14042C') => { g.save(); g.setTransform(1, 0, 0, 1, 0, 0); const w = g.canvas.width, h = g.canvas.height, r = Math.hypot(w, h) / 2, d = g.createRadialGradient(w / 2, h / 2, r * 0.44, w / 2, h / 2, r * 1.04); d.addColorStop(0, alfa(k, 0)); d.addColorStop(1, alfa(k, forca)); g.fillStyle = d; g.fillRect(0, 0, w, h); g.restore(); };
  function fundo(tipo = 'noite', { luzEm = null, semente = 1, janela = true } = {}) {
    nome(tipo, FUNDOS, 'o fundo'); const w = L * 1.5, h = A * 1.5; g.fillStyle = linear(0, -A * 0.6, 0, A * 0.6, FUNDOS[tipo]); g.fillRect(-w / 2, -h / 2, w, h);
    if (tipo === 'noite') { for (let i = 0; i < 120; i++) { const r = 1.3 + 2.4 * acaso(i + 5); oval((acaso(i + semente) - 0.5) * w, -h / 2 + acaso(i + semente + 0.5) * h * 0.66, r, r, alfa('#D3BBE4', (0.25 + 0.5 * acaso(i + 0.9)) * (0.7 + 0.3 * Math.sin(agora * 2 + i)))); }
      [[0.14, 80, '#43208A', 1], [0.22, 56, '#5A2A92', 4]].forEach(([y, a, k, s]) => { g.fillStyle = k; g.beginPath(); g.moveTo(-w / 2, h / 2); for (let x = -w / 2; x <= w / 2; x += 18) g.lineTo(x, A * y + Math.sin(x * 0.0023 + s + semente) * a + Math.sin(x * 0.0061 + s * 2) * a * 0.42); g.lineTo(w / 2, h / 2); g.fill(); }); }
    if (tipo === 'mar') { g.save(); g.filter = 'blur(22px)'; for (let i = 0; i < 6; i++) { const x = -w / 2 + (i + 0.6) * w / 6 + Math.sin(agora * 0.4 + i) * 20; g.fillStyle = alfa('#6D8CF0', 0.13); g.beginPath(); g.moveTo(x, -h / 2); g.lineTo(x + 120, -h / 2); g.lineTo(x - 170, h / 2); g.lineTo(x - 390, h / 2); g.fill(); } g.restore(); }
    if (tipo === 'sala') { g.strokeStyle = alfa('#2A0F4E', 0.5); g.lineWidth = 5; for (let x = -w / 2; x < w / 2; x += 120) { g.beginPath(); g.moveTo(x, -h / 2); g.lineTo(x, A * 0.24); g.stroke(); } g.fillStyle = '#4A1A6C'; g.fillRect(-w / 2, A * 0.24, w, h); g.fillStyle = '#A8447C'; g.fillRect(-w / 2, A * 0.24, w, 12);
      if (janela) { const jx = L * 0.27, jy = -A * 0.23, jw = 210, jh = 270; g.fillStyle = '#86307C'; g.beginPath(); g.roundRect(jx - jw / 2 - 18, jy - jh / 2 - 18, jw + 36, jh + 36, 20); g.fill(); g.fillStyle = linear(0, jy - jh / 2, 0, jy + jh / 2, ['#120A38', '#3A2A98']); g.fillRect(jx - jw / 2, jy - jh / 2, jw, jh); for (let i = 0; i < 9; i++) oval(jx + (acaso(i + 40) - 0.5) * jw * 0.86, jy + (acaso(i + 50) - 0.5) * jh * 0.86, 3, 3, '#D3BBE4'); g.fillStyle = '#86307C'; g.fillRect(jx - 7, jy - jh / 2, 14, jh); g.fillRect(jx - jw / 2, jy - 7, jw, 14); } }
    if (tipo === 'gruta') for (const v of [-1, 1]) { g.fillStyle = v < 0 ? '#120A38' : '#1C0D48'; g.beginPath(); g.moveTo(-w / 2, v * h / 2); for (let i = 0; i <= 28; i++) { const x = -w / 2 + i / 28 * w; g.lineTo(x, v * A * (0.4 - 0.1 * acaso(i + 60 + v)) - v * (i % 2 ? 90 * acaso(i + 70) : 0)); } g.lineTo(w / 2, v * h / 2); g.fill(); }
    if (luzEm) ilumina({ x: luzEm[0], y: luzEm[1], frio: tipo === 'mar' });
  }
  /** Escurece o que já foi desenhado para longe do ponto e aquece perto dele. */
  function ilumina({ x = 0, y = 0, forca = 1, frio = false } = {}) { const r = Math.max(L, A), k = c => cor('#FFFFFF', c, forca); g.save(); g.globalCompositeOperation = 'multiply'; g.fillStyle = radial(x, y, r * 0.75, [[0, '#FFFFFF'], [0.4, k(frio ? '#A9B8F0' : '#C08AB8')], [1, k(frio ? '#2A3590' : '#3A1A70')]]); g.fillRect(-r, -r, 2 * r, 2 * r); g.restore(); halo({ x, y, r: r * (frio ? 0.4 : 0.62), forca: (frio ? 0.4 : 0.62) * forca }); }
  /** O que `desenha` pintar só aparece dentro do caminho: gente dentro de um barco, peixe num aquário. */
  function dentro(caminho, desenhaDentro) { g.save(); g.beginPath(); caminho(g); g.clip(); desenhaDentro(); g.restore(); }
  const chao = ({ y = 260, cores = ['#7A3E96', '#4B2580', '#2A1060'], curva = 30 } = {}) => { const w = L * 1.6; g.fillStyle = linear(0, y, 0, y + 420, cores); g.beginPath(); g.moveTo(-w / 2, y + curva); g.quadraticCurveTo(0, y - curva, w / 2, y + curva); g.lineTo(w / 2, A); g.lineTo(-w / 2, A); g.fill(); };
  const sombraNoChao = (x, y, w, forca = 0.6) => oval(x, y, w, w * 0.16, alfa('#2C065C', forca));
  /** Escurece tudo o que já foi desenhado e deixa só os olhos à vista. */
  function escuro(k = 1) { if (k <= 0) return; g.save(); g.setTransform(1, 0, 0, 1, 0, 0); const w = g.canvas.width, h = g.canvas.height; g.globalCompositeOperation = 'multiply'; g.fillStyle = '#1C0D48'; g.globalAlpha = 0.93 * lim(k); g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'source-over'; g.fillStyle = '#120A38'; g.globalAlpha = 0.45 * lim(k); g.fillRect(0, 0, w, h); g.restore(); const l = olhosNoAr.splice(0); l.forEach(f => f()); }

  // ——— elenco ———
  function heroi({ x = 0, y = 0, r = 130, forma = 'bola', luz = 1, cara = 'calmo', olhar = [0, 0], pisca: p = 0, piscadela = 0, gira = 0, estica = 0, bracos = 0, halo: h = 1, cores = null, rosto: temRosto = true, vidro = 0, apagado = ['#F3ECFA', '#C9BDE4', '#8674BE', '#4B3790'] } = {}) {
    nome(forma, FORMAS, 'a forma'); const R = rosto(cara), aceso = cores || ['#FFFAD0', '#FFE672', '#FFBF2E', '#F4811F'], morno = ['#FFF4DC', '#FFDDB0', '#F2A777', '#B8586A'], k = i => luz < 0.5 ? cor(apagado[i], morno[i], luz * 2) : cor(morno[i], aceso[i], luz * 2 - 1), e = r / 150; naTela(x, y, r, 'o herói');
    if (h && luz > 0.05) halo({ x, y, r: r * 3.1, forca: 0.8 * lim(luz) * h });
    grupo({ x, y: y - r * 0.93 * estica, gira, sx: e * (1 - estica * 0.7), sy: e * (1 + estica) }, () => {
      if (bracos) for (const l of [-1, 1]) { const a = -Math.PI / 2 + l * mix(2.45, 0.72, lim(bracos, 0, 1.3)), c = mix(96, 172, lim(bracos)), ox = l * 118, oy = 38, mx = ox + Math.cos(a) * c, my = oy + Math.sin(a) * c; g.strokeStyle = linear(ox, oy, mx, my, [k(2), k(1)]); g.lineWidth = 34; g.lineCap = 'round'; g.beginPath(); g.moveTo(ox, oy); g.quadraticCurveTo(ox + Math.cos(a) * c * 0.5 + l * 24, oy + Math.sin(a) * c * 0.5 + 24, mx, my); g.stroke(); grupo({ x: mx, y: my, gira: a + Math.PI / 2 }, () => { oval(0, -10, 28, 32, k(1)); oval(-l * 22, 2, 12, 18, k(1), -l * 0.7); }); }
      if (forma === 'lampada') { g.fillStyle = linear(-60, 0, 60, 0, ['#D3BBE4', '#8E6BB8', '#4B3790']); g.beginPath(); g.roundRect(-64, 160, 128, 86, 22); g.fill(); g.fillStyle = alfa('#26043A', 0.3); for (const q of [182, 208]) g.fillRect(-64, q, 128, 9); }
      g.save(); g.beginPath(); FORMAS[forma](g, agora); g.fillStyle = radial(-52, -66, 310, [[0, k(0)], [0.34, k(1)], [0.68, k(2)], [1, k(3)]]); g.globalAlpha *= 1 - 0.55 * lim(vidro); g.fill(); if (vidro) { g.lineWidth = 9; g.strokeStyle = alfa(k(0), 0.8); g.stroke(); } g.clip();
      g.beginPath(); g.moveTo(210, -60); g.quadraticCurveTo(126, 116, -90, 130); g.lineTo(-60, 260); g.lineTo(260, 260); g.closePath(); g.fillStyle = alfa(k(3), 0.34); g.fill();
      if (forma === 'pedra') for (const [pp, c, a] of [[[[40, -170], [96, -112], [128, -10], [200, -40], [150, -170]], k(3), 0.3], [[[-180, 60], [-128, 34], [-96, 104], [-120, 170], [-190, 160]], k(3), 0.3], [[[-96, 104], [-20, 122], [10, 170], [-130, 170]], k(0), 0.4]]) { g.beginPath(); pp.forEach(q => g.lineTo(...q)); g.closePath(); g.fillStyle = alfa(c, a); g.fill(); }
      g.beginPath(); g.moveTo(-124, -20); g.quadraticCurveTo(-118, -88, -70, -118); g.quadraticCurveTo(-98, -78, -104, -16); g.closePath(); g.fillStyle = alfa('#FFFDF2', 0.7); g.fill(); if (temRosto && R.rubor > 0) for (const l of [-1, 1]) oval(l * 100, 46, 29, 18, alfa('#F0589C', 0.5 * R.rubor)); g.restore(); if (!temRosto) return;
      grupo({ x: 2, y: -10 }, () => { guardaOlhos({ d: 53, rx: 47, ry: 57, olhar, fecha: Math.max(R.fecha, p), umSo: piscadela, bravo: R.bravo, tam: R.tam, pele: k(1) === aceso[1] ? '#FFCB45' : cor('#A698D2', aceso[2], luz) }); sobrancelhas(54, -80, 56, R); }); boca(64 - R.abre * 14, R.larg, R.abre * (forma === 'pedra' ? 0.82 : 1), R.sorri);
    });
  }
  /** Gente do peito para cima. lado: de que lado vem a luz (-1 esquerda, 1 direita). */
  function pessoa({ x = 0, y = 0, tamanho = 1, lado = 1, pele = 'media', roupa = 'vermelha', cabelo = 'curto', corCabelo = '#4A1550', barba = false, oculos = false, cara = 'calmo', olhar = [0, 0], pisca: p = 0, gira = 0 } = {}) {
    const pe = PELES[nome(pele, PELES, 'a pele')], ro = ROUPAS[nome(roupa, ROUPAS, 'a roupa')], R = rosto(cara), c = corCabelo; nome(cabelo, CABELOS, 'o cabelo'); naTela(x, y, 150 * tamanho, 'uma pessoa');
    grupo({ x, y, gira, sx: tamanho }, () => {
      const manto = linear(lado * 230, 120, -lado * 230, 420, ro); g.fillStyle = manto; g.beginPath(); g.moveTo(-250, 1100); g.lineTo(-250, 560); g.bezierCurveTo(-262, 250, -170, 128, 0, 122); g.bezierCurveTo(170, 128, 262, 250, 250, 560); g.lineTo(250, 1100); g.closePath(); g.fill(); g.save(); g.clip(); oval(-lado * 220, 520, 180, 420, alfa(SOMBRA, 0.36)); g.restore();
      if (cabelo === 'lenco') { g.fillStyle = manto; g.beginPath(); g.moveTo(-168, 190); g.bezierCurveTo(-214, -60, -150, -196, 0, -196); g.bezierCurveTo(150, -196, 214, -60, 168, 190); g.closePath(); g.fill(); }
      if (cabelo === 'longo') { g.fillStyle = c; g.beginPath(); g.moveTo(-176, 236); g.bezierCurveTo(-196, -40, -170, -192, 0, -194); g.bezierCurveTo(170, -192, 196, -40, 176, 236); g.closePath(); g.fill(); }
      if (cabelo === 'marias') { for (const l of [-1, 1]) oval(l * 152, 30, 46, 88, c, l * -0.25); } if (cabelo === 'coque') oval(0, -196, 66, 58, c); if (cabelo === 'crespo') for (let i = 0; i < 13; i++) { const a = Math.PI * (0.94 + i / 12 * 1.12); oval(Math.cos(a) * 146, -36 + Math.sin(a) * 134, 52, 52, c); }
      if (!['careca', 'lenco', 'longo'].includes(cabelo)) oval(0, -36, 160, 152, c); if (cabelo === 'careca') for (const l of [-1, 1]) oval(l * 146, 14, 22, 32, pe[1]);
      oval(0, 6, 142, 146, linear(lado * 130, -60, -lado * 130, 80, pe));
      g.save(); g.beginPath(); g.ellipse(0, 6, 142, 146, 0, 0, TAU); g.clip(); g.globalCompositeOperation = 'screen'; g.fillStyle = radial(lado * 190, 0, 150, [[0, alfa('#FFB45A', 0.75)], [1, alfa('#FFB45A', 0)]]); g.fillRect(-150, -150, 300, 300); g.restore();   // o lado do rosto que a luz pega
      if (barba) { g.fillStyle = cor(c, '#5E1C62', 0.5); g.beginPath(); g.moveTo(-143, 20); g.bezierCurveTo(-96, 70, -70, 60, -52, 62); g.quadraticCurveTo(0, 46, 52, 62); g.bezierCurveTo(70, 60, 96, 70, 143, 20); g.bezierCurveTo(150, 130, 96, 176, 62, 206); g.lineTo(34, 184); g.lineTo(0, 226); g.lineTo(-34, 184); g.lineTo(-62, 206); g.bezierCurveTo(-96, 176, -150, 130, -143, 20); g.fill(); oval(0, 98, 58, 33, pe[1]); }
      if (cabelo !== 'careca') { g.fillStyle = cabelo === 'lenco' ? alfa(ro[2], 0.75) : c; g.save(); g.beginPath(); g.ellipse(0, 6, 146, 150, 0, 0, TAU); g.clip(); g.beginPath(); g.moveTo(-170, -8); g.quadraticCurveTo(-128, -84, -40, -98); g.quadraticCurveTo(40, -112, 96, -84); g.quadraticCurveTo(134, -62, 170, -8); g.lineTo(170, -220); g.lineTo(-170, -220); g.fill(); g.restore(); }
      oval(0, 44, 17, 13, alfa('#8E1354', 0.5)); if (R.rubor) for (const l of [-1, 1]) oval(l * 92, 54, 25, 16, alfa('#F0589C', 0.35 * R.rubor));
      grupo({ y: -10 }, () => guardaOlhos({ d: 53, rx: 42, ry: 48, olhar, fecha: Math.max(R.fecha, p), bravo: R.bravo, tam: R.tam, pele: pe[1] })); if (oculos) { g.strokeStyle = '#D3BBE4'; g.lineWidth = 8; for (const l of [-1, 1]) { g.beginPath(); g.ellipse(l * 54, -10, 52, 56, 0, 0, TAU); g.stroke(); } }
      sobrancelhas(54, -72, 54, R, c.toUpperCase() === '#4A1550' ? '#3A1048' : cor(c, TRACO, 0.4)); boca(88, R.larg * 0.8, R.abre > 0.4 ? R.abre * 0.7 : 0, R.sorri);
    });
  }
  function bicho(tipo, { x = 0, y = 0, tamanho = 1, cara = 'calmo', olhar = [0, 0], pisca: p = 0, gira = 0, vira = 1, cores = null } = {}) {
    nome(tipo, BICHOS, 'o bicho'); const R = rosto(cara), t = agora, f = Math.max(R.fecha, p), O = (d, rx, ry, pele, mais = {}) => guardaOlhos({ d, rx, ry, olhar, fecha: f, bravo: R.bravo, tam: R.tam, pele, ...mais }); naTela(x, y, 150 * tamanho, `o bicho (${tipo})`);
    const umOlho = (X, Y, rx, ry, pele) => grupo({ x: X, y: Y }, () => O(0, rx, ry, pele, { um: true, olhar: Array.isArray(olhar[0]) ? olhar[0] : olhar }));
    grupo({ x, y, gira, sx: tamanho * (vira < 0 ? -1 : 1), sy: tamanho }, () => {
      if (tipo === 'gato') { const c = cores || ['#8E6BB8', '#5A3A92', '#2A1060']; g.strokeStyle = c[1]; g.lineWidth = 44; g.lineCap = 'round'; g.beginPath(); g.moveTo(110, 420); g.bezierCurveTo(300, 420, 300 + Math.sin(t * 2) * 30, 260, 230 + Math.sin(t * 2) * 50, 180); g.stroke(); corpo(q => { q.moveTo(-140, 480); q.bezierCurveTo(-170, 250, -90, 110, 0, 110); q.bezierCurveTo(90, 110, 170, 250, 140, 480); q.closePath(); }, { cores: c, caixa: [-160, 110, 160, 480] }); for (const l of [-1, 1]) { g.fillStyle = c[1]; g.beginPath(); g.moveTo(l * 40, -110); g.quadraticCurveTo(l * 116, -212, l * 132, -216); g.quadraticCurveTo(l * 156, -150, l * 142, -40); g.fill(); g.fillStyle = alfa('#F0589C', 0.55); g.beginPath(); g.moveTo(l * 76, -118); g.lineTo(l * 120, -180); g.lineTo(l * 126, -90); g.fill(); } corpo(q => q.ellipse(0, 0, 156, 132, 0, 0, TAU), { cores: c, caixa: [-156, -132, 156, 132] }); grupo({ y: -12 }, () => O(62, 48, 50, c[1])); g.fillStyle = '#F0A9C4'; g.beginPath(); g.moveTo(-14, 40); g.lineTo(14, 40); g.lineTo(0, 56); g.fill(); g.strokeStyle = '#D3BBE4'; g.lineWidth = 4; for (const l of [-1, 1]) for (const d of [-8, 14]) { g.beginPath(); g.moveTo(l * 66, 58 + d * 0.5); g.lineTo(l * 176, 50 + d); g.stroke(); } boca(68, 40, R.abre * 0.8, Math.max(0.2, R.sorri)); }
      if (tipo === 'cabrito') { const c = cores || ['#FFFDF2', '#D3BBE4', '#8E6BB8']; corpo(q => { q.moveTo(-130, 900); q.bezierCurveTo(-150, 260, -80, 120, 10, 110); q.bezierCurveTo(140, 120, 210, 280, 200, 900); q.closePath(); }, { cores: ['#F6E9F0', '#A98BDA', '#4B3790'], caixa: [-150, 110, 210, 520], sombra: 0.2 }); for (const l of [-1, 1]) { g.strokeStyle = '#8E6BB8'; g.lineWidth = 26; g.lineCap = 'round'; g.beginPath(); g.moveTo(l * 42, -104); g.quadraticCurveTo(l * 58, -178, l * 98, -196); g.stroke(); grupo({ x: l * 106, y: -44, gira: l * (0.5 + 0.1 * Math.sin(t * 3)) }, () => oval(l * 40, 0, 62, 27, linear(-40, 0, 60, 0, ['#D3BBE4', '#8E6BB8']))); } corpo(q => { q.moveTo(-112, -50); q.bezierCurveTo(-100, -140, 100, -140, 112, -50); q.bezierCurveTo(116, 30, 82, 130, 0, 134); q.bezierCurveTo(-82, 130, -116, 30, -112, -50); }, { cores: c, caixa: [-112, -130, 112, 134], sombra: 0.16 }); const m = Math.sin(t * 9) * 4; oval(0, 84 + m, 48, 34, '#F0A9C4'); oval(-16, 74, 6, 8, '#8E1354'); oval(16, 74, 6, 8, '#8E1354'); g.strokeStyle = '#8E1354'; g.lineWidth = 5; g.beginPath(); g.moveTo(-20, 98 + m); g.quadraticCurveTo(0, 108 + m * 2, 20, 98 + m); g.stroke(); grupo({ y: -34 }, () => O(60, 41, 43, '#C4A9DC', { deitada: true })); }
      if (tipo === 'passaro') { const c = cores || ROUPAS.turquesa, b = Math.sin(t * 16); corpo(q => { q.moveTo(-120, 20); q.lineTo(-236, -30); q.lineTo(-210, 44); q.lineTo(-240, 90); q.lineTo(-90, 90); }, { cores: [c[1], c[2]], caixa: [-240, -30, -90, 90], sombra: 0 }); corpo(q => q.ellipse(0, 0, 150, 134, 0, 0, TAU), { cores: c }); grupo({ x: -30, y: 6, gira: b * 0.7 }, () => corpo(q => { q.moveTo(30, 0); q.bezierCurveTo(-30, -70, -150, -90, -190, -40); q.bezierCurveTo(-150, 40, -50, 60, 30, 20); }, { cores: [c[1], c[2]], caixa: [-190, -90, 30, 60], sombra: 0 })); g.fillStyle = '#FFB23C'; g.beginPath(); g.moveTo(132, -14); g.lineTo(214, 14); g.lineTo(130, 38); g.fill(); umOlho(76, -30, 38, 44, c[1]); }
      if (tipo === 'peixe') { const c = cores || ROUPAS.azul, b = Math.sin(t * 9) * 24; g.fillStyle = c[1]; g.beginPath(); g.moveTo(-110, 0); g.lineTo(-226, -76 + b); g.lineTo(-196, b); g.lineTo(-226, 76 + b); g.fill(); g.beginPath(); g.moveTo(-50, -84); g.quadraticCurveTo(10, -170, 66, -84); g.fill(); corpo(q => q.ellipse(0, 0, 156, 98, 0, 0, TAU), { cores: c, caixa: [-156, -98, 156, 98] }); umOlho(84, -18, 32, 36, c[1]); g.strokeStyle = TRACO; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); g.moveTo(144, 28); g.quadraticCurveTo(118, 42, 98, 30); g.stroke(); }
      if (tipo === 'baleia') { const b = Math.sin(t * 3.3) * 40; const c = cores || ['#4C6BD0', '#2B3E9E', '#1A1457']; g.fillStyle = linear(0, -190, 0, 190, c); g.beginPath(); g.moveTo(-460, b * 0.6); g.bezierCurveTo(-570, -20 + b, -620, -110 + b * 1.5, -690, -140 + b * 1.7); g.bezierCurveTo(-670, -40 + b * 1.6, -650, 0 + b * 1.5, -636, 10 + b * 1.4); g.bezierCurveTo(-664, 40 + b * 1.5, -690, 80 + b * 1.6, -686, 124 + b * 1.7); g.bezierCurveTo(-620, 104 + b * 1.5, -550, 60 + b, -440, 50 + b * 0.6); g.fill(); g.beginPath(); g.moveTo(-520, 6 + b * 0.8); g.bezierCurveTo(-340, -156, -50, -214, 204, -194); g.bezierCurveTo(424, -176, 520, -82, 520, 8); g.bezierCurveTo(520, 122, 350, 184, 130, 182); g.bezierCurveTo(-130, 180, -360, 98, -520, 34 + b * 0.8); g.closePath(); g.fill(); g.save(); g.clip(); g.fillStyle = '#8FA4E8'; g.beginPath(); g.moveTo(540, 50); g.bezierCurveTo(340, 76, 150, 80, -50, 156); g.lineTo(160, 250); g.lineTo(570, 214); g.fill(); g.restore(); grupo({ x: 56, y: 98, gira: 0.5 + Math.sin(t * 3) * 0.16 }, () => { g.fillStyle = c[2]; g.beginPath(); g.moveTo(-50, 0); g.bezierCurveTo(-60, 60, -50, 100, -24, 124); g.bezierCurveTo(26, 90, 50, 44, 42, 0); g.fill(); }); umOlho(326, -6, 40, 46, '#3A55BC'); g.strokeStyle = '#1A1457'; g.lineWidth = 8; g.lineCap = 'round'; g.beginPath(); g.moveTo(516, 46); g.bezierCurveTo(456, 70, 424, 70, 388, 54); g.stroke(); }
    });
  }

  // ——— textos ———
  const U = L / g.canvas.width, EM_PE = A > L, FAIXA = EM_PE ? 0.27 : 0.36;   // centro da legenda, em fração da altura a partir do meio
  function escreveLegenda(t) {
    const l = roteiro.legendas.find(x => t >= x.t[0] && t < x.t[1]); if (!l) return; g.save(); const px = EM_PE ? 62 : 54; g.font = `800 ${px}px Montserrat, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; const ls = parelhas(l.texto, L * (EM_PE ? 0.78 : 0.7)); if (ls.length > (EM_PE ? 3 : 2)) avisa(`legenda "${l.texto.slice(0, 40)}": ${ls.length} linhas, encurte`);
    g.globalAlpha = lim((t - l.t[0]) / 0.12) * lim((l.t[1] - t) / 0.1); const y = A * FAIXA + (1 - chega(t, l.t[0], l.t[0] + 0.25)) * 18; ls.forEach((x, i) => { const q = y + (i - (ls.length - 1) / 2) * px * 1.2; g.lineJoin = 'round'; g.lineWidth = 13; g.strokeStyle = alfa('#1C0D48', 0.92); g.strokeText(x, 0, q); g.fillStyle = CREME; g.fillText(x, 0, q); }); g.restore();
  }
  function quebra(texto, larg) { const r = []; let l = ''; for (const p of texto.trim().split(/\s+/)) { const x = l ? `${l} ${p}` : p; if (l && g.measureText(x).width > larg) { r.push(l); l = p; } else l = x; } return [...r, l]; }
  // linhas de tamanho parecido: nada de uma palavra sozinha embaixo
  function parelhas(texto, larg) { const n = quebra(texto, larg).length; let w = larg; while (n > 1 && w > larg * 0.4 && quebra(texto, w - 12).length === n) w -= 12; return quebra(texto, w); }
  function escreveEtiquetas(t) { for (const e of roteiro.etiquetas) { if (t < e.t[0] || t > e.t[1] + 0.13) continue; g.save(); g.font = '800 68px Montserrat, sans-serif'; g.textBaseline = 'middle'; const w = g.measureText(e.texto).width + 76, x = -L / 2 + (EM_PE ? 70 : 100), y = -A / 2 + (EM_PE ? 250 : 80); if (w > L - 140) avisa(`etiqueta "${e.texto}" não cabe na largura`); g.beginPath(); g.rect(x, y, w * chega(t, e.t[0], e.t[0] + 0.17) * (1 - lim((t - e.t[1]) / 0.13) ** 2), 124); g.clip(); g.fillStyle = e.cor || '#5B1FC0'; g.fillRect(x, y, w, 124); g.fillStyle = '#FFFFFF'; g.fillText(e.texto, x + 38, y + 65); g.restore(); } }

  // ——— o filme ———
  const kit = { L, A, cenas: l => { roteiro.cenas = l; }, legenda: l => { roteiro.legendas = l; }, etiqueta: l => { roteiro.etiquetas = l; }, fundo, chao, sombraNoChao, escuro, ilumina, dentro, heroi, pessoa, bicho, corpo, halo, feixe, estouro, clarao, poeira, bolhas, puf, estrelinha, passo, chega, mola, treme, pisca, acaso, mistura: mix, cor, alfa, legendaEm: A * FAIXA };
  const camera = (c, u, s) => { const [a, b = a] = c.camera || [{}], q = u * u * (3 - 2 * u), v = (n, d) => mix(a[n] ?? d, b[n] ?? a[n] ?? d, q), bate = (c.pancadas || []).reduce((m, p) => m + treme(s - p) * 11, 0); g.scale(v('zoom', 1) * (1.01 + 0.012 * u), v('zoom', 1) * (1.01 + 0.012 * u)); g.rotate(v('gira', 0)); g.translate(-v('x', 0) + bate * 0.6, -v('y', 0) + bate); };
  const T0 = () => { g.setTransform(1 / U, 0, 0, 1 / U, g.canvas.width / 2, g.canvas.height / 2); g.globalAlpha = 1; g.filter = 'none'; g.globalCompositeOperation = 'source-over'; };
  function cena(i, t, anota) { const c = roteiro.cenas[i], fim = roteiro.cenas[i + 1]?.t ?? D, s = Math.max(0, t - c.t); anotando = anota; olhosNoAr.length = 0; noEstouro = false; g.save(); camera(c, lim(s / (fim - c.t)), s); g.save(); c.desenha(lim(s / (fim - c.t)), s, t); g.restore(); g.restore(); T0(); cantos(c.cantos ?? (noEstouro ? 0.3 : 0.7)); }
  const [grao, gg] = novaTela(256, 256), im = gg.createImageData(256, 256); for (let i = 0; i < im.data.length; i += 4) { im.data[i] = im.data[i + 1] = im.data[i + 2] = 60 + acaso(i * 0.37) * 136; im.data[i + 3] = 255; } gg.putImageData(im, 0, 0);
  const meia = Math.hypot(L, A) / 2, dura = tempoDaTroca(meia);
  // a troca em círculo dura `dura` segundos e está no meio dela no instante t da cena
  function desenha(t) {
    agora = t; T0(); g.fillStyle = '#120A38'; g.fillRect(-L, -A, 2 * L, 2 * A); const l = roteiro.cenas, j = l.findIndex((c, i) => i && c.troca === 'circulo' && t >= c.t - dura / 2 && t < c.t + dura / 2);
    if (j < 0) cena(cenaEm(l, t), t, true); else { const s = t - (l[j].t - dura / 2), R = raioDaTroca(s), r = raioDaTroca(s - 0.13), [cx, cy] = l[j].centro || [0, 0]; if (R < meia * 1.02) cena(j - 1, t, false); T0(); g.fillStyle = l[j].cor || '#F4577E'; g.beginPath(); g.arc(cx, cy, R, 0, TAU); g.fill(); if (R >= meia * 1.02) g.fillRect(-L, -A, 2 * L, 2 * A); if (r > 0) { g.save(); g.beginPath(); g.arc(cx, cy, r, 0, TAU); g.clip(); g.fillStyle = '#120A38'; g.fillRect(-L, -A, 2 * L, 2 * A); cena(j, t, false); g.restore(); } }
    T0(); escreveEtiquetas(t); escreveLegenda(t);
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'soft-light'; g.globalAlpha = 0.14; const q = Math.round(t * 15), ox = Math.floor(acaso(q) * 256), oy = Math.floor(acaso(q + 9) * 256); for (let x = -ox; x < g.canvas.width; x += 256) for (let y = -oy; y < g.canvas.height; y += 256) g.drawImage(grao, x, y); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  }
  return { kit, desenha, roteiro };
}
