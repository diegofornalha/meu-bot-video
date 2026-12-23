// Cena de partida do motor Mecanismo desmontado: um redutor de velocidade se abre no ar, a câmera passa entre as
// engrenagens e tudo se encaixa de volta. Troque por inteiro pela cena do pedido. Contrato: generativo/CONTRATO-MECANISMO.md.
export async function criar({ kit, THREE, scene, duracao }) {
  const k = q => q * duracao; kit.estudio();
  // o trem: pinhão (entrada) → roda grande; no eixo dela, outro pinhão → roda de saída. 42/14 duas vezes = 9 para 1
  const entrada = kit.engrenagem({ dentes: 14, altura: 0.9, furo: 0.35, mat: 'aco', x: -4, y: 1 }), roda = kit.engrenagem({ dentes: 42, altura: 0.6, furo: 0.35, raios: 5, mat: 'ouro', y: 1.15 }), pinhao = kit.engrenagem({ dentes: 14, altura: 0.9, furo: 0.35, mat: 'aco', y: 2.2 }), saida = kit.engrenagem({ dentes: 42, altura: 0.6, furo: 0.35, raios: 6, mat: 'cobre', y: 2.35 });
  kit.engata(entrada, roda, 0); kit.noEixo(roda, pinhao); kit.engata(pinhao, saida, Math.PI);
  // cada engrenagem leva o seu eixo
  kit.eixo({ raio: 0.35, altura: 3, y: -2.2, em: entrada.grupo }); kit.eixo({ raio: 0.35, altura: 3.4, y: -0.95, em: roda.grupo }); kit.eixo({ raio: 0.35, altura: 3.2, em: saida.grupo });
  // a manivela sai primeiro: ela não passa pelo furo da tampa
  const manivela = kit.anel({ raio: 0.85, altura: 0.5, x: -4, y: 5.1, mat: 'ouro' }); kit.placa({ largura: 3.6, fundo: 0.9, altura: 0.3, canto: 0.44, x: 1.2, y: 0.5, mat: 'preto', em: manivela }); kit.eixo({ raio: 0.32, altura: 1.3, x: 2.5, y: 0.8, mat: 'rubi', em: manivela });
  // a carcaça, a tampa, os rolamentos e os parafusos
  const cantos = [[-7.9, -4], [5.5, -4], [-7.9, 4], [5.5, 4]];
  kit.placa({ largura: 16, fundo: 10.6, altura: 0.5, canto: 1.6, x: -1.2, furos: [[-2.8, 0, 0.5]], mat: '#b3202c' }); const parede = kit.placa({ largura: 16, fundo: 10.6, altura: 2.9, canto: 1.6, parede: 0.5, x: -1.2, y: 0.5, mat: '#b3202c' });
  const tampa = kit.placa({ largura: 16, fundo: 10.6, altura: 0.45, canto: 1.6, x: -1.2, y: 3.4, furos: [[-2.8, 0, 1.15], ...cantos.map(([x, z]) => [x + 1.2, z, 0.26])], mat: '#b3202c' });
  const rola = kit.rolamento({ raio: 1.12, furo: 0.36, x: -4, y: 3.4 }), parafusos = cantos.map(([x, z]) => kit.parafuso({ x, z, y: 3.86, altura: 1.6 }));
  for (const [x, z] of cantos) kit.anel({ raio: 0.62, furo: 0.24, altura: 2.85, x: x + 1.2, y: 0, z, mat: '#b3202c', em: parede });
  const motor = new THREE.Group(); scene.add(motor); kit.anel({ raio: 2.4, altura: 3.6, x: -4, y: -3.7, mat: 'grafite', em: motor }); for (let i = 0; i < 9; i++) kit.anel({ raio: 2.62, furo: 2.3, altura: 0.16, x: -4, y: -3.4 + i * 0.36, mat: 'aco', em: motor });

  // duas saídas: a caixa (que só volta no fim) e o miolo (que volta antes do close, para as rodas girarem engrenadas)
  const caixa = kit.explode([{ obj: manivela, para: [0, 14.5, 0] }, { obj: parafusos, para: [0, 13.5, 0], voltas: 5 }, { obj: rola, para: [0, 12.2, 0] }, { obj: tampa, para: [0, 10.2, 0] }]);
  const miolo = kit.explode([{ obj: saida, para: [0, 5.8, 0] }, { obj: [roda, pinhao], para: [0, 2.8, 0] }, { obj: motor, para: [0, -3.2, 0] }]);
  kit.camera([
    { t: 0, de: [24, 19, 37], para: [-1.2, 1, 0], lente: 36 }, { t: k(0.1), de: [21, 17, 36], para: [-1.2, 1.6, 0], lente: 36 },
    { t: k(0.36), de: [15, 19, 53], para: [-1.2, 6, 0], lente: 36 }, { t: k(0.44), de: [11, 19, 53], para: [-1.2, 6, 0], lente: 36 },
    { t: k(0.58), de: [5, 11, 14], para: [-1, 1.6, 0], lente: 36 }, { t: k(0.74), de: [-7, 11.5, 12.5], para: [-2, 1.8, 0], lente: 36 },
    { t: duracao, de: [24, 19, 37], para: [-1.2, 1, 0], lente: 36 },
  ]);
  kit.frase({ t: [k(0.01), k(0.16)], onde: 'baixo', texto: 'Como trocar velocidade por força?' });
  for (const [em, texto, lado] of [[() => [3, tampa.position.y + 0.3, 5.2], 'Tampa', 1], [() => [-1, saida.grupo.position.y + 0.4, 2.6], 'Roda de saída', 1], [() => [-1.8, motor.position.y - 2, 1.2], 'Motor', 1]]) kit.etiqueta({ t: [k(0.33), k(0.46)], em, texto, lado });
  kit.etiqueta({ t: [k(0.55), k(0.65)], em: [0.6, 3.1, 1.2], texto: 'Este gira 3 vezes…', lado: 1 }); kit.etiqueta({ t: [k(0.67), k(0.78)], em: [-1.4, 2.95, 2.7], texto: '…para este girar uma', lado: 1 });
  return {
    atualizar(t) {
      miolo(kit.passo(t, k(0.2), k(0.36)) * (1 - kit.passo(t, k(0.44), k(0.54)))); caixa(kit.passo(t, k(0.07), k(0.3)) * (1 - kit.passo(t, k(0.76), k(0.96))));
      // com as peças soltas o trem para; no total a entrada dá 9 voltas e a saída 1, então o fim emenda no começo
      kit.gira(entrada, Math.PI * 2 * 9 * kit.passo(t, k(0.52), duracao)); rola.gira(saida.angulo); manivela.rotation.y = saida.angulo;
    },
  };
}
