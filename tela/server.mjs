// Estúdio de tela do meu-bot-video: a "pagina" do módulo video-tela (contrato do modulos.json do meu-bot).
// O passo a passo de cada novidade do meu-bot, gravado nas telas do próprio app: o vigia lê cada lançamento de staging,
// o agente escreve o roteiro olhando o app, a gravação dirige o app pelo controle remoto dele, a revisão procura dado
// pessoal, o OpenScreen põe cursor, zooms e textos e exporta. Regras em tela/REGRAS.md.
// Só em 127.0.0.1. Com MODULO_PAGINA_TOKEN (arquivo com o token), recusa pedido sem ?token= ou o cookie.
//   node tela/server.mjs  →  http://127.0.0.1:8867
import http from 'node:http'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { gravar } from './captura.mjs';
import { montar, avisosDeTexto, caixaDoDesfoque, DESTINOS } from './edicao.mjs';
import { acertarDesfoques, desfoquesDoVideo } from './desfoque-tempo.mjs';
import { acaoPerigosa, mudaOApp } from './olhar.mjs';
import { executavel, versaoInstalada, versaoOk, VERSAO_RECOMENDADA } from './openscreen.mjs';
import { stagings, novidadesDe, versaoDoApp, compara } from './lancamentos.mjs';
import { APPS, acessoDoApp, controle } from './controle.mjs';

const TELA = path.dirname(fileURLToPath(import.meta.url)), RAIZ = path.resolve(TELA, '..'), UI = path.join(TELA, 'ui');
const PORTA = Number(process.env.PORTA || 8867);
const TOKEN = process.env.MODULO_PAGINA_TOKEN && fs.existsSync(process.env.MODULO_PAGINA_TOKEN) ? fs.readFileSync(process.env.MODULO_PAGINA_TOKEN, 'utf8').trim() : null;
const casa = p => p.replace(/^~/, os.homedir());
const CFG = JSON.parse(fs.readFileSync(path.join(RAIZ, 'config.json'), 'utf8'));
const DADOS = path.join(casa(process.env.MEU_BOT_VIDEO_DADOS || '~/.local/share/meu-bot-video'), 'tela');
const PROJ = path.join(DADOS, 'projetos'); fs.mkdirSync(PROJ, { recursive: true });
const ENTREGAS = path.join(casa(CFG.entregas || '~/Movies/meu-bot-video'), 'passo-a-passo');
const PATH = `${os.homedir()}/.local/bin:/opt/homebrew/bin:/usr/local/bin:${process.env.PATH}`;
const log = (...a) => console.log(new Date().toLocaleTimeString('pt-BR'), ...a);
process.on('uncaughtException', e => log('ERRO FATAL', e.stack || e.message));
process.on('unhandledRejection', e => log('ERRO PROMESSA', e?.stack || e));

// ——— opções do módulo (o app grava em MODULO_OPCOES; lidas a cada uso) ———
const OPCOES = process.env.MODULO_OPCOES || path.join(os.homedir(), '.local/share/meu-bot/modulos/video-tela/opcoes.json');
function opcao(k, d) { try { const v = JSON.parse(fs.readFileSync(OPCOES, 'utf8'))[k]; return v === undefined || v === '' ? d : v; } catch { return d; } }
const appAlvo = () => { const a = String(opcao('APP', 'meu-bot-staging')); return APPS.includes(a) ? a : 'meu-bot-staging'; };
const destinoPadrao = () => { const d = String(opcao('DESTINO', 'tutorial')); return DESTINOS[d] ? d : 'tutorial'; };
const sim = v => v === true || v === 'true' || v === 1 || v === '1';

// ——— projetos: tela/projetos/<id>/projeto.json + os arquivos da gravação ———
const pastaDe = id => path.join(PROJ, id);
const ler = id => { try { return JSON.parse(fs.readFileSync(path.join(pastaDe(id), 'projeto.json'), 'utf8')); } catch { return null; } };
const grava = p => { fs.mkdirSync(pastaDe(p.id), { recursive: true }); p.atualizado = new Date().toISOString(); fs.writeFileSync(path.join(pastaDe(p.id), 'projeto.json'), JSON.stringify(p, null, 1)); return p; };
const todos = () => fs.readdirSync(PROJ).map(ler).filter(Boolean).sort((a, b) => String(b.criado).localeCompare(String(a.criado)));
const slug = t => String(t || 'passo').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 50) || 'passo';
function novo(dados) {
  const id = `${new Date().toISOString().slice(0, 10)}-${slug(dados.titulo)}-${Math.random().toString(36).slice(2, 6)}`;
  return grava({ id, criado: new Date().toISOString(), etapa: 'roteiro', log: [], avisos: [], app: appAlvo(), destino: destinoPadrao(), ...dados });
}
// o andamento fica no próprio projeto (a página lê de 2 em 2 s)
function anota(id, linha) { const p = ler(id); if (!p) return; p.log = [...(p.log || []), `${new Date().toLocaleTimeString('pt-BR')} ${linha}`].slice(-80); grava(p); log(id, linha); }
function muda(id, f) { const p = ler(id); if (!p) return null; f(p); return grava(p); }

