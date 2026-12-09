// O único ponto do Estúdio de cinema que chama o Blender. Sempre sem janela, num arquivo vazio, rodando o palco
// (base/palco.py), que monta a cena do projeto (cena.py) e tira fotos ou renderiza.
// Também é o foto.mjs da pasta da cena (o Estúdio põe lá um arquivo que importa este com MBV_FOTO=1):
//   node foto.mjs --folha 6      seis quadros rápidos numa imagem só (fotos/folha.jpg)
//   node foto.mjs --t 1.5,3      quadros maiores nesses instantes (fotos/quadro-<n>.png)
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const AQUI = path.dirname(fileURLToPath(import.meta.url)), RAIZ = path.resolve(AQUI, '..');
const casa = p => String(p).replace(/^~/, os.homedir());
export const VERSAO_MINIMA = [4, 2];

/** O executável do Blender: MEU_BOT_VIDEO_BLENDER, o `blender` do config.json, os lugares de costume, o PATH. null se não há. */
export function acharBlender(env = process.env) {
  let cfg = {}; try { cfg = JSON.parse(fs.readFileSync(path.join(RAIZ, 'config.json'), 'utf8')); } catch {}
  const candidatos = [env.MEU_BOT_VIDEO_BLENDER, cfg.blender, '~/Applications/Blender.app/Contents/MacOS/Blender', '/Applications/Blender.app/Contents/MacOS/Blender', '/usr/bin/blender', '/usr/local/bin/blender', '/opt/homebrew/bin/blender', '/snap/bin/blender'].filter(Boolean).map(casa);
  for (const c of candidatos) if (fs.existsSync(c)) return c;
  const w = spawnSync('sh', ['-c', 'command -v blender'], { encoding: 'utf8' });
  return w.status === 0 && w.stdout.trim() ? w.stdout.trim() : null;
}
/** "Blender 4.5.17 LTS" → [4, 5, 17]; null se o texto não é de um Blender. */
export const lerVersao = texto => { const m = /Blender (\d+)\.(\d+)(?:\.(\d+))?/.exec(String(texto || '')); return m ? [Number(m[1]), Number(m[2]), Number(m[3] || 0)] : null; };
export const versaoServe = v => !!v && (v[0] > VERSAO_MINIMA[0] || (v[0] === VERSAO_MINIMA[0] && v[1] >= VERSAO_MINIMA[1]));
let vista = null;
/** { caminho, versao: [a, b, c] | null, serve } do Blender deste computador (olha uma vez por caminho). */
export function blenderDaqui(env = process.env) {
  const caminho = acharBlender(env); if (!caminho) return { caminho: null, versao: null, serve: false };
  if (vista?.caminho !== caminho) { const r = spawnSync(caminho, ['--version'], { encoding: 'utf8', timeout: 30000 }); vista = { caminho, versao: lerVersao(r.stdout) }; }
  return { ...vista, serve: versaoServe(vista.versao) };
}

/** Os argumentos do Blender para rodar o palco. MBV_PALCO troca o palco (o Estúdio de fantasia usa o dele, com a mesma conversa). */
export function argumentosDoPalco({ cena, modo, instantes = null, amostras = null, escala = null, saida = null, de = null, ate = null, prefixo = null }) {
  const a = ['-b', '--factory-startup', '--python-exit-code', '1', '-P', process.env.MBV_PALCO || path.join(AQUI, 'base', 'palco.py'), '--', '--cena', cena, '--modo', modo];
  if (instantes?.length) a.push('--instantes', instantes.map(t => Number(t).toFixed(3)).join(','));
  for (const [k, v] of Object.entries({ amostras, escala, saida, de, ate, prefixo })) if (v !== null && v !== undefined) a.push(`--${k}`, String(v));
  return a;
}
/** Lê a saída do palco: { quadros: [{ quadro, t, arquivo, segundos, luz, contraste, igualAoAnterior }], problemas: [...], erro } */
export function lerSaida(texto) {
  const quadros = [], problemas = []; let erro = null;
  for (const l of String(texto).split('\n')) {
    if (l.startsWith('MBV ')) { try { quadros.push(JSON.parse(l.slice(4))); } catch {} }
    else if (l.startsWith('PROBLEMA: ')) problemas.push(l.slice(10).trim());
    else if (l.startsWith('ERRO: ')) erro = l.slice(6).trim();
  }
  return { quadros, problemas: [...new Set(problemas)], erro };
}

