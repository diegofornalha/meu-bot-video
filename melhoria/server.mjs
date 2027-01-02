// Estúdio de melhoria do meu-bot-video: a "pagina" do módulo melhorar-cenas (contrato do modulos.json do meu-bot).
// Pega uma cena de Three.js que já existe e soma efeitos, um por vez, na ordem do pedido. A cena original não é tocada:
// cada efeito é um arquivo que liga e desliga. O Estúdio fotografa antes, confere que desligado é igual à original, que a
// câmera não mexeu, e mede o FPS na mesma posição. O navegador e as bibliotecas são os do Estúdio generativo.
// Só em 127.0.0.1. Com MODULO_PAGINA_TOKEN (arquivo com o token), recusa pedido sem ?token= ou o cookie.
//   node melhoria/server.mjs  →  http://127.0.0.1:8883
import http from 'node:http'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import crypto from 'node:crypto';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { FORMATOS, FPS, DURACAO } from '../generativo/motores.mjs';
import { estado as estadoDasFontes, faltando, baixar, pastaDeDados, pastaDe } from '../generativo/fontes.mjs';
import { acharChrome } from '../generativo/navegador.mjs';
import { slug, caminhoLivre, nomeParaSalvar } from '../generativo/salvar.mjs';
import { TIPOS, responder, configDoPalco, arquivoDoEfeito, capturarOriginal, conferir, renderizar } from './palco.mjs';
import { separarPedido, validaPedido, promptEfeito, promptAjuste, promptCorrecao, validaResposta } from './pedido.mjs';
import { retratar, restaurar } from './guarda.mjs';

const AQUI = path.dirname(fileURLToPath(import.meta.url)), RAIZ = path.resolve(AQUI, '..'), UI = path.join(AQUI, 'ui');
const PORTA = Number(process.env.PORTA || 8883);
const TOKEN = process.env.MODULO_PAGINA_TOKEN && fs.existsSync(process.env.MODULO_PAGINA_TOKEN) ? fs.readFileSync(process.env.MODULO_PAGINA_TOKEN, 'utf8').trim() : null;
const casa = p => String(p).trim().replace(/^~(?=\/|$)/, os.homedir());
const CFG = (() => { try { return JSON.parse(fs.readFileSync(path.join(RAIZ, 'config.json'), 'utf8')); } catch { return {}; } })();
const DO_GENERATIVO = path.join(pastaDeDados(), 'projetos'), DADOS = path.join(path.dirname(pastaDeDados()), 'melhoria');
const PROJ = path.join(DADOS, 'projetos'); fs.mkdirSync(PROJ, { recursive: true });
const MOVIES = casa(process.env.MEU_BOT_VIDEO_ENTREGAS || CFG.entregas || '~/Movies/meu-bot-video'), ENTREGAS = path.join(MOVIES, 'melhoria');
const PATH = `${os.homedir()}/.local/bin:/opt/homebrew/bin:/usr/local/bin:${process.env.PATH}`; process.env.PATH = PATH;
const log = (...a) => console.log(new Date().toLocaleTimeString('pt-BR'), ...a);
process.on('uncaughtException', e => log('ERRO FATAL', e.stack || e.message));
process.on('unhandledRejection', e => log('ERRO PROMESSA', e?.stack || e));

// ——— opções do módulo (o app grava em MODULO_OPCOES; lidas a cada uso) ———
const OPCOES = process.env.MODULO_OPCOES || path.join(os.homedir(), '.local/share/meu-bot/modulos/melhorar-cenas/opcoes.json');
function opcao(k, d) { try { const v = JSON.parse(fs.readFileSync(OPCOES, 'utf8'))[k]; return v === undefined || v === '' ? d : v; } catch { return d; } }
/** Pasta de repositórios que a pessoa juntou para consulta (three.js, postprocessing…): o agente lê a técnica, não importa nada dela. */
const referencias = () => { const d = casa(opcao('REFERENCIAS', '~/Movies/meu-bot-video/repos')); try { return fs.statSync(d).isDirectory() ? d : null; } catch { return null; } };
/** Só os repositórios com arquivos: um clone pela metade tem apenas o .git. */
const baixados = d => fs.readdirSync(d).filter(n => { try { return !n.startsWith('.') && fs.readdirSync(path.join(d, n)).some(x => x !== '.git'); } catch { return false; } });

