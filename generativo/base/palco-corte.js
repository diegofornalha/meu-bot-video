// O palco do motor Corte 3D: three.js com luz de estúdio, sombra e oclusão, mais o kit de peças (corte.js).
// Contrato da cena em generativo/CONTRATO-CORTE.md. Mesma interface dos outros palcos: window.__palco.pronto e .quadro(t).
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';
import { criarKit, aleatorio } from './corte.js';
import { pecasDeMecanismo } from './mecanismo.js';
import { pecasDeBlocos } from './blocos.js';

const cfg = await (await fetch('/palco.json')).json();
const { largura, altura, fps, duracao } = cfg;

async function montar() {
  const gl = document.getElementById('gl'), sobre = document.getElementById('sobre'); sobre.width = largura; sobre.height = altura;
  const renderer = new THREE.WebGLRenderer({ canvas: gl, antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1); renderer.setSize(largura, altura, false); gl.style.width = `${largura}px`; gl.style.height = `${altura}px`;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.localClippingEnabled = true;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(35, largura / altura, 0.1, 400);
  const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.45;
  scene.background = new THREE.Color('#bfdcec');
  const ceu = new THREE.HemisphereLight('#e6f3ff', '#7a6248', 0.7); scene.add(ceu);
  // o sol acompanha o alvo da câmera: a sombra fica nítida onde se olha
  const sol = new THREE.DirectionalLight('#fff1d8', 2.6); sol.castShadow = true; sol.shadow.mapSize.set(4096, 4096); sol.shadow.bias = -0.0004; sol.shadow.normalBias = 0.03; scene.add(sol, sol.target);
  const avisos = [], avisa = a => avisos.includes(a) || avisos.push(a), kit = criarKit({ THREE, scene, camera, largura, altura, duracao, avisa });
  const ajuste = { desfoque: 0 }; Object.assign(kit, pecasDeMecanismo({ THREE, kit, scene, ceu, sol, ajuste }));
  if (cfg.motor === 'blocos') Object.assign(kit, pecasDeBlocos({ THREE, kit, scene, renderer, ceu, sol, largura, altura, duracao, aleatorio, avisa }));
  const mod = await import('/cena.js');
  if (typeof mod.criar !== 'function') throw new Error('a cena.js precisa exportar a função criar(ctx)');
  const cena = await mod.criar({ THREE, scene, camera, renderer, kit, sol, ceu, largura, altura, fps, duracao, aleatorio });
  if (typeof cena?.atualizar !== 'function') throw new Error('criar(ctx) precisa devolver { atualizar(t) }');
  if (!kit.temCamera) throw new Error('falta a câmera: chame kit.camera([{ t, de, para }, …]) em criar');
  // o ruído da oclusão sai de Math.random: com semente, o mesmo quadro sai igual a cada render
  const acasoDoNavegador = Math.random; Math.random = aleatorio(5);
  const alvo = new THREE.WebGLRenderTarget(largura, altura, { type: THREE.HalfFloatType, samples: 4 });
  const comp = new EffectComposer(renderer, alvo); comp.setPixelRatio(1); comp.setSize(largura, altura);
  comp.addPass(new RenderPass(scene, camera));
  const ao = new GTAOPass(scene, camera, largura, altura); ao.updateGtaoMaterial({ radius: 0.7, distanceExponent: 1.4, thickness: 1, scale: 1.1, samples: 16 }); ao.blendIntensity = 0.9; comp.addPass(ao);
  // só o mecanismo pede desfoque de lente: o que está longe do ponto olhado sai de foco
  const foco = ajuste.desfoque ? new BokehPass(scene, camera, { focus: 10, aperture: 0.0005 * ajuste.desfoque, maxblur: 0.006 }) : null; if (foco) comp.addPass(foco);
  comp.addPass(new OutputPass()); Math.random = acasoDoNavegador;

  const sctx = sobre.getContext('2d'), mini = new OffscreenCanvas(32, 32), mctx = mini.getContext('2d', { willReadFrequently: true });
  function medida() {
    mctx.drawImage(gl, 0, 0, 32, 32); const d = mctx.getImageData(0, 0, 32, 32).data; let s = 0, s2 = 0;
    for (let i = 0; i < d.length; i += 4) { const l = (0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]) / 255; s += l; s2 += l * l; }
    const n = d.length / 4, luz = s / n; return { luz: +luz.toFixed(4), contraste: +Math.sqrt(Math.max(0, s2 / n - luz * luz)).toFixed(4) };
  }
  async function quadro(t, { medir = false } = {}) {
    avisos.length = 0;
    kit.noInstante(t); cena.atualizar(t); scene.updateMatrixWorld(true);
    const { alvo: a, distancia } = kit.olhar, r = Math.min(45, Math.max(6, distancia * 0.75));
    sol.target.position.copy(a); sol.position.copy(a).add(kit.direcaoDoSol.clone().multiplyScalar(80));
    Object.assign(sol.shadow.camera, { left: -r, right: r, top: r, bottom: -r, near: 1, far: 170 }); sol.shadow.camera.updateProjectionMatrix(); sol.target.updateMatrixWorld(); sol.updateMatrixWorld();
    if (foco) foco.uniforms.focus.value = distancia;
    renderer.info.autoReset = false; renderer.info.reset(); comp.render(0);
    sctx.clearRect(0, 0, largura, altura); sctx.save(); kit.desenhaTextos(sctx, t); sctx.restore();
    if (cena.sobrepor) { sctx.save(); cena.sobrepor(sctx, t, { largura, altura, duracao }); sctx.restore(); }
    return { splats: 0, triangulos: renderer.info.render.triangles, avisos: [...avisos], ...(medir ? medida() : {}) };
  }
  return { quadro, cena, renderer };
}
const palco = { cfg, erro: null };
palco.pronto = montar().then(p => { Object.assign(palco, p); return true; }, e => { palco.erro = String(e?.stack || e); throw e; });
window.__palco = palco;
if (!new URLSearchParams(location.search).has('render')) palco.pronto.then(() => { const ini = performance.now(); const volta = async () => { await palco.quadro(((performance.now() - ini) / 1000) % duracao).catch(e => console.error(e)); requestAnimationFrame(volta); }; volta(); }, () => {});