// ——— interromper e remover no meio: o que está rodando por um projeto para ———
// Cada tarefa (escrever o roteiro, produzir o vídeo) entra e sai; parar() e remover() cortam o sinal do projeto: o
// agente dele morre na hora, a gravação para no passo seguinte e o OpenScreen fecha. Interrompido, o projeto fica, parado
// (com o roteiro que já tinha, se tinha); removido, a pasta é apagada (de novo quando a última tarefa sai, porque a
// gravação pode ter escrito nela no caminho).
class Removido extends Error { constructor() { super('removido'); } }
const cortes = new Map();   // id → { n: tarefas rodando, ac: AbortController }
function entra(id) { const c = cortes.get(id) || { n: 0, ac: new AbortController() }; c.n++; cortes.set(id, c); }
function sai(id) { const c = cortes.get(id); if (!c || --c.n > 0) return; cortes.delete(id); if (c.fim === 'remover') fs.rmSync(pastaDe(id), { recursive: true, force: true }); else if (c.fim) assenta(id); }
const sinalDe = id => cortes.get(id)?.ac.signal;
const removido = id => !!sinalDe(id)?.aborted;   // cortado: interrompido ou removido
const vivo = id => { if (removido(id)) throw new Removido(); };
// o projeto interrompido volta a um estado de onde se continua: roteiro pronto para gravar, ou parado à espera de um
const assenta = id => muda(id, x => { x.etapa = x.roteiro ? 'roteiro-pronto' : 'parado'; x.erro = null; });
function parar(id) { const c = cortes.get(id); if (!c || c.fim) return false; anota(id, 'interrompido por você'); c.fim = 'parar'; c.ac.abort(); assenta(id); return true; }
function remover(id) { const c = cortes.get(id); if (c) { c.fim = 'remover'; c.ac.abort(); } fs.rmSync(pastaDe(id), { recursive: true, force: true }); log(id, c ? 'removido no meio: o que rodava por ele foi parado' : 'removido'); return !!c; }

// ——— o agente: Claude Code deste Mac em modo não interativo ———
function agente(prompt, { ferramentas = 'Read', timeout = 10 * 60000, id = null } = {}) {
  return new Promise((ok, falha) => {
    const sinal = id ? sinalDe(id) : null;
    if (sinal?.aborted) return falha(new Removido());
    // grupo próprio: matar leva junto o que o agente abriu (o node tela/olhar.mjs dele)
    const p = spawn('claude', ['-p', '--output-format', 'json', '--allowedTools', ferramentas], { cwd: RAIZ, env: { ...process.env, PATH }, detached: true });
    const mata = () => { try { process.kill(-p.pid, 'SIGTERM'); } catch { try { p.kill('SIGTERM'); } catch {} } };
    let out = '', err = ''; const t = setTimeout(mata, timeout);
    sinal?.addEventListener('abort', mata, { once: true });
    p.stdout.on('data', d => out += d); p.stderr.on('data', d => err += d);
    p.on('error', e => { clearTimeout(t); falha(new Error('não achei o comando claude neste Mac: ' + e.message)); });
    p.on('close', code => { clearTimeout(t); sinal?.removeEventListener('abort', mata); if (sinal?.aborted) return falha(new Removido()); try { const r = JSON.parse(out); if (r.is_error) throw new Error(r.result || 'erro do agente'); ok(String(r.result || '')); } catch (e) { falha(new Error(code ? `o agente parou (código ${code}): ${(err || out).slice(-300)}` : 'resposta do agente ilegível: ' + e.message)); } });
    p.stdin.end(prompt);
  });
}
const extrairJSON = txt => { const m = txt.match(/```(?:json)?\s*([\s\S]*?)```/); return JSON.parse(m ? m[1] : txt.slice(txt.indexOf('{'), txt.lastIndexOf('}') + 1)); };
const regras = () => fs.readFileSync(path.join(TELA, 'REGRAS.md'), 'utf8');

// ——— roteiro ———
const ACOES = ['pagina', 'clicar', 'digitar', 'tecla', 'esperar'];
/** Confere o roteiro que o agente (ou a pessoa) escreveu; devolve { roteiro, avisos } ou lança o erro em português. */
export function validaRoteiro(rt) {
  if (!rt || typeof rt !== 'object') throw new Error('roteiro vazio');
  const passos = Array.isArray(rt.passos) ? rt.passos : [];
  if (!passos.length || passos.length > 8) throw new Error('o roteiro precisa de 1 a 8 passos');
  const confere = (a, onde) => {
    const k = Object.keys(a || {}).filter(x => ACOES.includes(x));
    if (k.length !== 1) throw new Error(`${onde}: cada ação é uma de ${ACOES.join(', ')}`);
    if (a.clicar) { const r = typeof a.clicar === 'string' ? a.clicar : a.clicar.texto; if (r && acaoPerigosa(r)) throw new Error(`${onde}: o Estúdio não clica em "${r}" (muda a conta ou apaga algo)`); if (r && mudaOApp(r)) throw new Error(`${onde}: o Estúdio não clica em "${r}" (cria, renomeia ou pula algo: o app ficaria diferente depois da gravação)`); }
  };
  (rt.preparo || []).forEach((a, i) => confere(a, `preparo, ação ${i + 1}`));
  passos.forEach((p, i) => { if (!Array.isArray(p.acoes) || !p.acoes.length) throw new Error(`passo ${i + 1} sem ações`); p.acoes.forEach((a, j) => confere(a, `passo ${i + 1}, ação ${j + 1}`)); });
  const titulo = String(rt.titulo || '').trim(); if (!titulo) throw new Error('o roteiro precisa de um título');
  return { roteiro: { titulo, mensagem: String(rt.mensagem || ''), preparo: rt.preparo || [], passos: passos.map(p => ({ legenda: String(p.legenda || '').trim(), acoes: p.acoes })) }, avisos: avisosDeTexto(titulo, passos) };
}

