// O filtro ASCII do palco: lê o quadro que a cena desenhou e o redesenha em caracteres, uma célula por caractere.
// A conta de qual caractere e qual cor (celulas) é pura e roda também no Node, para o teste.

export const RAMPA = ' .:-=+*#%@';
export const PADRAO = {
  colunas: 96,            // caracteres por linha; mais colunas = letra menor e mais detalhe
  rampa: RAMPA,           // do mais escuro para o mais claro; o primeiro costuma ser espaço
  cor: 'cena',            // 'cena' = cada caractere na cor da cena; ou uma cor fixa ('#39ff88')
  fundo: '#000000',
  contraste: 1.15,        // > 1 separa mais o claro do escuro
  brilho: 1.0,            // multiplica a cor de cada caractere (só com cor: 'cena')
  inverter: false,        // true: fundo claro com letra escura (o caractere mais cheio vai para o escuro)
  negrito: true,
  fonte: 'ui-monospace, Menlo, "DejaVu Sans Mono", "Liberation Mono", monospace',
};

/** A grade que cabe no quadro: célula com a proporção de uma letra monoespaçada (0,6 de largura por 1 de altura). */
export function grade(largura, altura, colunas) {
  const col = Math.max(8, Math.min(400, Math.round(colunas))), celL = largura / col, celA = celL / 0.6;
  return { colunas: col, linhas: Math.max(4, Math.round(altura / celA)), celL, celA: altura / Math.max(4, Math.round(altura / celA)) };
}

const limita = v => v < 0 ? 0 : v > 1 ? 1 : v;

/**
 * De um quadro pequeno (RGBA, colunas × linhas) para o índice do caractere e a cor de cada célula.
 * Devolve { indices: Uint8Array, cores: Uint8ClampedArray (RGB por célula) }.
 */
export function celulas(rgba, colunas, linhas, { rampa = RAMPA, contraste = 1, brilho = 1, inverter = false } = {}) {
  const n = colunas * linhas, indices = new Uint8Array(n), cores = new Uint8ClampedArray(n * 3), ult = rampa.length - 1;
  for (let i = 0; i < n; i++) {
    const r = rgba[i * 4], g = rgba[i * 4 + 1], b = rgba[i * 4 + 2];
    let lum = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
    lum = limita((lum - 0.5) * contraste + 0.5);
    indices[i] = Math.round((inverter ? 1 - lum : lum) * ult);
    // a cor vai na cor "cheia" da célula: a forma já está no caractere, então o tom é levado ao máximo do canal mais forte
    const m = Math.max(r, g, b, 1), k = (inverter ? 150 : 255) / m * brilho;
    cores[i * 3] = r * k; cores[i * 3 + 1] = g * k; cores[i * 3 + 2] = b * k;
  }
  return { indices, cores };
}

/** O pintor da página: desenha(origem) redesenha o canvas `destino` em caracteres a partir de `origem` (outro canvas). */
export function criarAscii(destino, largura, altura, opcoes = {}) {
  const o = { ...PADRAO, ...opcoes }, g = grade(largura, altura, o.colunas);
  destino.width = largura; destino.height = altura;
  const ctx = destino.getContext('2d');
  const pequeno = new OffscreenCanvas(g.colunas, g.linhas), pctx = pequeno.getContext('2d', { willReadFrequently: true });
  pctx.imageSmoothingEnabled = true; pctx.imageSmoothingQuality = 'high';
  // meio caminho: reduzir de uma vez de 1080 para 96 colunas pula pixels; em dois passos a célula vira a média dela
  const meio = new OffscreenCanvas(g.colunas * 4, g.linhas * 4), mctx = meio.getContext('2d');
  mctx.imageSmoothingEnabled = true; mctx.imageSmoothingQuality = 'high';
  const tamanho = Math.max(4, g.celA * 0.98);
  return {
    grade: g, opcoes: o,
    desenha(origem) {
      mctx.drawImage(origem, 0, 0, meio.width, meio.height);
      pctx.drawImage(meio, 0, 0, g.colunas, g.linhas);
      const { indices, cores } = celulas(pctx.getImageData(0, 0, g.colunas, g.linhas).data, g.colunas, g.linhas, o);
      ctx.fillStyle = o.fundo; ctx.fillRect(0, 0, largura, altura);
      ctx.font = `${o.negrito ? '700 ' : ''}${tamanho}px ${o.fonte}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      const fixa = o.cor !== 'cena'; if (fixa) ctx.fillStyle = o.cor;
      for (let y = 0, i = 0; y < g.linhas; y++) for (let x = 0; x < g.colunas; x++, i++) {
        const c = o.rampa[indices[i]]; if (!c || c === ' ') continue;
        if (!fixa) ctx.fillStyle = `rgb(${cores[i * 3]},${cores[i * 3 + 1]},${cores[i * 3 + 2]})`;
        ctx.fillText(c, (x + 0.5) * g.celL, (y + 0.5) * g.celA);
      }
    },
  };
}
