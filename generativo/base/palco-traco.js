// O palco do motor Traço único: uma linha só, que nunca se interrompe, desenha todas as cenas num papel. A câmera segue a ponta da
// caneta, a luz corre pelo cabo e, no fim, o papel inteiro aparece. Contrato da cena em generativo/CONTRATO-TRACO.md.
import { L, A, D, tela, novaTela, linhas, abrir, exige } from './palco2d.js';
import { CORES, montaPapel, temposDe, pontaEm, cameraDe, quandoPassa, mexe, errosDaCena, limita, mistura, vai, LETRA } from './traco.js';

const g = tela.getContext('2d'), U = Math.min(L, A) / 1080, LETRAS = 'Caveat, cursive';
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), sorteio = s => () => (s = s * 16807 % 2147483647) / 2147483647, sino = (d, l) => Math.exp(-((d / l) ** 2));

/** Um pedaço de papel que se repete sem emenda: manchas claras e escuras e fibras finas. */
function fazPapel(cor) {
  const n = 1400, [k, x] = novaTela(n, n), r = sorteio(7), tor = (px, py, f) => { for (const a of [-n, 0, n]) for (const b of [-n, 0, n]) f(px + a, py + b); }; x.fillStyle = cor; x.fillRect(0, 0, n, n);
  for (let i = 0; i < 420; i++) { const R = 30 + r() * 90, claro = r() > 0.5; tor(r() * n, r() * n, (a, b) => { const q = x.createRadialGradient(a, b, 0, a, b, R); q.addColorStop(0, claro ? 'rgba(255,255,255,.09)' : 'rgba(110,85,45,.035)'); q.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = q; x.fillRect(a - R, b - R, 2 * R, 2 * R); }); }
  for (let i = 0; i < 1900; i++) { const a0 = r() * 6.3, l = 8 + r() * 26, d = r() - 0.5; x.strokeStyle = `rgba(120,95,60,${0.03 + r() * 0.06})`; x.lineWidth = 0.7; tor(r() * n, r() * n, (a, b) => { x.beginPath(); x.moveTo(a, b); x.quadraticCurveTo(a + l * 0.5 * Math.cos(a0 + d), b + l * 0.5 * Math.sin(a0 + d), a + l * Math.cos(a0), b + l * Math.sin(a0)); x.stroke(); }); }
  return g.createPattern(k, 'repeat');
}

