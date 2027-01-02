// O palco do Estúdio de melhoria: a cena original, sem tocar nela, mais uma lista de efeitos que ligam e desligam um a um.
//   __palco.quadro(t)        desenha o instante t com os efeitos ligados agora
//   __palco.escolher([1,3])  deixa ligados só estes efeitos
//   __palco.medir(t, n)      desenha o mesmo instante n vezes, esperando a placa de vídeo, e dá o tempo por quadro
//   __palco.comparar(url)    o quanto a tela está diferente de uma foto guardada
// A câmera é da cena original: depois de cada efeito ela volta ao que era, e quem tentou mexer fica anotado.
// Sem ?render na URL, toca ao vivo com o painel de ligar, desligar e comparar.
import * as THREE from 'three';
import * as SPARK from '@sparkjsdev/spark';
import { criarFiltro } from './filtro.js';

const daqui = r => new URL(r, document.baseURI).href;
const cfg = await (await fetch(daqui('palco.json'))).json();
const { largura, altura, fps, duracao, motor } = cfg;

export function aleatorio(semente = 1) {
  let a = (semente >>> 0) || 1;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
class Relogio extends THREE.Timer { t = 0; d = 0; update() { return this; } getElapsed() { return this.t; } getDelta() { return this.d; } }

const DA_CAMERA = ['fov', 'near', 'far', 'zoom', 'aspect', 'left', 'right', 'top', 'bottom'];
function retrato(c) { return { p: c.position.clone(), q: c.quaternion.clone(), s: c.scale.clone(), proj: c.projectionMatrix.clone(), n: Object.fromEntries(DA_CAMERA.filter(k => k in c).map(k => [k, c[k]])) }; }
/** Devolve a câmera ao retrato; diz se ela tinha sido mexida. */
function devolve(c, r) {
  const mexeu = c.position.distanceTo(r.p) > 1e-6 || 1 - Math.abs(c.quaternion.dot(r.q)) > 1e-9 || Object.entries(r.n).some(([k, v]) => Math.abs(c[k] - v) > 1e-9) || c.projectionMatrix.elements.some((v, i) => Math.abs(v - r.proj.elements[i]) > 1e-6);
  if (mexeu) { c.position.copy(r.p); c.quaternion.copy(r.q); c.scale.copy(r.s); Object.assign(c, r.n); c.projectionMatrix.copy(r.proj); c.projectionMatrixInverse.copy(r.proj).invert(); c.updateMatrixWorld(true); }
  return mexeu;
}

async function montar() {
  const gl = document.getElementById('gl'), sobre = document.getElementById('sobre');
  const renderer = new THREE.WebGLRenderer({ canvas: gl, antialias: false, alpha: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1); renderer.setSize(largura, altura, false);
  gl.style.width = `${largura}px`; gl.style.height = `${altura}px`; sobre.width = largura; sobre.height = altura;
  const relogio = new Relogio(), spark = new SPARK.SparkRenderer({ renderer, timer: relogio, autoUpdate: false, enableLod: false });
  const comum = { THREE, SPARK, renderer, spark, largura, altura, fps, duracao, motor, aleatorio };
  const mod = await import(daqui('original/cena.js'));
  if (typeof mod.criar !== 'function') throw new Error('a cena.js original precisa exportar a função criar(ctx)');
  const cena = await mod.criar(comum), { scene, camera } = cena || {};
  if (!scene?.isScene || !camera?.isCamera) throw new Error('criar(ctx) da cena original precisa devolver { scene, camera, atualizar(t) }');
  if (!spark.parent) scene.add(spark);

  const efeitos = [], cameraMexida = new Set();
  // a cena entra num instante antes dos efeitos: eles acham cada objeto no lugar
  cena.atualizar?.(0); camera.updateProjectionMatrix?.(); scene.updateMatrixWorld(true);
  for (const e of cfg.efeitos || []) {
    const r = retrato(camera); let m, x;
    try { m = await import(daqui(e.arquivo)); if (typeof m.criar !== 'function') throw new Error('falta exportar a função criar(ctx)'); x = await m.criar({ ...comum, scene, camera, cena, criarFiltro: o => criarFiltro({ THREE, largura, altura, ...o }) }); if (typeof x?.ligar !== 'function') throw new Error('criar(ctx) precisa devolver { ligar(sim), atualizar(t) }'); }
    catch (erro) { throw new Error(`efeito ${e.n} (${e.arquivo}): ${erro?.stack || erro}`); }
    if (devolve(camera, r)) cameraMexida.add(e.n);
    efeitos.push({ ...e, x, ligado: false });
  }
  const malhas = []; scene.traverse(o => { if (o instanceof SPARK.SplatMesh) malhas.push(o); }); await Promise.all(malhas.map(m => m.initialized));
  function escolher(quais) { for (const e of efeitos) { const sim = quais.includes(e.n); if (sim !== e.ligado) { e.ligado = sim; e.x.ligar(sim); } } }
  escolher(efeitos.filter(e => e.ligadoNoInicio !== false).map(e => e.n));

  const sctx = sobre.getContext('2d'), sobrepor = cena.sobrepor || mod.sobrepor; if (!sobrepor) sobre.remove();
  const mini = new OffscreenCanvas(32, 32), mctx = mini.getContext('2d', { willReadFrequently: true });
  function medida() {
    mctx.fillStyle = '#000'; mctx.fillRect(0, 0, 32, 32); mctx.drawImage(gl, 0, 0, 32, 32);
    const d = mctx.getImageData(0, 0, 32, 32).data; let soma = 0, soma2 = 0;
    for (let i = 0; i < d.length; i += 4) { const l = (0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]) / 255; soma += l; soma2 += l * l; }
    const n = d.length / 4, luz = soma / n; return { luz: +luz.toFixed(4), contraste: +Math.sqrt(Math.max(0, soma2 / n - luz * luz)).toFixed(4) };
  }
  async function quadro(t, { medir = false } = {}) {
    relogio.d = t - relogio.t; relogio.t = t;
    cena.atualizar?.(t);
    const r = retrato(camera), ligados = efeitos.filter(e => e.ligado);
    scene.updateMatrixWorld(true); camera.updateMatrixWorld(true);
    for (const e of ligados) { e.x.atualizar?.(t); if (devolve(camera, r)) cameraMexida.add(e.n); }
    scene.updateMatrixWorld(true); camera.updateMatrixWorld(true);
    await spark.update({ scene, camera });
    renderer.info.autoReset = false; renderer.info.reset();
    let desenha = alvo => { renderer.setRenderTarget(alvo); renderer.render(scene, camera); };
    for (const e of ligados) if (e.x.desenhar) { const anterior = desenha; desenha = alvo => { e.x.desenhar({ renderer, scene, camera, t, alvo, anterior }); if (devolve(camera, r)) cameraMexida.add(e.n); }; }
    desenha(null); renderer.setRenderTarget(null);
    if (sobrepor) { sctx.clearRect(0, 0, largura, altura); sctx.save(); sobrepor(sctx, t, { largura, altura, duracao }); sctx.restore(); }
    return { splats: spark.activeSplats, chamadas: renderer.info.render.calls, triangulos: renderer.info.render.triangles, ...(medir ? medida() : {}) };
  }
  const ctxGl = renderer.getContext(), ponto = new Uint8Array(4);
  /** Tempo por quadro na mesma posição de câmera. Lê um pixel a cada quadro: obriga a placa de vídeo a terminar antes de contar. */
  async function medir(t, n = 40) {
    const ms = [];
    for (let i = 0; i < n + 8; i++) { const a = performance.now(); const info = await quadro(t); ctxGl.readPixels(0, 0, 1, 1, ctxGl.RGBA, ctxGl.UNSIGNED_BYTE, ponto); if (i >= 8) ms.push(performance.now() - a); medir.info = info; }
    ms.sort((a, b) => a - b); const meio = Math.max(0.01, ms[ms.length >> 1]);
    return { ms: +meio.toFixed(2), fps: Math.round(1000 / meio), chamadas: medir.info.chamadas, triangulos: medir.info.triangulos };
  }
  const L = 320, A = Math.max(2, Math.round(320 * altura / largura));
  const pequeno = desenha => { const c = new OffscreenCanvas(L, A), x = c.getContext('2d', { willReadFrequently: true }); desenha(x); return x.getImageData(0, 0, L, A).data; };
  const daTela = () => pequeno(x => { x.drawImage(gl, 0, 0, L, A); if (sobrepor) x.drawImage(sobre, 0, 0, L, A); });
  const guardadas = new Map();
  const guardar = nome => { guardadas.set(nome, daTela()); return true; };
  /** { media, parte }: diferença média (0 a 1) e a parte da tela que mudou à vista. `com` = nome guardado ou endereço de uma foto. */
  async function comparar(com) {
    let a = guardadas.get(com);
    if (!a) { const b = await createImageBitmap(await (await fetch(daqui(com))).blob()); a = pequeno(x => x.drawImage(b, 0, 0, L, A)); }
    const b = daTela(); let soma = 0, mudou = 0;
    for (let i = 0; i < a.length; i += 4) { const d = (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2])) / 765; soma += d; if (d > 0.02) mudou++; }
    const n = a.length / 4; return { media: +(soma / n).toFixed(5), parte: +(mudou / n).toFixed(5) };
  }
  return { quadro, escolher, medir, guardar, comparar, cameraMexida: () => [...cameraMexida], efeitos, scene, camera, renderer };
}

