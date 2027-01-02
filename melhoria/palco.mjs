// O lado de fora do palco (base/palco.js): que arquivo responde a cada rota, o Chrome sem janela que fotografa, confere,
// mede e renderiza. O navegador, as bibliotecas e as regras de rota são os do Estúdio generativo.
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { abrirNavegador } from '../generativo/navegador.mjs';
import { arquivoDaRota, problemasDasFotos } from '../generativo/render.mjs';
import { pastaDe } from '../generativo/fontes.mjs';

const BASE = path.join(path.dirname(fileURLToPath(import.meta.url)), 'base');
export const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.wasm': 'application/wasm', '.glsl': 'text/plain', '.mp4': 'video/mp4', '.glb': 'model/gltf-binary', '.hdr': 'application/octet-stream' };

/** O que o palco precisa saber: formato, instante da comparação e os efeitos que existem (com o que fica ligado). */
export function configDoPalco(p, { efeitos = null } = {}) {
  const l = (p.efeitos || []).filter(e => efeitos ? efeitos.includes(e.n) : e.estado === 'feito');
  return { largura: p.largura, altura: p.altura, fps: p.fps, duracao: p.duracao, motor: '3dgs', instante: p.instante || 0, efeitos: l.map(e => ({ n: e.n, nome: e.nome, arquivo: arquivoDoEfeito(e.n), ligadoNoInicio: e.ligado !== false })) };
}
export const arquivoDoEfeito = n => `efeitos/${String(n).padStart(2, '0')}.js`;

