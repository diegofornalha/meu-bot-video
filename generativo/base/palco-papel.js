// O palco do motor Teatro de papel: a caixa de luz com as molduras furadas, a rua em volta, a janela por onde a câmera sai e volta
// numa tomada só, a luz, o grão e as tiras de texto. Contrato da cena em generativo/CONTRATO-PAPEL.md.
import { L, A, D, tela, novaTela, linhas, abrir, exige } from './palco2d.js';
import { CORES, medidas, foraEm, cameraEm, kit, tecido, clarao, cor, alfa, liso, reto, disco, caixa, junta, telhas, vai, mola, pose, centroDaLuz, avisos, errosDaCena, limita, mistura, sorte, TAU } from './papel.js';

const g = tela.getContext('2d'), M = medidas(L, A), { U, W, H } = M, [telaSala, gs] = novaTela(L, A), [telaLuz, gl] = novaTela(L / 2, A / 2), LETRAS = '"Avenir Next", "Helvetica Neue", Arial, sans-serif';

abrir(async f => {
  exige(errosDaCena(f, D));
  const C = { ...CORES, ...(f.cores || {}) }, claroDe = (q, t, padrao) => limita(typeof q?.claro === 'function' ? q.claro(t) : q?.claro ?? padrao);
  // quanto a câmera chega perto dentro da sala: [segundo, zoom, x, y]
  const PERTO = f.sala.perto || [[0, 1, 0, 0]], perto = t => { let i = 0; while (i < PERTO.length - 1 && t >= PERTO[i + 1][0]) i++; const a = PERTO[i], b = PERTO[i + 1] || a, u = b === a ? 0 : vai(t, a[0], b[0]); return [1, 2, 3].map(k => mistura(a[k] ?? 0, b[k] ?? 0, u)); };
  /** Multiplica o papel pela luz: o escuro do lugar mais os focos. */
  function ilumina(c, ambiente, focos) { gl.setTransform(1, 0, 0, 1, 0, 0); gl.globalCompositeOperation = 'source-over'; gl.fillStyle = ambiente; gl.fillRect(0, 0, telaLuz.width, telaLuz.height); gl.scale(0.5, 0.5); for (const [x, y, r, k, a] of focos) clarao(gl, x, y, r, k, a, 'lighter'); c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'multiply'; c.imageSmoothingQuality = 'high'; c.drawImage(telaLuz, 0, 0, L, A); c.restore(); }
  // o ensaio: a cena roda uma vez num quadro de um pixel, sem cortar folha nenhuma, só para saber onde estão os focos
  const [, gx] = novaTela(1, 1), kitCom = (c, t, onde, padrao, faz) => { gx.setTransform(c.getTransform()); const e = kit(gx, t, M, onde, { C }); gx.save(); faz(e); gx.restore(); return kit(c, t, M, onde, { res: (onde === 'rua' ? 2 : 1.25) * U, C, luz: centroDaLuz(e.focos, padrao) }); };

  function molduras(p) {   // folhas furadas, da mais clara (fundo) à mais escura (frente)
    const { esq: e, dir: d, topo: o, base: b } = p.vista, w = d - e, h = b - o, kx = Math.min(2.1, w / 1080 * 1.12), ky = h / 1920 * 1.15 + 0.1; p.folha('fundo', () => reto([[e - 20, o - 20], [d + 20, o - 20], [d + 20, b + 20], [e - 20, b + 20]]), 'fundo', { alto: 0, borda: 0, vivo: 0, res: U, pinta: q => { for (let i = 0; i < 70; i++) { q.fillStyle = i % 5 ? 'rgba(255,255,255,.18)' : 'rgba(255,255,255,.5)'; q.beginPath(); q.arc(e + sorte(i) * w, o + sorte(i + 70) * -o, 4 + 9 * sorte(i + 4), 0, TAU); q.fill(); } } });
    [250, 180, 112, 52].forEach((x, i) => p.folha('moldura' + i, () => { const n = W > H ? 46 : 34, furo = liso(Array.from({ length: n }, (_, j) => { const a = j / n * TAU, s = v => Math.sign(v) * Math.sqrt(Math.abs(v)), k = (sorte(j * 3 + i * 50) - 0.5) * 46 + (j % 2 ? 24 : -18); return [s(Math.cos(a)) * (w / 2 - x * kx + k), o + h * 0.43 + s(Math.sin(a)) * (h * 0.443 - x * ky + k)]; })); return junta(reto([[e - 60, o - 60], [d + 60, o - 60], [d + 60, b + 60], [e - 60, b + 60]]), furo); }, cor(C.molduras, C.fundo, 0.75 - i * 0.25), { alto: 22, vivo: 0, sombra: 0.6, macio: 26, res: U }));
  }
  function sala(c, t, K) {   // K: a câmera, em pixels: { a, e, f }
    const [z, x, y] = perto(t), s = M.sala.s * U * z, px = L / 2 - x * s, py = M.sala.y * U - y * s - (z - 1) * (M.sala.y - H * 0.5) * U; c.setTransform(K.a * s, 0, 0, K.a * s, K.e + px * K.a, K.f + py * K.a);
    const faz = p => f.sala.desenho(p, t), p = kitCom(c, t, 'sala', { x: K.e + L / 2 * K.a, y: K.f + A / 2 * K.a }, faz); molduras(p); faz(p);
    const claro = claroDe(f.sala, t, 0.6); ilumina(c, cor('#34306e', '#b4acd8', claro), p.focos); p.fim();
    for (let i = 0; i < 26; i++) { const w = p.vista.dir * 2 + 120, h = -p.vista.topo + 100, a = (sorte(i + 0.1) * w + t * 14 * (0.5 + sorte(i))) % w - w / 2, b = p.vista.topo + (((sorte(i + 0.2) * h - t * 26 * (0.4 + sorte(i + 3))) % h) + h) % h; c.fillStyle = alfa('#ffe6a0', (0.25 + 0.35 * claro) * (0.5 + 0.5 * Math.sin(t * 2 + i))); c.beginPath(); c.arc(a, b, 2 + 4 * sorte(i + 8), 0, TAU); c.fill(); }
  }
  const morro = (p, n, k, y, a, per) => p.folha('morro' + n, () => { const { esq: e, dir: d, base: b } = p.vista, q = [[e - 80, b + 80]]; for (let x = e - 80; x <= d + 80; x += 14) q.push([x, y + a * Math.sin(x / per + n * 1.7) + a * 0.4 * Math.sin(x / per * 2.3 + n)]); q.push([d + 80, b + 80]); return reto(q); }, k, { alto: 15, vivo: 0, macio: 22, res: U });
  const ceuDe = u => cor(C.ceu, '#ffffff', u), verdes = ['#4a6cb4', '#3e8e94', '#2f7a6a', '#245c5e'].map((k, i) => f.rua?.morros?.[i] || k);
  function rua(c, t, K) {
    const s = M.rua.s * U; c.setTransform(K.a * s, 0, 0, K.a * s, K.e + L / 2 * K.a, K.f + M.rua.y * U * K.a); const focoMeu = p => p.foco(0, M.janela, M.vidro.w * 2.1, '#ffc27a', 0.6), p = kitCom(c, t, 'rua', null, p => { focoMeu(p); f.rua.fundo?.(p, t); f.rua.frente?.(p, t); }), { esq: e, dir: d, topo: o, base: b } = p.vista, alt = -o, P = pose(t);
    p.folha('ceu', () => reto([[e - 60, o - 60], [d + 60, o - 60], [d + 60, b + 60], [e - 60, b + 60]]), 'ceu', { alto: 0, borda: 0, vivo: 0, res: U }); [0.12, 0.2].forEach((u, i) => p.folha('halo' + i, () => disco(Math.min(alt * 0.52, d * 1.28) * [1, 0.74][i], undefined, 16), ceuDe(u), { y: o * 0.58, giro: t * 0.6 * (i ? 1 : -1), alto: 16, macio: 24, res: U }));
    if (f.rua.lua !== false) p.folha('lua', () => disco(62), '#f6efd8', { x: d * 0.7, y: o * 0.84, alto: 10, pinta: q => { q.fillStyle = '#e4d8bc'; for (const [x, y, r] of [[-16, -10, 13], [22, 20, 9]]) { q.beginPath(); q.arc(x, y, r, 0, TAU); q.fill(); } } });
    for (const [x, y, k, v] of [[-0.72, 0.8, 1, 9], [0.72, 0.68, 0.8, -7], [-0.36, 0.92, 0.7, 6]]) p.nuvem({ x: d * x + v * P, y: o * y, escala: k });
    morro(p, 1, verdes[0], -alt * 0.33, 46, 190); for (let x = e + 60, i = 0; x < d; x += 128, i++) { const y = -alt * 0.33 + 46 * Math.sin(x / 190 + 1.7) + 18 * Math.sin(x / 190 * 2.3 + 1) - 20; p.folha('mini', () => reto([[-22, 34], [-22, -12], [0, -34], [22, -12], [22, 34]]), ['#c96a8e', '#6cb6c8', '#e8a45c'][i % 3], { x, y, alto: 6, vivo: 0, pinta: i % 3 === 1 ? null : q => { q.fillStyle = '#fff3a8'; q.fillRect(-6, -4, 12, 15); } }); if (i % 3 !== 1) p.foco(x, y + 4, 60, '#ffe08a', 0.7); }
    morro(p, 2, verdes[1], -alt * 0.16, 34, 240); f.rua.fundo?.(p, t);
    // a casa da sala: o vidro da janela tem a forma do quadro
    const v = M.vidro, y = M.janela, lw = v.w / 2 + 58, lt = y - v.h / 2 - 46; p.folha('minha', () => caixa(-lw, lt, lw * 2, 24 - lt, 6), 'casa', { alto: 16, vivo: 0 }); p.folha('meu-telhado', () => reto([[-lw - 44, lt + 24], [0, lt - Math.min(170, lw * 0.75)], [lw + 44, lt + 22]]), 'telhado', { alto: 14, vivo: 0, pinta: telhas(-Math.ceil(lw / 40) * 40 - 60, lt - 165, 30) });
    morro(p, 3, verdes[2], 14, 20, 210); f.rua.frente?.(p, t); morro(p, 4, verdes[3], b * 0.72, 16, 170);
    focoMeu(p); if (f.rua.lua !== false) p.foco(d * 0.7, o * 0.84, 330, '#c8d0ff', 0.4); ilumina(c, cor('#4c4890', '#b0aad8', claroDe(f.rua, t, 0.5)), p.focos);
    for (let i = 0; i < 46; i++) { const x = mistura(e, d, sorte(i + 0.4)), h = o * (0.45 + 0.55 * sorte(i + 0.9)); if (Math.hypot(x - d * 0.7, h - o * 0.84) < 90) continue; c.fillStyle = alfa('#fff4cc', 0.3 + 0.5 * Math.sin(t * 1.6 + i * 2) ** 2); c.beginPath(); for (let k = 0; k < 8; k++) { const q = k / 8 * TAU, r = (k % 2 ? 2.5 : 8) * (0.6 + sorte(i)); c.lineTo(x + Math.cos(q) * r, h + Math.sin(q) * r); } c.fill(); }
    p.fim();
  }
  const VIDRO = caixa(-M.vidro.w / 2, M.janela - M.vidro.h / 2, M.vidro.w, M.vidro.h, 8), AVISOS = [], TEXTOS = (f.textos || []).map(([de, ate, s]) => { let px = H > W ? 64 : 54; for (;; px -= 2) { g.font = `800 ${px}px ${LETRAS}`; const ls = linhas(g, s, W * 0.8); if (ls.length <= (H > W ? 2 : 1) || px <= 40) { const w = Math.max(...ls.map(l => g.measureText(l).width)); if (px < 46) AVISOS.push(`"${s}" é comprida para a tira: encurte`); return { de, ate, ls, px, w }; } } });
  function tiras(t) {
    for (const [i, x] of TEXTOS.entries()) { if (t < x.de || t >= x.ate) continue; const P = pose(t), u = mola(P - x.de + 0.06, 2, 0.8) * (1 - vai(t, x.ate - 0.22, x.ate)), h = x.ls.length * x.px * 1.16 + (H > W ? 52 : 44), y = H > W ? H * 0.87 : H - h / 2 - 24, giro = (sorte(i + 2) - 0.5) * 2.4 + 0.25 * Math.sin(Math.floor(t * 6) * 5);
      g.setTransform(U, 0, 0, U, 0, 0); const p = kit(g, t, M, 'sala', { res: U, luz: { x: L / 2, y: 0 }, C }); p.em({ x: W / 2, y: mistura(H + h, y, u), giro }, () => { p.folha('tira' + i, () => caixa(-x.w / 2 - 46, -h / 2, x.w + 92, h, 10), 'texto', { alto: 14 }); g.font = `800 ${x.px}px ${LETRAS}`; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillStyle = '#3a1c48'; x.ls.forEach((l, j) => g.fillText(l, 0, (j - (x.ls.length - 1) / 2) * x.px * 1.16 + x.px * 0.35)); }); }
  }
  const luzFim = g.createRadialGradient(L / 2, A / 2, Math.min(L, A) * 0.57, L / 2, A / 2, Math.hypot(L, A) * 0.56); luzFim.addColorStop(0, 'rgba(14,6,44,0)'); luzFim.addColorStop(1, 'rgba(14,6,44,.5)');

  return t => {
    const v = f.rua ? foraEm(t, f.saidas) : 0, k = cameraEm(v, M, t / D), K = { a: k.a, e: k.e * U, f: k.f * U }; g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.fillStyle = '#0b0a22'; g.fillRect(0, 0, L, A);
    if (v > 0) rua(g, t, K);
    gs.setTransform(1, 0, 0, 1, 0, 0); gs.globalAlpha = 1; gs.globalCompositeOperation = 'source-over'; gs.clearRect(0, 0, L, A); gs.save();
    if (v > 0) { const s = M.rua.s * U; gs.setTransform(K.a * s, 0, 0, K.a * s, K.e + L / 2 * K.a, K.f + M.rua.y * U * K.a); gs.clip(VIDRO.path); }
    const z = K.a / M.z; sala(gs, t, v > 0 ? { a: z, e: k.x * U * K.a + K.e - L / 2 * z, f: k.y * U * K.a + K.f - A / 2 * z } : { a: 1, e: 0, f: 0 }); gs.restore();
    g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(telaSala, 0, 0);
    if (v > 0) { const s = M.rua.s * U; g.setTransform(K.a * s, 0, 0, K.a * s, K.e + L / 2 * K.a, K.f + M.rua.y * U * K.a); const p = kit(g, t, M, 'rua', { res: 3 * U, luz: { x: L / 2, y: 0 }, C }), w = M.vidro.w / 2 + 20, h = M.vidro.h / 2 + 20; p.folha('caixilho-meu', () => junta(caixa(-w, M.janela - h, w * 2, h * 2, 14), VIDRO), 'mesa', { alto: 5, vivo: 0 }); clarao(g, 0, M.janela, M.vidro.h * 0.8, '#ffb850', 0.2 * v); }
    tiras(t); g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = luzFim; g.fillRect(0, 0, L, A);
    const q = Math.floor(t * 24); g.save(); g.globalCompositeOperation = 'soft-light'; g.globalAlpha = 0.22; for (let x = -Math.floor(sorte(q) * 512); x < L; x += 512) for (let y = -Math.floor(sorte(q + 9) * 512); y < A; y += 512) g.drawImage(tecido(), x, y); g.restore();
    return { camadas: 1, avisos: [...AVISOS, ...avisos()] };
  };
});