function promptRoteiro(p) {
  const d = DESTINOS[p.destino] || DESTINOS.tutorial;
  return `Você escreve o roteiro de um vídeo curto de passo a passo do app ${p.app} (o meu-bot), gravado nas telas do próprio app.
Responda em português do Brasil.

## O que mostrar
${p.origem === 'lancamento' ? `Uma novidade do lançamento ${p.release} do meu-bot (texto das notas da release):\n### ${p.titulo}\n${p.texto}` : `O pedido da pessoa: ${p.pedido}`}

## Como olhar o app (é o app de verdade, aberto neste Mac, com as contas da pessoa)
- \`node tela/olhar.mjs ${p.app} --pagina <página> --foto /tmp/estudio-tela-${p.id}.png\` mostra o texto e os elementos numerados da janela e grava uma foto; depois leia a foto com Read para ver a tela.
- Páginas: tutoriais, acervo, inspector, modulos, conta-google, gmail, computador, navegador. Sem --pagina, a tela atual.
- \`--clicar "Texto do botão"\` clica antes de ler (para chegar a um diálogo ou aba); \`--tecla esc\` fecha. Nunca tente Sair, Remover, Apagar, Enviar, Desligar e afins: o olhar.mjs recusa.
- \`--tecla\` aceita só: enter, tab, esc, backspace, space, up, down, left, right, pageup, pagedown ou um caractere. Atalho com Cmd não existe aqui: clique no botão que faz o mesmo.
- Olhe quantas vezes precisar para achar onde a novidade aparece e o texto exato dos botões. Erro de clique traz os botões que estão na tela: escolha um deles em vez de chutar outro texto.
- **Olhe sem mudar o app.** Não clique em Ignorar, Pular, interruptores nem no nome das abas (duplo clique renomeia): o que você mudar fica mudado e a gravação herda. O que abrir (diálogo, paleta, menu, Configurações), feche com \`--tecla esc\` antes de terminar.
- **O preparo parte de qualquer estado.** Não dependa de botão que só existe por causa do que você clicou olhando (um tour pausado mostra "Retomar"; feito, "Rever"; novo, "Começar"): leve o app ao ponto de partida por um caminho que valha nos três casos, ou mostre outra coisa.
- **O preparo não deixa uma conversa da pessoa na tela**: o que ela escreveu e o que o agente respondeu são dela. Comece numa página (\`{ "pagina": "tutoriais" }\`, por exemplo) e só mostre conversa se o pedido for sobre conversas.
- A barra do topo pode estar recolhida (só "Mostrar a barra" à vista): se um passo usa Buscar ou Configurações, o preparo clica em "Mostrar a barra" antes.
- Depois de abrir algo para mostrar (paleta, menu, diálogo), espere pelo menos 1500 ms antes de fechar: quem assiste precisa ver o que abriu.
- **O roteiro também não muda o app**: a gravação clica de verdade nas contas da pessoa. Nada que cria (Novo, Nova conversa), renomeia, pula, fixa, arquiva, envia ou liga e desliga; termine com tudo fechado como começou. O Estúdio recusa esses cliques.
- **Mostre o que foi pedido, não a interface em volta.** Se o pedido é um tour ou tutorial, os passos seguem o próprio tour: cada passo faz o que o balão daquela etapa pede, e o tour avança sozinho. Etapa que pede para criar algo ("clique em Novo") só aparece: o vídeo termina com o balão dela na tela.

## As regras (siga à risca)
${regras().split('## Captura')[0]}
Destino: ${d.rotulo}, ${d.segundos[0]} a ${d.segundos[1]} s. Cada passo leva uns 3 a 5 s na gravação.

## A resposta: só um JSON, neste formato
\`\`\`json
{ "visivel": true, "motivo": "", "titulo": "até 8 palavras", "mensagem": "uma frase",
  "preparo": [ { "pagina": "modulos" } ],
  "passos": [ { "legenda": "até 6 palavras", "acoes": [ { "clicar": { "texto": "Configurações" } } ] },
              { "legenda": "…", "acoes": [ { "clicar": { "texto": "Aparência" } }, { "esperar": 800 } ] } ] }
\`\`\`
Ações: { "pagina": "<página>" }, { "clicar": { "texto": "<texto do botão>" } } (ou { "n": <número do olhar.mjs> }, ou { "seletor": "<css>" }), { "digitar": { "texto": "…", "seletor": "<css do campo>" } }, { "tecla": "esc" }, { "esperar": <ms> }.
"preparo" deixa o app no estado do primeiro passo antes de gravar (o vídeo abre já ali). Prefira clicar por texto.
Se o olhar.mjs der erro (o app fechou), não invente: responda { "visivel": false, "motivo": "o app não respondeu: <erro>" }.
Se a novidade não aparece nas telas do app deste Mac (é do servidor, do site, do Windows, de uma máquina remota, ou só muda um comportamento invisível), responda { "visivel": false, "motivo": "<por quê, uma frase>" } e nada mais.`;
}

