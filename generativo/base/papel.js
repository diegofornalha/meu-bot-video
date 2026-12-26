// O motor Teatro de papel: as formas cortadas à tesoura, a folha (fibra, borda de corte, sombra que foge da luz), os bonecos com
// colchetes, as peças da sala e da rua, o lugar de tudo em cada formato e a câmera que sai pela janela. O papel anda a 12 poses por
// segundo; a luz e a câmera correm lisas. O palco está em palco-papel.js; o contrato da cena, em generativo/CONTRATO-PAPEL.md.
import { limita, mistura } from './mapa.js';

const TAU = Math.PI * 2;
export const vai = (t, a, b) => { const u = limita((t - a) / (b - a)); return u * u * (3 - 2 * u); };
/** Mola que passa um pouco do ponto e assenta: 0 antes de `s` = 0. */
export const mola = (s, freq = 1.9, freio = 0.4) => { if (s <= 0) return 0; const w = TAU * freq; return 1 - Math.exp(-freio * w * s) * (Math.cos(w * s) + freio * Math.sin(w * s)); };
export const pose = t => Math.floor(t * 12 + 1e-6) / 12;
const sorte = i => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), alfa = (h, a) => `rgba(${rgb(h).join()},${limita(a)})`;
export const cor = (a, b, u) => { const p = rgb(a), q = rgb(b); return '#' + p.map((v, i) => Math.round(mistura(v, q[i], limita(u))).toString(16).padStart(2, '0')).join(''); };

// ——— o lugar de cada coisa, por formato ———
/** s: pixels por unidade (num quadro de 1080 no lado menor); chao: a altura do tampo (sala) e do chão (rua) na tela; z: quantas vezes a sala cabe na rua. */
export function medidas(largura, altura) {
  const U = Math.min(largura, altura) / 1080, W = largura / U, H = altura / U, pe = H > W, [sS, mesa, sR, chao, z] = pe ? [1, 1400, 1, 1540, 5] : W > H ? [0.95, 880, 0.9, 905, 4.4] : [0.95, 880, 0.86, 905, 4.6];
  const vista = (s, y) => ({ esq: -W / 2 / s, dir: W / 2 / s, topo: -y / s, base: (H - y) / s }), vidro = { w: W / z / sR, h: H / z / sR };
  return { U, W, H, z, sala: { s: sS, y: mesa, ...vista(sS, mesa) }, rua: { s: sR, y: chao, ...vista(sR, chao) }, vidro, janela: -vidro.h / 2 - 62 / sR, lugares: pe ? [[-290, -1020, 1], [290, -960, 1]] : W > H ? [[-600, -560, 1], [600, -540, 1]] : [[-405, -690, 0.72], [405, -670, 0.72]] };
}
/** De 0 (na sala) a 1 (na rua), pelas saídas [[sai, volta]…]; sem `volta`, termina na rua. */
export function foraEm(t, saidas = [], viagem = 1.7) { return limita(saidas.reduce((v, [a, b]) => v + vai(t, a, a + viagem) - (b === undefined ? 0 : vai(t, b, b + viagem)), 0)); }
/** A câmera na tela (quadro de W × H): zoom e deslocamento da rua; em v = 0 o vidro da janela ocupa o quadro inteiro. */
export function cameraEm(v, m, respiro = 0) {
  const y = m.rua.y + m.janela * m.rua.s, z = m.z ** (1 - v) * (1 + 0.035 * v * respiro), u = limita((1 / z - 1 / m.z) / (1 - 1 / m.z)), cy = mistura(y, m.H / 2, u);
  return { a: z, e: m.W / 2 * (1 - z), f: m.H / 2 - cy * z, x: m.W / 2, y };
}

// ——— formas: { path, lim } ———
const forma = (path, pts) => ({ path, lim: pts.reduce((l, [x, y]) => [Math.min(l[0], x), Math.min(l[1], y), Math.max(l[2], x), Math.max(l[3], y)], [Infinity, Infinity, -Infinity, -Infinity]) });
export function liso(ps) { const p = new Path2D(), n = ps.length, m = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; p.moveTo(...m(ps[n - 1], ps[0])); for (let i = 0; i < n; i++) p.quadraticCurveTo(...ps[i], ...m(ps[i], ps[(i + 1) % n])); p.closePath(); return forma(p, ps); }
export function reto(ps) { const p = new Path2D(); ps.forEach((q, i) => (i ? p.lineTo(...q) : p.moveTo(...q))); p.closePath(); return forma(p, ps); }
export const disco = (rx, ry = rx, n = 22) => reto(Array.from({ length: n * 2 }, (_, i) => { const a = i / (n * 2) * TAU, k = 1 + (sorte(rx + (i >> 1)) - 0.5) * 0.022; return [Math.cos(a) * rx * k, Math.sin(a) * ry * k]; }));
export function caixa(x, y, w, h, r = 10) { const p = new Path2D(), j = i => (sorte(w * 0.7 + h + i) - 0.5) * Math.min(6, w * 0.03), a = [x + j(1), y + j(2)], b = [x + w + j(3), y + j(4)], c = [x + w + j(5), y + h + j(6)], d = [x + j(7), y + h + j(8)]; r = Math.min(r, w / 2, h / 2); p.moveTo(a[0] + r, a[1]); p.arcTo(...b, ...c, r); p.arcTo(...c, ...d, r); p.arcTo(...d, ...a, r); p.arcTo(...a, ...b, r); p.closePath(); return forma(p, [a, b, c, d]); }
/** Junta formas; a segunda, se estiver dentro da primeira, vira furo. */
export function junta(...fs) { const p = new Path2D(); for (const f of fs) p.addPath(f.path); return forma(p, fs.flatMap(f => [f.lim.slice(0, 2), f.lim.slice(2)])); }
export const arcoDe = (p0, p1, p2, p3, n = 40) => Array.from({ length: n + 1 }, (_, i) => { const u = i / n, v = 1 - u; return [0, 1].map(k => v ** 3 * p0[k] + 3 * v * v * u * p1[k] + 3 * v * u * u * p2[k] + u ** 3 * p3[k]); });

