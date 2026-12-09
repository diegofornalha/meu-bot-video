// Estúdio de fantasia do meu-bot-video: a "pagina" do módulo video-fantasia (contrato do modulos.json do meu-bot).
// Uma cena curta de animação 3D, muda, com bonecos de peças atuando num cenário low-poly, feita no Blender a partir
// de uma frase. O caminho tem duas paradas em que a pessoa decide: o ROTEIRO da cena (antes de construir) e a FOLHA
// DE TESTE, com um quadro de cada plano (antes do render).
//   pedido → roteiro → construção (o agente escreve cena.py olhando fotos) → folha de teste → render → MP4
// O Blender roda sempre sem janela, pelo cinema/blender.mjs, com o palco daqui (base/palco.py, EEVEE); o render
// guarda os quadros em disco e continua de onde parou.
// Só em 127.0.0.1. Com MODULO_PAGINA_TOKEN (arquivo com o token), recusa pedido sem ?token= ou o cookie.
//   node fantasia/server.mjs  →  http://127.0.0.1:8875
import http from 'node:http'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import crypto from 'node:crypto';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { BASES, PALCO, FORMATOS, DURACAO, MINUTOS_DO_AGENTE, FERRAMENTAS, ROTULOS_DA_FICHA, pastasDeLeitura, validaPedido, validaFicha, validaResposta, prepararPasta, pastaDaCena, lerPlanos, meiosDosPlanos, gradeDaFolha, promptFicha, promptConstruir, promptAjuste, promptCorrecao, contrato } from './roteiro.mjs';
import { blenderDaqui, rodarPalco, espalhados, problemasDasFotos, encerrarTudo, encerrarSobra } from '../cinema/blender.mjs';
import { acertaCfg, orcamento, estimativaMin, quadrosQueFaltam, renderizar, montarVideo, folha, medir } from '../cinema/render.mjs';
import { slug, nomeParaSalvar, caminhoLivre } from '../cinema/salvar.mjs';

process.env.MBV_PALCO = PALCO;   // o Blender deste Estúdio roda o palco daqui (EEVEE, bonecos, planos)
const AMOSTRAS = { padrao: 32 };

const AQUI = path.dirname(fileURLToPath(import.meta.url)), RAIZ = path.resolve(AQUI, '..'), UI = path.join(AQUI, 'ui');
const PORTA = Number(process.env.PORTA || 8875);
const TOKEN = process.env.MODULO_PAGINA_TOKEN && fs.existsSync(process.env.MODULO_PAGINA_TOKEN) ? fs.readFileSync(process.env.MODULO_PAGINA_TOKEN, 'utf8').trim() : null;
const casa = p => p.replace(/^~/, os.homedir());
const CFG = (() => { try { return JSON.parse(fs.readFileSync(path.join(RAIZ, 'config.json'), 'utf8')); } catch { return {}; } })();
const BASE = casa(process.env.MEU_BOT_VIDEO_DADOS || '~/.local/share/meu-bot-video'), DADOS = path.join(BASE, 'fantasia');
const PROJ = path.join(DADOS, 'projetos'); fs.mkdirSync(PROJ, { recursive: true });
const ENTREGAS = path.join(casa(process.env.MEU_BOT_VIDEO_ENTREGAS || CFG.entregas || '~/Movies/meu-bot-video'), 'fantasia');
const PATH = `${os.homedir()}/.local/bin:/opt/homebrew/bin:/usr/local/bin:${process.env.PATH}`;
process.env.PATH = PATH;   // o ffmpeg, o claude e o node do foto.mjs são achados daqui em diante
const log = (...a) => console.log(new Date().toLocaleTimeString('pt-BR'), ...a);
process.on('uncaughtException', e => log('ERRO FATAL', e.stack || e.message));
process.on('unhandledRejection', e => log('ERRO PROMESSA', e?.stack || e));

// ——— opções do módulo (o app grava em MODULO_OPCOES; lidas a cada uso) ———
const OPCOES = process.env.MODULO_OPCOES || path.join(os.homedir(), '.local/share/meu-bot/modulos/video-fantasia/opcoes.json');
function opcao(k, d) { try { const v = JSON.parse(fs.readFileSync(OPCOES, 'utf8'))[k]; return v === undefined || v === '' ? d : v; } catch { return d; } }
const padroes = () => ({ formato: String(opcao('FORMATO', 'horizontal')), duracao: Number(opcao('DURACAO', DURACAO.padrao)) });
const tetoMin = () => Math.min(180, Math.max(5, Math.round(Number(opcao('TETO_RENDER', 30)) || 30)));

