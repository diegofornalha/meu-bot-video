# Contrato de um efeito (Estúdio de melhoria)

Um efeito é **um arquivo**, `efeitos/<nn>.js`, que se soma à cena original e pode ser ligado e desligado a qualquer
momento. O palco (`melhoria/base/palco.js`) carrega a cena original, depois os efeitos, e desenha.

```js
export async function criar({ THREE, SPARK, renderer, spark, scene, camera, cena, largura, altura, fps, duracao, aleatorio, criarFiltro }) {
  // monta tudo uma vez, DESLIGADO: objeto novo entra com visible = false
  return {
    ligar(sim) { /* true: aplica; false: devolve a cena exatamente ao que era */ },
    atualizar(t) { /* o efeito no instante t (segundos); só é chamado com o efeito ligado, depois do atualizar da cena */ },
    desenhar: null,   // só para filtro de tela inteira (ver abaixo)
  };
}
```

- `scene` e `camera` são as da cena original, já montadas no instante 0; `cena` é o que o `criar` dela devolveu. Ache os
  objetos com `scene.traverse` ou `scene.getObjectByName`, pela geometria, material ou posição que você leu no código.
- Complementos do three: `import { Reflector } from 'three/addons/objects/Reflector.js'`. Além deles, só `../_base/ruido.js`: **não há rede**, nem
  textura, modelo ou fonte de fora. Textura se faz por código (`CanvasTexture`, `DataTexture`, shader).

## As regras que não dobram
1. **Desligado é a original.** O Estúdio compara a imagem com a captura inicial. `criar` não muda nada à vista; `ligar(false)`
   desfaz tudo, inclusive sombras (`castShadow`, `renderer.shadowMap.enabled`), névoa, fundo, luzes e materiais. Guarde o
   valor antigo antes de trocar. Para mudar um material, troque por um clone (`mesh.material = meu`) e devolva o antigo.
   Ligar ou desligar `shadowMap` pede `material.needsUpdate = true` nos materiais que recebem sombra.
2. **A câmera não é sua.** Posição, direção, lente, `near` e `far` ficam. O palco devolve a câmera depois de cada efeito e reprova
   quem mexeu. Mudar o foco é trabalho de filtro, não de câmera.
3. **`atualizar(t)` é função só de `t`.** O palco pede instantes fora de ordem. Nada de `Date.now()`, `Math.random()` nem de
   somar a cada chamada. Acaso só com semente: `const acaso = aleatorio(7)`.
4. **A composição fica.** O que existe continua no lugar e do mesmo tamanho, salvo no que o pedido manda variar.
5. **Não chame `renderer.render` em `atualizar`** sem devolver o alvo (`renderer.setRenderTarget(null)`) e o que mais mudou.
   Não mude o tamanho do renderer nem crie outro.
6. **Funcione sozinho e acompanhado.** Qualquer combinação de efeitos pode estar ligada: não dependa de outro efeito. Se outro
   já trocou o material do mesmo objeto, guarde o que achar na hora de ligar, não o que havia em `criar`.

## Receitas
- **Sombra de algo fora do quadro:** objeto invisível que ainda projeta sombra = material com `colorWrite: false, depthWrite: false`
  e `castShadow = true` (com `visible = false` a sombra some). Folha recortada: `alphaMap` ou forma própria, com `alphaTest` no
  `customDepthMaterial`. Ajuste o volume da câmera de sombra da luz e o `bias`. Balanço do vento: soma de senos de `t` com fases
  diferentes por galho. Alternativa barata: textura de sombra animada multiplicada no material do chão por `onBeforeCompile`.
- **Variação por peça (tábua, tijolo, telha):** com malhas soltas, escala e material por malha; com `InstancedMesh`, atributo por
  instância. Mancha que atravessa as peças: ruído calculado na **posição do mundo**, não no uv de cada peça.
- **Água:** reflexo do céu e do entorno com `Reflector`/`Water` dos addons, ou céu por conta no shader (direção refletida);
  fresnel; cor por profundidade (raso claro, fundo escuro) a partir da distância da margem ou do relevo do fundo.
- **Ruído em shader:** `import { RUIDO } from '../_base/ruido.js'` e `${RUIDO}` no começo do shader, fora de `main`: `snoise(vec3)`,
  `cellular(vec2)` e `nuvem(vec3)` (quatro oitavas).

## Filtro de tela inteira (foco, neblina por distância)
```js
const f = criarFiltro({
  uniforms: { foco: { value: 3 }, forca: { value: 0 } },
  fragmento: `uniform float foco; uniform float forca;
    vec3 filtro(vec2 uv) { float d = distancia(uv); /* ... amostra tCor em volta, com passo ... */ return texture2D(tCor, uv).rgb; }`,
});
return { ligar(sim) {}, atualizar(t) { f.uniforms.foco.value = /* … */ 3; }, desenhar: f.desenhar };
```
O `criarFiltro` cuida da suavização, da profundidade e da conversão de cor. No fragmento há `tCor` (a imagem como vai à tela;
para borrar ou somar, `paraLuz(cor)` em cada amostra e `paraTela(cor)` no fim), `tProf`, `passo` (um pixel em uv) e `distancia(uv)` (metros até a câmera). Foco bom: círculo de confusão pela diferença de
distância, amostras em disco (16 a 48), e o que está nítido na frente não vaza para o fundo borrado.
