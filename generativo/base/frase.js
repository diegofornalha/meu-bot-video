// As peças do motor Frase que vira cena: as formas (listas de pontos), o pincel que desenha a mesma forma em quatro estilos,
// os bonecos e objetos prontos, os tempos do filme e o lugar de cada palavra. Só o pincel precisa do navegador.
import { limita, acaso } from './mapa.js';

export const ESTILOS = ['flat', 'neon', 'planta', 'giz'];
/** As cores padrão, por papel. A cena troca as que quiser e pode criar papéis novos. */
export const PALETA = { fundo: '#cfe6d8', chao: '#b4d3c1', mesa: '#8a5f45', mesa2: '#6f4a35', pele: '#c98f6b', cabelo: '#2b211d', roupa: '#ffffff', gola: '#7fbf9f', traco: '#22302a', tela: '#26332d', tela2: '#5fd0a0', recado: '#ffffff', alerta: '#ef6a4c', ok: '#2f9a6b', folha: '#3f8f63', vaso: '#e3a24c', claro: '#fffdf6', boca: '#7c2f28', suor: '#6db7e8' };

// ——— formas: { pts: [[x, y]…], fecha } ———
export function oval(x, y, a, b = a, n = 40) { return { pts: Array.from({ length: n }, (_, i) => { const r = i / n * Math.PI * 2; return [x + Math.cos(r) * a, y + Math.sin(r) * b]; }), fecha: true }; }
export function ret(x, y, w, h, r = 0) {
  r = Math.min(r, w / 2, h / 2); if (r <= 0) return { pts: [[x, y], [x + w, y], [x + w, y + h], [x, y + h]], fecha: true };
  const pts = []; for (const [cx, cy, a0] of [[x + w - r, y + r, -90], [x + w - r, y + h - r, 0], [x + r, y + h - r, 90], [x + r, y + r, 180]]) for (let i = 0; i <= 8; i++) { const a = (a0 + i * 11.25) * Math.PI / 180; pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); }
  return { pts, fecha: true };
}
/** [x, y] começa ou liga em reta; [cx, cy, x, y] é uma curva com um controle; [c1x, c1y, c2x, c2y, x, y], com dois. */
export function curva(trechos, fecha = false) {
  const pts = [trechos[0].slice(0, 2)];
  for (const s of trechos.slice(1)) {
    const [x0, y0] = pts.at(-1);
    if (s.length === 2) pts.push(s);
    else for (let i = 1; i <= 14; i++) { const u = i / 14, v = 1 - u;
      pts.push(s.length === 4 ? [v * v * x0 + 2 * v * u * s[0] + u * u * s[2], v * v * y0 + 2 * v * u * s[1] + u * u * s[3]] : [v ** 3 * x0 + 3 * v * v * u * s[0] + 3 * v * u * u * s[2] + u ** 3 * s[4], v ** 3 * y0 + 3 * v * v * u * s[1] + 3 * v * u * u * s[3] + u ** 3 * s[5]]); }
  }
  return { pts, fecha };
}
/** A forma riscada à mão: pontos a cada `passo`, cada um fora do lugar por até `quanto`. A mesma semente dá o mesmo risco. */
export function treme({ pts, fecha }, semente, passo = 16, quanto = 3.2) {
  const sai = [], todos = fecha ? [...pts, pts[0]] : pts; let n = 0, volta = 0; for (let i = 1; i < todos.length; i++) volta += Math.hypot(todos[i][0] - todos[i - 1][0], todos[i][1] - todos[i - 1][1]);
  const miudo = Math.min(1, volta / (passo * 12)); passo *= miudo; quanto *= miudo;   // forma pequena treme menos e guarda o contorno
  for (let i = 1; i < todos.length; i++) { const [a, b] = todos[i - 1], [c, d] = todos[i], q = Math.max(1, Math.round(Math.hypot(c - a, d - b) / passo));
    if (q === 1 && sai.length && Math.hypot(a - sai.at(-1)[2], b - sai.at(-1)[3]) < passo * 0.7) continue;
    for (let j = 0; j < q; j++) { const u = j / q, x = a + (c - a) * u, y = b + (d - b) * u; n++; sai.push([x + (acaso(semente + n * 1.37) - 0.5) * 2 * quanto, y + (acaso(semente + n * 2.11 + 0.5) - 0.5) * 2 * quanto, x, y]); } }
  if (!fecha) sai.push([...todos.at(-1), ...todos.at(-1)]);
  return { pts: sai.map(p => [p[0], p[1]]), fecha };
}

