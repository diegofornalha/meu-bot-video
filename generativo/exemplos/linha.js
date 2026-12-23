// Cena de exemplo do motor Linha do tempo: o Brasil, do descobrimento a Brasília (16 s).
// Troque tudo pela história do pedido. O contrato está em CONTRATO-LINHA.md.
export async function criar() {
  return {
    pais: 'Brasil',
    chegada: { de: [-9, 38.7] },   // o avião vem de Lisboa
    bandeira(g, l, a) {
      g.fillStyle = '#009c3b'; g.fillRect(0, 0, l, a);
      g.fillStyle = '#ffdf00'; g.beginPath(); g.moveTo(l / 2, a * 0.09); g.lineTo(l * 0.93, a / 2); g.lineTo(l / 2, a * 0.91); g.lineTo(l * 0.07, a / 2); g.fill();
      g.fillStyle = '#002776'; g.beginPath(); g.arc(l / 2, a / 2, a * 0.25, 0, 7); g.fill();
      g.save(); g.clip(); g.strokeStyle = '#ffffff'; g.lineWidth = a * 0.045; g.beginPath(); g.arc(l * 0.44, a * 0.97, a * 0.5, 0, 7); g.stroke(); g.restore();
    },
    recortes: [
      { emoji: '⛵', x: 0.74, y: 0.62, tamanho: 380, giro: 6 },
      { emoji: '👑', x: 0.3, y: 0.36, tamanho: 330, giro: -10 },
      { emoji: '🏛️', x: 0.52, y: 0.5, tamanho: 430 },
    ],
    foto: { legenda: 'como chegamos aqui?', nota: 'Brasil' },
    anos: [
      { ano: 1500, texto: 'Cabral chega à Bahia' },
      { ano: 1822, texto: 'Independência' },
      { ano: 1888, texto: 'Fim da escravidão' },
      { ano: 1889, texto: 'República' },
      { ano: 1960, texto: 'Brasília é a capital' },
    ],
    fonte: 'Fonte: Arquivo Nacional',
  };
}
