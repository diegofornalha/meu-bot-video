// Estúdio de folhas do meu-bot-video: a "pagina" do módulo folha-de-quadros (contrato do modulos.json do meu-bot).
// Uma folha de quadros (vários instantes lado a lado numa imagem) a partir de uma frase. O agente escreve a cena
// olhando fotos dela, o Estúdio confere, fotografa os quadros num Chrome sem janela e monta a imagem. Não renderiza vídeo.
// A cena, o palco, as fotos e as bibliotecas são os do Estúdio generativo (../generativo); o que é só daqui está em folhas.mjs.
// Só em 127.0.0.1. Com MODULO_PAGINA_TOKEN (arquivo com o token), recusa pedido sem ?token= ou o cookie.
//   node folhas/server.mjs  →  http://127.0.0.1:8871
import http from 'node:http'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import crypto from 'node:crypto';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { prepararPasta, pastaDaCena, ferramentasDe, pastasDeLeitura, contratoDe } from '../generativo/motores.mjs';
import { fotografar, problemasDasFotos, acertaCfg } from '../generativo/render.mjs';
import { montarFolha } from '../generativo/quadro.mjs';
import { estado as estadoDasFontes, faltando, baixar, pastaDeDados, DO_MOTOR } from '../generativo/fontes.mjs';
import { acharChrome } from '../generativo/navegador.mjs';
import { slug, caminhoLivre } from '../generativo/salvar.mjs';
import { MOTORES, FORMATOS, QUADROS, validaPedido, instantesDe, grade, quadrosRepetidos, promptFolha, promptAjusteFolha, promptCorrecaoFolha, validaRespostaFolha, arquivoDaFolha, pastaDosQuadros, arquivoDoQuadro, nomeParaSalvar } from './folhas.mjs';

const AQUI = path.dirname(fileURLToPath(import.meta.url)), RAIZ = path.resolve(AQUI, '..'), UI = path.join(AQUI, 'ui');
const PORTA = Number(process.env.PORTA || 8871);
const TOKEN = process.env.MODULO_PAGINA_TOKEN && fs.existsSync(process.env.MODULO_PAGINA_TOKEN) ? fs.readFileSync(process.env.MODULO_PAGINA_TOKEN, 'utf8').trim() : null;
const casa = p => p.replace(/^~/, os.homedir());
const CFG = (() => { try { return JSON.parse(fs.readFileSync(path.join(RAIZ, 'config.json'), 'utf8')); } catch { return {}; } })();
// as bibliotecas dos motores ficam com o Estúdio generativo (<dados>/generativo/fontes): uma cópia só para os dois
const DADOS = path.join(path.dirname(pastaDeDados()), 'folhas');
const PROJ = path.join(DADOS, 'projetos'); fs.mkdirSync(PROJ, { recursive: true });
const ENTREGAS = path.join(casa(process.env.MEU_BOT_VIDEO_ENTREGAS || CFG.entregas || '~/Movies/meu-bot-video'), 'folhas');
const PATH = `${os.homedir()}/.local/bin:/opt/homebrew/bin:/usr/local/bin:${process.env.PATH}`;
process.env.PATH = PATH;   // o ffmpeg, o claude e o node dos scripts são achados daqui em diante
const log = (...a) => console.log(new Date().toLocaleTimeString('pt-BR'), ...a);
process.on('uncaughtException', e => log('ERRO FATAL', e.stack || e.message));
process.on('unhandledRejection', e => log('ERRO PROMESSA', e?.stack || e));

// ——— opções do módulo (o app grava em MODULO_OPCOES; lidas a cada uso) ———
const OPCOES = process.env.MODULO_OPCOES || path.join(os.homedir(), '.local/share/meu-bot/modulos/folha-de-quadros/opcoes.json');
function opcao(k, d) { try { const v = JSON.parse(fs.readFileSync(OPCOES, 'utf8'))[k]; return v === undefined || v === '' ? d : v; } catch { return d; } }
const padroes = () => ({ motor: String(opcao('MOTOR', '3dgs')), formato: String(opcao('FORMATO', 'vertical')), quadros: Number(opcao('QUADROS', QUADROS.padrao)) });

