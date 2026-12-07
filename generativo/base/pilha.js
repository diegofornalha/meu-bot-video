// Sprite stacking: um objeto é uma tira de fatias vistas de cima (a do chão à esquerda, o teto à direita). Desenhando as
// fatias de baixo para cima, cada uma girada pelo mesmo ângulo, achatada pela inclinação da câmera e levantada 1 px, o
// objeto parece 3D e gira em qualquer ângulo. A técnica é antiga nos jogos independentes; os números e as regras daqui
// vêm da skill sprite-stacking (Daniel White, MIT), a mesma que fatia as quatro vistas (views_to_slices.py).
// Tudo aqui é conta em vetores de pixels, sem navegador: o palco (palco-pilha.js) só carrega as imagens e cola o resultado.
//
// Uma pilha: { w, h, n, px }: n fatias de w × h; px é um Uint32Array de n·w·h pixels (0xAABBGGRR; alfa 0 = vazio).

const OPACO = 0xff000000;
/** '#rgb', '#rrggbb' ou [r, g, b] → pixel 0xFFBBGGRR. */
export function corParaPixel(cor) {
  if (Array.isArray(cor)) return (OPACO | ((cor[2] & 255) << 16) | ((cor[1] & 255) << 8) | (cor[0] & 255)) >>> 0;
  let s = String(cor || '').trim().replace(/^#/, '');
  if (s.length === 3) s = s.replace(/./g, c => c + c);
  if (!/^[0-9a-f]{6}$/i.test(s)) throw new Error(`cor inválida: ${cor} (use '#rrggbb' ou [r, g, b])`);
  const n = parseInt(s, 16);
  return (OPACO | ((n & 255) << 16) | (n & 0xff00) | (n >>> 16)) >>> 0;
}

/**
 * A tira de fatias de uma imagem (RGBA, larguraTotal × altura) vira uma pilha. A largura tem de dividir certinho pelo
 * número de fatias: mudar um sem o outro cortaria as fatias no meio sem avisar.
 */
export function deImagem(rgba, larguraTotal, altura, fatias) {
  const n = Math.round(Number(fatias));
  if (!(n >= 1 && n <= 256)) throw new Error('o número de fatias vai de 1 a 256');
  if (larguraTotal % n !== 0) throw new Error(`a tira tem ${larguraTotal} px de largura, que não divide por ${n} fatias: confira o --slices do fatiador`);
  if (rgba.length !== larguraTotal * altura * 4) throw new Error('a imagem da tira veio com tamanho errado');
  const w = larguraTotal / n, h = altura, px = new Uint32Array(n * w * h);
  for (let z = 0; z < n; z++) for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * larguraTotal + z * w + x) * 4;
    if (rgba[i + 3] >= 128) px[(z * h + y) * w + x] = (OPACO | (rgba[i + 2] << 16) | (rgba[i + 1] << 8) | rgba[i]) >>> 0;
  }
  return { w, h, n, px };
}

/**
 * Uma pilha feita por conta, sem imagem: cor(x, y, z) devolve a cor do voxel ('#rrggbb' ou [r, g, b]) ou nada (vazio).
 * x e y são da fatia (a frente do objeto aponta para +y, para baixo); z é a altura, 0 no chão.
 */
export function deVoxels(w, h, n, cor) {
  w = Math.round(w); h = Math.round(h); n = Math.round(n);
  if (!(w >= 1 && w <= 256 && h >= 1 && h <= 256 && n >= 1 && n <= 256)) throw new Error('a pilha vai de 1 a 256 em cada lado e em fatias');
  const px = new Uint32Array(n * w * h), feitas = new Map();
  for (let z = 0; z < n; z++) for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const c = cor(x, y, z); if (c === null || c === undefined || c === false) continue;
    const chave = Array.isArray(c) ? c.join(',') : c; let p = feitas.get(chave);
    if (p === undefined) { p = corParaPixel(c); feitas.set(chave, p); }
    px[(z * h + y) * w + x] = p;
  }
  return { w, h, n, px };
}

const valorDe = (v, z, n) => (typeof v === 'function' ? Number(v(z, n)) || 0 : 0);

/**
 * Desenha a pilha num quadro próprio, em pixels de arte. Devolve { w, h, px, ax, ay, fatias }: (ax, ay) é o ponto do
 * quadro que vai em cima do ponto de apoio no chão (o centro da fatia 0).
 *   giro         ângulo em radianos (0 = a frente do objeto para baixo)
 *   squash       inclinação da câmera: 0,75 é a vista de cima inclinada; 1 olha reto para baixo; abaixo de 0,6 o teto vira lasca
 *   espacamento  quanto cada fatia sobe, em px de arte (1; 0 desenha chapado, 2,5 separa as camadas)
 *   alturas(z)   a altura de cada fatia, em fatias (padrão z); null = a fatia ainda não aparece. É como o objeto cresce
 *                do chão: as fatias chegam uma a uma, de baixo para cima
 *   desvioX(z), desvioY(z)  deslocamento de cada fatia em px: balanço de planta (0 no chão), inclinação de quem salta
 *   contorno     cor do traço de 1 px em volta do objeto pronto (nunca fatia a fatia), ou null para sem traço
 * O centro de giro é simétrico, (w − 1) / 2 e (h − 1) / 2 com arredondamento ao pixel mais próximo: com o piso de w / 2
 * o objeto treme meio pixel a cada 90°.
 */
