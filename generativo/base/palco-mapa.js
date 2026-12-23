// O palco do motor Mapa animado: um mapa de satélite que enche o quadro, uma câmera que voa entre lugares de verdade e
// camadas (manchas, países, ventos, rotas, ícones, títulos, números) que entram na hora da frase. Contrato da cena em
// generativo/CONTRATO-MAPA.md; a conta da câmera e a conferência do filme estão em mapa.js.
//   window.__palco.pronto     promessa: a cena carregou (rejeita com o erro dela)
//   window.__palco.quadro(t)  desenha o instante t (segundos)
// Sem ?render na URL, toca em laço no tempo real (para olhar no navegador).
import { limita, mistura, suave, chega, acaso, cameraEm, projeta, cortarLegendas, acertaFilme } from './mapa.js';

const cfg = await (await fetch('/palco.json')).json();
const { largura: L, altura: A, fps, duracao, motor } = cfg, quadroDe = { largura: L, altura: A };
const U = Math.min(L, A) / 1080;   // os tamanhos das camadas valem para um lado menor de 1080
const LETRA = 'Inter, "Helvetica Neue", Helvetica, Arial, sans-serif';
const EMOJI = '"Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';
const LEGENDA_Y = A > L ? 0.71 : 0.84, FONTE_Y = 0.945;
const tinta = (hex, a) => `rgba(${parseInt(hex.slice(1, 3), 16)},${parseInt(hex.slice(3, 5), 16)},${parseInt(hex.slice(5, 7), 16)},${limita(a)})`;