const palco = { cfg, erro: null };
palco.pronto = montar().then(p => { Object.assign(palco, p); return true; }, e => { palco.erro = String(e?.stack || e); throw e; });
window.__palco = palco;
if (!new URLSearchParams(location.search).has('render')) palco.pronto.then(aoVivo, e => { const d = document.createElement('div'); d.id = 'painel'; d.innerHTML = '<div class="erro"></div>'; d.firstChild.textContent = `A cena não abriu: ${e.message}`; document.body.append(d); });

// ——— ao vivo: tempo correndo ou parado num instante, efeitos ligados e desligados, comparação e FPS na mesma câmera ———
function aoVivo() {
  const q = document.getElementById('quadro');
  const cabe = () => { const k = Math.min(innerWidth / largura, innerHeight / altura); q.style.transform = `translate(${(innerWidth - largura * k) / 2}px, ${(innerHeight - altura * k) / 2}px) scale(${k})`; }; cabe(); addEventListener('resize', cabe);
  const e = (tag, props = {}, ...f) => { const x = Object.assign(document.createElement(tag), props); x.append(...f); return x; };
  const marcas = palco.efeitos.map(ef => { const c = e('input', { type: 'checkbox', checked: ef.ligado, onchange: aplica }); c.dataset.n = ef.n; return e('label', {}, c, e('span', { textContent: `${ef.n}. ${ef.nome}` })); });
  const ligados = () => marcas.map(m => m.firstChild).filter(c => c.checked).map(c => Number(c.dataset.n));
  let t = Number(cfg.instante) || 0, tocando = false, ocupado = false, sujo = true, conta = 0, desde = performance.now(), antes = performance.now(), segurando = false;
  function aplica() { palco.escolher(segurando ? [] : ligados()); sujo = true; }
  const tempo = e('input', { type: 'range', min: 0, max: duracao, step: 1 / fps, value: t, ariaLabel: 'Instante da cena', oninput() { t = Number(tempo.value); tocar(false); sujo = true; } });
  const bt = e('button', { onclick: () => tocar(!tocando) }), num = e('span', { className: 'num' });
  const tocar = v => { tocando = v; bt.textContent = v ? 'Parar' : 'Tocar'; antes = performance.now(); conta = 0; desde = antes; };
  const segura = v => { segurando = v; aplica(); };
  const original = e('button', { textContent: 'Segure para ver a original', onpointerdown: () => segura(true), onpointerup: () => segura(false), onpointerleave: () => segurando && segura(false), onkeydown: ev => (ev.key === ' ' || ev.key === 'Enter') && !ev.repeat && segura(true), onkeyup: () => segura(false) });
  const tabela = e('table');
  const medir = e('button', { textContent: 'Comparar FPS aqui', async onclick() {
    medir.disabled = true; tocar(false); while (ocupado) await new Promise(r => setTimeout(r, 10)); ocupado = true;
    try {
      const linhas = []; const mede = async (nome, l) => { palco.escolher(l); linhas.push([nome, await palco.medir(t)]); };
      await mede('Original', []); for (const ef of palco.efeitos) await mede(`Só ${ef.n}. ${ef.nome}`, [ef.n]); if (ligados().length > 1) await mede('Os marcados juntos', ligados());
      tabela.replaceChildren(e('tr', {}, ...['Nesta câmera', 'FPS', 'ms por quadro'].map(x => e('th', { textContent: x }))), ...linhas.map(([nome, m]) => e('tr', {}, e('td', { textContent: nome }), e('td', { textContent: m.fps }), e('td', { textContent: m.ms }))));
    } finally { aplica(); ocupado = false; medir.disabled = false; }
  } });
  document.body.append(e('div', { id: 'painel' }, ...(marcas.length ? marcas : [e('div', { textContent: 'Cena original, sem efeitos ainda.' })]), e('div', { className: 'linha' }, bt, tempo, num), e('div', { className: 'linha' }, original, medir), tabela));
  tocar(false);
  async function volta(agora) {
    if (!ocupado && (tocando || sujo)) {
      ocupado = true; sujo = false; if (tocando) { t = (t + (agora - antes) / 1000) % duracao; if (t < 0) t = 0; tempo.value = t; } antes = agora;
      try { await palco.quadro(t); } catch (x) { console.error(x); } ocupado = false; conta++;
    }
    if (agora - desde > 500) { num.textContent = `${t.toFixed(1)} s${tocando ? ` · ${Math.round(conta * 1000 / (agora - desde))} FPS na tela` : ''}`; conta = 0; desde = agora; }
    requestAnimationFrame(volta);
  }
  requestAnimationFrame(volta);
}
