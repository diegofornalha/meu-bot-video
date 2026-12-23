# Contrato da cena do motor Mapa animado

O vídeo é uma história contada em cima de um mapa de satélite: a câmera voa entre lugares de verdade, e manchas, países,
ventos, rotas, ícones, títulos e números entram na hora da frase. O palco (`base/palco-mapa.js`) já desenha tudo: a cena só
**descreve** o filme. Não escreva HTML, canvas nem outro renderizador.

```js
export async function criar({ largura, altura, fps, duracao }) {
  return {
    camera:   [ { t, lon, lat, vao, giro, corre } ],
    camadas:  [ { tipo, de, ate, … } ],          // a ordem é a do desenho: a última fica por cima
    legendas: [ [de, ate, 'Uma frase inteira'] ],
  };
}
```
Tempos em segundos. Lugares em graus: oeste e sul são negativos (São Paulo é `lon: -46.6, lat: -23.5`). Cores em `#rrggbb`.
`x` e `y` são frações do quadro, de 0 a 1. Filme com erro não abre: a mensagem diz a camada e o que falta.

## Câmera
- `vao`: quantos graus cabem no lado menor do quadro. 85 mostra um oceano, 50 um continente, 30 um país. Mínimo 18 (abaixo
  disso o mapa borra; para mostrar um lugar pequeno, use `anel`). No vertical, o máximo é 90: acima disso o palco limita.
- `corre: 1.8`: a viagem até esta chave leva 1,8 s e termina no `t` dela; antes disso a câmera fica na chave anterior. Sem
  `corre`, ela desliza o intervalo inteiro. Viagem longa abre o plano sozinha no meio do caminho.
- `giro`: de -4 a 4 graus, para o mapa não parecer página de atlas.
- Oceano Pacífico: passe de 180 (Fiji é 178, Havaí é 202) e mantenha as chaves vizinhas contínuas. De 170 para -170 a
  câmera daria a volta no mundo, e a cena é recusada.
- Longe dos polos (entre -55 e 60): o palco segura a câmera para a borda do mapa nunca aparecer.

## Camadas
Toda camada tem `de` e, se sai antes do fim, `ate`. Entrada e saída são animadas. Tamanhos valem para um quadro de 1080.

| tipo | o que é | campos |
|---|---|---|
| `mancha` | área que brilha e se espalha: água quente, seca, poeira, chuva, império | `lon lat rx ry` (graus), `cor`, `alfa`, `inclina`, `luz: true` (soma luz), `semente`, `vai: { de, dura, lon, lat, rx, ry }` (anda ou cresce) |
| `pais` | o país pintado, com contorno | `nome` (texto ou lista, em português, igual a `base/mapa/paises.txt`), `cor`, `alfa` |
| `vento` | fios que correm por um caminho: vento, corrente, migração | `sai: [lon, lat]`, `chega: [lon, lat]`, `curva`, `faixa` (graus), `fios`, `veloc`, `cor` |
| `seta` | seta grossa que se desenha | `sai`, `chega`, `curva`, `cor`, `grossura`, `dura` |
| `rota` | viagem: linha pontilhada que se desenha, com um emoji na ponta | `pontos: [[lon, lat], …]`, `emoji`, `tamanho`, `cor`, `curva`, `dura` |
| `anel` | círculo riscado à mão em volta de um lugar | `lon lat raio` (graus), `cor` |
| `pulso` | ondas que saem de um ponto: aqui aconteceu algo | `lon lat raio cor` |
| `icone` | um emoji como objeto do mapa | `emoji`, `lon lat` (ou `x y`), `tamanho`, `gira` (graus/s), `vai` |
| `nome` | nome de lugar, preso ao mapa | `texto lon lat tamanho cor` |
| `titulo` | a palavra grande do trecho | `texto`, `x y` (ou `lon lat`), `tamanho`, `brilho` |
| `contador` | número que sobe | `valor`, `parte` (de onde começa), `casas`, `prefixo`, `sufixo`, `antes`, `depois`, `y`, `brilho`, `dura`, `milhar: false` (para anos) |
| `clima` | o tom do quadro inteiro | `modo: 'escuro'` (passado, tragédia), `'quente'` ou `'frio'`, `forca`. Ponha primeiro na lista |
| `fonte` | de onde veio o número, no rodapé | `texto` |

## Legendas
Uma entrada por frase; o palco corta em pedaços de poucas palavras. Escreva para ler no tempo: até 2,5 palavras por segundo
(12 s são umas 30 palavras). Uma entrada só começa depois que a anterior termina.

## O que faz este estilo funcionar
- O mapa é o único cenário: nada de slide, caixa, moldura ou corte para outra imagem.
- Uma ideia e um lugar por frase; a câmera chega **antes** da palavra que importa.
- Algo novo a cada 1 ou 2 segundos, um de cada vez: 0,3 a 0,6 s entre um `de` e o próximo.
- Comece por um gancho que se enxerga e termine pelo que aquilo muda para quem vê.
- Cor tem significado e não muda no vídeo: quente `#ff5a4a`, frio `#35d6ff`, chuva `#2f8dff`, seca ou poeira `#f2a03a`,
  crescimento `#39d353`, perigo `#ff2d2d`.
- Um `titulo` por vez, de 1 a 3 palavras, entre `y` 0.22 e 0.32. Um `contador` por vez, no mesmo lugar (nunca os dois juntos).
- No máximo três emojis à vista, de 110 a 160, cada um num lugar de verdade.
- Faixa da legenda livre (`y` de 0.66 a 0.76 no vertical, de 0.79 a 0.89 nos outros formatos), e nada importante nos 8% de cima
  e de baixo, onde os aplicativos põem os botões.
- Dê `ate` a tudo o que pertence a um lugar, antes de a câmera sair de lá.
- `mancha` vem antes, na lista, dos ícones e nomes que ficam em cima dela.

## Fatos
Nenhum número, data ou citação inventado. Todo número na tela tem uma fonte com nome na camada `fonte`, no mesmo trecho. Se não
achou a fonte, conte a história sem o número.
