// Cena de exemplo do motor Frase que vira cena: uma padaria inventada (18 s). Troque tudo pela história do pedido.
// O contrato está em CONTRATO-FRASE.md.
export async function criar() {
  return {
    frase: 'Uma padeira que ainda anota cada encomenda num caderno.',
    legendas: { frase: 'Escreva uma frase.', cena: 'Ela vira uma cena.', historias: 'Escolha uma de 3 histórias.', estilos: 'Troque o estilo.', nota: 'A mesma cena, sem recomeçar', ok: 'Tudo no lugar.' },
    historias: [{ nome: 'O caderno sem fim', x: 800, y: 660, perto: 2.4 }, { nome: 'Uma contra a fila' }, { nome: 'Antes do sol', x: 800, y: 330, perto: 1.75 }],
    paleta: { fundo: '#f6dfc6', chao: '#e6c39d', mesa: '#a8683f', mesa2: '#824d2d', pele: '#a86f4c', cabelo: '#33231c', gola: '#d9694a', pao: '#d9964a', prateleira: '#a8683f' },
    desenho(p, t, { calma, surge }) {
      p.chao(); p.relogio({ calma });
      // a prateleira com os pães, à direita
      p(p.ret(1270, 300, 270, 22, 8), 'prateleira'); p(p.ret(1270, 470, 270, 22, 8), 'prateleira');
      for (const [x, y] of [[1330, 270], [1435, 270], [1380, 440], [1485, 440]]) { p(p.oval(x, y, 50, 30), 'pao'); for (const d of [-18, 6]) p(p.curva([[x + d, y - 14], [x + d + 12, y + 6]]), 'claro', 5); }
      p.pessoa({ calma, surge, cabelo: 'coque' });
      p.mesa(); p.caderno(); p.bracos({ calma, surge }); p.celular({ calma }); p.caneca();
    },
    etapas: ['Pedido', 'Forno', 'Entrega'],
    oferta: { quem: 'Padaria de exemplo', valor: 'Fornada', prazo: 'às 7h', destaque: 'Encomende até a véspera', nota: 'retirada no balcão', condicoes: ['Textos de exemplo:', 'troque pelos do pedido.'], endereco: 'exemplo.com' },
  };
}
