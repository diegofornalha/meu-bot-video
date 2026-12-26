# Contrato da cena do motor Teatro de papel

Tudo é papel recortado: alguém atrás de uma mesa, dentro de uma caixa de luz feita de molduras; a câmera sai pela janela, a
cidade de papel aparece em volta e, se a história pedir, ela volta para dentro. É uma tomada só. O palco (`base/palco-papel.js`)
faz as molduras, a casa, a janela, o céu, os morros, a luz, as sombras, as tiras de texto e a câmera. A cena diz **quem está na
sala, o que acontece na rua e quando a câmera sai**. Não escreva HTML nem outro renderizador.

```js
export async function criar({ largura, altura, duracao, fps }) {
  return { sala: { desenho(p, t) { … }, claro, perto }, rua: { fundo(p, t) { … }, frente(p, t) { … }, claro, lua, morros }, saidas, textos, cores };
}
```

| campo | o que é |
|---|---|
| `sala.desenho(p, t)` | a pessoa, a mesa e o que está nela. O meio é `x` = 0, o tampo da mesa é `y` = 0 e **para cima é negativo** |
| `sala.claro`, `rua.claro` | de 0 (noite) a 1 (dia): um número ou uma função de `t` |
| `sala.perto` | opcional: `[[segundo, zoom, x, y], …]`, para a câmera chegar perto dentro da sala. Zoom de 1 a 1,3 |
| `rua.fundo(p, t)` | o que fica atrás da casa da sala: casas dos vizinhos, varal, nuvens. O chão é `y` = 0 |
| `rua.frente(p, t)` | o que passa na frente: árvores, bichos, o que voa de uma casa para a outra |
| `rua.lua`, `rua.morros` | opcionais: `lua: false` tira a lua; `morros` são quatro cores, do mais longe ao mais perto |
| `saidas` | `[[sai, volta], …]` em segundos. Cada viagem dura **1,7 s**. Só a última pode ficar sem `volta`: aí o vídeo termina na rua. Sem `saidas`, tudo se passa na sala |
| `textos` | `[[de, até, 'frase'], …]`: tiras de papel, em ordem, uma por vez, até 60 letras. No vertical cabem duas linhas; nos outros, uma |
| `cores` | por cima do padrão, em `#rrggbb`: `pele`, `cabelo`, `roupa`, `mesa`, `toalha`, `toalha2`, `colchete`, `ceu`, `fundo`, `molduras`, `casa`, `telhado`, `texto` |

## O kit `p`

| chamada | o que faz |
|---|---|
| `p.pose` | o tempo em 12 poses por segundo: **use nos gestos**, é o que dá cara de papel. `t` é liso: use na luz e na câmera |
| `p.vai(a, b)` | de 0 a 1 entre os segundos `a` e `b` |
| `p.mola(a)` | de 0 a 1 a partir de `a`, passando um pouco do ponto: para o que salta |
| `p.mistura(a, b, u)`, `p.limita(u)`, `p.sorte(i)` | meio-termo, corte entre 0 e 1 e um número fixo de 0 a 1 |
| `p.folha(nome, () => forma, cor, { x, y, giro, escala, sx, sy, alto, vivo, some, pinta })` | uma folha recortada. É cortada **uma vez por nome e cor** e guardada: mude o lugar e o giro, nunca a forma. `alto` é a distância da folha de trás (o tamanho da sombra); `pinta(c)` desenha por cima, só dentro do recorte |
| `p.liso(pontos)`, `p.reto(pontos)`, `p.disco(rx, ry)`, `p.caixa(x, y, largura, altura, canto)`, `p.junta(a, b)` | as formas. Em `junta`, a que está dentro da outra vira furo |
| `p.em({ x, y, giro, escala }, () => { … })` | desenha com a origem em outro lugar |
| `p.fio(pontos, espessura, cor)` | barbante |
| `p.arco(p0, p1, p2, p3)` | os pontos de uma curva, para algo seguir um caminho |
| `p.foco(x, y, raio, cor, forca)` | uma luz: clareia o papel em volta, e as sombras fogem dela |
| `p.brilho(x, y, raio, cor, forca)`, `p.acende(() => { … })` | o que brilha por cima do papel, depois da luz |
| `p.lado(k)` | de -1 (borda esquerda) a 1 (borda direita): **use na rua**, para servir em qualquer formato |
| `p.lugar(0)`, `p.lugar(1)` | `{ x, y, escala }`: os dois lugares livres em volta da cabeça, à esquerda e à direita. **Use para cartaz, balão e o que flutua na sala** |
| `p.vista` | `{ esq, dir, topo, base }` do que se vê |