// ——— projetos: <dados>/fantasia/projetos/<id>/projeto.json, cena/ (onde o agente trabalha), quadros/ e os vídeos ———
const pastaDoProjeto = id => path.join(PROJ, id);
const ler = id => { try { return JSON.parse(fs.readFileSync(path.join(pastaDoProjeto(id), 'projeto.json'), 'utf8')); } catch { return null; } };
const grava = p => { fs.mkdirSync(pastaDoProjeto(p.id), { recursive: true }); p.atualizado = new Date().toISOString(); const f = path.join(pastaDoProjeto(p.id), 'projeto.json'); fs.writeFileSync(f + '.tmp', JSON.stringify(p, null, 1)); fs.renameSync(f + '.tmp', f); return p; };
const todos = () => fs.readdirSync(PROJ).map(ler).filter(Boolean).sort((a, b) => String(b.criado).localeCompare(String(a.criado)));
function novo(dados) {
  const id = `${new Date().toISOString().slice(0, 10)}-${slug(dados.pedido)}-${Math.random().toString(36).slice(2, 6)}`;
  return grava({ id, criado: new Date().toISOString(), etapa: 'na-fila', log: [], avisos: [], versao: 0, ...dados });
}
function anota(id, linha) { const p = ler(id); if (!p) return; p.log = [...(p.log || []), `${new Date().toLocaleTimeString('pt-BR')} ${linha}`].slice(-120); grava(p); log(id, linha); }
function muda(id, f) { const p = ler(id); if (!p) return null; f(p); return grava(p); }
const pastaDosQuadros = id => path.join(pastaDoProjeto(id), 'quadros');
const temCena = id => fs.existsSync(path.join(pastaDaCena(pastaDoProjeto(id)), 'cena.py'));

// ——— interromper e remover no meio ———
class Cortado extends Error { constructor() { super('interrompido'); } }
const cortes = new Map();   // id → { ac: AbortController, fim: 'parar' | 'remover' | null }
const sinalDe = id => cortes.get(id)?.ac.signal;
const cortado = id => !!sinalDe(id)?.aborted;
const vivo = id => { if (cortado(id)) throw new Cortado(); };
function parar(id) { const c = cortes.get(id); if (!c || c.fim) return false; c.fim = 'parar'; anota(id, 'interrompido por você'); c.ac.abort(); return true; }
function remover(id) { const c = cortes.get(id); if (c) { c.fim = 'remover'; c.ac.abort(); } fs.rmSync(pastaDoProjeto(id), { recursive: true, force: true }); log(id, c ? 'removido no meio: o que rodava por ele foi parado' : 'removido'); return !!c; }

// ——— a página saiu (o instalador a troca, o vigia a sobe de novo): o agente e o Blender que ela abriu saem junto ———
const agentes = new Set();
function sair() { encerrarTudo(); for (const p of agentes) { try { process.kill(-p.pid, 'SIGTERM'); } catch {} } }
process.on('exit', sair);
for (const s of ['SIGTERM', 'SIGINT', 'SIGHUP']) process.on(s, () => { sair(); process.exit(0); });

// ——— o agente: Claude Code deste computador, sem janela ———
// Devolve { texto, sessao }. Cada ferramenta que ele usa vira uma linha no andamento do projeto.
function agente(prompt, { id, cwd, ferramentas, leitura = [], sessao = null, retomar = false, minutos = 20 }) {
  return new Promise((ok, falha) => {
    const sinal = sinalDe(id); if (sinal?.aborted) return falha(new Cortado());
    const args = ['-p', '--output-format', 'stream-json', '--verbose', '--allowedTools', ferramentas, ...leitura.flatMap(d => ['--add-dir', d]), ...(sessao ? (retomar ? ['--resume', sessao] : ['--session-id', sessao]) : [])];
    // grupo próprio: matar leva junto o que o agente abriu (o Blender das fotos)
    const p = spawn('claude', args, { cwd, env: { ...process.env, PATH }, detached: true });
    const mata = () => { try { process.kill(-p.pid, 'SIGTERM'); } catch { try { p.kill('SIGTERM'); } catch {} } };
    agentes.add(p);
    let resto = '', final = null, err = '', estourou = false, ultima = 0;
    const t = setTimeout(() => { estourou = true; mata(); }, minutos * 60000);
    sinal?.addEventListener('abort', mata, { once: true });
    p.stdout.on('data', d => {
      resto += d; const linhas = resto.split('\n'); resto = linhas.pop();
      for (const l of linhas) {
        let ev; try { ev = JSON.parse(l); } catch { continue; }
        if (ev.type === 'result') final = ev;
        if (ev.type !== 'assistant') continue;
        for (const c of ev.message?.content || []) {
          let linha = null;
          if (c.type === 'tool_use') { const i = c.input || {}; linha = `· ${c.name} ${String(i.file_path || i.command || i.pattern || '').replace(cwd + '/', '').replace(AQUI + '/', '').replace(/\s+/g, ' ').slice(0, 110)}`; }
          else if (c.type === 'text' && c.text.trim() && !c.text.trim().startsWith('```')) linha = `“${c.text.trim().split('\n')[0].slice(0, 140)}”`;
          // no máximo uma linha por segundo no andamento: o projeto.json é regravado a cada uma
          if (linha && Date.now() - ultima > 1000) { ultima = Date.now(); anota(id, linha); }
        }
      }
    });
    p.stderr.on('data', d => { err = (err + d).slice(-400); });
    p.on('error', e => { clearTimeout(t); falha(new Error('não achei o comando claude neste computador: ' + e.message)); });
    p.on('close', code => {
      agentes.delete(p); clearTimeout(t); sinal?.removeEventListener('abort', mata);
      if (sinal?.aborted) return falha(new Cortado());
      if (estourou) return falha(new Error(`o agente passou de ${minutos} minutos e foi parado`));
      if (final && !final.is_error) return ok({ texto: String(final.result || ''), sessao: final.session_id || sessao });
      const motivo = final?.result ? String(final.result).slice(0, 400) : `o agente parou (código ${code}): ${err.slice(-300)}`;
      // limite de uso da conta do Claude: não é defeito da cena, e o que o agente já escreveu fica na pasta
      falha(new Error(/hit your .*limit|usage limit|rate limit/i.test(motivo) ? `o Claude deste computador chegou ao limite de uso (${motivo}). O que já foi feito ficou guardado: quando o limite voltar, clique em Continuar.` : motivo));
    });
    p.stdin.end(prompt);
  });
}
const extrairJSON = txt => { const m = txt.match(/```(?:json)?\s*([\s\S]*?)```/); return JSON.parse(m ? m[1] : txt.slice(txt.indexOf('{'), txt.lastIndexOf('}') + 1)); };
const texto = f => { try { return fs.readFileSync(f, 'utf8'); } catch { return ''; } };
/** O que o agente recebe além do pedido: o contrato e a memória de gostos da pessoa (a mesma dos outros Estúdios). */
const contexto = () => ({ contrato: contrato(), gostos: texto(path.join(BASE, 'gostos', 'GOSTOS.md')) });

