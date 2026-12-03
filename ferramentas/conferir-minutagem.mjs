#!/usr/bin/env node
// Confere a minutagem de um motor: com 4 roteiros (padrão, tudo no mínimo, tudo no máximo, opcionais desligadas) a duração
// que o servidor calcula (pagina/minutagem.mjs) tem de ser a do desenho (window.DUR do main.js) e a do som (out/mix.wav do mix.py).
// Uso: node ferramentas/conferir-minutagem.mjs <slug> [--sem-som] [--quadros <pasta>]
//   --quadros: também tira um quadro no começo, no meio e no fim de cada cena, por roteiro, para olhar.
import fs from 'fs'; import os from 'os'; import path from 'path'; import { fileURLToPath } from 'url'; import { spawnSync } from 'child_process';
import { lerMinutagem, minutagemDe } from '../pagina/minutagem.mjs';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const casa = p => p.replace(/^~/, os.homedir());
const args = process.argv.slice(2), slug = args[0], semSom = args.includes('--sem-som');
const quadros = args.includes('--quadros') ? path.resolve(args[args.indexOf('--quadros') + 1]) : null;
if (!slug) { console.error('uso: node ferramentas/conferir-minutagem.mjs <slug> [--sem-som] [--quadros <pasta>]'); process.exit(2); }
const DADOS = casa(process.env.MEU_BOT_VIDEO_DADOS || '~/.local/share/meu-bot-video');
const CFG = JSON.parse(fs.readFileSync(path.join(RAIZ, 'config.json'), 'utf8')), LEMO = casa(CFG.lemo);
const motor = [path.join(RAIZ, 'estilos', 'motores', slug), path.join(DADOS, 'motores', slug)].find(d => fs.existsSync(path.join(d, 'estilo.json')));
if (!motor) { console.error(`não achei o motor ${slug}`); process.exit(2); }
const PY = [path.join(DADOS, '.venv/bin/python'), path.join(RAIZ, '.venv/bin/python')].find(x => fs.existsSync(x));
const mt = lerMinutagem(JSON.parse(fs.readFileSync(path.join(motor, 'estilo.json'), 'utf8')));
if (!mt) { console.log(`${slug}: sem minutagem no estilo.json (motor só leitura); nada a conferir`); process.exit(0); }

const de = campo => Object.fromEntries(mt.cenas.map(c => [c.id, c[campo]]));
const opc = mt.cenas.filter(c => c.opcional);
const CASOS = [['padrão', {}], ['mínimo', { tempos: de('min') }], ['máximo', { tempos: de('max') }]];
if (opc.length) CASOS.push(['opcionais desligadas', { cenas: Object.fromEntries(opc.map(c => [c.id, false])) }]);

// lê window.MARCAS da página do motor (instantes com nome, em segundos reais)
const MARCAS_JS = `import('./core/render/page.mjs').then(async ({ openDemo, closeServer }) => { const { browser, page } = await openDemo(process.argv[1], { w: 1080, h: 1920, gl: false }); const m = await page.evaluate(() => window.MARCAS || null); console.log(JSON.stringify(m)); await browser.close(); closeServer(); });`;
const roda = (cmd, a, opt = {}) => { const r = spawnSync(cmd, a, { encoding: 'utf8', ...opt }); if (r.status !== 0) throw new Error(`${cmd} ${a.slice(0, 2).join(' ')}: ${(r.stderr || r.stdout || '').trim().split('\n').slice(-3).join(' | ')}`); return r.stdout; };
let erros = 0;
for (const [nome, rt] of CASOS) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), `minutagem-${slug}-`));
  try {
    fs.cpSync(motor, tmp, { recursive: true, filter: f => !/\/(out|conferencia[^/]*)(\/|$)/.test(f) });
    fs.writeFileSync(path.join(tmp, 'roteiro.json'), JSON.stringify(rt));
    const m = minutagemDe(mt, rt), ev = path.join(tmp, 'dur.json');
    roda('node', ['core/render/events.mjs', tmp, '--out', ev, '--size', '1080x1920'], { cwd: LEMO });
    const desenho = JSON.parse(fs.readFileSync(ev, 'utf8')).dur;
    const marcasD = JSON.parse(roda('node', ['-e', MARCAS_JS, tmp], { cwd: LEMO }) || 'null');
    let som = null;
    if (!semSom && PY) { fs.mkdirSync(path.join(tmp, 'out'), { recursive: true }); roda(PY, ['mix.py'], { cwd: tmp });
      som = Number(roda('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', path.join(tmp, 'out', 'mix.wav')]).trim()); }
    const okD = Math.abs(desenho - m.total) < 0.02, okS = som === null || Math.abs(som - m.total) < 0.05;
    // som casado com a imagem: cada instante com nome tem de cair no mesmo quadro (1/30 s) no desenho e no som
    const fMarcas = path.join(tmp, 'out', 'marcas.json'); let okM = true, nM = 0, pior = 0;
    if (som !== null && marcasD && fs.existsSync(fMarcas)) { const ms = JSON.parse(fs.readFileSync(fMarcas, 'utf8'));
      for (const [k, v] of Object.entries(marcasD)) if (typeof ms[k] === 'number') { nM++; pior = Math.max(pior, Math.abs(ms[k] - v)); }
      okM = nM > 0 && pior <= 1 / 30; if (!okM) erros++; }
    if (!okD || !okS) erros++;
    console.log(`${okD && okS ? 'ok  ' : 'ERRO'} ${slug} · ${nome}: servidor ${m.total.toFixed(2)} s · desenho ${desenho.toFixed(2)} s${som === null ? '' : ` · som ${som.toFixed(2)} s`}${nM ? ` · ${nM} marcas, maior diferença ${(pior * 1000).toFixed(0)} ms${okM ? '' : ' (SOM FORA DA IMAGEM)'}` : som === null ? '' : ' · sem marcas para comparar'}`);
    if (quadros) { const out = path.join(quadros, `${slug}-${nome.replace(/\W+/g, '-')}`);
      const ts = m.cenas.filter(c => c.ligada).flatMap(c => [c.ini + 0.05, c.ini + c.dur / 2, c.ini + c.dur - 0.05]).map(t => t.toFixed(2));
      roda('node', ['core/render/still.mjs', tmp, ...ts, '--size', '1080x1920', '--out', out], { cwd: LEMO }); console.log(`     quadros em ${out}`); }
  } catch (e) { erros++; console.log(`ERRO ${slug} · ${nome}: ${e.message}`); }
  finally { fs.rmSync(tmp, { recursive: true, force: true }); }
}
process.exit(erros ? 1 : 0);
