# Contrato da cena (motor Luz no escuro)

Um desenho animado em 2D: um mundo violeta e escuro com **uma** coisa quente que brilha, o herói. Formas lisas sem
contorno, olhos grandes que fazem quase toda a atuação, e um momento em que tudo se acende.

A cena é **um arquivo, `cena.js`**, que exporta `criar(ctx)`:

```js
export async function criar({ kit, duracao }) {
  const { L, A, passo, mola, pisca } = kit;
  kit.legenda([{ t: [0.3, 3], texto: 'Ninguém reparava na menor estrela.' }]);
  kit.cenas([
    { t: 0, camera: [{ zoom: 1 }, { zoom: 1.08 }], desenha: (u, s, t) => {
      kit.fundo('noite'); kit.poeira(); kit.chao({ y: 260 });
      kit.heroi({ y: 60, forma: 'estrela', luz: 0.2, cara: ['calmo', 'triste', passo(s, 1, 1.4)], olhar: [0, 0.4], pisca: pisca(t, 0.8) });
    } },
  ]);
}
```

## Regras que não dobram
- **Tudo sai do tempo.** `desenha(u, s, t)` recebe `u` (0 a 1 na cena), `s` (segundos desde o começo dela) e `t` (segundos do
  vídeo) e desenha o quadro inteiro, de trás para a frente. Nada de somar quadro a quadro, `Math.random`, `Date` ou rede. Para
  variar, `kit.acaso(i)`: o mesmo `i` dá sempre o mesmo número, de 0 a 1.
- **Medidas em unidades:** o centro é (0, 0), y cresce para baixo e o lado menor do quadro tem 1000. `kit.L` e `kit.A` são a
  largura e a altura (em pé: 1000 × 1778; deitado: 1778 × 1000). Posicione pelos dois quando o lugar depender do formato.
- **O herói é o que mais brilha em todo quadro.** Se o fundo compete com ele, escureça o fundo. As pessoas e os bichos usam
  as cores frias ou vinho das listas; amarelo e dourado são só do herói (e dos iguais a
  ele, quando a história tem vários: menores e, de preferência, sem rosto). Se ele só nasce no meio da história, até lá o mais
  claro do quadro são os olhos de alguém.
- Desenho original: nada de personagem, marca, cenário ou frase de filme, jogo ou canal que se reconheça. Pessoa real não
  vira personagem. Deus e o Senhor aparecem só como luz (`kit.feixe`), sem figura.

## A história, antes do código
1. **O escuro ou a falta** (até um quarto do vídeo): o que o herói não tem. O primeiro quadro já mostra alguém, nunca tela vazia.
2. **A tentativa** que não dá certo: é onde se ri e se torce por ele.
3. **O momento em que tudo se acende**, perto do meio: `kit.estouro`, o herói pelo menos 1,4 vez maior, sem legenda por cima.
4. **O que mudou**: volte a um lugar do começo, agora com luz. A última cena tem 1,8 s ou mais, com o fim quase parado: um olhar,
   uma piscadela.
- Legendas com até 2,5 palavras por segundo, frases de até 8 palavras (a etiqueta conta no total). Imagem e legenda dizem a mesma coisa no mesmo instante:
  se a frase diz que a luz não se apagou, ela não pode se apagar no quadro.

## Cenas e textos

| Chamada | O que faz |
|---|---|
| `kit.cenas([{ t, troca, camera, pancadas, cor, centro, cantos, desenha }])` | as cenas, em ordem; a primeira em `t: 0`. `troca`: `'corte'` (padrão) ou `'circulo'` (um disco da cor `cor` cresce a partir de `centro`, `[x, y]` na tela: ponha onde o herói está); o círculo começa uns 0,3 s antes de `t` e cobre o fim da cena anterior. `cantos` é a sombra das bordas (0,7; no estouro, 0,3). Até dois círculos a cada 15 s |
| `camera: [{ x, y, zoom, gira }, { … }]` | de um enquadramento ao outro durante a cena. A câmera nunca para de todo; de 3 a 8 % de zoom basta |
| `pancadas: [s, …]` | a câmera treme nesses segundos da cena. Uma ou duas no vídeo |
| `kit.legenda([{ t: [entra, sai], texto }])` | a história. Fica centrada em `y = kit.legendaEm`: no vídeo em pé, y = 480; deitado, 360; quadrado, 360. Deixe essa faixa (uns 90 para cada lado; 120 com três linhas) sem rosto |
| `kit.etiqueta([{ t: [entra, sai], texto, cor }])` | até 3 palavras numa caixa, no alto à esquerda, de 1 a 2 s. Para um número ou um nome; duas no vídeo |

## Lugares e luz