// ——— a fila: um trabalho por vez (o agente e o Blender pesam) ———
let fila = Promise.resolve();
const emFila = new Set();
/** Onde o projeto fica quando nada roda por ele. */
function repouso(p) {
  if (p.aprovado && p.teste) return 'teste';       // o render foi parado: o quadro aprovado continua valendo, e os quadros já feitos também
  if (p.teste && !p.video) return 'teste';
  if (p.video) return 'pronto';
  return p.ficha && !p.resumo && !temCena(p.id) ? 'ficha' : 'parado';
}
function pedir(id, tarefa) {
  if (emFila.has(id)) return false;
  emFila.add(id); cortes.set(id, { ac: new AbortController(), fim: null });
  muda(id, x => { x.etapa = 'na-fila'; x.erro = null; x.fazendo = tarefa.tipo; });
  fila = fila.then(() => produzir(id, tarefa)).catch(e => log(id, 'ERRO na fila', e?.message)).finally(() => {
    const c = cortes.get(id); cortes.delete(id); emFila.delete(id);
    if (c?.fim === 'remover') fs.rmSync(pastaDoProjeto(id), { recursive: true, force: true });
    else if (c?.fim === 'parar') muda(id, x => { x.etapa = repouso(x); x.erro = null; });
  });
  return true;
}

const TENTATIVAS = 3;   // a cena do agente e até duas correções pedidas pela conferência

/** Uma conversa com o agente do projeto: continua a sessão dele se existir, senão abre uma nova. */
async function conversa(id, promptDaVez, promptNovo, extra) {
  const p = ler(id);
  if (p.sessao) {
    try { return await agente(promptDaVez, { id, ...extra, sessao: p.sessao, retomar: true }); }
    catch (e) { if (e instanceof Cortado || /minutos e foi parado|limite de uso/.test(e.message)) throw e; anota(id, 'a conversa anterior do agente não abriu: começando outra, com a cena que já existe'); }
  }
  return agente(promptNovo, { id, ...extra, sessao: crypto.randomUUID() });
}

/** O roteiro da cena: o agente descreve a história, o elenco, o cenário e os planos; a pessoa confirma antes de qualquer construção. */
async function fazerFicha(id, dica) {
  const p = ler(id), registro = l => { vivo(id); anota(id, l); };
  muda(id, x => { x.etapa = 'ficha-criando'; });
  registro('o agente está escrevendo o roteiro da cena; leva um ou dois minutos');
  const r = await agente(promptFicha(p, { ...contexto(), dica }), { id, cwd: pastaDoProjeto(id), ferramentas: 'Read,Glob,Grep', leitura: pastasDeLeitura(), minutos: 8 });
  vivo(id);
  let ficha; try { ficha = validaFicha(extrairJSON(r.texto), p); } catch (e) { throw new Error(`o roteiro não saiu no formato combinado (${e.message}): peça outro`); }
  muda(id, x => { x.ficha = ficha; x.titulo = ficha.titulo; x.etapa = 'ficha'; });
  registro(`roteiro pronto (${BASES[ficha.base].rotulo}): confira e confirme`);
}

