// O palco do motor Frase que vira cena: alguém escreve uma frase, as palavras saem do campo e viram os recados de uma cena, a
// cena encolhe entre três histórias, volta e troca de estilo sem parar de se mexer, os recados se resolvem e vem o fecho.
// Tudo na mesma tomada. Contrato da cena em generativo/CONTRATO-FRASE.md.
import { mistura, suave, chega } from './mapa.js';
import { L, A, D, tela, passo, salta, linhas, abrir, exige } from './palco2d.js';
import { PALETA, pincel, caminho, ret, curva, comAlfa, temposDe, errosDosTempos, trocasDe, arco, destinos, escalaDoRecado, errosDaCena } from './frase.js';

const g = tela.getContext('2d'), U = Math.min(L, A) / 1080, W = L / U, H = A / U, MODO = L > A ? 'h' : A > L ? 'v' : 'q', LETRA = 'Inter, "Helvetica Neue", Arial, sans-serif';
// as caixas: meio x, meio y, largura, altura, canto (no quadro de 1080 no lado menor)
const { CAMPO, GRANDE, CARTAS, FIM, TOPO, TITULO, TAM } = {
  h: { CAMPO: [960, 590, 1480, 330, 44], GRANDE: [960, 600, 1440, 810, 36], CARTAS: [360, 960, 1560].map(x => [x, 580, 540, 304, 26]), FIM: [480, 540, 800, 450, 30], TOPO: 98, TITULO: 76, TAM: 74 },
  v: { CAMPO: [540, 900, 960, 470, 44], GRANDE: [540, 960, 960, 960, 40], CARTAS: [640, 1010, 1380].map((y, i) => [540, y, 800, 320, 28]), FIM: [540, 430, 800, 450, 32], TOPO: 350, TITULO: 82, TAM: 72 },
  q: { CAMPO: [540, 580, 960, 430, 44], GRANDE: [540, 610, 960, 820, 36], CARTAS: [200, 540, 880].map(x => [x, 580, 310, 310, 24]), FIM: [540, 240, 640, 360, 28], TOPO: 92, TITULO: 70, TAM: 72 },
}[MODO];
const mixr = (a, b, k) => a.map((v, i) => mistura(v, b[i], k));

