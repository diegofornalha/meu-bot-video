// Grava o passo a passo nas telas do app meu-bot: executa as ações do roteiro pelo controle remoto do app (abrir página,
// clicar, digitar, tecla) enquanto tira a imagem da janela sem parar (print_janela, ~30 por segundo), e monta o MP4 a
// 30 qps com o registro do ponteiro no tempo do vídeo (o formato do setPointerTrack do OpenScreen: recordingStartedAt 0
// e cada `at` em ms desde o primeiro quadro). Adaptado do capture.mjs do OpenScreen (MIT; tela/LICENCA-OPENSCREEN.md):
// o Playwright deu lugar ao controle remoto do app, e as regras de ritmo do openscreen-capture viraram as constantes abaixo.
//   node tela/captura.mjs <roteiro.json> <pasta>   → <pasta>/captura.mp4, ponteiro.json, marcas.json
import fs from 'node:fs'; import path from 'node:path'; import { spawnSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { abrirJanela, controle } from './controle.mjs';
import { acaoPerigosa, mudaOApp, rotuloDe } from './olhar.mjs';

// Ritmo (tela/REGRAS.md §Captura): o resultado parado nos primeiros 2,5 s; o ponteiro leva 800 ms até o alvo; cada
// resultado fica pelo menos 1,2 s na tela; cliques a mais de 3 s um do outro (cada um ganha o seu zoom); 2 s parado no fim.
export const RITMO = { inicio: 2600, movimento: 800, segura: 1300, entreCliques: 3100, fim: 2000, digitar: 1500 };

const dorme = ms => new Promise(r => setTimeout(r, ms));
const ffmpeg = process.env.FFMPEG || 'ffmpeg';

/** Centro da área que mudou entre dois quadros (para mirar o zoom quando o app não diz onde clicou), em frações. */
export function centroDaMudanca(a, b) {
  const W = 160, H = 208;   // a diferença em cinza, reduzida: um byte por ponto
  const r = spawnSync(ffmpeg, ['-v', 'error', '-i', a, '-i', b, '-filter_complex', `[0][1]blend=all_mode=difference,format=gray,scale=${W}:${H}:flags=area`, '-f', 'rawvideo', '-'], { maxBuffer: 1 << 20 });
  if (r.status !== 0 || !r.stdout || r.stdout.length < W * H) return null;
  let x1 = W, y1 = H, x2 = -1, y2 = -1, n = 0;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (r.stdout[y * W + x] > 24) { n++; if (x < x1) x1 = x; if (x > x2) x2 = x; if (y < y1) y1 = y; if (y > y2) y2 = y; }
  if (n < 6) return null;                                                     // nada mudou
  if ((x2 - x1 + 1) * (y2 - y1 + 1) > W * H * 0.85) return null;              // mudou a tela inteira (trocou de página): sem alvo
  return { x: (x1 + x2 + 1) / 2 / W, y: (y1 + y2 + 1) / 2 / H };
}

/** Fração da tela que mudou entre dois quadros (0 a 1), para saber se a tela já parou; null se o ffmpeg falhar. */
export function fracaoMudou(a, b) {
  const W = 160, H = 208;
  const r = spawnSync(ffmpeg, ['-v', 'error', '-i', a, '-i', b, '-filter_complex', `[0][1]blend=all_mode=difference,format=gray,scale=${W}:${H}:flags=area`, '-f', 'rawvideo', '-'], { maxBuffer: 1 << 20 });
  if (r.status !== 0 || !r.stdout || r.stdout.length < W * H) return null;
  let n = 0; for (let i = 0; i < W * H; i++) if (r.stdout[i] > 24) n++;
  return n / (W * H);
}

/** Executa o roteiro e grava. `log(linha)` acompanha; devolve { video, ponteiro, marcas, segundos, qps }. */
export async function gravar(roteiro, pasta, { log = console.log } = {}) {
  const app = roteiro.app || 'meu-bot-staging', pedida = roteiro.maquina || 'local';
  const c = controle(app);
  const quadros = path.join(pasta, 'quadros');
  fs.rmSync(quadros, { recursive: true, force: true }); fs.mkdirSync(quadros, { recursive: true });

  log(`abrindo a janela "${pedida}" do ${app}`);
  const maquina = await abrirJanela(c, pedida);
  if (maquina !== pedida) log(`o ${app} só abre a janela "${maquina}": gravando nela`);
  const estado = await c.chama('app');
  const depuracaoAntes = estado?.depuracao;
  try { await c.chama('depuracao', { on: false }); } catch {}   // a faixa de depuração não entra no vídeo
  await dorme(1200);
  if (roteiro.preparo) for (const a of roteiro.preparo) await executa(a, true);   // estado da primeira cena, antes de gravar
  // A tela termina de mudar antes de gravar (o preparo abre página, o tour recomeça e a página atrás se refaz): espera
  // dois quadros quase iguais (menos de 2% diferente; os bonequinhos do tour mexem pouco), até 6 s.
  if (roteiro.preparo?.length) {
    const a = path.join(quadros, 'quieto-a.png'), b = path.join(quadros, 'quieto-b.png');
    fs.writeFileSync(a, await c.imagem({ maquina }));
    for (const fim = Date.now() + 6000; Date.now() < fim;) {
      await dorme(500); fs.writeFileSync(b, await c.imagem({ maquina }));
      const f = fracaoMudou(a, b); if (f !== null && f < 0.02) break;
      fs.copyFileSync(b, a);
    }
    fs.rmSync(a, { force: true }); fs.rmSync(b, { force: true });
  }
  // Modo gravação do app (meu-bot ≥ PR #592): esconde e-mail e prévias e anota mão de fora. App mais velho: segue sem.
  let modoGravacao = false;
  try { await c.chama('ui_gravacao', { maquina, on: true }); modoGravacao = true; } catch { log('o app não tem o modo gravação (meu-bot antigo): o e-mail fica para o desfoque'); }

  const lista = []; let gravando = true, erroCaptura = null, fora = [];
  const loop = (async () => {
    while (gravando) {
      try { const img = await c.imagem({ maquina }); const f = path.join(quadros, `${String(lista.length).padStart(5, '0')}.png`); fs.writeFileSync(f, img); lista.push({ f, t: Date.now() }); }
      catch (e) { erroCaptura = e; gravando = false; }
    }
  })();
  while (!lista.length && !erroCaptura) await dorme(20);
  if (erroCaptura) throw erroCaptura;
  const t0 = lista[0].t, agora = () => Date.now() - t0;

  const eventos = []; const marcas = []; let pos = { x: 0.5, y: 0.62 }, ultimoClique = -1e9;
  eventos.push({ at: 0, ...pos });
  const quadroEm = ms => { let q = lista[0]; for (const x of lista) { if (x.t - t0 <= ms) q = x; else break; } return q.f; };

  async function executa(a, preparo = false) {
    const alvo = x => (typeof x === 'string' ? { texto: x } : x);
    if (a.pagina) { await c.chama('pagina_abrir', { maquina, pagina: a.pagina }); if (!preparo) await dorme(RITMO.segura); return; }
    if (a.esperar) { await dorme(Number(a.esperar)); return; }
    if (a.tecla) { await c.chama('ui_tecla', { maquina, tecla: a.tecla }); if (!preparo) await dorme(RITMO.segura); return; }
    if (a.digitar) { const d = a.digitar; await c.chama('ui_digitar', { maquina, ...d }); if (!preparo) await dorme(RITMO.digitar); return; }
    if (a.clicar) {
      const rot = await rotuloDe(c, maquina, alvo(a.clicar));
      if (acaoPerigosa(rot)) throw new Error(`o roteiro pede um clique em "${rot}", que muda a conta ou apaga algo: o Estúdio não clica nisso`);
      if (mudaOApp(rot)) throw new Error(`o roteiro pede um clique em "${rot}", que deixa o app diferente depois da gravação: o Estúdio não clica nisso`);
      if (preparo) { await c.chama('ui_clicar', { maquina, ...alvo(a.clicar) }); return; }
      const falta = RITMO.entreCliques - (agora() - ultimoClique); if (falta > 0) await dorme(falta);
      const ini = agora(); await dorme(RITMO.movimento);   // o ponteiro "viaja" até o alvo (o OpenScreen desenha o trajeto)
      const antes = agora(), r = await c.chama('ui_clicar', { maquina, ...alvo(a.clicar) }), em = agora();
      await dorme(RITMO.segura);
      // Ponto fora da janela ou no canto (0, 0) é de elemento escondido (meu-bot antes da PR #591): não vale como alvo.
      const pt = r && r.ponto, dentro = pt && pt.vw > 0 && pt.vh > 0 && pt.x > 0 && pt.y > 0 && pt.x < pt.vw && pt.y < pt.vh;
      let p = dentro ? { x: pt.x / pt.vw, y: pt.y / pt.vh } : null;
      if (!p) p = centroDaMudanca(quadroEm(antes - 30), quadroEm(agora() - 30));   // app antigo, sem o ponto
      if (p) { p = { x: Math.min(1, Math.max(0, p.x)), y: Math.min(1, Math.max(0, p.y)) }; eventos.push({ at: ini, ...pos }, { at: antes, ...p }, { at: antes + 1, ...p, click: true }); pos = p; }
      ultimoClique = em; return;
    }
    throw new Error(`ação desconhecida no roteiro: ${JSON.stringify(a)}`);
  }

  try {
    await dorme(RITMO.inicio);
    for (const [i, passo] of (roteiro.passos || []).entries()) {
      const ini = agora(); log(`passo ${i + 1}: ${passo.legenda || ''}`);
      for (const a of passo.acoes || []) await executa(a);
      marcas.push({ passo: i, legenda: passo.legenda || '', ini: ini / 1000, fim: agora() / 1000 });
    }
    // estaciona o ponteiro longe dos rótulos e segura o fim
    eventos.push({ at: agora(), ...pos }, { at: agora() + RITMO.movimento, x: 0.94, y: 0.95 });
    await dorme(RITMO.fim + RITMO.movimento);
  } finally {
    gravando = false; await loop;
    if (modoGravacao) { try { fora = (await c.chama('ui_gravacao', { maquina, on: false }))?.fora || []; } catch {} }
    try { await c.chama('depuracao', { on: typeof depuracaoAntes === 'boolean' ? depuracaoAntes : null }); } catch {}
  }
  if (erroCaptura) throw erroCaptura;
  if (lista.length < 10) throw new Error(`só ${lista.length} imagens da janela: a gravação não pegou`);

  // Cada imagem fica até a próxima chegar; depois, 30 qps em yuv420p (o compositor do OpenScreen não abre 4:4:4).
  const txt = lista.map((q, i) => `file '${q.f}'\nduration ${(((lista[i + 1]?.t ?? q.t + 33) - q.t) / 1000).toFixed(4)}`).join('\n') + `\nfile '${lista.at(-1).f}'\n`;
  fs.writeFileSync(path.join(quadros, 'lista.txt'), txt);
  const video = path.join(pasta, 'captura.mp4');
  const r = spawnSync(ffmpeg, ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', path.join(quadros, 'lista.txt'), '-vf', 'fps=30,scale=trunc(iw/2)*2:trunc(ih/2)*2,format=yuv420p', '-c:v', 'libx264', '-crf', '14', '-preset', 'slow', video], { encoding: 'utf8' });
  if (r.status !== 0) throw new Error(`ffmpeg não montou a captura: ${(r.stderr || '').slice(-300)}`);
  const segundos = (lista.at(-1).t - t0) / 1000;
  fs.rmSync(quadros, { recursive: true, force: true });
  const ponteiro = { recordingStartedAt: 0, events: eventos.filter(e => e.at >= 0).sort((a, b) => a.at - b.at) };
  fs.writeFileSync(path.join(pasta, 'ponteiro.json'), JSON.stringify(ponteiro, null, 1));
  fs.writeFileSync(path.join(pasta, 'marcas.json'), JSON.stringify(marcas, null, 1));
  const qps = lista.length / segundos;
  log(`gravado: ${segundos.toFixed(1)} s, ${qps.toFixed(0)} imagens por segundo, ${ponteiro.events.filter(e => e.click).length} cliques`);
  if (fora.length) log(`mexeram na janela durante a gravação: ${fora.slice(0, 5).map(f => `${f.tipo}${f.em ? ` em "${f.em}"` : ''} aos ${(f.ms / 1000).toFixed(1)} s`).join(', ')}`);
  return { video, ponteiro, marcas, segundos, qps, fora, modoGravacao };
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const [rt, pasta] = process.argv.slice(2);
  if (!rt || !pasta) { console.error('uso: node tela/captura.mjs <roteiro.json> <pasta>'); process.exit(2); }
  fs.mkdirSync(pasta, { recursive: true });
  gravar(JSON.parse(fs.readFileSync(rt, 'utf8')), path.resolve(pasta)).then(r => console.log(JSON.stringify({ video: r.video, segundos: r.segundos, qps: Math.round(r.qps) }))).catch(e => { console.error(e.message); process.exit(1); });
}
