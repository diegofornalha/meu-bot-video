// Cena de exemplo do motor Mapa em quadrinhos: uma história inventada (16 s). Os tempos são em segundos.
// Troque tudo pela história do pedido. O contrato está em CONTRATO-ILHA.md.
export async function criar() {
  return {
    lugar: 'Ilha do Cochilo',
    alfinetes: [[-95, 10], [70, -30], [30, 45]],
    bandeira(g, l, a) { g.fillStyle = '#f2a03a'; g.fillRect(0, 0, l, a); g.fillStyle = '#fffdf5'; g.beginPath(); g.arc(l / 2, a / 2, a * 0.28, 0, 7); g.fill(); },
    elenco: [
      { chapeu: 'quepe', bigode: true, cabelo: '#6b6b6b' },
      { chapeu: 'palha', cabelo: '#3a2a1e' },
      { chapeu: 'capacete' },
    ],
    cenas: [
      { de: 0, tipo: 'mapa', zoom: [1.35, 0.95], enxame: { emoji: '⛵', quantos: 40 } },
      { de: 2.4, tipo: 'mapa', zoom: [0.95, 1.05], pergunta: '?' },
      { de: 4, tipo: 'numeros', linhas: [{ valor: 40, texto: 'barcos', emoji: '⛵' }, { valor: 12, texto: 'mapas', emoji: '🗺️' }, { valor: 0, texto: 'moradores', emoji: '🏠' }] },
      { de: 7.6, tipo: 'mapa', mar: 'escuro', zoom: [0.6, 1.05], alvo: true },
      { de: 9.2, tipo: 'sala', quem: 0, fala: 'Quem desenhou este mapa?' },
      { de: 11.2, tipo: 'sala', quem: 1, fala: 'Eu, senhor. No almoço.' },
      { de: 13.2, tipo: 'sala', quem: 1, fala: 'Aquilo é molho.' },
      { de: 14.6, tipo: 'fora', quem: 1 },
    ],
    legendas: [
      [0.1, 2.3, 'Quarenta barcos procuram uma ilha'], [2.5, 3.9, 'E ninguém acha'],
      [4.2, 7.4, 'Quarenta barcos, doze mapas, nenhum morador'], [7.7, 9.1, 'Até alguém perguntar'],
    ],
  };
}
