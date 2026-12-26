// Estúdio generativo do meu-bot-video: a "pagina" do módulo video-generativo (contrato do modulos.json do meu-bot).
// Um vídeo a partir de uma frase, gerado por código, em dezessete motores: Three.js + 3DGS (gaussian splats, Spark),
// ASCII, pixel art (skill pixelcore), Combinado (splats, ASCII e pixels na mesma cena), Sprite stacking (skill sprite-stacking), três de mapa (Mapa animado, Linha do tempo e Mapa em quadrinhos), Corte 3D, Fachada que se abre, Mecanismo desmontado, Cidade de blocos, Frase que vira cena, Traço único, Teatro de papel, Palavras e cartões e Luz no escuro. O agente escreve a cena olhando fotos dela, o Estúdio confere, renderiza quadro
// a quadro num Chrome sem janela e entrega o MP4. Contrato da cena em generativo/CONTRATO.md (o do sprite stacking, em CONTRATO-PILHA.md; os de mapa, em CONTRATO-MAPA.md, CONTRATO-LINHA.md e CONTRATO-ILHA.md; o do corte 3D, em CONTRATO-CORTE.md; o da fachada, em CONTRATO-ABRE.md; o do mecanismo, em CONTRATO-MECANISMO.md; o da cidade de blocos, em CONTRATO-BLOCOS.md; o da frase, em CONTRATO-FRASE.md; os do traço, do papel e das palavras, em CONTRATO-TRACO.md, CONTRATO-PAPEL.md e CONTRATO-PALAVRAS.md; o da luz no escuro, em CONTRATO-LUZ.md).
// Só em 127.0.0.1. Com MODULO_PAGINA_TOKEN (arquivo com o token), recusa pedido sem ?token= ou o cookie.
//   node generativo/server.mjs  →  http://127.0.0.1:8869
import http from 'node:http'; import net from 'node:net'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import crypto from 'node:crypto';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { MOTORES, FORMATOS, DURACAO, validaPedido, validaResposta, prepararPasta, pastaDaCena, ferramentasDe, pastasDeLeitura, contratoDe, promptDe, promptPixel, promptAjuste, promptCorrecao } from './motores.mjs';
import { fotografar, problemasDasFotos, renderizar, acertaCfg, folha, medir } from './render.mjs';
import { espalhados } from './quadro.mjs';
import { estado as estadoDasFontes, faltando, baixar, pastaDe, pastaDeDados } from './fontes.mjs';
import { acharChrome } from './navegador.mjs';
import { slug, nomeParaSalvar, caminhoLivre } from './salvar.mjs';

const AQUI = path.dirname(fileURLToPath(import.meta.url)), RAIZ = path.resolve(AQUI, '..'), UI = path.join(AQUI, 'ui');
const PORTA = Number(process.env.PORTA || 8869);
const TOKEN = process.env.MODULO_PAGINA_TOKEN && fs.existsSync(process.env.MODULO_PAGINA_TOKEN) ? fs.readFileSync(process.env.MODULO_PAGINA_TOKEN, 'utf8').trim() : null;
const casa = p => p.replace(/^~/, os.homedir());
const CFG = (() => { try { return JSON.parse(fs.readFileSync(path.join(RAIZ, 'config.json'), 'utf8')); } catch { return {}; } })();
const DADOS = pastaDeDados();
const PROJ = path.join(DADOS, 'projetos'); fs.mkdirSync(PROJ, { recursive: true });
const ENTREGAS = path.join(casa(process.env.MEU_BOT_VIDEO_ENTREGAS || CFG.entregas || '~/Movies/meu-bot-video'), 'generativo');
const PATH = `${os.homedir()}/.local/bin:/opt/homebrew/bin:/usr/local/bin:${process.env.PATH}`;
process.env.PATH = PATH;   // o ffmpeg, o claude e o node dos scripts são achados daqui em diante
const log = (...a) => console.log(new Date().toLocaleTimeString('pt-BR'), ...a);
process.on('uncaughtException', e => log('ERRO FATAL', e.stack || e.message));
process.on('unhandledRejection', e => log('ERRO PROMESSA', e?.stack || e));