async function montar() {
  const tela = document.getElementById('tela'); tela.width = L; tela.height = A; const g = tela.getContext('2d');
  const [mod, paises, terra] = await Promise.all([
    import('/cena.js'), fetch('/_base/mapa/paises.json').then(r => r.json()),
    fetch('/_base/mapa/terra.jpg').then(r => r.blob()).then(createImageBitmap),
  ]);
  if (typeof mod.criar !== 'function') throw new Error('a cena.js precisa exportar a função criar(ctx)');
  const filme = acertaFilme(await mod.criar({ largura: L, altura: A, fps, duracao, motor }), { paises });
  const legendas = cortarLegendas(filme.legendas, L > A ? 5 : 3);
  let cam, agora = 0;
  const P = (lon, lat, perto) => projeta(cam, lon, lat, quadroDe, perto);
  const lugar = c => c.x !== undefined && c.lon === undefined ? [c.x * L, c.y * A] : P(c.lon, c.lat);
  const desde = (c, dura) => limita((agora - c.de) / dura);

  /** Um texto com sombra (para se ler em cima de qualquer mapa) e, se pedido, um brilho de cor. Encolhe para caber. */
  function texto(t, x, y, { tamanho, peso = 800, cor = '#ffffff', brilho = null, cabe = 0.88 }) {
    let px = tamanho * U; g.font = `${peso} ${px}px ${LETRA}`;
    const larg = g.measureText(t).width; if (larg > L * cabe) { px *= L * cabe / larg; g.font = `${peso} ${px}px ${LETRA}`; }
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = cor;
    if (brilho) { g.shadowColor = brilho; for (const b of [0.8, 0.4, 0.2]) { g.shadowBlur = px * b; g.fillText(t, x, y); } }
    g.shadowColor = 'rgba(0,12,20,.75)'; g.shadowBlur = px * 0.22; g.shadowOffsetY = px * 0.05; g.fillText(t, x, y); g.fillText(t, x, y);
    g.shadowColor = 'transparent'; g.shadowBlur = 0; g.shadowOffsetY = 0;
  }
  /** Um arco entre dois lugares, em pixels. `curva` entorta para um lado (positivo) ou para o outro. */
  function arco([ao, aa], [bo, ba], curva = 0.15, n = 48) {
    const a = P(ao, aa), b = P(bo, ba, ao), cx = (a[0] + b[0]) / 2 + (b[1] - a[1]) * curva, cy = (a[1] + b[1]) / 2 - (b[0] - a[0]) * curva;
    return Array.from({ length: n + 1 }, (_, i) => { const u = i / n, v = 1 - u; return [v * v * a[0] + 2 * u * v * cx + u * u * b[0], v * v * a[1] + 2 * u * v * cy + u * u * b[1]]; });
  }
  const traco = pts => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); };
  /** Os primeiros u (0 a 1) de um caminho, pelo comprimento, com a ponta exata e o ângulo dela. */
  function ate(pts, u) {
    const passos = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1])); let falta = passos.reduce((s, v) => s + v, 0) * limita(u), i = 0;
    const sai = [pts[0]]; while (i < passos.length - 1 && falta > passos[i]) { falta -= passos[i]; sai.push(pts[++i]); }
    const v = passos[i] ? falta / passos[i] : 0; sai.push([mistura(pts[i][0], pts[i + 1][0], v), mistura(pts[i][1], pts[i + 1][1], v)]);
    return { pts: sai, angulo: Math.atan2(pts[i + 1][1] - pts[i][1], pts[i + 1][0] - pts[i][0]) };
  }

  const DESENHO = {
    // mancha: vários borrões que respiram fora de compasso, para a borda não parecer uma elipse
    mancha(c) {
      const [x, y] = P(c.lon, c.lat), nasce = chega(desde(c, 0.8)), s = (c.semente || 1) * 17;
      g.save(); g.translate(x, y); g.rotate(cam.giro + (c.inclina || 0) * Math.PI / 180); if (c.luz) g.globalCompositeOperation = 'screen';
      const forca = g.globalAlpha * (c.alfa ?? 0.65);
      for (let i = 0; i < 7; i++) {
        const ang = i * 2.4 + acaso(s + i) * 2, r = i ? 0.45 : 0, tam = i ? 0.5 + 0.25 * acaso(s + i * 3) : 0.95, vive = 1 + 0.06 * Math.sin(agora * (0.8 + 0.1 * i) + s + i);
        g.save(); g.translate(Math.cos(ang) * r * c.rx * cam.k, Math.sin(ang) * r * c.ry * cam.k); g.scale(c.rx * cam.k * tam * vive * nasce + 0.01, c.ry * cam.k * tam * vive * nasce + 0.01);
        const d = g.createRadialGradient(0, 0, 0, 0, 0, 1), a = forca * (i ? 0.42 : 0.85); d.addColorStop(0, tinta(c.cor, a)); d.addColorStop(0.5, tinta(c.cor, a * 0.75)); d.addColorStop(1, tinta(c.cor, 0));
        g.globalAlpha = 1; g.fillStyle = d; g.beginPath(); g.arc(0, 0, 1, 0, 7); g.fill(); g.restore();
      }
      g.restore();
    },
    pais(c) {
      const forca = g.globalAlpha;
      for (const n of [].concat(c.nome)) {
        g.beginPath();   // o anel inteiro cai do mesmo lado do mapa: nada de risco atravessando o quadro
        for (const anel of paises[n]) { anel.forEach(([lon, lat], i) => { const [x, y] = P(lon, lat, anel[0][0]); i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.closePath(); }
        g.save(); g.lineJoin = 'round'; g.shadowColor = c.cor; g.shadowBlur = 36 * U;
        g.fillStyle = tinta(c.cor, (c.alfa ?? 0.5) * (0.92 + 0.08 * Math.sin(agora * 2.4))); g.fill('evenodd');
        g.shadowBlur = 0; g.globalAlpha = forca * 0.85; g.strokeStyle = '#ffffff'; g.lineWidth = 2.5 * U; g.stroke(); g.restore();
      }
    },
    vento(c) {
      const eixo = arco(c.sai, c.chega, c.curva), [a, b] = [eixo[0], eixo.at(-1)], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / d, ny = (b[0] - a[0]) / d;
      const abre = (c.faixa ?? 6) * cam.k, fios = Math.min(80, c.fios || 18), forca = g.globalAlpha; g.save(); g.lineCap = 'round'; g.strokeStyle = c.cor || '#ffffff';
      for (let i = 0; i < fios; i++) {
        const s = (c.semente || 1) * 31 + i, u = (agora * (c.veloc || 0.25) * (0.75 + 0.5 * acaso(s)) + acaso(s + 0.3)) % 1.15, cauda = 0.08 + 0.1 * acaso(s + 0.6), lado = (acaso(s + 0.9) * 2 - 1) * abre;
        const pts = []; for (let j = 0; j <= 8; j++) { const v = u - cauda * (1 - j / 8); if (v < 0 || v > 1) continue; const q = v * (eixo.length - 1), k = Math.min(eixo.length - 2, Math.floor(q)), m = lado + Math.sin(v * 7 + s) * abre * 0.1; pts.push([mistura(eixo[k][0], eixo[k + 1][0], q - k) + nx * m, mistura(eixo[k][1], eixo[k + 1][1], q - k) + ny * m]); }
        if (pts.length < 2) continue;
        g.globalAlpha = forca * 0.8 * Math.sin(Math.PI * limita(u)); g.lineWidth = (2 + 2.5 * acaso(s + 0.1)) * U; traco(pts); g.stroke();
      }
      g.restore();
    },
    seta(c) {
      const { pts, angulo } = ate(arco(c.sai, c.chega, c.curva), suave(desde(c, c.dura || 0.9))), w = (c.grossura || 14) * U, [x, y] = pts.at(-1);
      g.save(); g.strokeStyle = g.fillStyle = c.cor || '#eef4f7'; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.shadowColor = 'rgba(0,12,20,.5)'; g.shadowBlur = 14 * U; traco(pts); g.stroke();
      g.translate(x, y); g.rotate(angulo); g.beginPath(); g.moveTo(w * 2, 0); g.lineTo(-w * 0.8, -w * 1.5); g.lineTo(-w * 0.8, w * 1.5); g.closePath(); g.fill(); g.restore();
    },
    // rota: a linha tracejada de uma viagem, que se desenha, com quem viaja na ponta
    rota(c) {
      const inteira = c.pontos.slice(1).flatMap((p, i) => arco(c.pontos[i], p, c.curva ?? 0.08, 24).slice(i ? 1 : 0)), { pts } = ate(inteira, suave(desde(c, c.dura || 3))), [x, y] = pts.at(-1);
      g.save(); g.lineCap = g.lineJoin = 'round'; g.shadowColor = 'rgba(0,12,20,.6)'; g.shadowBlur = 8 * U; g.strokeStyle = c.cor || '#ffe08a'; g.lineWidth = (c.grossura || 8) * U; g.setLineDash([2 * U, 20 * U]); traco(pts); g.stroke(); g.restore();
      if (c.emoji) emoji(c.emoji, x, y + Math.sin(agora * 3) * 4 * U, c.tamanho || 110);
    },
    anel(c) {
      const [x, y] = P(c.lon, c.lat), r = (c.raio || 4) * cam.k, u = suave(desde(c, 0.7));
      g.save(); g.strokeStyle = c.cor || '#ffffff'; g.lineWidth = (c.grossura || 6) * U; g.lineCap = 'round'; g.shadowColor = 'rgba(0,12,20,.6)'; g.shadowBlur = 10 * U;
      // como riscado à mão: não fecha certo, passa um pouco do começo
      g.beginPath(); for (let i = 0; i <= 60; i++) { const v = i / 60 * u, a = -1.9 + v * 6.7, q = r * (0.95 + 0.09 * v + 0.03 * Math.sin(a * 2)); g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.stroke(); g.restore();
    },
    pulso(c) {
      const [x, y] = P(c.lon, c.lat), r = (c.raio || 3) * cam.k, cor = c.cor || '#ff3b30', forca = g.globalAlpha; g.save(); g.strokeStyle = g.fillStyle = cor; g.lineWidth = 5 * U;
      for (let i = 0; i < 3; i++) { const u = ((agora - c.de) * 0.6 + i / 3) % 1; g.globalAlpha = forca * (1 - u); g.beginPath(); g.arc(x, y, r * u, 0, 7); g.stroke(); }
      g.globalAlpha = forca; g.beginPath(); g.arc(x, y, 11 * U, 0, 7); g.fill(); g.restore();
    },
    icone(c) { const [x, y] = lugar(c); emoji(c.emoji, x, y + Math.sin(agora * 1.9 + c.de) * 6 * U, (c.tamanho || 130) * (0.35 + 0.65 * pula(desde(c, 0.45))), (c.gira || 0) * (agora - c.de)); },
    nome(c) { const [x, y] = P(c.lon, c.lat); texto(c.texto, x, y + (1 - chega(desde(c, 0.35))) * 16 * U, { tamanho: c.tamanho || 40, peso: 700, cor: c.cor }); },
    titulo(c) { crescendo(c, c.lon === undefined ? [(c.x ?? 0.5) * L, (c.y ?? 0.27) * A] : P(c.lon, c.lat), () => texto(c.texto, 0, 0, { tamanho: c.tamanho || 110, peso: 900, cor: c.cor, brilho: c.brilho || '#2a6bff' })); },
    contador(c) {
      const casas = c.casas || 0, v = mistura(c.parte || 0, c.valor, chega(desde(c, c.dura || 1.4))), t = c.tamanho || 124;
      const n = v.toLocaleString('pt-BR', { minimumFractionDigits: casas, maximumFractionDigits: casas, useGrouping: c.milhar !== false });
      crescendo(c, [(c.x ?? 0.5) * L, (c.y ?? 0.29) * A], () => {
        texto(`${c.prefixo || ''}${n}${c.sufixo || ''}`, 0, 0, { tamanho: t, peso: 900, cor: c.cor, brilho: c.brilho || '#ff2d2d' });
        if (c.antes) texto(c.antes, 0, -t * 0.8 * U, { tamanho: 46, peso: 700 }); if (c.depois) texto(c.depois, 0, t * 0.8 * U, { tamanho: 50, peso: 700 });
      });
    },
    clima(c) {
      const f = c.forca ?? 0.6; g.save(); const base = g.globalAlpha, cobre = (modo, cor, a) => { g.globalCompositeOperation = modo; g.globalAlpha = base * a; g.fillStyle = cor; g.fillRect(0, 0, L, A); };
      if (c.modo === 'escuro') { cobre('saturation', '#808080', f); cobre('multiply', '#2b2e3a', f); } else cobre('soft-light', c.modo === 'frio' ? '#3db8ff' : '#ff6a1f', f);
      g.restore();
    },
    fonte(c) { texto(c.texto, L / 2, A * FONTE_Y, { tamanho: 30, peso: 600 }); },
  };
  const pula = u => 1 + 2.7 * (u - 1) ** 3 + 1.7 * (u - 1) ** 2;
  function crescendo(c, [x, y], fn) { const s = 0.75 + 0.25 * pula(desde(c, 0.4)); g.save(); g.translate(x, y); g.scale(s, s); fn(); g.restore(); }
  function emoji(e, x, y, tamanho, graus = 0) {
    const px = tamanho * U; g.save(); g.translate(x, y); g.rotate(graus * Math.PI / 180); g.font = `${px}px ${EMOJI}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.shadowColor = 'rgba(0,12,20,.55)'; g.shadowBlur = px * 0.2; g.shadowOffsetY = px * 0.08; g.fillStyle = '#fff'; g.fillText(e, 0, 0); g.restore();
  }
  /** Os números que a camada muda no caminho (`vai: { de, dura, lon, lat, rx… }`). */
  function andando(c) { if (!c.vai) return c; const { de, dura, ...fim } = c.vai, u = suave((agora - de) / dura), o = { ...c }; for (const k in fim) o[k] = mistura(c[k] ?? 0, fim[k], u); return o; }
  const forcaDe = c => (agora < c.de ? 0 : limita((agora - c.de) / 0.3 + 0.01)) * (c.ate === undefined ? 1 : 1 - limita((agora - c.ate) / 0.3));

  function terraNoQuadro() {
    g.save(); g.translate(L / 2, A / 2); g.rotate(cam.giro); g.imageSmoothingQuality = 'high';
    const lon = ((cam.lon + 180) % 360 + 360) % 360 - 180, w = 360 * cam.k, alcance = Math.hypot(L, A) / 2;
    for (const v of [-1, 0, 1]) { const x = (-180 - lon + v * 360) * cam.k; if (x < alcance && x + w > -alcance) g.drawImage(terra, x, (cam.lat - 90) * cam.k, w + 1, 180 * cam.k); }
    g.restore();
  }

  // o que as fotos avisam ao agente: coisa fora do quadro, coisa em cima da legenda, número sem fonte
  function avisos(ativas) {
    const sai = [], dentro = legendas.some(l => agora >= l.de && agora < l.ate);
    for (const c of ativas) {
      const ponto = ['icone', 'nome', 'anel', 'pulso', 'titulo', 'contador'].includes(c.tipo) ? (c.lon !== undefined ? P(c.lon, c.lat) : [(c.x ?? 0.5) * L, (c.y ?? 0.28) * A]) : null; if (!ponto) continue;
      const quem = `${c.tipo} ${c.emoji || c.texto || c.valor || ''}`.trim();
      if (ponto[0] < L * 0.04 || ponto[0] > L * 0.96 || ponto[1] < A * 0.04 || ponto[1] > A * 0.97) sai.push(`${quem} está fora do quadro ou cortado`);
      else if (dentro && !['anel', 'pulso'].includes(c.tipo) && Math.abs(ponto[1] / A - LEGENDA_Y) < 0.045) sai.push(`${quem} está em cima da legenda`);
    }
    if (ativas.some(c => c.tipo === 'contador') && !ativas.some(c => c.tipo === 'fonte')) sai.push('número na tela sem a camada fonte');
    return sai;
  }
  const mini = new OffscreenCanvas(32, 32), mctx = mini.getContext('2d', { willReadFrequently: true });
  function medida() {
    mctx.drawImage(tela, 0, 0, 32, 32); const d = mctx.getImageData(0, 0, 32, 32).data; let s = 0, s2 = 0; const n = d.length / 4;
    for (let i = 0; i < d.length; i += 4) { const l = (0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]) / 255; s += l; s2 += l * l; }
    const luz = s / n; return { luz: +luz.toFixed(4), contraste: +Math.sqrt(Math.max(0, s2 / n - luz * luz)).toFixed(4) };
  }

  async function quadro(t, { medir = false } = {}) {
    agora = t; cam = cameraEm(filme.camera, t, quadroDe);
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.fillStyle = '#0a3a48'; g.fillRect(0, 0, L, A);
    terraNoQuadro();
    const ativas = [];
    for (const c0 of filme.camadas) { const f = forcaDe(c0); if (f <= 0) continue; const c = andando(c0); ativas.push(c); g.save(); g.globalAlpha = f; DESENHO[c.tipo](c); g.restore(); }
    const v = g.createRadialGradient(L / 2, A / 2, Math.min(L, A) * 0.55, L / 2, A / 2, Math.hypot(L, A) * 0.56); v.addColorStop(0, 'rgba(0,14,22,0)'); v.addColorStop(1, 'rgba(0,14,22,.45)'); g.fillStyle = v; g.fillRect(0, 0, L, A);
    const fala = legendas.find(l => t >= l.de && t < l.ate); if (fala) { g.save(); g.globalAlpha = limita((t - fala.de) / 0.08 + 0.2); texto(fala.texto, L / 2, A * LEGENDA_Y, { tamanho: 56, peso: 800 }); g.restore(); }
    return { camadas: ativas.length, splats: 0, triangulos: 0, ...(medir ? { ...medida(), avisos: avisos(ativas) } : {}) };
  }
  return { quadro, filme };
}

const palco = { cfg, erro: null };
palco.pronto = montar().then(p => { Object.assign(palco, p); return true; }, e => { palco.erro = String(e?.stack || e); throw e; });
window.__palco = palco;

if (!new URLSearchParams(location.search).has('render')) {
  palco.pronto.then(() => { const ini = performance.now(), volta = () => { palco.quadro(((performance.now() - ini) / 1000) % duracao).catch(e => console.error(e)); requestAnimationFrame(volta); }; volta(); }, () => {});
}
