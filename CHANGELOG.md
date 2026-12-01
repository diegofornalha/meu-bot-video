# O que mudou no meu-bot-video

Uma seção por versão, a mais nova em cima, em linguagem de quem usa. A versão é a do `modulos.json` (campo `versao`,
formato `x.y.z`, como no meu-bot): é por ela que o app mostra o botão **Atualizar** no módulo. Regra em `README.md` › Versões.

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
