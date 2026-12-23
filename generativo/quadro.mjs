// As fotos que o agente tira da cena enquanto trabalha (motores 3dgs e ascii). Roda na pasta da cena, pelo foto.mjs
// que o Estúdio põe lá:   node foto.mjs --folha 6   |   node foto.mjs --t 2.5   |   node foto.mjs --t 0,4.5,11
// Imprime as medidas de cada foto e os erros da página; sai com código 3 se a cena deu erro.
import fs from 'node:fs'; import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { fotografar, problemasDasFotos, acertaCfg } from './render.mjs';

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

/** n instantes espalhados pelo vídeo, sem o primeiro nem o último quadro exatos. */
export const espalhados = (n, duracao) => Array.from({ length: n }, (_, i) => +(duracao * (i + 0.5) / n).toFixed(2));

/**
 * Junta fotos numa imagem só, lado a lado (da esquerda para a direita e de cima para baixo). `fotos` = caminhos, na ordem.
 * Devolve { ok, erro, colunas, linhas }. Usada aqui (a folha que o agente olha) e pelo Estúdio de folhas (a folha entregue).
 */
export function montarFolha(fotos, saida, { larguraDoQuadro, colunas, margem = 6, qualidade = 3 }) {
  const lista = `${saida}.txt`, linhas = Math.ceil(fotos.length / colunas);
  fs.writeFileSync(lista, fotos.map(f => `file '${f.replace(/'/g, "'\\''")}'\nduration 1\n`).join(''));
  const ff = spawnSync('ffmpeg', ['-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', lista, '-vf', `scale=${larguraDoQuadro}:-2,tile=${colunas}x${linhas}:padding=${margem}:color=0x202020`, '-frames:v', '1', '-q:v', String(qualidade), saida], { encoding: 'utf8' });
  fs.rmSync(lista, { force: true });
  return { ok: ff.status === 0, erro: ff.status === 0 ? '' : String(ff.stderr || ff.error?.message || '').slice(-200), colunas, linhas };
}

async function main() {
  const pasta = process.cwd();
  let p; try { p = JSON.parse(fs.readFileSync(path.join(pasta, '..', 'projeto.json'), 'utf8')); } catch { throw new Error('rode na pasta da cena de um projeto do Estúdio generativo (falta ../projeto.json)'); }
  const cfg = acertaCfg(p);
  const { instantes, folha } = lerArgs(process.argv.slice(2), cfg.duracao);
  const destino = path.join(pasta, 'fotos'), ts = instantes || espalhados(folha, cfg.duracao);
  let r;
  try { r = await fotografar({ pasta, cfg, instantes: ts, destino, prefixo: folha ? 'folha' : 'quadro' }); }
  catch (e) { console.log(`ERRO: ${e.message}`); process.exit(3); }
  for (const f of r.fotos) console.log(`${f.t.toFixed(2)} s  luz ${f.luz.toFixed(3)}  contraste ${f.contraste.toFixed(3)}  ${f.camadas !== undefined ? `camadas ${f.camadas}` : f.pilhas === undefined ? `splats ${f.splats}  triângulos ${f.triangulos}` : `pilhas ${f.pilhas}`}${folha ? '' : `  → fotos/${path.basename(f.arquivo)}`}`);
  if (folha) {
    // junta as fotos numa tira só (o agente lê uma imagem em vez de seis)
    const ff = montarFolha(r.fotos.map(f => f.arquivo), path.join(destino, 'folha.jpg'), { larguraDoQuadro: cfg.largura >= cfg.altura ? 640 : 320, colunas: cfg.largura >= cfg.altura ? 3 : Math.min(6, ts.length) });
    for (const f of r.fotos) fs.rmSync(f.arquivo, { force: true });
    console.log(ff.ok ? `→ fotos/folha.jpg (${ts.length} instantes, da esquerda para a direita${ff.linhas > 1 ? ' e de cima para baixo' : ''}: ${ts.map(x => `${x} s`).join(', ')})` : `ERRO ao montar a folha: ${ff.erro}`);
  }
  for (const f of r.fotos) for (const a of f.avisos) console.log(`aviso em ${f.t.toFixed(2)} s: ${a}`);
  const problemas = problemasDasFotos(r.fotos, r.erros);
  for (const x of problemas) console.log(`PROBLEMA: ${x}`);
  if (!problemas.length) console.log('sem erro na página; agora leia a imagem e olhe o quadro');
  process.exit(r.erros.length ? 3 : 0);
}

if (process.argv[1] && (process.argv[1] === fileURLToPath(import.meta.url) || process.env.MBV_FOTO === '1')) main().catch(e => { console.log(`ERRO: ${e.message}`); process.exit(2); });