/** O app gravado está aberto e o controle remoto responde? Lança o erro em português se não. */
const noAr = {};   // app → versão que ele mesmo disse na última resposta (vale quando o .app não está em Applications)
async function appNoAr(app) { const a = await controle(app).chama('app'); if (a?.versao) noAr[app] = String(a.versao); return a; }
const versaoDe = app => versaoDoApp(app) || noAr[app] || null;

async function escreverRoteiro(id) {
  const p = muda(id, x => { x.etapa = 'roteiro'; x.erro = null; x.desde = new Date().toISOString(); });
  if (!p) return false;
  anota(id, 'o agente está olhando o app e escrevendo o roteiro');
  entra(id);
  try {
    await appNoAr(p.app);   // sem o app, o agente escreveria de memória: melhor parar e dizer
    const r = extrairJSON(await agente(promptRoteiro(p), { id, ferramentas: `Read,Bash(node tela/olhar.mjs:*)` }));
    if (r.visivel === false) { muda(id, x => { x.etapa = 'fora'; x.motivo = r.motivo || 'não aparece nas telas do app'; }); anota(id, `sem passo a passo: ${r.motivo || 'não aparece nas telas do app'}`); return false; }
    let roteiro, avisos;
    try { ({ roteiro, avisos } = validaRoteiro(r)); }
    catch (e) {   // uma chance de corrigir: o agente vê por que o roteiro foi recusado
      anota(id, `roteiro recusado (${e.message}): o agente corrige`);
      const r2 = extrairJSON(await agente(`${promptRoteiro(p)}\n\n## Seu roteiro anterior foi recusado\nMotivo: ${e.message}\nRoteiro: ${JSON.stringify(r)}\nEscreva outro que respeite a regra.`, { id, ferramentas: `Read,Bash(node tela/olhar.mjs:*)` }));
      if (r2.visivel === false) { muda(id, x => { x.etapa = 'fora'; x.motivo = r2.motivo || 'não aparece nas telas do app'; }); anota(id, `sem passo a passo: ${r2.motivo || 'não aparece nas telas do app'}`); return false; }
      ({ roteiro, avisos } = validaRoteiro(r2));
    }
    muda(id, x => { x.roteiro = roteiro; x.avisos = avisos; x.etapa = 'roteiro-pronto'; });
    anota(id, `roteiro pronto: ${roteiro.passos.length} passos`);
    return true;
  } catch (e) { if (removido(id)) return false; muda(id, x => { x.etapa = 'erro'; x.erro = `roteiro: ${e.message}`; }); anota(id, `ERRO no roteiro: ${e.message}`); return false; }
  finally { sai(id); }
}

// ——— gravar → revisar → montar → conferir → entregar (uma gravação por vez: o app é um só) ———
let filaGravacao = Promise.resolve();
const emFila = new Set();
function pedirGravacao(id) {
  if (emFila.has(id)) return false;
  emFila.add(id); entra(id); muda(id, x => { x.etapa = 'na-fila'; x.erro = null; });
  filaGravacao = filaGravacao.then(() => produzir(id)).catch(() => {}).finally(() => { emFila.delete(id); sai(id); });
  return true;
}

/** Quadros da captura a 1 por segundo, em folhas de 6 (3×2), para o revisor de privacidade. */
function folhasDeRevisao(video, pasta) {
  const dir = path.join(pasta, 'revisao'); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
  const r = spawnSync('ffmpeg', ['-v', 'error', '-i', video, '-vf', 'fps=1,scale=640:-2,tile=3x2', path.join(dir, 'folha-%02d.jpg')], { encoding: 'utf8' });
  if (r.status !== 0) throw new Error(`ffmpeg (folhas de revisão): ${r.stderr.slice(-200)}`);
  return fs.readdirSync(dir).filter(f => f.endsWith('.jpg')).sort().map(f => path.join(dir, f));
}