// ——— projetos: <dados>/melhoria/projetos/<id>/ com projeto.json, cena/ (original, referencia, efeitos), fotos/ e os vídeos ———
const pastaDoProjeto = id => path.join(PROJ, id), pastaDaCena = id => path.join(PROJ, id, 'cena');
const ler = id => { try { return JSON.parse(fs.readFileSync(path.join(pastaDoProjeto(id), 'projeto.json'), 'utf8')); } catch { return null; } };
const grava = p => { fs.mkdirSync(pastaDoProjeto(p.id), { recursive: true }); p.atualizado = new Date().toISOString(); const f = path.join(pastaDoProjeto(p.id), 'projeto.json'); fs.writeFileSync(f + '.tmp', JSON.stringify(p, null, 1)); fs.renameSync(f + '.tmp', f); return p; };
const todos = () => fs.readdirSync(PROJ).map(ler).filter(Boolean).sort((a, b) => String(b.criado).localeCompare(String(a.criado)));
function anota(id, linha) { const p = ler(id); if (!p) return; p.log = [...(p.log || []), `${new Date().toLocaleTimeString('pt-BR')} ${linha}`].slice(-120); grava(p); log(id, linha); }
function muda(id, f) { const p = ler(id); if (!p) return null; f(p); return grava(p); }
const efeito = (p, n) => p.efeitos.find(e => e.n === n);
const proximo = p => p.efeitos.find(e => e.estado === 'espera') || null;
/** Onde o projeto descansa quando nada roda por ele. */
const descanso = p => p.capturado ? (proximo(p) ? 'esperando' : 'pronto') : 'parado';

