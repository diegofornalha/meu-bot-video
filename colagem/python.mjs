// O único ponto do Estúdio de colagem que chama o Python: as fotos e a conferência da cena, o render e a voz.
// A cena roda no ambiente do módulo (fontes.mjs: NumPy, OpenCV, Pillow); a voz e o reconhecimento de fala rodam no
// Python da voz local do meu-bot-video (o do lemo: Kokoro e faster-whisper).
// Também é o `foto.mjs` do agente (MBV_FOTO=1), que só assim enxerga a cena:
//   node foto.mjs --folha 12        12 quadros espalhados pelo vídeo, lado a lado, em fotos/folha.jpg
//   node foto.mjs --batida 4        6 quadros da batida 4, em fotos/folha.jpg
//   node foto.mjs --t 3.5,10        quadros maiores nesses segundos, em fotos/t-<s>.jpg
//   node foto.mjs --palavras        o quadro de cada palavra, por batida
//   node foto.mjs --conferir        a conferência do Estúdio: PROBLEMA e AVISO, uma linha cada
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { pastaDe, pythonDaColagem, faltando } from './fontes.mjs';

const AQUI = path.dirname(fileURLToPath(import.meta.url));
export const FPS = 30, VOZ_EM = 4, RESPIRO = 1.3;
const casa = p => String(p || '').replace(/^~/, os.homedir());

/** Os quadros do vídeo a partir do timing.json (as mesmas contas do palco.py). */
export function quadrosDe(timing) {
  const dur = Math.ceil((timing.duracao + RESPIRO) * FPS) + VOZ_EM;
  const inicio = timing.batidas.map((b, i) => i === 0 ? 0 : Math.round(b.palavras[0].t * FPS) + VOZ_EM - 6);
  return { dur, inicio, segundos: Math.round(dur / FPS * 100) / 100 };
}
/** n quadros espalhados entre a e b (sem as pontas). */
export const espalhados = (n, a, b) => Array.from({ length: n }, (_, i) => Math.round(a + (b - a) * (i + 0.5) / n));

const vivos = new Set();
export function encerrarTudo() { for (const p of vivos) { try { process.kill(-p.pid, 'SIGTERM'); } catch { try { p.kill('SIGTERM'); } catch {} } } }

/** Roda um comando até o fim. Devolve { codigo, saida }; cada linha passa por aoLer. O sinal mata o grupo inteiro. */
function rodarComando(cmd, args, { env = {}, cwd, sinal, aoLer } = {}) {
  return new Promise((ok, falha) => {
    if (sinal?.aborted) return falha(new Error('interrompido'));
    const p = spawn(cmd, args, { cwd, env: { ...process.env, ...env }, detached: true });
    const mata = () => { try { process.kill(-p.pid, 'SIGTERM'); } catch { try { p.kill('SIGTERM'); } catch {} } };
    vivos.add(p); sinal?.addEventListener('abort', mata, { once: true });
    let saida = '', resto = '';
    const le = d => { saida = (saida + d).slice(-200000); resto += d; const ls = resto.split('\n'); resto = ls.pop(); if (aoLer) for (const l of ls) if (l.trim()) aoLer(l.trim()); };
    p.stdout.on('data', le); p.stderr.on('data', le);
    p.on('error', e => { vivos.delete(p); falha(new Error(`não consegui rodar ${path.basename(cmd)}: ${e.message}`)); });
    p.on('close', codigo => { vivos.delete(p); sinal?.removeEventListener('abort', mata); if (sinal?.aborted) return falha(new Error('interrompido')); ok({ codigo, saida }); });
  });
}

