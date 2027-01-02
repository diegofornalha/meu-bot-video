// Filtro de tela inteira para um efeito que mexe na imagem pronta (foco, neblina por distância, grão…). Cuida do que
// costuma dar errado: suavização, profundidade e conversão de cor. O fragmento define vec3 filtro(vec2 uv) e recebe:
//   tCor (a imagem como ela vai à tela), tProf (profundidade), passo (1 pixel, em uv), distancia(uv) (metros até a câmera), e os uniforms do efeito.
//   Para somar ou borrar, converta: paraLuz(cor) na entrada e paraTela(cor) na saída (borrar cor de tela escurece as bordas).
export function criarFiltro({ THREE, largura, altura, fragmento, uniforms = {} }) {
  const alvo = new THREE.WebGLRenderTarget(largura, altura, { type: THREE.HalfFloatType, samples: 4, depthTexture: new THREE.DepthTexture(largura, altura, THREE.UnsignedIntType) });
  // o alvo recebe a mesma cor que iria à tela (tom, cor e neblina iguais): sem isto, o filtro ligado já mudaria a cena
  alvo.isXRRenderTarget = true; alvo.texture.colorSpace = THREE.SRGBColorSpace;
  const u = { tCor: { value: alvo.texture }, tProf: { value: alvo.depthTexture }, passo: { value: new THREE.Vector2(1 / largura, 1 / altura) }, perto: { value: 0.1 }, longe: { value: 100 }, ...uniforms };
  const material = new THREE.ShaderMaterial({
    uniforms: u, depthTest: false, toneMapped: false, depthWrite: false,
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `#include <common>
      #include <packing>
      varying vec2 vUv; uniform sampler2D tCor; uniform sampler2D tProf; uniform vec2 passo; uniform float perto; uniform float longe;
      float distancia(vec2 uv) { return -perspectiveDepthToViewZ(texture2D(tProf, uv).x, perto, longe); }
      vec3 paraLuz(vec3 c) { return mix(pow((c + 0.055) / 1.055, vec3(2.4)), c / 12.92, vec3(lessThanEqual(c, vec3(0.04045)))); }
      vec3 paraTela(vec3 c) { c = max(c, 0.0); return mix(1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, c * 12.92, vec3(lessThanEqual(c, vec3(0.0031308)))); }
      ${fragmento}
      void main() { gl_FragColor = vec4(filtro(vUv), 1.0); }`,
  });
  const tela = new THREE.Scene(), camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
  q.frustumCulled = false; tela.add(q);
  return {
    uniforms: u,
    /** Para devolver em `desenhar`: desenha o que vem antes num alvo próprio e passa o filtro por cima. */
    desenhar({ renderer, camera: daCena, alvo: saida, anterior }) {
      u.perto.value = daCena.near; u.longe.value = daCena.far;
      anterior(alvo); renderer.setRenderTarget(saida); renderer.render(tela, camera);
    },
  };
}
