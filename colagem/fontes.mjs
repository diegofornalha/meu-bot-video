// O que o Estúdio de colagem usa de fora, em versão fixa e conferido por sha256: cinco famílias de tipos do Google Fonts
// (OFL e Apache 2.0), quatro arquivos de mapa do Natural Earth 1:50m (domínio público) e um ambiente Python só dele
// (NumPy, OpenCV e Pillow). Fica tudo fora do repositório, em <dados>/colagem/fontes.
//   node colagem/fontes.mjs            baixa o que faltar
//   node colagem/fontes.mjs --estado   só diz o que tem
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const TIPOS_EM = 'https://raw.githubusercontent.com/google/fonts/97b86ff6f36da243cc5de16185f9e82eebec2970';             // 11 dez 2026
const MAPAS_EM = 'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/ca96624a56bd078437bca8184e78163e5039ad19/geojson';   // 11 dez 2026
/** Faixas, não versões exatas: o pip escolhe a que serve ao Python do computador (3.9 a 3.13). */
export const PACOTES_PYTHON = ['numpy>=1.26,<3', 'opencv-python-headless>=4.8,<5', 'pillow>=10,<13'];
export const ARQUIVOS = {
  tipos: {
    rotulo: 'Tipos (Libre Caslon Text, Permanent Marker, Special Elite, Anton)', licenca: 'OFL 1.1 e Apache 2.0', versao: '2026.12.11',
    arquivos: [
      ['caslon.ttf', `${TIPOS_EM}/ofl/librecaslontext/LibreCaslonText%5Bwght%5D.ttf`, 'c11809dbfd5445886293d89b32bfc2584075c80e77750cf1c284113e36b8b3f4'],
      ['caslon_i.ttf', `${TIPOS_EM}/ofl/librecaslontext/LibreCaslonText-Italic%5Bwght%5D.ttf`, '60ca1a3aade61c8c381800ca85b9b2f0fb341d89ebe065e12cd6ec2ee2e53e54'],
      ['marker.ttf', `${TIPOS_EM}/apache/permanentmarker/PermanentMarker-Regular.ttf`, '28f82c8a7943cb8e9d599f8554da1d4fc75dbcf69b9885ad6c0611d20c6946c5'],
      ['elite.ttf', `${TIPOS_EM}/apache/specialelite/SpecialElite-Regular.ttf`, 'a776fcb4ceb8bdf03e2967688ebdad42680de5b91a7e62c17e718ae212d14bc4'],
      ['anton.ttf', `${TIPOS_EM}/ofl/anton/Anton-Regular.ttf`, 'a4ba3a92350ebb031da0cb47630ac49eb265082ca1bc0450442f4a83ab947cab'],
    ],
  },
  mapas: {
    rotulo: 'Mapas (Natural Earth 1:50m)', licenca: 'domínio público', versao: '2026.12.11',
    arquivos: [
      ['ne_50m_land.geojson', `${MAPAS_EM}/ne_50m_land.geojson`, 'e874b27a51d146452be360cafb3cc50c86001074a67d534113e6534682f9826b'],
      ['ne_50m_admin_0_countries.geojson', `${MAPAS_EM}/ne_50m_admin_0_countries.geojson`, '3e458fc036ad0a66411f2c1e6cac49c5d7bfb81cb1123bc513b22511a2b7fdeb'],
      ['ne_50m_admin_0_boundary_lines_land.geojson', `${MAPAS_EM}/ne_50m_admin_0_boundary_lines_land.geojson`, '2faac4f6b34386f3d21b6e018cf151f241f00e5c936d44dd17d7d9bfb147fa48'],
      ['ne_50m_admin_1_states_provinces.geojson', `${MAPAS_EM}/ne_50m_admin_1_states_provinces.geojson`, '69a0e06e640b2d505858ae1cb63034e4677f3000b35a98e16312932b98c426b9'],
    ],
  },
  // não é um pacote baixado: um ambiente Python (venv) que `baixar` cria com o pip
  python: { rotulo: 'Python com NumPy, OpenCV e Pillow', licenca: 'BSD, Apache 2.0 e HPND', versao: '1', python: true },
};

const casa = p => p.replace(/^~/, os.homedir());
export const pastaDeDados = (env = process.env) => path.join(casa(env.MEU_BOT_VIDEO_DADOS || '~/.local/share/meu-bot-video'), 'colagem');
export const pastaDasFontes = (env = process.env) => path.join(pastaDeDados(env), 'fontes');
export const pastaDe = (nome, env = process.env) => path.join(pastaDasFontes(env), `${nome}-${ARQUIVOS[nome].versao}`);
export const tem = (nome, env = process.env) => fs.existsSync(path.join(pastaDe(nome, env), 'pronto.txt'));
export const estado = (env = process.env) => Object.fromEntries(Object.entries(ARQUIVOS).map(([k, f]) => [k, { rotulo: f.rotulo, licenca: f.licenca, instalado: tem(k, env) }]));
export const faltando = (env = process.env) => Object.keys(ARQUIVOS).filter(n => !tem(n, env));
/** O python do ambiente do módulo (existe depois de `baixar('python')`). */
export const pythonDaColagem = (env = process.env) => path.join(pastaDe('python', env), process.platform === 'win32' ? 'Scripts/python.exe' : 'bin/python');

