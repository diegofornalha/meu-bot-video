# Changelog do Vídeo de tela

Mesmo formato do CHANGELOG.md da raiz (o do Vídeo cartoon). A versão vale aqui, no `modulos.json` (módulo
`video-tela`) e na marca `tela-v<versão>` do git.

## 0.2.14 — 2026-12-09

### Novo
- **Barra de andamento e tempo decorrido** enquanto o agente escreve o roteiro e enquanto o passo a passo é gravado,
  revisado e montado. O relógio conta desde que o trabalho da vez começou.

## 0.2.13 — 2026-12-06

### Mudado
- O vídeo sai sem desfoque. O borrão de dado pessoal virou a opção "Desfocar dado pessoal" do módulo, desligada de
  fábrica: a revisão continua olhando a gravação e o que ela vê (e-mail, nome, caminho com nome de usuário) aparece
  como aviso do projeto, para você decidir antes de divulgar. Ligando a opção, volta o borrão da 0.2.12.

## 0.2.12 — 2026-12-06

### Corrigido
- O desfoque de dado pessoal acompanha o dado quando a tela rola: a gravação é lida a 5 quadros por segundo e a caixa
  sobe ou desce junto. Antes, quando uma mensagem chegava no chat e empurrava o dado para cima, ele ficava cerca de um
  segundo sem desfoque (a revisão olha 1 quadro por segundo e só dava a posição de antes e a de depois). A 0.2.11 ainda
  tirava o desfoque assim que a área mudava, mesmo com o dado só alguns pontos fora do lugar.
- Na dúvida, o desfoque fica: dentro do trecho que a revisão deu, só a borda (até 3 segundos) é aparada; no meio, se o
  dado some da conta, a caixa da revisão continua lá.
- Duas caixas da revisão para o mesmo dado ("antes" e "depois da rolagem") viram um desfoque só, não dois por cima.

## 0.2.11 — 2026-12-06