async function revisar(p, cap, pasta) {
  const folhas = folhasDeRevisao(cap.video, pasta);
  const prompt = `Você revisa a gravação de um passo a passo do app meu-bot antes de ele virar vídeo. Responda em português do Brasil.
As folhas abaixo têm a gravação a 1 quadro por segundo: cada folha tem 6 quadros em 3 colunas e 2 linhas, lidos da esquerda para a direita e de cima para baixo. A folha 1 tem os segundos 0 a 5, a folha 2 os segundos 6 a 11, e assim por diante (folha k, posição i de 0 a 5 = segundo 6×(k−1)+i).
Leia cada folha com Read: ${folhas.join(' ')}

A gravação tem ${Math.round(cap.segundos)} s: células pretas depois disso na última folha são só o fim da folha, não da gravação.
Roteiro (o que devia acontecer, em ordem, com as ações que a gravação fez de propósito): ${JSON.stringify(p.roteiro.passos.map(x => ({ legenda: x.legenda, acoes: x.acoes })))}

Procure:
1. Dado pessoal visível: endereço de e-mail, nome de pessoa, telefone, token, chave, senha, caminho com nome de usuário, conversa, notificação. Para cada um, um desfoque cobrindo o tempo todo em que aparece, com folga de meio segundo antes e depois (só enquanto o dado está na tela).
2. Se cada passo do roteiro aconteceu, na ordem, com o resultado na tela por pelo menos 1 segundo.
3. O que mudou na tela sem estar no roteiro: aba entrando em edição, texto sendo digitado, interruptor mudando, janela trocando, algo abrindo ou fechando sozinho. Isso é interferência (mão de fora) ou efeito colateral, e estraga o vídeo. Não conta o que as ações acima fazem (abrir e fechar a lista, trocar de seção, apertar esc), nem a resposta do próprio app a elas (um tour que avança, uma página que ele abre ao terminar), nem as animações dele (bonequinhos que se mexem, uma onda de cor que cobre a tela por um instante quando o tour acaba). Antes de gravar, o preparo já fez isto: ${JSON.stringify(p.roteiro.preparo || [])}.
Posições em porcentagem do quadro: x e y são o CENTRO da área (0 a 100, x da esquerda, y de cima), w e h a largura e a altura JUSTAS do dado: só as palavras que são o dado (o endereço, o nome), não a linha inteira nem o texto em volta; uma linha de texto tem 1 a 3 pontos de altura. Não dê folga: o Estúdio põe.

Responda só um JSON:
\`\`\`json
{ "borroes": [ { "ini": 3, "fim": 7, "x": 30, "y": 42, "w": 50, "h": 6, "o_que": "e-mail" } ], "passos_ok": true, "problemas": [], "fora_do_roteiro": [] }
\`\`\`
"problemas" e "fora_do_roteiro" levam só o que está errado (uma frase cada, com o segundo); passo que deu certo não entra em lista nenhuma.`;
  const r = extrairJSON(await agente(prompt, { id: p.id, ferramentas: 'Read', timeout: 8 * 60000 }));
  const num = (v, a, b) => Math.min(b, Math.max(a, Number(v) || 0));
  const borroes = (r.borroes || []).map(b => ({ ini: num(b.ini, 0, cap.segundos), fim: num(b.fim, 0, cap.segundos), ...caixaDoDesfoque({ x: num(b.x, 0, 100), y: num(b.y, 0, 100), w: num(b.w, 0, 100), h: num(b.h, 0, 100) }), o_que: String(b.o_que || '') })).filter(b => b.fim > b.ini);
  const fora = (r.fora_do_roteiro || []).map(String);
  return { borroes, problemas: [...(r.problemas || []).map(String), ...fora.map(t => `fora do roteiro: ${t}`)], passosOk: r.passos_ok !== false, fora };
}

function conferir(final, destino) {
  const d = DESTINOS[destino] || DESTINOS.tutorial, avisos = [];
  const r = spawnSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height:format=duration,size', '-of', 'json', final], { encoding: 'utf8' });
  const j = JSON.parse(r.stdout || '{}'), s = j.streams?.[0] || {}, dur = Number(j.format?.duration), mb = Number(j.format?.size) / 1048576;
  if (!(dur > 0)) throw new Error('o vídeo exportado não abre (ffprobe)');
  if (dur < d.segundos[0] || dur > d.segundos[1]) avisos.push(`duração ${dur.toFixed(1)} s, fora de ${d.segundos[0]}–${d.segundos[1]} s para ${d.rotulo}`);
  if (mb > d.mb) avisos.push(`${mb.toFixed(1)} MB, acima de ${d.mb} MB para ${d.rotulo}`);
  return { largura: s.width, altura: s.height, segundos: +dur.toFixed(1), mb: +mb.toFixed(1), avisos };
}

const TENTATIVAS = 3;
const perfeita = rev => rev.passosOk && rev.problemas.length === 0;
/** O pedido de correção: o prompt do roteiro, mais o roteiro que falhou e o que a revisão viu na gravação dele. */
function promptCorrecao(p, rev) {
  return `${promptRoteiro(p)}

## A gravação deste roteiro não ficou perfeita
Roteiro gravado: ${JSON.stringify(p.roteiro)}
O que deu errado (do revisor, nos quadros, ou da própria gravação):
${rev.problemas.map(t => `- ${t}`).join('\n')}
Olhe o app de novo e devolva o roteiro corrigido (mesmo formato), para que cada passo aconteça na tela e nada fora dele.`;
}