## As peças prontas

| peça | o que desenha |
|---|---|
| `p.boneco({ x, cabelo, corCabelo, pele, roupa, olha, humor, fala, abre })` | alguém do peito para cima. `cabelo`: `coque`, `longo`, `curto` ou `cachos`. `olha`: `[x, y]` de -1 a 1. `humor`: de -1 (triste) a 1 (olhos sorrindo). `fala`: 0 a 1, a boca. `abre`: 1 é o normal dos olhos |
| `p.mesa()` | a mesa com a toalha |
| `p.bracos({ x, esq, dir, roupa, pele })` | os braços, com colchetes. `esq` e `dir` são o lugar `[x, y]` de cada mão; o descanso é `[±245, 8]`, e cada uma chega até uns 340 do ombro (`[±195, -260]`) |
| `p.computador({ x, brilho })`, `p.abajur({ x, luz, cor })` | acendem a sala |
| `p.planta({ x, cresce, flor })` | `cresce` e `flor` de 0 a 1 |
| `p.pote({ x, cheio, cor })`, `p.xicara({ x, cor })`, `p.livros({ x, cores })` | em cima da mesa |
| `p.carta({ x, y, linhas, giro, escala })` | uma folha escrita, de 0 a 5 linhas |
| `p.cartaz({ x, y, largura, altura, desde, cor, giro, escala })(() => { … })` | um quadro que salta e fica no ar; desenhe dentro, em volta de (0, 0) |
| `p.balao({ x, y, desde, ate, escala, vira })(() => { … })` | um balão de fala, com um desenho dentro |
| `p.bicho({ x, y, escala, cor, corre, vira })` | um gato |
| `p.aviao({ x, y, giro, escala, cor })`, `p.coracao({ x, y, escala, giro, cor })` | aviãozinho e coração |
| `p.confete({ x, y, desde, quantos, escala })` | dura 2 segundos |
| `p.casa({ x, y, cor, telhado, luz, gente, escala })` | casa de vizinho. `luz` acende a janela; `gente`: `{ cabelo, corCabelo, pele, roupa, humor }` |
| `p.arvore({ x, y, escala, cor })`, `p.nuvem({ x, y, escala })` | na rua |
| `p.varal({ de, ate, cai, luz, quantas })` | um fio de lanternas entre dois pontos |

## O que faz este estilo funcionar
- **Alguém quer alguma coisa, ela sai pela janela e algo volta.** É a história inteira.
- Na sala, a ordem é sempre: `boneco`, `mesa`, objetos, `bracos`, o que a mão segura. Passe os mesmos dados ao boneco e aos
  braços, e desenhe o que a mão segura a partir do lugar dela.
- O essencial fica entre `x` -480 e 480: é o que o vertical mostra. Objeto na mesa vai a partir de ±390, senão o braço cobre.
- Sala sem `abajur`, `computador` nem `foco` fica apagada. Ponha uma luz, e mude-a quando a história mudar.
- Na rua, a casa do meio é a da sala. Os vizinhos ficam em `p.lado(±0.7)`; mais perto do meio, somem atrás dela.
- O objeto que conta a história é seu: recorte em duas ou três folhas, uma em cima da outra, com `alto` diferente.
- De 12 a 30 segundos. Deixe ao menos 3 segundos na rua entre a saída e a volta.

## Fatos
Nome, número, data e endereço vêm do pedido. O que o pedido não diz fica fora das tiras.