/** Construir (ou ajustar) a cena, conferir e tirar a folha de teste (um quadro de cada plano). Termina esperando a pessoa. */
async function construir(id, { ajuste = null, soTeste = false } = {}) {
  let p = ler(id);
  const pasta = pastaDoProjeto(id), registro = l => { vivo(id); anota(id, l); }, cfg = acertaCfg(p), ctx = contexto();
  const cena = prepararPasta(p, pasta);
  const extra = { cwd: cena, ferramentas: FERRAMENTAS, leitura: pastasDeLeitura(), minutos: MINUTOS_DO_AGENTE };
  // a cena vai mudar: os quadros do render anterior e a aprovação deixam de valer
  if (!soTeste) { fs.rmSync(pastaDosQuadros(id), { recursive: true, force: true }); muda(id, x => { x.aprovado = false; x.teste = null; }); }

  let r = null;
  if (!soTeste) {
    muda(id, x => { x.etapa = 'criando'; if (ajuste) x.ajustes = [...(x.ajustes || []), { pedido: ajuste, em: new Date().toISOString() }]; });
    registro(ajuste ? `o agente está ajustando a cena: ${ajuste.slice(0, 80)}` : `o agente está construindo a cena no Blender (${BASES[p.ficha.base].rotulo.toLowerCase()}); costuma levar de 10 a 25 minutos`);
    r = ajuste
      ? await conversa(id, promptAjuste(p, ajuste, ctx), promptAjuste(p, ajuste, { ...ctx, conversaNova: true }), extra)
      : await agente(promptConstruir(p, ctx), { id, ...extra, sessao: crypto.randomUUID() });
  }
  for (let tentativa = 1; ; tentativa++) {
    vivo(id);
    if (r) { let resposta; try { resposta = validaResposta(extrairJSON(r.texto), p); } catch { resposta = validaResposta({}, p); } const s = r.sessao; p = muda(id, x => { Object.assign(x, resposta); x.sessao = s; }); }
    muda(id, x => { x.etapa = 'conferindo'; });
    registro('conferindo a cena: erro no Blender, planos sem buraco, quadro vazio, cena parada, boneco fora do quadro');
    const destino = path.join(pasta, 'conferencia'); fs.rmSync(destino, { recursive: true, force: true }); fs.mkdirSync(destino, { recursive: true });
    let problemas;
    try { problemas = problemasDasFotos(await rodarPalco({ cena, modo: 'foto', instantes: espalhados(6, cfg.duracao), saida: destino, prefixo: 'c', escala: 25, amostras: 8 }, { sinal: sinalDe(id) })); }
    catch (e) { vivo(id); throw e; }   // sem Blender não há o que corrigir
    vivo(id); fs.rmSync(destino, { recursive: true, force: true });
    if (!problemas.length) { registro('cena conferida'); break; }
    registro(`a conferência reprovou: ${problemas.slice(0, 3).join(' · ').slice(0, 300)}`);
    if (soTeste || tentativa >= TENTATIVAS) throw new Error(`a cena não passou na conferência${soTeste ? '' : ` em ${TENTATIVAS} tentativas`}: ${problemas.slice(0, 3).join(' · ')}`);
    muda(id, x => { x.etapa = 'criando'; });
    registro('o agente está corrigindo a cena');
    r = await conversa(id, promptCorrecao(problemas), `${promptConstruir(p, ctx)}\n\n## A cena que está na pasta foi reprovada\n${promptCorrecao(problemas)}`, extra);
  }

  // a folha de teste: um quadro do meio de cada plano, na qualidade do clipe, e quanto o clipe vai levar
  muda(id, x => { x.etapa = 'testando'; });
  const planos = lerPlanos(cena); if (!planos.length) throw new Error('a cena não declarou nenhum plano');
  const instantes = meiosDosPlanos(planos, cfg.duracao), teto = tetoMin(), n = (p.testes || 0) + 1, tmp = path.join(pasta, 'teste-tmp');
  registro(`tirando a folha de teste: um quadro de cada um dos ${planos.length} planos (${cfg.largura} × ${cfg.altura}), na qualidade do clipe`);
  const tirar = async amostras => {
    fs.rmSync(tmp, { recursive: true, force: true }); fs.mkdirSync(tmp, { recursive: true });
    // o primeiro quadro paga a abertura do Blender: ele é tirado duas vezes e só a segunda conta no tempo
    const r = await rodarPalco({ cena, modo: 'teste', instantes: [instantes[0], ...instantes], saida: tmp, prefixo: 'teste', amostras, escala: 100 }, { sinal: sinalDe(id) });
    vivo(id);
    if (r.erro || r.quadros.length < instantes.length + 1) throw new Error(r.erro || 'o Blender não gravou a folha de teste');
    const q = r.quadros.slice(1);
    return { quadros: q, segundosPorQuadro: +(q.reduce((s, x) => s + x.segundos, 0) / q.length).toFixed(2), problemas: problemasDasFotos({ quadros: q, problemas: r.problemas }) };
  };
  let t = await tirar(AMOSTRAS.padrao);
  let o = orcamento({ segundosPorQuadro: t.segundosPorQuadro, quadros: cfg.quadros, amostras: AMOSTRAS.padrao, tetoMin: teto });
  if (o.reduziu) {   // não cabe no teto: baixa as amostras e mostra à pessoa os quadros como vão sair de verdade
    registro(`o clipe levaria ${Math.round(estimativaMin(t.segundosPorQuadro, cfg.quadros))} min, acima do teto de ${teto} min: baixando a qualidade de ${AMOSTRAS.padrao} para ${o.amostras} amostras`);
    t = await tirar(o.amostras);
    o = { ...o, minutos: estimativaMin(t.segundosPorQuadro, cfg.quadros), cabe: estimativaMin(t.segundosPorQuadro, cfg.quadros) <= teto * 1.15 };
  }
  const arquivo = `teste-${n}.jpg`, deitado = cfg.largura > cfg.altura, [colunas, linhas] = gradeDaFolha(t.quadros.length, deitado), lista = path.join(tmp, 'lista.txt');
  fs.writeFileSync(lista, t.quadros.map(f => `file '${f.arquivo.replace(/'/g, "'\\''")}'\nduration 1\n`).join(''));
  const ff = spawnSync('ffmpeg', ['-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', lista, '-vf', `scale=${deitado ? 960 : 540}:-2,tile=${colunas}x${linhas}:padding=8:color=0x202020`, '-frames:v', '1', '-q:v', '2', path.join(pasta, arquivo)], { encoding: 'utf8' });
  if (ff.status !== 0) throw new Error(`não consegui montar a folha de teste: ${(ff.stderr || '').slice(-200)}`);
  fs.rmSync(tmp, { recursive: true, force: true });
  if (n > 1) fs.rmSync(path.join(pasta, `teste-${n - 1}.jpg`), { force: true });
  muda(id, x => { x.testes = n; x.teste = { arquivo, planos: planos.map((pl, i) => ({ ...pl, instante: instantes[i] })), amostras: o.amostras, segundosPorQuadro: t.segundosPorQuadro, minutos: o.minutos, teto, reduziu: o.reduziu, cabe: o.cabe, problemas: t.problemas }; x.etapa = 'teste'; });
  registro(`folha de teste pronta: o clipe deve levar cerca de ${o.minutos} min para renderizar. Aprove ou peça um ajuste`);
}

