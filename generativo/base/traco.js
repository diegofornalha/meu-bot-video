// O motor Traço único, sem nada de tela: a caneta (que nunca sai do papel), as peças prontas, o lugar de cada cena no papel, o
// tempo da caneta e a câmera. O desenho está em palco-traco.js; o contrato da cena, em generativo/CONTRATO-TRACO.md.
import { limita, mistura, suave, acaso } from './mapa.js';

export const PASSO = 2;   // a distância entre dois pontos do traço
export const CORES = { papel: '#f4ebdc', tinta: '#1d1a17', luz: '#f06418' };
export const CABELOS = ['curto', 'rabo', 'coque', 'cachos', 'barba'], POSES = ['mesa', 'chao', 'empe'], MODOS = ['balanca', 'gira', 'pula', 'respira'];
const TAU = Math.PI * 2, vai = (t, a, b) => { const u = limita((t - a) / (b - a)); return u * u * (3 - 2 * u); };

/** Uma cena: a lista de pontos do traço, em unidades da cena (o chão é y = 0; para cima é negativo), e o que acontece em cada trecho. */
export function novaCaneta() {
  const P = [{ x: 0, y: 0, fio: 0, custo: 1 }], vivos = [], cheios = [], lampadas = [];
  let o = { x: 0, y: 0, ex: 1, ey: 1 }, fio = 0, custo = 1;
  const fim = () => P.length - 1, aqui = () => { const p = P[fim()]; return [(p.x - o.x) / o.ex, (p.y - o.y) / o.ey]; };
  const poe = (x, y) => P.push({ x: o.x + x * o.ex, y: o.y + y * o.ey, fio, custo });
  const l = {
    P, vivos, cheios, lampadas,
    /** Onde a caneta está, na origem em uso. */
    get onde() { return aqui(); },
    reta(...pts) { for (const [x, y] of pts) { const [a, b] = aqui(), n = Math.max(1, Math.round(Math.hypot((x - a) * o.ex, (y - b) * o.ey) / PASSO)); for (let i = 1; i <= n; i++) poe(a + (x - a) * i / n, b + (y - b) * i / n); } },
    /** Curva suave (Catmull-Rom centrípeta) que sai de onde a caneta está e passa por todos os pontos. */
    curva(...pts) {
      const k = [aqui(), ...pts], n = k.length; if (n < 3) return l.reta(...pts);
      const g = i => i < 0 ? [2 * k[0][0] - k[1][0], 2 * k[0][1] - k[1][1]] : i >= n ? [2 * k[n - 1][0] - k[n - 2][0], 2 * k[n - 1][1] - k[n - 2][1]] : k[i], d = (a, b) => Math.max(1e-3, Math.sqrt(Math.hypot(a[0] - b[0], a[1] - b[1])));
      for (let i = 0; i < n - 1; i++) {
        const [A, B, C, D] = [g(i - 1), g(i), g(i + 1), g(i + 2)], t1 = d(A, B), t2 = t1 + d(B, C), t3 = t2 + d(C, D), m = Math.max(2, Math.round(Math.hypot((C[0] - B[0]) * o.ex, (C[1] - B[1]) * o.ey) * 1.06 / PASSO));
        for (let j = 1; j <= m; j++) { const t = t1 + (t2 - t1) * j / m; poe(...[0, 1].map(c => {
          const a1 = (A[c] * (t1 - t) + B[c] * t) / t1, a2 = (B[c] * (t2 - t) + C[c] * (t - t1)) / (t2 - t1), a3 = (C[c] * (t3 - t) + D[c] * (t - t2)) / (t3 - t2);
          return ((a1 * (t2 - t) + a2 * t) / t2 * (t2 - t) + (a2 * (t3 - t) + a3 * (t - t1)) / (t3 - t1) * (t - t1)) / (t2 - t1); })); }
      }
    },
    /** Um laço em volta de (cx, cy), a partir do ângulo `de` (graus: 0 à direita, 90 embaixo). `voltas` negativo gira ao contrário. */
    oval(cx, cy, rx, ry = rx, { de = 90, voltas = 1 } = {}) { const a = de * Math.PI / 180, n = Math.max(3, Math.round(14 * Math.abs(voltas))), q = i => [cx + rx * Math.cos(a + TAU * voltas * i / n), cy + ry * Math.sin(a + TAU * voltas * i / n)]; const [x, y] = q(0), [u, v] = aqui(); if (Math.hypot(x - u, y - v) > 1) l.reta([x, y]); l.curva(...Array.from({ length: n }, (_, i) => q(i + 1))); },
    /** Desenha e volta por cima do mesmo risco, até onde estava: é assim que se faz um detalhe sem levantar a caneta. */
    volta(faz) { const i = fim(); faz(); P.push(...P.slice(i, fim()).reverse().map(p => ({ ...p, custo: 0.3 }))); },
    /** Desenha com a origem em outro lugar: { x, y, escala, vira } (vira espelha da esquerda para a direita). */
    em({ x = 0, y = 0, escala = 1, vira = false }, faz) { const antes = o; o = { x: o.x + x * o.ex, y: o.y + y * o.ey, ex: o.ex * escala * (vira ? -1 : 1), ey: o.ey * escala }; faz(); o = antes; },
    /** Trecho que é cabo: fica cor de luz quando a energia passa. */
    fio(faz) { const f = fio; fio = 1; faz(); fio = f; },
    /** Fecha e pinta o que for desenhado dentro, quando a caneta termina. cor: 'luz' ou '#rrggbb'. */
    cheio(cor, faz) { const a = fim(); faz(); cheios.push({ a, b: fim(), cor }); },
    /** O que for desenhado dentro passa a se mexer depois de pronto. O eixo é onde a caneta está ao começar (ou { x, y }). */
    vivo({ modo = 'balanca', quanto, ritmo, x, y } = {}, faz) {
      if (!MODOS.includes(modo)) throw new Error(`vivo: modo "${modo}" não existe (${MODOS.join(', ')})`);
      const a = fim(), [ax, ay] = aqui(), ex = x ?? ax, ey = y ?? ay; faz(); if (modo === 'gira') { const [u, v] = aqui(); if (Math.hypot(u - ex, v - ey) > 1) l.reta([ex, ey]); }
      vivos.push({ a, b: fim(), modo, quanto: (quanto ?? { balanca: 3, gira: 1, pula: 14, respira: 0.06 }[modo]) * (modo === 'pula' ? Math.abs(o.ey) : 1), ritmo: ritmo ?? { balanca: 0.4, gira: 0.12, pula: 0.8, respira: 0.5 }[modo], x: o.x + ex * o.ex, y: o.y + ey * o.ey, fase: vivos.length * 1.7 });
    },
    /** Lâmpada pendurada onde a caneta está: acende quando a energia passa. */
    lampada(k = 1) {
      const [x, y] = aqui(), L = (a, b) => [x + a * k, y + b * k], f = fio; fio = 0; l.reta(L(-9, 0), L(-10, 15)); const a = fim();
      l.curva(L(-15, 25), L(-27, 44), L(-19, 67), L(0, 76), L(19, 67), L(27, 44), L(15, 25), L(10, 15)); const b = fim(); l.reta(L(-10, 15), L(10, 15), L(9, 0), L(0, 0)); fio = f; lampadas.push({ a, b });
    },
  };
  // uma peça começa no chão, onde a caneta está, e termina no chão, à direita dela: por isso elas se emendam
  const peca = (faz, { escala = 1, vira = false } = {}) => {
    const [x, y] = aqui(); if (!vira) return l.em({ x, y, escala }, faz);
    const c = novaCaneta(); faz(c); const w = c.P.at(-1).x * escala; l.reta([x + w, y]); l.em({ x: x + w, y, escala, vira: true }, faz); l.reta([x + w, y]);
  };
  for (const [nome, faz] of Object.entries(PECAS)) l[nome] = (op = {}) => peca((c = l) => faz(c, op), op);
  /** Anda pelo chão: `quanto` para a direita. */
  l.chao = (quanto = 60) => { const [x, y] = aqui(); l.reta([x + quanto, y]); };
  return l;
}

