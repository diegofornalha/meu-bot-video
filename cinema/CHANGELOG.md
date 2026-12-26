# Changelog do Vídeo de cinema

Mesmo formato do CHANGELOG.md da raiz (o do Vídeo cartoon). A versão vale aqui, no `modulos.json` (módulo
`video-cinema`) e na marca `video-cinema-v<versão>` do git.

## 0.4.0 — 2026-12-26

### Novo
- Receita **equipe no mural**: três bonecos de brinquedo montam um mural de trabalhos prontos; as peças viram em onda,
  da esquerda para a direita, e o verso revela a frase, com papel picado. A frase escolhe sozinha a quebra de linhas que
  deixa a letra maior em cada formato. Serve para mostrar que o trabalho saiu ou apresentar uma promessa curta. Sem
  frase, o plano conta a mesma história sem texto nenhum.

## 0.3.0 — 2026-12-26

### Novo
- Receita **cartão de oferta**: um cartão preto acetinado chega girando num fundo escuro, assenta de frente e uma faixa
  de luz passa por ele, acendendo as letras prateadas em relevo. Leva até três textos (quem oferece, a oferta e a
  condição) e um símbolo pequeno de cor viva. Serve para anunciar uma oferta, um passe, um plano ou um convite, nos
  três formatos.

## 0.2.0 — 2026-12-09

### Novo
- **Tempo decorrido** em todo plano em andamento: quanto tempo faz desde que o trabalho da vez começou (a ficha,
  a construção, o quadro de teste ou o render), contando de segundo em segundo.
- A barra aparece em todas as etapas em andamento, não só no render: com a contagem de quadros quando o Estúdio
  sabe quanto falta, e correndo de um lado para o outro enquanto o agente trabalha.

## 0.1.0 — 2026-12-08

### Novo
- **Estúdio de cinema**: um plano de cinema de 3 a 8 segundos, feito no Blender a partir de uma frase. O Blender roda
  sem janela; você não precisa abri-lo nem saber usá-lo.
- O plano passa por duas paradas em que você decide. Primeiro a **ficha do plano**: o agente escolhe a receita mais
  próxima do pedido e descreve o que se vê, o que se mexe, a luz, o acabamento e os textos da tela; você edita, pede
  outra ou confirma. Depois o **quadro de teste**: um quadro na qualidade do clipe, com o tempo que o render vai
  levar; você aprova ou pede um ajuste em uma frase.
- Três receitas: **gráfico de barras**, **dominó** e **fundo em laço**. Todas funcionam sem texto na tela.
- **Teto de render** (30 minutos, muda nas opções do módulo): se o clipe for levar mais que o teto, o Estúdio baixa
  a qualidade antes de pedir o seu OK, e o quadro de teste já mostra como fica.
- O render guarda os quadros em disco: se você interromper, ou se o Estúdio reiniciar, ele continua dos quadros
  que faltam.
- O Estúdio lê a mesma memória de gostos dos outros Estúdios (`GOSTOS.md`): regras como "sem texto" ou "só estas
  cores" valem aqui sem configurar nada.
- Entrega em MP4 (1080p, 30 quadros por segundo, sem som), com a folha de quadros, "Baixar" e "Salvar em uma pasta…".