### Corrigido
- O desfoque de dado pessoal entra e sai na hora certa: a hora vem da própria gravação (a área do dado, lida a 5 quadros
  por segundo), não mais só da revisão, que olha 1 quadro por segundo. Antes, um dado que aparecia depois de um clique
  ganhava o desfoque até 2 segundos cedo, e uma tarja cobria o que estava ali antes (no passo a passo do "Este
  computador", o botão Módulos e a busca).
- O desfoque é um borrão, não mais um bloco cinza claro: o mosaico padrão do OpenScreen brilhava no tema escuro do app.

## 0.2.10 — 2026-12-06

### Corrigido
- O desfoque de dado pessoal cobre o dado, não vira uma tarja por cima da tela: a revisão dá a caixa justa das palavras
  (o nome, o endereço), e a folga, pequena, é do Estúdio. Antes a folga era pedida ao revisor (3 pontos de cada lado) e
  uma linha de texto ganhava uma faixa de 8% da altura do vídeo, que cobria o título de cima e o cartão de baixo.

## 0.2.9 — 2026-12-06

### Corrigido
- Gravar o **meu-bot-compartilhado-staging** funciona: o Estúdio usa a janela que o app tem (a da máquina
  compartilhada) em vez de pedir a janela "este Mac", que esse app não tem. Antes a gravação parava em "nenhuma janela
  aberta da máquina local" e, em versão mais velha do app, abria uma janela "este Mac" que não devia existir.
- O aviso "esperando o app abrir" some em até 15 segundos depois que o app abre; antes ficava na tela até a próxima
  volta do vigia (até 30 minutos).
- A versão do app gravado aparece também quando ele está aberto mas fora de `~/Applications` e `/Applications`, em vez
  de "(não instalado)".

## 0.2.8 — 2026-12-06

### Novo
- **Interromper.** Ao lado do "Remover", o cartão que está andando ganha "Interromper": para o agente, a gravação (no
  passo seguinte) e o OpenScreen, e o passo a passo fica na tela, parado: com o roteiro que já tinha, pronto para
  "Gravar" ou "Refazer roteiro"; sem roteiro ainda, como "interrompido", com "Escrever roteiro".

## 0.2.7 — 2026-12-06

### Novo
- **Remover no meio.** O cartão de um passo a passo que está andando (o agente escrevendo o roteiro, na fila, gravando,
  revisando, montando) ganha o botão "Remover" ao lado da situação: dois cliques ("Confirmar remover?") param o agente
  dele, a gravação (no passo seguinte) e o OpenScreen, e apagam o passo a passo. Antes só dava para apagar parado, e um
  roteiro que não saía ficava na tela até o agente desistir.

## 0.2.6 — 2026-12-06

### Novo
- O Estúdio de tela grava também o **meu-bot-compartilhado-staging**: escreva esse nome em "App gravado", nas opções do
  módulo. Antes, um app fora da lista voltava calado para o meu-bot-staging.

## 0.2.5 — 2026-12-03

### Corrigido
- O preparo do roteiro começa numa página do app, não numa conversa aberta da pessoa: o que ela escreveu não entra no
  vídeo (no onboarding, a conversa dela ficava atrás do tour).

## 0.2.4 — 2026-12-03

### Corrigido
- Uma ação do roteiro que falha no meio da gravação (botão que não está na tela, item cujo nome muda com o estado do
  app) não encerra mais o vídeo como erro: vira problema da tentativa, e o agente corrige o roteiro com a mensagem, que
  já traz os botões que estavam na tela. Só a última tentativa, ou o app fechado, termina em erro.

## 0.2.3 — 2026-12-03

### Corrigido
- A gravação começa com a tela parada: depois do preparo, espera a página terminar de mudar (até 6 s), em vez de o
  começo do vídeo mostrar o app ainda se arrumando (o tour recomeçando, a página Tutoriais se refazendo).
- A revisão conhece o preparo e as animações do app (a onda de cor do fim do tour) e não as conta como interferência.

## 0.2.2 — 2026-12-03

### Corrigido
- O roteiro não muda mais o app: o Estúdio recusa clique que cria (Novo, Nova conversa), renomeia, pula, fixa ou
  arquiva, tanto quando o agente olha quanto na gravação. Roteiro recusado volta ao agente com o motivo, uma vez.
- Pedido de tour ou tutorial segue as etapas do próprio tour; a que pede para criar algo só aparece no fim.
- A revisão recebe as ações do roteiro e não conta mais como "fora do roteiro" o que elas fazem (fechar a lista,
  trocar de seção, o tour avançando), nem as células pretas do fim da última folha como tela preta.

## 0.2.1 — 2026-12-03

### Corrigido
- A gravação liga o modo gravação do meu-bot: o e-mail da conta e as prévias das conversas não aparecem no vídeo (sem
  desfoque), e se alguém mexer na janela durante a gravação ela não sai como perfeita e é gravada de novo.

## 0.2.0 — 2026-12-03

### Novo
- A gravação só sai como pronta quando fica perfeita: cada passo na tela e nada fora do roteiro. Se a revisão acha
  problema, o agente corrige o roteiro com o que viu nos quadros e grava de novo (até 3 tentativas); se os passos deram
  certo e só algo de fora atrapalhou, grava de novo com o mesmo roteiro.
- A revisão aponta o que mudou na tela sem estar no roteiro (aba renomeando, texto digitado, interruptor mudando).

### Corrigido
- O agente do roteiro olhava o app mudando o estado dele (clicava em "Ignorar onboarding", deixava o tour pausado) e o
  roteiro dependia disso. Agora olha sem mudar, o preparo parte de qualquer estado e ele sabe quais teclas existem.
- Clique com ponto (0, 0) (botão escondido) não manda mais o zoom e o cursor para o canto do vídeo.

## 0.1.3 — 2026-12-03

### Corrigido
- A página do Estúdio de tela volta sozinha se cair, em vez de ficar fora até alguém desligar e ligar o módulo.

## 0.1.2 — 2026-12-03

### Corrigido
- Um "null" solto aparecia ao lado de "Olhar lançamentos agora" quando o vigia não tinha erro.

## 0.1.1 — 2026-12-03

### Corrigido
- O Estúdio de tela não subia quando o módulo ficava numa pasta com espaço no caminho (o app guarda os módulos em
  "Application Support"). A checagem agora sobe o Estúdio numa pasta assim antes de cada PR entrar.

## 0.1.0 — 2026-12-03

### Novo
- Módulo "Vídeo de tela": o passo a passo de cada novidade do meu-bot, gravado nas telas do próprio app.
- Vigia de lançamentos: a cada staging novo do meu-bot (com o app deste Mac já atualizado), cada novidade vira um
  projeto; o agente olha o app e escreve o roteiro (ou diz por que a novidade não aparece nas telas), e a gravação sai
  sozinha (opção "Gravar sozinho").
- Gravação pelo controle remoto do app (`print_janela`, sem permissão de Gravação de Tela), com ritmo, zooms e textos
  pelas regras do OpenScreen; revisão de privacidade que desfoca e-mail, nome e token; montagem e exportação pelo
  OpenScreen 2.4.0 instalado da release oficial.
- O Estúdio nunca clica em Sair, Remover, Apagar, Enviar, Desligar e afins.
- Formatos: passo a passo (formato da janela, 1080p), Reels (9:16) e PR (16:9, 720p, até 10 MB).
- O que vinha do repositório do OpenScreen ficou aqui: `tela/REGRAS.md`, `tela/OPENSCREEN.md`, `tela/captura.mjs`
  (adaptado do capture.mjs), licença em `tela/LICENCA-OPENSCREEN.md`.