// ——— as cenas que dá para melhorar ———
const EXEMPLO = 'exemplo';
function cenas() {
  const l = []; let pastas = []; try { pastas = fs.readdirSync(DO_GENERATIVO); } catch {}
  for (const d of pastas) {
    if (!fs.existsSync(path.join(DO_GENERATIVO, d, 'cena', 'cena.js'))) continue;
    let p; try { p = JSON.parse(fs.readFileSync(path.join(DO_GENERATIVO, d, 'projeto.json'), 'utf8')); } catch { continue; }
    if (p.motor === '3dgs') l.push({ id: d, titulo: p.titulo || p.pedido || d, largura: p.largura, altura: p.altura, duracao: p.duracao, fps: p.fps || FPS, criado: p.criado || '' });
  }
  l.sort((a, b) => b.criado.localeCompare(a.criado));
  return [...l, { id: EXEMPLO, titulo: 'Exemplo: píer com carrilhão de vento', largura: 1920, altura: 1080, duracao: 10, fps: FPS, criado: '' }];
}
/** De onde vem a cena: { de (arquivo), pasta (ou null: só o arquivo), titulo, largura, altura, duracao, fps }. Lança em português. */
function origemDe({ cena, arquivo, formato, duracao }) {
  if (arquivo && String(arquivo).trim()) {
    let f = path.resolve(casa(String(arquivo).replace(/^['"]|['"]$/g, ''))); if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'cena.js');
    if (!fs.existsSync(f)) throw new Error(`não achei ${f}`);
    if (path.extname(f) !== '.js') throw new Error('aponte para o arquivo .js da cena');
    if (!/export\s+(async\s+)?function\s+criar\b|export\s+const\s+criar\b|export\s*\{[^}]*\bcriar\b/.test(fs.readFileSync(f, 'utf8'))) throw new Error('este arquivo não exporta a função criar(ctx), o formato das cenas do Vídeo generativo. Peça ao Claude para convertê-lo seguindo generativo/CONTRATO.md');
    const F = FORMATOS[formato] || FORMATOS.horizontal, d = Number(duracao);
    return { de: f, pasta: path.basename(f) === 'cena.js' ? path.dirname(f) : null, titulo: path.basename(path.dirname(f)) === 'cena' ? path.basename(path.dirname(path.dirname(f))) : path.basename(path.dirname(f)), largura: F.largura, altura: F.altura, duracao: d >= 1 && d <= DURACAO.max ? d : DURACAO.padrao, fps: FPS };
  }
  const c = cenas().find(x => x.id === cena); if (!c) throw new Error('escolha a cena a melhorar');
  return c.id === EXEMPLO ? { ...c, de: path.join(AQUI, 'exemplos', 'pier.js'), pasta: null } : { ...c, de: path.join(DO_GENERATIVO, c.id, 'cena', 'cena.js'), pasta: path.join(DO_GENERATIVO, c.id, 'cena') };
}
const FORA = new Set(['fotos', 'foto.mjs', 'node_modules', '.git', '.claude', 'conferencia']);
function novo(o, dados) {
  const id = `${new Date().toISOString().slice(0, 10)}-${slug(o.titulo)}-${Math.random().toString(36).slice(2, 6)}`, cena = pastaDaCena(id), original = path.join(cena, 'original');
  fs.mkdirSync(path.join(cena, 'efeitos'), { recursive: true });
  if (o.pasta) fs.cpSync(o.pasta, original, { recursive: true, filter: f => !FORA.has(path.basename(f)) }); else { fs.mkdirSync(original); fs.copyFileSync(o.de, path.join(original, 'cena.js')); }
  return grava({ id, criado: new Date().toISOString(), titulo: o.titulo, origem: o.de, largura: o.largura, altura: o.altura, duracao: o.duracao, fps: o.fps, etapa: 'na-fila', log: [], versao: 0, ...dados });
}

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
      falha(new Error(/hit your .*limit|usage limit|rate limit/i.test(motivo) ? `o Claude deste computador chegou ao limite de uso (${motivo}). O que o agente já escreveu ficou guardado: quando o limite voltar, peça de novo para ele continuar.` : motivo));
    });
    p.stdin.end(prompt);
  });
}
const extrairJSON = txt => { const m = txt.match(/```(?:json)?\s*([\s\S]*?)```/); return JSON.parse(m ? m[1] : txt.slice(txt.indexOf('{'), txt.lastIndexOf('}') + 1)); };
const texto = f => { try { return fs.readFileSync(f, 'utf8'); } catch { return ''; } };

// ——— a fila: uma tarefa por vez (o Chrome, o agente e a medida de FPS pesam, e medir com outra coisa rodando mentiria) ———
let fila = Promise.resolve();
const emFila = new Set();
/** tarefa = { tipo: 'efeito', n, ajuste } | { tipo: 'render' }. A captura da original vem antes da primeira, sozinha. */
function pedir(id, tarefa) {
  if (emFila.has(id)) return false;
  emFila.add(id); cortes.set(id, { ac: new AbortController(), fim: null });
  muda(id, x => { x.etapa = 'na-fila'; x.erro = null; });
  let seguinte = null;
  fila = fila.then(async () => { seguinte = await produzir(id, tarefa); }).catch(e => log(id, 'ERRO na fila', e?.message)).finally(() => {
    const c = cortes.get(id); cortes.delete(id); emFila.delete(id);
    if (c?.fim === 'remover') return fs.rmSync(pastaDoProjeto(id), { recursive: true, force: true });
    if (c?.fim === 'parar') return muda(id, x => { x.atual = null; x.andamento = null; for (const e of x.efeitos) if (e.estado === 'fazendo') e.estado = e.feitoAntes ? 'feito' : 'espera'; x.etapa = descanso(x); x.erro = null; });
    if (seguinte) pedir(id, seguinte);
  });
  return true;
}