/** O render do clipe aprovado: quadros em disco (continua dos que faltam), MP4, conferência e entrega. */
async function renderDoClipe(id) {
  const p = ler(id), pasta = pastaDoProjeto(id), registro = l => { vivo(id); anota(id, l); }, cfg = acertaCfg(p);
  if (!p.teste) throw new Error('falta a folha de teste aprovada');
  const cena = prepararPasta(p, pasta), quadros = pastaDosQuadros(id);
  muda(id, x => { x.etapa = 'renderizando'; x.aprovado = true; x.andamento = { feitos: cfg.quadros - quadrosQueFaltam(quadros, cfg.quadros).length, total: cfg.quadros }; });
  registro(`renderizando ${cfg.quadros} quadros em ${cfg.largura} × ${cfg.altura} (${p.teste.amostras} amostras)`);
  let ultimo = 0;
  const pidf = path.join(pasta, 'render.pid');
  const r = await renderizar({ cena, cfg, pasta: quadros, amostras: p.teste.amostras, sinal: sinalDe(id), aoAbrir: pid => fs.writeFileSync(pidf, String(pid)), log: l => {
    registro(l); if (Date.now() - ultimo > 3000) { ultimo = Date.now(); muda(id, x => { x.andamento = { feitos: cfg.quadros - quadrosQueFaltam(quadros, cfg.quadros).length, total: cfg.quadros }; }); }
  } });
  fs.rmSync(pidf, { force: true });
  registro(`render em ${Math.round(r.segundos / 60 * 10) / 10} min; montando o vídeo`);
  const versao = (p.versao || 0) + 1, arquivo = `v${versao}.mp4`, saida = path.join(pasta, arquivo);
  montarVideo({ pasta: quadros, cfg, saida });
  vivo(id);
  const c = medir(saida), avisos = [];
  if (Math.abs(c.segundos - cfg.duracao) > 0.1) avisos.push(`o vídeo saiu com ${c.segundos} s (o pedido era ${cfg.duracao} s)`);
  if (c.largura !== cfg.largura || c.altura !== cfg.altura) avisos.push(`o vídeo saiu em ${c.largura} × ${c.altura} (o pedido era ${cfg.largura} × ${cfg.altura})`);
  const temFolha = folha(saida, path.join(pasta, 'folha.jpg'), { duracao: c.segundos, deitado: cfg.largura > cfg.altura });
  fs.mkdirSync(ENTREGAS, { recursive: true });
  const entregue = path.join(ENTREGAS, `${id}.mp4`); fs.copyFileSync(saida, entregue);
  fs.rmSync(quadros, { recursive: true, force: true });   // os PNGs pesam centenas de MB; o MP4 já está feito
  const fim = ler(id);
  muda(id, x => { x.etapa = 'pronto'; x.versao = versao; x.video = arquivo; x.folha = temFolha ? 'folha.jpg' : null; x.entregue = entregue; x.conferencia = c; x.aprovado = false; x.teste = null; x.andamento = null; x.renderSegundos = Math.round(r.segundos); x.avisos = [...avisos, ...(fim?.faltou ? [`o agente avisa: ${fim.faltou}`] : [])]; });
  registro(`pronto: ${c.segundos} s, ${c.largura} × ${c.altura}, ${c.mb} MB → ${entregue}`);
}