/** Os Blenders abertos por este processo: quem sobe a página os encerra ao sair (encerrarTudo), para nenhum ficar órfão. */
const abertos = new Set();
export function encerrarTudo() { for (const p of abertos) { try { p.kill('SIGKILL'); } catch {} } abertos.clear(); }
/** Encerra um Blender que sobrou de outra vida da página (o PID guardado), se ainda for o palco desta cena. */
export function encerrarSobra(pid, cena) {
  if (!(Number(pid) > 1)) return false;
  const r = spawnSync('ps', ['-p', String(pid), '-o', 'command='], { encoding: 'utf8' });
  if (r.status !== 0 || !r.stdout.includes('palco.py') || !r.stdout.includes(cena)) return false;
  try { process.kill(Number(pid), 'SIGKILL'); return true; } catch { return false; }
}

/**
 * Roda o palco e devolve { quadros, problemas, erro, codigo }. `aCada(info)` é chamado a cada quadro pronto.
 * `sinal` (AbortSignal) mata o Blender. Lança só se o Blender não existe ou é antigo.
 */
export function rodarPalco(opt, { sinal = null, aCada = null, aoAbrir = null, prazo = 6 * 3600000, env = process.env } = {}) {
  const b = blenderDaqui(env);
  if (!b.caminho) return Promise.reject(new Error('não achei o Blender neste computador (instale o Blender 4.2 ou mais novo, ou ponha o caminho em "blender" no config.json)'));
  if (!b.serve) return Promise.reject(new Error(`o Blender deste computador é o ${b.versao ? b.versao.join('.') : 'de versão desconhecida'}: o Estúdio de cinema precisa do 4.2 ou mais novo`));
  return new Promise(ok => {
    const p = spawn(b.caminho, argumentosDoPalco(opt), { cwd: opt.cena, env: { ...env, PYTHONDONTWRITEBYTECODE: '1' } });
    abertos.add(p); if (aoAbrir && p.pid) { try { aoAbrir(p.pid); } catch {} }
    let tudo = '', resto = '', rabo = '';
    const mata = () => { try { p.kill('SIGKILL'); } catch {} }, t = setTimeout(mata, prazo); sinal?.addEventListener('abort', mata, { once: true });
    p.stdout.on('data', d => {
      resto += d; const linhas = resto.split('\n'); resto = linhas.pop();
      for (const l of linhas) {
        if (l.startsWith('MBV ') || l.startsWith('PROBLEMA: ') || l.startsWith('ERRO: ')) tudo += l + '\n'; else rabo = (rabo + l + '\n').slice(-1500);
        if (aCada && l.startsWith('MBV ')) { try { aCada(JSON.parse(l.slice(4))); } catch {} }
      }
    });
    p.stderr.on('data', d => { rabo = (rabo + d).slice(-1500); });
    p.on('error', e => { abertos.delete(p); clearTimeout(t); ok({ quadros: [], problemas: [], erro: `o Blender não abriu: ${e.message}`, codigo: -1 }); });
    p.on('close', c => {
      abertos.delete(p); clearTimeout(t); sinal?.removeEventListener('abort', mata);
      const r = lerSaida(tudo + resto);
      if (c !== 0 && !r.erro) r.erro = sinal?.aborted ? 'interrompido' : `o Blender saiu com código ${c}: ${rabo.trim().split('\n').slice(-3).join(' · ').slice(0, 400)}`;
      ok({ ...r, codigo: c });
    });
  });
}

// ——— o foto.mjs da pasta da cena ———
/** Lê os argumentos: { instantes: [s…] | null, folha: n | null }. Lança o erro em português. */
export function lerArgs(args, duracao) {
  const pega = n => { const i = args.indexOf(n); return i < 0 ? null : (args[i + 1] ?? ''); };
  const t = pega('--t'), f = pega('--folha');
  if (t === null && f === null) return { instantes: null, folha: 6 };
  if (f !== null) { const n = Math.round(Number(f || 6)); if (!(n >= 2 && n <= 12)) throw new Error('--folha vai de 2 a 12 instantes'); return { instantes: null, folha: n }; }
  const l = String(t).split(',').map(Number);
  if (!l.length || l.length > 8 || l.some(x => !Number.isFinite(x) || x < 0 || x > duracao)) throw new Error(`--t leva de 1 a 8 instantes entre 0 e ${duracao} s, separados por vírgula`);
  return { instantes: l, folha: null };
}
/** n instantes espalhados pelo plano, sem o primeiro nem o último quadro exatos. */
export const espalhados = (n, duracao) => Array.from({ length: n }, (_, i) => +(duracao * (i + 0.5) / n).toFixed(2));

