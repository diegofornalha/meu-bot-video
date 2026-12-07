// O palco do motor de sprite stacking: carrega a cena.js do projeto, as tiras de fatias dela e mostra qualquer instante.
// Contrato da cena em generativo/CONTRATO-PILHA.md; a conta das pilhas está em pilha.js.
//   window.__palco.pronto     promessa: a cena carregou (rejeita com o erro dela)
//   window.__palco.quadro(t)  desenha o instante t (segundos) e só volta com o quadro inteiro na tela
// Sem ?render na URL, toca em laço no tempo real (para olhar no navegador).
//
// O quadro tem três camadas, nesta ordem: o chão (um canvas em pixels de arte, ampliado por inteiro), os objetos
// (pilhas e itens, do fundo para a frente pelo ponto de apoio) e o que vai por cima (outro canvas em pixels de arte).
// Os objetos são colados já no tamanho do vídeo: a posição fica em número quebrado e só é arredondada no pixel de tela,
// para o movimento lento não andar aos saltos de um pixel de arte.
import { deImagem, deVoxels, desenharPilha, sombraDaPilha, escalaDaArte, corParaPixel } from './pilha.js';

const cfg = await (await fetch('/palco.json')).json();
const { largura, altura, fps, duracao, motor } = cfg;

/** Números ao acaso que se repetem: a mesma semente dá sempre a mesma sequência (o vídeo sai igual a cada render). */
export function aleatorio(semente = 1) {
  let a = (semente >>> 0) || 1;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/** Um quadro de pixels (o de desenharPilha) vira um canvas pequeno, para colar com drawImage. */
function emCanvas(q) {
  const c = new OffscreenCanvas(q.w, q.h), x = c.getContext('2d');
  x.putImageData(new ImageData(new Uint8ClampedArray(q.px.buffer, q.px.byteOffset, q.px.byteLength), q.w, q.h), 0, 0);
  return c;
}

async function montar() {
  const tela = document.getElementById('tela'), sobre = document.getElementById('sobre');
  const mod = await import('/cena.js');
  if (typeof mod.criar !== 'function') throw new Error('a cena.js precisa exportar a função criar(ctx)');
  const E = escalaDaArte(mod.arte?.escala ?? 4, largura, altura), aw = largura / E, ah = altura / E;
  tela.width = largura; tela.height = altura; sobre.width = largura; sobre.height = altura;
  const ctx = tela.getContext('2d');
  const chao = new OffscreenCanvas(aw, ah), cctx = chao.getContext('2d');
  const cima = new OffscreenCanvas(aw, ah), tctx = cima.getContext('2d');

  const pilhas = {
    /** Carrega a tira de fatias de um PNG da pasta da cena. `fatias` = o --slices usado no fatiador. */
    async carregar(caminho, fatias) {
      const r = await fetch(`/${String(caminho).replace(/^\/+/, '')}`);
      if (!r.ok) throw new Error(`não achei a tira ${caminho} na pasta da cena (HTTP ${r.status})`);
      const img = await createImageBitmap(await r.blob()), c = new OffscreenCanvas(img.width, img.height), x = c.getContext('2d', { willReadFrequently: true });
      x.drawImage(img, 0, 0);
      try { return { ...deImagem(x.getImageData(0, 0, img.width, img.height).data, img.width, img.height, fatias), nome: String(caminho) }; }
      catch (e) { throw new Error(`${caminho}: ${e.message}`); }
    },
    deVoxels,
  };
  const cena = await mod.criar({ pilhas, largura: aw, altura: ah, escala: E, fps, duracao, motor, aleatorio });
  if (typeof cena?.desenhar !== 'function') throw new Error('criar(ctx) precisa devolver { desenhar(q, t) }');
  const sctx = sobre.getContext('2d'), sobrepor = cena.sobrepor || mod.sobrepor;
  if (!sobrepor) sobre.remove();

  let itens = [], porCima = [], contadas = 0, ordem = 0;
  const q = {
    ctx: cctx, largura: aw, altura: ah, escala: E, duracao,
    /** Pinta o chão inteiro de uma cor. */
    fundo(cor) { cctx.fillStyle = cor; cctx.fillRect(0, 0, aw, ah); },
    /**
     * Põe uma pilha na cena, com o ponto de apoio (o centro da base) em (x, y), em pixels de arte. As pilhas e os itens
     * são desenhados do fundo para a frente pelo y do apoio, cada objeto inteiro (nunca fatias de dois misturadas).
     */
    pilha(p, o = {}) {
      if (!p?.px) throw new Error('q.pilha(pilha, opções): a pilha vem de pilhas.carregar ou pilhas.deVoxels');
      const x = Number(o.x) || 0, y = Number(o.y) || 0, tam = Math.max(1, Math.round(Number(o.tamanho) || 1));
      contadas++;
      itens.push({ y: y + (Number(o.ordem) || 0), i: ordem++, pinta() {
        const k = E * tam;
        if (o.sombra) {
          const s = o.sombra === true ? {} : o.sombra, sm = sombraDaPilha(p, { giro: o.giro, squash: o.squash, cor: s.cor || '#000000' });
          ctx.globalAlpha = Math.min(1, Math.max(0, s.alfa ?? 0.28));
          ctx.drawImage(emCanvas(sm), Math.round((x + (s.dx ?? 2) * tam - sm.ax * tam) * E), Math.round((y + (s.dy ?? 3) * tam - sm.ay * tam) * E), sm.w * k, sm.h * k);
        }
        const d = desenharPilha(p, o);
        ctx.globalAlpha = Math.min(1, Math.max(0, o.alfa ?? 1));
        ctx.drawImage(emCanvas(d), Math.round((x - d.ax * tam) * E), Math.round((y - d.ay * tam) * E), d.w * k, d.h * k);
        ctx.globalAlpha = 1;
      } });
    },
    /** Um desenho seu que entra na mesma ordem das pilhas: fn(ctx) desenha em pixels de arte; y é o ponto de apoio. */
    item(y, fn) { itens.push({ y: Number(y) || 0, i: ordem++, pinta() { ctx.save(); ctx.scale(E, E); fn(ctx); ctx.restore(); } }); },
    /** Desenho por cima de tudo (chuva, faíscas, moldura): fn(ctx) num canvas em pixels de arte, de pixel inteiro. */
    porCima(fn) { porCima.push(fn); },
  };

  // luz média e contraste do quadro (0 a 1), numa cópia de 32 × 32: a conferência usa para achar quadro preto ou chapado
  const mini = new OffscreenCanvas(32, 32), mctx = mini.getContext('2d', { willReadFrequently: true });
  function medida() {
    mctx.fillStyle = '#000'; mctx.fillRect(0, 0, 32, 32); mctx.drawImage(tela, 0, 0, 32, 32);
    const d = mctx.getImageData(0, 0, 32, 32).data; let soma = 0, soma2 = 0;
    for (let i = 0; i < d.length; i += 4) { const l = (0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]) / 255; soma += l; soma2 += l * l; }
    const n = d.length / 4, luz = soma / n; return { luz: +luz.toFixed(4), contraste: +Math.sqrt(Math.max(0, soma2 / n - luz * luz)).toFixed(4) };
  }

  async function quadro(t, { medir = false } = {}) {
    itens = []; porCima = []; contadas = 0; ordem = 0;
    cctx.setTransform(1, 0, 0, 1, 0, 0); cctx.globalAlpha = 1; cctx.imageSmoothingEnabled = false;
    cctx.fillStyle = mod.arte?.fundo || '#101018'; cctx.fillRect(0, 0, aw, ah);
    tctx.setTransform(1, 0, 0, 1, 0, 0); tctx.globalAlpha = 1; tctx.clearRect(0, 0, aw, ah);
    cena.desenhar(q, t);
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.imageSmoothingEnabled = false;
    ctx.drawImage(chao, 0, 0, largura, altura);
    itens.sort((a, b) => a.y - b.y || a.i - b.i);
    for (const it of itens) it.pinta();
    if (porCima.length) { for (const fn of porCima) { tctx.save(); fn(tctx); tctx.restore(); } ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.drawImage(cima, 0, 0, largura, altura); }
    if (sobrepor) { sctx.clearRect(0, 0, largura, altura); sctx.save(); sobrepor(sctx, t, { largura, altura, duracao, escala: E }); sctx.restore(); }
    return { pilhas: contadas, splats: 0, triangulos: 0, ...(medir ? medida() : {}) };
  }
  return { quadro, cena, corParaPixel };
}

const palco = { cfg, erro: null };
palco.pronto = montar().then(p => { Object.assign(palco, p); return true; }, e => { palco.erro = String(e?.stack || e); throw e; });
window.__palco = palco;

if (!new URLSearchParams(location.search).has('render')) {
  palco.pronto.then(() => { const ini = performance.now(); let livre = true; const volta = async () => { if (livre) { livre = false; await palco.quadro(((performance.now() - ini) / 1000) % duracao).catch(e => console.error(e)); livre = true; } requestAnimationFrame(volta); }; volta(); }, () => {});
}