/** Um Python 3.9 ou mais novo deste computador, para criar o ambiente; null se não há. */
export function acharPython(candidatos = ['python3.12', 'python3.13', 'python3.11', 'python3', '/opt/homebrew/bin/python3', '/usr/local/bin/python3', '/usr/bin/python3', 'python']) {
  for (const c of candidatos) {
    const r = spawnSync(c, ['-c', 'import sys, venv; print(sys.version_info >= (3, 9))'], { encoding: 'utf8' });
    if (r.status === 0 && r.stdout.trim() === 'True') return c;
  }
  return null;
}
function prepararPython(destino, log) {
  const py = acharPython();
  if (!py) throw new Error('o Estúdio de colagem precisa do Python 3.9 ou mais novo neste computador (no Mac: xcode-select --install, ou brew install python)');
  const tmp = `${destino}.criando-${process.pid}`; fs.rmSync(tmp, { recursive: true, force: true });
  try {
    log('criando o ambiente Python da colagem (NumPy, OpenCV e Pillow); leva um ou dois minutos, uma vez');
    let r = spawnSync(py, ['-m', 'venv', tmp], { encoding: 'utf8' });
    if (r.status !== 0) throw new Error(`não consegui criar o ambiente Python: ${(r.stderr || r.stdout || '').slice(-300)}`);
    // o venv guarda o próprio caminho por dentro, mas o python dele segue valendo depois de renomear a pasta
    const bin = path.join(tmp, process.platform === 'win32' ? 'Scripts/python.exe' : 'bin/python');
    r = spawnSync(bin, ['-m', 'pip', 'install', '--quiet', '--disable-pip-version-check', '--no-input', ...PACOTES_PYTHON], { encoding: 'utf8', timeout: 15 * 60000 });
    if (r.status !== 0) throw new Error(`o pip não instalou NumPy, OpenCV e Pillow: ${(r.stderr || r.stdout || '').trim().split('\n').slice(-3).join(' · ').slice(0, 400)}`);
    r = spawnSync(bin, ['-c', 'import numpy, cv2, PIL; print(numpy.__version__, cv2.__version__, PIL.__version__)'], { encoding: 'utf8' });
    if (r.status !== 0) throw new Error(`o ambiente Python não abre NumPy, OpenCV e Pillow: ${(r.stderr || '').slice(-200)}`);
    fs.writeFileSync(path.join(tmp, 'pronto.txt'), `NumPy, OpenCV e Pillow ${r.stdout.trim()}\n`);
    fs.rmSync(destino, { recursive: true, force: true }); fs.renameSync(tmp, destino);
    log(`ambiente Python pronto (${r.stdout.trim()})`);
    return true;
  } catch (e) { fs.rmSync(tmp, { recursive: true, force: true }); throw e; }
}

/** Baixa um conjunto (nada faz se já está lá). Cada arquivo é conferido por sha256 antes de valer. Lança o erro em português. */
export async function baixar(nome, { env = process.env, log = () => {} } = {}) {
  const f = ARQUIVOS[nome]; if (!f) throw new Error(`conjunto desconhecido: ${nome}`);
  if (tem(nome, env)) return false;
  const destino = pastaDe(nome, env);
  if (f.python) return prepararPython(destino, log);
  const tmp = `${destino}.baixando-${process.pid}`; fs.rmSync(tmp, { recursive: true, force: true }); fs.mkdirSync(tmp, { recursive: true });
  try {
    log(`baixando ${f.rotulo}…`);
    for (const [arq, url, sha] of f.arquivos) {
      const r = await fetch(url, { redirect: 'follow' });
      if (!r.ok) throw new Error(`não consegui baixar ${arq} (HTTP ${r.status})`);
      const bytes = Buffer.from(await r.arrayBuffer()), h = crypto.createHash('sha256').update(bytes).digest('hex');
      if (h !== sha) throw new Error(`o arquivo ${arq} não é o esperado (sha256 ${h.slice(0, 12)}…): nada foi instalado`);
      fs.writeFileSync(path.join(tmp, arq), bytes);
    }
    fs.writeFileSync(path.join(tmp, 'pronto.txt'), `${f.rotulo}\n${f.licenca}\n`);
    fs.rmSync(destino, { recursive: true, force: true }); fs.renameSync(tmp, destino);
    log(`${f.rotulo}: instalado`);
    return true;
  } catch (e) { fs.rmSync(tmp, { recursive: true, force: true }); throw e; }
}
/** Baixa tudo o que falta; lança no primeiro erro. */
export async function prepararTudo(opcoes = {}) { for (const n of Object.keys(ARQUIVOS)) await baixar(n, opcoes); }

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (!process.argv.includes('--estado')) { try { await prepararTudo({ log: l => console.log(l) }); } catch (e) { console.log(`aviso: ${e.message}`); } }
  for (const [k, f] of Object.entries(estado())) console.log(`${k}=${f.instalado ? 'ok' : 'falta'}`);
}