async function produzir(id) {
  const p = ler(id); if (!p?.roteiro || removido(id)) return;
  muda(id, x => { x.desde = new Date().toISOString(); });   // o relógio do andamento conta daqui
  // cada linha do andamento é também o ponto em que um projeto removido para (a gravação anota a cada passo)
  const pasta = pastaDe(id), registro = l => { vivo(id); anota(id, l); };
  try {
    // Perfeita = todos os passos na tela e nada fora do roteiro. Senão o agente corrige o roteiro (ou só regrava, se
    // os passos deram certo e foi mão de fora) e grava de novo, até TENTATIVAS vezes; a última sai com os problemas nos avisos.
    let cap, rev, roteiro = p.roteiro;
    for (let tentativa = 1; ; tentativa++) {
      muda(id, x => { x.etapa = 'gravando'; x.video = null; x.folha = null; x.tentativa = tentativa; });
      registro(`gravando no ${p.app}${tentativa > 1 ? ` (tentativa ${tentativa} de ${TENTATIVAS})` : ''} (o app mexe sozinho; não use a janela até acabar)`);
      try { cap = await gravar({ app: p.app, ...roteiro }, pasta, { log: registro }); }
      catch (e) {
        // Uma ação do roteiro falhou no meio (botão que não está na tela, nome que muda com o estado do app): vira
        // problema da tentativa e o agente corrige o roteiro com o erro, que já traz os botões que estavam na tela.
        // App fechado ou última tentativa: erro de verdade.
        vivo(id); await appNoAr(p.app);
        if (tentativa >= TENTATIVAS) throw e;
        cap = null; rev = { borroes: [], passosOk: false, problemas: [`a gravação parou numa ação do roteiro: ${e.message}`], fora: [] };
        registro(`tentativa ${tentativa} parou: ${e.message}`);
      }
      if (cap) {
        muda(id, x => { x.etapa = 'revisando'; x.captura = { segundos: +cap.segundos.toFixed(1), qps: Math.round(cap.qps) }; });
        registro('revisando a gravação: dado pessoal, passos e o que fugiu do roteiro');
        rev = await revisar({ ...p, roteiro }, cap, pasta);
      }
      // O app viu mão de fora (clique, tecla ou rolagem de verdade que não veio do controle): não é perfeita.
      if (cap?.fora?.length) rev = { ...rev, problemas: [...rev.problemas, `fora do roteiro: alguém mexeu na janela ${cap.fora.length} vez(es) durante a gravação`] };
      if (cap && perfeita(rev)) { registro(`gravação perfeita na tentativa ${tentativa}`); break; }
      registro(`tentativa ${tentativa} não ficou perfeita: ${rev.problemas.slice(0, 3).join(' · ')}`);
      if (tentativa >= TENTATIVAS) break;
      if (rev.passosOk) { registro('os passos deram certo, só algo de fora atrapalhou: gravando de novo com o mesmo roteiro'); continue; }
      muda(id, x => { x.etapa = 'roteiro'; });
      registro('o agente está corrigindo o roteiro com o que a revisão viu');
      roteiro = validaRoteiro(extrairJSON(await agente(promptCorrecao({ ...p, roteiro }, rev), { id, ferramentas: `Read,Bash(node tela/olhar.mjs:*)` }))).roteiro;
      muda(id, x => { x.roteiro = roteiro; });
    }
    // a hora de cada desfoque sai da gravação: o revisor lê 1 quadro por segundo e erra a borda (desfoque-tempo.mjs)
    // desfoque é opção (DESFOCAR), desligada de fábrica: sem ela o vídeo sai limpo e o que a revisão viu vira aviso
    const priv = desfoquesDoVideo(rev.borroes, sim(opcao('DESFOCAR', false)));
    if (priv.avisos.length) registro(`sem desfoque (opção desligada): ${priv.avisos.join(' · ')}`);
    rev.borroes = acertarDesfoques(cap.video, priv.borroes, cap.segundos, registro);
    if (rev.borroes.length) registro(`desfoque em ${rev.borroes.length} ponto(s): ${rev.borroes.map(b => `${b.o_que} ${b.ini}–${b.fim} s`).join(', ')}`);
    muda(id, x => { x.etapa = 'montando'; x.revisao = rev; });
    const m = await montar({ pasta, cap, titulo: p.roteiro.titulo, destino: p.destino, borroes: rev.borroes, log: registro, sinal: sinalDe(id) });
    vivo(id);
    const c = conferir(m.final, p.destino);
    fs.mkdirSync(ENTREGAS, { recursive: true });
    const entregue = path.join(ENTREGAS, `${id}.mp4`); fs.copyFileSync(m.final, entregue);
    muda(id, x => { x.etapa = 'pronto'; x.video = 'final.mp4'; x.folha = m.folha ? 'folha.jpg' : null; x.entregue = entregue; x.conferencia = c; x.avisos = [...(x.avisos || []).filter(a => !/^(duração|revisão)/.test(a)), ...c.avisos, ...(perfeita(rev) ? [] : [`revisão: não ficou perfeita em ${TENTATIVAS} tentativas`]), ...(rev.passosOk ? [] : ['revisão: nem todos os passos apareceram']), ...priv.avisos.map(t => `revisão: ${t}`), ...rev.problemas.map(t => `revisão: ${t}`)]; });
    registro(`pronto: ${c.segundos} s, ${c.largura}×${c.altura}, ${c.mb} MB → ${entregue}`);
  } catch (e) { if (removido(id)) return; muda(id, x => { x.etapa = 'erro'; x.erro = e.message; }); registro(`ERRO: ${e.message}`); }
}