const TENTATIVAS = 3, MINUTOS = 25;
const STUB = `// Escreva aqui o efeito (contrato em CONTRATO.md do Estúdio de melhoria).\nexport async function criar({ THREE, scene }) {\n  return { ligar(sim) {}, atualizar(t) {} };\n}\n`;

/** Devolve a próxima tarefa, se o projeto segue sozinho. */
async function produzir(id, tarefa) {
  let p = ler(id); if (!p || cortado(id)) return null;
  muda(id, x => { x.desde = new Date().toISOString(); x.andamento = null; });
  const cena = pastaDaCena(id), fotos = path.join(pastaDoProjeto(id), 'fotos'), sinal = sinalDe(id), registro = l => { vivo(id); anota(id, l); };
  try {
    for (const n of faltando('3dgs')) { muda(id, x => { x.etapa = 'preparando'; }); await baixar(n, { log: registro }); }
    if (!p.capturado) {
      muda(id, x => { x.etapa = 'capturando'; }); registro('fotografando o estado atual da cena e medindo o FPS dela');
      const { medida, problemas } = await capturarOriginal({ pasta: cena, p, sinal }); vivo(id);
      if (problemas.length) throw new Error(`a cena original tem um problema, antes de qualquer efeito: ${problemas.slice(0, 2).join(' · ')}`);
      p = muda(id, x => { x.capturado = new Date().toISOString(); x.medida = medida; }); registro(`estado atual guardado: ${medida.fps} FPS (${medida.ms} ms por quadro) aos ${p.instante} s`);
    }
    if (tarefa.tipo === 'efeito') return await fazerEfeito(id, tarefa, { cena, fotos, sinal, registro });
    // render do vídeo com os efeitos ligados
    const versao = (p.versao || 0) + 1, arquivo = `v${versao}.mp4`, saida = path.join(pastaDoProjeto(id), arquivo), ligados = p.efeitos.filter(e => e.estado === 'feito' && e.ligado).map(e => e.n);
    muda(id, x => { x.etapa = 'renderizando'; }); registro(`renderizando o vídeo com ${ligados.length ? `os efeitos ${ligados.join(', ')}` : 'a cena original'}`);
    let ultimo = 0; await renderizar({ pasta: cena, p, saida, sinal, aCada: (feitos, total) => { if (Date.now() - ultimo > 1000) { ultimo = Date.now(); muda(id, x => { x.andamento = { feitos, total }; }); } } }); vivo(id);
    fs.mkdirSync(ENTREGAS, { recursive: true }); const entregue = path.join(ENTREGAS, `${id}.mp4`); fs.copyFileSync(saida, entregue);
    muda(id, x => { x.versao = versao; x.video = arquivo; x.videoCom = ligados; x.entregue = entregue; x.etapa = descanso(x); x.andamento = null; }); registro(`vídeo pronto → ${entregue}`);
  } catch (e) {
    if (cortado(id)) return null;
    muda(id, x => { x.etapa = 'erro'; x.erro = e.message; x.atual = null; x.andamento = null; for (const f of x.efeitos) if (f.estado === 'fazendo') f.estado = f.feitoAntes ? 'feito' : 'espera'; }); anota(id, `ERRO: ${e.message}`);
  }
  return null;
}

