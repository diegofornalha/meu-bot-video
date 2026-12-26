// As bibliotecas dos motores, em versão fixa: three e Spark (pacotes oficiais do npm, conferidos por sha256) e as
// skills pixelcore e sprite-stacking (commit fixo do repositório de cada uma). Ficam fora do repositório, em
// <dados>/generativo/fontes. O fatiador da sprite-stacking é Python com Pillow e NumPy: ganha um ambiente só dele
// (python-pilha), criado no primeiro vídeo do motor, sem mexer no Python do computador.
//   node generativo/fontes.mjs            baixa o que faltar
//   node generativo/fontes.mjs --estado   só diz o que tem
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const PIXELCORE = 'd6ed15e496217985402e6ef0f6c37bb6d35d7b42';
const SPRITE_STACKING = '9cdad390731c235c1fab6f743f5e1c0d6647e23d';   // 28 nov 2026
/** O que o fatiador importa. Faixas, não versões exatas: o pip escolhe a que serve ao Python do computador (3.9 a 3.13). */
export const PACOTES_PYTHON = ['pillow>=10,<13', 'numpy>=1.26,<3'];
export const FONTES = {
  three: {
    rotulo: 'three.js', versao: '0.187.0', licenca: 'MIT', url: 'https://registry.npmjs.org/three/-/three-0.187.0.tgz',
    sha256: 'ff540832ded0cfe919764d24a3d88f3e2a05f23303f876423e4f893841e90728',
    tirar: 1, manter: ['package/build/three.module.js', 'package/build/three.core.js', 'package/examples/jsm', 'package/LICENSE'], prova: 'build/three.module.js',
  },
  spark: {
    rotulo: 'Spark (3DGS)', versao: '2.4.0', licenca: 'MIT', url: 'https://registry.npmjs.org/@sparkjsdev/spark/-/spark-2.4.0.tgz',
    sha256: '1d566126a4cd13400d3f2f4bc0dd79fca75224b25d1dbb4b465d2c16bc7798e7',
    tirar: 1, manter: ['package/dist/spark.module.js', 'package/LICENSE'], prova: 'dist/spark.module.js',
  },
  pixelcore: {
    rotulo: 'pixelcore', versao: '0.2.0', licenca: 'MIT', url: `https://codeload.github.com/xikhar/pixelcore/tar.gz/${PIXELCORE}`,
    sha256: null,   // o endereço já é o commit; o GitHub não promete o mesmo .tar.gz byte a byte
    tirar: 3, manter: [`pixelcore-${PIXELCORE}/skills/pixelcore`], prova: 'SKILL.md',
  },
  'sprite-stacking': {
    rotulo: 'sprite-stacking', versao: '2026.11.28', licenca: 'MIT', url: `https://codeload.github.com/danielwh2/sprite-stacking/tar.gz/${SPRITE_STACKING}`,
    sha256: null,   // o endereço já é o commit
    tirar: 3, manter: [`sprite-stacking-${SPRITE_STACKING}/skills/sprite-stacking`], prova: 'scripts/views_to_slices.py',
  },
  // não é um pacote baixado: um ambiente Python (venv) com Pillow e NumPy, que `baixar` cria com o pip
  'python-pilha': { rotulo: 'Python com Pillow e NumPy', versao: '1', licenca: 'HPND e BSD', python: true, sobDemanda: true, prova: 'pronto.txt' },
};

const casa = p => p.replace(/^~/, os.homedir());
export const pastaDeDados = (env = process.env) => path.join(casa(env.MEU_BOT_VIDEO_DADOS || '~/.local/share/meu-bot-video'), 'generativo');
export const pastaDasFontes = (env = process.env) => path.join(pastaDeDados(env), 'fontes');
/** A pasta de uma fonte nesta versão (three-0.187.0, spark-2.4.0, pixelcore-0.2.0). */
export const pastaDe = (nome, env = process.env) => path.join(pastaDasFontes(env), `${nome}-${FONTES[nome].versao}`);
export const tem = (nome, env = process.env) => fs.existsSync(path.join(pastaDe(nome, env), FONTES[nome].prova));
export const estado = (env = process.env) => Object.fromEntries(Object.entries(FONTES).map(([k, f]) => [k, { rotulo: f.rotulo, versao: f.versao, licenca: f.licenca, instalado: tem(k, env) }]));
/** Quais fontes cada motor usa. */
export const DO_MOTOR = { '3dgs': ['three', 'spark'], ascii: ['three', 'spark'], misto: ['three', 'spark'], pixel: ['pixelcore'], pilha: ['sprite-stacking', 'python-pilha'], mapa: [], linha: [], ilha: [], corte: ['three'], abre: ['three'], mecanismo: ['three'], blocos: ['three'], frase: [], traco: [], papel: [], palavras: [], luz: [] };   // os três de mapa e os cinco de desenho em 2D usam só o que vem no repositório
/** O python do ambiente do fatiador (existe depois de `baixar('python-pilha')`). */
export const pythonDaPilha = (env = process.env) => path.join(pastaDe('python-pilha', env), process.platform === 'win32' ? 'Scripts/python.exe' : 'bin/python');