// ——— opções do módulo (o app grava em MODULO_OPCOES; lidas a cada uso) ———
const OPCOES = process.env.MODULO_OPCOES || path.join(os.homedir(), '.local/share/meu-bot/modulos/video-generativo/opcoes.json');
function opcao(k, d) { try { const v = JSON.parse(fs.readFileSync(OPCOES, 'utf8'))[k]; return v === undefined || v === '' ? d : v; } catch { return d; } }
const padroes = () => ({ motor: String(opcao('MOTOR', '3dgs')), formato: String(opcao('FORMATO', 'vertical')), duracao: Number(opcao('DURACAO', DURACAO.padrao)) });
const minutosPixel = () => Math.min(90, Math.max(10, Math.round(Number(opcao('MINUTOS_PIXEL', 30)) || 30)));

// ——— projetos: <dados>/generativo/projetos/<id>/projeto.json, cena/ (onde o agente trabalha) e os vídeos ———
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
function agente(prompt, { id, cwd, ferramentas, leitura = [], sessao = null, retomar = false, minutos = 20, env = {} }) {
  return new Promise((ok, falha) => {
    const sinal = sinalDe(id); if (sinal?.aborted) return falha(new Cortado());
    const args = ['-p', '--output-format', 'stream-json', '--verbose', '--allowedTools', ferramentas, ...leitura.flatMap(d => ['--add-dir', d]), ...(sessao ? (retomar ? ['--resume', sessao] : ['--session-id', sessao]) : [])];
    // grupo próprio: matar leva junto o que o agente abriu (o Chrome das fotos, o servidor da pixelcore)
    const p = spawn('claude', args, { cwd, env: { ...process.env, PATH, ...env }, detached: true });
    const mata = () => { try { process.kill(-p.pid, 'SIGTERM'); } catch { try { p.kill('SIGTERM'); } catch {} } };
    const t = setTimeout(() => { estourou = true; mata(); }, minutos * 60000);
    let resto = '', final = null, err = '', estourou = false, ultima = 0;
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
      falha(new Error(/hit your .*limit|usage limit|rate limit/i.test(motivo) ? `o Claude deste computador chegou ao limite de uso (${motivo}). O que o agente já escreveu ficou guardado: quando o limite voltar, use Pedir ajuste para ele continuar, ou Renderizar de novo para ver a cena como está.` : motivo));
    });
    p.stdin.end(prompt);
  });
}
const extrairJSON = txt => { const m = txt.match(/```(?:json)?\s*([\s\S]*?)```/); return JSON.parse(m ? m[1] : txt.slice(txt.indexOf('{'), txt.lastIndexOf('}') + 1)); };
const texto = f => { try { return fs.readFileSync(f, 'utf8'); } catch { return ''; } };
const contrato = motor => texto(contratoDe(motor));
const produto = () => texto(path.join(RAIZ, 'docs', 'produto.md'));
const portaLivre = () => new Promise((ok, falha) => { const s = net.createServer(); s.on('error', falha); s.listen(0, '127.0.0.1', () => { const n = s.address().port; s.close(() => ok(n)); }); });
const roda = (cmd, args, { cwd, env = {}, sinal = null, prazo = 20 * 60000 } = {}) => new Promise(ok => {
  const p = spawn(cmd, args, { cwd, env: { ...process.env, ...env } }); let out = '';
  const mata = () => { try { p.kill('SIGKILL'); } catch {} }, t = setTimeout(mata, prazo); sinal?.addEventListener('abort', mata, { once: true });
  p.stdout.on('data', d => { out = (out + d).slice(-4000); }); p.stderr.on('data', d => { out = (out + d).slice(-4000); });
  p.on('error', e => { clearTimeout(t); ok({ codigo: -1, saida: e.message }); });
  p.on('close', c => { clearTimeout(t); sinal?.removeEventListener('abort', mata); ok({ codigo: c, saida: out }); });
});

