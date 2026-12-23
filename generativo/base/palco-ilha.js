// O palco do motor Mapa em quadrinhos: um lugar desenhado no meio do mar, perguntas, números que rolam, bonecos que
// conversam numa sala e a palavra da vez em amarelo. Contrato da cena em generativo/CONTRATO-ILHA.md.
import { limita, mistura, suave, chega, acaso, cortarLegendas } from './mapa.js';
import { L, A, D, tela, novaTela, passo, salta, lePaises, linhas, corpoDoPais, abrir, exige } from './palco2d.js';

const U = Math.min(L, A) / 540, W = L / U, H = A / U, EM_PE = H > W;   // tudo é desenhado num quadro de 540 no lado menor
const QUADRINHO = '"Chalkboard SE", "Comic Sans MS", "Comic Neue", sans-serif', GRITO = 'Impact, "Arial Black", sans-serif', EMOJI = '"Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif', TRACO = '#231d1a';
const TIPOS = ['mapa', 'numeros', 'sala', 'quadro', 'fora'], CHAPEUS = ['quepe', 'capacete', 'palha', 'coroa', 'cartola', 'nenhum'];

abrir(async f => {
  const paises = await lePaises(), erros = [], e = m => erros.push(m), txt = v => typeof v === 'string' && v.trim();
  if (!f || typeof f !== 'object') throw new Error('criar(ctx) precisa devolver { lugar, cenas, elenco, legendas }');
  if (!txt(f.lugar)) e('lugar: o nome escrito embaixo do desenho');
  if (f.pais && !paises[f.pais]) e(`não conheço o país "${f.pais}"; os nomes estão em base/mapa/paises.txt`);
  if (f.costa && !(Array.isArray(f.costa) && f.costa.length > 5 && f.costa.every(p => Array.isArray(p) && p.length === 2))) e('costa: uma lista de 6 ou mais [x, y]');
  const elenco = f.elenco || [], cenas = (Array.isArray(f.cenas) ? f.cenas : []).slice().sort((a, b) => a.de - b.de);
  if (!cenas.length || cenas[0].de !== 0) e('cenas: a primeira começa em de: 0');
  elenco.forEach((p, i) => { if (p.chapeu && !CHAPEUS.includes(p.chapeu)) e(`elenco[${i}]: chapeu é ${CHAPEUS.join(', ')}`); }); if (elenco.length > 5) e('elenco: no máximo 5');
  cenas.forEach((c, i) => { const o = `cenas[${i}] (${c.tipo})`; if (!TIPOS.includes(c.tipo)) return e(`${o}: tipo é ${TIPOS.join(', ')}`); if (!(c.de >= 0 && c.de < D)) e(`${o}: "de" tem de ficar dentro do vídeo`); if (c.tipo === 'numeros' && !(c.linhas?.length >= 1 && c.linhas.length <= 4 && c.linhas.every(l => Number.isFinite(l.valor) && txt(l.texto)))) e(`${o}: linhas, de 1 a 4, com { valor, texto }`); if (['sala', 'quadro', 'fora'].includes(c.tipo) && !elenco[c.quem ?? 0]) e(`${o}: quem ${c.quem ?? 0} não está no elenco`); if (c.tipo === 'sala' && !txt(c.fala)) e(`${o}: falta a fala`); });
  const leg = f.legendas || []; leg.forEach((l, i) => { if (!(Array.isArray(l) && l[1] > l[0] && txt(l[2]))) e(`legendas[${i}]: o formato é [de, ate, 'frase']`); }); exige(erros);
  const palavras = cortarLegendas(leg, 1);

  let g = tela.getContext('2d');
  const em = (x, y, k, a, fn) => { g.save(); g.translate(x, y); g.rotate(a); g.scale(k, k); fn(); g.restore(); };
  const pinta = (cor, borda = TRACO, esp = 2) => { if (cor) { g.fillStyle = cor; g.fill(); } if (borda) { g.strokeStyle = borda; g.lineWidth = esp; g.lineJoin = g.lineCap = 'round'; g.stroke(); } };
  const poli = (p, ...r) => { g.beginPath(); p.forEach(([x, y]) => g.lineTo(x, y)); g.closePath(); pinta(...r); };
  const bola = (x, y, a, b, ...r) => { g.beginPath(); g.ellipse(x, y, Math.max(0, a), Math.max(0, b), 0, 0, 7); pinta(...r); };
  const caixa = (x, y, l, a, q, ...r) => { g.beginPath(); g.roundRect(x, y, l, a, q); pinta(...r); };
  const risco = (p, cor = TRACO, esp = 2) => { g.beginPath(); p.forEach(([x, y]) => g.lineTo(x, y)); g.strokeStyle = cor; g.lineWidth = esp; g.lineCap = g.lineJoin = 'round'; g.stroke(); };
  function letra(t, x, y, px, { cor = '#fffef8', fonte = QUADRINHO, borda = TRACO, esp = 0.14, cabe = W * 0.92 } = {}) { g.font = `700 ${px}px ${fonte}`; const w = g.measureText(t).width; if (w > cabe) g.font = `700 ${px *= cabe / w}px ${fonte}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; if (borda) { g.strokeStyle = borda; g.lineWidth = px * esp * 2; g.strokeText(t, x, y); } g.fillStyle = cor; g.fillText(t, x, y); }
  const emoji = (t, x, y, px, a = 0) => em(x, y, 1, a, () => { g.font = `${px}px ${EMOJI}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#000'; g.fillText(t, 0, 0); });

  // ——— o lugar: o contorno de um país de verdade, uma costa dada em pontos, ou uma ilha inventada ———
  let aneis = f.costa ? [f.costa] : f.pais ? (() => { const c = corpoDoPais(paises[f.pais], 6), k = Math.cos((c.caixa[1] + c.caixa[3]) / 2 * Math.PI / 180); return c.aneis.map(r => r.map(([x, y]) => [x * k, -y])); })()
    : [Array.from({ length: 40 }, (_, i) => { const a = i / 40 * 6.283, r = 1 + 0.16 * Math.sin(a * 3 + 1) + 0.09 * Math.sin(a * 5) + 0.05 * Math.sin(a * 11); return [Math.cos(a) * r * 1.6, Math.sin(a) * r]; })];
  { const xs = aneis.flat().map(p => p[0]), ys = aneis.flat().map(p => p[1]), a = xs.reduce((m, v) => Math.min(m, v)), b = xs.reduce((m, v) => Math.max(m, v)), c = ys.reduce((m, v) => Math.min(m, v)), d = ys.reduce((m, v) => Math.max(m, v)), k = Math.min(350 / (b - a), 250 / (d - c)); aneis = aneis.map(r => r.map(([x, y]) => [(x - (a + b) / 2) * k, (y - (c + d) / 2) * k])); }
  const costa = new Path2D(); for (const r of aneis) { r.forEach(([x, y], i) => (i ? costa.lineTo(x, y) : costa.moveTo(x, y))); costa.closePath(); }
  const pe = aneis.flat().reduce((m, p) => Math.max(m, p[1]), 0), RT = 4, [terra, tg] = novaTela(420 * RT, 320 * RT);
  { const x = tg; x.scale(RT, RT); x.translate(210, 160); x.lineJoin = 'round'; x.strokeStyle = '#f1e1b8'; x.lineWidth = 12; x.stroke(costa); x.save(); x.clip(costa); x.fillStyle = f.terra || '#9fb56a'; x.fillRect(-210, -160, 420, 320);
    for (let i = 0; i < 46; i++) { const px = acaso(i + 1) * 400 - 200, py = acaso(i + 1.5) * 300 - 150, r = 18 + 38 * acaso(i + 1.7), d = x.createRadialGradient(px, py, 0, px, py, r); d.addColorStop(0, i % 3 ? 'rgba(80,110,45,.32)' : 'rgba(214,186,132,.6)'); d.addColorStop(1, 'rgba(120,130,70,0)'); x.fillStyle = d; x.fillRect(px - r, py - r, 2 * r, 2 * r); }
    for (let i = 0; i < 150; i++) { const px = acaso(i + 400) * 400 - 200, py = acaso(i + 400.5) * 300 - 150; x.fillStyle = 'rgba(62,88,38,.55)'; for (let j = 0; j < 3; j++) { x.beginPath(); x.arc(px + j * 2.6 - 2.6, py + (j % 2) * -2.4, 2.1, 0, 7); x.fill(); } }
    for (let i = 0; i < 9; i++) { const px = acaso(i + 700) * 260 - 130, py = acaso(i + 700.5) * 150 - 75, s = 9 + 9 * acaso(i + 701); x.beginPath(); x.moveTo(px - s, py + s * 0.6); x.lineTo(px, py - s * 0.8); x.lineTo(px + s, py + s * 0.6); x.closePath(); x.fillStyle = '#b79b6e'; x.fill(); x.beginPath(); x.moveTo(px, py - s * 0.8); x.lineTo(px + s, py + s * 0.6); x.lineTo(px + s * 0.1, py + s * 0.6); x.closePath(); x.fillStyle = '#8f744c'; x.fill(); }
    x.restore(); x.strokeStyle = '#7b6238'; x.lineWidth = 1.6; x.stroke(costa); }
  const [fundo, fg] = novaTela(W, H); { const im = fg.createImageData(fundo.width, fundo.height), w = fundo.width, n = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = suave(x - i), v = suave(y - j), q = (a, b) => acaso(a * 7.13 + b * 131.7); return mistura(mistura(q(i, j), q(i + 1, j), u), mistura(q(i, j + 1), q(i + 1, j + 1), u), v); }; for (let y = 0; y < fundo.height; y++) for (let x = 0; x < w; x++) { let h = 0; for (let o = 0; o < 4; o++) h += (1 - Math.abs(n((x + y * 0.4) * 2 ** o / 95 + 40, y * 2 ** o / 60 + 40) * 2 - 1)) / 2 ** o; const v = h * 26, i = (y * w + x) * 4; im.data[i] = 4 + v * 0.25; im.data[i + 1] = 22 + v * 1.1; im.data[i + 2] = 40 + v * 1.25; im.data[i + 3] = 255; } fg.putImageData(im, 0, 0); }

  let t = 0, c, s, u;   // instante, cena, segundos nela, de 0 a 1 nela
  function bandeirinha(x, y, k) { if (typeof f.bandeira !== 'function') return; em(x, y, k, 0, () => { risco([[0, 0], [0, -62]], '#4b3a2c', 3); const [b, bg] = novaTela(120, 80); f.bandeira(bg, 120, 80); for (let i = 0; i < 24; i++) g.drawImage(b, i * 5, 0, 5, 80, i * 2, -61 + Math.sin(i * 0.3 - t * 5) * 2.2 * i / 24, 2.3, 30); }); }
  function mar(escuro) {
    if (escuro) { const k = 1.04 + 0.05 * u; g.drawImage(fundo, W / 2 * (1 - k), H / 2 * (1 - k), W * k, H * k); return; }
    const d = g.createLinearGradient(0, 0, 0, H); d.addColorStop(0, '#6fb1c9'); d.addColorStop(0.5, '#8cc5d3'); d.addColorStop(1, '#6caec6'); g.fillStyle = d; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 120; i++) { const x = acaso(i + 50) * (W + 60) - 30 + 8 * Math.sin(t * 0.9 + i), y = acaso(i + 50.5) * H, k = 0.5 + 0.7 * acaso(i + 51); g.beginPath(); for (let j = 0; j < 3; j++) g.arc(x + j * 11 * k, y, 5.5 * k, 0.3, Math.PI - 0.3); g.strokeStyle = 'rgba(226,246,250,.42)'; g.lineWidth = 1.6; g.stroke(); }
  }
  function lugar(x, y, k, nome = true) { em(x, y, k, 0, () => { g.save(); g.shadowColor = 'rgba(0,20,40,.45)'; g.shadowBlur = 16 * U; g.shadowOffsetY = 6 * U; g.drawImage(terra, -210, -160, 420, 320); g.restore(); for (const [px, py] of f.alfinetes || []) { bola(px, py, 7, 7, '#fff7dc', '#8a6c45', 1.4); bola(px, py, 3.8, 3.8, f.corAlfinete || '#c8102e', null); } if (f.bandeira) bandeirinha(...(f.mastro || [20, -8]), 1); }); if (nome) letra(f.lugar, x, y + (pe + 12) * k + 26, limita(44 * k, 25, 48)); }
  function estouro(x, y, k) { em(x, y, k, 0, () => { for (let i = 0; i < 8; i++) { const a = i * 0.785 + 0.3; bola(Math.cos(a) * (19 + 3 * Math.sin(t * 20 + i)), Math.sin(a) * 19, 12, 12, '#54433f', TRACO, 2); } g.beginPath(); for (let i = 0; i < 20; i++) { const r = (i % 2 ? 15 : 28) + 3 * Math.sin(t * 23 + i * 2), a = i / 20 * 6.283; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); pinta('#f4511e', '#7a1c07', 2); bola(0, 0, 13, 13, '#ffd54a', null); bola(0, 0, 7, 7, '#fffbe6', null); }); }
  const Y_LUGAR = EM_PE ? 0.45 : 0.42;
  function cenaMapa() {
    mar(c.mar === 'escuro'); const [a, b] = c.zoom || [0.95, 1.1], k = mistura(a, b, c.de === 0 ? chega(u) : suave(u)) * (EM_PE ? 1 : 0.95), x = W / 2, y = H * Y_LUGAR;
    const n = Math.min(90, c.enxame?.quantos || 0); for (let i = 0; i < n; i++) { const ang = i * 2.39996, r = Math.sqrt((i + 0.5) / n), px = x + Math.cos(ang) * (r * W * 0.62 - 10 * u), py = y + Math.sin(ang) * (r * H * 0.62 - 20 * u); if (Math.hypot((px - x) / 235, (py - y - 20) / 190) < 1) continue; if (px > -30 && px < W + 30 && py > -30 && py < H + 30) emoji(c.enxame.emoji || '⛵', px, py + 3 * Math.sin(t * 2 + i), 30 + 10 * acaso(i)); }
    lugar(x, y, k, c.nome !== false);
    (c.estouros || []).forEach(([px, py], i) => { const q = passo(s, 0.15 + i * 0.16, 0.4 + i * 0.16); if (q > 0) estouro(x + px * k, y + py * k, k * salta(q) * (0.95 + 0.06 * Math.sin(t * 15 + i))); });
    if (c.passa) for (let i = 0; i < 6; i++) emoji(c.passa, W + 60 - (W + 240) * u + (i % 3) * 46, H * 0.12 + H * 0.5 * u + i * 34, 46);
    if (c.alvo) em(x, y, 1, 0, () => { for (const r of [38, 70, 98 + 8 * Math.sin(t * 7)]) { g.beginPath(); g.arc(0, 0, r, 0, 7); pinta(null, '#ff3b30', 4); } for (let i = 0; i < 4; i++) em(0, 0, 1, i * Math.PI / 2, () => risco([[0, 26], [0, 122]], '#e02b22', 4)); });
    if (c.seta) em(x, y + 60 + 9 * Math.sin(t * 7), 1, 0, () => { const d = g.createLinearGradient(0, 0, 0, 170); d.addColorStop(0, '#ff3d00'); d.addColorStop(1, 'rgba(255,150,20,0)'); poli([[0, 0], [60, 60], [24, 60], [34, 170], [-34, 170], [-24, 60], [-60, 60]], d, null); });
    if (c.titulo) letra(c.titulo, W / 2, H * 0.12, 46, { fonte: 'Georgia, serif' });
    if (c.pergunta) em(x, y, 0.3 + 0.7 * salta(passo(s, 0, 0.35)) + 0.025 * Math.sin(s * 11), -0.06, () => letra(c.pergunta, 0, 0, c.pergunta.length < 3 ? 300 : 74, { cor: '#ee1c25', borda: '#6d070b', esp: 0.05 }));
  }
  function cenaNumeros() {
    mar(c.mar !== 'claro'); const n = c.linhas.length, alto = Math.min(112, H * 0.5 / n), px = EM_PE ? W / 2 : W * 0.68, py = EM_PE ? H * 0.52 : H * 0.44; if (EM_PE) lugar(W / 2, H * 0.19, 0.52); else lugar(W * 0.24, H * 0.4, 0.8);
    caixa(px - 205, py - n * alto / 2 - 14, 410, n * alto + 28, 18, 'rgba(116,142,158,.86)', 'rgba(248,252,253,.6)', 2);
    c.linhas.forEach((l, i) => { const de = l.em ?? 0.25 + i * Math.min(1, (fim() - 0.8) / n), q = passo(s, de, de + 0.55); if (q <= 0) return; em(px, py + (i - (n - 1) / 2) * alto, 0.8 + 0.2 * salta(q), 0, () => { letra(Math.round(l.valor * chega(q)).toLocaleString('pt-BR'), -108, 0, 58, { fonte: GRITO, cabe: 170, esp: 0.08 }); if (l.emoji) emoji(l.emoji, 88, -alto * 0.17, alto * 0.44); letra(l.texto, 88, l.emoji ? alto * 0.27 : 0, Math.min(26, alto * 0.27), { cabe: 196 }); }); });
  }
  const fim = () => (cenas[cenas.indexOf(c) + 1]?.de ?? D) - c.de;

  // ——— os bonecos ———
  function boneco(i, x, y, k, { fala = false, giro = 0, olha = 0 } = {}) {
    const p = elenco[i], roupa = p.roupa || ['#24375e', '#7a2e3a', '#2f6b4f', '#8a6a2a', '#5a3f7a'][i], pele = p.pele || ['#f3d3b4', '#c98a5b', '#8d5a3a', '#f7dfc8', '#e0ab7e'][i], pisca = Math.sin(t * 1.7 + i * 5) > 0.985, bate = fala ? Math.abs(Math.sin(t * 11)) : 0;
    em(x, y, k, giro, () => {
      for (const l of [-1, 1]) caixa(l * 13 - 9, -20, 18, 20, 5, '#2b2422');
      g.beginPath(); g.moveTo(-24, -98); g.quadraticCurveTo(-42, -40, -36, -14); g.lineTo(36, -14); g.quadraticCurveTo(42, -40, 24, -98); g.closePath(); pinta(roupa, TRACO, 2.4);
      poli([[-11, -98], [0, -78], [11, -98]], '#fffdf5'); poli([[-4, -90], [4, -90], [6, -62], [0, -54], [-6, -62]], p.gravata || '#c8102e', TRACO, 1.4);
      for (const l of [-1, 1]) em(l * 28, -84, 1, l * (fala ? -0.6 - 0.35 * Math.sin(t * 7 + l) : -0.12), () => { caixa(-8, 0, 16, 46, 8, roupa, TRACO, 2.2); bola(0, 48, 8, 8, pele); });
      em(0, -104, 1, fala ? 0.05 * Math.sin(t * 9) : 0.02 * Math.sin(t * 1.5 + i), () => {
        bola(-37, -26, 7, 10, pele); bola(37, -26, 7, 10, pele); bola(0, -28, 38, 36, pele, TRACO, 2.4); if (p.cabelo) { g.beginPath(); g.arc(0, -30, 38.5, Math.PI * 1.02, Math.PI * 1.98); g.quadraticCurveTo(0, -52, -38, -32); pinta(p.cabelo); }
        for (const l of [-1, 1]) { const ex = olha * 7 + l * 13; bola(ex, -28, 3.6, pisca ? 0.6 : 4.4, TRACO, null); risco([[ex - 7, -39 + (fala ? l * 2 : 0)], [ex + 7, -39 - (fala ? l * 2 : 0)]], TRACO, 2.4); }
        g.beginPath(); g.arc(olha * 9, -20, 4, -0.4, 2); pinta(null, 'rgba(90,50,30,.7)', 1.8); if (fala) bola(olha * 7, -8, 8, 2 + bate * 7, '#6b1f1f', TRACO, 2); else risco([[olha * 7 - 8, -8], [olha * 7 + 8, -9]], TRACO, 2.4);
        if (p.bigode) { g.beginPath(); g.moveTo(olha * 7, -16); g.quadraticCurveTo(olha * 7 - 18, -18, olha * 7 - 20, -8); g.quadraticCurveTo(olha * 7 - 8, -10, olha * 7, -13); g.quadraticCurveTo(olha * 7 + 8, -10, olha * 7 + 20, -8); g.quadraticCurveTo(olha * 7 + 18, -18, olha * 7, -16); pinta(p.cabelo || '#4a3626', null); }
        const ch = p.chapeu, cc = p.corChapeu || roupa; if (ch === 'quepe') { g.beginPath(); g.moveTo(-36, -50); g.quadraticCurveTo(-52, -78, 0, -80); g.quadraticCurveTo(52, -78, 36, -50); g.closePath(); pinta(cc); caixa(-38, -58, 76, 12, 4, '#1b1b22'); bola(0, -66, 6, 6, '#f2c230', TRACO, 1.4); }
        else if (ch === 'capacete') { g.beginPath(); g.arc(0, -40, 43, Math.PI, 0); g.lineTo(50, -36); g.lineTo(-50, -36); g.closePath(); pinta(p.corChapeu || '#6d7440'); } else if (ch === 'palha') { bola(0, -52, 58, 12, '#e6c36a'); g.beginPath(); g.arc(0, -54, 28, Math.PI, 0); g.closePath(); pinta('#efd080'); risco([[-27, -57], [27, -57]], '#a63a2a', 5); }
        else if (ch === 'coroa') poli([[-32, -50], [-36, -84], [-18, -66], [0, -90], [18, -66], [36, -84], [32, -50]], '#f2c230'); else if (ch === 'cartola') { caixa(-25, -104, 50, 50, 4, '#26222b'); caixa(-42, -58, 84, 10, 5, '#26222b'); }
      });
    });
  }
  function balao(txtFala, x, y, larg, px, [bx, by]) { g.font = `700 ${px}px ${QUADRINHO}`; const ls = linhas(g, txtFala, larg - 36), w = Math.max(...ls.map(l => g.measureText(l).width)) + 44, h = ls.length * px * 1.2 + 28, k = salta(passo(s, 0, 0.22)), X = limita(x, w / 2 + 12, W - w / 2 - 12); em(X, y, k, 0, () => { const px0 = limita(bx - X, -w / 2 + 30, w / 2 - 30); g.beginPath(); g.moveTo(px0 - 13, h / 2 - 4); g.lineTo(limita(bx - X, -w, w), limita(by - y, h / 2 + 18, h / 2 + 58)); g.lineTo(px0 + 13, h / 2 - 4); g.closePath(); pinta('#fffef8', TRACO, 3); caixa(-w / 2, -h / 2, w, h, 20, '#fffef8', TRACO, 3); g.fillStyle = '#fffef8'; g.fillRect(px0 - 11, h / 2 - 8, 22, 7); g.fillStyle = TRACO; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `700 ${px}px ${QUADRINHO}`; ls.forEach((l, i) => g.fillText(l, 0, (i - (ls.length - 1) / 2) * px * 1.2)); }); }
  function cenaSala() {
    const chao = H * (EM_PE ? 0.66 : 0.6), mesa = H * (EM_PE ? 0.8 : 0.78), vis = c.presentes || elenco.map((_, i) => i), n = vis.length, quem = c.quem ?? 0;
    g.fillStyle = f.parede || '#d9c9ab'; g.fillRect(0, 0, W, chao); g.fillStyle = '#b49b78'; g.fillRect(0, chao, W, H - chao); for (let i = 0; i < 9; i++) risco([[W / 2 + (i - 4) * W * 0.12, chao], [W / 2 + (i - 4) * W * 0.36, H]], 'rgba(90,60,35,.25)', 2); caixa(-10, chao - 12, W + 20, 14, 0, '#8a6b48', TRACO, 2);
    // o quadro na parede, com o lugar da história
    const qy = EM_PE ? H * 0.38 : H * 0.23, ql = EM_PE ? 300 : 330, qa = EM_PE ? 200 : 170; caixa(W / 2 - ql / 2 - 9, qy - qa / 2 - 9, ql + 18, qa + 18, 4, '#6b4a2c', TRACO, 3); caixa(W / 2 - ql / 2, qy - qa / 2, ql, qa, 2, '#a9d2dc'); const kq = Math.min(ql / 420, qa / 320); g.drawImage(terra, W / 2 - 210 * kq, qy - 160 * kq, 420 * kq, 320 * kq); if (f.bandeira) bandeirinha(W * (EM_PE ? 0.07 : 0.2), chao - 6, EM_PE ? 2.6 : 2.4);
    const k = Math.min(EM_PE ? 1.32 : 1.25, W / n / 92), xs = vis.map((_, i) => W / 2 + (i - (n - 1) / 2) * Math.min(150, (W - 40) / n)), pos = i => [xs[vis.indexOf(i)] ?? W / 2, mesa + 34];
    vis.forEach((i, j) => boneco(i, xs[j], mesa + 34 + (i === quem ? -8 * Math.abs(Math.sin(t * 5)) : 0), k, { fala: i === quem && s > 0.1 && u < 0.93, olha: i === quem ? 0 : Math.sign((pos(quem)[0]) - xs[j]) }));
    poli([[W * 0.03, mesa], [W * 0.97, mesa], [W * 1.05, mesa + 46], [-W * 0.05, mesa + 46]], '#8a5534', TRACO, 3); caixa(-W * 0.05, mesa + 46, W * 1.1, H - mesa, 0, '#6a3e24', TRACO, 3); for (let i = 1; i < 6; i++) risco([[i * W / 6, mesa + 56], [i * W / 6, H]], 'rgba(30,14,6,.45)', 3);
    emoji('📜', W * 0.3, mesa + 18, 36, 0.2); emoji('☕', W * 0.74, mesa + 12, 34); const [bx, by] = pos(quem); balao(c.fala, bx, EM_PE ? H * 0.2 : H * 0.13, Math.min(W * 0.86, 440), 30, [bx, by - 158 * k - 40]);
  }
  function cenaQuadro() {
    g.fillStyle = c.cor || '#fffdf6'; g.fillRect(0, 0, W, H); const y = H * (EM_PE ? 0.62 : 0.72), x = W * 0.62; bola(x, y + 2, 80, 9, 'rgba(0,0,0,.14)', null); boneco(c.quem ?? 0, x, y, 1.7, { olha: -1, fala: !!c.fala && u < 0.9 });
    if (c.objeto) { const q = c.joga ? suave(passo(u, 0.2, 0.85)) : 0; emoji(c.objeto, mistura(W * 0.27, -70, q), y - 70 - Math.sin(q * Math.PI) * 190, 130 * salta(passo(s, 0.1, 0.45)) + 0.1, -q * 8); } if (c.fala) balao(c.fala, W / 2, H * (EM_PE ? 0.2 : 0.14), Math.min(W * 0.86, 440), 30, [x, y - 300]);
  }
  function cenaFora() {
    const d = g.createLinearGradient(0, 0, 0, H * 0.8); d.addColorStop(0, '#79bfe8'); d.addColorStop(1, '#d6eefa'); g.fillStyle = d; g.fillRect(0, 0, W, H); const chao = H * 0.82; for (let i = 0; i < 3; i++) { const x = W * (0.1 + 0.22 * i) + t * 6, y = H * (0.09 + 0.06 * i); for (let j = 0; j < 4; j++) bola(x + j * 24, y - (j % 2) * 9, 24, 17, '#ffffff', null); }
    g.fillStyle = '#8fb768'; g.fillRect(0, chao, W, H - chao); risco([[0, chao], [W, chao]], TRACO, 3); const px = W * 0.56; caixa(px, H * 0.12, W, chao - H * 0.12, 0, '#d8b98a', TRACO, 3); for (let j = 0; j < 5; j++) for (let i = 0; i < 5; i++) { const jx = px + 24 + i * 74, jy = H * 0.12 + 24 + j * (chao - H * 0.12) / 5; if (jx < W) caixa(jx, jy, 48, (chao - H * 0.12) / 5 - 34, 4, j === 1 && i === 0 ? '#2c2623' : '#7fa9bd', '#fff6e0', 4); }
    const q = Math.min(1, u * 1.5), cai = q * q, x = mistura(px + 40, W * 0.26, chega(q)), y = mistura(H * 0.34, chao - 4, cai); if (q < 1) boneco(c.quem ?? 0, x, y, 1.05, { giro: -7.85 * q, fala: true }); else { em(x, chao - 34, 1, -Math.PI / 2, () => boneco(c.quem ?? 0, 0, 60, 1.05, {})); for (let i = 0; i < 4; i++) emoji('⭐', x - 100 + Math.cos(t * 5 + i * 1.57) * 44, chao - 66 + Math.sin(t * 5 + i * 1.57) * 12, 22); }
    if (c.fala) balao(c.fala, W * 0.3, H * 0.28, Math.min(W * 0.55, 300), 26, [x, y - 120]);
  }
  const avisos = []; for (const x of cenas) if (x.fala && x.fala.split(/\s+/).length > 3.2 * ((cenas[cenas.indexOf(x) + 1]?.de ?? D) - x.de) + 1) avisos.push(`a fala "${x.fala.slice(0, 30)}…" é longa para o tempo dela`);
  for (const l of leg) if (l[2].split(/\s+/).length > 3.6 * (l[1] - l[0])) avisos.push(`a legenda "${l[2].slice(0, 30)}…" passa rápido demais`);
  return agora => {
    t = agora; c = cenas.findLast(x => x.de <= t) || cenas[0]; s = t - c.de; u = limita(s / fim()); g.setTransform(U, 0, 0, U, 0, 0); g.globalAlpha = 1;
    ({ mapa: cenaMapa, numeros: cenaNumeros, sala: cenaSala, quadro: cenaQuadro, fora: cenaFora })[c.tipo]();
    const p = c.fala ? null : palavras.find(x => t >= x.de && t < x.ate); if (p) em(W / 2, H * (EM_PE ? 0.8 : 0.86), 0.8 + 0.2 * salta(passo(t, p.de, p.de + 0.1)), 0, () => { g.transform(1, 0, -0.18, 1, 0, 0); letra(p.texto.toLocaleUpperCase('pt-BR'), 0, 0, 56, { cor: f.corLegenda || '#ffdd00', fonte: GRITO, esp: 0.1 }); });
    return { camadas: 1, avisos };
  };
});