// ——— a folha: recortada uma vez, guardada, e posta quantas vezes for ———
let fibra; const banco = new Map(), aviso = new Set();
export const avisos = () => [...aviso];
export function tecido() {
  if (fibra) return fibra; const n = 512; fibra = new OffscreenCanvas(n, n); const k = fibra.getContext('2d'), d = k.createImageData(n, n); let s = 5;
  for (let i = 0; i < d.data.length; i += 4) { s = (s * 1103515245 + 12345) & 0x7fffffff; d.data[i] = d.data[i + 1] = d.data[i + 2] = 112 + (s >> 16) % 34; d.data[i + 3] = 255; } k.putImageData(d, 0, 0);
  for (let i = 0; i < 260; i++) { const x = sorte(i) * n, y = sorte(i + 999) * n, a = sorte(i + 50) * TAU, l = 8 + 26 * sorte(i + 7); k.strokeStyle = i % 2 ? 'rgba(255,255,255,.16)' : 'rgba(0,0,0,.13)'; k.lineWidth = 1 + sorte(i + 3); k.beginPath(); k.moveTo(x, y); k.quadraticCurveTo(x + Math.cos(a) * l * 0.5 + 5, y + Math.sin(a) * l * 0.5, x + Math.cos(a + 0.5) * l, y + Math.sin(a + 0.5) * l); k.stroke(); }
  return fibra;
}
function corta(nome, f, k, { res, pinta, borda = 1, macio = 9 }) {
  const chave = `${nome}|${k}|${res}`; if (banco.has(chave)) return banco.get(chave); if (banco.size === 500) aviso.add('mais de 500 folhas diferentes: o nome (ou a cor) de alguma muda a cada quadro');
  const { path: p, lim } = typeof f === 'function' ? f() : f, M = 26, [x0, y0, x1, y1] = lim, w = x1 - x0 + 2 * M, h = y1 - y0 + 2 * M, cv = new OffscreenCanvas(Math.ceil(w * res), Math.ceil(h * res)), c = cv.getContext('2d');
  c.scale(res, res); c.translate(M - x0, M - y0); c.fillStyle = k; c.fill(p, 'evenodd'); c.globalCompositeOperation = 'source-atop'; if (pinta) { c.save(); pinta(c); c.restore(); }
  const so = new OffscreenCanvas(cv.width, cv.height), z = so.getContext('2d'); z.drawImage(cv, 0, 0); z.globalCompositeOperation = 'overlay'; z.fillStyle = z.createPattern(tecido(), 'repeat'); z.fillRect(0, 0, cv.width, cv.height); z.globalCompositeOperation = 'destination-in'; z.drawImage(cv, 0, 0);
  c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 0.55; c.drawImage(so, 0, 0); c.restore();
  if (borda) { c.lineJoin = 'round'; for (const [x, y, s, l] of [[-1.2, -1.6, 'rgba(0,0,0,.20)', 4], [1, 1.4, 'rgba(255,250,235,.55)', 3.4]]) { c.save(); c.translate(x, y); c.strokeStyle = s; c.lineWidth = l * borda; c.stroke(p); c.restore(); } }
  const sm = new OffscreenCanvas(Math.ceil(cv.width / 2), Math.ceil(cv.height / 2)), s = sm.getContext('2d'); s.filter = `blur(${macio * res / 4}px)`; s.drawImage(cv, 0, 0, sm.width, sm.height); s.filter = 'none'; s.globalCompositeOperation = 'source-in'; s.fillStyle = '#0a0620'; s.fillRect(0, 0, sm.width, sm.height);
  const r = { cv, sm, x: x0 - M, y: y0 - M, w, h }; banco.set(chave, r); return r;
}
export function clarao(c, x, y, r, k, a, modo = 'screen') { if (a <= 0 || r <= 0) return; c.save(); c.globalCompositeOperation = modo; const q = c.createRadialGradient(x, y, 0, x, y, r); for (let i = 0; i <= 8; i++) { const u = i / 8; q.addColorStop(u, alfa(k, a * (1 - u) ** 2 * (1 + u * 0.6))); } c.fillStyle = q; c.fillRect(x - r, y - r, 2 * r, 2 * r); c.restore(); }

export const CORES = { pele: '#e0a070', cabelo: '#5b2a4e', roupa: '#f2674b', mesa: '#c98a5b', toalha: '#ffb84f', toalha2: '#f6e3c2', colchete: '#ffc94a', ceu: '#5c58b8', fundo: '#a9a4ea', molduras: '#393280', casa: '#f6e0b8', telhado: '#d9553c', texto: '#fff6e2' };
export const CABELOS = ['coque', 'longo', 'curto', 'cachos'];
const ESCURO = '#2a1030';

