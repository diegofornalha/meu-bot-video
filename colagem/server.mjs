// Estúdio de colagem do meu-bot-video: a "pagina" do módulo video-colagem (contrato do modulos.json do meu-bot).
// Uma história real contada num mapa gravado em papel, com recortes, tinta amarela e letras de recorte que caem nas
// palavras da narração. Tudo desenhado por código (Python); nasce da narração. O caminho tem três paradas em que a
// pessoa decide: o ROTEIRO (fatos e fontes), a NARRAÇÃO (ouvir a voz) e a FOLHA DE TESTE (antes do render).
//   pedido → roteiro → narração e tempo de cada palavra → construção (o agente escreve cena.py olhando fotos)
//   → conferência → folha de teste → render → MP4 com voz e efeitos
// Só em 127.0.0.1. Com MODULO_PAGINA_TOKEN (arquivo com o token), recusa pedido sem ?token= ou o cookie.
//   node colagem/server.mjs  →  http://127.0.0.1:8881
import http from 'node:http'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import crypto from 'node:crypto';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { FORMATOS, MINUTOS, FERRAMENTAS, PROIBIDAS, pastasDeLeitura, validaPedido, validaRoteiro, avisosDoRoteiro, estimativa, falasDe, validaResposta, prepararPasta, pastaDaCena, promptRoteiro, promptRoteiroDoAudio, promptConstruir, promptAjuste, promptCorrecao, contrato } from './roteiro.mjs';
import * as py from './python.mjs';
import * as fontes from './fontes.mjs';
import { slug, nomeParaSalvar, caminhoLivre } from './salvar.mjs';

const AQUI = path.dirname(fileURLToPath(import.meta.url)), RAIZ = path.resolve(AQUI, '..'), UI = path.join(AQUI, 'ui');
const PORTA = Number(process.env.PORTA || 8881);
const TOKEN = process.env.MODULO_PAGINA_TOKEN && fs.existsSync(process.env.MODULO_PAGINA_TOKEN) ? fs.readFileSync(process.env.MODULO_PAGINA_TOKEN, 'utf8').trim() : null;
const casa = p => p.replace(/^~/, os.homedir());
const CFG = (() => { try { return JSON.parse(fs.readFileSync(path.join(RAIZ, 'config.json'), 'utf8')); } catch { return {}; } })();
const BASE = casa(process.env.MEU_BOT_VIDEO_DADOS || '~/.local/share/meu-bot-video'), DADOS = path.join(BASE, 'colagem');
const PROJ = path.join(DADOS, 'projetos'); fs.mkdirSync(PROJ, { recursive: true });
const ENTREGAS = path.join(casa(process.env.MEU_BOT_VIDEO_ENTREGAS || CFG.entregas || '~/Movies/meu-bot-video'), 'colagem');
const PATH = `${os.homedir()}/.local/bin:/opt/homebrew/bin:/usr/local/bin:${process.env.PATH}`;
process.env.PATH = PATH;   // o ffmpeg, o claude e o node do foto.mjs são achados daqui em diante
const log = (...a) => console.log(new Date().toLocaleTimeString('pt-BR'), ...a);
process.on('uncaughtException', e => log('ERRO FATAL', e.stack || e.message));
process.on('unhandledRejection', e => log('ERRO PROMESSA', e?.stack || e));

// ——— opções do módulo (o app grava em MODULO_OPCOES; lidas a cada uso) ———
const OPCOES = process.env.MODULO_OPCOES || path.join(os.homedir(), '.local/share/meu-bot/modulos/video-colagem/opcoes.json');
function opcao(k, d) { try { const v = JSON.parse(fs.readFileSync(OPCOES, 'utf8'))[k]; return v === undefined || v === '' ? d : v; } catch { return d; } }
const padroes = () => ({ formato: String(opcao('FORMATO', 'horizontal')), voz: String(opcao('VOZ', py.VOZES[0].id)), velocidade: Number(opcao('VELOCIDADE', py.VELOCIDADE.padrao)) });
const processos = () => { const n = Math.round(Number(opcao('PROCESSOS', 0)) || 0); return n >= 1 && n <= 6 ? n : 0; };   // 0 = metade dos núcleos

// ——— projetos: <dados>/colagem/projetos/<id>/projeto.json, voz.mp3, cena/ (onde o agente trabalha) e os vídeos ———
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
const noProjeto = (id, ...r) => path.join(pastaDoProjeto(id), ...r);
const cenaDe = id => pastaDaCena(pastaDoProjeto(id));
const temCena = id => fs.existsSync(path.join(cenaDe(id), 'cena.py'));
const temTempos = id => fs.existsSync(path.join(cenaDe(id), 'timing.json'));
const temVoz = id => fs.existsSync(noProjeto(id, 'voz.mp3'));
const lerJSON = f => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return null; } };

