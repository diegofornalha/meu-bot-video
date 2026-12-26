# Contrato da cena do motor Traço único

Uma linha só, que nunca sai do papel, desenha a história inteira. O palco (`base/palco-traco.js`) cuida do resto: junta as cenas
num papel, segue a ponta da caneta com a câmera, faz a luz correr pelo cabo, escreve as frases à mão e, no fim, abre e mostra
tudo de uma vez. A cena só diz **o que a linha desenha**. Não escreva HTML nem outro renderizador.

Não confunda com o motor `linha` (Linha do tempo): lá a linha marca os anos por cima de um mapa de satélite e conta a história
de um país. Aqui não há mapa nem data: a linha é o próprio desenho.

```js
export async function criar({ largura, altura, duracao, fps }) {
  return { cenas: [{ texto, desenho(l) { … }, peso }], acende, penumbra, fecho, cores };
}
```

| campo | o que é |
|---|---|
| `cenas` | de 1 a 8, na ordem em que a linha passa por elas |
| `cenas[].desenho(l)` | desenha com a caneta `l`. Cabe até **1500 × 1100**; o chão é `y` = 0 e **para cima é negativo** |
| `cenas[].texto` | opcional: a frase escrita embaixo, até 48 letras (umas 4 palavras é o melhor) |
| `cenas[].peso` | opcional: 2 dá mais tempo a esta cena, 0.5 dá menos (padrão 1) |
| `acende` | o número da cena (a primeira é 0) em que a luz nasce, quando ela termina. Dali em diante o cabo fica aceso e as lâmpadas também. `false`: sem luz. Padrão: 0 |
| `penumbra` | `true` deixa o papel escuro até a luz nascer (opcional) |
| `fecho` | opcional: a frase do fim, com o papel inteiro à vista, até 40 letras |
| `cores` | `{ papel, tinta, luz }` em `#rrggbb`. São só três: é isso que dá unidade ao filme |

## A caneta `l`
A caneta está sempre no papel: cada chamada continua de onde a outra parou.

| chamada | o que faz |
|---|---|
| `l.reta([x, y], …)` | vai em linha reta por todos os pontos |
| `l.curva([x, y], …)` | curva suave que passa por todos os pontos |
| `l.oval(cx, cy, rx, ry, { de, voltas })` | um laço em volta de um centro. `de`: o ângulo em que começa (0 à direita, 90 embaixo) |
| `l.volta(() => { … })` | desenha e volta pelo mesmo risco: é assim que se faz um detalhe sem levantar a caneta |
| `l.em({ x, y, escala, vira }, () => { … })` | desenha com a origem em outro lugar; `vira` espelha |
| `l.cheio('luz', () => { … })` | pinta o que foi desenhado dentro. No lugar de `'luz'`, `#rrggbb` |
| `l.fio(() => { … })` | este trecho é cabo: fica da cor da luz quando a energia passa |
| `l.vivo({ modo, quanto, ritmo }, () => { … })` | o que for desenhado dentro se mexe depois de pronto. `modo`: `balanca`, `gira`, `pula` ou `respira` |
| `l.lampada(tamanho)` | uma lâmpada pendurada onde a caneta está |
| `l.onde` | `[x, y]` de onde a caneta está |

## As peças prontas
Cada peça começa no chão e termina no chão, à direita: por isso basta chamar uma depois da outra. Todas aceitam `escala` e
`vira` (olha para a esquerda).

| peça | o que desenha |
|---|---|
| `l.pessoa({ pose, cabelo, mesa, segura })` | gente de perfil. `pose`: `mesa`, `chao` ou `empe`. `cabelo`: `curto`, `rabo`, `coque`, `cachos` ou `barba`. À mesa, `mesa`: `computador`, `xicara`, `livro` ou `nada`; no chão, `computador` ou `livro`; em pé, `segura`: `folha`, `regador` ou `nada` |
| `l.arvore({ altura, frutos, cor })` | copa em nuvem, com até 8 frutos |
| `l.flor({ altura, petalas, cor })` | com `petalas: 0`, só o broto |
| `l.casa({ largura, altura, chamine, cor })` | com `cor`, o telhado é pintado |
| `l.loja({ cor })` | barraca de toldo listrado |
| `l.gato()` | um gato, que dá uns pulinhos |
| `l.pote({ cheio, cor })` | vidro com moedas (ou balas, ou grãos), até 9 |
| `l.caixote({ largura, frutas, cor })` | caixote de feira |
| `l.roda({ raio, raios, altura, luzes })` | roda-gigante, cata-vento, moinho: gira depois de pronta |
| `l.coracao({ altura, cor })` | um coração preso por um fio |
| `l.montanhas({ largura, altura, sol })` | dois morros, com o sol nascendo atrás |
| `l.luminaria({ altura, atras, tamanho })` | o cabo sobe e pendura uma lâmpada `atras` unidades para trás, por cima do que já foi desenhado |
| `l.chao(quanto)` | anda pelo chão, para dar um respiro |

## O que faz este estilo funcionar
- Uma história que caminha: o que sai de uma cena chega na outra (a semente, a carta, o pão, a notícia). A linha é esse caminho.
- Duas ou três peças por cena, lado a lado. Uma pessoa tem uns 330 de altura: tudo o mais se mede por ela.
- O que torna a cena do pedido, e não de qualquer um, é um objeto feito por você com a caneta. Comece e termine no chão, use
  `l.volta` nos detalhes e feche a forma antes de sair dela.
- Pinte pouco, sempre com `'luz'`: o que tem cor é o que importa.
- Conte uns 2,5 segundos por cena, mais 3 do fim. De 12 a 24 segundos, com 3 a 6 cenas.

## Fatos
Nome, número, data e endereço vêm do pedido. O que o pedido não diz fica fora das frases.