// ——— projetos: <dados>/folhas/projetos/<id>/projeto.json, cena/ (onde o agente trabalha), as folhas e os quadros ———
const pastaDoProjeto = id => path.join(PROJ, id);
const ler = id => { try { return JSON.parse(fs.readFileSync(path.join(pastaDoProjeto(id), 'projeto.json'), 'utf8')); } catch { return null; } };
const grava = p => { fs.mkdirSync(pastaDoProjeto(p.id), { recursive: true }); p.atualizado = new Date().toISOString(); const f = path.join(pastaDoProjeto(p.id), 'projeto.json'); fs.writeFileSync(f + '.tmp', JSON.stringify(p, null, 1)); fs.renameSync(f + '.tmp', f); return p; };
const todos = () => fs.readdirSync(PROJ).map(ler).filter(Boolean).sort((a, b) => String(b.criado).localeCompare(String(a.criado)));
function novo(dados) {
  const s = slug(dados.pedido), id = `${new Date().toISOString().slice(0, 10)}-${s === 'video' ? 'folha' : s}-${Math.random().toString(36).slice(2, 6)}`;
  return grava({ id, criado: new Date().toISOString(), etapa: 'na-fila', log: [], avisos: [], versao: 0, ...dados });
}
function anota(id, linha) { const p = ler(id); if (!p) return; p.log = [...(p.log || []), `${new Date().toLocaleTimeString('pt-BR')} ${linha}`].slice(-120); grava(p); log(id, linha); }
function muda(id, f) { const p = ler(id); if (!p) return null; f(p); return grava(p); }

// ——— interromper e remover no meio ———
class Cortado extends Error { constructor() { super('interrompido'); } }
const cortes = new Map();   // id → { ac: AbortController, fim: 'parar' | 'remover' | null }
const sinalDe = id => cortes.get(id)?.ac.signal;
const cortado = id => !!sinalDe(id)?.aborted;
const vivo = id => { if (cortado(id)) throw new Cortado(); };
function parar(id) { const c = cortes.get(id); if (!c || c.fim) return false; c.fim = 'parar'; anota(id, 'interrompido por você'); c.ac.abort(); return true; }
function remover(id) { const c = cortes.get(id); if (c) { c.fim = 'remover'; c.ac.abort(); } fs.rmSync(pastaDoProjeto(id), { recursive: true, force: true }); log(id, c ? 'removido no meio: o que rodava por ele foi parado' : 'removido'); return !!c; }

// ——— o agente: Claude Code deste computador, sem janela, na pasta da cena ———
// Devolve { texto, sessao }. Cada ferramenta que ele usa vira uma linha no andamento do projeto.
function agente(prompt, { id, cwd, ferramentas, leitura = [], sessao = null, retomar = false, minutos = 20 }) {
  return new Promise((ok, falha) => {
    const sinal = sinalDe(id); if (sinal?.aborted) return falha(new Cortado());
    const args = ['-p', '--output-format', 'stream-json', '--verbose', '--allowedTools', ferramentas, ...leitura.flatMap(d => ['--add-dir', d]), ...(sessao ? (retomar ? ['--resume', sessao] : ['--session-id', sessao]) : [])];
    // grupo próprio: matar leva junto o que o agente abriu (o Chrome das fotos)
    const p = spawn('claude', args, { cwd, env: { ...process.env, PATH }, detached: true });
    const mata = () => { try { process.kill(-p.pid, 'SIGTERM'); } catch { try { p.kill('SIGTERM'); } catch {} } };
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
          if (c.type === 'tool_use') { const i = c.input || {}; linha = `· ${c.name} ${String(i.file_path || i.command || i.pattern || i.skill || '').replace(cwd + '/', '').replace(/\s+/g, ' ').slice(0, 110)}`; }
          else if (c.type === 'text' && c.text.trim() && !c.text.trim().startsWith('```')) linha = `“${c.text.trim().split('\n')[0].slice(0, 140)}”`;
          // no máximo uma linha por segundo no andamento: o projeto.json é regravado a cada uma
          if (linha && Date.now() - ultima > 1000) { ultima = Date.now(); anota(id, linha); }
        }
      }
    });
    p.stderr.on('data', d => { err = (err + d).slice(-400); });
    p.on('error', e => { clearTimeout(t); falha(new Error('não achei o comando claude neste computador: ' + e.message)); });
    p.on('close', code => {
      clearTimeout(t); sinal?.removeEventListener('abort', mata);
      if (sinal?.aborted) return falha(new Cortado());
      if (estourou) return falha(new Error(`o agente passou de ${minutos} minutos e foi parado`));
      if (final && !final.is_error) return ok({ texto: String(final.result || ''), sessao: final.session_id || sessao });
      const motivo = final?.result ? String(final.result).slice(0, 400) : `o agente parou (código ${code}): ${err.slice(-300)}`;
      // limite de uso da conta do Claude: não é defeito da cena, e o que o agente já escreveu fica na pasta
      falha(new Error(/hit your .*limit|usage limit|rate limit/i.test(motivo) ? `o Claude deste computador chegou ao limite de uso (${motivo}). O que o agente já escreveu ficou guardado: quando o limite voltar, use Pedir ajuste para ele continuar.` : motivo));
    });
    p.stdin.end(prompt);
  });
}
const extrairJSON = txt => { const m = txt.match(/```(?:json)?\s*([\s\S]*?)```/); return JSON.parse(m ? m[1] : txt.slice(txt.indexOf('{'), txt.lastIndexOf('}') + 1)); };
const texto = f => { try { return fs.readFileSync(f, 'utf8'); } catch { return ''; } };
const produto = () => texto(path.join(RAIZ, 'docs', 'produto.md'));