// ——— interromper e remover no meio ———
class Cortado extends Error { constructor() { super('interrompido'); } }
const cortes = new Map();   // id → { ac: AbortController, fim: 'parar' | 'remover' | null }
const sinalDe = id => cortes.get(id)?.ac.signal;
const cortado = id => !!sinalDe(id)?.aborted;
const vivo = id => { if (cortado(id)) throw new Cortado(); };
function parar(id) { const c = cortes.get(id); if (!c || c.fim) return false; c.fim = 'parar'; anota(id, 'interrompido por você'); c.ac.abort(); return true; }
function remover(id) { const c = cortes.get(id); if (c) { c.fim = 'remover'; c.ac.abort(); } fs.rmSync(pastaDoProjeto(id), { recursive: true, force: true }); log(id, c ? 'removido no meio: o que rodava por ele foi parado' : 'removido'); return !!c; }

// ——— a página saiu (o instalador a troca, o vigia a sobe de novo): o agente e o Python que ela abriu saem junto ———
const agentes = new Set();
function sair() { py.encerrarTudo(); for (const p of agentes) { try { process.kill(-p.pid, 'SIGTERM'); } catch {} } }
process.on('exit', sair);
for (const s of ['SIGTERM', 'SIGINT', 'SIGHUP']) process.on(s, () => { sair(); process.exit(0); });