/** O ambiente da cena: a pasta dela, o tamanho do quadro, os tipos e os mapas. PYTHONHASHSEED fixo: o mesmo vídeo a cada vez. */
export function ambiente(cena, { largura = 1920, altura = 1080 } = {}, env = process.env) {
  return { COLAGEM_CENA: cena, COLAGEM_W: String(largura), COLAGEM_H: String(altura), COLAGEM_FONTES: pastaDe('tipos', env), COLAGEM_GEO: pastaDe('mapas', env), PYTHONHASHSEED: '0', PYTHONDONTWRITEBYTECODE: '1' };
}
export class ErroDeCena extends Error {}
const ultimaLinha = saida => saida.trim().split('\n').filter(Boolean).pop() || '';
const erroDa = saida => { const l = saida.split('\n').filter(x => x.startsWith('ERRO:')).pop(); return l ? l.slice(5).trim() : saida.trim().split('\n').slice(-3).join(' · ').slice(-400); };

async function cena(modo, args, { pasta, cfg, sinal, aoLer } = {}) {
  const falta = faltando(); if (falta.length) throw new Error(`faltam arquivos do Estúdio de colagem (${falta.join(', ')}): eles são baixados na primeira vez`);
  const r = await rodarComando(pythonDaColagem(), [path.join(AQUI, 'base', 'rodar.py'), modo, ...args], { env: ambiente(pasta, cfg), cwd: pasta, sinal, aoLer });
  if (r.codigo !== 0) { const e = new (r.codigo === 2 ? ErroDeCena : Error)(erroDa(r.saida)); throw e; }
  return r.saida;
}
/** A conferência da cena: { problemas, avisos, quadros, duracao, batidas… }. Erro de cena vira um problema, não uma exceção. */
export async function conferir(o) {
  try { return JSON.parse(ultimaLinha(await cena('conferir', [], o))); }
  catch (e) { if (e instanceof ErroDeCena) return { problemas: [e.message], avisos: [], batidas: [], erro: true }; throw e; }
}
export async function folha(quadros, saida, o = {}) { await cena('folha', ['--quadros', quadros.join(','), '--saida', saida, ...(o.colunas ? ['--colunas', String(o.colunas)] : []), ...(o.largura ? ['--largura', String(o.largura)] : [])], o); return saida; }
export async function fotos(quadros, saida, o = {}) { return JSON.parse(ultimaLinha(await cena('foto', ['--quadros', quadros.join(','), '--saida', saida, ...(o.largura ? ['--largura', String(o.largura)] : [])], o))).fotos; }
export async function palavras(o) { return cena('palavras', [], o); }
/** O render: aoAndar(feitos, total) a cada segundo. */
export async function render(saida, voz, o = {}) {
  await cena('render', ['--saida', saida, '--voz', voz, ...(o.processos ? ['--processos', String(o.processos)] : [])], { ...o, aoLer: l => { const m = /^quadros (\d+)\/(\d+)/.exec(l); if (m && o.aoAndar) o.aoAndar(Number(m[1]), Number(m[2])); } });
  return saida;
}

// ——— a voz local (Kokoro) e o reconhecimento de fala (faster-whisper), no Python do lemo ———
export const VOZES = [{ id: 'pm_santa', nome: 'Santa (masculina, grave)' }, { id: 'pf_dora', nome: 'Dora (feminina)' }, { id: 'pm_alex', nome: 'Alex (masculina)' }];
export const VELOCIDADE = { min: 0.8, max: 1.15, padrao: 0.95 };
const lemoDe = cfg => casa(cfg?.lemo || '~/.local/share/meu-bot-video/fontes/lemo-opuscar');
const pyDaVoz = cfg => path.join(lemoDe(cfg), '.venv', 'bin', 'python');
const tts = cfg => path.join(lemoDe(cfg), 'core', 'tts', 'tts.py');
/** A voz local está pronta neste computador? (o Estúdio de vídeo prepara: "Preparar a voz local") */
export const vozPronta = cfg => [pyDaVoz(cfg), tts(cfg), path.join(lemoDe(cfg), 'core/tts/kokoro-v1.0.onnx'), path.join(lemoDe(cfg), 'core/tts/voices-v1.0.bin')].every(f => fs.existsSync(f));
async function voz(args, cfg, { sinal } = {}) {
  if (!fs.existsSync(pyDaVoz(cfg))) throw new Error('a voz local ainda não foi preparada neste computador: abra o Estúdio de vídeo e use "Preparar a voz local"');
  const r = await rodarComando(pyDaVoz(cfg), [path.join(AQUI, 'voz.py'), ...args], { sinal });
  if (r.codigo !== 0) throw new Error(erroDa(r.saida));
  return JSON.parse(ultimaLinha(r.saida));
}
/** Narra o roteiro ({ batidas: [frases] }) num mp3; grava ao lado <mp3>.trechos.json. */
export const narrar = (roteiro, saida, { cfg, voz: v = VOZES[0].id, velocidade = VELOCIDADE.padrao, sinal } = {}) => voz(['narrar', roteiro, saida, '--tts', tts(cfg), '--voz', v, '--vel', String(velocidade)], cfg, { sinal });
/** Transcreve um áudio enviado. */
export const ouvir = (audio, saida, { cfg, sinal } = {}) => voz(['ouvir', audio, saida], cfg, { sinal });
/** O tempo de cada palavra do roteiro → timing.json. */
export const alinhar = (audio, roteiro, saida, { cfg, tempos, trechos, sinal } = {}) => voz(['alinhar', audio, roteiro, saida, ...(tempos ? ['--tempos', tempos] : []), ...(trechos ? ['--trechos', trechos] : [])], cfg, { sinal });

