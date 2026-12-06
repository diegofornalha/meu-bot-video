// O palco: monta o renderer do three, o Spark (3DGS) e o filtro ASCII, carrega a cena.js do projeto e mostra
// qualquer instante dela. Contrato da cena em generativo/CONTRATO.md.
//   window.__palco.pronto     promessa: a cena carregou (rejeita com o erro dela)
//   window.__palco.quadro(t)  desenha o instante t (segundos) e só volta com o quadro inteiro na tela
// Sem ?render na URL, toca em laço no tempo real (para olhar no navegador).
import * as THREE from 'three';
import * as SPARK from '@sparkjsdev/spark';
import { criarAscii } from './ascii.js';
import { criarPixel } from './pixel.js';

const cfg = await (await fetch('/palco.json')).json();
const { largura, altura, fps, duracao, motor } = cfg;

/** Números ao acaso que se repetem: a mesma semente dá sempre a mesma sequência (o vídeo sai igual a cada render). */
export function aleatorio(semente = 1) {
  let a = (semente >>> 0) || 1;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// o relógio é o do vídeo, não o do computador: o Spark lê o instante daqui
class Relogio extends THREE.Timer { t = 0; d = 0; update() { return this; } getElapsed() { return this.t; } getDelta() { return this.d; } }

// O motor combinado: a cena 3D (splats e malhas) no fundo e, por cima, a mesma cena em pixels e em caracteres, cada
// camada com a opacidade e a área que a cena disser a cada instante: visual(t) → { ascii, pixel, areaAscii, areaPixel }.
function montarMisto({ gl, tela, largura, altura, visual, ascii, pixel }) {
  tela.width = largura; tela.height = altura;
  const ctx = tela.getContext('2d'), camadaAscii = new OffscreenCanvas(largura, altura);
  const pintorAscii = criarAscii(camadaAscii, largura, altura, ascii), pintorPixel = criarPixel(largura, altura, pixel);
  const peso = v => Math.min(1, Math.max(0, Number(v) || 0));
  // área em frações do quadro [x0, y0, x1, y1]; sem área, o quadro inteiro
  const recorte = a => { const [x0, y0, x1, y1] = Array.isArray(a) && a.length === 4 ? a.map(peso) : [0, 0, 1, 1]; ctx.beginPath(); ctx.rect(x0 * largura, y0 * altura, Math.max(0, x1 - x0) * largura, Math.max(0, y1 - y0) * altura); ctx.clip(); };
  return {
    desenha(t) {
      const v = (typeof visual === 'function' ? visual(t) : visual) || {}, a = peso(v.ascii), p = peso(v.pixel);
      ctx.globalAlpha = 1; ctx.imageSmoothingEnabled = true; ctx.drawImage(gl, 0, 0, largura, altura);
      if (p > 0) { const pequeno = pintorPixel.desenha(gl); ctx.save(); recorte(v.areaPixel); ctx.globalAlpha = p; ctx.imageSmoothingEnabled = false; ctx.drawImage(pequeno, 0, 0, largura, altura); ctx.restore(); }
      if (a > 0) { pintorAscii.desenha(gl); ctx.save(); recorte(v.areaAscii); ctx.globalAlpha = a; ctx.drawImage(camadaAscii, 0, 0); ctx.restore(); }
    },
  };
}

async function montar() {
  const gl = document.getElementById('gl'), texto = document.getElementById('texto'), sobre = document.getElementById('sobre');
  const renderer = new THREE.WebGLRenderer({ canvas: gl, antialias: false, alpha: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1); renderer.setSize(largura, altura, false);
  gl.style.width = `${largura}px`; gl.style.height = `${altura}px`;
  sobre.width = largura; sobre.height = altura;
  const relogio = new Relogio();
  // autoUpdate desligado: a cada quadro o palco manda atualizar e espera a ordenação dos splats terminar antes de desenhar
  const spark = new SPARK.SparkRenderer({ renderer, timer: relogio, autoUpdate: false, enableLod: false });
  const mod = await import('/cena.js');
  if (typeof mod.criar !== 'function') throw new Error('a cena.js precisa exportar a função criar(ctx)');
  const cena = await mod.criar({ THREE, SPARK, renderer, spark, largura, altura, fps, duracao, motor, aleatorio });
  if (!cena?.scene?.isScene || !cena?.camera?.isCamera) throw new Error('criar(ctx) precisa devolver { scene, camera, atualizar(t) }');
  if (!spark.parent) cena.scene.add(spark);
  const malhas = []; cena.scene.traverse(o => { if (o instanceof SPARK.SplatMesh) malhas.push(o); });
  await Promise.all(malhas.map(m => m.initialized));
  let ascii = null, misto = null;
  if (motor === 'ascii') { ascii = criarAscii(texto, largura, altura, { ...(mod.ascii || {}), ...(cena.ascii || {}) }); gl.style.visibility = 'hidden'; }
  else if (motor === 'misto') misto = montarMisto({ gl, tela: texto, largura, altura, visual: cena.visual || mod.visual, ascii: { ...(mod.ascii || {}), ...(cena.ascii || {}) }, pixel: { ...(mod.pixel || {}), ...(cena.pixel || {}) } });
  else texto.remove();
  if (misto) gl.style.visibility = 'hidden';
  const sctx = sobre.getContext('2d'), sobrepor = cena.sobrepor || mod.sobrepor;
  if (!sobrepor) sobre.remove();

  // luz média e contraste do quadro (0 a 1), numa cópia de 32 × 32: a conferência usa para achar quadro preto ou chapado
  const mini = new OffscreenCanvas(32, 32), mctx = mini.getContext('2d', { willReadFrequently: true });
  function medida() {
    mctx.fillStyle = '#000'; mctx.fillRect(0, 0, 32, 32); mctx.drawImage(ascii || misto ? texto : gl, 0, 0, 32, 32);
    const d = mctx.getImageData(0, 0, 32, 32).data; let soma = 0, soma2 = 0;
    for (let i = 0; i < d.length; i += 4) { const l = (0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]) / 255; soma += l; soma2 += l * l; }
    const n = d.length / 4, luz = soma / n; return { luz: +luz.toFixed(4), contraste: +Math.sqrt(Math.max(0, soma2 / n - luz * luz)).toFixed(4) };
  }

  async function quadro(t, { medir = false } = {}) {
    relogio.d = t - relogio.t; relogio.t = t;
    cena.atualizar?.(t);
    cena.scene.updateMatrixWorld(true); cena.camera.updateMatrixWorld(true);
    await spark.update({ scene: cena.scene, camera: cena.camera });
    renderer.render(cena.scene, cena.camera);
    if (ascii) ascii.desenha(gl);
    if (misto) misto.desenha(t);
    if (sobrepor) { sctx.clearRect(0, 0, largura, altura); sctx.save(); sobrepor(sctx, t, { largura, altura, duracao }); sctx.restore(); }
    return { splats: spark.activeSplats, chamadas: renderer.info.render.calls, triangulos: renderer.info.render.triangles, ...(medir ? medida() : {}) };
  }
  return { quadro, cena, spark, renderer };
}

const palco = { cfg, erro: null };
palco.pronto = montar().then(p => { Object.assign(palco, p); return true; }, e => { palco.erro = String(e?.stack || e); throw e; });
window.__palco = palco;

if (!new URLSearchParams(location.search).has('render')) {
  palco.pronto.then(() => { const ini = performance.now(); let livre = true; const volta = async () => { if (livre) { livre = false; await palco.quadro(((performance.now() - ini) / 1000) % duracao).catch(e => console.error(e)); livre = true; } requestAnimationFrame(volta); }; volta(); }, () => {});
}