// ——— o agente: Claude Code deste computador, sem janela ———
// Devolve { texto, sessao }. Cada ferramenta que ele usa vira uma linha no andamento do projeto.
function agente(prompt, { id, cwd, ferramentas, proibidas = '', leitura = [], sessao = null, retomar = false, minutos = 20 }) {
  return new Promise((ok, falha) => {
    const sinal = sinalDe(id); if (sinal?.aborted) return falha(new Cortado());
    const args = ['-p', '--output-format', 'stream-json', '--verbose', '--allowedTools', ferramentas, ...(proibidas ? ['--disallowedTools', proibidas] : []), ...leitura.flatMap(d => ['--add-dir', d]), ...(sessao ? (retomar ? ['--resume', sessao] : ['--session-id', sessao]) : [])];
    // grupo próprio: matar leva junto o que o agente abriu (o Python das fotos)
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
          if (c.type === 'tool_use') { const i = c.input || {}; linha = `· ${c.name} ${String(i.file_path || i.command || i.pattern || i.query || i.url || '').replace(cwd + '/', '').replace(AQUI + '/', '').replace(/\s+/g, ' ').slice(0, 110)}`; }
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

// ——— a fila: um trabalho por vez (o agente e o render pesam) ———
let fila = Promise.resolve();
const emFila = new Set();
/** Onde o projeto fica quando nada roda por ele. */
function repouso(p) {
  if (p.teste) return 'teste';
  if (p.video) return 'pronto';
  if (p.roteiro && !p.roteiroOk) return 'roteiro';
  if (p.roteiroOk && p.narracao === 'local' && temVoz(p.id) && temTempos(p.id) && !p.narracaoOk) return 'narracao';
  if (p.narracao === 'enviada' && !temVoz(p.id)) return 'esperando-audio';
  return 'parado';
}
/** O próximo passo de um projeto parado ou com erro, pelo que já existe dele; null quando a vez é da pessoa. */
function proximoPasso(p) {
  if (p.narracao === 'enviada' && !temVoz(p.id)) return null;
  if (!p.roteiro) return { tipo: 'roteiro' };
  if (!p.roteiroOk) return null;
  if (!temVoz(p.id) || !temTempos(p.id)) return { tipo: 'narrar' };
  if (p.narracao === 'local' && !p.narracaoOk) return null;
  if (p.aprovado && p.teste) return { tipo: 'render' };
  if (temCena(p.id) && p.resumo) return { tipo: 'teste' };
  return { tipo: 'construir' };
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
/** O ffmpeg, com o erro em português. */
function ffmpeg(args, oQue) { const r = spawnSync('ffmpeg', ['-v', 'error', '-y', ...args], { encoding: 'utf8' }); if (r.status !== 0) throw new Error(`${oQue}: ${(r.stderr || 'o ffmpeg falhou').trim().slice(-300)}`); }
function medir(arq) {
  const r = spawnSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration,size:stream=codec_type,width,height', '-of', 'json', arq], { encoding: 'utf8' });
  const j = (() => { try { return JSON.parse(r.stdout); } catch { return {}; } })(), v = (j.streams || []).find(s => s.codec_type === 'video') || {};
  return { segundos: Math.round(Number(j.format?.duration || 0) * 100) / 100, largura: v.width || 0, altura: v.height || 0, som: (j.streams || []).some(s => s.codec_type === 'audio'), mb: Math.round(Number(j.format?.size || 0) / 1e5) / 10 };
}

/** O roteiro: o agente pesquisa e escreve (ou divide a narração enviada); a pessoa confirma antes de qualquer construção. */
async function fazerRoteiro(id, dica) {
  let p = ler(id); const registro = l => { vivo(id); anota(id, l); }, ctx = { ...contexto(), dica };
  let prompt;
  if (p.narracao === 'enviada') {
    if (!temVoz(id)) throw new Error('falta o áudio da narração: envie o arquivo');
    const ouvido = noProjeto(id, 'ouvido.json');
    if (!fs.existsSync(ouvido)) {
      muda(id, x => { x.etapa = 'ouvindo'; });
      const enviados = noProjeto(id, 'tempos-enviados.json');
      if (fs.existsSync(enviados)) {   // a pessoa mandou o tempo de cada palavra: a transcrição é o que está lá
        const t = lerJSON(enviados), ps = (t?.timestamps || []).map(w => ({ p: String(w.word), t: Number(w.start), fim: Number(w.end) })).filter(w => w.p && Number.isFinite(w.t) && Number.isFinite(w.fim));
        if (ps.length < 5) throw new Error('o arquivo de tempos não está no formato {"timestamps": [{"word", "start", "end"}]}: envie outro ou siga só com o áudio');
        fs.writeFileSync(ouvido, JSON.stringify({ texto: ps.map(w => w.p).join(' '), palavras: ps, duracao: ps[ps.length - 1].fim }));
        registro(`usando o tempo de cada palavra que você enviou (${ps.length} palavras)`);
      } else {
        registro('ouvindo a narração enviada (reconhecimento de fala neste computador)');
        const r = await py.ouvir(noProjeto(id, 'voz.mp3'), ouvido, { cfg: CFG, sinal: sinalDe(id) });
        registro(`narração ouvida: ${r.palavras} palavras`);
      }
    }
    prompt = promptRoteiroDoAudio(p, lerJSON(ouvido)?.texto || '', ctx);
  } else prompt = promptRoteiro(p, ctx);
  muda(id, x => { x.etapa = 'roteiro-criando'; });
  registro('o agente está pesquisando e escrevendo o roteiro; costuma levar de 3 a 8 minutos');
  const r = await agente(prompt, { id, cwd: pastaDoProjeto(id), ferramentas: FERRAMENTAS.roteiro, proibidas: PROIBIDAS.roteiro, leitura: pastasDeLeitura(), minutos: MINUTOS.roteiro });
  vivo(id);
  let roteiro; try { roteiro = validaRoteiro(extrairJSON(r.texto), p); } catch (e) { throw new Error(`o roteiro não saiu no formato combinado (${e.message}): peça outro`); }
  muda(id, x => { x.roteiro = roteiro; x.roteiroOk = false; x.titulo = roteiro.titulo; x.etapa = 'roteiro'; });
  registro(`roteiro pronto (${roteiro.batidas.length} batidas, ${roteiro.fontes.length} fontes): confira os fatos e confirme`);
}

/** A narração (voz local) e o tempo de cada palavra. Com áudio enviado, só o tempo de cada palavra, e a construção segue. */
async function narrar(id) {
  const p = ler(id), registro = l => { vivo(id); anota(id, l); }, pasta = pastaDoProjeto(id);
  const cena = prepararPasta(p, pasta), falas = path.join(pasta, 'falas.json'), audio = path.join(pasta, 'voz.mp3');
  fs.writeFileSync(falas, JSON.stringify(falasDe(p.roteiro)));
  muda(id, x => { x.etapa = 'narrando'; });
  let trechos = null, tempos = null;
  if (p.narracao === 'local') {
    if (!py.vozPronta(CFG)) throw new Error('a voz local ainda não foi preparada neste computador: abra o Estúdio de vídeo (Vídeo cartoon), etapa Áudio, e use "Preparar a voz local". Ou crie o vídeo enviando o seu áudio.');
    registro(`narrando com a voz ${py.VOZES.find(v => v.id === p.voz)?.nome || p.voz}, velocidade ${String(p.velocidade).replace('.', ',')}`);
    await py.narrar(falas, audio, { cfg: CFG, voz: p.voz, velocidade: p.velocidade, sinal: sinalDe(id) });
    trechos = audio + '.trechos.json';
  } else tempos = fs.existsSync(path.join(pasta, 'ouvido.json')) ? path.join(pasta, 'ouvido.json') : null;
  vivo(id); registro('marcando o tempo de cada palavra');
  const r = await py.alinhar(audio, falas, path.join(cena, 'timing.json'), { cfg: CFG, tempos, trechos, sinal: sinalDe(id) });
  vivo(id);
  const avisos = r.casadas < 70 ? [`só ${r.casadas}% das palavras do roteiro foram reconhecidas na narração: os tempos podem estar imprecisos`] : [];
  muda(id, x => { x.voz_segundos = r.duracao; x.casadas = r.casadas; x.avisos = avisos; });
  registro(`narração de ${String(r.duracao).replace('.', ',')} s, ${r.casadas}% das palavras reconhecidas`);
  if (p.narracao === 'local') { muda(id, x => { x.etapa = 'narracao'; }); registro('ouça a narração e aprove, ou mude a voz, a velocidade ou o roteiro'); return; }
  await construir(id);
}

/** Construir (ou ajustar) a cena, conferir e montar a folha de teste. Termina esperando a pessoa. */
async function construir(id, { ajuste = null, soTeste = false } = {}) {
  let p = ler(id);
  const pasta = pastaDoProjeto(id), registro = l => { vivo(id); anota(id, l); }, ctx = contexto(), cfg = { largura: p.largura, altura: p.altura };
  if (!temTempos(id)) throw new Error('falta a narração: volte ao roteiro e confirme');
  const cena = prepararPasta(p, pasta), o = { pasta: cena, cfg, sinal: sinalDe(id) };
  const extra = { cwd: cena, ferramentas: FERRAMENTAS.cena, leitura: pastasDeLeitura(), minutos: MINUTOS.construir };
  if (fontes.faltando().length) { muda(id, x => { x.etapa = 'preparando'; }); await fontes.prepararTudo({ log: registro }); vivo(id); }
  if (!soTeste) muda(id, x => { x.aprovado = false; x.teste = null; });   // a cena vai mudar: a aprovação deixa de valer

  let r = null;
  if (!soTeste) {
    muda(id, x => { x.etapa = 'criando'; if (ajuste) x.ajustes = [...(x.ajustes || []), { pedido: ajuste, em: new Date().toISOString() }]; });
    registro(ajuste ? `o agente está ajustando a cena: ${ajuste.slice(0, 80)}` : 'o agente está construindo a cena (mapa, câmera, peças e os elementos de cada batida); costuma levar de 10 a 25 minutos');
    r = ajuste
      ? await conversa(id, promptAjuste(p, ajuste, ctx), promptAjuste(p, ajuste, { ...ctx, conversaNova: true }), extra)
      : await agente(promptConstruir(p, ctx), { id, ...extra, sessao: crypto.randomUUID() });
  }
  let c;
  for (let tentativa = 1; ; tentativa++) {
    vivo(id);
    if (r) { let resposta; try { resposta = validaResposta(extrairJSON(r.texto), p); } catch { resposta = validaResposta({}, p); } const s = r.sessao; p = muda(id, x => { Object.assign(x, resposta); x.sessao = s; }); }
    muda(id, x => { x.etapa = 'conferindo'; });
    registro('conferindo a cena: erro de código, palavra que não está na narração, texto fora do quadro, trecho parado, mapa acabando no quadro');
    if (!temCena(id)) c = { problemas: ['o agente não escreveu a cena.py'], avisos: [], batidas: [] };
    else { try { c = await py.conferir(o); } catch (e) { vivo(id); throw e; } }
    vivo(id);
    if (!c.problemas.length) { registro(`cena conferida: ${c.elementos} elementos, ${String(c.duracao).replace('.', ',')} s`); break; }
    registro(`a conferência reprovou: ${c.problemas.slice(0, 3).join(' · ').slice(0, 300)}`);
    if (soTeste || tentativa >= TENTATIVAS) throw new Error(`a cena não passou na conferência${soTeste ? '' : ` em ${TENTATIVAS} tentativas`}: ${c.problemas.slice(0, 3).join(' · ')}`);
    muda(id, x => { x.etapa = 'criando'; });
    registro('o agente está corrigindo a cena');
    r = await conversa(id, promptCorrecao(c.problemas), `${promptConstruir(p, ctx)}\n\n## A cena que está na pasta foi reprovada\n${promptCorrecao(c.problemas)}`, extra);
  }

  // a folha de teste: 12 quadros espalhados, com a tabela das batidas (o que cai em qual palavra)
  muda(id, x => { x.etapa = 'testando'; });
  registro('montando a folha de teste (12 quadros do vídeo)');
  const n = (p.testes || 0) + 1, arquivo = `teste-${n}.jpg`, deitado = p.largura >= p.altura;
  await py.folha(py.espalhados(12, 0, c.quadros), path.join(pasta, arquivo), { ...o, colunas: deitado ? 4 : 6, largura: deitado ? 640 : 360 });
  vivo(id);
  if (n > 1) fs.rmSync(path.join(pasta, `teste-${n - 1}.jpg`), { force: true });
  muda(id, x => { x.testes = n; x.teste = { arquivo, duracao: c.duracao, quadros: c.quadros, elementos: c.elementos, batidas: c.batidas, avisos: c.avisos, minutos: Math.max(1, Math.round(c.duracao / 60 * 1.2)) }; x.etapa = 'teste'; });
  registro(`folha de teste pronta: o vídeo tem ${String(c.duracao).replace('.', ',')} s. Aprove ou peça um ajuste`);
}

/** O render do vídeo aprovado: quadros, voz e efeitos num MP4, conferência e entrega. */
async function renderDoVideo(id) {
  const p = ler(id), pasta = pastaDoProjeto(id), registro = l => { vivo(id); anota(id, l); };
  if (!p.teste) throw new Error('falta a folha de teste aprovada');
  const cena = prepararPasta(p, pasta), total = p.teste.quadros;
  muda(id, x => { x.etapa = 'renderizando'; x.aprovado = true; x.andamento = { feitos: 0, total }; });
  registro(`renderizando ${total} quadros em ${p.largura} × ${p.altura}`);
  const versao = (p.versao || 0) + 1, arquivo = `v${versao}.mp4`, saida = path.join(pasta, arquivo), t0 = Date.now();
  let ultimo = 0;
  await py.render(saida, path.join(pasta, 'voz.mp3'), { pasta: cena, cfg: { largura: p.largura, altura: p.altura }, sinal: sinalDe(id), processos: processos(), aoAndar: (feitos, tudo) => {
    if (Date.now() - ultimo > 3000) { ultimo = Date.now(); muda(id, x => { x.andamento = { feitos, total: tudo }; }); }
  } });
  vivo(id);
  const segundos = Math.round((Date.now() - t0) / 1000), c = medir(saida), avisos = [];
  if (Math.abs(c.segundos - p.teste.duracao) > 0.3) avisos.push(`o vídeo saiu com ${c.segundos} s (a folha de teste dizia ${p.teste.duracao} s)`);
  if (c.largura !== p.largura || c.altura !== p.altura) avisos.push(`o vídeo saiu em ${c.largura} × ${c.altura} (o pedido era ${p.largura} × ${p.altura})`);
  if (!c.som) avisos.push('o vídeo saiu sem som');
  // a folha do vídeo pronto: 12 quadros tirados do próprio MP4
  let temFolha = true; const deitado = p.largura >= p.altura;
  try { ffmpeg(['-i', saida, '-vf', `fps=12/${Math.max(1, c.segundos)},scale=${deitado ? 640 : 360}:-2,tile=${deitado ? '4x3' : '6x2'}`, '-frames:v', '1', '-q:v', '4', path.join(pasta, 'folha.jpg')], 'a folha do vídeo'); } catch { temFolha = false; }
  fs.mkdirSync(ENTREGAS, { recursive: true });
  const entregue = path.join(ENTREGAS, `${id}.mp4`); fs.copyFileSync(saida, entregue);
  const fim = ler(id);
  muda(id, x => { x.etapa = 'pronto'; x.versao = versao; x.video = arquivo; x.folha = temFolha ? 'folha.jpg' : null; x.entregue = entregue; x.conferencia = c; x.aprovado = false; x.teste = null; x.andamento = null; x.renderSegundos = segundos; x.avisos = [...avisos, ...(fim?.faltou ? [`o agente avisa: ${fim.faltou}`] : [])]; });
  registro(`pronto: ${c.segundos} s, ${c.largura} × ${c.altura}, ${c.mb} MB, com voz e efeitos → ${entregue}`);
}

async function produzir(id, tarefa) {
  if (!ler(id) || cortado(id)) return;
  muda(id, x => { x.desde = new Date().toISOString(); x.andamento = null; });   // o relógio do andamento conta daqui
  try {
    if (tarefa.tipo === 'roteiro') await fazerRoteiro(id, tarefa.dica || '');
    else if (tarefa.tipo === 'narrar') await narrar(id);
    else if (tarefa.tipo === 'render') await renderDoVideo(id);
    else await construir(id, { ajuste: tarefa.ajuste || null, soTeste: tarefa.tipo === 'teste' });
  } catch (e) {
    if (cortado(id)) return;
    muda(id, x => { x.etapa = 'erro'; x.erro = e.message; }); anota(id, `ERRO: ${e.message}`);
  }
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
  if (!ferramentasVistas || Date.now() - ferramentasVistas.em > 30000) ferramentasVistas = { em: Date.now(), ffmpeg: temComando('ffmpeg'), claude: temComando('claude'), python: !!fontes.acharPython(), voz: py.vozPronta(CFG), fontes: fontes.estado() };
  return ferramentasVistas;
}
function estado() {
  const f = ferramentas();
  return {
    formatos: Object.fromEntries(Object.entries(FORMATOS).map(([k, x]) => [k, x.rotulo])), vozes: py.VOZES, velocidade: py.VELOCIDADE, padroes: padroes(),
    ffmpeg: f.ffmpeg, claude: f.claude, python: f.python, voz: f.voz, fontes: f.fontes, entregas: ENTREGAS,
    projetos: todos().map(({ log: l, sessao, ...p }) => ({ ...p, log: (l || []).slice(-8), temCena: temCena(p.id), temVoz: temVoz(p.id),
      estimativa: p.roteiro ? estimativa(p.roteiro.batidas, p.velocidade) : null, avisosDoRoteiro: p.roteiro ? avisosDoRoteiro(p.roteiro, p.velocidade, { enviada: p.narracao === 'enviada' }) : [] })),
  };
}

// ——— HTTP ———
const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.mp4': 'video/mp4', '.mp3': 'audio/mpeg', '.jpg': 'image/jpeg', '.png': 'image/png', '.json': 'application/json', '.svg': 'image/svg+xml' };
const json = (res, s, o) => { res.writeHead(s, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }); res.end(JSON.stringify(o)); };
const corpo = req => new Promise(ok => { let b = ''; req.on('data', d => { b += d; if (b.length > 2e6) req.destroy(); }); req.on('end', () => { try { ok(b ? JSON.parse(b) : {}); } catch { ok({}); } }); });
/** Grava o corpo do pedido (um arquivo enviado) em disco, até `teto` bytes. Devolve o tamanho. */
const receber = (req, destino, teto) => new Promise((ok, falha) => {
  const tmp = destino + '.recebendo', saida = fs.createWriteStream(tmp); let n = 0, erro = null;
  req.on('data', d => { n += d.length; if (n > teto && !erro) { erro = new Error(`o arquivo passa de ${Math.round(teto / 1e6)} MB`); req.destroy(); saida.destroy(); } });
  req.pipe(saida);
  const fim = e => { if (e || erro) { fs.rmSync(tmp, { force: true }); return falha(erro || e); } fs.renameSync(tmp, destino); ok(n); };
  saida.on('finish', () => fim()); saida.on('error', fim); req.on('error', fim); req.on('close', () => { if (erro) fim(erro); });
});
function arquivo(req, res, f) {
  if (!fs.existsSync(f)) return json(res, 404, { erro: 'não existe' });
  const tam = fs.statSync(f).size, tipo = TIPOS[path.extname(f)] || 'application/octet-stream', m = /bytes=(\d*)-(\d*)/.exec(req.headers.range || '');
  if (m) { const ini = m[1] ? +m[1] : 0, fim = m[2] ? Math.min(+m[2], tam - 1) : tam - 1; res.writeHead(206, { 'content-type': tipo, 'content-range': `bytes ${ini}-${fim}/${tam}`, 'accept-ranges': 'bytes', 'content-length': fim - ini + 1 }); return fs.createReadStream(f, { start: ini, end: fim }).pipe(res); }
  res.writeHead(200, { 'content-type': tipo, 'content-length': tam, 'accept-ranges': 'bytes', 'cache-control': 'no-store' }); fs.createReadStream(f).pipe(res);
}
const idOk = id => /^[\w-]{5,90}$/.test(id) && fs.existsSync(path.join(pastaDoProjeto(id), 'projeto.json'));
/** O que deixa de valer quando a narração vai mudar: a cena feita para os tempos antigos, a folha e a aprovação. */
function esquecerCena(id) {
  for (const f of ['cena.py', 'timing.json', 'fotos', 'mapa_guardado']) fs.rmSync(path.join(cenaDe(id), f), { recursive: true, force: true });
  muda(id, x => { x.sessao = null; x.teste = null; x.aprovado = false; x.narracaoOk = false; x.resumo = ''; });
}

http.createServer(async (req, res) => {
  const u = new URL(req.url, 'http://x'), rota = u.pathname;
  if (TOKEN) {
    const cookie = /(?:^|;\s*)mbc=([^;]+)/.exec(req.headers.cookie || '')?.[1];
    if (u.searchParams.get('token') === TOKEN) res.setHeader('set-cookie', `mbc=${TOKEN}; HttpOnly; SameSite=Strict; Path=/`);
    else if (cookie !== TOKEN && (req.headers.authorization || '') !== `Bearer ${TOKEN}`) return json(res, 403, { erro: 'sem token' });
  }
  try {
    if (rota === '/api/saude') return json(res, 200, { ok: true });
    if (rota === '/api/estado') return json(res, 200, estado());
    if (rota === '/api/projeto/novo' && req.method === 'POST') {
      let dados; try { dados = validaPedido(await corpo(req), padroes()); } catch (e) { return json(res, 400, { erro: e.message }); }
      const p = novo({ ...dados, titulo: dados.pedido.slice(0, 60) });
      // com áudio enviado o projeto espera o arquivo (PUT …/audio) e o "comecar"; com a voz local o roteiro já entra na fila
      if (dados.narracao === 'enviada') muda(p.id, x => { x.etapa = 'esperando-audio'; }); else pedir(p.id, { tipo: 'roteiro' });
      return json(res, 201, ler(p.id));
    }
    const m = /^\/api\/projeto\/([\w-]+)(?:\/(audio|tempos|comecar|roteiro|outro-roteiro|narracao|narrar-de-novo|voltar-ao-roteiro|aprovar|ajustar|continuar|refazer|parar|salvar))?$/.exec(rota);
    if (m && idOk(m[1])) {
      const id = m[1];
      if (!m[2] && req.method === 'GET') { const { sessao, ...p } = ler(id); return json(res, 200, p); }
      if (!m[2] && req.method === 'DELETE') return json(res, 200, { ok: true, parado: remover(id) });
      if (m[2] === 'audio' || m[2] === 'tempos') {   // o arquivo vem no corpo do pedido
        if (req.method !== 'PUT') return json(res, 405, { erro: 'método' });
        if (emFila.has(id)) return json(res, 409, { erro: 'este vídeo já está em produção' });
        if (m[2] === 'tempos') {
          try { await receber(req, noProjeto(id, 'tempos-enviados.json'), 5e6); } catch (e) { return json(res, 400, { erro: e.message }); }
          if (!Array.isArray(lerJSON(noProjeto(id, 'tempos-enviados.json'))?.timestamps)) { fs.rmSync(noProjeto(id, 'tempos-enviados.json'), { force: true }); return json(res, 400, { erro: 'o arquivo de tempos tem de ser um JSON no formato {"timestamps": [{"word", "start", "end"}]}' }); }
          return json(res, 200, { ok: true });
        }
        const bruto = noProjeto(id, 'enviado.audio');
        try { await receber(req, bruto, 60e6); } catch (e) { return json(res, 400, { erro: e.message }); }
        // qualquer formato de áudio vira o voz.mp3 do projeto (mono, 44,1 kHz, volume igualado)
        try { ffmpeg(['-i', bruto, '-vn', '-af', 'loudnorm=I=-16:TP=-1.5:LRA=11', '-ar', '44100', '-ac', '1', '-b:a', '160k', noProjeto(id, 'voz.mp3')], 'não consegui ler o áudio enviado'); }
        catch (e) { return json(res, 400, { erro: e.message }); } finally { fs.rmSync(bruto, { force: true }); }
        const seg = medir(noProjeto(id, 'voz.mp3')).segundos;
        if (seg < 5) { fs.rmSync(noProjeto(id, 'voz.mp3'), { force: true }); return json(res, 400, { erro: 'o áudio tem menos de 5 segundos' }); }
        fs.rmSync(noProjeto(id, 'ouvido.json'), { force: true });
        muda(id, x => { x.voz_segundos = seg; });
        return json(res, 200, { ok: true, segundos: seg });
      }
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
      if (emFila.has(id)) return json(res, 409, { erro: 'este vídeo já está na fila ou em produção' });
      const p = ler(id), b = await corpo(req);
      if (m[2] === 'comecar') {   // áudio enviado: com o arquivo no lugar, o roteiro entra na fila
        if (!temVoz(id)) return json(res, 400, { erro: 'envie o áudio da narração antes' });
        pedir(id, { tipo: 'roteiro' }); return json(res, 202, { ok: true });
      }
      if (m[2] === 'roteiro') {   // a pessoa confirma o roteiro (como veio, ou editado): só agora há narração e construção
        if (!p.roteiro) return json(res, 400, { erro: 'o roteiro deste vídeo ainda não foi escrito' });
        let roteiro; try { roteiro = validaRoteiro({ ...p.roteiro, ...(b.roteiro && typeof b.roteiro === 'object' ? b.roteiro : {}) }, p); } catch (e) { return json(res, 400, { erro: e.message }); }
        esquecerCena(id);
        if (p.narracao === 'local') { fs.rmSync(noProjeto(id, 'voz.mp3'), { force: true }); fs.rmSync(noProjeto(id, 'voz.mp3.trechos.json'), { force: true }); }
        muda(id, x => { x.roteiro = roteiro; x.roteiroOk = true; x.titulo = roteiro.titulo; });
        pedir(id, { tipo: 'narrar' }); return json(res, 202, { ok: true });
      }
      if (m[2] === 'outro-roteiro') { muda(id, x => { x.roteiroOk = false; }); pedir(id, { tipo: 'roteiro', dica: String(b.dica || '').trim().slice(0, 1000) }); return json(res, 202, { ok: true }); }
      if (m[2] === 'voltar-ao-roteiro') {
        if (!p.roteiro) return json(res, 400, { erro: 'ainda não há roteiro' });
        muda(id, x => { x.roteiroOk = false; x.narracaoOk = false; x.teste = null; x.aprovado = false; x.etapa = 'roteiro'; x.erro = null; }); return json(res, 200, { ok: true });
      }
      if (m[2] === 'narrar-de-novo') {   // outra voz ou velocidade, mesmo roteiro
        if (p.narracao !== 'local' || !p.roteiroOk) return json(res, 400, { erro: 'só dá para narrar de novo um roteiro confirmado, com a voz local' });
        let d; try { d = validaPedido({ pedido: p.pedido, formato: p.formato, voz: b.voz || p.voz, velocidade: b.velocidade || p.velocidade }, padroes()); } catch (e) { return json(res, 400, { erro: e.message }); }
        esquecerCena(id); muda(id, x => { x.voz = d.voz; x.velocidade = d.velocidade; });
        pedir(id, { tipo: 'narrar' }); return json(res, 202, { ok: true });
      }
      if (m[2] === 'narracao') {   // a pessoa ouviu e aprovou: o agente constrói a cena
        if (!temVoz(id) || !temTempos(id)) return json(res, 400, { erro: 'ainda não há narração para aprovar' });
        muda(id, x => { x.narracaoOk = true; });
        pedir(id, { tipo: 'construir' }); return json(res, 202, { ok: true });
      }
      if (m[2] === 'aprovar') {
        if (!p.teste || !temCena(id)) return json(res, 400, { erro: 'ainda não há folha de teste para aprovar' });
        pedir(id, { tipo: 'render' }); return json(res, 202, { ok: true });
      }
      if (m[2] === 'ajustar') {
        const pedido = String(b.pedido || '').trim().slice(0, 2000);
        if (pedido.length < 4) return json(res, 400, { erro: 'diga o que mudar no vídeo' });
        if (!temCena(id)) return json(res, 400, { erro: 'ainda não há cena para ajustar' });
        pedir(id, { tipo: 'ajuste', ajuste: pedido }); return json(res, 202, { ok: true });
      }
      if (m[2] === 'continuar') {
        const passo = proximoPasso(p);
        if (passo) pedir(id, passo); else muda(id, x => { x.etapa = repouso(x); x.erro = null; });
        return json(res, 202, { ok: true });
      }
      if (m[2] === 'refazer') {   // volta ao roteiro: o agente propõe outro, do zero, para o mesmo pedido
        esquecerCena(id);
        if (p.narracao === 'local') fs.rmSync(noProjeto(id, 'voz.mp3'), { force: true });
        muda(id, x => { x.roteiro = null; x.roteiroOk = false; });
        if (p.narracao === 'enviada' && !temVoz(id)) { muda(id, x => { x.etapa = 'esperando-audio'; }); return json(res, 200, { ok: true }); }
        pedir(id, { tipo: 'roteiro' }); return json(res, 202, { ok: true });
      }
    }
    const a = /^\/projetos\/([\w-]+)\/(v\d{1,3}\.mp4|folha\.jpg|teste-\d{1,4}\.jpg|voz\.mp3)$/.exec(rota);
    if (a && idOk(a[1])) {
      // ?baixar=1: o navegador salva com um nome legível em vez de abrir
      if (u.searchParams.has('baixar') && !a[2].startsWith('teste') && !a[2].startsWith('voz')) { const p = ler(a[1]), v = /^v(\d+)\.mp4$/.exec(a[2]); res.setHeader('content-disposition', `attachment; filename="${nomeParaSalvar(p, v ? 'video' : 'folha', v ? Number(v[1]) : undefined)}"`); }
      return arquivo(req, res, path.join(pastaDoProjeto(a[1]), a[2]));
    }
    const f = path.join(UI, rota === '/' ? 'index.html' : path.normalize(rota).replace(/^\/+/, ''));
    if (f.startsWith(UI + path.sep) && fs.existsSync(f) && fs.statSync(f).isFile()) return arquivo(req, res, f);
    return json(res, 404, { erro: 'não existe' });
  } catch (e) { log('ERRO', rota, e.message); return json(res, 500, { erro: e.message }); }
}).listen(PORTA, '127.0.0.1', () => log(`Estúdio de colagem do meu-bot-video em http://127.0.0.1:${PORTA}`));

// O Estúdio reiniciou no meio: o render aprovado recomeça sozinho (leva um ou dois minutos);
// o resto volta a um estado de onde se continua com um clique.
for (const p of todos().reverse()) {
  if (p.etapa === 'renderizando' && p.aprovado && p.teste && temCena(p.id)) { anota(p.id, 'o Estúdio reiniciou no meio do render: renderizando de novo'); pedir(p.id, { tipo: 'render' }); }
  else if (['na-fila', 'ouvindo', 'roteiro-criando', 'narrando', 'preparando', 'criando', 'conferindo', 'testando', 'renderizando'].includes(p.etapa)) muda(p.id, x => { x.etapa = 'erro'; x.erro = 'o Estúdio reiniciou no meio do trabalho: clique em Continuar'; });
}