// ——— o vigia: cada lançamento de staging vira um passo a passo por novidade ———
const VISTOS = path.join(DADOS, 'vistos.json');
const vistos = () => { try { return JSON.parse(fs.readFileSync(VISTOS, 'utf8')); } catch { return {}; } };
let vigia = { ultimaVez: null, estado: 'ainda não olhou', erro: null }, olhando = false;
async function verificarLancamentos() {
  if (olhando) return; olhando = true;
  try {
    const app = appAlvo(), lista = stagings(), v = vistos();
    vigia = { ...vigia, ultimaVez: new Date().toISOString(), erro: null };
    if (!lista.length) { vigia.estado = 'nenhum staging publicado'; return; }
    // primeira vez: começa pelo mais recente (não refaz o histórico inteiro)
    const ultimo = v.ultimo || (lista[1]?.tag ?? null);
    const novos = lista.filter(r => !ultimo || compara(r.versao, ultimo.replace(/^v/, '')) > 0).reverse();
    vigia.esperaApp = null;
    if (novos.length) { try { await appNoAr(app); } catch (e) { vigia.estado = `${novos[0].tag} saiu; esperando o ${app} abrir (${e.message})`; vigia.esperaApp = app; return; } }
    const instalada = versaoDe(app);
    if (!novos.length) { vigia.estado = `em dia: ${lista[0].tag} (${app} ${instalada || 'não instalado'})`; return; }
    for (const r of novos) {
      if (!instalada || compara(instalada, r.versao) < 0) { vigia.estado = `${r.tag} saiu; esperando o ${app} se atualizar (está em ${instalada || '?'})`; break; }
      const itens = novidadesDe(r.tag, lista);
      log(`lançamento ${r.tag}: ${itens.length} novidade(s)`);
      // retoma: novidade que já tem projeto só volta se deu erro; app fechado no meio = o lançamento fica para a próxima volta
      let pendente = false;
      for (const it of itens) {
        let p = todos().find(x => x.release === r.tag && x.titulo === it.titulo);
        if (p && p.etapa !== 'erro') continue;
        try { await appNoAr(app); } catch { pendente = true; break; }
        if (!p) p = novo({ origem: 'lancamento', release: r.tag, titulo: it.titulo, texto: it.texto, app });
        const ok = await escreverRoteiro(p.id);
        if (!ok && ler(p.id)?.etapa === 'erro') { pendente = true; continue; }
        if (ok && sim(opcao('GRAVAR_SOZINHO', true))) pedirGravacao(p.id);
      }
      if (pendente) { vigia.estado = `${r.tag}: falta terminar (o ${app} fechou ou deu erro); tento de novo na próxima volta`; break; }
      fs.writeFileSync(VISTOS, JSON.stringify({ ultimo: r.tag, em: new Date().toISOString() }));
      vigia.estado = `${r.tag}: ${itens.length} novidade(s) viraram projeto`;
    }
  } catch (e) { vigia.erro = e.message; log('vigia:', e.message); }
  finally { olhando = false; }
}
const minutos = () => Math.max(0, Number(opcao('VIGIAR_MIN', 30)) || 0);
let relogio = null;
function armarVigia() { clearInterval(relogio); relogio = null; if (minutos() > 0) relogio = setInterval(verificarLancamentos, minutos() * 60000); }
armarVigia(); if (minutos() > 0) setTimeout(verificarLancamentos, 20000);
// Parado em "esperando o app abrir": não espera a próxima volta (até 30 min com a mensagem velha na tela). Pergunta ao
// controle do app de 15 em 15 s e, quando ele responde (ou a pessoa trocou o app gravado), olha os lançamentos de novo.
const ESPERA_APP_MS = Number(process.env.ESPERA_APP_MS) || 15000;
setInterval(async () => {
  const app = vigia.esperaApp; if (!app || olhando || minutos() <= 0) return;
  if (appAlvo() === app) { try { await appNoAr(app); } catch { return; } }
  if (vigia.esperaApp === app && !olhando) { vigia.esperaApp = null; verificarLancamentos(); }   // se ainda faltar o app, a volta marca de novo
}, ESPERA_APP_MS).unref();

// ——— estado para a página ———
function estado() {
  const app = appAlvo(), exe = executavel(), v = versaoInstalada(exe);
  let controle = null; try { acessoDoApp(app); controle = 'ligado'; } catch (e) { controle = e.message; }
  return {
    app, versaoDoApp: versaoDe(app), controle, destino: destinoPadrao(), destinos: Object.fromEntries(Object.entries(DESTINOS).map(([k, d]) => [k, d.rotulo])),
    openscreen: { instalado: !!exe, versao: v, ok: versaoOk(v), recomendada: VERSAO_RECOMENDADA },
    vigia: { ultimaVez: vigia.ultimaVez, estado: vigia.estado, erro: vigia.erro, minutos: minutos(), ultimo: vistos().ultimo || null, gravarSozinho: sim(opcao('GRAVAR_SOZINHO', true)) },
    entregas: ENTREGAS, projetos: todos().map(({ log: l, ...p }) => ({ ...p, log: (l || []).slice(-6) })),
  };
}

// ——— HTTP ———
const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.mp4': 'video/mp4', '.jpg': 'image/jpeg', '.png': 'image/png', '.json': 'application/json' };
const json = (res, s, o) => { res.writeHead(s, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }); res.end(JSON.stringify(o)); };
const corpo = req => new Promise(ok => { let b = ''; req.on('data', d => { b += d; if (b.length > 2e6) req.destroy(); }); req.on('end', () => { try { ok(b ? JSON.parse(b) : {}); } catch { ok({}); } }); });
function arquivo(req, res, f) {
  if (!fs.existsSync(f)) return json(res, 404, { erro: 'não existe' });
  const tam = fs.statSync(f).size, tipo = TIPOS[path.extname(f)] || 'application/octet-stream', m = /bytes=(\d*)-(\d*)/.exec(req.headers.range || '');
  if (m) { const ini = m[1] ? +m[1] : 0, fim = m[2] ? Math.min(+m[2], tam - 1) : tam - 1; res.writeHead(206, { 'content-type': tipo, 'content-range': `bytes ${ini}-${fim}/${tam}`, 'accept-ranges': 'bytes', 'content-length': fim - ini + 1 }); return fs.createReadStream(f, { start: ini, end: fim }).pipe(res); }
  res.writeHead(200, { 'content-type': tipo, 'content-length': tam, 'accept-ranges': 'bytes', 'cache-control': 'no-store' }); fs.createReadStream(f).pipe(res);
}
const idOk = id => /^[\w-]{5,90}$/.test(id) && fs.existsSync(path.join(pastaDe(id), 'projeto.json'));