export function desenharPilha(pilha, { giro = 0, squash = 0.75, espacamento = 1, alturas = null, desvioX = null, desvioY = null, contorno = '#16161d' } = {}) {
  const { w, h, n, px } = pilha;
  const sq = Math.min(1, Math.max(0.2, Number(squash) || 0.75)), esp = Math.max(0, Number(espacamento) || 0);
  const R = Math.ceil(Math.hypot(w, h) / 2) + 1;
  const sobe = new Array(n), dx = new Array(n), dy = new Array(n);
  let topo = 0, fundo = 0, lado = 0;
  for (let z = 0; z < n; z++) {
    const a = alturas ? alturas(z, n) : z;
    if (a === null || a === undefined || a === false || !(Number(a) >= 0)) { sobe[z] = null; continue; }   // fatia que ainda não chegou
    sobe[z] = Math.round(Number(a) * esp);
    dx[z] = valorDe(desvioX, z, n); dy[z] = valorDe(desvioY, z, n);
    topo = Math.max(topo, sobe[z] - dy[z]); fundo = Math.max(fundo, dy[z] - sobe[z]); lado = Math.max(lado, Math.abs(dx[z]));
  }
  const ry = Math.ceil(R * sq) + 1, mx = Math.ceil(lado) + 2;
  const W = 2 * (R + mx) + 1, H = Math.ceil(topo) + Math.ceil(fundo) + 2 * ry + 3;
  const ax = R + mx, ay = Math.ceil(topo) + ry + 1;
  const saida = new Uint32Array(W * H);
  const cos = Math.cos(giro), sin = Math.sin(giro), cx = (w - 1) * 0.5, cy = (h - 1) * 0.5;
  for (let z = 0; z < n; z++) {
    if (sobe[z] === null) continue;
    const base = z * w * h, ox = ax + dx[z], oy = ay - sobe[z] + dy[z];
    const y0 = Math.max(0, Math.floor(oy - ry)), y1 = Math.min(H - 1, Math.ceil(oy + ry));
    const x0 = Math.max(0, Math.floor(ox - R)), x1 = Math.min(W - 1, Math.ceil(ox + R));
    for (let Y = y0; Y <= y1; Y++) {
      const v0 = (Y - oy) / sq;
      for (let X = x0; X <= x1; X++) {
        const u0 = X - ox;
        // a fatia girada por `giro` e achatada: o pixel do quadro volta ao da fatia pela rotação inversa
        const sx = Math.round(u0 * cos + v0 * sin + cx), sy = Math.round(-u0 * sin + v0 * cos + cy);
        if (sx < 0 || sx >= w || sy < 0 || sy >= h) continue;
        const p = px[base + sy * w + sx];
        if (p !== 0) saida[Y * W + X] = p;
      }
    }
  }
  if (contorno !== null && contorno !== false) tracarContorno(saida, W, H, corParaPixel(contorno));
  return { w: W, h: H, px: saida, ax, ay, fatias: n };
}

/** Um traço de 1 px em volta do que está desenhado (vizinhos de cima, de baixo e dos lados), uma vez, no objeto pronto. */
export function tracarContorno(px, W, H, cor) {
  const borda = [];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x; if (px[i] !== 0) continue;
    if ((x > 0 && px[i - 1] !== 0) || (x < W - 1 && px[i + 1] !== 0) || (y > 0 && px[i - W] !== 0) || (y < H - 1 && px[i + W] !== 0)) borda.push(i);
  }
  for (const i of borda) px[i] = cor;
  return borda.length;
}

/**
 * A sombra no chão: a união do que todas as fatias cobrem, chapada (sem subir), girada e achatada como o objeto.
 * Devolve um quadro como o de desenharPilha, pintado de uma cor só, para o palco colar meio transparente e deslocado.
 */
export function sombraDaPilha(pilha, { giro = 0, squash = 0.75, cor = '#000000' } = {}) {
  const { w, h, n, px } = pilha, pe = new Uint32Array(w * h), tinta = corParaPixel(cor);
  for (let z = 0; z < n; z++) for (let i = 0; i < w * h; i++) if (px[z * w * h + i] !== 0) pe[i] = tinta;
  return desenharPilha({ w, h, n: 1, px: pe }, { giro, squash, espacamento: 0, contorno: null });
}

/** A caixa do que está desenhado num quadro: { x0, y0, x1, y1, largura, altura } ou null se está vazio. */
export function caixaDoDesenho({ w, h, px }) {
  let x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (px[y * w + x] !== 0) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  return x1 < 0 ? null : { x0, y0, x1, y1, largura: x1 - x0 + 1, altura: y1 - y0 + 1 };
}

/**
 * Quantos pixels de tela vale um pixel de arte: um inteiro que divide a largura e a altura do vídeo (senão os pixels
 * saem de tamanhos diferentes). A skill pede de 4 a 6 em vídeo de 1080p; abaixo de 3 a arte fica miúda demais.
 */
export function escalaDaArte(pedida, largura, altura) {
  const serve = e => largura % e === 0 && altura % e === 0;
  const e = Math.round(Number(pedida));
  if (e >= 2 && e <= 12 && serve(e)) return e;
  for (const c of [4, 5, 6, 3, 8, 2]) if (serve(c)) return c;
  return 1;
}
