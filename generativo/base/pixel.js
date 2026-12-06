// O filtro de pixels do motor combinado: o quadro da cena reduzido a poucos pixels grandes e poucas cores.
// (O motor "pixel" é outra coisa: a skill pixelcore, com luz calculada. Aqui é só o visual, por cima da cena 3D.)
// A conta das cores (posterizar) é pura e roda também no Node, para o teste.

export const PADRAO = {
  largura: 135,   // pixels de arte na largura do quadro (1080 / 135 = blocos de 8); menos = blocos maiores
  niveis: 6,      // tons por canal de cor (2 = cartaz de 8 cores; 8 = suave)
};

/**
 * Reduz as cores de cada pixel a poucos tons. O brilho (o canal mais forte) vai ao degrau mais próximo entre `niveis`,
 * e cada canal guarda a proporção dele para o mais forte, também em degraus: a cor fica da família da original (azul
 * continua azul no escuro), em vez de cada canal arredondar para um lado e a sombra virar verde ou cinza.
 * Mexe no próprio array (RGBA); o alfa não muda.
 */
export function posterizar(rgba, niveis) {
  const n = Math.max(2, Math.min(32, Math.round(niveis))) - 1;
  for (let i = 0; i < rgba.length; i += 4) {
    const m = Math.max(rgba[i], rgba[i + 1], rgba[i + 2]);
    if (!m) continue;
    const brilho = Math.round(m / 255 * n) / n * 255;
    for (let c = 0; c < 3; c++) rgba[i + c] = Math.round(Math.round(rgba[i + c] / m * n) / n * brilho);
  }
  return rgba;
}

/** O tamanho do quadro pequeno: `largura` pixels de arte, com blocos quadrados. */
export function gradeDePixels(largura, altura, pixelsNaLargura) {
  const l = Math.max(16, Math.min(largura, Math.round(pixelsNaLargura)));
  return { l, a: Math.max(1, Math.round(altura * l / largura)) };
}

/** O pintor da página: desenha(origem) devolve um canvas pequeno com o quadro em pixels (amplie sem suavizar). */
export function criarPixel(largura, altura, opcoes = {}) {
  const o = { ...PADRAO, ...opcoes }, g = gradeDePixels(largura, altura, o.largura);
  const meio = new OffscreenCanvas(Math.min(largura, g.l * 4), Math.min(altura, g.a * 4)), mctx = meio.getContext('2d');
  const pequeno = new OffscreenCanvas(g.l, g.a), pctx = pequeno.getContext('2d', { willReadFrequently: true });
  for (const c of [mctx, pctx]) { c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high'; }
  return {
    grade: g, opcoes: o,
    desenha(origem) {
      mctx.drawImage(origem, 0, 0, meio.width, meio.height); pctx.drawImage(meio, 0, 0, g.l, g.a);
      const img = pctx.getImageData(0, 0, g.l, g.a); posterizar(img.data, o.niveis); pctx.putImageData(img, 0, 0);
      return pequeno;
    },
  };
}