// ——— a produção: agente → conferência → montagem → entrega (uma por vez: o Chrome e o agente pesam) ———
let fila = Promise.resolve();
const emFila = new Set();
function pedir(id, tarefa = {}) {
  if (emFila.has(id)) return false;
  emFila.add(id); cortes.set(id, { ac: new AbortController(), fim: null });
  muda(id, x => { x.etapa = 'na-fila'; x.erro = null; });
  fila = fila.then(() => produzir(id, tarefa)).catch(e => log(id, 'ERRO na fila', e?.message)).finally(() => {
    const c = cortes.get(id); cortes.delete(id); emFila.delete(id);
    if (c?.fim === 'remover') fs.rmSync(pastaDoProjeto(id), { recursive: true, force: true });
    else if (c?.fim === 'parar') muda(id, x => { x.etapa = x.folha ? 'pronto' : 'parado'; x.erro = null; });
  });
  return true;
}

const TENTATIVAS = 3;   // a cena do agente e até duas correções pedidas pela conferência

/** Uma conversa com o agente do projeto: continua a sessão dele se existir, senão abre uma nova. */
async function conversa(id, promptDaVez, promptNovo, extra) {
  const p = ler(id);
  if (p.sessao) {
    try { return await agente(promptDaVez, { id, ...extra, sessao: p.sessao, retomar: true }); }
    catch (e) { if (e instanceof Cortado || /minutos e foi parado/.test(e.message)) throw e; anota(id, 'a conversa anterior do agente não abriu: começando outra, com a cena que já existe'); }
  }
  return agente(promptNovo, { id, ...extra, sessao: crypto.randomUUID() });
}