// ——— o foto.mjs do agente ———
if (process.env.MBV_FOTO === '1') {
  const pasta = process.cwd(), a = process.argv.slice(2), valor = n => { const i = a.indexOf(n); return i >= 0 ? a[i + 1] : null; };
  const sai = (m, c = 1) => { console.log(m); process.exit(c); };
  let cfg = {}; try { const p = JSON.parse(fs.readFileSync(path.join(pasta, '..', 'projeto.json'), 'utf8')); cfg = { largura: p.largura, altura: p.altura }; } catch {}
  let timing; try { timing = JSON.parse(fs.readFileSync(path.join(pasta, 'timing.json'), 'utf8')); } catch { sai('ERRO: falta o timing.json nesta pasta'); }
  const q = quadrosDe(timing), o = { pasta, cfg }, destino = path.join(pasta, 'fotos'); fs.mkdirSync(destino, { recursive: true });
  try {
    if (a.includes('--palavras')) console.log(await palavras(o));
    else if (a.includes('--conferir')) {
      const c = await conferir(o);
      for (const p of c.problemas) console.log(`PROBLEMA: ${p}`);
      for (const p of c.avisos) console.log(`AVISO: ${p}`);
      console.log(c.problemas.length ? `${c.problemas.length} problema(s): corrija e confira de novo` : `conferência sem problemas (${c.quadros} quadros, ${c.duracao} s, ${c.elementos} elementos)`);
    } else if (a.includes('--t')) {
      const fs_ = String(valor('--t') || '').split(',').map(Number).filter(Number.isFinite).slice(0, 6).map(s => Math.round(s * FPS));
      if (!fs_.length) sai('uso: node foto.mjs --t 3.5,10');
      const feitas = await fotos(fs_, destino, { ...o, largura: Math.min(cfg.largura || 1920, 1280) });
      for (const f of feitas) console.log(`foto: fotos/${path.basename(f)}`);
    } else {
      const b = valor('--batida'), n = Math.min(24, Math.max(2, Number(valor('--folha')) || 12));
      let quadros;
      if (b !== null) { const i = Number(b); if (!(i >= 0 && i < q.inicio.length)) sai(`ERRO: a batida ${b} não existe (de 0 a ${q.inicio.length - 1})`); quadros = espalhados(6, q.inicio[i], i + 1 < q.inicio.length ? q.inicio[i + 1] : q.dur); }
      else quadros = espalhados(n, 0, q.dur);
      await folha(quadros, path.join(destino, 'folha.jpg'), o);
      console.log(`folha: fotos/folha.jpg (${quadros.length} quadros: ${quadros.join(', ')}; cada um traz o número e o segundo)`);
    }
  } catch (e) { sai(`ERRO: ${e.message}`); }
}
