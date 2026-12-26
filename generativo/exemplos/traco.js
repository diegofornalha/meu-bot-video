// Cena de exemplo do motor Traço único: uma laranja, do pé à mesa (16 s). Troque tudo pela história do pedido.
// O contrato está em CONTRATO-TRACO.md.
export async function criar() {
  return {
    acende: 1,   // a luz nasce quando a árvore dá fruto
    cenas: [
      { texto: 'Alguém planta.', desenho(l) { l.pessoa({ pose: 'empe', cabelo: 'coque', segura: 'regador' }); l.chao(30); l.flor({ petalas: 0, altura: 130 }); } },
      { texto: 'O tempo cuida.', desenho(l) { l.montanhas({ largura: 420 }); l.chao(20); l.arvore({ altura: 400, frutos: 7 }); } },
      { texto: 'A feira chega.', desenho(l) { l.caixote({ frutas: 4 }); l.chao(20); l.loja(); l.gato(); } },
      { texto: 'E a mesa agradece.', desenho(l) { l.pessoa({ pose: 'mesa', cabelo: 'cachos', mesa: 'xicara' }); l.luminaria({ atras: 200 }); } },
    ],
    fecho: 'É tudo a mesma linha.',
  };
}