async function fazerEfeito(id, { n, ajuste = null }, { cena, fotos, sinal, registro }) {
  let p = ler(id), e = efeito(p, n); const arquivo = arquivoDoEfeito(n), onde = path.join(cena, arquivo), refazendo = e.estado === 'feito', guardado = refazendo ? fs.readFileSync(onde) : null;
  if (!fs.existsSync(onde)) fs.writeFileSync(onde, STUB);
  fs.writeFileSync(path.join(cena, 'foto.mjs'), `// Antes e depois do efeito em construção: node foto.mjs | node foto.mjs --t 1,4 | node foto.mjs --t 2 --grande\nprocess.env.MBV_MELHORIA = '1';\nawait import(${JSON.stringify(pathToFileURL(path.join(AQUI, 'foto.mjs')).href)});\n`);
  p = muda(id, x => { const y = efeito(x, n); y.feitoAntes = refazendo; y.estado = 'fazendo'; x.atual = n; x.etapa = 'criando'; if (ajuste) y.ajustes = [...(y.ajustes || []), ajuste]; }); e = efeito(p, n);
  registro(ajuste ? `ajustando o efeito ${n}: ${ajuste.slice(0, 80)}` : `o agente está fazendo o efeito ${n}: ${e.nome}`);
  const refs = referencias(), three = pastaDe('three');
  const extra = { cwd: cena, ferramentas: 'Read,Write,Edit,Glob,Grep,Bash(node foto.mjs:*),Bash(ls:*)', leitura: [three, AQUI, ...(refs ? [refs] : [])], minutos: MINUTOS };
  const inteiro = promptEfeito(p, e, { contrato: texto(path.join(AQUI, 'CONTRATO.md')), arquivo, three }) + (refs ? `\n\nA pessoa juntou repositórios para consulta em \`${refs}\` (prontos agora: ${baixados(refs).join(', ') || 'nenhum'}). Antes de escrever, veja se algum ajuda neste efeito. Pode ler a técnica ali; não importe nada de lá. Se adaptar um trecho, diga de onde veio num comentário.` : '');
  const conversa = async (curto, longo) => {
    const s = efeito(ler(id), n).sessao;
    if (s) { try { return await agente(curto, { id, ...extra, sessao: s, retomar: true }); } catch (x) { if (x instanceof Cortado || /minutos e foi parado|limite de uso/.test(x.message)) throw x; anota(id, 'a conversa anterior do agente não abriu: começando outra'); } }
    return agente(longo, { id, ...extra, sessao: crypto.randomUUID() });
  };
  try {
    let pedido = ajuste ? () => conversa(promptAjuste(p, e, ajuste, arquivo), `${inteiro}\n\n## Ajuste pedido pela pessoa no efeito que já existe\n${ajuste}`) : () => agente(inteiro, { id, ...extra, sessao: crypto.randomUUID() });
    for (let tentativa = 1; ; tentativa++) {
      const antes = retratar(cena, [arquivo]); let r;
      try { r = await pedido(); } finally { const mexidos = restaurar(cena, antes, [arquivo]); if (mexidos.length && !cortado(id)) anota(id, `desfeito o que o agente mexeu fora do efeito: ${mexidos.slice(0, 4).join(', ')}`); }
      vivo(id); let resp; try { resp = validaResposta(extrairJSON(r.texto), e); } catch { resp = validaResposta({}, e); }
      muda(id, x => { efeito(x, n).sessao = r.sessao; x.etapa = 'conferindo'; }); registro(`conferindo o efeito ${n}: desligado igual à original, câmera parada no lugar, FPS na mesma posição`);
      let c; const acumulados = p.efeitos.filter(x => x.estado === 'feito' && x.ligado && x.n !== n).map(x => x.n);
      try { c = await conferir({ pasta: cena, p, n, antes: acumulados, destino: fotos, sinal }); } catch (x) { vivo(id); c = { problemas: [x.message] }; }
      vivo(id);
      if (!c.problemas.length) {
        p = muda(id, x => { Object.assign(efeito(x, n), resp, { estado: 'feito', ligado: true, feitoAntes: false, medidas: c.medidas, mudou: c.mudou, com: acumulados, fotos: Date.now() }); x.atual = null; x.etapa = descanso(x); });
        registro(`efeito ${n} pronto: ${c.medidas.antes.fps} → ${c.medidas.depois.fps} FPS`);
        const prox = proximo(p); return p.sozinho && prox && !ajuste ? { tipo: 'efeito', n: prox.n } : null;
      }
      registro(`a conferência reprovou: ${c.problemas.slice(0, 3).join(' · ').slice(0, 300)}`);
      if (tentativa >= TENTATIVAS) throw new Error(`o efeito ${n} não passou na conferência em ${TENTATIVAS} tentativas: ${c.problemas.slice(0, 2).join(' · ')}`);
      muda(id, x => { x.etapa = 'criando'; }); registro(`o agente está corrigindo o efeito ${n}`);
      pedido = () => conversa(promptCorrecao(c.problemas, arquivo), `${inteiro}\n\n## O que está no arquivo foi reprovado\n${promptCorrecao(c.problemas, arquivo)}`);
    }
  } catch (x) { if (guardado && fs.existsSync(cena)) fs.writeFileSync(onde, guardado); throw x; }   // ajuste que não deu certo: volta o efeito que estava bom
}