abrir(async f => {
  exige(errosDaCena(f));
  const C = { ...CORES, ...(f.cores || {}) }, TINTA = rgb(C.tinta), LUZ = rgb(C.luz), papel = montaPapel(f.cenas, { largura: L, altura: A, fecho: f.fecho }), { P, cenas, cheios, vivos, lampadas } = papel, N = P.length;
  const T = temposDe(D, papel, f.cenas.map(c => c.peso)), cam = cameraDe(papel, T, { largura: L, altura: A, duracao: D }), avisos = [], textura = fazPapel(C.papel);
  if (T.abre / cenas.length < 1.8) avisos.push(`${cenas.length} cenas em ${D} s: a linha corre depressa demais para acompanhar (conte uns 2,5 s por cena, mais 3 s do fim)`);
  const cor = (u, base = TINTA) => `rgb(${base.map((v, i) => Math.round(mistura(v, LUZ[i], u))).join()})`, luz = a => `rgba(${LUZ.map(v => Math.round(mistura(v, 255, 0.35))).join()},${a})`;
  const prontoVivo = quandoPassa(vivos.map(v => v.b), papel, T, D), prontoCheio = quandoPassa(cheios.map(c => c.b), papel, T, D), prontaLamp = quandoPassa(lampadas.map(v => v.b), papel, T, D);
  // a energia: nasce onde a caneta está no fim da cena `acende`, corre para trás até o começo e dali em diante anda com a ponta
  const iE = f.acende === false ? -1 : (f.acende ?? 0), tE = iE < 0 ? D + 9 : T.marcos[iE].ate, nE = iE < 0 ? 0 : cenas[iE].b, corre = nE / Math.min(0.9, D * 0.06), acesaEm = i => (iE < 0 ? D + 9 : i > nE ? 0 : tE + (nE - i) / corre);
  // espessura viva: engorda nas curvas, afina nas retas e varia devagar
  const G = new Float32Array(N); { const v = new Float32Array(N); for (let i = 3; i < N - 3; i++) { const a = Math.atan2(P[i].y - P[i - 3].y, P[i].x - P[i - 3].x), b = Math.atan2(P[i + 3].y - P[i].y, P[i + 3].x - P[i].x); v[i] = Math.min(0.8, Math.abs(Math.atan2(Math.sin(b - a), Math.cos(b - a)))); }
    for (let i = 0; i < N; i++) { let s = 0, n = 0; for (let j = -14; j <= 14; j++) if (i + j >= 0 && i + j < N) { const w = 1 - Math.abs(j) / 15; s += v[i + j] * w; n += w; } G[i] = 0.84 + 0.42 * Math.min(1, s / n * 2.6) + 0.09 * Math.sin(i * 0.021) + 0.06 * Math.sin(i * 0.0077 + 1); } }
  const X = new Float64Array(N), Y = new Float64Array(N);
  const deforma = t => { for (let i = 0; i < N; i++) { X[i] = P[i].x; Y[i] = P[i].y; } vivos.forEach((v, k) => { if (t > prontoVivo[k]) for (let i = v.a; i <= v.b; i++) [X[i], Y[i]] = mexe(X[i], Y[i], v, (i - v.a) / (v.b - v.a), t, prontoVivo[k]); }); };
  const forma = (a, b) => { g.beginPath(); g.moveTo(X[a], Y[a]); for (let i = a + 1; i <= b; i++) g.lineTo(X[i], Y[i]); g.closePath(); }, meio = (a, b) => { let x = 0, y = 0; for (let i = a; i <= b; i++) { x += X[i]; y += Y[i]; } return [x / (b - a + 1), y / (b - a + 1)]; };
  const clarao = (x, y, r, a) => { if (a <= 0.003) return; const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, luz(0.62 * a)); q.addColorStop(0.35, luz(0.3 * a)); q.addColorStop(1, luz(0)); g.fillStyle = q; g.fillRect(x - r, y - r, 2 * r, 2 * r); };
  const vinheta = g.createRadialGradient(L / 2, A * 0.48, Math.max(L, A) * 0.3, L / 2, A * 0.48, Math.max(L, A) * 0.68); vinheta.addColorStop(0, 'rgba(90,64,30,0)'); vinheta.addColorStop(1, 'rgba(90,64,30,.17)');
  // as frases, escritas à mão embaixo de cada cena e no fim
  const frase = (s, larg, px, max) => { for (;; px *= 0.94) { g.font = `700 ${px}px ${LETRAS}`; const ls = linhas(g, s, larg); if (ls.length <= max && ls.every(l => g.measureText(l).width <= larg)) return { px, ls: ls.map(l => [l, g.measureText(l).width]) }; } };
  const FRASES = cenas.map(c => (c.texto ? frase(c.texto, c.larg, LETRA, c.linhas) : null)), FECHO = papel.fecho && frase(f.fecho, papel.fecho.larg, papel.fecho.px, 1);
  FRASES.forEach((q, i) => { if (q && q.px < LETRA * 0.7) avisos.push(`"${cenas[i].texto}" é comprido para a cena: encurte`); });
  const escreve = (q, x, y, u) => { if (!q || u <= 0) return; const total = q.ls.reduce((s, l) => s + l[1], 0); let falta = u * total; g.font = `700 ${q.px}px ${LETRAS}`; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillStyle = cor(0); q.ls.forEach(([s, w], j) => { const k = limita(falta / w), yy = y + j * q.px * 0.98; falta -= w; if (k <= 0) return; g.save(); if (k < 1) { g.beginPath(); g.rect(x - w / 2 - q.px, yy - q.px * 1.2, q.px + (w + q.px * 0.2) * k, q.px * 2); g.clip(); } g.fillText(s, x - w / 2, yy); g.restore(); }); };

  const quadro = t => {
    const ponta = pontaEm(t, papel, T), fim = Math.min(N - 1, Math.floor(ponta)), [cx, cy, z] = cam(t); deforma(t);
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.save(); g.translate(L / 2 - cx * z, A / 2 - cy * z); g.scale(z, z);
    const x0 = cx - L / 2 / z - 40 / z, x1 = cx + L / 2 / z + 40 / z, y0 = cy - A / 2 / z - 40 / z, y1 = cy + A / 2 / z + 40 / z, dentro = i => X[i] > x0 && X[i] < x1 && Y[i] > y0 && Y[i] < y1;
    g.fillStyle = textura; g.fillRect(x0, y0, x1 - x0, y1 - y0);
    if (f.penumbra && iE >= 0) { const a = 1 - vai(t, tE, tE + 0.5); if (a > 0) { g.globalCompositeOperation = 'multiply'; g.fillStyle = `rgba(150,146,142,${0.72 * a})`; g.fillRect(x0, y0, x1 - x0, y1 - y0); g.globalCompositeOperation = 'source-over'; } }
    const nivel = lampadas.map((l, k) => { const de = Math.max(prontaLamp[k], acesaEm(l.b)); return t < de ? 0 : Math.min(1, (t - de) / 0.12) + 0.35 * Math.exp(-(t - de) / 0.2); });
    g.globalCompositeOperation = 'multiply'; lampadas.forEach((l, k) => { if (nivel[k]) { const [x, y] = meio(l.a, l.b); clarao(x, y + 50, 330, Math.min(1.2, nivel[k])); } }); g.globalCompositeOperation = 'source-over';
    // o que é pintado fica embaixo do risco
    cheios.forEach((c, k) => { const u = limita((t - prontoCheio[k]) / 0.28); if (!u) return; g.globalAlpha = u; forma(c.a, c.b); g.fillStyle = c.cor === 'luz' ? cor(1) : c.cor; g.fill(); }); g.globalAlpha = 1;
    lampadas.forEach((l, k) => { if (nivel[k]) { forma(l.a, l.b); g.globalAlpha = Math.min(1, nivel[k]); g.fillStyle = `rgb(${LUZ.map((v, i) => Math.round(mistura(v, [255, 176, 40][i], 0.65))).join()})`; g.fill(); g.globalAlpha = 1; } });

    // ——— o traço ———
    const lw = 5.6 * U * Math.pow(z / U, 0.72) / z, abriu = t - T.abre, volta = iE < 0 || abriu < 0.2 ? -1e9 : ((abriu - 0.2) / 1.5 % 1.35) * N, longe = 120 / Math.min(1, z / U);
    const energia = i => {
      const rabo = t < tE ? 0 : (1 - vai(t, T.abre, T.abre + 0.5)) * Math.exp(-(ponta - i) / 70); let v = 0;
      if (t >= acesaEm(i)) v = P[i].fio; if (i <= nE && t >= tE) v = Math.max(v, sino(i - (nE - (t - tE) * corre), 130)); return Math.max(v, rabo, 0.95 * sino(i - volta, longe)); };
    g.lineCap = g.lineJoin = 'round'; g.strokeStyle = 'rgba(60,45,30,.10)'; g.lineWidth = lw * 1.9; g.beginPath(); let antes = false; for (let i = 0; i <= fim; i += 2) { const v = dentro(i); if (v && antes) g.lineTo(X[i], Y[i]); else g.moveTo(X[i], Y[i]); antes = v; } g.stroke();
    // primeiro a tinta, depois o que tem energia: o cabo nunca some sob um cruzamento
    const acesos = []; for (let i = 0; i < fim; i += 3) { if (!dentro(i)) continue; const j = Math.min(fim, i + 3), u = Math.round(energia((i + j) >> 1) * 14) / 14; if (u) { acesos.push([i, j, u]); continue; } g.strokeStyle = cor(0); g.lineWidth = lw * G[i]; g.beginPath(); g.moveTo(X[i], Y[i]); for (let q = i + 1; q <= j; q++) g.lineTo(X[q], Y[q]); g.stroke(); }
    for (const [i, j, u] of acesos) { g.strokeStyle = cor(u); g.lineWidth = lw * G[i] * (1 + 0.14 * u); g.beginPath(); g.moveTo(X[i], Y[i]); for (let q = i + 1; q <= j; q++) g.lineTo(X[q], Y[q]); g.stroke(); }
    // a ponta da caneta
    const e = ponta - fim, nx = fim < N - 1 ? mistura(X[fim], X[fim + 1], e) : X[fim], ny = fim < N - 1 ? mistura(Y[fim], Y[fim + 1], e) : Y[fim], some = 1 - vai(t, T.abre + 0.1, T.abre + 0.5), viva = t >= tE;
    if (some > 0) { g.beginPath(); g.arc(nx, ny, lw * (viva ? 1.4 : 1.1) * some, 0, 7); g.fillStyle = cor(viva ? 1 : 0); g.fill(); if (viva) { g.globalCompositeOperation = 'multiply'; clarao(nx, ny, 62 * U / z, some); g.globalCompositeOperation = 'source-over'; } }
    if (iE >= 0 && t > tE && t < tE + 0.36) { const u = (t - tE) / 0.36, s = 1 - (1 - u) ** 3; g.strokeStyle = cor(1); g.lineWidth = lw * (1 - u * 0.6); for (let k = 0; k < 9; k++) { const a = k / 9 * Math.PI * 2 + 0.3, r = [mistura(24, 74, Math.max(0, s - 0.45 * (1 - u))), mistura(24, 74, s)]; g.beginPath(); g.moveTo(X[nE] + r[0] * Math.cos(a), Y[nE] + r[0] * Math.sin(a)); g.lineTo(X[nE] + r[1] * Math.cos(a), Y[nE] + r[1] * Math.sin(a)); g.stroke(); } }
    cenas.forEach((c, i) => { const m = T.marcos[i]; escreve(FRASES[i], c.x, c.base + 60 + LETRA * 0.62, limita((t - mistura(m.de, m.ate, 0.55)) / ((m.ate - m.de) * 0.42))); });
    if (FECHO) escreve(FECHO, papel.quadro.x, papel.fecho.y, limita((abriu - 0.6) / Math.min(1.1, (D - T.abre) * 0.35)));
    g.restore(); g.fillStyle = vinheta; g.fillRect(0, 0, L, A);
    return { camadas: 1, avisos };
  };
  quadro(0); return quadro;   // o primeiro desenho do Chrome sai com arredondamento diferente: fica fora do vídeo
});