abrir(async f => {
  const erros = errosDaCena(f); exige(erros);
  const PAL = { ...PALETA, ...(f.paleta || {}) }, C = { papel: '#f0eee9', tinta: '#14211b', suave: '#5d6b63', destaque: '#1f7a55', ...(f.cores || {}) }, T = temposDe(D, { historias: !!f.historias, tempos: f.tempos }), e = T.e; exige(errosDosTempos(T, D));
  const palavras = f.frase.trim().split(/\s+/), nPal = palavras.length, zr = escalaDoRecado(nPal), REC = f.recados || arco(nPal), estilos = f.estilos || ['flat', 'neon', 'planta', 'giz', 'flat'], TROCA = trocasDe(estilos.length, T);
  const FOCO = [f.historias?.[0], { x: 800, y: 450, perto: 1 }, f.historias?.[2]].map((h, i) => ({ x: h?.x ?? (i ? 800 : 1050), y: h?.y ?? (i ? 330 : 640), perto: h?.perto ?? (i ? 1.75 : 2.2) })), avisos = [];
  FOCO[1] = { x: 800, y: 450, perto: 1 };
  if (D < 12) avisos.push('menos de 12 s: os textos passam depressa demais para ler');

  const fonte = (peso, px) => `${peso} ${px}px ${LETRA}`;
  /** O tamanho em que o texto cabe na largura; avisa se encolheu demais. */
  const cabe = (s, px, peso, larg) => { g.font = fonte(peso, px); const w = g.measureText(s).width, r = Math.min(1, larg / w); if (r < 0.72 && !avisos.some(a => a.includes(s))) avisos.push(`"${s}" é comprido para o lugar dele: encurte`); return px * r; };
  function texto(s, x, y, px, { peso = 700, cor = C.tinta, a = 1, al = 'center', k = 1, larg = Infinity } = {}) {   // k: a entrada, de 0 a 1
    if (!s || a * k <= 0) return 0; if (larg < Infinity) px = cabe(s, px, peso, larg);
    g.save(); g.globalAlpha *= Math.min(1, a * k); g.font = fonte(peso, px); g.textAlign = al; g.textBaseline = 'alphabetic'; g.fillStyle = cor; g.fillText(s, x, y + (1 - chega(k)) * px * 0.5); const w = g.measureText(s).width; g.restore(); return w;
  }
  const moldura = b => caminho(ret(b[0] - b[2] / 2, b[1] - b[3] / 2, b[2], b[3], b[4]));
  const sombra = (b, a = 1) => { if (a <= 0) return; g.save(); g.globalAlpha *= a; g.shadowColor = 'rgba(20,33,27,.26)'; g.shadowBlur = 52 * U; g.shadowOffsetY = 16 * U; g.fillStyle = '#ffffff'; g.fill(moldura(b)); g.restore(); };
  const mapa = (b, foco = 1) => { const q = FOCO[foco], z = Math.max(b[2] / 1600, b[3] / 900) * q.perto; return [z, b[0] - q.x * z, b[1] - q.y * z]; };
  function cena(b, estilo, t, { foco = 1, a = 1, calma = 0, surge = 1, feitos = 0, chegou = null } = {}) {
    if (a <= 0) return; g.save(); g.globalAlpha *= a; g.clip(moldura(b)); const [z, x, y] = mapa(b, foco); g.translate(x, y); g.scale(z, z); g.beginPath(); g.rect(0, 0, 1600, 900); g.clip();
    const p = pincel(g, estilo, t, PAL); p.fundo(); g.save(); f.desenho(p, t, { calma, surge }); g.restore();
    REC.forEach(([rx, ry], i) => { if (!chegou || chegou[i]) p.recado(rx, ry, zr, feitos > i ? 1 : 0, i); }); g.restore();
  }
  const visto = (x, y, r, k) => { if (k <= 0) return; g.save(); g.translate(x, y); g.scale(salta(k), salta(k)); g.fillStyle = C.destaque; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = r * 0.2; g.lineCap = g.lineJoin = 'round'; g.stroke(caminho(curva([[-r * 0.42, r * 0.02], [-r * 0.1, r * 0.34], [r * 0.46, -r * 0.32]]))); g.restore(); };
  const legenda = (s, t, de, ate) => { if (t >= de && t < ate) texto(s, W / 2, TOPO, TITULO, { a: passo(ate - t, 0, 0.18), k: passo(t, de, de + 0.35), larg: W * 0.9 }); };

  // a frase quebrada em linhas, palavra por palavra; se passar de quatro linhas, a letra diminui
  let tam = TAM, PALS; for (;;) { g.font = fonte(600, tam); const ls = linhas(g, f.frase, CAMPO[2] - 128), alt = tam * 1.32; if ((ls.length * alt > CAMPO[3] - 60 || ls.some(l => g.measureText(l).width > CAMPO[2] - 120)) && tam > 40) { tam -= 4; continue; }
    let n = 0; PALS = ls.flatMap((l, j) => { let x = CAMPO[0] - CAMPO[2] / 2 + 64; return l.split(' ').map(s => { const w = g.measureText(s).width, r = { s, x, y: CAMPO[1] - (ls.length - 1) * alt / 2 + tam * 0.35 + j * alt, w, antes: n }; x += w + g.measureText(' ').width; n += s.length + 1; return r; }); }); break; }
  const total = f.frase.trim().replace(/\s+/g, ' ').length, [z0, ox, oy] = mapa(GRANDE), DEST = destinos(PALS.map(p => [p.x + p.w / 2, p.y - tam * 0.35]), REC.map(([x, y]) => [ox + x * z0, oy + y * z0])), voo = i => T.cena + (0.1 + 0.05 * i) * e;

  function abertura(t) {
    const b = mixr(CAMPO, GRANDE, suave(passo(t, T.cena, T.cena + 0.8 * e))); sombra(b); g.fillStyle = '#ffffff'; g.fill(moldura(b));
    if (t > T.cena) cena(b, estilos[0], t, { a: suave(passo(t, T.cena + 0.05 * e, T.cena + 0.65 * e)), chegou: REC.map((_, j) => t >= voo(DEST.indexOf(j)) + 0.7 * e), surge: Math.min(1, salta(passo(t, T.cena + 0.85 * e, T.cena + 1.4 * e))) });
    const n = 6 + (total - 6) * passo(t, 0.15 * e, T.cena - 0.4 * e); let ponta = null;
    PALS.forEach((q, i) => { const v = suave(passo(t, voo(i), voo(i) + 0.7 * e)), s = q.s.slice(0, Math.max(0, Math.floor(n - q.antes))); if (v >= 1 || !s) return;
      if (v === 0) { ponta = [q.x + texto(s, q.x, q.y, tam, { peso: 600, al: 'left' }), q.y]; return; }
      const [rx, ry] = REC[DEST[i]], x = mistura(q.x + q.w / 2, ox + rx * z0, v), y = mistura(q.y - tam * 0.35, oy + ry * z0, v) - 30 * Math.sin(Math.PI * v), px = mistura(tam, 24 * z0, v), w = mistura(q.w + 30, 152 * z0 * zr, v), h = mistura(tam * 1.2, 84 * z0 * zr, v);
      g.fillStyle = comAlfa('#ffffff', Math.min(1, v * 3)); g.fill(caminho(ret(x - w / 2, y - h / 2, w, h, h * 0.36))); texto(q.s, x, y + px * 0.35, px, { peso: 600, a: 1 - passo(v, 0.75, 1) }); });
    if (ponta && t < T.cena && (n < total || t % 0.5 < 0.3)) { g.fillStyle = C.destaque; g.fillRect(ponta[0] + 7, ponta[1] - tam * 0.78, 6, tam); }
  }
  function historias(t) {
    // o relógio próprio: as cartas entram depressa, ficam paradas para ler, e a escolhida sai
    const r = passo(t, T.historias, T.estilos) * 2.6, q = r < 0.9 ? r : r < 1.85 ? 0.9 + (r - 0.9) * 0.45 / 0.95 : r - 0.5, b = mixr(GRANDE, CARTAS[1], suave(passo(q, 0, 0.6)));
    for (const i of [0, 2]) { const k = chega(passo(q, 0.25 + 0.06 * i, 0.95 + 0.06 * i)), c = [...CARTAS[i]], a = 1 - suave(passo(q, 1.65, 2.05)); c[0] += (i ? 1 : -1) * (1 - k) * W * 0.9; if (k > 0) { sombra(c, a); cena(c, estilos[0], t, { foco: i, a: a * (1 - 0.35 * passo(q, 1.35, 1.55)) }); } }
    sombra(b); cena(b, estilos[0], t); const aro = passo(q, 1.35, 1.5) * (1 - passo(q, 1.85, 2.08)); if (aro > 0) { g.strokeStyle = comAlfa(C.destaque, aro); g.lineWidth = 12; g.stroke(moldura(b)); }
    f.historias.forEach((h, i) => { const c = CARTAS[i], k = passo(q, 0.65 + 0.1 * i, 0.95 + 0.1 * i) * (1 - passo(q, 1.7, 2)); if (k <= 0) return; const px = cabe(h.nome, MODO === 'q' ? 34 : 40, 600, c[2] - (MODO === 'v' ? 90 : 0));
      if (MODO === 'v') { g.font = fonte(600, px); const w = g.measureText(h.nome).width, x = c[0] - c[2] / 2 + 22, y = c[1] + c[3] / 2 - 86; g.fillStyle = comAlfa('#ffffff', 0.94 * k); g.fill(caminho(ret(x, y, w + 44, 64, 20))); texto(h.nome, x + 22, y + 46, px, { peso: 600, k, al: 'left' }); } else texto(h.nome, c[0], c[1] + c[3] / 2 + 62, px, { peso: 600, k }); });
    const c = CARTAS[1]; visto(c[0] + c[2] / 2 - 16, c[1] - c[3] / 2 + 16, 40, passo(q, 1.4, 1.7) * (1 - passo(q, 1.85, 2.08)));
    if (q > 0.7 && q < 2) { const k = suave(passo(q, 0.8, 1.32)), s = passo(q, 1.6, 2) ** 2, x = mistura(W * 0.8, c[0] + c[2] * 0.3, k) + s * 140, y = mistura(H * 1.04, c[1] + 30, k) + s * H * 0.75, z = 2.1 * (1 - 0.18 * Math.sin(Math.PI * passo(q, 1.3, 1.5))), m = caminho(curva([[0, 0], [0, 34], [9, 26], [15, 39], [21, 36], [15, 24], [27, 23]], true));
      g.save(); g.translate(x, y); g.scale(z, z); g.lineJoin = 'round'; g.lineWidth = 5; g.strokeStyle = '#fff'; g.stroke(m); g.fillStyle = C.tinta; g.fill(m); g.restore(); }
  }
  function estilosEFim(t) {
    const volta = f.historias ? mixr(CARTAS[1], GRANDE, suave(passo(t, T.estilos, T.estilos + 0.6 * e))) : GRANDE, b = f.oferta ? mixr(volta, FIM, suave(passo(t, T.fim, T.fim + 0.7 * e))) : volta;
    const kw = { calma: suave(passo(t, T.ok + 0.7 * e, T.ok + 1.5 * e)), feitos: Math.floor(Math.max(0, (t - T.ok - 0.5 * e) / (0.9 * e / nPal))) }, i = TROCA.filter(x => t >= x).length;
    sombra(b); cena(b, estilos[Math.max(0, i - 1)], t, kw);
    if (i) { const k = suave(passo(t, TROCA[i - 1], TROCA[i - 1] + 0.36 * e)), [mx, my, w, h] = b, l = mx - w / 2, y = my - h / 2, x = l - w * 0.25 + k * w * 1.5;
      g.save(); g.clip(caminho({ pts: [[l - w, y - 9], [x + w * 0.12, y - 9], [x - w * 0.12, y + h + 9], [l - w, y + h + 9]], fecha: true })); cena(b, estilos[i], t, kw); g.restore();
      if (k > 0 && k < 1) { g.save(); g.clip(moldura(b)); g.strokeStyle = '#fff'; g.lineWidth = 12; g.beginPath(); g.moveTo(x + w * 0.12, y); g.lineTo(x - w * 0.12, y + h); g.stroke(); g.restore(); } }
    const some = f.oferta ? 1 - passo(t, T.fim - 0.05 * e, T.fim + 0.15 * e) : 1, vem = passo(t, T.ok + 0.1 * e, T.ok + 0.3 * e) * some;
    if (f.etapas && vem > 0) { g.save(); g.globalAlpha = vem; const lg = MODO === 'v' ? 288 : 262, y = b[1] + b[3] / 2 - 84, m = (f.etapas.length - 1) / 2; f.etapas.forEach((s, j) => { const x = b[0] + (j - m) * (lg + 14); g.fillStyle = 'rgba(255,255,255,.96)'; g.fill(caminho(ret(x - lg / 2, y - 42, lg, 84, 26))); g.fillStyle = '#d8d5ce'; g.beginPath(); g.arc(x - lg / 2 + 46, y, 24, 0, 7); g.fill(); texto(s, x - lg / 2 + 84, y + 13, 40, { peso: 600, al: 'left', larg: lg - 100 }); const d = T.ok + (0.4 + 0.45 * j) * e; visto(x - lg / 2 + 46, y, 25, passo(t, d, d + 0.25 * e)); }); g.restore(); }
    if (f.oferta && t > T.fim + 0.6 * e) fecho(t, b);
  }
  function fecho(t, b) {
    const o = f.oferta, q = (d, dur = 0.3) => passo(t, T.fim + d * e, T.fim + (d + dur) * e); visto(b[0] + b[2] / 2 - 14, b[1] - b[3] / 2 + 14, 44, q(0.7));
    const [x, larg, al, y] = { h: [940, 900, 'left', [292, 442, 546, 600, 676, 728, 940]], v: [540, 960, 'center', [762, 928, 1128, 1180, 1250, 1298, 1396]], q: [540, 960, 'center', [480, 618, 762, 810, 868, 910, 1004]] }[MODO], px = { h: [46, 168, 54, 38, 40, 66], v: [46, 188, 56, 36, 38, 44], q: [40, 150, 48, 32, 34, 42] }[MODO];
    texto(o.quem, x, y[0], px[0], { peso: 600, cor: C.suave, al, k: q(0.6), larg });
    if (MODO === 'h') { const w = texto(o.valor, x - 6, y[1], px[1], { al, k: q(0.8, 0.35), larg: o.prazo ? 610 : larg }); texto(o.prazo, x + w + 22, y[1], 60, { peso: 600, al, k: q(0.95, 0.35), larg: Math.max(120, larg - w - 22) }); }
    else { texto(o.valor, x, y[1], px[1], { k: q(0.8, 0.35), larg }); texto(o.prazo, x, y[1] + (MODO === 'v' ? 96 : 74), MODO === 'v' ? 60 : 46, { peso: 600, k: q(0.95, 0.35), larg }); }
    texto(o.destaque, x, y[2], px[2], { cor: C.destaque, al, k: q(1.5), larg }); texto(o.nota, x, y[3], px[3], { peso: 500, cor: C.suave, al, k: q(1.7), larg });
    (o.condicoes || []).slice(0, 2).forEach((s, i) => texto(s, x, y[4 + i], px[4], { peso: 500, al, k: q(2.2), larg }));
    const k = q(2.7, 0.35); if (o.endereco && k > 0) { const s = o.endereco, p = cabe(s, px[5], 700, W * 0.8), pulsa = 1 + 0.018 * Math.sin(Math.max(0, t - T.fim - 3.05 * e) * 4.2); g.font = fonte(700, p); const w = g.measureText(s).width; g.save(); g.translate(W / 2, y[6]); g.scale(salta(k) * pulsa, salta(k) * pulsa); g.fillStyle = C.tinta; g.fill(caminho(ret(-w / 2 - 44, -p * 1.02, w + 88, p * 2.04, p))); texto(s, 0, p * 0.35, p, { cor: C.papel }); g.restore(); }
  }
  return t => {
    g.setTransform(U, 0, 0, U, 0, 0); g.globalAlpha = 1; g.fillStyle = C.papel; g.fillRect(0, 0, W, H); const l = f.legendas;
    legenda(l.frase, t, -1, T.cena - 0.05 * e); legenda(l.cena, t, T.cena + 0.45 * e, T.historias - 0.05 * e); if (f.historias) legenda(l.historias, t, T.historias + 0.35 * e, T.estilos - 0.1 * e);
    const ultima = TROCA.at(-1); legenda(l.estilos, t, T.estilos + 0.4 * e, ultima); if (l.nota && t >= T.estilos + 0.8 * e && t < ultima) texto(l.nota, W / 2, TOPO + (MODO === 'v' ? 68 : 60), 42, { peso: 600, cor: C.destaque, a: passo(ultima - t, 0, 0.18), k: passo(t, T.estilos + 0.8 * e, T.estilos + 1.1 * e), larg: W * 0.85 });
    legenda(l.ok, t, T.ok + 0.2 * e, f.oferta ? T.fim - 0.05 * e : D + 1);
    if (t < T.historias) abertura(t); else if (t < T.estilos) historias(t); else estilosEFim(t);
    return { camadas: 1, avisos };
  };
});
