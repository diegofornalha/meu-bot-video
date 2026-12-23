// Cena de exemplo do motor Mapa animado: a viagem de Cabral, de Lisboa a Porto Seguro, em 1500 (12 s).
// Troque tudo pela história do pedido. O contrato está em CONTRATO-MAPA.md.
const LISBOA = [-9.1, 38.7], CABO_VERDE = [-24, 16], PORTO_SEGURO = [-39.1, -16.4];

export async function criar() {
  return {
    camera: [
      { t: 0, lon: -8, lat: 37, vao: 34, giro: 2 },
      { t: 3, lon: -10, lat: 35, vao: 38, giro: 1 },
      { t: 5.4, lon: -24, lat: 12, vao: 84, giro: -2, corre: 2.2 },   // abre: o Atlântico inteiro
      { t: 8.4, lon: -44, lat: -13, vao: 46, giro: -3, corre: 2 },    // chega ao Brasil
      { t: 12, lon: -45, lat: -13, vao: 40, giro: -2 },
    ],
    camadas: [
      { tipo: 'pais', nome: 'Portugal', cor: '#39d353', de: 0.4, ate: 3.6 },
      { tipo: 'pais', nome: 'Brasil', cor: '#39d353', alfa: 0.4, de: 8.2 },
      { tipo: 'pulso', lon: LISBOA[0], lat: LISBOA[1], raio: 3, cor: '#ffb02e', de: 0.8, ate: 3.4 },
      { tipo: 'nome', texto: 'Lisboa', lon: -4.5, lat: 41.5, de: 1.1, ate: 3.4 },
      { tipo: 'titulo', texto: '9 de março de 1500', y: 0.24, tamanho: 96, brilho: '#ff8a1f', de: 1.6, ate: 3.6 },
      { tipo: 'rota', pontos: [LISBOA, CABO_VERDE, [-31, -3], PORTO_SEGURO], cor: '#ffe08a', emoji: '⛵', tamanho: 110, de: 2.8, dura: 5.6 },
      { tipo: 'nome', texto: 'Cabo Verde', lon: -13, lat: 14, de: 5, ate: 7 },
      { tipo: 'anel', lon: PORTO_SEGURO[0], lat: PORTO_SEGURO[1], raio: 3.4, de: 8.8 },
      { tipo: 'contador', valor: 44, sufixo: ' dias', antes: 'a travessia levou', y: 0.27, brilho: '#ff8a1f', de: 9.2 },
      { tipo: 'fonte', texto: 'Fonte: carta de Pero Vaz de Caminha, 1500', de: 9.4 },
    ],
    legendas: [
      [0.3, 3.2, 'Treze navios saem de Lisboa rumo às Índias'],
      [3.6, 7.8, 'Eles passam por Cabo Verde e abrem a rota para o oeste'],
      [8.4, 11.8, 'Em 22 de abril avistam terra no sul da Bahia'],
    ],
  };
}