// ——— as peças prontas: cada uma desenha a partir de (0, 0), no chão, e termina no chão ———
/** Cabeça de perfil, olhando para a direita, com o meio em (cx, cy): entra pela nuca e sai no pescoço. */
function cabeca(l, cx, cy, tipo) {
  const h = (x, y) => [cx + x, cy + y], c = (...q) => l.curva(...q.map(p => h(...p)));
  c([-20, 34], [-27, 24]);
  if (tipo === 'rabo') { c([-34, 6], [-36, -6]); c([-56, -18], [-74, 2], [-72, 34], [-58, 56], [-58, 30], [-50, 8], [-36, -6]); c([-30, -26], [-10, -40], [15, -37], [31, -18]); }
  else if (tipo === 'coque') { c([-35, 8], [-32, -14], [-24, -28]); c([-42, -32], [-46, -52], [-28, -62], [-13, -50], [-14, -36], [-24, -28]); c([-8, -38], [15, -36], [31, -17]); }
  else if (tipo === 'cachos') for (let i = 0; i < 8; i++) { const a = (160 + i * 23.5) * Math.PI / 180, b = a + 0.41, m = (a + b) / 2, q = (r, g) => [r * Math.cos(g), r * Math.sin(g) - 2]; c(q(47, m - 0.13), q(47, m + 0.13), q(35, b)); }
  else { c([-38, 37], [-55, 32]); c([-47, 6], [-46, -20], [-26, -45], [6, -50], [32, -37], [38, -14]); }
  const solto = tipo === 'curto' || tipo === 'barba';
  l.volta(() => { if (solto) c([20, -20], [3, -10], [-3, 10], [-7, 36]); else c([12, -16], [-1, -5], [-3, 10]); if (tipo === 'rabo' || tipo === 'coque') c([-12, 4], [-14, 15], [-4, 18]); });   // franja e orelha
  c([33, -9], [32, -3]); l.volta(() => c([26, 0], [20, 0], [15, -4]));   // o olho
  c([38, 5], [43, 12], [34, 16]); l.reta(h(32, 21)); l.volta(() => c([26, 24], [20, 21]));   // nariz e sorriso
  if (tipo === 'barba') c([40, 30], [37, 56], [16, 64], [2, 42]); else c([31, 29], [24, 37], [9, 38]);
  c([6, 46], [9, 56]);
}
const NA_MESA = {
  computador: l => { l.reta([256, -186], [338, -186]); l.curva([348, -215], [366, -262]); l.curva([373, -268], [377, -260]); l.curva([360, -215], [347, -178]); },
  xicara: l => { l.reta([312, -178], [306, -214], [366, -214]); l.volta(() => { l.curva([368, -206], [388, -204], [386, -188], [362, -190]); }); l.reta([358, -178]); },
  livro: l => { l.reta([284, -178]); l.curva([300, -194], [324, -186]); l.volta(() => l.reta([324, -178])); l.curva([346, -194], [366, -178]); },
  nada: () => {},
};
const nas = (op, campo, lista) => { const v = op[campo] ?? lista[0]; if (!lista.includes(v)) throw new Error(`${campo} "${v}" não existe (${lista.join(', ')})`); return v; };
const PECAS = {
  /** Gente de perfil: à mesa, no chão ou em pé. */
  pessoa(l, op) {
    const pose = nas(op, 'pose', POSES), cab = nas(op, 'cabelo', CABELOS), { curva: c, reta: r } = l;
    if (pose === 'mesa') {
      const tem = nas(op, 'mesa', Object.keys(NA_MESA));
      r([52, 0]); c([58, -60], [62, -118]); c([54, -170], [40, -236]); c([43, -248], [52, -240]); c([64, -180], [74, -126]);
      l.vivo({ x: 100, y: -130, quanto: 1.6 }, () => { c([70, -150], [78, -200], [96, -244], [120, -281]); cabeca(l, 140, -315, cab); c([158, -252], [174, -232], [190, -211]); c([215, -207], [246, -207], [266, -200]); c([272, -194], [262, -189]); c([232, -189], [196, -186], [174, -190]); c([158, -208], [147, -226]); c([149, -190], [146, -160]); });
      c([180, -160], [222, -160], [244, -146]); c([246, -100], [240, -24]); c([262, -14], [281, -6], [279, 0]); r([210, 0]); c([209, -50], [211, -108]); r([170, -114], [66, -114], [168, -114], [173, 0]);
      r([410, 0], [410, -168], [232, -168]); c([227, -173], [232, -178]); r([256, -178]); NA_MESA[tem](l); r([438, -178], [410, -178], [410, 0], [450, 0]);
    } else if (pose === 'chao') {
      r([46, 0]); c([34, -24], [42, -78]);
      l.vivo({ x: 60, y: -90, quanto: 1.6 }, () => { c([54, -120], [74, -156], [92, -177]); cabeca(l, 112, -211, cab); c([132, -146], [150, -122], [168, -106]); c([190, -100], [214, -100], [226, -94]); });
      if ((op.mesa ?? 'computador') === 'computador') { r([226, -86], [286, -86]); c([298, -120], [314, -158]); c([320, -164], [325, -157]); c([308, -112], [297, -78]); } else { r([222, -88], [236, -118]); c([258, -128], [282, -112]); r([284, -84]); c([260, -96], [236, -86]); }
      r([200, -78]); c([170, -84], [146, -88]); c([128, -104], [118, -122]); c([120, -90], [116, -62]); c([160, -66], [220, -56], [256, -30], [246, -6], [214, 0]); c([170, -12], [120, -26]); c([80, -24], [76, -6], [96, 0]); r([330, 0]);
    } else {
      r([36, 0]); c([36, -10], [44, -20]); c([40, -80], [38, -140]);
      l.vivo({ x: 72, y: -140, quanto: 1.8 }, () => {
        c([42, -190], [54, -226], [66, -243]); cabeca(l, 86, -277, cab); c([108, -210], [122, -190], [134, -172]); c([150, -176], [166, -184]);
        if ((op.segura ?? 'folha') === 'folha') { r([158, -222], [204, -232], [216, -168], [170, -158], [166, -184]); c([170, -170], [158, -164]); }
        else if (op.segura === 'regador') { r([176, -196], [178, -160], [226, -160], [226, -186]); c([240, -190], [262, -212]); r([274, -204]); c([250, -170], [226, -166]); r([226, -196], [176, -196]); c([188, -220], [212, -218], [218, -196]); r([176, -196]); c([172, -176], [158, -164]); }
        else c([178, -186], [178, -172], [160, -164]);
        c([140, -154], [122, -152]); c([108, -168], [98, -184]); c([104, -160], [106, -138]); });
      c([108, -80], [102, -20]); c([118, -12], [130, -4], [126, 0]); r([82, 0]); c([80, -60], [74, -112]); c([68, -60], [66, -18]); c([78, -10], [84, 0]); r([170, 0]);
    }
  },
  /** Árvore com a copa em nuvem; cada fruto é um laço na borda dela. */
  arvore(l, { altura = 360, frutos = 0, cor = 'luz' }) {
    const R = altura * 0.33, cx = R + 24, cy = -altura + R, n = 9, q = (i, r) => { const a = (112 + i * 316 / n) * Math.PI / 180; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; };
    l.reta([cx - 26, 0]); l.curva([cx - 14, -altura * 0.12], [cx - 13, cy + R * 0.95]);
    l.vivo({ x: cx, y: 0, quanto: 1.5, ritmo: 0.3 }, () => { l.reta(q(0, R)); for (let i = 0; i < n; i++) { l.curva(q(i + 0.12, R * 1.17), q(i + 0.5, R * 1.3), q(i + 0.88, R * 1.17), q(i + 1, R)); if (i < frutos && i < n - 1) { const [x, y] = q(i + 1, R), [u, v] = q(i + 1, R - 17); l.cheio(cor, () => l.oval(u, v, 17, 17, { de: Math.atan2(y - v, x - u) * 180 / Math.PI })); } } l.reta([cx + 13, cy + R * 0.95]); });
    l.curva([cx + 14, -altura * 0.12], [cx + 26, 0]); l.reta([cx * 2, 0]);
  },
  /** Flor num talo, com duas folhas. petalas: 0 deixa só o broto. */
  flor(l, { altura = 170, petalas = 6, cor = 'luz' }) {
    const h = altura; l.reta([40, 0]);
    l.vivo({ quanto: 4 }, () => l.volta(() => {
      l.curva([44, -h * 0.25], [42, -h * 0.4]); l.curva([70, -h * 0.52], [88, -h * 0.5], [70, -h * 0.4], [42, -h * 0.4]); l.curva([39, -h * 0.5], [40, -h * 0.58]); l.curva([14, -h * 0.7], [-4, -h * 0.66], [12, -h * 0.57], [40, -h * 0.58]); l.curva([42, -h * 0.72], [40, -h * 0.84]);
      if (petalas) { const y = -h * 0.84 - 14; for (let i = 0; i < petalas; i++) { const a = Math.PI / 2 + i / petalas * TAU, b = a + TAU / petalas, m = (a + b) / 2, q = (r, g) => [40 + r * Math.cos(g), y + r * Math.sin(g)]; l.curva(q(42, m - 0.28), q(42, m + 0.28), q(14, b)); } l.cheio(cor, () => l.oval(40, y, 14)); }
      else l.cheio(cor, () => l.curva([24, -h * 0.94], [40, -h * 1.1], [56, -h * 0.94], [40, -h * 0.84]));
    })); l.reta([84, 0]);
  },
  casa(l, { largura = 230, altura = 180, chamine = true, cor = '' }) {
    const w = largura, h = altura, t = h * 0.62, telhado = () => { l.reta([-22, -h], [w * 0.5, -h - t]); if (chamine) { const f = u => -h - t + (u - 0.5) / 0.5 * t * w / (w + 44); l.reta([w * 0.68, f(0.68)], [w * 0.68, -h - t - 6], [w * 0.82, -h - t - 6], [w * 0.82, f(0.82)]); } l.reta([w + 22, -h], [0, -h]); };
    l.reta([20, 0]); l.em({ x: 20 }, () => { l.reta([0, -h]); if (cor) l.cheio(cor, telhado); else telhado(); l.reta([w, -h], [w, 0], [w * 0.8, 0], [w * 0.8, -h * 0.55], [w * 0.52, -h * 0.55], [w * 0.52, 0]); l.volta(() => { l.reta([w * 0.36, 0]); l.reta([w * 0.36, -h * 0.35]); l.reta([w * 0.36, -h * 0.68], [w * 0.13, -h * 0.68], [w * 0.13, -h * 0.35], [w * 0.36, -h * 0.35]); }); l.reta([w + 24, 0]); });
  },
  /** Barraca com toldo listrado. */
  loja(l, { cor = 'luz' }) {
    l.reta([20, 0], [20, -128], [4, -136], [30, -208], [264, -208], [290, -136]); const n = 6, a = 286 / n, b = 234 / n;
    for (let i = n; i > 0; i--) { const pinta = () => { l.reta([4 + i * a, -136], [30 + i * b, -208], [30 + (i - 1) * b, -208], [4 + (i - 1) * a, -136]); }; if (i % 2) l.cheio(cor, pinta); else { l.reta([4 + (i - 1) * a, -136]); } }
    for (let i = 0; i < n; i++) l.curva([4 + i * a + 8, -118], [4 + (i + 0.5) * a, -110], [4 + (i + 1) * a - 8, -118], [4 + (i + 1) * a, -136]);
    l.reta([274, -128], [274, 0], [236, 0], [236, -92], [184, -92], [184, 0]); l.volta(() => l.reta([160, 0], [160, -30], [44, -30], [44, -92], [160, -92], [160, -30])); l.reta([300, 0]);
  },
  gato(l) {
    l.reta([20, 0]); l.em({ x: 62 }, () => l.vivo({ modo: 'pula', quanto: 9, ritmo: 0.5 }, () => {
      const { curva: c, reta: r } = l; r([-34, 0]); c([-39, -14], [-42, -30], [-36, -42]); c([-52, -50], [-60, -70], [-50, -88], [-41, -80]); c([-50, -70], [-42, -56], [-28, -50]); c([-6, -47], [12, -52]); r([12, -78], [24, -68]); c([30, -70], [36, -68]); r([48, -78], [49, -56]); c([52, -46], [46, -36], [34, -32]);
      c([33, -16], [35, -6]); c([42, -4], [41, 0]); r([25, 0]); c([24, -10], [20, -20]); c([4, -16], [-12, -20]); c([-20, -12], [-20, -4]); c([-12, -3], [-12, 0]); r([41, 0]); })); l.reta([130, 0]);
  },
  /** Pote de vidro; `cheio` = quantas moedas (ou balas, ou grãos) lá dentro, até 9. */
  pote(l, { cheio = 6, cor = 'luz' }) {
    const { curva: c, reta: r } = l; r([34, 0]); for (let i = 0; i < Math.min(9, cheio); i++) { const x = 38 + i % 3 * 31 + (Math.floor(i / 3) % 2 ? 8 : 0), y = -12 - Math.floor(i / 3) * 21; r([x, y + 9.5]); l.cheio(cor, () => l.oval(x, y, 17, 9.5)); }
    r([104, 0]); c([124, -4], [130, -26], [130, -76]); c([128, -100], [118, -112], [118, -122]); r([124, -122], [124, -137], [18, -137], [18, -122], [118, -122]); r([24, -122]); c([24, -112], [12, -100], [12, -76]); c([12, -26], [18, -4], [40, 0]); r([150, 0]);
  },
  /** Caixote de feira com frutas em cima. */
  caixote(l, { largura = 190, frutas = 5, cor = 'luz' }) {
    const w = largura, h = 78, R = w / frutas / 2; l.reta([16, 0]); l.em({ x: 16 }, () => {
      l.reta([0, -h]); for (let i = 0; i < frutas; i++) l.cheio(cor, () => { const cx = R * (2 * i + 1); l.curva([cx - R * 0.8, -h - R * 0.9], [cx, -h - R * 1.55], [cx + R * 0.8, -h - R * 0.9], [cx + R, -h]); });
      l.reta([w, -h * 0.66], [0, -h * 0.66], [0, -h * 0.33], [w, -h * 0.33], [w, -h], [w, 0], [0, 0], [w + 18, 0]); });
  },
  /** Roda num suporte (roda-gigante, cata-vento, moinho): gira depois de pronta. */
  roda(l, { raio = 120, raios = 6, altura = raio + 60, luzes = true }) {
    const c = raio + (luzes ? 62 : 16), y = -Math.max(altura, c + 12); l.reta([c - 56, 0], [c, y]);
    l.vivo({ modo: 'gira' }, () => l.em({ x: c, y }, () => { for (let k = 0; k < raios; k++) { const a = k / raios * TAU - Math.PI / 2, b = a + TAU / raios, q = (r, g) => [r * Math.cos(g), r * Math.sin(g)]; if (!k) l.reta(q(raio, a)); else l.volta(() => l.reta([0, 0])); if (luzes) l.cheio('luz', () => { const u = q(raio + 24, a); l.oval(u[0], u[1], 24, 24, { de: a * 180 / Math.PI + 180 }); }); l.curva(...[1, 2, 3, 4].map(i => q(raio, a + (b - a) * i / 4))); } l.reta([0, 0]); }));
    l.reta([c + 56, 0], [c * 2, 0]);
  },
  /** Um coração preso por um fio, como balão. */
  coracao(l, { altura = 260, cor = 'luz' }) {
    const h = -altura; l.reta([50, 0]); l.vivo({ quanto: 5 }, () => l.volta(() => { l.curva([62, h * 0.3], [44, h * 0.6], [50, h + 84]); l.cheio(cor, () => l.curva([12, h + 52], [2, h + 18], [24, h], [46, h + 10], [50, h + 26], [54, h + 10], [76, h], [98, h + 18], [88, h + 52], [50, h + 84])); })); l.reta([100, 0]);
  },
  /** Morros com o sol nascendo atrás. */
  montanhas(l, { largura = 460, altura = 230, sol = true }) {
    const w = largura, h = altura; l.curva([w * 0.12, -h * 0.4], [w * 0.27, -h], [w * 0.36, -h * 0.78], [w * 0.46, -h * 0.42]);
    if (sol) l.cheio('luz', () => l.curva([w * 0.42, -h * 0.72], [w * 0.5, -h * 1.02], [w * 0.62, -h * 1.02], [w * 0.68, -h * 0.76], [w * 0.67, -h * 0.68]));
    if (sol) l.reta([w * 0.46, -h * 0.42]); l.curva([w * 0.56, -h * 0.55], [w * 0.67, -h * 0.68], [w * 0.75, -h * 0.72], [w * 0.88, -h * 0.36], [w, 0]);
  },
  /** O cabo sobe, passa por cima do que já foi desenhado e volta: deixa uma lâmpada acesa `atras` unidades para a esquerda. */
  luminaria(l, { altura = 470, atras = 190, tamanho = 1 }) { l.fio(() => l.volta(() => { l.curva([24, -altura * 0.45], [4, -altura * 0.86], [-atras * 0.45, -altura], [-atras, -altura]); l.reta([-atras, -altura + 30]); l.lampada(tamanho); })); },
};
/** O nome de cada peça pronta (o contrato e os testes usam esta lista). */
export const NOMES_DAS_PECAS = [...Object.keys(PECAS), 'chao'];

