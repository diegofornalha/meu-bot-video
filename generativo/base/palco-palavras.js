// O palco do motor Palavras e cartões: as palavras entram no tempo da fala, com desfoque, e um cartão ilustra cada frase, num fundo
// escuro pontilhado com um clarão que muda de cor. Contrato da cena em generativo/CONTRATO-PALAVRAS.md.
import { L, A, D, tela, abrir, exige } from './palco2d.js';
import { CORES, SANS, SERIFA, CARTAO, CARTOES, monta, emLinhas, ferramentas, cor, sai, macio, limita, mistura, errosDaCena } from './palavras.js';

const g = tela.getContext('2d'), U = Math.min(L, A) / 1080, W = L / U, H = A / U, MODO = L > A ? 'h' : A > L ? 'v' : 'q';
// a área do título (meio x, meio y, largura, altura), a do cartão (meio x, meio y, escala) e o tamanho das letras (comum, forte)
const { TITULO, LUGAR, LETRA } = { v: { TITULO: [540, 440, 950, 470], LUGAR: [540, 1060, 1], LETRA: [84, 146] }, h: { TITULO: [480, 520, 800, 660], LUGAR: [1400, 540, 1], LETRA: [84, 142] }, q: { TITULO: [540, 236, 980, 330], LUGAR: [540, 722, 0.88], LETRA: [68, 114] } }[MODO];

abrir(async f => {
  exige(errosDaCena(f, D));
  const C = { ...CORES, ...(f.cores || {}) }, falas = monta(f.falas, D), d = ferramentas(g, C), avisos = [], viva = q => C[q] || q;
  // cada título tem o tamanho em que cabe na área dele, calculado uma vez
  for (const q of falas.flatMap(x => x.titulos)) { let k = 1; for (;; k -= 0.04) { const fonte = p => (p.forte ? `italic 700 ${LETRA[1] * k}px ${SERIFA}` : `600 ${LETRA[0] * k}px ${SANS}`), esp = 23 * k, mede = p => { g.font = fonte(p); return g.measureText(p.s).width; }, ls = emLinhas(q.palavras, TITULO[2], mede, esp).map(l => { const ws = l.map(mede); return { l, ws, w: ws.reduce((a, b) => a + b, 0) + esp * (l.length - 1), h: (l[0].forte ? LETRA[1] * 1.04 : LETRA[0] * 1.24) * k, forte: l[0].forte }; }); q.linhas = ls; q.fonte = fonte; q.esp = esp; q.alto = ls.reduce((s, l) => s + l.h, 0); if ((q.alto <= TITULO[3] && ls.every(l => l.w <= TITULO[2])) || k < 0.36) break; } if (k < 0.6) avisos.push(`"${q.palavras.map(p => p.s).join(' ')}" ficou miúdo: encurte ou reparta com |`); }
  // o cartão de cada fala; fala sem cartão continua com o anterior
  const cartoes = []; falas.forEach((x, i) => { if (x.cartao === undefined) cartoes.at(-1).ate = x.ate; else cartoes.push({ q: x.cartao, de: i ? x.de - 0.12 : -0.35, ate: x.ate, viva: x.cor }); });
  if (D / cartoes.length < 1.6) avisos.push('os cartões trocam depressa demais: conte uns 2,5 s para cada um');

  function titulo(t) {
    const q = falas.flatMap(x => x.titulos.map(y => ({ y, k: x.cor }))).find(({ y }) => t >= y.de && t < y.ate); if (!q) return; const some = limita((q.y.ate - t) / 0.1), primeiro = q.y.de < 0; let y = TITULO[1] - q.y.alto / 2;
    for (const l of q.y.linhas) { let x = TITULO[0] - l.w / 2; const base = y + l.h * (l.forte ? 0.78 : 0.77); y += l.h; l.l.forEach((p, i) => { const e = sai((t - p.t + (primeiro ? 0.3 : 0.07)) / 0.26); if (e > 0) { g.save(); g.globalAlpha = e * some; if (e < 0.97) g.filter = `blur(${((1 - e) * 14 * U).toFixed(1)}px)`; g.font = q.y.fonte(p); g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillStyle = p.forte ? viva(q.k) : C.branco; g.fillText(p.s, x, base + (1 - e) * 34); g.restore(); } x += l.ws[i] + q.y.esp; }); }
  }
  return t => {
    g.setTransform(U, 0, 0, U, 0, 0); g.globalAlpha = 1; g.filter = 'none'; g.fillStyle = C.fundo; g.fillRect(0, 0, W, H); g.fillStyle = C.ponto; for (let y = 30; y < H; y += 54) for (let x = 27; x < W; x += 54) g.fillRect(x, y, 3, 3);
    let i = falas.length - 1; while (i && t < falas[i].de) i--; const k = i ? cor(viva(falas[i - 1].cor), viva(falas[i].cor), macio((t - falas[i].de) / 0.45)) : viva(falas[0].cor);
    g.save(); g.translate(W / 2, H + 10); g.scale(MODO === 'h' ? 2.1 : 1.25, MODO === 'v' ? 0.8 : 0.62); d.clarao(0, 0, 560, k, 0.5 + 0.06 * Math.sin(t * 2.2)); g.restore();
    let j = cartoes.length - 1; while (j && t < cartoes[j].de) j--; const c = cartoes[j], fim = cartoes[j + 1]?.de ?? D + 9, s = limita((t - fim + 0.14) / 0.14), e = sai((t - c.de) / 0.3);
    if (c.q) { const z = LUGAR[2] * (mistura(0.94, 1, e) - 0.04 * s); g.save(); g.globalAlpha = e * (1 - s); g.translate(LUGAR[0], LUGAR[1] + (1 - e) * 60 - 40 * s); g.scale(z, z); g.translate(-CARTAO[0] / 2, -CARTAO[1] / 2); const passou = t - c.de, dura = Math.min(fim, D) - c.de; if (typeof c.q === 'function') c.q(d, passou, dura); else CARTOES[c.q.tipo](d, c.q, passou, c.viva, dura); g.restore(); }
    titulo(t); return { camadas: 1, avisos };
  };
});
