# Contrato da cena do motor Frase que vira cena

O filme é uma tomada só, e o palco (`base/palco-frase.js`) faz tudo: um campo branco onde uma frase é digitada; as palavras saem
do campo e viram os recados em volta de uma pessoa; a cena encolhe e fica entre três histórias, uma é escolhida; ela volta a
crescer e **troca de estilo sem parar de se mexer** (chapado, neon, planta técnica, giz); os recados se resolvem, a pessoa
respira, e vem o fecho. A cena só diz **com o quê**. Não escreva HTML nem outro renderizador.

```js
export async function criar({ largura, altura, duracao, fps }) {
  return { frase, legendas, desenho, historias, estilos, etapas, oferta, recados, paleta, cores, tempos };
}
```

| campo | o que é |
|---|---|
| `frase` | a frase digitada, de 3 a 11 palavras. Cada palavra vira um recado na cena |
| `legendas` | `{ frase, cena, historias, estilos, nota, ok }`: o título de cada momento, até umas 5 palavras. `nota` (opcional) é a linha pequena embaixo de `estilos` |
| `desenho(p, t, { calma, surge })` | desenha a cena num espaço de **1600 × 900**. `calma` vai de 0 (no sufoco) a 1 (tranquilo); `surge`, de 0 a 1, é a pessoa aparecendo atrás da mesa. O fundo e os recados são do palco |
| `historias` | opcional: três, `{ nome, x, y, perto }`. `x`, `y` é o ponto da cena que a carta mostra e `perto`, a aproximação (1 a 2,5). A do meio é a escolhida e mostra a cena inteira |
| `estilos` | de 2 a 7, na ordem, entre `flat`, `neon`, `planta` e `giz` (padrão: os quatro e de volta ao `flat`). Termine em `flat`, que é o mais claro de ler |
| `etapas` | opcional: duas ou três palavras que ganham um visto, uma por vez, sobre a base da cena |
| `oferta` | opcional: `{ quem, valor, prazo, destaque, nota, condicoes: [até 2 linhas], endereco }`. Só `valor` é obrigatório. Sem `oferta`, o vídeo termina na cena resolvida |
| `recados` | opcional: um lugar `[x, y]` por palavra. O padrão é um arco em volta de quem está no meio |
| `paleta` | cores por papel, em `#rrggbb`, por cima do padrão; papel novo é bem-vindo. `paleta.neon = { papel: '#rrggbb' }` acerta a cor do tubo, se a automática não servir |
| `cores` | `{ papel, tinta, suave, destaque }`: as cores de fora da cena |
| `tempos` | `{ cena, historias, estilos, ok, fim }` em segundos, para mudar o ritmo (opcional; o padrão divide a duração) |

## O pincel `p`
A mesma chamada desenha nos quatro estilos: `p(forma, papel)` pinta cheio, `p(forma, papel, espessura)` só risca. **Nunca use
`p.g` com cor na mão**: a troca de estilo é o ponto do vídeo, e o que não passa pelo pincel não troca.

- Formas: `p.ret(x, y, largura, altura, canto)`, `p.oval(x, y, raioX, raioY)` e `p.curva([[x, y], …], fecha)`, em que cada trecho
  é `[x, y]` (reta), `[cx, cy, x, y]` (curva com um controle) ou `[c1x, c1y, c2x, c2y, x, y]`.
- `p.em({ x, y, giro, escala }, () => { … })` desenha com a origem em outro lugar.
- Papéis que já existem: `fundo`, `chao`, `mesa`, `mesa2`, `pele`, `cabelo`, `roupa`, `gola`, `traco`, `tela`, `tela2`, `recado`,
  `alerta`, `ok`, `folha`, `vaso`, `claro`, `boca`, `suor`.

| peça pronta | o que desenha |
|---|---|
| `p.chao(y)` | o chão, a partir de `y` (700) |
| `p.pessoa({ x, calma, surge, cabelo, roupa, gola })` | busto de frente, atrás da mesa. `cabelo`: `curto`, `longo` ou `coque`; `roupa` e `gola` são papéis |
| `p.bracos({ x, calma, surge, roupa })` | os braços, **depois** da mesa e do que está em cima dela |
| `p.mesa()` | a mesa, com o tampo em `y` = 700 |
| `p.computador(x)`, `p.caderno(x)` | o que está na frente da pessoa |
| `p.celular({ x, calma })`, `p.caneca(x)` | em cima da mesa |
| `p.relogio({ x, y, calma })` | o relógio de parede, que corre enquanto `calma` é 0 |
| `p.planta(x)` | um vaso, à direita |

## O que faz este estilo funcionar
- Uma pessoa e um aperto só. A frase conta o aperto; os recados mostram; o fim resolve.
- O lugar se reconhece por **dois ou três objetos** feitos por você com o pincel (uma prateleira de pães, um elevador de carro,
  uma arara). As peças prontas são o resto.
- O essencial fica entre `x` 350 e 1250: no vertical, os lados somem.
- Ordem: chão, parede, móveis do fundo, pessoa, mesa, objetos, braços, celular e caneca.
- Tudo o que se mexe é função de `t`, e se acalma com `calma`.
- De 14 a 24 segundos. Com menos de 12, os textos não dão tempo de ler.

## Fatos
Preço, prazo, condição e endereço vêm do pedido. O que o pedido não diz fica fora da `oferta`.
