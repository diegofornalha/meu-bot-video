// O render dos motores 3dgs e ascii: serve a pasta da cena só para o Chrome sem janela, pede cada instante ao palco
// (generativo/base/palco.js) e manda os quadros ao ffmpeg. Sempre o mesmo vídeo para a mesma cena: o tempo é o do
// quadro, não o do relógio.
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { abrirNavegador } from './navegador.mjs';
import { pastaDe, faltando } from './fontes.mjs';

const BASE = path.join(path.dirname(fileURLToPath(import.meta.url)), 'base');
const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.wasm': 'application/wasm', '.glsl': 'text/plain', '.txt': 'text/plain' };

/** A página do palco dos motores que não usam a index.html. */
export const PALCOS = { pilha: 'pilha.html', mapa: 'mapa.html', linha: 'linha.html', ilha: 'ilha.html', corte: 'corte.html', abre: 'corte.html', mecanismo: 'corte.html', blocos: 'corte.html', frase: 'frase.html', traco: 'traco.html', papel: 'papel.html', palavras: 'palavras.html', luz: 'luz.html' };

/** De uma rota para o arquivo que a responde (ou null). A cena só enxerga a pasta dela, a base e as bibliotecas. */
export function arquivoDaRota(rota, { pasta, three, spark, base = BASE, inicio = 'index.html' }) {
  const dentro = (raiz, resto) => { const f = path.resolve(raiz, '.' + path.posix.normalize('/' + resto)); return f === raiz || f.startsWith(raiz + path.sep) ? f : null; };
  let r; try { r = decodeURIComponent(rota); } catch { return null; }
  if (r === '/' || r === '/index.html') return path.join(base, inicio);
  if (r.startsWith('/_base/')) return dentro(base, r.slice(7));
  if (r.startsWith('/_lib/three/')) return dentro(three, r.slice(12));
  if (r.startsWith('/_lib/spark/')) return dentro(spark, r.slice(12));
  return dentro(pasta, r);
}