/** O kit de um lugar (a sala ou a rua) num instante. `luz` = de onde as sombras fogem, em pixels da tela; sem ela, é o ensaio: só junta os focos. */
export function kit(c, t, m, onde, { res, luz, C }) {
  const P = pose(t), tremor = Math.floor(t * 6 + 1e-6), depois = [], brilha = [], v = m[onde];
  const p = {
    c, t, pose: P, vista: v, liso, reto, disco, caixa, junta, arco: arcoDe, vai: (a, b) => vai(t, a, b), mola: (a, freq, freio) => mola(P - a, freq, freio), mistura, limita, sorte,
    /** De -1 (borda esquerda) a 1 (borda direita) do que se vê: o jeito de espalhar coisas em qualquer formato. */
    lado: k => k * v.dir,
    /** Um dos dois lugares livres em volta da cabeça de quem está na sala: { x, y, escala }. */
    lugar: i => { const [x, y, escala] = m.lugares[i ? 1 : 0]; return { x, y, escala }; },
    em({ x = 0, y = 0, giro = 0, escala = 1, sx = escala, sy = escala }, faz) { if (!sx || !sy) return; c.save(); c.translate(x, y); c.rotate(giro * Math.PI / 180); c.scale(sx, sy); faz(); c.restore(); },
    /** Uma folha de papel. A forma é cortada uma vez por nome e cor; mude o lugar, o giro e a escala, nunca a forma. */
    folha(nome, f, k, { x = 0, y = 0, giro = 0, escala = 1, sx = escala, sy = escala, alto = 10, vivo = 0.3, sombra = 0.5, some = 0, ...op } = {}) {
      if (!luz || !sx || !sy || some >= 1) return; const F = corta(nome, f, C[k] || k, { res, ...op }); c.save(); c.globalAlpha *= 1 - some; c.translate(x, y); c.rotate((giro + (sorte(tremor * 7.3 + F.w + F.x) - 0.5) * 2 * vivo) * Math.PI / 180); c.scale(sx, sy);
      if (alto > 0 && sombra > 0) { const q = c.getTransform(), z = Math.hypot(q.a, q.b) / Math.abs(sx), dx = q.e - luz.x, dy = q.f - luz.y, d = Math.hypot(dx, dy) || 1, f = Math.min(1, d / (220 * m.U)); c.save(); c.globalAlpha *= sombra; c.setTransform(q.a, q.b, q.c, q.d, q.e + dx / d * alto * z * f, q.f + dy / d * alto * z * f + alto * 0.35 * z); c.drawImage(F.sm, F.x, F.y, F.w, F.h); c.restore(); }
      c.drawImage(F.cv, F.x, F.y, F.w, F.h); c.restore();
    },
    fio(pts, larg, k) { c.save(); c.lineCap = c.lineJoin = 'round'; c.strokeStyle = C[k] || k; c.lineWidth = larg; c.beginPath(); pts.forEach((q, i) => (i ? c.lineTo(...q) : c.moveTo(...q))); c.stroke(); c.restore(); },
    /** O que brilha por cima do papel, depois da luz: guarda a posição de agora e desenha no fim. */
    acende(faz) { depois.push([c.getTransform(), faz]); },
    brilho(x, y, raio, k, forca) { p.acende(() => clarao(c, x, y, raio, C[k] || k, forca)); },
    /** Uma luz de verdade: clareia o papel em volta. As sombras fogem da primeira. */
    foco(x, y, raio, k, forca) { const q = c.getTransform(), z = Math.hypot(q.a, q.b), o = [q.a * x + q.c * y + q.e, q.b * x + q.d * y + q.f, raio * z, C[k] || k, forca]; if (forca > 0) brilha.push(o); },
  };
  p.fim = () => { for (const [q, faz] of depois) { c.save(); c.setTransform(q); faz(); c.restore(); } }; p.focos = brilha; p.cores = C;
  for (const [n, f] of Object.entries(PECAS)) p[n] = (o = {}) => f(p, o, c, C, t); return p;
}