/** Um Python 3.9 ou mais novo deste computador, para criar o ambiente; null se não há. */
export function acharPython(candidatos = ['python3', '/opt/homebrew/bin/python3', '/usr/local/bin/python3', '/usr/bin/python3', 'python']) {
  for (const c of candidatos) {
    const r = spawnSync(c, ['-c', 'import sys, venv; print(sys.version_info >= (3, 9))'], { encoding: 'utf8' });
    if (r.status === 0 && r.stdout.trim() === 'True') return c;
  }
  return null;
}
/** Cria o ambiente do fatiador: venv + Pillow e NumPy pelo pip (precisa de rede, uma vez). Lança o erro em português. */
function prepararPython(destino, log) {
  const py = acharPython();
  if (!py) throw new Error('o motor de sprite stacking precisa do Python 3.9 ou mais novo neste computador (no Mac: xcode-select --install, ou brew install python)');
  const tmp = `${destino}.criando-${process.pid}`; fs.rmSync(tmp, { recursive: true, force: true });
  try {
    log('criando o ambiente Python do fatiador (Pillow e NumPy)…');
    let r = spawnSync(py, ['-m', 'venv', tmp], { encoding: 'utf8' });
    if (r.status !== 0) throw new Error(`não consegui criar o ambiente Python: ${(r.stderr || r.stdout || '').slice(-300)}`);
    const bin = path.join(tmp, process.platform === 'win32' ? 'Scripts/python.exe' : 'bin/python');
    r = spawnSync(bin, ['-m', 'pip', 'install', '--quiet', '--disable-pip-version-check', '--no-input', ...PACOTES_PYTHON], { encoding: 'utf8', timeout: 10 * 60000 });
    if (r.status !== 0) throw new Error(`o pip não instalou Pillow e NumPy: ${(r.stderr || r.stdout || '').trim().split('\n').slice(-3).join(' · ').slice(0, 400)}`);
    r = spawnSync(bin, ['-c', 'import PIL, numpy; print(PIL.__version__, numpy.__version__)'], { encoding: 'utf8' });
    if (r.status !== 0) throw new Error(`o ambiente Python não abre Pillow e NumPy: ${(r.stderr || '').slice(-200)}`);
    fs.writeFileSync(path.join(tmp, 'pronto.txt'), `Pillow e NumPy ${r.stdout.trim()}\n`);
    // o venv guarda o próprio caminho por dentro: renomear quebraria os scripts dele, mas o python em si segue valendo
    fs.rmSync(destino, { recursive: true, force: true }); fs.renameSync(tmp, destino);
    log(`ambiente Python pronto (Pillow e NumPy ${r.stdout.trim()})`);
    return true;
  } catch (e) { fs.rmSync(tmp, { recursive: true, force: true }); throw e; }
}
export const faltando = (motor, env = process.env) => (DO_MOTOR[motor] || []).filter(n => !tem(n, env));

/** Baixa e desempacota uma fonte (nada faz se já está lá). Lança o erro em português. */
export async function baixar(nome, { env = process.env, log = () => {} } = {}) {
  const f = FONTES[nome]; if (!f) throw new Error(`fonte desconhecida: ${nome}`);
  if (tem(nome, env)) return false;
  if (f.python) return prepararPython(pastaDe(nome, env), log);
  const destino = pastaDe(nome, env), tmp = `${destino}.baixando-${process.pid}`;
  fs.rmSync(tmp, { recursive: true, force: true }); fs.mkdirSync(tmp, { recursive: true });
  try {
    log(`baixando ${f.rotulo} ${f.versao}…`);
    const r = await fetch(f.url, { redirect: 'follow' });
    if (!r.ok) throw new Error(`não consegui baixar ${f.rotulo} ${f.versao} (HTTP ${r.status})`);
    const bytes = Buffer.from(await r.arrayBuffer());
    if (f.sha256) { const h = crypto.createHash('sha256').update(bytes).digest('hex'); if (h !== f.sha256) throw new Error(`o arquivo de ${f.rotulo} ${f.versao} não é o esperado (sha256 ${h.slice(0, 12)}…): nada foi instalado`); }
    const tgz = path.join(tmp, 'fonte.tgz'); fs.writeFileSync(tgz, bytes);
    const t = spawnSync('tar', ['-xzf', tgz, '-C', tmp, `--strip-components=${f.tirar}`, ...f.manter], { encoding: 'utf8' });
    if (t.status !== 0) throw new Error(`não consegui abrir o pacote de ${f.rotulo}: ${(t.stderr || '').slice(-200)}`);
    fs.rmSync(tgz);
    if (!fs.existsSync(path.join(tmp, f.prova))) throw new Error(`o pacote de ${f.rotulo} veio sem ${f.prova}`);
    fs.rmSync(destino, { recursive: true, force: true }); fs.renameSync(tmp, destino);
    log(`${f.rotulo} ${f.versao} instalado`);
    return true;
  } catch (e) { fs.rmSync(tmp, { recursive: true, force: true }); throw e; }
}

export async function baixarTudo(opcoes = {}) { const erros = []; for (const n of Object.keys(FONTES)) { if (FONTES[n].sobDemanda) continue; try { await baixar(n, opcoes); } catch (e) { erros.push(e.message); } } return erros; }

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (!process.argv.includes('--estado')) { const erros = await baixarTudo({ log: l => console.log(l) }); for (const e of erros) console.log(`aviso: ${e}`); }
  for (const [k, f] of Object.entries(estado())) console.log(`${k}=${f.instalado ? f.versao : 'falta'}`);
}
