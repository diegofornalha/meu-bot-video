// Cena de partida do motor Corte 3D: de onde vem a água de um poço. Troque por inteiro pela cena do pedido.
// O contrato está em generativo/CONTRATO-CORTE.md. Medidas em metros; y = 0 é o chão; a face cortada é z = 0.
export async function criar({ kit, THREE, duracao }) {
  const k = q => q * duracao;   // instantes em fração do vídeo: a cena cabe em qualquer duração
  kit.solo({
    x: [-16, 16], fundo: -26, profundidade: 9,
    camadas: [{ ate: -2, mat: 'terra' }, { ate: -6, mat: 'argila' }, { ate: -12.5, mat: 'rocha' }, { ate: -18.5, mat: 'areia-molhada' }, { mat: 'rocha', cor: '#55504c' }],
  });
  const casa = kit.casa({ x: -2.6, z: -3, largura: 8, fundo: 5, comodos: 2 });
  kit.arvore({ x: 5.6, z: -3.4, altura: 5.5, raiz: 2.2 }); kit.arvore({ x: -10, z: -5.5, altura: 6.5, semente: 3 }); kit.arvore({ x: 10.5, z: -6, altura: 6, semente: 5 });
  for (const s of casa.salas) kit.lampada({ x: s.x, y: s.y + 2.3, z: -2.2, forca: 7 });

  // a cozinha: bancada, pia, torneira e alguém enchendo um copo
  const [quarto, cozinha] = casa.salas;
  kit.bloco({ x: [cozinha.x - 0.3, cozinha.x + 1.6], y: [cozinha.y, cozinha.y + 0.88], z: [-3.4, -2.6], mat: '#5f8f95' }); kit.bloco({ x: [cozinha.x - 0.36, cozinha.x + 1.66], y: [cozinha.y + 0.88, cozinha.y + 0.95], z: [-3.45, -2.55], mat: '#f4f1ea' });
  kit.bloco({ x: [cozinha.x + 0.3, cozinha.x + 1], y: [cozinha.y + 0.95, cozinha.y + 0.99], z: [-3.2, -2.75], mat: 'metal' });
  kit.cano({ pontos: [[cozinha.x + 0.65, cozinha.y + 0.95, -3.3], [cozinha.x + 0.65, cozinha.y + 1.4, -3.3], [cozinha.x + 0.65, cozinha.y + 1.42, -2.95], [cozinha.x + 0.65, cozinha.y + 1.3, -2.92]], raio: 0.04, aberto: false });
  const fio = kit.cano({ pontos: [[cozinha.x + 0.65, cozinha.y + 1.3, -2.92], [cozinha.x + 0.65, cozinha.y + 0.98, -2.92]], raio: 0.035, mat: 'agua', aberto: false });
  const moca = kit.pessoa({ x: cozinha.x - 0.75, z: -2.5, y: cozinha.y, vira: 1.2, camisa: '#e2a23a' });
  kit.bloco({ x: [quarto.x - 1.4, quarto.x + 0.8], y: [quarto.y, quarto.y + 0.42], z: [-4, -2.4], mat: 'madeira' }); kit.bloco({ x: [quarto.x - 1.35, quarto.x + 0.75], y: [quarto.y + 0.42, quarto.y + 0.62], z: [-3.95, -2.42], mat: '#4f79b8' }); kit.bloco({ x: [quarto.x - 1.3, quarto.x - 0.7], y: [quarto.y + 0.62, quarto.y + 0.76], z: [-3.7, -2.7], mat: '#ffffff' });

  // o poço: um cano aberto da bomba, na areia molhada, até a torneira
  const px = 2.6, tubo = kit.cano({ pontos: [[px, -16.6, 0.12], [px, -9, 0.12], [px, -1.1, 0.12], [px - 0.5, -0.6, 0.12], [cozinha.x + 1.2, -0.6, 0.12], [cozinha.x + 0.9, -0.4, 0.12], [cozinha.x + 0.9, 0.1, 0.12]], raio: 0.24, liquido: 'agua', velocidade: 2.6 });
  kit.bloco({ x: [px - 0.42, px + 0.42], y: [-0.1, 0.5], z: [-0.6, 0.3], mat: 'concreto' }); kit.bloco({ x: [px - 0.5, px + 0.5], y: [0.5, 0.6], z: [-0.68, 0.38], mat: 'metal' });
  kit.cano({ pontos: [[px, -18, 0.12], [px, -16.5, 0.12]], raio: 0.36, mat: 'metal', cor: '#d9a441', aberto: false });
  // a bolinha que viaja: o detalhe que a pessoa segue do fundo até a cozinha
  const gota = kit.malha(new THREE.SphereGeometry(0.2, 24, 18), kit.material('#ff7a1a', { brilho: 0.4 }));

  kit.camera([
    { t: 0, de: [cozinha.x + 2.4, 3.4, 9], para: [cozinha.x, 1.5, -2.5] },
    { t: k(0.17), de: [cozinha.x + 1.6, 2.6, 8], para: [cozinha.x + 0.3, 1.2, -2] },
    { t: k(0.34), de: [px + 4, -4.4, 12.5], para: [px - 0.4, -4.6, 0] },
    { t: k(0.52), de: [px + 3, -15, 10], para: [px - 0.2, -16.2, 0] },
    { t: k(0.62), de: [px + 2.2, -15.2, 9], para: [px - 0.2, -16, 0] },
    { t: k(0.84), de: [7, -4.5, 47], para: [0, -7.6, 0] },
    { t: duracao, de: [4, -5, 45], para: [0, -7.6, 0] },
  ]);
  kit.frase({ t: [k(0.01), k(0.2)], texto: 'De onde vem a água do poço?' });
  kit.etiqueta({ t: [k(0.27), k(0.38)], em: [px - 1.8, -3.9, 0.02], texto: 'Argila', lado: -1 });
  kit.etiqueta({ t: [k(0.46), k(0.62)], em: [px + 0.35, -17.2, 0.2], texto: 'Bomba', lado: 1 });
  kit.etiqueta({ t: [k(0.49), k(0.62)], em: [px - 1.9, -15.2, 0.02], texto: 'Areia cheia de água', lado: -1 });
  kit.frase({ t: [k(0.82), duracao + 1], onde: 'baixo', texto: 'Da chuva guardada no fundo até a torneira' });

  return {
    atualizar(t) {
      moca.bracos[0].rotation.x = -1.1 - 0.08 * Math.sin(t * 2); moca.bracos[1].rotation.x = -1.2;
      fio.grupo.scale.x = 1 + 0.12 * Math.sin(t * 23);
      const v = kit.passo(t, k(0.56), k(0.95)); gota.position.copy(tubo.em(v)); gota.position.z += 0.16; gota.visible = t > k(0.5);
    },
  };
}
