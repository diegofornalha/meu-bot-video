// Cena de partida do motor Fachada que se abre: um hotel visto de fora, aberto em duas metades, andar por andar, e
// fechado de novo. Troque por inteiro pela cena do pedido. O contrato está em generativo/CONTRATO-ABRE.md.
export async function criar({ kit, duracao }) {
  const k = q => q * duracao;
  kit.ceu(); kit.cidade({ z: [-120, -30], livre: [-16, 16] });
  // o chão, com o subsolo do hotel dentro dele, e a praça da frente que recua quando a fachada abre
  kit.solo({ x: [-70, 70], fundo: -34, profundidade: 130, topo: null, ondas: 0.15, camadas: [{ ate: -0.35, mat: 'concreto' }, { ate: -6, mat: 'terra' }, { mat: 'rocha' }], vazios: [{ forma: 'retangulo', x: 0, y: -5, largura: 16, altura: 5.2, fundura: 9.2, parede: 'concreto', espessura: 0.3 }] });
  const praca = kit.bloco({ x: [-70, 70], y: [-0.3, 0.02], z: [0, 60], mat: 'concreto', cor: '#c9c2b4' }); kit.corte(praca, { eixo: 'z', de: 61, ate: 0, t: [k(0.12), k(0.3)], volta: [k(0.86), k(0.97)] });
  for (const [x, z, s] of [[-13, -4, 1], [13, -5, 2], [-20, -7, 3], [20, -6, 4]]) kit.arvore({ x, z, altura: 6, semente: s });

  const hotel = kit.torre({ base: -5, largura: 16, fundo: 9, andares: [
    { altura: 5, parede: '#8d9aa0', piso: 'concreto', luz: '#cfe6ff' }, { altura: 5, parede: '#efdcbf', piso: 'azulejo' }, { altura: 4, parede: '#9c4f41', piso: 'madeira' },
    { altura: 3.6, parede: '#cfe0e4' }, { altura: 3.6, parede: '#e9d8c2' }, { altura: 3.6, parede: '#d5e0c6' }] });
  const [maquinas, saguao, salao, ...quartos] = hotel.andares, andam = [];
  // embaixo, as máquinas; no saguão, a recepção; em cima, o restaurante e os quartos
  for (const x of [-5, 0, 5]) kit.movel('maquina', { x, y: maquinas.y, z: -3.2, cor: x ? '#3f7f6a' : '#c9862f' });
  kit.cano({ pontos: [[-7.4, -1.4, -2.4], [7.4, -1.4, -2.4]], raio: 0.22, liquido: 'agua', velocidade: 2 }); kit.cano({ pontos: [[-7.4, -2, -5], [7.4, -2, -5]], raio: 0.16, mat: 'cobre', aberto: false });
  andam.push([kit.pessoa({ y: maquinas.y, z: -1.2, camisa: '#e08b2c' }), -4, 0.7]);
  kit.movel('balcao', { x: 3.8, y: saguao.y, z: -5.5 }); kit.pessoa({ x: 3.8, y: saguao.y, z: -6.4, camisa: '#27455c' }); kit.movel('sofa', { x: -4.6, y: saguao.y, z: -4.6 }); kit.movel('sofa', { x: -6.6, y: saguao.y, z: -2.6, vira: 1.57, cor: '#a8553f' }); for (const x of [-7, -2.2, 7]) kit.movel('planta', { x, y: saguao.y, z: -6.5, escala: 1.6 });
  andam.push([kit.pessoa({ y: saguao.y, z: -1.8, camisa: '#7d5a94' }), -5, 0.9]);
  for (const [i, x] of [-5.4, -1.8, 1.8, 5.4].entries()) { kit.movel('mesaRedonda', { x, y: salao.y, z: -2.6 - (i % 2) * 2.2 }); for (const s of [-1, 1]) kit.movel('cadeira', { x: x + s * 0.95, y: salao.y, z: -2.6 - (i % 2) * 2.2, vira: -s * 1.57 }); }
  andam.push([kit.pessoa({ y: salao.y, z: -1, camisa: '#f4f1ea', calca: '#222222' }), -3, 0.8]);
  quartos.forEach((q, n) => { for (const s of [-1, 1]) { kit.movel('cama', { x: s * 5, y: q.y, z: -5.6, cor: ['#4f79b8', '#b8584a', '#5e8a4e'][n] }); kit.movel('estante', { x: s * 1.6, y: q.y, z: -8.6 }); kit.movel('planta', { x: s * 7, y: q.y, z: -2, escala: 1.2 }); kit.movel('escrivaninha', { x: s * 2.2, y: q.y, z: -3, vira: s * -0.6 }); } kit.bloco({ x: [-0.1, 0.1], y: [q.y, q.y + q.altura], z: [-9, -0.05], mat: '#f4efe6' }); });
  const topo = hotel.topo; kit.bloco({ x: [-5, 5], y: [topo, topo + 0.4], z: [-7, -2.5], mat: 'azulejo' }); kit.bloco({ x: [-4.6, 4.6], y: [topo + 0.38, topo + 0.43], z: [-6.6, -2.9], mat: 'agua' }); for (const x of [-7, -6, 6, 7]) kit.movel('espreguicadeira', { x, y: topo, z: -3.5 });

  kit.camera([
    { t: 0, de: [28, 29, 40], para: [0, 6.5, -4], lente: 40 }, { t: k(0.14), de: [20, 22, 43], para: [0, 6.8, -3], lente: 40 },
    { t: k(0.34), de: [3, 11, 58], para: [0, 7.5, -3], lente: 38 }, { t: k(0.4), de: [2, 12, 54], para: [0, 8, -3], lente: 38 },
    { t: k(0.51), de: [-1, 15.6, 11], para: [-3.6, 14, -5], lente: 38 }, { t: k(0.55), de: [-1, 15.2, 11], para: [-3.4, 13.8, -5], lente: 38 }, { t: k(0.62), de: [-0.5, 8.4, 11], para: [1.4, 6.6, -4], lente: 38 }, { t: k(0.65), de: [-0.2, 8.2, 11], para: [1.6, 6.5, -4], lente: 38 }, { t: k(0.71), de: [1, 4, 11.5], para: [3, 2.2, -5], lente: 38 }, { t: k(0.74), de: [1.2, 3.8, 11.5], para: [2.8, 2.1, -5], lente: 38 }, { t: k(0.8), de: [2, -1.4, 11.5], para: [0, -2.8, -3], lente: 40 }, { t: k(0.83), de: [2, -1.4, 12], para: [0, -2.7, -3], lente: 40 },
    { t: duracao, de: [27, 28, 41], para: [0, 6.5, -4], lente: 40 },
  ]);
  kit.frase({ t: [k(0.02), k(0.2)], onde: 'baixo', texto: 'O que há dentro de um hotel?' });
  for (const [a, b, em, texto, lado] of [[0.49, 0.58, [-5, quartos[1].y + 0.7, -4.7], 'Quartos', -1], [0.6, 0.68, [1.8, salao.y + 0.8, -4.8], 'Restaurante', 1], [0.695, 0.765, [3.8, saguao.y + 1.1, -5.2], 'Recepção', 1], [0.78, 0.86, [0, maquinas.y + 1.4, -2.6], 'Casa de máquinas', 1]]) kit.etiqueta({ t: [k(a), k(b)], em, texto, lado });
  return {
    atualizar(t) {
      hotel.abre(kit.passo(t, k(0.15), k(0.34)) * (1 - kit.passo(t, k(0.86), k(0.98))));
      for (const [p, x0, v] of andam) { p.grupo.rotation.y = Math.PI / 2; p.grupo.position.x = x0 + v * t; p.anda(t * v * 6); }
    },
  };
}
