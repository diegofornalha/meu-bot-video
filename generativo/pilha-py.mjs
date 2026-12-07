// O Python do motor de sprite stacking, para o agente usar de dentro da pasta da cena, pelos dois arquivos que o
// Estúdio põe lá:
//   node py.mjs desenhar.py [args]        roda um script Python seu, da pasta da cena (Pillow e NumPy à mão)
//   node fatiar.mjs vistas.png pilhas/carro.png --slices 36 --preview conferir.png [opções]
//                                         o fatiador da skill (views_to_slices.py): quatro vistas → tira de fatias
// O ambiente é o python-pilha das fontes (generativo/fontes.mjs); a pasta de trabalho é a da cena.
import fs from 'node:fs'; import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { pastaDe, pythonDaPilha, tem } from './fontes.mjs';

/** O comando do fatiador da skill com os argumentos dados: [python, [script, ...args]]. */
export const comandoDoFatiador = (args, env = process.env) => [pythonDaPilha(env), [path.join(pastaDe('sprite-stacking', env), 'scripts', 'views_to_slices.py'), ...args]];

/** O script Python pedido, se for um .py de dentro da pasta (nada de caminho para fora dela); senão lança o erro. */
export function scriptDaPasta(pasta, pedido) {
  if (!pedido || String(pedido).startsWith('-')) throw new Error('uso: node py.mjs <script.py> [argumentos]');
  const raiz = path.resolve(pasta), f = path.resolve(raiz, String(pedido));
  if (!f.startsWith(raiz + path.sep)) throw new Error('o script tem de ficar na pasta da cena');
  if (!f.endsWith('.py')) throw new Error('o script tem de ser um arquivo .py');
  if (!fs.existsSync(f)) throw new Error(`não achei ${pedido} na pasta da cena`);
  return f;
}

function main(modo) {
  const args = process.argv.slice(2);
  for (const n of ['sprite-stacking', 'python-pilha']) if (!tem(n)) { console.log(`ERRO: falta instalar ${n} (o Estúdio instala ao criar um vídeo deste motor)`); process.exit(2); }
  let cmd;
  try { cmd = modo === 'fatiar' ? comandoDoFatiador(args) : [pythonDaPilha(), [scriptDaPasta(process.cwd(), args[0]), ...args.slice(1)]]; }
  catch (e) { console.log(`ERRO: ${e.message}`); process.exit(2); }
  // -I no fatiador: só o código da skill e do ambiente (nada do PYTHONPATH nem da pasta atual entra no lugar de um módulo)
  const r = spawnSync(cmd[0], modo === 'fatiar' ? ['-I', ...cmd[1]] : cmd[1], { stdio: 'inherit', cwd: process.cwd(), env: { ...process.env, PYTHONDONTWRITEBYTECODE: '1' } });
  process.exit(r.status ?? 1);
}

if (process.env.MBV_PILHA === 'py' || process.env.MBV_PILHA === 'fatiar') main(process.env.MBV_PILHA);
else if (process.argv[1] === fileURLToPath(import.meta.url)) { console.log('use pelos arquivos py.mjs e fatiar.mjs da pasta da cena'); process.exit(2); }