// ——— a produção: agente → conferência → render → entrega (uma por vez: o Chrome e o agente pesam) ———
let fila = Promise.resolve();
const emFila = new Set();
function pedir(id, tarefa = {}) {
  if (emFila.has(id)) return false;
  emFila.add(id); cortes.set(id, { ac: new AbortController(), fim: null });
  muda(id, x => { x.etapa = 'na-fila'; x.erro = null; });
  fila = fila.then(() => produzir(id, tarefa)).catch(e => log(id, 'ERRO na fila', e?.message)).finally(() => {
    const c = cortes.get(id); cortes.delete(id); emFila.delete(id);
    if (c?.fim === 'remover') fs.rmSync(pastaDoProjeto(id), { recursive: true, force: true });
    else if (c?.fim === 'parar') muda(id, x => { x.etapa = x.video ? 'pronto' : 'parado'; x.erro = null; });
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

async function produzir(id, { ajuste = null, soRender = false } = {}) {
  let p = ler(id); if (!p || cortado(id)) return;
  muda(id, x => { x.desde = new Date().toISOString(); x.andamento = null; });   // o relógio do andamento conta daqui
  const pasta = pastaDoProjeto(id), registro = l => { vivo(id); anota(id, l); };
  let portaPx = 0;
  try {
    // bibliotecas do motor: baixa o que faltar (uma vez)
    for (const n of faltando(p.motor)) { muda(id, x => { x.etapa = 'preparando'; }); await baixar(n, { log: registro }); }
    vivo(id);
    const cena = prepararPasta(p, pasta), pixel = p.motor === 'pixel', cfg = acertaCfg(p);
    const extra = { cwd: cena, ferramentas: ferramentasDe(p.motor), leitura: pastasDeLeitura(p.motor), minutos: pixel ? minutosPixel() + 25 : MOTORES[p.motor].minutos };
    if (pixel) { portaPx = await portaLivre(); extra.env = { PX_PORT: String(portaPx) }; }
    const ctx = { contrato: contrato(p.motor), produto: produto(), minutos: minutosPixel(), porta: portaPx };

    if (!soRender) {
      muda(id, x => { x.etapa = 'criando'; x.erro = null; if (ajuste) x.ajustes = [...(x.ajustes || []), { pedido: ajuste, em: new Date().toISOString() }]; });
      registro(ajuste ? `o agente está ajustando a cena: ${ajuste.slice(0, 80)}` : `o agente está criando a cena (${MOTORES[p.motor].rotulo}); costuma levar de ${pixel ? '20 a 50' : p.motor === 'pilha' ? '10 a 25' : '5 a 15'} minutos`);
      let r = ajuste
        ? await conversa(id, promptAjuste(p, ajuste, ctx), promptAjuste(p, ajuste, { ...ctx, conversaNova: true }), extra)
        : await agente(promptDe(p, ctx), { id, ...extra, sessao: crypto.randomUUID() });
      for (let tentativa = 1; ; tentativa++) {
        vivo(id);
        let resposta; try { resposta = validaResposta(extrairJSON(r.texto), p); } catch { resposta = validaResposta({}, p); }
        p = muda(id, x => { Object.assign(x, resposta); x.sessao = r.sessao; });
        if (pixel) break;   // a conferência do motor pixel é a gravação (logo abaixo)
        muda(id, x => { x.etapa = 'conferindo'; });
        registro('conferindo a cena: erros da página, quadro vazio, cena parada');
        let problemas;
        try { const f = await fotografar({ pasta: cena, cfg, instantes: espalhados(5, cfg.duracao), destino: path.join(pasta, 'conferencia'), sinal: sinalDe(id) }); problemas = problemasDasFotos(f.fotos, f.erros); }
        catch (e) { vivo(id); problemas = [e.message]; }
        vivo(id);
        if (!problemas.length) { registro('cena conferida'); break; }
        registro(`a conferência reprovou: ${problemas.slice(0, 3).join(' · ').slice(0, 300)}`);
        if (tentativa >= TENTATIVAS) throw new Error(`a cena não passou na conferência em ${TENTATIVAS} tentativas: ${problemas.slice(0, 3).join(' · ')}`);
        muda(id, x => { x.etapa = 'criando'; });
        registro('o agente está corrigindo a cena');
        r = await conversa(id, promptCorrecao(problemas), `${promptDe(p, ctx)}\n\n## A cena que está na pasta foi reprovada\n${promptCorrecao(problemas)}`, extra);
      }
    }

    // render
    muda(id, x => { x.etapa = 'renderizando'; });
    const versao = (p.versao || 0) + 1, arquivo = `v${versao}.mp4`, saida = path.join(pasta, arquivo);
    if (pixel) {
      registro('gravando o filme (pixelcore, quadro a quadro)');
      const S = pastaDe('pixelcore');
      let g = await roda(process.execPath, [path.join(S, 'scripts', 'record.mjs'), 'index.html', '--out', saida, '--seconds', String(cfg.duracao), '--fps', String(cfg.fps), '--size', `${cfg.largura}x${cfg.altura}`], { cwd: cena, env: { PX_PORT: String(portaPx) }, sinal: sinalDe(id) });
      vivo(id);
      if (g.codigo !== 0 && !soRender) {   // a página deu erro: uma chance de o agente corrigir
        registro(`a gravação falhou (${g.saida.trim().split('\n').pop().slice(0, 160)}): o agente corrige`);
        muda(id, x => { x.etapa = 'criando'; });
        const problema = [`a gravação final falhou: node ${S}/scripts/record.mjs index.html --seconds ${cfg.duracao} --fps ${cfg.fps} saiu com código ${g.codigo}: ${g.saida.slice(-800)}`];
        const r = await conversa(id, promptCorrecao(problema), `${promptPixel(p, ctx)}\n\n## O filme que está na pasta foi reprovado\n${promptCorrecao(problema)}`, extra);
        try { const resposta = validaResposta(extrairJSON(r.texto), p); muda(id, x => { Object.assign(x, resposta); x.sessao = r.sessao; }); } catch {}
        muda(id, x => { x.etapa = 'renderizando'; });
        g = await roda(process.execPath, [path.join(S, 'scripts', 'record.mjs'), 'index.html', '--out', saida, '--seconds', String(cfg.duracao), '--fps', String(cfg.fps), '--size', `${cfg.largura}x${cfg.altura}`], { cwd: cena, env: { PX_PORT: String(portaPx) }, sinal: sinalDe(id) });
        vivo(id);
      }
      if (g.codigo !== 0 || !fs.existsSync(saida)) throw new Error(`a gravação do filme falhou: ${g.saida.trim().split('\n').slice(-3).join(' · ').slice(0, 400)}`);
    } else {
      registro(`renderizando ${cfg.quadros} quadros em ${cfg.largura} × ${cfg.altura}`);
      let visto = 0;   // a barra do render: no máximo uma gravação do projeto a cada 2 s
      const r = await renderizar({ pasta: cena, cfg, saida, sinal: sinalDe(id), log: registro, aCada: (feitos, total) => { if (Date.now() - visto > 2000 || feitos === total) { visto = Date.now(); muda(id, x => { x.andamento = { feitos, total }; }); } } });
      registro(`render em ${Math.round(r.segundos)} s`);
    }
    vivo(id);

    // conferir e entregar
    const c = medir(saida), avisos = [];
    if (Math.abs(c.segundos - cfg.duracao) > 0.6) avisos.push(`o vídeo saiu com ${c.segundos} s (o pedido era ${cfg.duracao} s)`);
    if (c.largura !== cfg.largura || c.altura !== cfg.altura) avisos.push(`o vídeo saiu em ${c.largura} × ${c.altura} (o pedido era ${cfg.largura} × ${cfg.altura})`);
    const temFolha = folha(saida, path.join(pasta, 'folha.jpg'), { duracao: c.segundos, deitado: cfg.largura > cfg.altura });
    fs.mkdirSync(ENTREGAS, { recursive: true });
    const entregue = path.join(ENTREGAS, `${id}.mp4`); fs.copyFileSync(saida, entregue);
    const fim = ler(id);
    muda(id, x => { x.etapa = 'pronto'; x.andamento = null; x.versao = versao; x.video = arquivo; x.folha = temFolha ? 'folha.jpg' : null; x.entregue = entregue; x.conferencia = c; x.avisos = [...avisos, ...(fim?.faltou ? [`o agente avisa: ${fim.faltou}`] : [])]; });
    registro(`pronto: ${c.segundos} s, ${c.largura} × ${c.altura}, ${c.mb} MB → ${entregue}`);
  } catch (e) {
    if (cortado(id)) return;
    muda(id, x => { x.etapa = 'erro'; x.erro = e.message; }); anota(id, `ERRO: ${e.message}`);
  } finally {
    // o servidor de páginas que a pixelcore deixa de pé
    if (portaPx) spawnSync(process.execPath, [path.join(pastaDe('pixelcore'), 'scripts', 'serve.mjs'), '--stop', '--port', String(portaPx)], { stdio: 'ignore', timeout: 10000 });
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
function estado() {
  const f = ferramentas();
  return {
    motores: Object.fromEntries(Object.entries(MOTORES).map(([k, m]) => [k, { rotulo: m.rotulo, frase: m.frase, falta: faltando(k) }])),
    formatos: Object.fromEntries(Object.entries(FORMATOS).map(([k, x]) => [k, x.rotulo])), duracao: DURACAO, padroes: padroes(),
    fontes: estadoDasFontes(), chrome: f.chrome, ffmpeg: f.ffmpeg, claude: f.claude, entregas: ENTREGAS,
    projetos: todos().map(({ log: l, sessao, ...p }) => ({ ...p, log: (l || []).slice(-8), temCena: fs.existsSync(path.join(pastaDaCena(pastaDoProjeto(p.id)), p.motor === 'pixel' ? 'main.js' : 'foto.mjs')) })),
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
    const cookie = /(?:^|;\s*)mbg=([^;]+)/.exec(req.headers.cookie || '')?.[1];
    if (u.searchParams.get('token') === TOKEN) res.setHeader('set-cookie', `mbg=${TOKEN}; HttpOnly; SameSite=Strict; Path=/`);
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
    const m = /^\/api\/projeto\/([\w-]+)(?:\/(ajustar|renderizar|refazer|parar|salvar))?$/.exec(rota);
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
      if (emFila.has(id)) return json(res, 409, { erro: 'este vídeo já está na fila ou em produção' });
      if (m[2] === 'ajustar') {
        const pedido = String((await corpo(req)).pedido || '').trim().slice(0, 2000);
        if (pedido.length < 4) return json(res, 400, { erro: 'diga o que mudar no vídeo' });
        pedir(id, { ajuste: pedido }); return json(res, 202, { ok: true });
      }
      if (m[2] === 'refazer') { fs.rmSync(pastaDaCena(pastaDoProjeto(id)), { recursive: true, force: true }); muda(id, x => { x.sessao = null; }); pedir(id); return json(res, 202, { ok: true }); }
      if (m[2] === 'renderizar') {
        const p = ler(id), cena = pastaDaCena(pastaDoProjeto(id));
        if (!fs.existsSync(path.join(cena, p.motor === 'pixel' ? 'index.html' : 'cena.js'))) return json(res, 400, { erro: 'ainda não há cena para renderizar' });
        pedir(id, { soRender: true }); return json(res, 202, { ok: true });
      }
    }
    const a = /^\/projetos\/([\w-]+)\/(v\d{1,3}\.mp4|folha\.jpg)$/.exec(rota);
    if (a && idOk(a[1])) {
      // ?baixar=1: o navegador salva com um nome legível em vez de abrir
      if (u.searchParams.has('baixar')) { const p = ler(a[1]), v = /^v(\d+)\.mp4$/.exec(a[2]); res.setHeader('content-disposition', `attachment; filename="${nomeParaSalvar(p, v ? 'video' : 'folha', v ? Number(v[1]) : undefined)}"`); }
      return arquivo(req, res, path.join(pastaDoProjeto(a[1]), a[2]));
    }
    const f = path.join(UI, rota === '/' ? 'index.html' : path.normalize(rota).replace(/^\/+/, ''));
    if (f.startsWith(UI + path.sep) && fs.existsSync(f) && fs.statSync(f).isFile()) return arquivo(req, res, f);
    return json(res, 404, { erro: 'não existe' });
  } catch (e) { log('ERRO', rota, e.message); return json(res, 500, { erro: e.message }); }
}).listen(PORTA, '127.0.0.1', () => log(`Estúdio generativo do meu-bot-video em http://127.0.0.1:${PORTA}`));

// projeto que estava no meio quando o servidor caiu volta a um estado de onde se continua
for (const p of todos()) if (['na-fila', 'preparando', 'criando', 'conferindo', 'renderizando'].includes(p.etapa)) muda(p.id, x => { x.etapa = x.video ? 'pronto' : 'erro'; x.erro = 'o Estúdio reiniciou no meio da produção: peça de novo'; });
