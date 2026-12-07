# Contrato da cena (motor de sprite stacking)

A cena de um vídeo é **um arquivo, `cena.js`**, na pasta do projeto, mais as tiras de fatias em `pilhas/`. O palco
(`generativo/base/palco-pilha.js`) carrega esse arquivo num Chrome sem janela, pede cada instante do vídeo e fotografa.

Sprite stacking: um objeto é uma **tira de fatias** vistas de cima, a do chão à esquerda e o teto à direita. O palco
desenha as fatias de baixo para cima, cada uma girada pelo mesmo ângulo, achatada pela inclinação da câmera e levantada
1 px: o objeto parece 3D e gira em qualquer ângulo, em pixels nítidos. A técnica e o fatiador vêm da skill
sprite-stacking (Daniel White, MIT).

## De onde vêm as tiras

1. **Quatro vistas** do objeto (de cima, de lado, de frente, de trás), em pixel art, numa linha só, sobre branco, com
   pelo menos 40 px de folga entre elas. Você as desenha num script Python com Pillow, um pixel de arte por pixel,
   ampliadas 8× com `Image.NEAREST`:
   ```sh
   node py.mjs desenhar.py          # o seu script, desta pasta; grava vistas-<nome>.png
   ```
   De cima: a frente aponta para **baixo**. De lado: a frente aponta para a **esquerda**. Mesma escala nas quatro:
   comprimento, largura e altura batem pixel a pixel. Contorno escuro de 1 px em cada vista, cores chapadas, rampa de 3
   a 4 tons por material (sombra fria, meio saturado, luz quente), sem degradê e sem suavização.
2. **Fatiar** (o `views_to_slices.py` da skill):
   ```sh
   node fatiar.mjs vistas-carro.png pilhas/carro.png --slices 36 --preview conferir-carro.png
   ```
   `--slices` = a altura da vista de lado em pixels de arte, com o contorno. Opções que mais importam: `--round`
   (torre, balão, vaso, garrafa: o que é redondo e mais estreito que a base), `--top-nose down` (tudo que não é
   veículo), `--side-nose right` (a vista de lado olha para a direita), `--colours 32` (pintura detalhada),
   `--shade 0.12` a `0.25`. A lista inteira está no passo 2 do SKILL.md.
3. **Conferir**: leia `conferir-<nome>.png` com Read. Só siga com a folha boa.

O fatiador guarda um voxel só onde **as quatro vistas** o cobrem. Por isso: o que é redondo precisa de um círculo na
vista de cima; saliência numa parede vira uma aba ao longo da parede inteira (pinte as pequenas chapadas); vão fechado
dentro de uma vista vira sólido; peça fina tem pelo menos 2 px; o objeto fica centrado nas vistas (senão gira fora do
eixo).

**Quanto detalhe:** o vídeo sai em 1080p com o pixel de arte ampliado de 4 a 6 vezes. Objeto de destaque: 36 a 56
fatias, de 30 a 150 px de lado. Objeto de 15 px ampliado 9× fica grosseiro e treme ao girar.

## O que a cena.js exporta

```js
export const arte = { escala: 5, fundo: '#243b3a' };   // opcional

export async function criar({ pilhas, largura, altura, escala, fps, duracao, aleatorio }) {
  const carro = await pilhas.carregar('pilhas/carro.png', 36);   // 36 = o --slices usado ao fatiar
  return {
    desenhar(q, t) { /* põe o instante t na tela, em pixels de arte */ },
    sobrepor(ctx, t, { largura, altura, duracao }) { /* opcional: texto nítido por cima, no tamanho do vídeo */ },
  };
}
```

- `largura` e `altura` de `criar` são o quadro **em pixels de arte** (o vídeo dividido por `escala`). Com `escala: 5`,
  um vídeo de 1080 × 1920 tem 216 × 384 pixels de arte. `escala` é um inteiro que divide os dois lados do vídeo (3, 4,
  5, 6, 8); o padrão é 4.
- `pilhas.carregar(caminho, fatias)` lê uma tira da pasta da cena. A largura do PNG tem de dividir por `fatias`: se
  refatiar com outro `--slices`, mude o número aqui também (o palco recusa a tira que não divide).
- `pilhas.deVoxels(w, h, n, (x, y, z) => cor)` faz uma pilha por conta, para objeto simples de apoio: `cor` é
  `'#rrggbb'` ou nada (vazio); a frente aponta para +y; `z` é a altura, 0 no chão.
- Não há rede, nem npm, nem `requestAnimationFrame`: o palco chama `desenhar`.

## `desenhar(q, t)`: três camadas

1. **O chão** — `q.ctx` é um canvas 2D em pixels de arte, já pintado com `arte.fundo`: grama, rua, água, céu. Desenhe
   com `fillRect` e formas de pixel inteiro (o canvas não suaviza imagem, mas linha diagonal e círculo saem com borda
   meio-tom: prefira retângulos, ou um traço grosso onde a borda não importa).
2. **Os objetos** — `q.pilha(pilha, opções)` e `q.item(y, fn)`. São desenhados **do fundo para a frente pelo ponto de
   apoio** (o `y`), cada objeto inteiro: quem está mais embaixo na tela cobre quem está mais em cima.
3. **Por cima** — `q.porCima(ctx => …)`: chuva, faíscas, moldura, num canvas em pixels de arte.