async function produzir(id, tarefa) {
  if (!ler(id) || cortado(id)) return;
  muda(id, x => { x.desde = new Date().toISOString(); x.andamento = null; });   // o relógio do andamento conta daqui
  try {
    if (tarefa.tipo === 'ficha') await fazerFicha(id, tarefa.dica || '');
    else if (tarefa.tipo === 'render') await renderDoClipe(id);
    else await construir(id, { ajuste: tarefa.ajuste || null, soTeste: tarefa.tipo === 'teste' });
  } catch (e) {
    if (cortado(id)) return;
    muda(id, x => { x.etapa = 'erro'; x.erro = e.message; }); anota(id, `ERRO: ${e.message}`);
  }
}
/** O próximo passo de um projeto parado ou com erro, pelo que já existe dele. */
function proximoPasso(p) {
  if (!p.ficha) return { tipo: 'ficha' };
  if (p.aprovado && p.teste) return { tipo: 'render' };
  if (temCena(p.id) && p.resumo) return { tipo: 'teste' };
  return { tipo: 'construir' };
}

// ——— baixar e salvar numa pasta escolhida ———
const ULTIMA_PASTA = path.join(DADOS, 'pasta-de-salvar.txt');
const ultimaPasta = () => { const f = texto(ULTIMA_PASTA).trim(); return f && fs.existsSync(f) ? f : path.join(os.homedir(), 'Downloads'); };
/** Abre a janela de escolher pasta do sistema (macOS: a do Finder; Linux: zenity). Devolve o caminho, ou null se a pessoa cancelou. */
function escolherPasta(titulo) {
  return new Promise((ok, falha) => {
    const de = ultimaPasta();
    const [cmd, args] = process.platform === 'darwin'
      ? ['osascript', ['-e', 'on run argv', '-e', 'activate', '-e', 'set onde to POSIX file (item 2 of argv)', '-e', 'try', '-e', 'set p to choose folder with prompt (item 1 of argv) default location onde', '-e', 'on error number -1700', '-e', 'set p to choose folder with prompt (item 1 of argv)', '-e', 'end try', '-e', 'POSIX path of p', '-e', 'end run', titulo, de]]
      : ['zenity', ['--file-selection', '--directory', `--title=${titulo}`, `--filename=${de}/`]];
    const p = spawn(cmd, args); let out = '', err = '';
    p.stdout.on('data', d => out += d); p.stderr.on('data', d => err += d);
    p.on('error', () => falha(new Error('este computador não tem a janela de escolher pasta: use Baixar')));
    p.on('close', c => { if (c === 0 && out.trim()) return ok(out.trim().replace(/\/$/, '') || '/'); if (process.platform === 'darwin' ? /-128/.test(err) : c === 1) return ok(null);   /* a pessoa cancelou */ falha(new Error(`não consegui abrir a janela de escolher pasta: ${err.trim().slice(0, 200)}`)); });
  });
}
let escolhendo = false;

// ——— estado para a página ———
const temComando = c => spawnSync('sh', ['-c', `command -v ${c}`], { env: { ...process.env, PATH } }).status === 0;
let ferramentasVistas = null;
function ferramentas() {
  // muda pouco: olha de novo a cada 30 s
  if (!ferramentasVistas || Date.now() - ferramentasVistas.em > 30000) { const b = blenderDaqui(); ferramentasVistas = { em: Date.now(), blender: { tem: !!b.caminho, versao: b.versao ? b.versao.join('.') : null, serve: b.serve }, ffmpeg: temComando('ffmpeg'), claude: temComando('claude') }; }
  return ferramentasVistas;
}
function estado() {
  const f = ferramentas();
  return {
    bases: Object.fromEntries(Object.entries(BASES).map(([k, r]) => [k, { rotulo: r.rotulo, serve: r.serve }])), rotulosDaFicha: ROTULOS_DA_FICHA,
    formatos: Object.fromEntries(Object.entries(FORMATOS).map(([k, x]) => [k, x.rotulo])), duracao: DURACAO, padroes: padroes(), teto: tetoMin(),
    blender: f.blender, ffmpeg: f.ffmpeg, claude: f.claude, entregas: ENTREGAS,
    projetos: todos().map(({ log: l, sessao, ...p }) => ({ ...p, log: (l || []).slice(-8), temCena: temCena(p.id) })),
  };
}

