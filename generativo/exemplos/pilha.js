// Cena de partida do motor de sprite stacking: uma casinha que nasce do chão, pinheiros balançando e um carrinho dando a
// volta, tudo em pilhas de fatias. Aqui as pilhas são feitas por conta (pilhas.deVoxels) só para o exemplo funcionar sem
// nada baixado; no vídeo de verdade o objeto principal vem das quatro vistas, fatiadas com `node fatiar.mjs` e carregadas
// com pilhas.carregar('pilhas/nome.png', fatias). Troque por inteiro pela cena do pedido; o contrato está em
// generativo/CONTRATO-PILHA.md.

// escala: quantos pixels de tela vale um pixel de arte (4 a 6 em 1080p); fundo: a cor atrás de tudo
export const arte = { escala: 5, fundo: '#243b3a' };

export async function criar({ pilhas, largura, altura, duracao, aleatorio }) {
  // casa: paredes creme com janelas e porta, telhado de duas águas vermelho (a frente aponta para +y)
  const casa = pilhas.deVoxels(40, 34, 34, (x, y, z) => {
    if (z < 2) return '#7a6a58';                                             // alicerce
    if (z < 20) {
      if (x < 3 || x > 36 || y < 3 || y > 30) return null;
      const parede = x === 3 || x === 36 || y === 3 || y === 30;
      if (!parede) return z === 19 ? '#d9c9a8' : null;                        // oca por dentro, com laje
      if (y === 30 && x >= 17 && x <= 22 && z < 13) return '#6b3f2a';         // porta
      const janela = z >= 9 && z <= 14 && ((x >= 8 && x <= 12) || (x >= 27 && x <= 31) || (y >= 12 && y <= 20));
      if (janela && (y === 30 || y === 3 || x === 3 || x === 36)) return '#7fd4e8';
      return z % 6 === 0 ? '#e2d3b2' : '#efe2c4';
    }
    const k = z - 20, m = 1 + k;                                              // telhado: encolhe a cada fatia
    if (x < m || x > 39 - m) return null;
    if (k > 12) return null;
    return (x + z) % 5 === 0 ? '#a83a32' : '#c9483c';
  });
  // pinheiro: tronco e três saias de copa redondas
  const pinheiro = pilhas.deVoxels(21, 21, 30, (x, y, z) => {
    const d = Math.hypot(x - 10, y - 10);
    if (z < 7) return d < 2.2 ? '#6b4a2e' : null;
    const saia = (z - 7) % 8, raio = 9.5 - saia * 1.05 - Math.floor((z - 7) / 8) * 1.6;
    if (d > raio) return null;
    return d > raio - 1.3 ? '#1f6b3f' : (x + y + z) % 4 === 0 ? '#3fa35c' : '#2f8a4c';
  });
  // carrinho: a frente (faróis) aponta para +y
  const carro = pilhas.deVoxels(14, 24, 9, (x, y, z) => {
    if (z < 2) return ((y >= 3 && y <= 6) || (y >= 17 && y <= 20)) && (x <= 1 || x >= 12) ? '#1c1c22' : (x >= 1 && x <= 12 && z === 1 ? '#2a2a33' : null);
    if (z < 5) { if (x < 1 || x > 12) return null; if (y === 23 && (x === 2 || x === 3 || x === 10 || x === 11)) return '#fff3b0'; return x === 6 || x === 7 ? '#fafafa' : '#e9b12c'; }
    if (y < 7 || y > 16 || x < 2 || x > 11) return null;
    return z === 8 ? '#e9b12c' : '#8fd8ea';
  });

  const acaso = aleatorio(11);
  const cx = largura / 2, cy = altura * 0.56;
  const arvores = Array.from({ length: 9 }, (_, i) => {
    const a = (i / 9) * Math.PI * 2 + acaso() * 0.4, r = Math.min(largura, altura) * (0.36 + acaso() * 0.07);
    return { x: cx + Math.cos(a) * r * 1.05, y: cy + Math.sin(a) * r * 0.62, fase: acaso() * 6.28 };
  });
  const suave = k => 0.5 - 0.5 * Math.cos(Math.PI * Math.min(1, Math.max(0, k)));

  return {
    desenhar(q, t) {
      // o chão: gramado em faixas e a estradinha oval por onde o carro anda (pixels de arte, sem suavização)
      const c = q.ctx;
      for (let y = 0; y < altura; y += 6) { c.fillStyle = (y / 6) % 2 ? '#2f6b4a' : '#2a6145'; c.fillRect(0, y, largura, 6); }
      const rx = Math.min(largura, altura) * 0.27, ry = rx * 0.6;
      c.strokeStyle = '#8a8172'; c.lineWidth = 11; c.beginPath(); c.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); c.stroke();
      c.strokeStyle = '#a39a88'; c.lineWidth = 1; c.setLineDash([4, 5]); c.beginPath(); c.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); c.stroke(); c.setLineDash([]);

      // a casa nasce do chão nos primeiros segundos (as fatias chegam uma a uma) e gira devagar o vídeo inteiro
      // (a fatia acima da frente ainda não existe; as seis mais novas chegam um pouco abaixo do lugar e assentam)
      const frente = suave(t / 2.4) * (casa.n + 6);
      q.pilha(casa, { x: cx, y: cy, giro: t * 0.35, sombra: true, alturas: z => (z > frente ? null : Math.max(0, z - Math.max(0, 6 - (frente - z)) * 0.6)) });

      // pinheiros: a ponta balança, o pé fica preso (o desvio cresce com o quadrado da altura)
      for (const a of arvores) q.pilha(pinheiro, { x: a.x, y: a.y, giro: a.fase, sombra: true, desvioX: (z, n) => Math.sin(t * 1.7 + a.fase - z * 0.12) * 2.2 * (z / (n - 1)) ** 2 });

      // o carro dá a volta na estrada: a frente dele (+y) segue a direção do movimento
      const ang = t * 0.9, px = cx + Math.cos(ang) * rx, py = cy + Math.sin(ang) * ry;
      const vx = -Math.sin(ang) * rx, vy = Math.cos(ang) * ry;
      q.pilha(carro, { x: px, y: py, giro: Math.atan2(vy, vx) - Math.PI / 2, sombra: { dx: 1, dy: 2 } });
    },
    sobrepor(ctx, t, { largura: L, altura: A }) {
      const alfa = Math.min(1, Math.max(0, (t - 2.6) / 0.6)) * Math.min(1, Math.max(0, (duracao - 0.4 - t) / 0.6));
      if (alfa <= 0) return;
      ctx.globalAlpha = alfa; ctx.textAlign = 'center'; ctx.fillStyle = '#fdf6e3';
      ctx.font = `700 ${Math.round(L * 0.07)}px ui-monospace, Menlo, monospace`;
      ctx.fillText('sprite stacking', L / 2, A * 0.2);
    },
  };
}
