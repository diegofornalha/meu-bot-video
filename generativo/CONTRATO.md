# Contrato da cena (motores 3dgs, ascii e combinado)

A cena de um vídeo é **um arquivo, `cena.js`**, na pasta do projeto. O palco (`generativo/base/palco.js`) carrega esse
arquivo num Chrome sem janela, pede cada instante do vídeo e fotografa. O motor `pixel` não usa este contrato: segue a
skill pixelcore.

## O que a cena.js exporta

```js
export async function criar({ THREE, SPARK, renderer, spark, largura, altura, fps, duracao, motor, aleatorio }) {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, largura / altura, 0.05, 200);
  // ... monta tudo uma vez ...
  return {
    scene, camera,
    atualizar(t) { /* põe a cena no instante t, em segundos, de 0 a duracao */ },
    sobrepor(ctx, t, { largura, altura, duracao }) { /* opcional: canvas 2D por cima do quadro (título, legenda) */ },
  };
}
export const ascii = { colunas: 96 };   // opcional, nos motores ascii e combinado
```

- `THREE` é o three.js 0.187; `SPARK` é o Spark 2.4 (gaussian splats). Importe complementos do three com
  `import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'` (o caminho `three/addons/` é a pasta
  `examples/jsm`). Não importe mais nada: **não há rede** (nem CDN, nem fonte, nem imagem de fora) e não há npm.
- `renderer` já está criado no tamanho do vídeo (`largura` × `altura`, proporção de pixel 1). Não crie outro, não mude o
  tamanho, não chame `renderer.render` nem `requestAnimationFrame`: o palco desenha.
- `spark` é o `SparkRenderer` do palco; ele entra na `scene` sozinho. Ajustes úteis nele, se a cena pedir:
  `spark.apertureAngle` e `spark.focalDistance` (profundidade de campo), `spark.falloff` (1 = gaussiana; 0 = disco chapado).

## As três regras que não dobram

1. **`atualizar(t)` é função só de `t`.** O palco pede instantes fora de ordem (as fotos de conferência pulam no tempo) e o
   mesmo instante tem de dar o mesmo quadro. Nada de `Date.now()`, `performance.now()`, `Math.random()`, nem de somar a
   cada chamada (`x += 0.01`). Escreva `x = t * 0.6`. Simulação que depende do passo anterior (partícula com
   velocidade) vira fórmula fechada de `t`, ou é calculada inteira em `criar` e só lida em `atualizar`.
2. **Acaso só com semente:** `const acaso = aleatorio(7)` devolve uma função que dá números de 0 a 1, sempre os mesmos
   para a mesma semente.
3. **O vídeo dura `duracao` segundos, do começo ao fim.** Planeje as cenas dentro desse tempo; o último segundo fecha a
   ideia (não corta no meio de um movimento).

## Gaussian splats por código (motor 3dgs)

Um splat é uma mancha gaussiana 3D: centro, três raios (um por eixo), rotação, opacidade e cor. Milhares deles, pequenos
e sobrepostos, formam superfícies, fumaça, poeira, pelo, luz. É o material do motor 3dgs: **o assunto do vídeo é feito de
splats**; malha comum do three entra só de apoio.

```js
const c = new THREE.Vector3(), raios = new THREE.Vector3(), q = new THREE.Quaternion(), cor = new THREE.Color();
const nuvem = new SPARK.SplatMesh({
  constructSplats: splats => {
    for (let i = 0; i < 30000; i++) {
      c.set(x, y, z);                 // centro, em unidades da cena
      raios.set(0.03, 0.02, 0.006);   // raio (desvio padrão) em cada eixo; um eixo fino = disco deitado
      q.setFromUnitVectors(new THREE.Vector3(0, 0, 1), normal);   // para onde aponta o eixo fino
      cor.setHSL(0.6, 0.7, 0.5);
      splats.pushSplat(c, raios, q, 0.85, cor);                   // opacidade de 0 a 1
    }
  },
});
scene.add(nuvem);
```