// ——— o papel: o lugar de cada cena, a linha que as une e o plano aberto do fim ———
const caixaDe = P => P.reduce((c, p) => [Math.min(c[0], p.x), Math.min(c[1], p.y), Math.max(c[2], p.x), Math.max(c[3], p.y)], [Infinity, Infinity, -Infinity, -Infinity]);
export const LETRA = 84;
/** Em quantas linhas a frase deve caber embaixo da cena (a conta certa é do palco; aqui é só a reserva de espaço). */
const linhasDe = (s, larg) => (s ? Math.min(3, Math.ceil(String(s).length * LETRA * 0.4 / larg)) : 0);
/** Junta as cenas num traço só, em tantas colunas quantas deixarem o desenho maior no quadro do fim. */
export function montaPapel(cenas, { largura, altura, fecho = '' }) {
  const S = cenas.map(c => { const l = novaCaneta(); c.desenho(l); const b = caixaDe(l.P); return { l, b, w: Math.max(520, b[2] - b[0]), texto: c.texto || '' }; }), folga = 170, W = Math.max(...S.map(s => s.w)), n = S.length;
  const arruma = (col, entreCol, entreLin) => {
    const lin = []; for (let i = 0; i < n; i += col) lin.push(S.slice(i, i + col)); let y = 0; const lugares = [];
    lin.forEach((f, j) => { const sobe = Math.max(...f.map(s => -s.b[1])), desce = Math.max(...f.map(s => Math.max(0, s.b[3]) + (s.texto ? 60 + linhasDe(s.texto, s.w) * LETRA * 1.02 : 30))), base = y + sobe, x0 = ((col - f.length) * (W + entreCol)) / 2; f.forEach((s, i) => lugares.push({ x: x0 + i * (W + entreCol) + (W - (s.b[2] - s.b[0])) / 2 - s.b[0], y: base, meio: x0 + i * (W + entreCol) + W / 2, fila: j, baixo: base + desce, topo: base - sobe })); y = base + desce + entreLin; });
    return { lugares, w: col * W + (col - 1) * entreCol, h: y - entreLin, lin: lin.length };
  };
  const pad = 0.075, faixa = fecho ? 0.15 : 0, cabe = r => Math.min(largura * (1 - 2 * pad) / r.w, altura * (1 - 2 * pad - faixa) / r.h);
  let col = 1, melhor = 0; for (let c = 1; c <= n; c++) { const z = cabe(arruma(c, folga, folga)); if (z > melhor * 1.001) { melhor = z; col = c; } }
  // o espaço que sobra no quadro vira respiro entre as cenas
  let r = arruma(col, folga, folga); const z = cabe(r), sobraH = altura * (1 - 2 * pad - faixa) / z - r.h, sobraL = largura * (1 - 2 * pad) / z - r.w; r = arruma(col, folga + (col > 1 ? limita(sobraL / (col - 1), 0, 380) : 0), folga + (r.lin > 1 ? limita(sobraH / (r.lin - 1), 0, 800) : 0));
  const P = [], cs = [], cheios = [], vivos = [], lampadas = [];
  // a linha já vem de fora do quadro
  const une = (pts, custo) => { const c = novaCaneta(); c.P[0] = { ...P.at(-1) }; c.fio(() => c.curva(...pts)); for (const p of c.P.slice(1)) P.push({ ...p, custo }); };
  const p0 = r.lugares[0]; P.push({ x: p0.x - largura / z, y: p0.y, fio: 1, custo: 0 }); { const x = p0.x; while (P.at(-1).x < x - PASSO) P.push({ x: P.at(-1).x + PASSO, y: p0.y, fio: 1, custo: 0 }); }
  S.forEach((s, i) => { const L = r.lugares[i];
    if (i) { const a = P.at(-1), A = r.lugares[i - 1], ini = [L.x + s.l.P[0].x, L.y + s.l.P[0].y];
      if (A.fila === L.fila) { const d = ini[0] - a.x, h = Math.min(70, d * 0.35); une([[a.x + d * 0.3, a.y - h * 0.3], [a.x + d * 0.56, a.y - h], [a.x + d * 0.47, a.y - h * 1.7], [a.x + d * 0.4, a.y - h], [a.x + d * 0.68, a.y - h * 0.2], ini], 0.5); }
      else { const y = A.baixo + (L.topo - A.baixo) * 0.5, dir = a.x + 90, esq = Math.min(ini[0] - 70, L.meio - W / 2), k = Math.min(90, (y - a.y) * 0.4), v = Math.min(90, (ini[1] - y) * 0.3), m = (dir + esq) / 2; une([[dir, a.y + k * 0.5], [dir + 10, y - k * 0.8], [dir - 60, y - 6], [m + 80, y + 14], [m - 80, y - 14], [esq + 60, y + 6], [esq, y + v], [esq - 6, ini[1] - v], [esq + 30, ini[1] - 8], ini], 0.4); } }
    const a = P.length - 1, soma = q => ({ ...q, a: q.a + a, b: q.b + a }); for (const p of s.l.P.slice(1)) P.push({ ...p, x: p.x + L.x, y: p.y + L.y });
    cheios.push(...s.l.cheios.map(soma)); lampadas.push(...s.l.lampadas.map(soma)); vivos.push(...s.l.vivos.map(v => ({ ...soma(v), x: v.x + L.x, y: v.y + L.y })));
    const topo = L.y + s.b[1], baixo = L.y + Math.max(0, s.b[3]); cs.push({ a, b: P.length - 1, x: L.meio, w: W, y0: topo, y1: s.texto ? baixo + 60 + linhasDe(s.texto, s.w) * LETRA * 1.02 : baixo + 30, base: baixo, larg: s.w, texto: s.texto, linhas: linhasDe(s.texto, s.w) }); });
  // o quadro do fim mede o traço de verdade, com as curvas de quem liga uma cena na outra
  let e = Infinity, d = 0; for (let i = cs[0].a; i < P.length; i++) { e = Math.min(e, P[i].x); d = Math.max(d, P[i].x); } for (const c of cs) { e = Math.min(e, c.x - c.larg / 2); d = Math.max(d, c.x + c.larg / 2); }
  const zf = cabe({ w: d - e, h: r.h }), quadro = { x: (e + d) / 2, y: r.h / 2 + faixa * altura / zf / 2, z: zf };
  // mão firme: arredonda de leve os cantos e dá uma respiração mínima ao traço; a passagem de cabo para desenho é gradual
  const g = [0.06, 0.24, 0.4, 0.24, 0.06], q = P.map(p => [p.x, p.y]); for (let v = 0; v < 2; v++) { const c = q.map(p => p.slice()); for (let i = 2; i < q.length - 2; i++) for (const k of [0, 1]) q[i][k] = g.reduce((s, w, j) => s + w * c[i + j - 2][k], 0); }
  const onda = v => Math.sin(v * 0.031) * 0.6 + Math.sin(v * 0.013 + 2) * 0.4; P.forEach((p, i) => { p.x = q[i][0] + 0.8 * onda(q[i][1] + 40); p.y = q[i][1] + 0.8 * onda(q[i][0] * 1.1); });
  const f = P.map(p => p.fio); P.forEach((p, i) => { let s = 0; for (let j = -9; j <= 9; j++) s += f[limita(i + j, 0, f.length - 1)]; p.fio = s / 19; });
  return { P, cenas: cs, cheios, vivos, lampadas, quadro, colunas: col, fecho: fecho ? { y: r.h + (faixa * altura / zf) * 0.62, larg: largura * 0.84 / zf, px: Math.min(largura, altura) * 0.1 / zf } : null };
}