```js
q.pilha(carro, {
  x: 108, y: 200,          // ponto de apoio (o centro da base), em pixels de arte; pode ser número quebrado
  giro: t * 0.6,           // radianos; 0 = a frente do objeto para baixo
  squash: 0.75,            // inclinação da câmera: 0,75 é o padrão; 1 olha reto de cima; abaixo de 0,6 o teto vira lasca
  espacamento: 1,          // quanto cada fatia sobe, em px (1; 2,5 "explode" as camadas)
  tamanho: 1,              // inteiro: 2 desenha o objeto com o dobro de pixels de tela
  sombra: true,            // ou { dx: 2, dy: 3, alfa: 0.28, cor: '#000' }: a base do objeto projetada no chão
  contorno: '#16161d',     // o traço de 1 px em volta do objeto pronto; null = sem traço
  alturas: z => z,         // a altura de cada fatia; null = a fatia ainda não aparece
  desvioX: (z, n) => 0,    // deslocamento de cada fatia, em px
  desvioY: (z, n) => 0,
  alfa: 1, ordem: 0,       // ordem: soma ao y só para decidir quem fica na frente
});
```

Os números que não se chutam (vêm da skill):

- `espacamento: 1` e `squash: 0.75`. Câmera que inclina: `squash = sin(elevação)`, `espacamento = cos(elevação)`.
- **Quem anda aponta a frente para onde vai:** a frente da tira é +y, então `giro = Math.atan2(vy, vx) - Math.PI / 2`.
  Confira na foto: se o objeto anda de lado ou de ré, a frente das suas vistas não é +y; acerte a soma.
- **Movimento contínuo:** `x` e `y` ficam em número quebrado (o palco arredonda no pixel de tela, não no de arte). Não
  use `Math.round` na posição.
- **Entrar em cena é crescer do chão**, não surgir do nada: com `alturas`, as fatias chegam uma a uma, de baixo para
  cima (`z > frente ? null : z`), com a frente indo até `n` mais a folga do assentamento. O que voa ou navega entra pelo
  caminho dele. Nada de esmaecer um objeto no ar.
- **Balanço de planta, bandeira, alga:** `desvioX: (z, n) => Math.sin(t * f - z * onda + fase) * amp * (z / (n - 1)) ** 2`
  (o pé fica preso, a ponta balança).
- **Sombra** sempre que o objeto toca o chão; objeto que voa: sombra menor e mais longe (`dx`, `dy` maiores, `alfa` menor).
- Uma esfera de raio `R` no plano precisa de meia-altura `R · √(1 − squash²) / espacamento` em fatias, senão vira ovo.

## As três regras que não dobram

1. **`desenhar(q, t)` é função só de `t`.** O palco pede instantes fora de ordem (as fotos de conferência pulam no
   tempo) e o mesmo instante tem de dar o mesmo quadro. Nada de `Date.now()`, `performance.now()`, `Math.random()`, nem
   de somar a cada chamada (`x += 1`). Escreva `x = x0 + v * t`. Partícula nasce de `t`: a hora e a direção de cada uma
   são sorteadas uma vez em `criar`.
2. **Acaso só com semente:** `const acaso = aleatorio(7)` devolve uma função que dá números de 0 a 1, sempre os mesmos
   para a mesma semente.
3. **O vídeo dura `duracao` segundos, do começo ao fim.** Planeje as cenas dentro desse tempo; o último segundo fecha a
   ideia (não corta no meio de um movimento).

## Composição

- **O objeto de destaque ocupa de 35 a 60 % do quadro** no momento dele. Mostre-o girando uma volta inteira ao menos
  uma vez: é onde a técnica aparece.
- **Algo gira ou anda o tempo todo.** Quadro parado em sprite stacking parece desenho comum.
- Vídeo vertical: nada importante nos 12 % de cima nem nos 18 % de baixo (os aplicativos põem botões ali), e 5 % de
  margem dos lados.
- Poucos objetos bem feitos rendem mais que muitos pequenos. Repetir um objeto de apoio (árvores, postes) dá o cenário.

## `sobrepor(ctx, t, info)`: texto e marca por cima

Um canvas 2D transparente, **do tamanho do vídeo** (não em pixels de arte), limpo a cada quadro. Serve para título e
legenda. Fontes do sistema; `ui-monospace, Menlo, monospace` em negrito combina com pixel art. Corpo de pelo menos 4 %
da largura. Entradas e saídas por `ctx.globalAlpha` em função de `t`.

## Olhar o que fez

Na pasta do projeto:

```sh
node foto.mjs --folha 6          # 6 instantes do vídeo lado a lado em fotos/folha.jpg (o filme inteiro num relance)
node foto.mjs --t 2.5            # um instante em tamanho real: fotos/quadro-2_50s.png
node foto.mjs --t 0,4.5,11       # vários
```

O comando imprime, por foto, a luz média e o contraste (0 a 1), quantas pilhas entraram, e **os erros da página**
(exceção, tira que não carregou). Depois leia a imagem com Read e olhe de verdade: o enquadramento, se o objeto se
reconhece sem legenda, se a frente dele aponta para onde ele vai, se há listra ou pontilhado dentro do corpo, se o texto
cabe. Erro de página, quadro preto, cena parada ou nenhuma pilha reprovam o vídeo.