| Chamada | O que faz |
|---|---|
| `kit.fundo(tipo, { luzEm: [x, y], janela, semente })` | noite (céu e morros), mar (debaixo d'água), sala (parede de tábuas; `janela: false` tira a janela), brasa, gruta. Com `luzEm`, o lugar se ilumina a partir dali |
| `kit.chao({ y, curva, cores })` | o chão ou a mesa, por cima do que veio antes. Com `kit.sombraNoChao(x, y, largura)` embaixo de quem pousa |
| `kit.ilumina({ x, y, forca })` | o mesmo efeito do `luzEm` sobre um lugar que você desenhou: chame depois do lugar e antes dos personagens |
| `kit.escuro(k)` | escurece tudo o que já foi desenhado na cena e deixa **só os olhos** à vista. `k` de 0 a 1: dá para acender aos poucos |
| `kit.feixe({ x, y, k })` | a luz que desce do alto até o ponto; em `k: 1` chegou. Chame antes dos personagens, e deixe `y` acima do rosto |
| `kit.estouro({ x, y, r, s })` | raios, labaredas e respingos, no lugar do fundo. `r` = raio do herói; `s` = segundos desde o estouro. Com `kit.clarao(s)` no fim da cena |
| `kit.halo({ x, y, r, forca })`, `kit.estrelinha(x, y, r)` | brilho quente em volta de algo; faísca de quatro pontas |
| `kit.poeira({ n, forca })`, `kit.bolhas({ n })`, `kit.puf({ x, y, s, tamanho })` | pontinhos no ar (antes dos personagens, ou parecem pintas no rosto); bolhas no mar; fumacinha de quem tentou e não conseguiu |

## Personagens

| Chamada | O que faz |
|---|---|
| `kit.heroi({ x, y, r, forma, luz, cara, olhar, pisca, piscadela, gira, estica, bracos, cores, vidro, rosto })` | forma: bola, pedra, gota, chama, estrela, lampada, caixa, coracao. `r` 100 a 150 no comum, 220 a 280 no estouro; o pé fica em `y + r`. `luz` 0 apagado, 1 aceso. `estica` de -0,25 (achatado) a 0,2, com o pé no lugar. `bracos` 0 sem, 0,2 embaixo, 1 para cima. `vidro` 0 a 1 deixa ver através. `rosto: false`: só a forma, para os iguais a ele |
| `kit.pessoa({ x, y, tamanho, lado, pele, roupa, cabelo, corCabelo, barba, oculos, cara, olhar, pisca, gira })` | do peito para cima, sem braços, com a cabeça em (x, y) e raio 150 × `tamanho`; o corpo desce e precisa de um chão, mesa ou borda que o cubra. `lado`: 1 se a luz vem da direita, -1 da esquerda. pele: clara, media, escura. roupa: vermelha, rosa, turquesa, lilas, azul. cabelo: curto, longo, coque, marias, crespo, careca, lenco |
| `kit.bicho(tipo, { x, y, tamanho, cara, olhar, pisca, vira, gira, cores })` | gato, cabrito, passaro, peixe, baleia. `vira: -1` olha para a esquerda (passaro, peixe, baleia) |
| `cara` | calmo, feliz, ri, sono, tedio, triste, bravo, forca, medo, espanto, encanto. Para passar de uma a outra: `cara: ['triste', 'feliz', k]` |
| `olhar: [x, y]` | de -1 a 1; para cima é y negativo |
| `kit.corpo(caminho, { cores, caixa, lado, sombra })` | **o objeto da história que não está aqui você desenha** com isto: `caminho(g)` traça a forma no contexto 2D, `cores` vai do claro ao escuro, `caixa` é `[x0, y0, x1, y1]` dela. `sombra` é a mancha de borda nítida do lado escuro: 0 em tábua, linha e coisa fina. Só dentro de `desenha` |
| `kit.dentro(caminho, () => { … })` | o que for desenhado ali dentro só aparece dentro do caminho: gente num barco em corte, peixe num aquário |

## Movimento

| Chamada | O que faz |
|---|---|
| `kit.passo(t, a, b)`, `kit.chega(t, a, b)` | de 0 a 1 entre dois instantes: suave nas pontas; rápido no começo |
| `kit.mola(s, volta, amortece)` | passa do alvo e assenta: poses, pulos, coisas que nascem (0,5 e 0,5 servem quase sempre) |
| `kit.pisca(t, 1.2, 3.4)` | piscadas nesses instantes. Cada personagem na sua hora, nunca todos juntos |
| `kit.mistura(a, b, k)`, `kit.acaso(i)`, `kit.cor(a, b, k)` | o que o nome diz |

- **Os olhos vão primeiro**, a cabeça depois (0,1 s), os braços por último.
- **Antes de um movimento grande, um pequeno para o lado contrário:** ele se encolhe 0,15 s antes de pular ou de acender.
- Nada fica congelado: respiração (`estica: 0.015 * Math.sin(t * 4)`), um balanço leve, a poeira.

## O que olhar nas fotos
- Em um segundo se vê quem é o herói? Ele é o mais claro do quadro?
- Rosto cortado, coberto pela legenda, pela etiqueta ou por outra peça? Alguém parece flutuar, sem chão nem sombra?
- O momento do estouro é mesmo o maior e mais claro do vídeo?
- A mesma pessoa tem a mesma roupa, o mesmo cabelo e o mesmo tamanho nas cenas em que volta?
- Cada legenda descreve o que o quadro mostra naquele instante?