// ——— HTTP ———
const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.mp4': 'video/mp4', '.jpg': 'image/jpeg', '.png': 'image/png', '.json': 'application/json', '.svg': 'image/svg+xml' };
const json = (res, s, o) => { res.writeHead(s, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }); res.end(JSON.stringify(o)); };
const corpo = req => new Promise(ok => { let b = ''; req.on('data', d => { b += d; if (b.length > 2e6) req.destroy(); }); req.on('end', () => { try { ok(b ? JSON.parse(b) : {}); } catch { ok({}); } }); });
function arquivo(req, res, f) {
  if (!fs.existsSync(f)) return json(res, 404, { erro: 'não existe' });
  const tam = fs.statSync(f).size, tipo = TIPOS[path.extname(f)] || 'application/octet-stream', m = /bytes=(\d*)-(\d*)/.exec(req.headers.range || '');
  if (m) { const ini = m[1] ? +m[1] : 0, fim = m[2] ? Math.min(+m[2], tam - 1) : tam - 1; res.writeHead(206, { 'content-type': tipo, 'content-range': `bytes ${ini}-${fim}/${tam}`, 'accept-ranges': 'bytes', 'content-length': fim - ini + 1 }); return fs.createReadStream(f, { start: ini, end: fim }).pipe(res); }
  res.writeHead(200, { 'content-type': tipo, 'content-length': tam, 'accept-ranges': 'bytes', 'cache-control': 'no-store' }); fs.createReadStream(f).pipe(res);
}
const idOk = id => /^[\w-]{5,90}$/.test(id) && fs.existsSync(path.join(pastaDoProjeto(id), 'projeto.json'));