// ——— o tempo da caneta ———
/** Quando cada cena começa e termina de ser desenhada, e quando o papel inteiro aparece (`abre`). */
export function temposDe(D, papel, pesos = []) {
  const { P, cenas } = papel, custo = new Float64Array(P.length); for (let i = 1; i < P.length; i++) custo[i] = custo[i - 1] + P[i].custo;
  const abre = D - limita(D * 0.24, 1.4, 4.5), C = cenas.map(c => custo[c.b] - custo[c.a]), M = C.reduce((a, b) => a + b, 0) / C.length, PAUSA = 0.42, IDA = 0.3, w = C.map((c, i) => (pesos[i] || 1) * Math.sqrt(c / M)), k = abre / (w.reduce((a, b) => a + b, 0) + PAUSA * w.length + IDA * (w.length - 1));
  let t = 0; const marcos = cenas.map((c, i) => { const de = t, ate = de + w[i] * k; t = ate + (PAUSA + IDA) * k; return { de, ate, sai: ate + PAUSA * k }; });
  return { abre, marcos, custo };
}
/** Em que ponto do traço a caneta está no instante t (número quebrado: entre dois pontos). */
export function pontaEm(t, papel, T) {
  const { cenas } = papel, c = T.custo, acha = v => { let a = 0, b = c.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (c[m] <= v) a = m; else b = m; } return a + (c[b] > c[a] ? limita((v - c[a]) / (c[b] - c[a])) : 0); }, macio = u => mistura(u, u * u * (3 - 2 * u), 0.55);
  for (let i = cenas.length - 1; i >= 0; i--) { const m = T.marcos[i], s = cenas[i]; if (t < m.de && i) continue;
    if (t <= m.ate) { const u = limita((t - m.de) / (m.ate - m.de)), v = i ? macio(u) : 0.1 + 0.9 * mistura(u, 1 - (1 - u) ** 2, 0.4); return Math.min(s.b, acha(mistura(c[s.a], c[s.b], v))); }   // a primeira cena já abre com um risco no papel
    if (i === cenas.length - 1 || t < m.sai) return s.b;
    return Math.min(cenas[i + 1].a, acha(mistura(c[s.b], c[cenas[i + 1].a], macio(limita((t - m.sai) / (T.marcos[i + 1].de - m.sai)))))); }
  return 0;
}
/** A câmera: segue a ponta de perto, mostra cada cena inteira quando ela termina e abre no fim. Devolve t → [x, y, zoom]. */
export function cameraDe(papel, T, { largura, altura, duracao }) {
  const { P, cenas, quadro } = papel, Q = 30, n = Math.ceil(duracao * Q) + 1, bruta = [], ponta = [];
  const cena = cenas.map(c => { const h = c.y1 - c.y0, z = Math.min(largura * 0.86 / c.larg, altura * 0.8 / h, Math.min(largura, altura) / 560); return [c.x, (c.y0 + c.y1) / 2, Math.max(z, quadro.z)]; });
  for (let k = 0; k < n; k++) { const t = k / Q, p = P[Math.round(pontaEm(t, papel, T))]; ponta.push([p.x, p.y]); if (t >= T.abre) { bruta.push([quadro.x, quadro.y, Math.log(quadro.z)]); continue; }
    let i = cenas.length - 1; while (i && t < T.marcos[i].de) i--; const m = T.marcos[i], c = cena[i], d = m.ate - m.de;
    if (t < m.sai) { const perto = 1 - vai(t, m.de + d * 0.35, m.de + d * 0.72); bruta.push([mistura(c[0], p.x, 0.6 * perto), mistura(c[1], p.y, 0.55 * perto), Math.log(c[2] * (1 + 0.38 * perto))]); }
    else { const b = cena[i + 1]; const s = vai(t, m.sai, mistura(m.sai, T.marcos[i + 1].de, 0.6)); bruta.push([mistura(c[0], p.x, s), mistura(c[1], p.y, s), Math.log(Math.min(c[2], b[2]) * (1 - 0.22 * s))]); } }
  const macia = (v, raio) => { const w = Array.from({ length: 2 * raio + 1 }, (_, j) => Math.exp(-(((j - raio) / raio) ** 2) * 3)); return v.map((_, k) => { let s = 0; const o = [0, 0, 0]; for (let j = -raio; j <= raio; j++) { const q = v[limita(k + j, 0, v.length - 1)], h = w[j + raio]; s += h; for (const e of [0, 1, 2]) o[e] += q[e] * h; } return o.map(x => x / s); }); };
  let C = macia(bruta, Math.max(6, Math.round(Math.min(0.5, duracao * 0.04) * Q)));
  // a ponta nunca foge do quadro: onde fugiria, a câmera chega mais perto dela e a correção é alisada de novo
  for (let v = 0; v < 6; v++) { let mexeu = false; C = C.map((c, k) => { const z = Math.exp(c[2]), mx = largura * 0.38 / z, my = altura * 0.4 / z, [px, py] = ponta[k], x = limita(c[0], px - mx, px + mx), y = limita(c[1], py - my, py + my); if (k / Q < T.abre && (x !== c[0] || y !== c[1])) { mexeu = true; return [x, y, c[2]]; } return c; }); if (!mexeu) break; C = macia(C, 4); }
  return t => { const k = limita(t * Q, 0, n - 1), i = Math.min(n - 2, Math.floor(k)), [a, b] = [C[i], C[i + 1]]; return [mistura(a[0], b[0], k - i), mistura(a[1], b[1], k - i), Math.exp(mistura(a[2], b[2], k - i))]; };
}
/** O instante em que a caneta passa por cada ponto da lista (para acender, pintar e dar vida na hora certa). */
export function quandoPassa(indices, papel, T, D) { const Q = 60, sai = indices.map(() => D + 1), pend = new Set(indices.keys()); for (let k = 0; k <= D * Q && pend.size; k++) { const p = pontaEm(k / Q, papel, T); for (const j of pend) if (p >= indices[j] - 0.5) { sai[j] = k / Q; pend.delete(j); } } return sai; }
/** O lugar de um ponto de trecho vivo no instante t, `desde` que ele ficou pronto. */
export function mexe(x, y, v, u, t, desde) {
  const s = t - desde; if (s <= 0) return [x, y]; const entra = vai(s, 0, 0.7), ponta = vai(u, 0, 0.1) * vai(1 - u, 0, 0.1), roda = a => { const c = Math.cos(a), e = Math.sin(a), dx = x - v.x, dy = y - v.y; return [v.x + dx * c - dy * e, v.y + dx * e + dy * c]; }, onda = Math.sin(s * v.ritmo * TAU + v.fase) - Math.sin(v.fase) * (1 - entra);
  if (v.modo === 'gira') return roda(TAU * v.ritmo * v.quanto * (s < 1 ? s * s / 2 : s - 0.5));
  if (v.modo === 'balanca') return roda(v.quanto * Math.PI / 180 * onda * entra * ponta);
  if (v.modo === 'pula') { const f = (s * v.ritmo) % 1, h = f < 0.4 ? Math.sin(Math.PI * f / 0.4) : 0; return [x, y - v.quanto * h * limita((v.y - y) / 16)]; }
  const k = 1 + v.quanto * onda * entra * ponta; return [v.x + (x - v.x) * k, v.y + (y - v.y) * k];
}