// ——— as peças ———
const pisca = (t, i = 0) => { const k = Math.floor((t + i * 0.9) / 2.6), n = (t + i * 0.9 - k * 2.6 - 0.5 - 1.6 * sorte(k + i)) * 60; return n >= 0 && n < 13 ? limita(n < 4 ? (n + 1) / 4 : n < 6 ? 1 : 1 - (n - 5) / 8) : 0; };
const oval = (c, x, y, a, b, k) => { c.fillStyle = k; c.beginPath(); c.ellipse(x, y, a, Math.max(0.5, b), 0, 0, TAU); c.fill(); };
function braco(p, C, o, lado, [hx, hy]) {   // tira com colchetes: ombro, cotovelo e mão
  const ox = lado * 195, oy = -260, A = 172, B = 178, dx = hx - ox, dy = hy - oy, d = limita(Math.hypot(dx, dy), 30, A + B - 4), a = Math.atan2(dy, dx), alto = Math.sqrt(Math.max(0, ((A + B) / 2) ** 2 - d * d / 4)), aberto = Math.atan2(dy, lado * dx), vira = 2 * vai(aberto, -0.35, 0.75) - 1, dobra = (vira < 0 ? -1 : 1) * Math.max(Math.abs(vira) * alto, Math.sqrt(Math.max(0, 118 ** 2 - d * d / 4)));
  const mx = ox + Math.cos(a) * d, my = oy + Math.sin(a) * d, ex = (ox + mx) / 2 + Math.sin(a) * lado * dobra, ey = (oy + my) / 2 - Math.cos(a) * lado * dobra, a1 = Math.atan2(ey - oy, ex - ox) * 180 / Math.PI, a2 = Math.atan2(my - ey, mx - ex) * 180 / Math.PI, l1 = Math.hypot(ex - ox, ey - oy), l2 = Math.hypot(mx - ex, my - ey), roupa = C[o.roupa] || o.roupa || C.roupa, pele = C[o.pele] || o.pele || C.pele;
  p.folha('braco1', () => caixa(-30, -32, A + 60, 64, 32), cor(roupa, '#3a1020', 0.12), { x: ox, y: oy, giro: a1, sx: l1 / A, sy: 1, alto: 9, vivo: 0 });
  p.em({ x: ex, y: ey, giro: a2 }, () => { p.folha('mao', () => liso([[-22, -20], [10, -30], [34, -24], [44, 0], [34, 24], [10, 28], [-22, 20]]), pele, { x: l2 + 6, alto: 8, vivo: 0 }); p.folha('dedo', () => caixa(-9, -26, 18, 34, 9), pele, { x: l2 + 10, y: 20 * lado, giro: -29 * lado, alto: 4, vivo: 0 }); p.folha('braco2', () => caixa(-28, -28, B + 26, 56, 27), roupa, { sx: l2 / B, sy: 1, vivo: 0, pinta: z => { z.fillStyle = '#ffe3c0'; z.fillRect(B - 28, -40, 26, 80); } }); });
  for (const [x, y] of [[ox, oy], [ex, ey]]) p.folha('colchete', () => disco(11), 'colchete', { x, y, alto: 4, pinta: z => oval(z, -3, -3, 4, 4, '#fff2b8') });
}
const PECAS = {
  mesa(p, { cor: k = 'mesa' }) {
    const { esq: e, dir: d, base: b } = p.vista, n = Math.round((d - e) / 124) + 1, tira = (nome, y, h, c, bola) => p.folha(nome, () => { const w = (d - e + 160) / n, q = new Path2D(); q.moveTo(e - 80, y); q.lineTo(d + 80, y); q.lineTo(d + 80, y + h); for (let i = 0; i < n; i++) q.arc(d + 80 - w * (i + 0.5), y + h, w / 2, 0, Math.PI); q.closePath(); return { path: q, lim: [e - 80, y, d + 80, y + h + w / 2] }; }, c, { alto: 12, vivo: 0, pinta: z => { const w = (d - e + 160) / n; for (let i = 0; i < n; i++) oval(z, d + 80 - w * (i + 0.5), y + h + 4, 17, 17, bola); } });
    p.folha('tampo', () => reto([[e - 40, -60], [0, -57], [d + 40, -60], [d + 40, b + 60], [e - 40, b + 60]]), k, { alto: 14, vivo: 0, pinta: q => { q.strokeStyle = 'rgba(90,44,24,.35)'; q.lineWidth = 6; for (let i = 0; i < 5; i++) { q.beginPath(); q.moveTo(e - 40, -10 + i * 26); q.bezierCurveTo(e / 2, -20 + i * 30, d / 2, 10 + i * 22, d + 40, -14 + i * 27); q.stroke(); } } });
    p.folha('saia', () => reto([[e - 40, 130], [d + 40, 130], [d + 40, b + 60], [e - 40, b + 60]]), cor(p.cores.mesa, '#2a1048', 0.55), { vivo: 0 }); tira('toalha1', 100, 120, 'toalha', '#f2674b'); tira('toalha2', 100, 58, 'toalha2', '#3e9c8f');
  },
  /** Alguém atrás da mesa, do peito para cima. Os braços vêm depois, com p.bracos. */
  boneco(p, o, c, C, t) {
    const { x = 0, cabelo = 'coque', humor = 0.5, fala = 0, olha = [0, 0.4], abre = 1, i = 0 } = o, pele = C[o.pele] || o.pele || C.pele, cab = C[o.corCabelo] || o.corCabelo || C.cabelo, roupa = C[o.roupa] || o.roupa || C.roupa, dx = limita(olha[0], -1, 1), dy = limita(olha[1], -1, 1), P = p.pose, triste = Math.max(0, -humor), sobe = humor * 0.7;
    if (!CABELOS.includes(cabelo)) throw new Error(`cabelo "${cabelo}" não existe (${CABELOS.join(', ')})`);
    p.em({ x }, () => {
      p.folha('tronco', () => liso([[-86, -78], [86, -78], [178, -40], [214, 60], [220, 330], [0, 350], [-220, 330], [-214, 60], [-178, -40]]), roupa, { y: -260 + 3 * Math.sin(P * 2.1), alto: 14, pinta: q => oval(q, 0, -80, 92, 42, '#ffe3c0') });
      p.em({ x: dx * 8, y: -520 + 16 * triste + 4 * Math.sin(P * 2.1 + i), giro: 2.9 * dx + 0.7 * Math.sin(P * 2.4 + i) + 2.5 * triste }, () => {
        const F = (n, f, k, q) => p.folha('b-' + n, f, k, q);
        if (cabelo === 'cachos') for (let j = 0; j < 13; j++) { const a = (150 + j * 20) * Math.PI / 180; F('cacho', () => disco(66, 62), cab, { x: Math.cos(a) * 176, y: Math.sin(a) * 158 - 20, giro: j * 40, alto: 8 }); }
        else if (cabelo === 'curto') F('tras-curto', () => liso([[-150, -170], [0, -228], [150, -170], [204, -40], [196, 60], [120, 90], [-120, 90], [-196, 60], [-204, -40]]), cab, { alto: 14 });
        else F('tras-' + (cabelo === 'longo'), () => { const h = cabelo === 'longo' ? 110 : 0; return liso([[-150, -170], [0, -232], [150, -170], [216, -40], [222, 90 + h], [196, 196 + h], [120, 214 + h], [0, 180 + h], [-120, 214 + h], [-196, 196 + h], [-222, 90 + h], [-216, -40]]); }, cab, { alto: 14 });
        if (cabelo === 'coque') F('coque', () => disco(74, 66), cab, { x: 10, y: -232, alto: 8, pinta: q => { q.strokeStyle = 'rgba(255,255,255,.18)'; q.lineWidth = 6; q.beginPath(); q.arc(4, 4, 36, 0.4, 4.6); q.stroke(); } });
        F('pescoco', () => caixa(-44, 0, 88, 100, 20), cor(pele, '#5a2a18', 0.2), { y: 140, alto: 6 }); for (const s of [-1, 1]) F('orelha', () => disco(30, 38), cor(pele, '#5a2a18', 0.1), { x: 168 * s, y: 14, alto: 5 });
        F('cara', () => liso([[-132, -132], [0, -168], [132, -132], [178, -20], [160, 100], [84, 178], [0, 196], [-84, 178], [-160, 100], [-178, -20]]), pele, { alto: 12 });
        for (const s of [-1, 1]) F('bochecha', () => disco(30, 20), cor(pele, '#f0503c', 0.5), { x: 108 * s + dx * 10, y: 74 + dy * 6, alto: 2, borda: 0, some: 0.25 });
        const ex = dx * 13, ey = dy * 12, fecha = humor > 0.95 ? 1 : pisca(t, i);
        for (const s of [-1, 1]) p.em({ x: 68 * s + ex, y: 12 + ey }, () => { if (fecha > 0.85) { c.strokeStyle = ESCURO; c.lineWidth = 9; c.lineCap = 'round'; c.beginPath(); c.arc(0, 12, 25, Math.PI * 1.12, Math.PI * 1.88); c.stroke(); return; } const h = 37 * abre * (1 - fecha) * (1 - 0.2 * triste); oval(c, 0, 0, 25 * Math.min(1.1, abre), h, ESCURO); oval(c, 8 + dx * 4, -h * 0.38 + dy * 3, 8.5, 10.5 * (1 - fecha), '#fff8e6'); });
        for (const s of [-1, 1]) F('sobrancelha', () => liso([[-34, 8], [-20, -9], [14, -11], [36, 4], [14, 2], [-16, 5]]), cab, { x: 70 * s + ex, y: -56 - sobe * 12 + ey * 0.6, sx: s, sy: 1, giro: s * (sobe * 4 + triste * 12), alto: 3 });
        F('nariz', () => liso([[-12, 10], [0, -16], [13, 10], [0, 16]]), cor(pele, '#5a2a18', 0.2), { x: ex * 1.4, y: 62 + ey, alto: 4 });
        p.em({ x: ex * 1.1, y: 112 + ey * 0.7 }, () => { c.lineCap = 'round'; if (fala > 0.12) { const h = 58 * fala; c.fillStyle = '#6b1a34'; c.beginPath(); c.moveTo(-36, -8); c.quadraticCurveTo(0, 2, 36, -8); c.quadraticCurveTo(30, h, 0, h); c.quadraticCurveTo(-30, h, -36, -8); c.fill(); c.save(); c.clip(); oval(c, 0, h, 22, 18 * fala, '#f2768a'); c.fillStyle = '#fff8e6'; c.fillRect(-26, -10, 52, 13); c.restore(); } else { c.strokeStyle = '#7a2340'; c.lineWidth = 9; c.beginPath(); c.moveTo(-34, -humor * 7 + 3); c.quadraticCurveTo(0, humor * 30 + 3, 34, -humor * 7 + 3); c.stroke(); } });
        if (cabelo === 'cachos') for (let j = 0; j < 6; j++) F('cachinho', () => disco(44, 40), cab, { x: -125 + j * 50, y: -138 - 26 * Math.sin((j + 0.5) / 6 * Math.PI), alto: 6 });
        else F('franja', () => liso([[-186, 10], [-190, -90], [-120, -190], [10, -222], [130, -186], [190, -92], [186, 14], [150, -56], [96, -96], [20, -92], [-40, -118], [-86, -62], [-150, -46]]), cab, { alto: 9, pinta: q => { q.strokeStyle = 'rgba(255,255,255,.16)'; q.lineWidth = 7; for (const a of [-60, 0, 60]) { q.beginPath(); q.moveTo(a, -210); q.quadraticCurveTo(a * 1.6, -150, a * 1.9 + 10, -100); q.stroke(); } } });
      }); });
  },
  /** Os braços de quem está na mesa: `esq` e `dir` são o lugar de cada mão. */
  bracos(p, o, c, C) { p.em({ x: o.x || 0 }, () => { braco(p, C, o, -1, o.esq || [-245, 8]); braco(p, C, o, 1, o.dir || [245, 8]); }); },
  computador(p, { x = 0, brilho = 1 }) {
    p.em({ x }, () => { p.folha('pc-base', () => caixa(-250, -16, 500, 36, 16), '#5e68b8', { y: 12, alto: 12 }); p.folha('pc-tampa', () => caixa(-215, -270, 430, 274, 30), '#8d99ea', { alto: 14, pinta: q => { q.strokeStyle = '#a9b3f6'; q.lineWidth = 8; q.stroke(caixa(-190, -246, 380, 224, 20).path); } });
      p.acende(() => { oval(p.c, 0, -134, 26, 26, alfa('#ffe9a8', 0.16 + 0.84 * brilho)); clarao(p.c, 0, -282, 330, '#ffb850', 0.5 * brilho); p.em({ y: -272, sx: 1, sy: 0.16 }, () => clarao(p.c, 0, 0, 300, '#fff2c0', 0.95 * brilho)); }); p.foco(0, -310, 1050, '#ffc27a', brilho); });
  },
  abajur(p, { x = -330, luz = 1, cor: k = '#f5a74e' }) {
    p.em({ x }, () => { p.folha('abj-pe', () => disco(74, 18), '#7a3a2c', { alto: 8, vivo: 0 }); p.folha('abj-haste', () => caixa(-9, -250, 18, 250, 6), '#d9774e', { alto: 6, vivo: 0 }); p.folha('abj-cupula', () => reto([[-62, -372], [62, -372], [118, -232], [-118, -232]]), k, { alto: 14, vivo: 0, pinta: q => { q.fillStyle = 'rgba(255,255,255,.28)'; for (let i = -2; i < 3; i++) { q.beginPath(); q.moveTo(i * 24 - 5, -374); q.lineTo(i * 24 + 5, -374); q.lineTo(i * 46 + 10, -230); q.lineTo(i * 46 - 10, -230); q.fill(); } } });
      p.brilho(0, -270, 230, '#ffd890', 0.75 * luz); p.foco(0, -230, 900, '#ffc27a', luz); });
  },
  planta(p, { x = 390, cresce = 1, flor = 0 }) {
    const h = 215 * limita(cresce, 0, 1.15), d = mistura(34, 6, limita(cresce * 1.6)) + 7 * Math.sin(p.pose * 1.8), pt = arcoDe([0, -140], [0, -140 - h * 0.4], [d * 0.5, -140 - h * 0.8], [d, -140 - h], 24), n = 1 + Math.floor(cresce * 6);
    p.em({ x }, () => { p.fio(pt, 13, '#2f8f62'); for (let i = 0; i < n; i++) { const q = pt[Math.min(23, 5 + i * 4)], s = i % 2 ? 1 : -1, e = limita(cresce * 1.5 - i * 0.1, 0.35, 0.85); p.folha('ramo', () => liso([[0, 0], [22, -26], [62, -24], [88, 0], [60, 20], [22, 18]]), '#4cb878', { x: q[0], y: q[1], sx: s * e, sy: e, giro: -20 * s, alto: 7, vivo: 1 }); }
      const f = pt[24]; if (flor > 0.02) { for (let i = 0; i < 7; i++) p.folha('petala', () => liso([[0, -10], [34, -24], [62, 0], [34, 24], [0, 10]]), '#ff8fb0', { x: f[0], y: f[1], giro: i / 7 * 360, escala: flor, alto: 6 }); p.folha('miolo', () => disco(24), '#ffe27a', { x: f[0], y: f[1], escala: flor, alto: 5 }); }
      p.folha('vaso', () => reto([[-74, -140], [74, -138], [56, 2], [-54, 0]]), '#e5794f', { alto: 14, pinta: q => { q.fillStyle = '#f6a070'; q.fillRect(-80, -142, 160, 34); } }); });
  },
  xicara(p, { x = 420, cor: k = '#7fd0d8' }) { p.em({ x }, () => { p.folha('xic-asa', () => junta(disco(34), disco(18)), k, { x: 62, y: -58, alto: 5 }); p.folha('xic', () => liso([[-62, -112], [62, -112], [64, -60], [44, 0], [-44, 0], [-64, -60]]), k, { alto: 10, pinta: q => { q.fillStyle = 'rgba(255,255,255,.5)'; q.fillRect(-80, -76, 160, 14); } }); p.acende(() => { for (let i = 0; i < 2; i++) p.fio(Array.from({ length: 9 }, (_, j) => [-14 + i * 28 + 9 * Math.sin(p.pose * 3 + j * 0.8 + i * 2), -118 - j * 11]), 7, `rgba(255,255,255,${0.2 + 0.06 * i})`); }); }); },
  livros(p, { x = 400, cores = ['#3e9c8f', '#f5a74e', '#e8708a'] }) { cores.forEach((k, i) => p.folha('livro' + i, () => caixa(-96 + i * 9, -44, 192 - i * 18, 44, 8), k, { x: x + (sorte(i + 3) - 0.5) * 26, y: -i * 45, giro: (sorte(i) - 0.5) * 3, alto: 9, pinta: q => { q.fillStyle = '#fff4e2'; q.fillRect(-120, -36, 40 + i * 9, 28); q.fillStyle = 'rgba(255,255,255,.35)'; q.fillRect(40, -60, 12, 80); } })); },
  /** Pote de vidro com moedas (ou o que `cor` disser): `cheio` = quantas. */
  pote(p, { x = 390, cheio = 4, cor: k = '#ffc94a' }, c) {
    p.em({ x }, () => { p.folha('pote-tras', () => caixa(-92, -210, 184, 212, 34), '#8c9be0', { alto: 12, some: 0.3 }); for (let i = 0; i < cheio; i++) p.folha('moeda', () => disco(36), k, { x: (i % 2 ? 38 : -38) + (sorte(i + 5) - 0.5) * 22, y: -38 - Math.floor(i / 2) * 40, giro: sorte(i) * 300, alto: 5, pinta: q => { q.strokeStyle = 'rgba(120,60,0,.35)'; q.lineWidth = 5; q.beginPath(); q.arc(0, 0, 25, 0, TAU); q.stroke(); } });
      const v = caixa(-92, -210, 184, 212, 34).path; c.fillStyle = 'rgba(220,240,255,.16)'; c.fill(v); c.strokeStyle = 'rgba(240,248,255,.8)'; c.lineWidth = 5; c.stroke(v); p.fio([[-68, -160], [-68, -60]], 11, 'rgba(255,255,255,.5)'); });
  },
  bicho(p, { x = 0, y = 0, escala = 1, cor: k = '#ff9a3c', corre = 0, vira = false }, c, C, t) {
    const e = cor(k, '#7a2e10', 0.3), a = p.pose * 9; p.em({ x, y: y - 62 * escala, sx: vira ? -escala : escala, sy: escala }, () => { const pata = (u, i) => p.folha('pata', () => caixa(-9, -4, 18, 40, 8), e, { x: u, y: 22, giro: corre ? Math.sin(a + i * 1.7) * 40 : 0, alto: 3 });
      p.folha('rabo', () => liso([[0, 8], [-40, 0], [-66, -46], [-50, -74], [-40, -44], [-22, -18], [4, -10]]), k, { x: -46, y: 4, giro: Math.sin(p.pose * 7) * 12, alto: 4 }); pata(-38, 0); pata(34, 2); pata(-22, 3); pata(48, 5); p.folha('bicho', () => disco(64, 38), k, { alto: 5, pinta: q => { q.fillStyle = e; for (const u of [-30, -8, 14]) q.fillRect(u, -42, 10, 30); } });
      p.folha('bicho-cara', () => liso([[-44, -20], [-46, -62], [-20, -40], [0, -44], [20, -40], [46, -62], [44, -20], [46, 12], [24, 36], [0, 40], [-24, 36], [-46, 12]]), k, { x: 58, y: -34, alto: 6 }); for (const u of [-17, 17]) { oval(c, 60 + u, -36, 6.5, 9 * (1 - pisca(t, 3) * 0.9), ESCURO); oval(c, 62 + u, -40, 2.4, 2.4, '#fff'); } oval(c, 60, -24, 6, 4.4, '#f2567a'); });
  },
  aviao(p, { x = 0, y = 0, giro = 0, escala = 1, cor: k = '#fff8e6' }) { p.em({ x, y, giro, escala }, () => { p.folha('av-tras', () => reto([[92, 0], [-78, -52], [-44, 4]]), cor(k, '#6a6aa8', 0.35), { alto: 5, vivo: 1 }); p.folha('av-meio', () => reto([[92, 0], [-44, 2], [-56, 40]]), cor(k, '#6a6aa8', 0.55), { alto: 5, vivo: 1 }); p.folha('av-asa', () => reto([[92, 0], [-92, -14], [-30, 14]]), k, { alto: 16, vivo: 1 }); }); },
  coracao(p, { x = 0, y = 0, escala = 1, giro = 0, cor: k = '#ee4266' }) { p.folha('coracao', () => liso([[0, 60], [-64, 8], [-68, -50], [-22, -58], [0, -18], [22, -58], [68, -50], [64, 8]]), k, { x, y, escala, giro, alto: 14 }); },
  carta(p, { x = 0, y = 0, escala = 1, giro = 0, linhas = 5, sy = escala }) { const n = Math.round(limita(linhas, 0, 5)); p.folha('carta' + n, () => caixa(-80, -100, 160, 200, 8), '#fff6e2', { x, y, sx: escala, sy, giro, alto: 9, pinta: q => { q.fillStyle = '#8a86c8'; for (let i = 0; i < n; i++) q.fillRect(-58, -72 + i * 32, i === 4 ? 60 : 116 - 18 * (i % 2), 10); } }); },
  /** Um quadro de papel que salta e fica no ar: desenhe dentro, em volta de (0, 0). */
  cartaz(p, { x = 0, y = 0, largura = 300, altura = 300, desde = 0, cor: k = '#fff4e2', giro = 0, escala = 1 }, c) { return faz => { const u = mola(p.pose - desde); if (p.t < desde || u < 0.1) return; const v = limita(u, 0, 1.15); p.em({ x, y: mistura(-200, y, limita(v)) + 7 * Math.sin(p.pose * 2 + x), giro: giro + (1 - limita(v)) * 60, escala: v * escala }, () => { p.folha(`cartaz${largura}x${altura}`, () => caixa(-largura / 2, -altura / 2, largura, altura, 22), k, { alto: 22 }); faz(); }); }; },
  balao(p, { x = 0, y = 0, desde = 0, ate = 99, escala = 1, vira = false }) { return faz => { const u = mola(p.pose - desde, 2) * (1 - p.vai(ate - 0.2, ate)); if (p.t < desde || u < 0.05) return; p.em({ x, y, escala: u * escala }, () => { p.folha('balao' + vira, () => { const s = vira ? -1 : 1; return liso([[-170, -60], [-120, -130], [0, -150], [120, -130], [170, -50], [168, 50], [120, 110], [80, 122], [104, 176], [34, 126], [-90, 122], [-160, 70]].map(([a, b]) => [a * s, b])); }, '#fff8e6', { alto: 18 }); faz(); }); }; },
  confete(p, { x = 0, y = -400, desde = 0, quantos = 60, escala = 1 }, c) { const u = p.pose - desde; if (u < 0 || u > 2) return; for (let i = 0; i < quantos; i++) { const a = -Math.PI * (0.08 + 0.84 * sorte(i + 7)), v = (700 + 900 * sorte(i + 4)) * escala, k = 1 - Math.exp(-u * 2.2); p.em({ x: x + Math.cos(a) * v * k * 0.62, y: y + Math.sin(a) * v * k * 0.62 + 330 * u * u * escala, giro: u * 340 * (sorte(i + 2) - 0.5) + i * 50, sx: escala * Math.cos(u * 9 + i) || 0.01, sy: escala }, () => { c.globalAlpha *= limita((2 - u) * 1.6); c.fillStyle = ['#ffd66b', '#f2674b', '#7fe0d8', '#ff8fb0', '#fff4e2'][i % 5]; if (i % 3) c.fillRect(-9, -13, 18, 26); else oval(c, 0, 0, 10, 10, c.fillStyle); }); } },
  // ——— para a rua ———
  /** Casa de vizinho, com o chão em y. `luz`: a janela acesa, de 0 a 1. `gente`: { pele, cabelo, corCabelo, roupa, humor }. */
  casa(p, { x = 0, y = 0, cor: k = '#e8708a', telhado = '#8e3a66', luz = 0.8, gente = null, escala = 1, i = Math.round(x) }, c) {
    p.em({ x, y: y - 195 * escala, escala }, () => { p.folha('casa', () => caixa(-125, -130, 250, 330, 6), k, { alto: 12, vivo: 0 }); p.folha('telha', () => reto([[-160, -112], [0, -262], [160, -114]]), telhado, { alto: 12, vivo: 0, pinta: telhas(-160, -250, 34) }); p.folha('caixilho', () => caixa(-80, -92, 160, 184, 12), '#fff0d2', { alto: 6, vivo: 0 });
      c.save(); c.clip(caixa(-66, -78, 132, 156, 8).path); c.fillStyle = cor('#4a4488', '#ffd98a', luz); c.fillRect(-70, -80, 140, 160); if (gente) vizinho(p, c, gente, i); c.restore(); p.foco(0, 0, 330, '#ffc27a', 0.75 * luz); p.brilho(0, 0, 190, '#ffb850', 0.36 * luz); });
  },
  arvore(p, { x = 0, y = 0, escala = 1, cor: k = '#4cb878' }) { p.em({ x, y: y - 66 * escala, escala, giro: 1.2 * Math.sin(p.pose * 1.5 + x) }, () => { p.folha('arv-tronco', () => caixa(-9, -10, 18, 80, 4), '#8a4e3a', { alto: 5 }); p.folha('arv', () => liso([[0, -150], [50, -70], [62, -10], [0, 10], [-62, -10], [-50, -70]]), k, { alto: 9 }); }); },
  nuvem(p, { x = 0, y = -900, escala = 1 }) { p.folha('nuvem', () => liso([[-120, 30], [-124, -8], [-74, -22], [-50, -62], [10, -66], [44, -34], [94, -34], [126, 6], [110, 34]]), cor(p.cores.ceu, '#ffffff', 0.55), { x, y, escala, alto: 12 }); },
  /** Fio de luzes entre dois pontos. */
  varal(p, { de = [-300, -500], ate = [300, -500], cai = 90, luz = 1, quantas = 7 }) { const q = arcoDe(de, [mistura(de[0], ate[0], 0.3), de[1] + cai], [mistura(de[0], ate[0], 0.7), ate[1] + cai], ate); p.fio(q, 5, '#e9b45c'); for (let i = 0; i < quantas; i++) { const [x, y] = q[Math.round((i + 0.5) / quantas * 40)], k = ['#ffb23e', '#f2674b', '#ff8fb0', '#4fb8e0', '#4cc49a'][i % 5]; p.folha('lanterna', () => liso([[-20, -34], [20, -34], [38, -14], [38, 14], [20, 34], [-20, 34], [-38, 14], [-38, -14]]), k, { x, y: y + 34, giro: 4 * Math.sin(p.pose * 2 + i), alto: 6 }); p.brilho(x, y + 34, 90, cor(k, '#ffc050', 0.5), 0.8 * luz); } p.foco((de[0] + ate[0]) / 2, (de[1] + ate[1]) / 2 + cai, Math.abs(ate[0] - de[0]) * 0.8, '#ffc070', 0.5 * luz); },
};
export const telhas = (x0, y0, passo) => z => { z.fillStyle = 'rgba(255,255,255,.17)'; for (let a = 0; a < 9; a++) for (let b = 0; b < -x0 * 2 / 40 + 1; b++) { z.beginPath(); z.arc(x0 + b * 40 + (a % 2) * 20, y0 + a * passo, 18, 0, Math.PI); z.fill(); } };
function vizinho(p, c, g, i) {
  const { pele = '#c98558', cabelo = 'curto', corCabelo = '#4a2a20', roupa = '#ffc94a', humor = 0.6 } = g, P = p.pose, F = (n, f, k, o) => p.folha('v-' + n, f, k, o);
  p.em({ y: 6 * Math.sin(P * 2.3 + i) - (humor > 0.95 ? 8 * Math.abs(Math.sin(P * 5)) : 0), giro: 2.3 * Math.sin(P * 1.7 + i) }, () => {
    F('corpo', () => liso([[-30, -10], [30, -10], [62, 14], [66, 90], [-66, 90], [-62, 14]]), roupa, { y: 42, alto: 5 }); F('tras' + (cabelo === 'longo'), cabelo === 'longo' ? () => liso([[-50, -40], [0, -62], [50, -40], [62, 20], [56, 64], [-56, 64], [-62, 20]]) : () => disco(52, 50), corCabelo, { y: cabelo === 'longo' ? -6 : -14, alto: 4 }); if (cabelo === 'coque') F('coque', () => disco(22, 20), corCabelo, { y: -66, alto: 4 });
    F('cara', () => liso([[-34, -34], [34, -34], [48, 4], [34, 38], [0, 50], [-34, 38], [-48, 4]]), pele, { y: 4, alto: 4 }); F('franja', () => liso([[-50, -4], [-46, -44], [0, -62], [46, -44], [50, -4], [26, -26], [-20, -28]]), corCabelo, { alto: 3 });
    const f = pisca(p.t, i); for (const s of [-1, 1]) { oval(c, 17 * s, 8, 6, Math.max(1, 9 * (1 - f)), ESCURO); oval(c, 17 * s + 2, 4, 2.2, 2.2, '#fff'); } c.strokeStyle = '#7a2340'; c.lineWidth = 3.6; c.lineCap = 'round'; c.beginPath(); c.moveTo(-11, 23 - humor * 2); c.quadraticCurveTo(0, 23 + humor * 12, 11, 23 - humor * 2); c.stroke(); });
}
/** De onde as sombras fogem: o meio dos focos, cada um com o peso do tamanho e da força dele. Sem foco, `padrao`. */
export function centroDaLuz(focos, padrao) { let s = 0, x = 0, y = 0; for (const [a, b, r, , f] of focos) { const w = (r * f) ** 2; s += w; x += a * w; y += b * w; } return s ? { x: x / s, y: y / s } : padrao; }
/** O nome de cada peça pronta (o contrato e os testes usam esta lista). */
export const NOMES_DAS_PECAS = Object.keys(PECAS);
export const FERRAMENTAS = ['liso', 'reto', 'disco', 'caixa', 'junta', 'arco', 'folha', 'fio', 'em', 'foco', 'brilho', 'acende', 'vai', 'mola', 'lado', 'lugar'];