// ——— salvar numa pasta escolhida ———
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
let vistas = null;
const ferramentas = () => (!vistas || Date.now() - vistas.em > 30000 ? (vistas = { em: Date.now(), chrome: !!acharChrome(), ffmpeg: temComando('ffmpeg'), claude: temComando('claude') }) : vistas);
function estado() {
  const f = ferramentas(), fontes = estadoDasFontes();
  return { cenas: cenas(), formatos: Object.fromEntries(Object.entries(FORMATOS).map(([k, x]) => [k, x.rotulo])), fontes: { three: fontes.three, spark: fontes.spark }, chrome: f.chrome, ffmpeg: f.ffmpeg, claude: f.claude, referencias: referencias(),
    projetos: todos().map(({ log: l, ...p }) => ({ ...p, efeitos: p.efeitos.map(({ sessao, ...e }) => e), log: (l || []).slice(-8), proximo: proximo(p)?.n || null, ocupado: emFila.has(p.id) })) };
}

// ——— HTTP ———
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
    const cookie = /(?:^|;\s*)mbme=([^;]+)/.exec(req.headers.cookie || '')?.[1];
    if (u.searchParams.get('token') === TOKEN) res.setHeader('set-cookie', `mbme=${TOKEN}; HttpOnly; SameSite=Strict; Path=/`);
    else if (cookie !== TOKEN && (req.headers.authorization || '') !== `Bearer ${TOKEN}`) return json(res, 403, { erro: 'sem token' });
  }
  try {
    if (rota === '/api/saude') return json(res, 200, { ok: true });
    if (rota === '/api/estado') return json(res, 200, estado());
    if (rota === '/api/separar' && req.method === 'POST') return json(res, 200, separarPedido((await corpo(req)).pedido));
    if (rota === '/api/projeto/novo' && req.method === 'POST') {
      const c = await corpo(req); let o, dados; try { o = origemDe(c); dados = validaPedido(c, o.duracao); } catch (e) { return json(res, 400, { erro: e.message }); }
      const p = novo(o, dados); pedir(p.id, { tipo: 'efeito', n: 1 }); return json(res, 201, { id: p.id });
    }
    const m = /^\/api\/projeto\/([\w-]+)(?:\/(seguir|ajustar|pular|ligado|sozinho|render|parar|salvar))?$/.exec(rota);
    if (m && idOk(m[1])) {
      const id = m[1], p = ler(id);
      if (!m[2] && req.method === 'GET') return json(res, 200, p);
      if (!m[2] && req.method === 'DELETE') return json(res, 200, { ok: true, parado: remover(id) });
      if (req.method !== 'POST') return json(res, 405, { erro: 'método' });
      if (m[2] === 'parar') return json(res, 200, { ok: true, parado: parar(id) });
      const c = await corpo(req), e = efeito(p, Number(c.n));
      if (m[2] === 'sozinho') { muda(id, x => { x.sozinho = !!c.sim; }); return json(res, 200, { ok: true }); }
      if (m[2] === 'salvar') {
        const origem = path.join(pastaDoProjeto(id), p.video || ''); if (!p.video || !fs.existsSync(origem)) return json(res, 400, { erro: 'o vídeo ainda não foi renderizado' });
        if (escolhendo) return json(res, 409, { erro: 'a janela de escolher pasta já está aberta' });
        escolhendo = true; let pasta; try { pasta = await escolherPasta('Salvar o vídeo em…'); } catch (x) { return json(res, 500, { erro: x.message }); } finally { escolhendo = false; }
        if (!pasta) return json(res, 200, { ok: false, cancelado: true });
        const destino = caminhoLivre(pasta, nomeParaSalvar(p, 'video')); fs.copyFileSync(origem, destino); try { fs.writeFileSync(ULTIMA_PASTA, pasta); } catch {} return json(res, 200, { ok: true, salvo: destino });
      }
      if (emFila.has(id)) return json(res, 409, { erro: 'esta cena está na fila ou em produção: espere ou interrompa' });
      if (m[2] === 'seguir') { const q = proximo(p); if (!q) return json(res, 400, { erro: 'não há mais efeitos para fazer' }); pedir(id, { tipo: 'efeito', n: q.n }); return json(res, 202, { ok: true }); }
      if (m[2] === 'render') { if (!p.capturado) return json(res, 400, { erro: 'a cena ainda não foi capturada' }); pedir(id, { tipo: 'render' }); return json(res, 202, { ok: true }); }
      if (!e) return json(res, 404, { erro: 'não existe este efeito' });
      if (m[2] === 'ligado') { if (e.estado !== 'feito') return json(res, 400, { erro: 'este efeito ainda não está pronto' }); muda(id, x => { efeito(x, e.n).ligado = !!c.sim; }); return json(res, 200, { ok: true }); }
      if (m[2] === 'pular') { if (!['espera', 'pulado'].includes(e.estado)) return json(res, 400, { erro: 'este efeito já foi feito: desligue-o' }); muda(id, x => { const y = efeito(x, e.n); y.estado = y.estado === 'pulado' ? 'espera' : 'pulado'; if (x.etapa !== 'erro') x.etapa = descanso(x); }); return json(res, 200, { ok: true }); }
      const pedido = String(c.pedido || '').trim().slice(0, 2000); if (pedido.length < 4) return json(res, 400, { erro: 'diga o que mudar no efeito' });
      if (e.estado !== 'feito') return json(res, 400, { erro: 'este efeito ainda não está pronto' }); pedir(id, { tipo: 'efeito', n: e.n, ajuste: pedido }); return json(res, 202, { ok: true });
    }
    const v = /^\/vivo\/([\w-]+)(\/.*)$/.exec(rota);
    if (v && idOk(v[1])) return responder(res, v[2], { pasta: pastaDaCena(v[1]), cfg: configDoPalco(ler(v[1])) });
    const a = /^\/projetos\/([\w-]+)\/(fotos\/\d{1,2}-(?:antes|depois)\.png|cena\/referencia\/original-[\d_]+\.png|v\d{1,3}\.mp4)$/.exec(rota);
    if (a && idOk(a[1])) { if (u.searchParams.has('baixar')) res.setHeader('content-disposition', `attachment; filename="${nomeParaSalvar(ler(a[1]), 'video')}"`); return arquivo(res, path.join(pastaDoProjeto(a[1]), a[2])); }
    const f = path.join(UI, rota === '/' ? 'index.html' : path.normalize(rota).replace(/^\/+/, ''));
    if (f.startsWith(UI + path.sep) && fs.existsSync(f) && fs.statSync(f).isFile()) return arquivo(res, f);
    return json(res, 404, { erro: 'não existe' });
  } catch (e) { log('ERRO', rota, e.message); return json(res, 500, { erro: e.message }); }
}).listen(PORTA, '127.0.0.1', () => log(`Estúdio de melhoria do meu-bot-video em http://127.0.0.1:${PORTA}`));

// o que estava no meio quando o servidor caiu volta a um estado de onde se continua
for (const p of todos()) if (['na-fila', 'preparando', 'capturando', 'criando', 'conferindo', 'renderizando'].includes(p.etapa)) muda(p.id, x => { x.atual = null; x.andamento = null; for (const e of x.efeitos) if (e.estado === 'fazendo') e.estado = e.feitoAntes ? 'feito' : 'espera'; x.etapa = 'erro'; x.erro = 'o Estúdio reiniciou no meio do trabalho: peça de novo'; });