async function produzir(id, { ajuste = null } = {}) {
  let p = ler(id); if (!p || cortado(id)) return;
  muda(id, x => { x.desde = new Date().toISOString(); x.andamento = null; });   // o relógio do andamento conta daqui
  const pasta = pastaDoProjeto(id), registro = l => { vivo(id); anota(id, l); };
  try {
    // bibliotecas do motor: baixa o que faltar (uma vez)
    for (const n of faltando(p.motor)) { muda(id, x => { x.etapa = 'preparando'; }); await baixar(n, { log: registro }); }
    vivo(id);
    const cena = prepararPasta(p, pasta), cfg = acertaCfg(p), instantes = instantesDe(p), conferencia = path.join(pasta, 'conferencia');
    const extra = { cwd: cena, ferramentas: ferramentasDe(p.motor), leitura: pastasDeLeitura(p.motor), minutos: MOTORES[p.motor].minutos };
    const ctx = { contrato: texto(contratoDe(p.motor)), produto: produto() };

    muda(id, x => { x.etapa = 'criando'; x.erro = null; if (ajuste) x.ajustes = [...(x.ajustes || []), { pedido: ajuste, em: new Date().toISOString() }]; });
    registro(ajuste ? `o agente está ajustando a cena: ${ajuste.slice(0, 80)}` : `o agente está criando a cena dos ${p.quadros} quadros (${MOTORES[p.motor].rotulo}); costuma levar de ${p.motor === 'pilha' ? '10 a 25' : '5 a 15'} minutos`);
    let r = ajuste
      ? await conversa(id, promptAjusteFolha(p, ajuste, ctx), promptAjusteFolha(p, ajuste, { ...ctx, conversaNova: true }), extra)
      : await agente(promptFolha(p, ctx), { id, ...extra, sessao: crypto.randomUUID() });
    let fotos;
    for (let tentativa = 1; ; tentativa++) {
      vivo(id);
      let resposta; try { resposta = validaRespostaFolha(extrairJSON(r.texto), p); } catch { resposta = validaRespostaFolha({}, p); }
      p = muda(id, x => { Object.assign(x, resposta); x.sessao = r.sessao; x.etapa = 'conferindo'; });
      registro(`fotografando e conferindo os ${p.quadros} quadros: erros da página, quadro vazio, quadro repetido`);
      let problemas;
      try {
        fs.rmSync(conferencia, { recursive: true, force: true });
        const f = await fotografar({ pasta: cena, cfg, instantes, destino: conferencia, sinal: sinalDe(id) });
        fotos = f.fotos; problemas = problemasDasFotos(f.fotos, f.erros);
        if (!problemas.some(x => /parada/.test(x))) problemas.push(...quadrosRepetidos(f.fotos));
      } catch (e) { vivo(id); problemas = [e.message]; }
      vivo(id);
      if (!problemas.length) { registro('quadros conferidos'); break; }
      registro(`a conferência reprovou: ${problemas.slice(0, 3).join(' · ').slice(0, 300)}`);
      if (tentativa >= TENTATIVAS) throw new Error(`a folha não passou na conferência em ${TENTATIVAS} tentativas: ${problemas.slice(0, 3).join(' · ')}`);
      muda(id, x => { x.etapa = 'criando'; });
      registro('o agente está corrigindo a cena');
      r = await conversa(id, promptCorrecaoFolha(p, problemas), `${promptFolha(p, ctx)}\n\n## A cena que está na pasta foi reprovada\n${promptCorrecaoFolha(p, problemas)}`, extra);
    }

    // montar: os quadros conferidos são os entregues (a mesma cena dá sempre as mesmas fotos)
    muda(id, x => { x.etapa = 'montando'; });
    const versao = (p.versao || 0) + 1, arquivo = arquivoDaFolha(versao), saida = path.join(pasta, arquivo), soltos = path.join(pasta, pastaDosQuadros(versao));
    fs.rmSync(soltos, { recursive: true, force: true }); fs.mkdirSync(soltos, { recursive: true });
    const quadros = fotos.map((f, i) => { const d = path.join(soltos, arquivoDoQuadro(i + 1)); fs.renameSync(f.arquivo, d); return d; });
    fs.rmSync(conferencia, { recursive: true, force: true });
    const g = grade(p.quadros, cfg.largura, cfg.altura), m = montarFolha(quadros, saida, { ...g, margem: 12, qualidade: 2 });
    if (!m.ok || !fs.existsSync(saida)) throw new Error(`não consegui montar a folha: ${m.erro || 'o ffmpeg não gravou a imagem'}`);
    vivo(id);

    // entregar
    fs.mkdirSync(ENTREGAS, { recursive: true });
    const entregue = path.join(ENTREGAS, `${id}.jpg`); fs.copyFileSync(saida, entregue);
    const mb = +(fs.statSync(saida).size / 1048576).toFixed(2), fim = ler(id);
    muda(id, x => { x.etapa = 'pronto'; x.versao = versao; x.folha = arquivo; x.grade = { colunas: g.colunas, linhas: g.linhas }; x.instantes = instantes; x.entregue = entregue; x.mb = mb; x.avisos = fim?.faltou ? [`o agente avisa: ${fim.faltou}`] : []; });
    registro(`pronto: ${p.quadros} quadros em ${g.colunas} × ${g.linhas}, ${mb} MB → ${entregue}`);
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
  if (!ferramentasVistas || Date.now() - ferramentasVistas.em > 30000) ferramentasVistas = { em: Date.now(), chrome: !!acharChrome(), ffmpeg: temComando('ffmpeg'), claude: temComando('claude') };
  return ferramentasVistas;
}
const FONTES_DAQUI = new Set(Object.keys(MOTORES).flatMap(m => DO_MOTOR[m] || []));
function estado() {
  const f = ferramentas();
  return {
    motores: Object.fromEntries(Object.entries(MOTORES).map(([k, m]) => [k, { rotulo: m.rotulo, frase: m.frase, falta: faltando(k) }])),
    formatos: Object.fromEntries(Object.entries(FORMATOS).map(([k, x]) => [k, x.rotulo])), quadros: QUADROS, padroes: padroes(),
    fontes: Object.fromEntries(Object.entries(estadoDasFontes()).filter(([k]) => FONTES_DAQUI.has(k))), chrome: f.chrome, ffmpeg: f.ffmpeg, claude: f.claude, entregas: ENTREGAS,
    projetos: todos().map(({ log: l, sessao, ...p }) => ({ ...p, log: (l || []).slice(-8), temCena: fs.existsSync(path.join(pastaDaCena(pastaDoProjeto(p.id)), 'foto.mjs')) })),
  };
}

// ——— HTTP ———
const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.jpg': 'image/jpeg', '.png': 'image/png', '.json': 'application/json', '.svg': 'image/svg+xml' };
const json = (res, s, o) => { res.writeHead(s, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }); res.end(JSON.stringify(o)); };
const corpo = req => new Promise(ok => { let b = ''; req.on('data', d => { b += d; if (b.length > 2e6) req.destroy(); }); req.on('end', () => { try { ok(b ? JSON.parse(b) : {}); } catch { ok({}); } }); });
function arquivo(res, f) {
  if (!fs.existsSync(f)) return json(res, 404, { erro: 'não existe' });
  res.writeHead(200, { 'content-type': TIPOS[path.extname(f)] || 'application/octet-stream', 'content-length': fs.statSync(f).size, 'cache-control': 'no-store' }); fs.createReadStream(f).pipe(res);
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
      pedir(p.id); return json(res, 201, p);
    }
    const m = /^\/api\/projeto\/([\w-]+)(?:\/(ajustar|refazer|parar|salvar))?$/.exec(rota);
    if (m && idOk(m[1])) {
      const id = m[1];
      if (!m[2] && req.method === 'GET') { const { sessao, ...p } = ler(id); return json(res, 200, p); }
      if (!m[2] && req.method === 'DELETE') return json(res, 200, { ok: true, parado: remover(id) });
      if (req.method !== 'POST') return json(res, 405, { erro: 'método' });
      if (m[2] === 'parar') return json(res, 200, { ok: true, parado: parar(id) });
      if (m[2] === 'salvar') {   // copia a folha para uma pasta que a pessoa escolhe na janela do sistema
        const p = ler(id), origem = path.join(pastaDoProjeto(id), p.folha || '');
        if (!p.folha || !fs.existsSync(origem)) return json(res, 400, { erro: 'esta folha ainda não está pronta' });
        if (escolhendo) return json(res, 409, { erro: 'a janela de escolher pasta já está aberta' });
        escolhendo = true; let pasta;
        try { pasta = await escolherPasta('Salvar a folha de quadros em…'); } catch (e) { return json(res, 500, { erro: e.message }); } finally { escolhendo = false; }
        if (!pasta) return json(res, 200, { ok: false, cancelado: true });
        const destino = caminhoLivre(pasta, nomeParaSalvar(p));
        try { fs.copyFileSync(origem, destino); } catch (e) { return json(res, 500, { erro: `não consegui gravar em ${pasta}: ${e.message}` }); }
        try { fs.writeFileSync(ULTIMA_PASTA, pasta); } catch {}
        log(id, `salvo em ${destino}`); return json(res, 200, { ok: true, salvo: destino });
      }
      if (emFila.has(id)) return json(res, 409, { erro: 'esta folha já está na fila ou em produção' });
      if (m[2] === 'ajustar') {
        const pedido = String((await corpo(req)).pedido || '').trim().slice(0, 2000);
        if (pedido.length < 4) return json(res, 400, { erro: 'diga o que mudar na folha' });
        pedir(id, { ajuste: pedido }); return json(res, 202, { ok: true });
      }
      if (m[2] === 'refazer') { fs.rmSync(pastaDaCena(pastaDoProjeto(id)), { recursive: true, force: true }); muda(id, x => { x.sessao = null; }); pedir(id); return json(res, 202, { ok: true }); }
    }
    const a = /^\/projetos\/([\w-]+)\/(folha-v(\d{1,3})\.jpg|quadros-v\d{1,3}\/quadro-\d{2}\.png)$/.exec(rota);
    if (a && idOk(a[1])) {
      // ?baixar=1: o navegador salva com um nome legível em vez de abrir
      if (a[3] && u.searchParams.has('baixar')) res.setHeader('content-disposition', `attachment; filename="${nomeParaSalvar(ler(a[1]), Number(a[3]))}"`);
      return arquivo(res, path.join(pastaDoProjeto(a[1]), a[2]));
    }
    const f = path.join(UI, rota === '/' ? 'index.html' : path.normalize(rota).replace(/^\/+/, ''));
    if (f.startsWith(UI + path.sep) && fs.existsSync(f) && fs.statSync(f).isFile()) return arquivo(res, f);
    return json(res, 404, { erro: 'não existe' });
  } catch (e) { log('ERRO', rota, e.message); return json(res, 500, { erro: e.message }); }
}).listen(PORTA, '127.0.0.1', () => log(`Estúdio de folhas do meu-bot-video em http://127.0.0.1:${PORTA}`));

// projeto que estava no meio quando o servidor caiu volta a um estado de onde se continua
for (const p of todos()) if (['na-fila', 'preparando', 'criando', 'conferindo', 'montando'].includes(p.etapa)) muda(p.id, x => { x.etapa = x.folha ? 'pronto' : 'erro'; x.erro = 'o Estúdio reiniciou no meio da produção: peça de novo'; });
