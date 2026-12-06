// As bibliotecas dos motores, em versão fixa: three e Spark (pacotes oficiais do npm, conferidos por sha256) e a
// skill pixelcore (commit fixo do repositório dela). Ficam fora do repositório, em <dados>/generativo/fontes.
//   node generativo/fontes.mjs            baixa o que faltar
//   node generativo/fontes.mjs --estado   só diz o que tem
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const PIXELCORE = 'd6ed15e496217985402e6ef0f6c37bb6d35d7b42';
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
};

const casa = p => p.replace(/^~/, os.homedir());
export const pastaDeDados = (env = process.env) => path.join(casa(env.MEU_BOT_VIDEO_DADOS || '~/.local/share/meu-bot-video'), 'generativo');
export const pastaDasFontes = (env = process.env) => path.join(pastaDeDados(env), 'fontes');
/** A pasta de uma fonte nesta versão (three-0.187.0, spark-2.4.0, pixelcore-0.2.0). */
export const pastaDe = (nome, env = process.env) => path.join(pastaDasFontes(env), `${nome}-${FONTES[nome].versao}`);
export const tem = (nome, env = process.env) => fs.existsSync(path.join(pastaDe(nome, env), FONTES[nome].prova));
export const estado = (env = process.env) => Object.fromEntries(Object.entries(FONTES).map(([k, f]) => [k, { rotulo: f.rotulo, versao: f.versao, licenca: f.licenca, instalado: tem(k, env) }]));
/** Quais fontes cada motor usa. */
export const DO_MOTOR = { '3dgs': ['three', 'spark'], ascii: ['three', 'spark'], misto: ['three', 'spark'], pixel: ['pixelcore'] };
export const faltando = (motor, env = process.env) => (DO_MOTOR[motor] || []).filter(n => !tem(n, env));

/** Baixa e desempacota uma fonte (nada faz se já está lá). Lança o erro em português. */
export async function baixar(nome, { env = process.env, log = () => {} } = {}) {
  const f = FONTES[nome]; if (!f) throw new Error(`fonte desconhecida: ${nome}`);
  if (tem(nome, env)) return false;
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

export async function baixarTudo(opcoes = {}) { const erros = []; for (const n of Object.keys(FONTES)) { try { await baixar(n, opcoes); } catch (e) { erros.push(e.message); } } return erros; }

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (!process.argv.includes('--estado')) { const erros = await baixarTudo({ log: l => console.log(l) }); for (const e of erros) console.log(`aviso: ${e}`); }
  for (const [k, f] of Object.entries(estado())) console.log(`${k}=${f.instalado ? f.versao : 'falta'}`);
}
