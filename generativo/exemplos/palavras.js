// Cena de exemplo do motor Palavras e cartões: ler mais, dez páginas por vez (20 s). Troque tudo pela história do pedido.
// O contrato está em CONTRATO-PALAVRAS.md.
export async function criar() {
  return {
    falas: [
      { de: 0.2, cor: 'coral', texto: 'Quer ler *mais,* | mas nunca sobra *tempo?*', cartao: { tipo: 'conversa', nome: 'Clube do livro', mensagens: [{ texto: 'Terminou o livro?' }, { eu: true, texto: 'Ainda no primeiro capítulo…' }] } },
      { de: 3.4, cor: 'sol', texto: 'Comece com *dez páginas* por dia.', cartao: { tipo: 'numero', valor: 10, texto: 'páginas por dia' } },
      { de: 6.2, cor: 'azul', texto: 'No café, | no ônibus, | antes de *dormir.*', cartao: { tipo: 'passos', itens: [{ icone: 'xicara', texto: 'No café' }, { icone: 'onibus', texto: 'No ônibus' }, { icone: 'lua', texto: 'Antes de dormir' }] } },
      { de: 9.8, cor: 'rosa', texto: 'Sem *pressa,* | sem *culpa.*', cartao: { tipo: 'icones', itens: [{ icone: 'relogio', texto: 'Pressa' }, { icone: 'alvo', texto: 'Culpa' }] } },
      { de: 12.8, cor: 'verde', texto: 'Em um ano, são *3.650* páginas.', cartao: { tipo: 'grafico', titulo: 'Páginas lidas', barras: [{ texto: '1 mês', valor: 300 }, { texto: '6 meses', valor: 1800 }, { texto: '1 ano', valor: 3650 }] } },
      { de: 16.2, cor: 'lilas', texto: 'Escolha um livro. | *Comece hoje.*', cartao: { tipo: 'botao', icone: 'livro', titulo: 'Meu próximo livro', texto: 'página 1', botao: 'Começar a ler', depois: 'Lendo' } },
    ],
  };
}