// ——— cores ———
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
export const comAlfa = (h, a) => `rgba(${rgb(h).join(',')},${a})`;
export const luzDa = h => { const [r, g, b] = rgb(h); return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255; };
/** A cor do tubo de neon de um papel: o mesmo tom, vivo e claro. Cinza claro vira branco; escuro sem cor, lilás. */
export function neonDa(h) {
  const [r, g, b] = rgb(h).map(v => v / 255), M = Math.max(r, g, b), m = Math.min(r, g, b), d = M - m;
  if (d < 0.09) return M > 0.6 ? '#e8fbff' : '#b38cff';
  const tom = (M === r ? ((g - b) / d + 6) % 6 : M === g ? (b - r) / d + 2 : (r - g) / d + 4) / 6, q = v => { const k = (v + tom * 12) % 12; return Math.round(255 * (0.68 - 0.32 * Math.max(-1, Math.min(k - 3, 9 - k, 1)))).toString(16).padStart(2, '0'); };
  return `#${q(0)}${q(8)}${q(4)}`;
}

// ——— tempo ———
/** Os cinco momentos, em segundos. `e` encolhe os gestos quando o vídeo é mais curto que 18 s. */
export function temposDe(D, { historias = true, tempos = {} } = {}) {
  const T = { cena: D * 0.108, historias: D * 0.217, estilos: D * 0.36, ok: D * 0.567, fim: D * 0.683, ...tempos };
  if (!historias) T.estilos = tempos.estilos ?? T.historias; if (!historias) T.historias = T.estilos;
  return { ...T, e: Math.min(1, D / 18) };
}
export function errosDosTempos(T, D) {
  const v = [0, T.cena, T.historias, T.estilos, T.ok, T.fim, D], sai = [];
  if (v.some(x => !Number.isFinite(x)) || v.some((x, i) => i && (i === 3 ? x < v[i - 1] : x <= v[i - 1]))) sai.push('tempos: cena < historias < estilos < ok < fim, dentro da duração');
  return sai;
}
/** Os instantes em que um estilo dá lugar ao outro. */
export const trocasDe = (n, T) => { const a = T.estilos + 1.2 * T.e, b = Math.max(a, T.ok - 0.1 * T.e); return Array.from({ length: n - 1 }, (_, i) => n === 2 ? (a + b) / 2 : a + (b - a) * i / (n - 2)); };

// ——— as palavras ———
/** n lugares num arco em volta de quem está no meio da cena (1600 × 900), da esquerda para a direita. */
export const arco = (n, { x = 800, y = 420, rx = 365, ry = 330 } = {}) => Array.from({ length: n }, (_, i) => { const a = Math.PI + Math.PI * (n === 1 ? 0.5 : i / (n - 1)); return [x + Math.cos(a) * rx, y + Math.sin(a) * ry]; });
/** O tamanho do recado: com muitas palavras ele encolhe, para um não cobrir o outro. */
export const escalaDoRecado = n => Math.min(1, 8 / n);
/** Para qual lugar vai cada palavra: troca pares até as viagens ficarem curtas e quase sem cruzar. */
export function destinos(de, para) {
  const d = para.map((_, i) => i), c = (i, j) => (de[i][0] - para[j][0]) ** 2 + (de[i][1] - para[j][1]) ** 2;
  for (let mudou = true; mudou;) { mudou = false; for (let i = 0; i < d.length; i++) for (let j = i + 1; j < d.length; j++) if (c(i, d[j]) + c(j, d[i]) < c(i, d[i]) + c(j, d[j]) - 1e-6) { [d[i], d[j]] = [d[j], d[i]]; mudou = true; } }
  return d;
}