/** O que a conferência das fotos acha errado, em português (lista vazia = nada). */
export function problemasDasFotos({ quadros = [], problemas = [], erro = null }) {
  const p = [];
  if (erro) p.push(`a cena deu erro no Blender: ${erro}`);
  p.push(...problemas);
  const pretas = quadros.filter(f => f.luz < 0.012 && f.contraste < 0.01);
  if (pretas.length === quadros.length && quadros.length) p.push('todos os quadros conferidos saíram pretos: a câmera não está vendo nada, ou a cena não tem luz');
  else if (pretas.length) p.push(`quadro preto em ${pretas.map(f => `${f.t.toFixed(1)} s`).join(', ')}`);
  const lisas = quadros.filter(f => f.luz >= 0.012 && f.contraste < 0.004);
  if (lisas.length) p.push(`quadro de uma cor só em ${lisas.map(f => `${f.t.toFixed(1)} s`).join(', ')}: o assunto não está no enquadramento, ou a luz estourou tudo`);
  if (quadros.length > 2 && quadros.slice(1).every(f => f.igualAoAnterior)) p.push('a cena está parada: os quadros conferidos são idênticos (falta animação?)');
  if (!erro && !quadros.length) p.push('o Blender não gravou nenhum quadro');
  return p;
}

async function main() {
  const pasta = process.cwd();
  let p; try { p = JSON.parse(fs.readFileSync(path.join(pasta, '..', 'projeto.json'), 'utf8')); } catch { throw new Error('rode na pasta da cena de um projeto do Estúdio de cinema (falta ../projeto.json)'); }
  const { instantes, folha } = lerArgs(process.argv.slice(2), Number(p.duracao));
  const destino = path.join(pasta, 'fotos'), ts = instantes || espalhados(folha, Number(p.duracao));
  fs.mkdirSync(destino, { recursive: true });
  // folha: quadros pequenos e rápidos; --t: metade do tamanho final, um pouco mais limpos
  const r = await rodarPalco({ cena: pasta, modo: 'foto', instantes: ts, saida: destino, prefixo: folha ? 'folha' : 'quadro', escala: folha ? 33 : 50, amostras: folha ? 12 : 24 });
  for (const f of r.quadros) console.log(`${f.t.toFixed(2)} s  luz ${f.luz.toFixed(3)}  contraste ${f.contraste.toFixed(3)}  ${f.segundos} s de render${folha ? '' : `  → fotos/${path.basename(f.arquivo)}`}`);
  if (folha && r.quadros.length) {
    const lista = path.join(destino, 'folha.txt'), saida = path.join(destino, 'folha.jpg');
    fs.writeFileSync(lista, r.quadros.map(f => `file '${f.arquivo.replace(/'/g, "'\\''")}'\nduration 1\n`).join(''));
    const deitado = Number(p.largura) >= Number(p.altura), lado = deitado ? 3 : Math.min(6, r.quadros.length), linhas = Math.ceil(r.quadros.length / lado);
    const ff = spawnSync('ffmpeg', ['-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', lista, '-vf', `scale=${deitado ? 640 : 320}:-2,tile=${lado}x${linhas}:padding=6:color=0x202020`, '-frames:v', '1', '-q:v', '3', saida], { encoding: 'utf8' });
    for (const f of r.quadros) fs.rmSync(f.arquivo, { force: true }); fs.rmSync(lista, { force: true });
    console.log(ff.status === 0 ? `→ fotos/folha.jpg (${r.quadros.length} instantes, da esquerda para a direita${linhas > 1 ? ' e de cima para baixo' : ''}: ${r.quadros.map(x => `${x.t} s`).join(', ')})` : `ERRO ao montar a folha: ${(ff.stderr || '').slice(-200)}`);
  }
  if (r.erro) console.log(`ERRO: ${r.erro}`);
  const problemas = problemasDasFotos(r).filter(x => !x.startsWith('a cena deu erro'));
  for (const x of problemas) console.log(`PROBLEMA: ${x}`);
  if (!r.erro && !problemas.length) console.log('sem erro no Blender; agora leia a imagem e olhe o quadro');
  process.exit(r.erro ? 3 : 0);
}

if (process.env.MBV_FOTO === '1') main().catch(e => { console.log(`ERRO: ${e.message}`); process.exit(2); });