// ——— o que a cena tem de trazer ———
export function errosDaCena(f) {
  if (!f || typeof f !== 'object') return ['criar(ctx) precisa devolver { cenas, … }'];
  const sai = [], txt = v => typeof v === 'string' && v.trim(); if (!Array.isArray(f.cenas) || !f.cenas.length || f.cenas.length > 8) return ['cenas: de 1 a 8, na ordem em que a linha passa'];
  f.cenas.forEach((c, i) => { const q = `cenas[${i}]`; if (typeof c?.desenho !== 'function') return sai.push(`${q}.desenho precisa ser uma função (l)`); if (c.texto && (!txt(c.texto) || c.texto.length > 48)) sai.push(`${q}.texto: até 48 letras`);
    let l; try { l = novaCaneta(); c.desenho(l); } catch (e) { return sai.push(`${q}.desenho deu erro: ${e.message}`); }
    if (l.P.some(p => !Number.isFinite(p.x) || !Number.isFinite(p.y))) return sai.push(`${q}: um ponto do traço não é número`); const b = caixaDe(l.P); if (l.P.length < 60) sai.push(`${q}: quase nada foi desenhado`); if (b[2] - b[0] > 1500 || b[3] - b[1] > 1100) sai.push(`${q}: ${Math.round(b[2] - b[0])} × ${Math.round(b[3] - b[1])} é grande demais (até 1500 × 1100): reparta em duas cenas`);
    for (const h of l.cheios) if (h.cor !== 'luz' && !/^#[0-9a-f]{6}$/i.test(h.cor)) sai.push(`${q}: cor "${h.cor}": use 'luz' ou #rrggbb`); });
  if (f.acende !== undefined && f.acende !== false && !(Number.isInteger(f.acende) && f.acende >= 0 && f.acende < f.cenas.length)) sai.push(`acende: o número da cena em que a luz chega (0 a ${f.cenas.length - 1}), ou false`);
  if (f.fecho && (!txt(f.fecho) || f.fecho.length > 40)) sai.push('fecho: até 40 letras'); for (const [k, c] of Object.entries(f.cores || {})) if (!/^#[0-9a-f]{6}$/i.test(c)) sai.push(`cores.${k}: use #rrggbb`);
  return sai;
}
export { limita, mistura, suave, acaso, vai };