http.createServer(async (req, res) => {
  const u = new URL(req.url, 'http://x'), rota = u.pathname;
  if (TOKEN) {
    const cookie = /(?:^|;\s*)mbf=([^;]+)/.exec(req.headers.cookie || '')?.[1];
    if (u.searchParams.get('token') === TOKEN) res.setHeader('set-cookie', `mbf=${TOKEN}; HttpOnly; SameSite=Strict; Path=/`);
    else if (cookie !== TOKEN && (req.headers.authorization || '') !== `Bearer ${TOKEN}`) return json(res, 403, { erro: 'sem token' });
  }
  try {
    if (rota === '/api/saude') return json(res, 200, { ok: true });
    if (rota === '/api/estado') return json(res, 200, estado());
    if (rota === '/api/projeto/novo' && req.method === 'POST') {
      let dados; try { dados = validaPedido(await corpo(req), padroes()); } catch (e) { return json(res, 400, { erro: e.message }); }
      const p = novo({ ...dados, titulo: dados.pedido.slice(0, 60) });
      pedir(p.id, { tipo: 'ficha' }); return json(res, 201, p);
    }
    const m = /^\/api\/projeto\/([\w-]+)(?:\/(ficha|outra-ficha|aprovar|ajustar|continuar|refazer|parar|salvar))?$/.exec(rota);
    if (m && idOk(m[1])) {
      const id = m[1];
      if (!m[2] && req.method === 'GET') { const { sessao, ...p } = ler(id); return json(res, 200, p); }
      if (!m[2] && req.method === 'DELETE') return json(res, 200, { ok: true, parado: remover(id) });
      if (req.method !== 'POST') return json(res, 405, { erro: 'método' });
      if (m[2] === 'parar') return json(res, 200, { ok: true, parado: parar(id) });
      if (m[2] === 'salvar') {   // copia o vídeo (ou a folha de quadros) para uma pasta que a pessoa escolhe na janela do sistema
        const p = ler(id), oQue = (await corpo(req)).oQue === 'folha' ? 'folha' : 'video', origem = path.join(pastaDoProjeto(id), oQue === 'folha' ? (p.folha || '') : (p.video || ''));
        if (!(oQue === 'folha' ? p.folha : p.video) || !fs.existsSync(origem)) return json(res, 400, { erro: 'este vídeo ainda não está pronto' });
        if (escolhendo) return json(res, 409, { erro: 'a janela de escolher pasta já está aberta' });
        escolhendo = true; let pasta;
        try { pasta = await escolherPasta(oQue === 'folha' ? 'Salvar a imagem dos quadros em…' : 'Salvar o vídeo em…'); } catch (e) { return json(res, 500, { erro: e.message }); } finally { escolhendo = false; }
        if (!pasta) return json(res, 200, { ok: false, cancelado: true });
        const destino = caminhoLivre(pasta, nomeParaSalvar(p, oQue));
        try { fs.copyFileSync(origem, destino); } catch (e) { return json(res, 500, { erro: `não consegui gravar em ${pasta}: ${e.message}` }); }
        try { fs.writeFileSync(ULTIMA_PASTA, pasta); } catch {}
        log(id, `salvo em ${destino}`); return json(res, 200, { ok: true, salvo: destino });
      }
      if (emFila.has(id)) return json(res, 409, { erro: 'esta cena já está na fila ou em produção' });
      const p = ler(id), b = await corpo(req);
      if (m[2] === 'ficha') {   // a pessoa confirma o roteiro (como veio, ou editado): só agora o agente constrói
        if (!p.ficha) return json(res, 400, { erro: 'o roteiro desta cena ainda não foi escrito' });
        let ficha; try { ficha = validaFicha({ ...p.ficha, ...(b.ficha && typeof b.ficha === 'object' ? b.ficha : {}) }, p); } catch (e) { return json(res, 400, { erro: e.message }); }
        // ficha nova, cena nova: o que havia da ficha anterior sai
        fs.rmSync(pastaDaCena(pastaDoProjeto(id)), { recursive: true, force: true });
        muda(id, x => { x.ficha = ficha; x.titulo = ficha.titulo; x.sessao = null; x.resumo = ''; x.cenas = []; });
        pedir(id, { tipo: 'construir' }); return json(res, 202, { ok: true });
      }
      if (m[2] === 'outra-ficha') { pedir(id, { tipo: 'ficha', dica: String(b.dica || '').trim().slice(0, 1000) }); return json(res, 202, { ok: true }); }
      if (m[2] === 'aprovar') {
        if (!p.teste || !temCena(id)) return json(res, 400, { erro: 'ainda não há folha de teste para aprovar' });
        pedir(id, { tipo: 'render' }); return json(res, 202, { ok: true });
      }
      if (m[2] === 'ajustar') {
        const pedido = String(b.pedido || '').trim().slice(0, 2000);
        if (pedido.length < 4) return json(res, 400, { erro: 'diga o que mudar na cena' });
        if (!p.ficha || !temCena(id)) return json(res, 400, { erro: 'ainda não há cena para ajustar' });
        pedir(id, { tipo: 'ajuste', ajuste: pedido }); return json(res, 202, { ok: true });
      }
      if (m[2] === 'continuar') { pedir(id, proximoPasso(p)); return json(res, 202, { ok: true }); }
      if (m[2] === 'refazer') {   // volta à ficha: o agente propõe outra, do zero, para o mesmo pedido
        fs.rmSync(pastaDaCena(pastaDoProjeto(id)), { recursive: true, force: true }); fs.rmSync(pastaDosQuadros(id), { recursive: true, force: true });
        muda(id, x => { x.sessao = null; x.ficha = null; x.teste = null; x.aprovado = false; x.resumo = ''; x.cenas = []; });
        pedir(id, { tipo: 'ficha' }); return json(res, 202, { ok: true });
      }
    }
    const a = /^\/projetos\/([\w-]+)\/(v\d{1,3}\.mp4|folha\.jpg|teste-\d{1,4}\.jpg)$/.exec(rota);
    if (a && idOk(a[1])) {
      // ?baixar=1: o navegador salva com um nome legível em vez de abrir
      if (u.searchParams.has('baixar') && !a[2].startsWith('teste')) { const p = ler(a[1]), v = /^v(\d+)\.mp4$/.exec(a[2]); res.setHeader('content-disposition', `attachment; filename="${nomeParaSalvar(p, v ? 'video' : 'folha', v ? Number(v[1]) : undefined)}"`); }
      return arquivo(req, res, path.join(pastaDoProjeto(a[1]), a[2]));
    }
    const f = path.join(UI, rota === '/' ? 'index.html' : path.normalize(rota).replace(/^\/+/, ''));
    if (f.startsWith(UI + path.sep) && fs.existsSync(f) && fs.statSync(f).isFile()) return arquivo(req, res, f);
    return json(res, 404, { erro: 'não existe' });
  } catch (e) { log('ERRO', rota, e.message); return json(res, 500, { erro: e.message }); }
}).listen(PORTA, '127.0.0.1', () => log(`Estúdio de fantasia do meu-bot-video em http://127.0.0.1:${PORTA}`));

// O Estúdio reiniciou no meio: o render aprovado continua sozinho, dos quadros que já estão no disco;
// o resto volta a um estado de onde se continua com um clique.
for (const p of todos().reverse()) {
  // a página pode ter sido morta sem aviso: o Blender que ela deixou renderizando sai antes de outro começar
  const pidf = path.join(pastaDoProjeto(p.id), 'render.pid');
  if (fs.existsSync(pidf)) { if (encerrarSobra(texto(pidf).trim(), pastaDaCena(pastaDoProjeto(p.id)))) log(p.id, 'encerrado o Blender que sobrou da página anterior'); fs.rmSync(pidf, { force: true }); }
  if (p.etapa === 'renderizando' && p.aprovado && p.teste && temCena(p.id)) { anota(p.id, 'o Estúdio reiniciou no meio do render: continuando dos quadros que já estavam prontos'); pedir(p.id, { tipo: 'render' }); }
  else if (['na-fila', 'ficha-criando', 'criando', 'conferindo', 'testando', 'renderizando'].includes(p.etapa)) muda(p.id, x => { x.etapa = 'erro'; x.erro = 'o Estúdio reiniciou no meio do trabalho: clique em Continuar'; });
}