// ——— o que a cena tem de trazer ———
export function errosDaCena(f, D) {
  if (!f || typeof f !== 'object') return ['criar(ctx) precisa devolver { sala, rua, saidas, textos }'];
  const sai = [], num = Number.isFinite, V = 1.7; if (typeof f.sala?.desenho !== 'function') sai.push('sala.desenho precisa ser uma função (p, t)');
  const s = f.saidas || []; if (s.length && !f.rua) sai.push('saidas: a câmera sai pela janela, mas falta a rua'); let antes = 0;
  s.forEach(([a, b], i) => { if (!num(a) || a < antes || (b !== undefined && !(b >= a + V)) || (b === undefined && i < s.length - 1) || (b ?? a) + V > D + 1e-6) sai.push(`saidas[${i}]: [sai, volta] em ordem, com ${V} s para cada viagem, dentro de ${D} s; só a última pode ficar sem volta`); antes = (b ?? a) + V; });
  for (const k of ['fundo', 'frente']) if (f.rua?.[k] && typeof f.rua[k] !== 'function') sai.push(`rua.${k} precisa ser uma função (p, t)`);
  for (const q of ['sala', 'rua']) if (f[q]?.claro !== undefined && typeof f[q].claro !== 'function' && !num(f[q].claro)) sai.push(`${q}.claro: um número de 0 a 1, ou uma função de t`);
  let fim = 0; (f.textos || []).forEach((x, i) => { const [a, b, y] = Array.isArray(x) ? x : []; if (!num(a) || !(b > a + 0.6) || a < fim - 1e-6 || typeof y !== 'string' || !y.trim() || y.length > 60) sai.push(`textos[${i}]: [de, até, 'frase'], em ordem, sem uma em cima da outra, com até 60 letras`); fim = b ?? fim; });
  for (const [k, c] of Object.entries(f.cores || {})) if (!/^#[0-9a-f]{6}$/i.test(c)) sai.push(`cores.${k}: use #rrggbb`);
  return sai;
}
export { limita, mistura, sorte, alfa, TAU };