// ——— o pincel ———
const AZUL = '#1a4f96';
export const caminho = ({ pts, fecha }) => { const p = new Path2D(); pts.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y))); if (fecha) p.closePath(); return p; };
/** p(forma, papel) pinta cheio; p(forma, papel, espessura) só risca. A mesma chamada serve aos quatro estilos. */
export function pincel(g, estilo, t, paleta) {
  let n = 0; const cor = k => paleta[k] || (/^#[0-9a-f]{6}$/i.test(k) ? k : (() => { throw new Error(`a cor "${k}" não está na paleta`); })());
  const risca = (f, c, w) => { g.strokeStyle = c; g.lineWidth = w; g.stroke(f); };
  const p = (forma, papel, linha = 0) => {
    n++; const c = cor(papel); g.lineCap = g.lineJoin = 'round';
    if (estilo === 'giz') {
      const q = Math.floor(t * 8), s = k => n * 37.7 + q * 101.3 + k * 977.1, branco = luzDa(c) > 0.9;   // o risco muda 8 vezes por segundo
      if (linha) return risca(caminho(treme(forma, s(0))), c, linha);
      const cheio = caminho(treme(forma, s(0))); g.fillStyle = branco ? '#fffaf0' : comAlfa(c, 0.59); g.fill(cheio);
      if (!branco) { const xs = forma.pts.map(a => a[0]), ys = forma.pts.map(a => a[1]), y0 = Math.min(...ys), y1 = Math.max(...ys), x1 = Math.max(...xs), h = y1 - y0; g.save(); g.clip(cheio); for (let x = Math.min(...xs) - h, i = 0; x < x1; x += 13, i++) risca(caminho(treme({ pts: [[x, y1], [x + h, y0]] }, s(3) + i * 7.3, 22, 4)), comAlfa(c, 0.88), 8); g.restore(); }
      for (const k of [1, 2]) risca(caminho(treme(forma, s(k))), 'rgba(58,47,42,.78)', 3.6); return;
    }
    const f = caminho(forma);
    if (estilo === 'flat') { if (linha) risca(f, c, linha); else { g.fillStyle = c; g.fill(f); } return; }
    if (!linha) { g.fillStyle = estilo === 'neon' ? '#120d2a' : AZUL; g.fill(f); }
    if (estilo === 'planta') return risca(f, '#eaf3ff', linha ? Math.min(linha, 5) : 3.4);
    const v = paleta.neon?.[papel] || neonDa(c); g.save(); g.shadowColor = v; g.shadowBlur = 30; risca(f, comAlfa(v, 0.42), 13); g.restore(); risca(f, v, 5); risca(f, 'rgba(255,255,255,.75)', 1.8);
  };
  /** O fundo inteiro da cena, no jeito do estilo. */
  p.fundo = () => {
    if (estilo === 'neon') { const d = g.createRadialGradient(800, 420, 0, 800, 420, 900); d.addColorStop(0, '#2a1a55'); d.addColorStop(1, '#0a0818'); g.fillStyle = d; g.fillRect(0, 0, 1600, 900); return; }
    g.fillStyle = estilo === 'flat' ? cor('fundo') : estilo === 'planta' ? AZUL : '#f8f0dc'; g.fillRect(0, 0, 1600, 900);
    if (estilo === 'planta') for (const [passo, a] of [[25, 0.1], [125, 0.235]]) { g.strokeStyle = `rgba(255,255,255,${a})`; g.lineWidth = 1.6; g.beginPath(); for (let i = 0; i <= 1600; i += passo) { g.moveTo(i, 0); g.lineTo(i, 900); } for (let i = 0; i <= 900; i += passo) { g.moveTo(0, i); g.lineTo(1600, i); } g.stroke(); }
  };
  /** Desenha com a origem noutro lugar: p.em({ x, y, giro, escala }, () => …), com o giro em graus. */
  p.em = ({ x = 0, y = 0, giro = 0, escala = 1 }, faz) => { g.save(); g.translate(x, y); g.rotate(giro * Math.PI / 180); g.scale(escala, escala); faz(); g.restore(); };
  return Object.assign(p, { g, estilo, ret, oval, curva }, pecas(p, g, t, estilo));
}

// ——— bonecos e objetos prontos (na cena de 1600 × 900; o tampo da mesa fica em y = 700) ———
function pecas(p, g, t, estilo) {
  const s = Math.sin, sobeDaMesa = (surge, faz) => { g.save(); if (surge < 1) { g.beginPath(); g.rect(0, -200, 1600, 900); g.clip(); g.translate(0, (1 - surge) * 540); } faz(); g.restore(); };
  return {
    chao: (y = 700) => { if (estilo !== 'neon') p(ret(-20, y, 1640, 920 - y), 'chao'); },
    /** Busto de frente, atrás da mesa. calma 0 = no sufoco, 1 = tranquilo. cabelo: curto, longo ou coque. */
    pessoa({ x = 800, calma = 0, surge = 1, cabelo = 'curto', roupa = 'roupa', gola = 'gola' } = {}) {
      sobeDaMesa(surge, () => { g.translate(x - 800, 0); const m = calma, sufoco = 1 - m, r = 4 * s(t * 2.2);
        const cabeca = faz => { g.save(); g.translate(800, 440); g.rotate(sufoco * 2.5 * s(t * 9) * Math.PI / 180); g.translate(-800, -440 + r * 0.6 + 6 * sufoco); faz(); g.restore(); };
        if (cabelo === 'longo') cabeca(() => p(curva([[690, 330], [680, 200, 800, 200], [920, 200, 912, 330], [930, 430, 905, 500], [695, 500], [670, 430, 690, 330]], true), 'cabelo'));
        p(curva([[590, 720], [590, 520, 720, 486 + r], [800, 470 + r], [880, 486 + r], [1010, 520, 1010, 720]], true), roupa);
        p(curva([[742, 478 + r], [800, 575 + r], [858, 478 + r]], true), gola); p(ret(764, 420, 72, 80, 30), 'pele');
        cabeca(() => {
          if (cabelo === 'coque') p(oval(800, 196, 48, 42), 'cabelo');
          p(oval(702, 345, 18, 26), 'pele'); p(oval(898, 345, 18, 26), 'pele'); p(oval(800, 335, 98, 112), 'pele');
          p(curva([[696, 330], [690, 205, 800, 206], [912, 205, 904, 330], [884, 276, 838, 272], [770, 300, 728, 272], [706, 290, 696, 330]], true), 'cabelo');
          const olho = t % 2.7 > 0.12 ? 13 : 2;
          for (const d of [-1, 1]) { p(oval(800 + d * 38, 344, 10, olho, 20), 'traco'); p(curva([[800 + d * 20, 300], [800 + d * 40, 306 - 20 * m, 800 + d * 58, 322 - 20 * m]]), 'traco', 8); }
          p(curva([[768, 398], [800, 398 + m * 34 - sufoco * 22, 832, 398]]), 'boca', 9);
          if (m < 0.5) { const y = t * 70 % 60; p(curva([[880, 262 + y], [900, 292 + y, 880, 298 + y], [860, 292 + y, 880, 262 + y]], true), 'suor'); }
        }); });
    },
    /** Os braços vêm depois da mesa e do que está em cima dela: as mãos ficam por cima. */
    bracos({ x = 800, calma = 0, surge = 1, roupa = 'roupa' } = {}) {
      sobeDaMesa(surge, () => { g.translate(x - 800, 0); for (const d of [-1, 1]) { const b = (1 - calma) * 5 * s(t * 22 + d);
        p(curva([[800 + d * 188, 560], [800 + d * 262, 650, 800 + d * 196, 690 + b], [800 + d * 150, 700 + b], [800 + d * 150, 650 + b], [800 + d * 170, 610, 800 + d * 140, 540]], true), roupa); p(oval(800 + d * 152, 676 + b, 27, 22), 'pele'); } });
    },
    mesa: () => { p(ret(350, 734, 900, 190), 'mesa2'); p(ret(300, 690, 1000, 44, 14), 'mesa'); },
    computador: (x = 800) => { p(ret(x - 140, 545, 280, 150, 16), 'tela'); p(ret(x - 110, 566, 220, 100, 8), 'tela2'); p(ret(x - 145, 680, 290, 14, 7), 'tela'); },
    caderno: (x = 800) => { p(curva([[x - 166, 700], [x - 134, 622], [x, 636], [x + 134, 622], [x + 166, 700]], true), 'gola'); p(curva([[x - 150, 692], [x - 120, 632], [x, 646], [x + 120, 632], [x + 150, 692], [x, 700]], true), 'claro'); p(curva([[x, 646], [x, 700]]), 'traco', 4); for (const d of [-1, 1]) for (let i = 0; i < 3; i++) p(curva([[x + d * 26, 658 + i * 11], [x + d * (104 + i * 7), 648 + i * 13]]), 'traco', 3); },
    celular: ({ x = 1104, calma = 0 } = {}) => { const v = (1 - calma) * 4 * s(t * 48); p(ret(x - 29 + v, 610, 58, 92, 12), calma > 0.5 ? 'ok' : 'alerta'); p(ret(x - 21 + v, 622, 42, 62, 5), 'claro'); },
    caneca: (x = 495) => { p(curva([[x + 33, 654], [x + 67, 668, x + 33, 684]]), 'gola', 10); p(ret(x - 33, 640, 66, 60, 12), 'gola'); },
    relogio: ({ x = 215, y = 235, calma = 0 } = {}) => { p(oval(x, y, 92), 'claro'); const a = t * 0.4 + (1 - calma) * t * 5; p(curva([[x, y], [x + 58 * s(a), y - 58 * Math.cos(a)]]), 'traco', 8); p(curva([[x, y], [x + 38 * s(a / 12 + 1), y - 38 * Math.cos(a / 12 + 1)]]), 'traco', 10); },
    planta: (x = 1400) => { for (const q of [-34, -12, 12, 34]) { const r = (q + 2 * s(t * 1.6 + q)) * Math.PI / 180, a = x + 230 * s(r), b = 640 - 230 * Math.cos(r), nx = 42 * Math.cos(r), ny = 42 * s(r), mx = (x + a) / 2, my = (640 + b) / 2; p(curva([[x, 640], [mx - nx, my - ny, a, b], [mx + nx, my + ny, x, 640]], true), 'folha'); } p(curva([[x - 65, 630], [x + 65, 630], [x + 45, 760], [x - 45, 760]], true), 'vaso'); },
    /** Um recado: três pontos que pulam; feito, vira um visto. */
    recado: (x, y, k, feito, i) => p.em({ x, y: y + 5 * s(t * 2.4 + i * 1.7) * (1 - feito), escala: k, giro: 3 * s(t * 5 + i) * (1 - feito) }, () => {
      const d = x < 800 ? 1 : -1, c = [[-46, -42], [46, -42], [76, -42, 76, -12], [76, 12], [76, 42, 46, 42]]; // o corpo e a ponta num traço só: no neon não aparece emenda
      p(curva(d > 0 ? [...c, [62, 42], [64, 72], [20, 42], [-46, 42], [-76, 42, -76, 12], [-76, -12], [-76, -42, -46, -42]] : [...c, [-20, 42], [-64, 72], [-62, 42], [-46, 42], [-76, 42, -76, 12], [-76, -12], [-76, -42, -46, -42]], true), 'recado');
      if (feito > 0.5) p(curva([[-24, 0], [-6, 18], [28, -20]]), 'ok', 11); else for (const j of [-1, 0, 1]) p(oval(j * 32, 5 * s(t * 7 + i + j), 9, 9, 16), 'alerta');
    }),
  };
}
/** O nome de cada peça pronta (o contrato e os testes usam esta lista). */
export const PECAS = ['chao', 'pessoa', 'bracos', 'mesa', 'computador', 'caderno', 'celular', 'caneca', 'relogio', 'planta'];

// ——— o que a cena tem de trazer ———
export function errosDaCena(f) {
  if (!f || typeof f !== 'object') return ['criar(ctx) precisa devolver { frase, legendas, desenho, … }'];
  const sai = [], txt = v => typeof v === 'string' && v.trim(), n = txt(f.frase) ? f.frase.trim().split(/\s+/).length : 0;
  if (n < 3 || n > 11) sai.push('frase: de 3 a 11 palavras (cada uma vira um recado na cena)');
  if (typeof f.desenho !== 'function') sai.push('desenho precisa ser uma função (p, t, { calma, surge })');
  for (const k of ['frase', 'cena', 'estilos', 'ok']) if (!txt(f.legendas?.[k])) sai.push(`legendas.${k}: falta o texto`);
  if (f.historias) { if (f.historias.length !== 3 || f.historias.some(h => !txt(h?.nome))) sai.push('historias: três, cada uma com { nome }; a do meio é a escolhida'); if (!txt(f.legendas?.historias)) sai.push('legendas.historias: falta o texto'); }
  if (f.recados && (f.recados.length !== n || f.recados.some(r => !(r?.[0] >= 0 && r[0] <= 1600 && r[1] >= 0 && r[1] <= 900)))) sai.push(`recados: um lugar [x, y] por palavra (${n}), dentro de 1600 × 900`);
  const es = f.estilos || ['flat', 'neon', 'planta', 'giz', 'flat']; if (es.length < 2 || es.length > 7 || es.some(x => !ESTILOS.includes(x)) || es.some((x, i) => i && x === es[i - 1])) sai.push(`estilos: de 2 a 7, entre ${ESTILOS.join(', ')}, sem repetir o vizinho`);
  if (f.etapas && (f.etapas.length < 2 || f.etapas.length > 3 || f.etapas.some(x => !txt(x)))) sai.push('etapas: duas ou três palavras');
  if (f.oferta && !txt(f.oferta.valor)) sai.push('oferta.valor: o texto grande do fim');
  for (const [k, c] of Object.entries(f.paleta || {})) if (k !== 'neon' && !/^#[0-9a-f]{6}$/i.test(c)) sai.push(`paleta.${k}: use #rrggbb`);
  return sai;
}
export { limita };
