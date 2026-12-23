// O palco do motor Linha do tempo: chega-se a um país pelo mapa de satélite, a bandeira se abre dentro do contorno dele,
// recortes saltam do mapa, a cena vira uma foto colada num papel, e o papel desce até a linha dos anos.
// Contrato da cena em generativo/CONTRATO-LINHA.md.
import { limita, mistura, suave, chega, acaso, cameraEm, projeta, vaoMaximo } from './mapa.js';
import { L, A, D, tela, novaTela, passo, salta, lePaises, linhas, corpoDoPais, abrir, exige } from './palco2d.js';

const g = tela.getContext('2d'), U = Math.min(L, A) / 1080, EM_PE = A > L, Q = { largura: L, altura: A };
const MAO = 'Caveat, "Bradley Hand", cursive', SERIFA = 'Georgia, "Times New Roman", serif', EMOJI = '"Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';

abrir(async f => {
  const paises = await lePaises(), erros = [], e = m => erros.push(m), txt = v => typeof v === 'string' && v.trim();
  if (!f || typeof f !== 'object') throw new Error('criar(ctx) precisa devolver { pais, bandeira, recortes, foto, anos }');
  if (!paises[f.pais]) e(`não conheço o país "${f.pais}"; os nomes estão em base/mapa/paises.txt`);
  if (typeof f.bandeira !== 'function') e('bandeira precisa ser uma função (g, largura, altura) que pinta a bandeira');
  const recortes = f.recortes || [], anos = f.anos || [];
  if (recortes.length < 1 || recortes.length > 5) e('recortes: de 1 a 5');
  recortes.forEach((r, i) => { if (!txt(r.emoji) && !txt(r.imagem) && typeof r.desenho !== 'function') e(`recortes[${i}]: diga emoji, imagem ou desenho`); for (const k of ['x', 'y']) if (!(r[k] >= 0 && r[k] <= 1)) e(`recortes[${i}]: ${k} de 0 a 1`); });
  if (!txt(f.foto?.legenda)) e('foto.legenda: a frase escrita à mão embaixo da foto');
  if (anos.length < 2 || anos.length > 8) e('anos: de 2 a 8'); anos.forEach((a, i) => { if (!txt(String(a.ano ?? '')) || !txt(a.texto)) e(`anos[${i}]: { ano, texto }`); });
  const T = { bandeira: D * 0.11, recortes: D * 0.25, foto: D * 0.46, linha: D * 0.62, ...(f.tempos || {}) };
  if (!(0 < T.bandeira && T.bandeira < T.recortes && T.recortes < T.foto && T.foto < T.linha && T.linha < D)) e('tempos: bandeira < recortes < foto < linha, dentro da duração');
  exige(erros);

  // ——— o que se prepara uma vez ———
  const terra = await fetch('/_base/mapa/terra.jpg').then(r => r.blob()).then(createImageBitmap);
  const corpo = corpoDoPais(paises[f.pais]), [oeste, sul, leste, norte] = corpo.caixa, cx = (oeste + leste) / 2, cy = (sul + norte) / 2;
  const cabe = Math.max((leste - oeste) * Math.min(L, A) / L, (norte - sul) * Math.min(L, A) / A), justo = limita(cabe * 1.35, 18, vaoMaximo(L, A));
  const origem = f.chegada?.de || [cx + (cx > 0 ? -45 : 45), limita(cy + 22, -40, 50)], longe = Math.min(vaoMaximo(L, A), Math.max(60, justo * 1.8));
  const camera = [
    { t: 0, lon: mistura(cx, origem[0], 0.45), lat: mistura(cy, origem[1], 0.45), vao: longe, giro: -4 },
    { t: T.recortes, lon: cx, lat: cy, vao: justo * 1.15, giro: 1 }, { t: T.foto, lon: cx, lat: cy, vao: justo * 0.86, giro: 0 },
  ];
  const [pano, pg] = novaTela(1200, 800); f.bandeira(pg, 1200, 800);
  const nuvem = [1, 2, 3].map(s => { const [c, x] = novaTela(512, 512); for (let i = 0; i < 70; i++) { const a = acaso(s * 90 + i) * 6.283, r = 150 * Math.sqrt(acaso(s * 70 + i + 0.5)), px = 256 + Math.cos(a) * r, py = 256 + Math.sin(a) * r * 0.7, R = 30 + 70 * acaso(s * 50 + i + 0.2), d = x.createRadialGradient(px, py, 0, px, py, R); d.addColorStop(0, 'rgba(245,248,252,.17)'); d.addColorStop(1, 'rgba(245,248,252,0)'); x.fillStyle = d; x.fillRect(0, 0, 512, 512); } return c; });
  // o recorte: a figura com uma beira branca de papel cortado, num canvas próprio
  const cortes = await Promise.all(recortes.map(async r => {
    const n = 640, [fig, x] = novaTela(n, n); x.textAlign = 'center'; x.textBaseline = 'middle'; x.save(); x.translate(n / 2, n / 2);
    if (r.desenho) { x.scale(n / 480, n / 480); r.desenho(x); }
    else if (r.imagem) { const b = await fetch(`/${r.imagem.replace(/^\/+/, '')}`).then(q => { if (!q.ok) throw new Error(`não achei ${r.imagem} na pasta da cena`); return q.blob(); }).then(createImageBitmap), k = Math.min(560 / b.width, 560 / b.height); x.drawImage(b, -b.width * k / 2, -b.height * k / 2, b.width * k, b.height * k); }
    else { x.font = `440px ${EMOJI}`; x.fillText(r.emoji, 0, 20); }
    x.restore();
    const [branca, w] = novaTela(n, n); w.drawImage(fig, 0, 0); w.globalCompositeOperation = 'source-in'; w.fillStyle = '#fbf8f0'; w.fillRect(0, 0, n, n);
    const [c, y] = novaTela(n, n); for (let i = 0; i < 28; i++) { const a = i / 28 * 6.283, q = 13 + 3 * acaso(i + r.x * 9); y.drawImage(branca, Math.cos(a) * q, Math.sin(a) * q); } y.drawImage(fig, 0, 0); return c;
  }));
  const [papel, pp] = novaTela(L, A); pp.fillStyle = f.papel || '#d9c3b8'; pp.fillRect(0, 0, L, A);
  for (let i = 0; i < 2600; i++) { pp.fillStyle = i % 2 ? 'rgba(80,50,40,.05)' : 'rgba(255,250,240,.09)'; pp.fillRect(acaso(i) * L, acaso(i + 0.4) * A, (2 + 26 * acaso(i + 0.7)) * U, 1.5 * U); }
  for (let i = 0; i < 9; i++) { const d = pp.createRadialGradient(acaso(i + 300) * L, acaso(i + 310) * A, 0, acaso(i + 300) * L, acaso(i + 310) * A, 420 * U); d.addColorStop(0, i % 2 ? 'rgba(110,70,55,.10)' : 'rgba(255,245,230,.16)'); d.addColorStop(1, 'rgba(0,0,0,0)'); pp.fillStyle = d; pp.fillRect(0, 0, L, A); }

  // ——— o mapa ———
  const contorno = (x, cam, aneis) => { x.beginPath(); for (const r of aneis) { r.forEach(([lon, lat], i) => { const [a, b] = projeta(cam, lon, lat, Q, r[0][0]); i ? x.lineTo(a, b) : x.moveTo(a, b); }); x.closePath(); } };
  function bandeira(x, cam, t) {
    const u = chega(passo(t, T.bandeira, T.bandeira + Math.max(0.9, D * 0.09))); if (u <= 0) return;
    const [X0, Y0, X1, Y1] = corpo.caixaToda, [mx, my] = projeta(cam, (X0 + X1) / 2, (Y0 + Y1) / 2, Q, X0); let w = (X1 - X0) * cam.k * 1.04, h = (Y1 - Y0) * cam.k * 1.08;
    if (w / h < 1.1) w = h * 1.1; if (w / h > 1.9) h = w / 1.9;
    x.save(); contorno(x, cam, corpo.aneis); x.save(); x.shadowColor = 'rgba(0,8,20,.7)'; x.shadowBlur = 40 * U * u; x.shadowOffsetY = 10 * U; x.globalAlpha = u; x.fillStyle = '#123'; x.fill(); x.restore(); x.clip();
    // a bandeira se abre do meio do país, com a borda irregular
    const [c0, c1] = projeta(cam, cx, cy, Q), R = Math.hypot(w, h) * 0.75 * u; x.beginPath(); for (let i = 0; i <= 90; i++) { const a = i / 90 * 6.283, r = R * (1 + 0.05 * Math.sin(a * 9) + 0.03 * Math.sin(a * 23 + 1)); x.lineTo(c0 + Math.cos(a) * r, c1 + Math.sin(a) * r); } x.clip();
    x.translate(mx, my); x.rotate(cam.giro); const n = 150, fw = w / n;
    for (let i = 0; i < n; i++) { const q = i / n * 11 - t * 2.6, sobe = h * (0.016 * Math.sin(q) + 0.007 * Math.sin(q * 1.8)), luz = 0.16 * Math.cos(q) + 0.07 * Math.sin(q * 2.1), px = -w / 2 + i * fw; x.drawImage(pano, i * 1200 / n, 0, 1200 / n, 800, px, -h * 0.53 + sobe, fw + 1, h * 1.06); x.fillStyle = luz > 0 ? `rgba(255,255,255,${luz})` : `rgba(4,8,26,${-luz * 1.7})`; x.fillRect(px, -h * 0.56, fw + 0.4, h * 1.12); }
    x.restore(); contorno(x, cam, corpo.aneis); x.strokeStyle = `rgba(255,255,255,${0.55 * u})`; x.lineWidth = 2.5 * U; x.stroke();
  }
  function aviao(x) {   // visto de cima, nariz para a direita
    x.fillStyle = '#eef1f4'; x.strokeStyle = '#7d8893'; x.lineWidth = 1.5; const p = d => { const q = new Path2D(d); x.fill(q); x.stroke(q); };
    p('M18 -8 L-22 -88 L-42 -88 L-18 -8 Z M18 8 L-22 88 L-42 88 L-18 8 Z'); p('M-68 -5 L-90 -34 L-102 -34 L-92 -5 Z M-68 5 L-90 34 L-102 34 L-92 5 Z');
    p('M-4 -46 h22 v11 h-22 Z M-4 35 h22 v11 h-22 Z'); p('M104 0 C96 -10 80 -11 60 -11 L-80 -9 L-104 -3 L-104 3 L-80 9 L60 11 C80 11 96 10 104 0 Z'); x.fillStyle = '#33475a'; x.fill(new Path2D('M92 -5 Q84 -8 78 -8 L80 0 L78 8 Q84 8 92 5 Q88 0 92 -5 Z'));
  }
  function mapa(x, t) {
    const cam = cameraEm(camera, t, Q); let n = 0;
    x.fillStyle = '#0a3a48'; x.fillRect(0, 0, L, A); x.save(); x.translate(L / 2, A / 2); x.rotate(cam.giro); x.imageSmoothingQuality = 'high'; const lon = ((cam.lon + 180) % 360 + 360) % 360 - 180;
    for (const v of [-1, 0, 1]) x.drawImage(terra, (-180 - lon + v * 360) * cam.k, (cam.lat - 90) * cam.k, 360 * cam.k + 1, 180 * cam.k); x.restore();
    bandeira(x, cam, t); if (t > T.bandeira) n++;
    const voo = passo(t, 0, T.bandeira * 1.45); // as nuvens se abrem enquanto se chega
    for (let i = 0; i < 12; i++) { const a = 0.85 * (1 - suave(passo(t, T.bandeira * 0.5, T.recortes))); if (a <= 0) break; const lado = i % 2 ? 1 : -1, s = (620 + 380 * acaso(i + 40)) * U * Math.max(1, Math.max(L, A) / 1500); x.globalAlpha = a; x.drawImage(nuvem[i % 3], acaso(i + 20) * L - s / 2 + lado * voo * L * 0.35, acaso(i + 30) * A - s / 2 - voo * 50 * U, s, s); } x.globalAlpha = 1;
    if (voo < 1) { const u = suave(voo), a = projeta(cam, ...origem, Q, origem[0]), b = projeta(cam, cx, cy, Q), px = mistura(a[0], b[0], u), py = mistura(a[1], b[1], u) - Math.sin(Math.PI * u) * 90 * U; n++;
      x.save(); x.globalAlpha = Math.min(1, voo * 8) * (1 - passo(voo, 0.85, 1)); x.translate(px, py); x.shadowColor = 'rgba(0,6,16,.55)'; x.shadowBlur = 24 * U; x.shadowOffsetY = 46 * U; const k = U * (1.3 + u * 0.9);
      if (f.chegada?.emoji) { x.font = `${190 * k}px ${EMOJI}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(f.chegada.emoji, 0, 0); } else { x.rotate(Math.atan2(b[1] - a[1], b[0] - a[0])); x.scale(k, k); aviao(x); } x.restore(); }
    cortes.forEach((c, i) => { const de = recortes[i].de ?? T.recortes + i * Math.min(0.45, (T.foto - T.recortes) * 0.6 / cortes.length), u = passo(t, de, de + 0.5); if (u <= 0) return; n++;
      const r = recortes[i], s = (r.tamanho || 420) * U * (0.2 + 0.8 * salta(u)), vive = 1 + 0.035 * passo(t, de, T.foto); x.save(); x.globalAlpha = limita(u * 4); x.translate(r.x * L, r.y * A + (1 - chega(u)) * 120 * U + Math.sin(t * 1.6 + i * 2) * 5 * U); x.rotate(((r.giro || 0) + (1 - chega(u)) * (i % 2 ? 24 : -24)) * Math.PI / 180); x.shadowColor = 'rgba(0,6,16,.6)'; x.shadowBlur = 26 * U; x.shadowOffsetY = 18 * U; x.drawImage(c, -s * vive / 2, -s * vive / 2, s * vive, s * vive); x.restore(); });
    const clarao = passo(t, T.foto - 0.12, T.foto); if (clarao > 0) { x.fillStyle = `rgba(255,252,235,${0.9 * clarao})`; x.fillRect(0, 0, L, A); }
    return n;
  }

  // ——— o papel ———
  const FOTO = EM_PE ? { l: 0.74 * L, a: 0.44 * A } : { l: 0.56 * L, a: 0.56 * A }, borda = 34 * U, pe = 150 * U;
  let foto = null; function revela() { const [c, x] = novaTela(L, A); mapa(x, T.foto - 0.13); const [p, y] = novaTela(L, A); y.filter = 'grayscale(.92) sepia(.28) contrast(1.12)'; y.drawImage(c, 0, 0); return p; }
  function escrito(t, x, y, px, larg, fonte = MAO, cor = '#33262b', peso = 700, alinha = 'center') { g.fillStyle = cor; g.textAlign = alinha; g.textBaseline = 'middle'; g.font = `${peso} ${px}px ${fonte}`; const ls = linhas(g, t, larg); ls.forEach((l, i) => g.fillText(l, x, y + (i - (ls.length - 1) / 2) * px * 1.02, larg)); return ls.length; }
  const vao = Math.min(A * (EM_PE ? 0.15 : 0.24), 330 * U), comeco = FOTO.a / 2 + pe + (EM_PE ? 330 : 260) * U, fimY = comeco + vao * (anos.length - 0.4);
  function quadroPapel(t) {
    foto ||= revela(); const recua = suave(passo(t, T.foto, T.foto + Math.min(1.5, (T.linha - T.foto) * 0.6))), desce = suave(passo(t, T.linha, D - Math.min(1.2, D * 0.08))) ;
    // a câmera do papel: colada na foto, abre, e desce pela linha
    const perto = Math.max(L / FOTO.l, A / FOTO.a), z = mistura(perto, 1, recua), y = mistura(0, Math.max(comeco, fimY - A * 0.36), desce); let n = 1;
    g.fillStyle = '#d9c3b8'; g.fillRect(0, 0, L, A); const rola = (y * 0.8) % A; g.drawImage(papel, 0, -rola); g.save(); g.translate(0, 2 * A - rola); g.scale(1, -1); g.drawImage(papel, 0, 0); g.restore();
    g.save(); g.translate(L / 2, A / 2); g.scale(z, z); g.translate(0, -y);
    // o fio tracejado, da foto à linha
    const fio = passo(t, T.linha - 0.7, T.linha + 0.8); if (fio > 0) { g.save(); g.strokeStyle = '#4a363a'; g.lineWidth = 5 * U; g.lineCap = 'round'; g.setLineDash([4 * U, 14 * U]); g.beginPath(); const y0 = FOTO.a / 2 + pe * 0.7; for (let i = 0; i <= 80 * fio; i++) { const u = i / 80; g.lineTo(Math.sin(u * Math.PI * 1.5) * L * 0.36 * (1 - u) + (1 - u) * L * 0.2, mistura(y0, comeco - 90 * U, u) ); } g.stroke(); g.restore(); }
    g.save(); g.rotate(-0.05 * recua); g.save(); g.shadowColor = 'rgba(40,20,20,.5)'; g.shadowBlur = 36 * U; g.shadowOffsetY = 20 * U; g.fillStyle = '#f7efe0'; g.fillRect(-FOTO.l / 2 - borda, -FOTO.a / 2 - borda, FOTO.l + 2 * borda, FOTO.a + borda + pe); g.restore();
    const k = Math.max(FOTO.l / L, FOTO.a / A); g.save(); g.beginPath(); g.rect(-FOTO.l / 2, -FOTO.a / 2, FOTO.l, FOTO.a); g.clip(); g.drawImage(foto, -L * k / 2, -A * k / 2, L * k, A * k); g.restore();
    escrito(f.foto.legenda, 0, FOTO.a / 2 + pe * 0.5, 84 * U, FOTO.l); for (const s of [-1, 1]) { g.save(); g.translate(s * (FOTO.l / 2 + borda * 0.6), -s * -(FOTO.a / 2) * 1 - (s < 0 ? borda : -pe * 0.7)); g.rotate(-0.6); g.fillStyle = 'rgba(255,247,222,.82)'; g.fillRect(-105 * U, -30 * U, 210 * U, 60 * U); g.restore(); } g.restore();
    const lado = salta(passo(t, T.foto + (T.linha - T.foto) * 0.45, T.foto + (T.linha - T.foto) * 0.45 + 0.5)); if (lado > 0 && f.foto.nota) { n++; g.save(); g.translate(EM_PE ? L * 0.24 : L * 0.4, EM_PE ? -FOTO.a / 2 - 230 * U : -FOTO.a * 0.12); g.scale(lado, lado); g.rotate(0.07); g.shadowColor = 'rgba(40,20,20,.4)'; g.shadowBlur = 14 * U; g.shadowOffsetY = 8 * U; g.drawImage(pano, -120 * U, -80 * U, 240 * U, 160 * U); g.shadowColor = 'transparent'; escrito(f.foto.nota, 0, 128 * U, 60 * U, 330 * U); g.restore(); }
    // a linha dos anos
    const corre = passo(t, T.linha + 0.3, D - Math.min(1.4, D * 0.1)), ponta = mistura(comeco - 80 * U, fimY, corre), cor = f.cor || '#e3b02a'; if (corre > 0) { g.fillStyle = cor; g.fillRect(-14 * U, comeco - 80 * U, 28 * U, ponta - comeco + 80 * U); }
    anos.forEach((a, i) => { const yy = comeco + i * vao, u = passo(ponta, yy - 10 * U, yy + vao * 0.35); if (u <= 0) return; n++; const s = i % 2 ? 1 : -1, x = s * (70 * U + (1 - chega(u)) * 90 * U), larg = L / 2 - 120 * U; g.save(); g.globalAlpha = limita(u * 2); g.fillStyle = '#f7efe0'; g.strokeStyle = cor; g.lineWidth = 9 * U; g.beginPath(); g.arc(0, yy, 24 * U * salta(u), 0, 7); g.fill(); g.stroke();
      const al = s > 0 ? 'left' : 'right'; g.font = `700 ${88 * U}px ${SERIFA}`; const w = Math.min(larg, g.measureText(String(a.ano)).width); escrito(String(a.ano), x, yy, 88 * U, larg, SERIFA, '#33262b', 700, al); g.fillStyle = cor; g.fillRect(s > 0 ? x : x - w, yy + 50 * U, w * chega(u), 7 * U); g.font = `700 ${52 * U}px ${MAO}`; const q = linhas(g, a.texto, larg).length; escrito(a.texto, x, yy + (92 + (q - 1) * 26) * U, 52 * U, larg, MAO, '#4a363a', 700, al); g.restore(); });
    g.restore(); const c = 1 - passo(t, T.foto, T.foto + 0.35); if (c > 0) { g.fillStyle = `rgba(255,252,235,${0.9 * c})`; g.fillRect(0, 0, L, A); }
    return n;
  }
  const [grao, gg] = novaTela(L / 3, A / 3), im = gg.createImageData(grao.width, grao.height); for (let i = 0; i < im.data.length; i += 4) { im.data[i] = im.data[i + 1] = im.data[i + 2] = acaso(i * 0.37) * 255; im.data[i + 3] = 14; } gg.putImageData(im, 0, 0);
  // texto comprido demais para o lugar dele: as fotos avisam
  const avisos = []; g.font = `700 ${84 * U}px ${MAO}`; if (linhas(g, f.foto.legenda, FOTO.l).length > 1) avisos.push('foto.legenda não cabe em uma linha: encurte');
  g.font = `700 ${52 * U}px ${MAO}`; anos.forEach(a => { if (linhas(g, a.texto, L / 2 - 120 * U).length > 2) avisos.push(`o texto de ${a.ano} passa de duas linhas: encurte`); });
  if (!f.fonte) avisos.push('falta fonte: de onde vieram as datas');
  return t => {
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; const n = t < T.foto ? mapa(g, t) : quadroPapel(t);
    const mostra = T.linha + (D - T.linha) * 0.4; if (f.fonte && t > mostra) { g.globalAlpha = passo(t, mostra, mostra + 0.4); g.fillStyle = 'rgba(247,239,224,.86)'; g.font = `600 ${28 * U}px "Helvetica Neue", Arial, sans-serif`; const w = Math.min(L * 0.92, g.measureText(f.fonte).width + 40 * U); g.fillRect((L - w) / 2, A * 0.945 - 26 * U, w, 52 * U); escrito(f.fonte, L / 2, A * 0.945, 28 * U, L * 0.9, '"Helvetica Neue", Arial, sans-serif', '#4a363a', 600); g.globalAlpha = 1; }
    const v = g.createRadialGradient(L / 2, A / 2, Math.min(L, A) * 0.5, L / 2, A / 2, Math.hypot(L, A) * 0.56); v.addColorStop(0, 'rgba(20,10,20,0)'); v.addColorStop(1, 'rgba(20,10,20,.36)'); g.fillStyle = v; g.fillRect(0, 0, L, A);
    g.drawImage(grao, -8 * acaso(Math.round(t * 30)), -8 * acaso(Math.round(t * 30) + 0.5), L + 16, A + 16); return { camadas: n, avisos };
  };
});