/** Responde uma rota do palco (sem o prefixo). `pasta` = a pasta da cena do projeto. */
export function responder(res, rota, { pasta, cfg }) {
  if (rota === '/palco.json') { res.writeHead(200, { 'content-type': TIPOS['.json'], 'cache-control': 'no-store' }); return res.end(JSON.stringify(cfg)); }
  if (rota === '/favicon.ico') { res.writeHead(204); return res.end(); }
  const onde = { pasta: path.resolve(pasta), three: pastaDe('three'), spark: pastaDe('spark'), base: BASE, inicio: 'palco.html' };
  let f = arquivoDaRota(rota, onde); const ha = x => x && fs.existsSync(x) && fs.statSync(x).isFile();
  // a cena original pode pedir um arquivo dela pela raiz ('/textura.png'): ele está em original/
  if (!ha(f)) f = arquivoDaRota(`/original${rota}`, onde);
  if (!ha(f)) { res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' }); return res.end('não existe'); }
  res.writeHead(200, { 'content-type': TIPOS[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' }); fs.createReadStream(f).pipe(res);
}

function servir(onde) {
  const srv = http.createServer((req, res) => responder(res, new URL(req.url, 'http://x').pathname, onde));
  return new Promise((ok, falha) => { srv.on('error', falha); srv.listen(0, '127.0.0.1', () => ok({ url: `http://127.0.0.1:${srv.address().port}/`, fecha: () => { srv.closeAllConnections?.(); srv.close(); } })); });
}

/** Abre a cena com os efeitos do cfg. Devolve { palco(js), foto(t, ligados, arquivo), erros, fecha }. */
export async function abrir({ pasta, cfg, sinal = null }) {
  const s = await servir({ pasta, cfg }); let nav; const fecha = () => { try { nav?.fecha(); } catch {} s.fecha(); };
  try {
    nav = await abrirNavegador({ largura: cfg.largura, altura: cfg.altura, sinal });
    await nav.abre(`${s.url}?render=1`);
    try { await nav.avalia('(async () => { for (let i = 0; i < 300 && !window.__palco; i++) await new Promise(r => setTimeout(r, 50)); if (!window.__palco) throw new Error("o palco não carregou"); return window.__palco.pronto; })()', { prazo: 90000 }); }
    catch (e) { throw new Error(`a cena não abriu: ${[e.message, ...nav.erros].filter((x, i, a) => a.indexOf(x) === i).join(' · ').slice(0, 1500)}`); }
    const palco = (js, o) => nav.avalia(`(async () => { const p = window.__palco; return (${js}); })()`, o);
    return {
      erros: nav.erros, palco, fecha,
      async foto(t, ligados, arquivo = null) {
        await palco(`p.escolher(${JSON.stringify(ligados)})`);
        const info = await palco(`await p.quadro(${Number(t)}, { medir: true })`), png = await nav.foto();
        if (arquivo) { fs.mkdirSync(path.dirname(arquivo), { recursive: true }); fs.writeFileSync(arquivo, png); }
        return { t, ...info, png };
      },
    };
  } catch (e) { fecha(); throw e; }
}

/** Os instantes da conferência: o da comparação e mais três espalhados. */
export const instantesDaConferencia = p => [...new Set([p.instante || 0, ...[0.15, 0.5, 0.85].map(k => +(p.duracao * k).toFixed(2))])];
export const fotoOriginal = t => `referencia/original-${Number(t).toFixed(2).replace('.', '_')}.png`;

/** A captura do estado atual, antes de qualquer efeito: é com ela que tudo se compara depois. */
export async function capturarOriginal({ pasta, p, sinal }) {
  const a = await abrir({ pasta, cfg: configDoPalco(p, { efeitos: [] }), sinal });
  try {
    const fotos = []; for (const t of instantesDaConferencia(p)) fotos.push(await a.foto(t, [], path.join(pasta, fotoOriginal(t))));
    const medida = await a.palco(`await p.medir(${p.instante || 0})`, { prazo: 120000 });
    const problemas = problemasDasFotos(fotos.slice(0, 1), a.erros);
    return { medida, problemas };
  } finally { a.fecha(); }
}

/** Os limites da conferência: parte da tela que pode mudar por acaso e a que tem de mudar para o efeito existir. */
export const LIMITES = { igual: 0.002, aparece: 0.002 };
/** Do que a página mediu para o que está errado, em português (lista vazia = nada). */
export function julgar({ n, erros = [], desligado = [], ligado = [], repetido = null, camera = [], fotos = [] }) {
  const p = problemasDasFotos(fotos, erros);
  const s = l => l.map(x => `${x.t.toFixed(1)} s`).join(', ');
  const sobra = desligado.filter(x => x.parte > LIMITES.igual);
  if (sobra.length) p.push(`com o efeito ${n} desligado a cena não volta ao que era (em ${s(sobra)}): criar(ctx) não pode mudar nada à vista, e ligar(false) tem de desfazer tudo`);
  if (ligado.length && ligado.every(x => x.parte < LIMITES.aparece)) p.push(`o efeito ${n} ligado não muda a imagem à vista em nenhum instante conferido`);
  if (repetido && repetido.parte > LIMITES.igual) p.push(`o efeito ${n} dá imagens diferentes para o mesmo instante: atualizar(t) tem de ser função só de t`);
  if (camera.includes(n)) p.push(`o efeito ${n} mexeu na câmera: posição, direção e lente são da cena original`);
  return p;
}

/** Confere e mede o efeito n por cima dos `antes` (os ligados até aqui). Grava <n>-antes.png e <n>-depois.png em `destino`. */
export async function conferir({ pasta, p, n, antes, destino, sinal }) {
  const a = await abrir({ pasta, cfg: configDoPalco(p, { efeitos: [...p.efeitos.filter(e => e.estado === 'feito').map(e => e.n), n] }), sinal });
  try {
    const ts = instantesDaConferencia(p), desligado = [], ligado = [], fotos = []; const t0 = p.instante || 0;
    for (const t of ts) {
      await a.foto(t, [], null); desligado.push({ t, ...await a.palco(`await p.comparar(${JSON.stringify(fotoOriginal(t))})`) });
      await a.foto(t, antes, t === t0 ? path.join(destino, `${n}-antes.png`) : null); await a.palco(`p.guardar('antes')`);
      fotos.push(await a.foto(t, [...antes, n], t === t0 ? path.join(destino, `${n}-depois.png`) : null)); ligado.push({ t, ...await a.palco(`await p.comparar('antes')`) });
      if (t === t0) await a.palco(`p.guardar('primeira')`);
    }
    // o mesmo instante de novo, depois de passar por outros, e a volta ao desligado depois de ter ligado
    await a.foto(t0, [...antes, n]); const repetido = await a.palco(`await p.comparar('primeira')`);
    await a.foto(t0, []); desligado.push({ t: t0, ...await a.palco(`await p.comparar(${JSON.stringify(fotoOriginal(t0))})`) });
    const medidas = {};
    for (const [k, l] of [['original', []], ['antes', antes], ['depois', [...antes, n]]]) { await a.palco(`p.escolher(${JSON.stringify(l)})`); medidas[k] = await a.palco(`await p.medir(${t0})`, { prazo: 180000 }); }
    return { problemas: julgar({ n, erros: a.erros, desligado, ligado, repetido, camera: await a.palco('p.cameraMexida()'), fotos: fotos.slice(0, 1) }), medidas, mudou: Math.max(...ligado.map(x => x.parte)) };
  } finally { a.fecha(); }
}

/** O vídeo inteiro com os efeitos ligados do projeto. */
export async function renderizar({ pasta, p, saida, sinal = null, aCada = null }) {
  const cfg = configDoPalco(p), quadros = Math.round(cfg.duracao * cfg.fps), ligados = p.efeitos.filter(e => e.estado === 'feito' && e.ligado).map(e => e.n);
  const a = await abrir({ pasta, cfg, sinal });
  const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', String(cfg.fps), '-c:v', 'png', '-i', '-', '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-an', saida], { stdio: ['pipe', 'ignore', 'pipe'] });
  let err = ''; ff.stderr.on('data', d => { err = (err + d).slice(-500); }); ff.stdin.on('error', () => {});
  const fim = new Promise((ok, falha) => { ff.on('error', e => falha(new Error(`falta o ffmpeg: ${e.message}`))); ff.on('close', c => c === 0 ? ok() : falha(new Error(`ffmpeg: ${err || `código ${c}`}`))); }); fim.catch(() => {});
  try {
    for (let i = 0; i < quadros; i++) {
      if (sinal?.aborted) throw new Error('interrompido');
      const q = await a.foto(i / cfg.fps, ligados);
      if (ff.exitCode !== null) await fim;
      if (!ff.stdin.write(q.png)) await Promise.race([new Promise(r => ff.stdin.once('drain', r)), fim]);
      if (a.erros.length) throw new Error(`a cena deu erro em ${(i / cfg.fps).toFixed(2)} s: ${a.erros[0]}`);
      aCada?.(i + 1, quadros);
    }
    ff.stdin.end(); await fim; return { quadros };
  } catch (e) { try { ff.kill('SIGKILL'); } catch {} throw e; } finally { a.fecha(); }
}