- `SplatMesh` é um `Object3D`: `position`, `rotation`, `scale` movem o conjunto inteiro (é o jeito barato de animar).
  `nuvem.opacity` (0 a 1) faz surgir e sumir; `nuvem.recolor` (uma `THREE.Color`) tinge.
- **Tamanho que se vê:** o splat aparece até ~2,8 raios do centro. Para uma superfície fechada, o espaço entre centros
  fica perto de 1 raio. Raio grande demais vira borrão; pequeno demais, poeira com buracos. Olhe a foto e acerte.
- **Quantidade:** 20 a 150 mil splats no total rendem bem e renderizam rápido. Passe de 400 mil só com motivo.
- **Superfícies:** amostre a forma (esfera, toro, terreno por função de altura, pontos de uma `BufferGeometry` com
  `MeshSurfaceSampler` de `three/addons/math/MeshSurfaceSampler.js`) e ponha um disco achatado em cada ponto, com o eixo
  fino na normal. A cor sai de uma conta sua (luz falsa = produto escalar da normal com a direção da luz, faixas, ruído):
  splats **não recebem as luzes do three**, a cor que você der é a que aparece.
- **Animar splat por splat** (ondas, formar e desfazer, morfar):
  ```js
  const ps = nuvem.packedSplats;
  for (let i = 0; i < N; i++) { c.set(...); ps.setSplat(i, c, raios, q, opacidade, cor); }
  ps.needsUpdate = true; nuvem.updateVersion();
  ```
  Custa por quadro: até ~60 mil splats animados assim está bem. Guarde as posições de base em `criar`.
- **Texto em splats:** `const titulo = SPARK.textSplats({ text: 'Olá', font: 'Arial', fontSize: 80, color: new THREE.Color('#fff') })`
  devolve um `SplatMesh` com um splat por pixel do texto (grande: use `titulo.scale.setScalar(0.004)` e ajuste pela
  foto). Só fontes do sistema. Para título nítido, prefira `sobrepor`.
- **Malhas comuns junto:** `THREE.Mesh` com luzes e materiais funciona na mesma cena e se cruza certo com os splats.

## Motor ascii

A cena é uma cena 3D comum (malhas iluminadas, ou splats) e o palco redesenha cada quadro em caracteres: a luz de cada
célula escolhe o caractere, a cor da cena pinta o caractere. O que rende:

- **Formas grandes e contraste forte.** Uma luz principal de um lado, sombra do outro, fundo preto. Detalhe menor que
  2 células some. Textura fina vira ruído.
- **Fundo da cena preto** (`scene.background = new THREE.Color('#000')`): preto vira espaço em branco, e a forma se
  recorta.
- Opções (`export const ascii = { … }`, todas opcionais):

  | opção | padrão | o que faz |
  |---|---|---|
  | `colunas` | 96 | caracteres por linha (48 = letra grande e gráfica; 140 = fina e detalhada) |
  | `rampa` | `' .:-=+*#%@'` | caracteres do escuro para o claro; pode ser qualquer texto (`' ░▒▓█'`, `' .oO0'`, `' 01'`) |
  | `cor` | `'cena'` | `'cena'` = a cor da cena em cada caractere; ou uma cor fixa (`'#39ff88'`, terminal verde) |
  | `fundo` | `'#000000'` | cor de trás das letras |
  | `contraste` | 1.15 | acima de 1 separa mais claro e escuro |
  | `brilho` | 1 | multiplica a cor dos caracteres (com `cor: 'cena'`) |
  | `inverter` | false | true: fundo claro e letra escura (troque `fundo` também) |
  | `negrito` | true | |

## Motor combinado (`misto`)

Uma cena 3D só (o assunto feito de splats, como no motor 3dgs) vista de três jeitos: **splats** (a cena como ela é),
**pixels** (a mesma cena em blocos grandes e poucas cores) e **ASCII** (a mesma cena em caracteres). A cena diz, a cada
instante, quanto de cada visual aparece e em que parte do quadro:

```js
export function visual(t) {          // função só de t, como atualizar(t); pode vir também no objeto que criar devolve
  return {
    pixel: 1, areaPixel: [0, 0, 0.5, 1],     // metade esquerda em pixels
    ascii: 0.8, areaAscii: [0, 0.6, 1, 1],   // faixa de baixo em caracteres, 80 % opaca
  };
}
export const ascii = { colunas: 72 };            // as mesmas opções do motor ascii
export const pixel = { largura: 120, niveis: 5 }; // pixels de arte na largura do quadro; tons por canal de cor
```

- `ascii` e `pixel` são pesos de 0 a 1 (0 ou ausente = a camada não aparece). As camadas se empilham nesta ordem:
  splats embaixo, pixels no meio, caracteres em cima. Sem `visual`, o vídeo sai só em splats.
- `areaAscii` e `areaPixel` são retângulos em frações do quadro, `[x0, y0, x1, y1]` (0,0 = canto de cima à esquerda).
  Sem área, a camada cobre o quadro inteiro. Animar a área faz **cortina** (a borda corre pela tela) e **tela dividida**;
  animar o peso faz **fusão**.
- Uma área de caracteres por cima esconde o que está embaixo (ela tem fundo próprio, a opção `fundo`). Para ver splats
  e caracteres lado a lado, dê áreas que não se cobrem.
- Os três visuais aparecem no vídeo, cada um por pelo menos 1,5 s, e a troca conta algo: revela, transforma, compara.
- O que vale para o ASCII vale aqui: formas grandes, contraste forte e fundo preto. Como splat não recebe luz do
  three, ponha a luz na cor (claro de um lado, escuro do outro), senão os caracteres e os pixels saem chapados.
- O filtro de pixels é só o visual. Pixel art de verdade, com luz calculada, é o motor `pixel` (skill pixelcore).

## `sobrepor(ctx, t, info)`: texto e marca por cima

Um canvas 2D transparente, do tamanho do vídeo, limpo a cada quadro. Serve para título, legenda, número, logotipo
desenhado. Fontes do sistema (`system-ui`, `Arial`, `Georgia`, `ui-monospace`, `Menlo`). Texto de vídeo vertical: corpo de
pelo menos 4 % da largura, dentro da área segura (5 % de margem dos lados; em vertical, nada importante nos 12 % de cima
nem nos 18 % de baixo, onde os aplicativos põem botões). Entradas e saídas por `ctx.globalAlpha` em função de `t`.

## Câmera e enquadramento

- Em vídeo vertical (1080 × 1920) o campo de visão do `PerspectiveCamera` é o da **altura**: na largura cabe pouco. Um
  objeto de 2 unidades de largura precisa da câmera a uns 7 de distância com `fov` 42. Olhe a foto antes de seguir.
- A câmera se move sempre (órbita lenta, aproximação, travelling): vídeo de câmera parada parece foto. Movimento suave,
  com começo e fim (`0.5 - 0.5 * Math.cos(Math.PI * k)`).
- O assunto ocupa de 40 a 70 % do quadro e não é cortado pela borda sem querer.

## Olhar o que fez

Na pasta do projeto:

```sh
node foto.mjs --folha 6          # 6 instantes do vídeo lado a lado em fotos/folha.jpg (o filme inteiro num relance)
node foto.mjs --t 2.5            # um instante em tamanho real: fotos/quadro-2_50s.png
node foto.mjs --t 0,4.5,11       # vários
```

O comando imprime, por foto, a luz média e o contraste (0 a 1), quantos splats entraram, e **os erros da página**
(exceção, arquivo que não carregou). Depois leia a imagem com Read e olhe de verdade: o enquadramento, se o assunto se
reconhece, se há buraco ou borrão, se o texto cabe. Erro de página, quadro preto ou cena parada reprovam o vídeo.