http.createServer(async (req, res) => {
  const u = new URL(req.url, 'http://x'), rota = u.pathname;
  if (TOKEN) {
    const cookie = /(?:^|;\s*)mbt=([^;]+)/.exec(req.headers.cookie || '')?.[1];
    if (u.searchParams.get('token') === TOKEN) res.setHeader('set-cookie', `mbt=${TOKEN}; HttpOnly; SameSite=Strict; Path=/`);
    else if (cookie !== TOKEN && (req.headers.authorization || '') !== `Bearer ${TOKEN}`) return json(res, 403, { erro: 'sem token' });
  }
  try {
    if (rota === '/api/saude') return json(res, 200, { ok: true });
    if (rota === '/api/estado') return json(res, 200, estado());
    if (rota === '/api/lancamentos/verificar' && req.method === 'POST') { verificarLancamentos(); return json(res, 202, { ok: true }); }
    if (rota === '/api/projeto/novo' && req.method === 'POST') {
      const b = await corpo(req), pedido = String(b.pedido || '').trim().slice(0, 2000);
      if (pedido.length < 8) return json(res, 400, { erro: 'conte em uma frase o que o vídeo deve mostrar' });
      const p = novo({ origem: 'pedido', pedido, titulo: pedido.slice(0, 60), destino: DESTINOS[b.destino] ? b.destino : destinoPadrao() });
      escreverRoteiro(p.id); return json(res, 201, p);
    }
    let m = /^\/api\/projeto\/([\w-]+)(?:\/(roteiro|gravar|parar))?$/.exec(rota);
    if (m && idOk(m[1])) {
      const id = m[1];
      if (!m[2] && req.method === 'GET') return json(res, 200, ler(id));
      if (!m[2] && req.method === 'DELETE') return json(res, 200, { ok: true, parado: remover(id) });   // no meio também: para o que roda por ele
      // interrompido há instantes: a gravação ainda está devolvendo o app (para no passo seguinte)
      if ((m[2] === 'roteiro' || m[2] === 'gravar') && req.method === 'POST' && removido(id)) return json(res, 409, { erro: 'ainda parando o que rodava: tente de novo em instantes' });
      if (m[2] === 'roteiro' && req.method === 'POST') { escreverRoteiro(id); return json(res, 202, { ok: true }); }
      if (m[2] === 'roteiro' && req.method === 'PUT') {
        const b = await corpo(req);
        try { const { roteiro, avisos } = validaRoteiro(b.roteiro); return json(res, 200, muda(id, x => { x.roteiro = roteiro; x.avisos = avisos; x.etapa = 'roteiro-pronto'; if (DESTINOS[b.destino]) x.destino = b.destino; })); }
        catch (e) { return json(res, 400, { erro: e.message }); }
      }
      if (m[2] === 'parar' && req.method === 'POST') return json(res, 200, { ok: true, parado: parar(id) });
      if (m[2] === 'gravar' && req.method === 'POST') { if (!ler(id).roteiro) return json(res, 400, { erro: 'ainda sem roteiro' }); pedirGravacao(id); return json(res, 202, { ok: true }); }
    }
    m = /^\/projetos\/([\w-]+)\/(final\.mp4|folha\.jpg|captura\.mp4)$/.exec(rota);
    if (m && idOk(m[1])) return arquivo(req, res, path.join(pastaDe(m[1]), m[2]));
    const f = path.join(UI, rota === '/' ? 'index.html' : path.normalize(rota).replace(/^\/+/, ''));
    if (f.startsWith(UI) && fs.existsSync(f) && fs.statSync(f).isFile()) return arquivo(req, res, f);
    return json(res, 404, { erro: 'não existe' });
  } catch (e) { log('ERRO', rota, e.message); return json(res, 500, { erro: e.message }); }
}).listen(PORTA, '127.0.0.1', () => log(`Estúdio de tela do meu-bot-video em http://127.0.0.1:${PORTA}`));

// projeto que estava no meio quando o servidor caiu volta a um estado de onde se continua
for (const p of todos()) if (['gravando', 'revisando', 'montando', 'na-fila'].includes(p.etapa)) muda(p.id, x => { x.etapa = 'roteiro-pronto'; x.erro = 'o Estúdio reiniciou no meio da gravação: grave de novo'; });
for (const p of todos()) if (p.etapa === 'roteiro' && !p.roteiro) muda(p.id, x => { x.etapa = 'erro'; x.erro = 'o Estúdio reiniciou enquanto o roteiro era escrito: peça de novo'; });