/** Sobe o servidor da cena numa porta livre de 127.0.0.1. Devolve { url, fecha }. */
export function servir({ pasta, cfg }) {
  // o sprite stacking e o mapa têm palco próprio (2D, sem three nem Spark)
  const onde = { pasta: path.resolve(pasta), three: pastaDe('three'), spark: pastaDe('spark'), inicio: PALCOS[cfg.motor] || 'index.html' };
  const srv = http.createServer((req, res) => {
    const rota = new URL(req.url, 'http://x').pathname;
    if (rota === '/palco.json') { res.writeHead(200, { 'content-type': TIPOS['.json'], 'cache-control': 'no-store' }); return res.end(JSON.stringify(cfg)); }
    if (rota === '/favicon.ico') { res.writeHead(204); return res.end(); }
    const f = arquivoDaRota(rota, onde);
    if (!f || !fs.existsSync(f) || !fs.statSync(f).isFile()) { res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' }); return res.end('não existe'); }
    res.writeHead(200, { 'content-type': TIPOS[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' }); fs.createReadStream(f).pipe(res);
  });
  return new Promise((ok, falha) => { srv.on('error', falha); srv.listen(0, '127.0.0.1', () => ok({ url: `http://127.0.0.1:${srv.address().port}/`, fecha: () => { srv.closeAllConnections?.(); srv.close(); } })); });
}

/** Formato do vídeo: lados pares (o H.264 em yuv420p exige) e quadros inteiros. */
export function acertaCfg({ largura, altura, fps = 30, duracao, motor }) {
  const par = v => Math.max(2, Math.round(Number(v) / 2) * 2);
  const c = { largura: par(largura), altura: par(altura), fps: Math.min(60, Math.max(1, Math.round(Number(fps) || 30))), duracao: Math.max(0.5, Number(duracao) || 0), motor };
  c.quadros = Math.max(1, Math.round(c.duracao * c.fps)); c.duracao = c.quadros / c.fps;
  return c;
}

/** Abre a cena no palco. Devolve { quadro(t) → { png, ...medidas }, erros, fecha }. Lança o erro da cena em português. */
export async function abrirPalco({ pasta, cfg, sinal = null }) {
  // o palco da pilha só precisa das tiras já fatiadas: a skill e o Python são do agente, não do render
  const falta = cfg.motor === 'pilha' ? [] : faltando(cfg.motor); if (falta.length) throw new Error(`falta instalar ${falta.join(' e ')} (desligue e ligue o módulo, ou rode node generativo/fontes.mjs)`);
  if (!fs.existsSync(path.join(pasta, 'cena.js'))) throw new Error('a pasta do projeto não tem cena.js');
  const s = await servir({ pasta, cfg }); let nav;
  const fecha = () => { try { nav?.fecha(); } catch {} s.fecha(); };
  try {
    nav = await abrirNavegador({ largura: cfg.largura, altura: cfg.altura, sinal });
    await nav.abre(`${s.url}?render=1`);
    try { // com o computador ocupado, a página abre antes de o palco dela existir: espera por ele até 15 s
      await nav.avalia('(async () => { for (let i = 0; i < 300 && !window.__palco; i++) await new Promise(r => setTimeout(r, 50)); if (!window.__palco) throw new Error("o palco não carregou"); return window.__palco.pronto; })()', { prazo: 90000 }); }
    catch (e) { throw new Error(`a cena não abriu: ${[e.message, ...nav.erros].filter((x, i, a) => a.indexOf(x) === i).join(' · ').slice(0, 1500)}`); }
    return {
      erros: nav.erros,
      async quadro(t, { medir = false } = {}) {
        const info = await nav.avalia(`window.__palco.quadro(${Number(t)}, ${medir ? '{ medir: true }' : '{}'})`);
        return { ...info, png: await nav.foto() };
      },
      fecha,
    };
  } catch (e) { fecha(); throw e; }
}

/**
 * Fotos de alguns instantes (para o agente olhar e para a conferência). Devolve
 * [{ t, arquivo, luz, contraste, splats, triangulos, pilhas, igualAoAnterior }] e os erros da página.
 */
export async function fotografar({ pasta, cfg, instantes, destino, prefixo = 'quadro', sinal = null }) {
  fs.mkdirSync(destino, { recursive: true });
  const p = await abrirPalco({ pasta, cfg, sinal });
  try {
    const fotos = []; let antes = null;
    for (const t of instantes) {
      const q = await p.quadro(Math.min(Math.max(0, t), cfg.duracao), { medir: true });
      const arquivo = path.join(destino, `${prefixo}-${String(t.toFixed(2)).replace('.', '_')}s.png`); fs.writeFileSync(arquivo, q.png);
      const marca = crypto.createHash('sha1').update(q.png).digest('hex');
      fotos.push({ t, arquivo, luz: q.luz, contraste: q.contraste, splats: q.splats, triangulos: q.triangulos, pilhas: q.pilhas, camadas: q.camadas, avisos: q.avisos || [], igualAoAnterior: marca === antes }); antes = marca;
    }
    return { fotos, erros: [...p.erros] };
  } finally { p.fecha(); }
}

/** O que a conferência das fotos acha errado, em português (lista vazia = nada). */
export function problemasDasFotos(fotos, erros = []) {
  const p = erros.map(e => `erro na página: ${e}`);
  if (fotos.length && fotos.every(f => f.pilhas === 0)) p.push('nenhuma pilha foi desenhada nos quadros conferidos: o motor de sprite stacking pede pelo menos um objeto em q.pilha(…)');
  if (fotos.length && fotos.every(f => f.camadas === 0)) p.push('nenhuma camada aparece nos quadros conferidos: o mapa está sozinho na tela');
  const pretas = fotos.filter(f => f.luz < 0.012 && f.contraste < 0.01);
  if (pretas.length === fotos.length && fotos.length) p.push('todos os quadros conferidos saíram pretos: a câmera não está vendo nada, ou a cena não tem luz nem cor');
  else if (pretas.length) p.push(`quadro preto em ${pretas.map(f => `${f.t.toFixed(1)} s`).join(', ')}`);
  const brancas = fotos.filter(f => f.luz > 0.985 && f.contraste < 0.01);
  if (brancas.length) p.push(`quadro todo branco em ${brancas.map(f => `${f.t.toFixed(1)} s`).join(', ')}`);
  if (fotos.length > 2 && fotos.slice(1).every(f => f.igualAoAnterior)) p.push('a cena está parada: os quadros conferidos são idênticos (atualizar(t) não muda nada?)');
  return p;
}

/** O vídeo inteiro: cada quadro do palco vai para o ffmpeg. Devolve { quadros, segundos (do render) }. */
export async function renderizar({ pasta, cfg, saida, sinal = null, log = () => {}, aCada = null }) {
  const p = await abrirPalco({ pasta, cfg, sinal });
  const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', String(cfg.fps), '-c:v', 'png', '-i', '-',
    '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-an', saida], { stdio: ['pipe', 'ignore', 'pipe'] });
  let errFf = ''; ff.stderr.on('data', d => { errFf = (errFf + d).slice(-600); });
  ff.stdin.on('error', () => {});   // o erro de verdade vem do código de saída
  const fim = new Promise((ok, falha) => { ff.on('error', e => falha(new Error(`falta o ffmpeg: ${e.message}`))); ff.on('close', c => c === 0 ? ok() : falha(new Error(`ffmpeg: ${errFf || `código ${c}`}`))); });
  fim.catch(() => {});
  const mata = () => { try { ff.kill('SIGKILL'); } catch {} }; sinal?.addEventListener('abort', mata, { once: true });
  const ini = Date.now();
  try {
    for (let i = 0; i < cfg.quadros; i++) {
      if (sinal?.aborted) throw new Error('interrompido');
      const q = await p.quadro(i / cfg.fps);
      if (!ff.stdin.write(q.png)) await new Promise(r => ff.stdin.once('drain', r));
      if (aCada) aCada(i + 1, cfg.quadros);
      if (i && i % (cfg.fps * 2) === 0) log(`render: ${(i / cfg.fps).toFixed(0)} de ${cfg.duracao.toFixed(0)} s`);
      if (p.erros.length) throw new Error(`a cena deu erro no instante ${(i / cfg.fps).toFixed(2)} s: ${p.erros.slice(0, 3).join(' · ')}`);
    }
    ff.stdin.end(); await fim;
    return { quadros: cfg.quadros, segundos: (Date.now() - ini) / 1000 };
  } catch (e) { mata(); throw e; }
  finally { sinal?.removeEventListener('abort', mata); p.fecha(); }
}

/** Folha de contato do vídeo pronto: 12 quadros em 4 × 3 (ou 6 × 2 no formato deitado). */
export function folha(video, destino, { duracao, deitado = false }) {
  const [c, l] = deitado ? [4, 3] : [6, 2];
  const r = spawnSync('ffmpeg', ['-v', 'error', '-y', '-i', video, '-vf', `fps=${(c * l / duracao).toFixed(4)},scale=${deitado ? 480 : 270}:-2,tile=${c}x${l}`, '-frames:v', '1', '-q:v', '3', destino], { encoding: 'utf8' });
  return r.status === 0 && fs.existsSync(destino);
}

/** O que o ffprobe diz do vídeo: { largura, altura, segundos, mb }. Lança se o arquivo não abre. */
export function medir(video) {
  const r = spawnSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height:format=duration,size', '-of', 'json', video], { encoding: 'utf8' });
  let j = {}; try { j = JSON.parse(r.stdout || '{}'); } catch {}
  const s = j.streams?.[0] || {}, dur = Number(j.format?.duration);
  if (!(dur > 0)) throw new Error('o vídeo não abre (ffprobe)');
  return { largura: s.width, altura: s.height, segundos: +dur.toFixed(2), mb: +(Number(j.format?.size) / 1048576).toFixed(1) };
}
