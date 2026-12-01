# O que mudou no meu-bot-video

Uma seção por versão, a mais nova em cima, em linguagem de quem usa. A versão é a do `modulos.json` (campo `versao`,
formato `x.y.z`, como no meu-bot): é por ela que o app mostra o botão **Atualizar** no módulo. Regra em `README.md` › Versões.

## 0.3.0 · 1 dez 2026
### Novo
- Dá para trabalhar em vários vídeos ao mesmo tempo: o agente atende até 3 pedidos juntos (as ideias de um vídeo enquanto escreve o roteiro de outro) e o que passar disso espera a vez. Saiu o aviso "o agente já está trabalhando em outro pedido".
- Pedir um vídeo enquanto outro está sendo gerado não dá mais erro: ele entra na fila e começa sozinho quando o anterior termina. A geração continua sendo um vídeo por vez, porque cada uma usa a máquina inteira.
### Mudou
- O cartão final dos vídeos passa a divulgar o **meu-bot-video**: ícone, "meu-bot-video" e agentesgrok.com/meu-bot-video. Saem "Testar grátis por 3 dias" e "Sem cartão de crédito". Vale para os estilos montados daqui em diante; os estilos já prontos trocam o cartão numa próxima versão.
- O personagem principal não tem mais nome nem profissão fixos (era o "Dr. Rafael", advogado): a profissão e o nome do negócio vêm do seu pedido.
### Corrigido
- Quem instala o módulo pela primeira vez não recebe mais as avaliações, os projetos de exemplo e o histórico de outra pessoa.
- O registro do Estúdio (`server.log`) fica na pasta de dados, não na pasta do módulo.

## 0.2.0 · 30 nov 2026
### Novo
- Opção "Montar o motor com vários agentes ao mesmo tempo" na página do módulo: na 1ª vez de cada estilo, a montagem é dividida entre agentes simultâneos. Em teste; vem desligada.
- A tela de montagem mostra a etapa, os minutos e, com vários agentes, uma linha para cada um.
- Funciona em "Este Mac" pelo app meu-bot-video: o Estúdio abre dentro do app.
### Corrigido
- Seus projetos, seus gostos e os motores de estilo já montados ficam numa pasta de dados fora do módulo (`~/.local/share/meu-bot-video`): atualizar ou baixar o módulo de novo não apaga mais nada.
- O render falhava quando o módulo era baixado pelo app (faltava o Python do render). Agora ele é preparado ao ligar o módulo.
- "Testar conexão" dava erro mesmo com o Estúdio no ar.
- A montagem de um estilo confere o movimento antes de terminar, o que evita rodadas de correção.

## 0.1.0 · 25 nov 2026
- Primeira versão: Estúdio de vídeo com as etapas Estilo, Estrutura, Ideia e história, Roteiro, Render, Verificação e Entrega; memória de gostos; motores cartoon-3d, archive-lighttable, brick-toy, game-show, neon-tubes e os dois Vetor Flat.
