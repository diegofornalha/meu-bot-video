// Estúdio de vídeo do meu-bot-video: a "pagina" do módulo video-cartoon (contrato do modulos.json do meu-bot).
// Só em 127.0.0.1. Com MODULO_PAGINA_TOKEN (arquivo com o token), recusa pedido sem ?token= ou o cookie.
// Sem dependências: node pagina/server.mjs  →  http://127.0.0.1:8865
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { spawn, execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
const require_exec = (c, a) => execFileSync(c, a, { encoding: 'utf8' });
import { fileURLToPath } from 'node:url';
import { lerMinutagem, minutagemDe, normalizaTempos, cenasLigadas, ajustarAoAlvo } from './minutagem.mjs';
import { limite, quemEntra, naFrente, faseDaFila, lerFila } from './vagas.mjs';
import { falar, temposComVoz, validaVoz, validaFalas, vozPronta, vozesDe, FOLGA, LIMITE_FALA } from './voz.mjs';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const UI = path.join(RAIZ, 'pagina', 'ui');
const PORTA = Number(process.env.PORTA || 8865);
const TOKEN = process.env.MODULO_PAGINA_TOKEN && fs.existsSync(process.env.MODULO_PAGINA_TOKEN) ? fs.readFileSync(process.env.MODULO_PAGINA_TOKEN, 'utf8').trim() : null;
const CFG = JSON.parse(fs.readFileSync(path.join(RAIZ, 'config.json'), 'utf8'));
const casa = p => p.replace(/^~/, process.env.HOME);
const LEMO = casa(CFG.lemo), KIT = casa(CFG.kit);
// DADOS: o que é da pessoa ou é gerado (projetos, gostos, motores montados, .venv) mora FORA do repositório, para que
// baixar o módulo de novo (o app clona de novo quando o git pull falha) nunca apague trabalho. Na primeira subida a
// pasta nasce com o que veio no repositório; motor novo do repositório entra a cada subida, sem sobrescrever o que já está lá.
const DADOS = casa(process.env.MEU_BOT_VIDEO_DADOS || '~/.local/share/meu-bot-video');
fs.mkdirSync(DADOS, { recursive: true });
for (const d of ['projetos', 'gostos']) if (!fs.existsSync(path.join(DADOS, d))) { try { fs.cpSync(path.join(RAIZ, d), path.join(DADOS, d), { recursive: true }); } catch { fs.mkdirSync(path.join(DADOS, d), { recursive: true }); } }
{ const de = path.join(RAIZ, 'estilos', 'motores'), para = path.join(DADOS, 'motores'); fs.mkdirSync(para, { recursive: true });
  for (const slug of (fs.existsSync(de) ? fs.readdirSync(de) : [])) if (!fs.existsSync(path.join(para, slug)) && fs.statSync(path.join(de, slug)).isDirectory()) fs.cpSync(path.join(de, slug), path.join(para, slug), { recursive: true }); }
// Motor que já está nos dados e saiu melhorado no repositório: troca quando a `versao` do estilo.json do repositório é maior
// (o antigo fica em copias/). Motor montado por agente neste Mac e que não existe no repositório nunca é tocado.
{ const de = path.join(RAIZ, 'estilos', 'motores'), para = path.join(DADOS, 'motores'), ver = d => { try { return Number(JSON.parse(fs.readFileSync(path.join(d, 'estilo.json'), 'utf8')).versao) || 1; } catch { return 0; } };
  for (const slug of (fs.existsSync(de) ? fs.readdirSync(de) : [])) { const a = path.join(de, slug), b = path.join(para, slug);
    if (!fs.existsSync(path.join(a, 'estilo.json')) || !fs.existsSync(b) || !(ver(a) > ver(b))) continue;
    try { const copia = path.join(DADOS, 'copias', `${slug}-v${ver(b)}-${new Date().toISOString().slice(0, 10)}`);
      if (!fs.existsSync(copia)) fs.cpSync(b, copia, { recursive: true, filter: f => !/\/(out|conferencia[^/]*)(\/|$)/.test(f) });
      fs.rmSync(b, { recursive: true, force: true }); fs.cpSync(a, b, { recursive: true }); console.log(`motor ${slug} atualizado para a versão ${ver(a)} (o anterior ficou em ${copia})`);
    } catch (e) { console.log(`não atualizei o motor ${slug}: ${e.message}`); } } }
// Python do render e da verificação: o .venv dos dados (o instalar.sh cria), senão o do repositório (desenvolvimento).
const PY = [path.join(DADOS, '.venv/bin/python'), path.join(RAIZ, '.venv/bin/python')].find(x => fs.existsSync(x)) || path.join(DADOS, '.venv/bin/python');
const VIRALSTICK = casa(CFG.viralstick || '~/Desktop/video-mkt-meu-bot/filmes/v15-viralstick');   // gerador de trilha (audio/music.py)
const log = (...a) => console.log(new Date().toLocaleTimeString('pt-BR'), ...a);
process.on('uncaughtException', e => log('ERRO FATAL', e.stack || e.message));
process.on('unhandledRejection', e => log('ERRO PROMESSA', e?.stack || e));
const ler = (p, d = '') => { try { return fs.readFileSync(path.join(p.startsWith('gostos/') || p.startsWith('projetos/') ? DADOS : RAIZ, p), 'utf8'); } catch { return d; } };
const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.mp4': 'video/mp4', '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.json': 'application/json' };

// ——— o agente: Claude Code deste Mac em modo não interativo ———
// Vários vídeos ao mesmo tempo: até AGENTES_MAX pedidos ao agente rodam juntos (ideias de um vídeo, roteiro de outro);
// o que passar disso espera a vez em vez de ser recusado. O tempo limite conta a partir de quando o pedido começa.
const AGENTES_MAX = Math.max(1, Number(process.env.MEU_BOT_VIDEO_AGENTES) || 3);
let agentesEmCurso = 0; const esperaDoAgente = [];
const vezDoAgente = () => new Promise(ok => { if (agentesEmCurso < AGENTES_MAX) { agentesEmCurso++; ok(); } else esperaDoAgente.push(ok); });
const soltaAgente = () => { const prox = esperaDoAgente.shift(); if (prox) prox(); else agentesEmCurso--; };
async function agente(prompt, opt = {}) { await vezDoAgente(); try { return await umAgente(prompt, opt); } finally { soltaAgente(); } }
function umAgente(prompt, { timeout = 240000, ferramentas = null } = {}) {
  return new Promise((ok, falha) => {
    const p = spawn('claude', ['-p', '--output-format', 'json', ...(ferramentas ? ['--allowedTools', ferramentas] : [])], { cwd: RAIZ, env: { ...process.env, PATH: `${process.env.HOME}/.local/bin:/opt/homebrew/bin:/usr/local/bin:${process.env.PATH}` } });
    let out = '', err = '';
    const t = setTimeout(() => { p.kill('SIGTERM'); }, timeout);
    p.stdout.on('data', d => out += d); p.stderr.on('data', d => err += d);
    p.on('error', e => { clearTimeout(t); falha(new Error('não achei o comando claude neste Mac: ' + e.message)); });
    p.on('close', code => {
      clearTimeout(t);
      try { const r = JSON.parse(out); if (r.is_error) throw new Error(r.result || 'erro do agente'); ok(String(r.result || '')); }
      catch (e) { log('AGENTE falhou', code, (err || out).slice(-200).replace(/\n/g, ' ')); falha(new Error(code ? `o agente parou (código ${code}): ${(err || out).slice(-400)}` : 'resposta do agente ilegível: ' + e.message)); }
    });
    p.stdin.end(prompt);
  });
}
const extrairJSON = txt => { const m = txt.match(/```(?:json)?\s*([\s\S]*?)```/); const s = m ? m[1] : txt.slice(txt.indexOf('{'), txt.lastIndexOf('}') + 1); return JSON.parse(s); };
// ——— estilos e motores ———
const MOTORES = path.join(DADOS, 'motores');
const catalogo = () => JSON.parse(ler('estilos/catalogo.json', '[]'));
const motorInfo = slug => { try { return JSON.parse(fs.readFileSync(path.join(MOTORES, slug, 'estilo.json'), 'utf8')); } catch { return null; } };
const motorPronto = slug => motorInfo(slug)?.pronto === true;
// O motor de um projeto: a cópia com o cenário criado para ele (etapa Cenário), se estiver pronta; senão o do estilo.
const motorDe = p => p?.cenario?.estado === 'pronto' && p.cenario.motor && motorPronto(p.cenario.motor) ? p.cenario.motor : (p?.estilo || 'cartoon-3d');
const estiloDe = slug => catalogo().find(e => e.slug === slug);
const usosEstilo = () => ler('gostos/estilos-usados.jsonl').trim().split('\n').filter(Boolean).map(l => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean);
const ultimosEstilos = (n = 3) => [...new Set(usosEstilo().reverse().map(x => x.estilo))].slice(0, n);
const styleMd = (slug, n = 3500) => { try { return fs.readFileSync(path.join(LEMO, 'styles', slug, 'STYLE.md'), 'utf8').slice(0, n); } catch { return ''; } };
function capacidadesDe(slug) {
  const info = motorInfo(slug), e = estiloDe(slug) || { nome: slug, linha: '' };
  if (info?.pronto && info.capacidades) return `ESTILO: ${e.nome}. O MOTOR DESTE ESTILO SABE FAZER:\n${info.capacidades}`;
  return `ESTILO: ${e.nome} — ${e.linha}\nO motor deste estilo ainda vai ser montado. Ele seguirá a estrutura do meu-bot (gancho e dor do dono em ações físicas,
virada com a frase digitada e os agentes trabalhando, cartão "Aguardando você", alívio, cartão final) com o visual abaixo.
REGRAS DO ESTILO (resumo do STYLE.md):\n${styleMd(slug, 2500)}`;
}
// ——— estruturas de história (jornada do herói, antes/depois…) ———
const estruturas = () => JSON.parse(ler('estruturas/estruturas.json', '[]'));
const estruturaDe = id => estruturas().find(e => e.id === id);
const ultimasEstruturas = (n = 2) => [...new Set(projetos().map(p => p.estrutura).filter(x => x && x !== 'livre'))].slice(0, n);
function textoEstrutura(id) {
  const e = estruturaDe(id);
  if (!e || id === 'livre') return `ESTRUTURA DA HISTÓRIA: livre. Escolha a estrutura narrativa que melhor servir ao pedido (jornada do herói, antes e depois,
problema-agitação-solução, um dia na vida, contraste com o vizinho, contagem regressiva, mistério, fábula…), uma diferente para cada história, e diga qual no campo "estrutura".`;
  return `ESTRUTURA DA HISTÓRIA (obrigatória): ${e.nome} — ${e.linha}
Batidas, condensadas para ~50 s e contadas só com imagem:\n${e.batidas.map((b, i) => `${i + 1}. ${b}`).join('\n')}
As histórias seguem estas batidas (variando personagens, situações e piadas), sempre dentro do que o motor sabe fazer.`;
}
// elenco fixo da série (gostos/elenco.json): os mesmos personagens e cores em todos os estilos
const elenco = () => { try { return JSON.parse(ler('gostos/elenco.json', '{}')).personagens || []; } catch { return []; } };
const textoElenco = () => { const e = elenco(); return e.length ? `ELENCO FIXO DA SÉRIE (use estes personagens, nomes e cores, salvo se o pedido disser outra coisa):
${e.map(x => `- ${x.papel}: ${x.nome || ''} — ${x.descricao || ''} · cores ${JSON.stringify(x.cores || {})}`).join('\n')}` : ''; };
const avaliacoes = (n = 40) => ler('gostos/avaliacoes.jsonl').trim().split('\n').filter(Boolean).slice(-n).join('\n');

const MOTOR_HOJE = `O motor de vídeo hoje sabe montar UM cenário: um escritório (duas salas lado a lado com porta entre elas, janela com a cidade,
estante, relógio na parede, ventilador, mesa com notebook, telefone fixo, café, sanduíche, pilha de pastas) com personagens
2D cabeça-de-feijão (o dono, um vizinho/concorrente, clientes, a cliente Ana) e os agentes azuis do meu-bot ("mb" na barriga).
Cenas prontas: e-mails entrando pela janela; caixa de entrada transbordando; tempestade de WhatsApp; telefone tocando;
pilha de processos crescendo e desabando; contas bagunçadas e boletos voando; café derramando; cliente esperando irritado
com "!"; vizinho indo embora feliz às 18h; dono cansado e dormindo na mesa; dono escreve uma frase e os agentes saem do
notebook; agentes atendem WhatsApp, lançam no financeiro (moedas no pote), anotam no CRM, organizam os e-mails; cartão
"Aguardando você" com Confirmar; dono vai embora feliz; agentes trabalhando à noite; cartão final.
Ideias que precisem de outro cenário (rua, loja, consultório, carro…) são possíveis, mas marque "precisaDeCenarioNovo": true.`;

function promptIdeias(frase, estilo = 'cartoon-3d', estrutura = 'livre') {
  return `Você é o roteirista do meu-bot-video: vídeos de divulgação do meu-bot no estilo "${estiloDe(estilo)?.nome || estilo}", só com música e efeitos sonoros,
SEM narração e SEM legenda (a história tem que ser entendida só pela imagem e por textos que aparecem dentro da cena,
como telas de celular, placas e cartões).

O PEDIDO DA PESSOA: "${frase}"

O PRODUTO (não invente nada além disto):
${ler('docs/produto.md')}

O QUE A PESSOA CONSIDERA BOM (memória de gostos; siga isto à risca):
${ler('gostos/GOSTOS.md')}

AVALIAÇÕES RECENTES (uma por linha, JSON; nota 1 = gostou, -1 = não gostou):
${avaliacoes() || '(nenhuma ainda)'}

${capacidadesDe(estilo)}

${textoEstrutura(estrutura)}

${textoElenco()}

Proponha 3 histórias DIFERENTES entre si para esse pedido. Cada uma tem: um gancho visual nos primeiros 3 segundos,
a dor do dono mostrada em ações físicas concretas (cada ação vira uma cena), a virada com os agentes do meu-bot
(só funções reais do produto), um final e o porquê de achar que a pessoa vai gostar, citando os gostos dela.

Em "cenario" diga em poucas palavras ONDE a história se passa (ex.: "consultório de dentista", "oficina mecânica", "escritório").
Se esse lugar não é um dos que o motor deste estilo já mostra (veja acima), marque "precisaDeCenarioNovo": true: a pessoa
pode pedir que o cenário seja criado antes do roteiro.

Responda SÓ com um bloco \`\`\`json, neste formato:
{"ideias":[{"titulo":"…","estrutura":"nome da estrutura usada","nicho":"…","gancho":"…","dor":["…","…"],"virada":"…","final":"…","duracao":55,"cenario":"…","precisaDeCenarioNovo":false,"porque":"…"}]}`;
}

function promptResumo() {
  return `Você cuida da memória de gostos do meu-bot-video. Abaixo está o GOSTOS.md atual e as avaliações que a pessoa deu
no app. Reescreva o GOSTOS.md incorporando o que as avaliações ensinam (o que repetir, o que evitar), mantendo tudo o que
continua válido, as regras fixas e o mesmo estilo curto em português. Não invente gostos que as avaliações não mostram.
Avaliações com alvo "video" julgam o vídeo pronto (estilo em ref.estilo); as de alvo "video-momento" trazem um ajuste preso a um
segundo do vídeo (ref.t): transforme os que se repetem em regras visuais concretas (tamanho, ritmo, texto, cor), dizendo o estilo quando for de um só.

GOSTOS.md ATUAL:
${ler('gostos/GOSTOS.md')}

AVALIAÇÕES:
${avaliacoes(200) || '(nenhuma)'}

Responda SÓ com o novo conteúdo do arquivo, dentro de um bloco \`\`\`markdown.`;
}

// ——— etapa 2: roteiro de cenas para o motor ———
const ORDENS = ['Responda quem perguntar preço e horário. Se pedirem desconto, me chame.', 'Paguei R$ 320 de luz hoje.', 'Anote que a Ana quer a proposta até sexta.',
  'Veja no site do fornecedor se o pedido 1042 já saiu.', 'Resuma os e-mails de hoje e me diga o que é urgente.', 'Faça do mesmo jeito da semana passada.'];
const CENAS = { emails: 'e-mails entrando pela janela e caixa de entrada transbordando', whats: 'tempestade de WhatsApp e telefone fixo tocando',
  pilha: 'pilha de processos cresce até desabar', contas: 'contas bagunçadas, boletos voando, café derramando', espera: 'cliente esperando irritado com "!" e almoço intocado',
  vizinha: 'às 18h o vizinho que já usa o meu-bot vai embora feliz' };
const musicas = () => { try { return JSON.parse(fs.readFileSync(casa(CFG.musicas), 'utf8')).tracks.map(t => ({ id: t.id, mood: t.mood, bpm: t.bpm })); } catch { return []; } };
// músicas: nunca repetir faixa da biblioteca (gostos/musicas-usadas.jsonl); acabou a biblioteca → trilha gerada em código
const CLIMAS = ['tension', 'mystery', 'calm', 'dark', 'sad', 'wonder', 'hopeful', 'playful', 'triumph', 'action', 'epic'];
const usadas = (exceto = null) => { const u = new Set();
  for (const l of ler('gostos/musicas-usadas.jsonl').trim().split('\n').filter(Boolean)) { try { const x = JSON.parse(l); if (x.projeto !== exceto) u.add(x.faixa); } catch {} }
  for (const p of projetos()) { if (p.id === exceto) continue; const r = lerProjeto(p.id, 'roteiro.json'); if (r?.musica) Object.values(r.musica).forEach(x => u.add(x)); }
  return [...u].filter(x => x && !String(x).startsWith('gerada:')); };
const PREFERE = { dor: ['calm', 'precise', 'minimal', 'focus', 'gentle', 'story', 'tech'], virada: ['bright', 'upbeat', 'friendly', 'driving', 'confident', 'playful', 'warm', 'hopeful'] };
function faixaLivre(papel, evitar = [], exceto = null) {
  const u = new Set([...usadas(exceto), ...evitar]), livres = musicas().filter(m => !u.has(m.id));
  const nota = m => (m.mood || []).filter(x => PREFERE[papel].includes(x)).length;
  const m = livres.sort((a, b) => nota(b) - nota(a))[0];
  return m ? m.id : `gerada:${papel === 'dor' ? 'tension' : 'hopeful'}`;
}
const musicaOk = (v, papel, evitar, exceto) => (musicas().some(m => m.id === v) && !usadas(exceto).includes(v)) || (/^gerada:([a-z]+)$/.test(v || '') && CLIMAS.includes(v.slice(7))) ? v : faixaLivre(papel, evitar, exceto);
const escolheMusica = (r = {}, exceto = null) => { const dor = musicaOk(r.dor, 'dor', [], exceto); return { dor, virada: musicaOk(r.virada !== dor ? r.virada : null, 'virada', [dor], exceto) }; };
const TEXTO_MUSICA = `Se nenhuma faixa livre combinar (ou não sobrar nenhuma), use "gerada:<clima>" — trilha feita em código, sem repetir —
com <clima> entre: ${CLIMAS.join(', ')}.`;
const lerProjeto = (id, f) => { try { return JSON.parse(fs.readFileSync(path.join(DADOS, 'projetos', id, f), 'utf8')); } catch { return null; } };
function promptRoteiroGenerico(p) {
  const info = motorInfo(motorDe(p)) || {};
  return `Você adapta uma história escolhida para o motor do estilo "${estiloDe(p.estilo)?.nome || p.estilo}" do meu-bot-video (só música e
efeitos, sem narração nem legenda; texto só dentro da cena). Preencha o roteiro no formato exato deste motor. Tudo o que a história
pede e o motor não sabe fazer vai em "naoDaAinda" (seja honesto e específico).

HISTÓRIA ESCOLHIDA:
${JSON.stringify(p.ideia, null, 1)}

${p.estrutura && p.estrutura !== 'livre' ? textoEstrutura(p.estrutura) + '\nUse as batidas para decidir quais cenas entram e o que o resumo mostra.\n' : ''}
O QUE O MOTOR SABE FAZER:
${info.capacidades || ''}

GOSTOS DA PESSOA:
${ler('gostos/GOSTOS.md')}

${textoElenco()}

MÚSICAS DISPONÍVEIS (licença livre): ${JSON.stringify(musicas())}
JÁ USADAS EM VÍDEOS ANTERIORES (NÃO repita): ${JSON.stringify(usadas(p.id))}
${TEXTO_MUSICA}
Se o formato abaixo tem textos.ordem (a frase que o dono digita), ela tem que ser EXATAMENTE uma destas (são do site): ${JSON.stringify(ORDENS)}

Responda SÓ com um bloco \`\`\`json no formato deste motor (descrições no lugar dos valores):
${JSON.stringify(info.roteiroExemplo || {}, null, 1)}`;
}
function promptRoteiro(p) {
  if (motorDe(p) !== 'cartoon-3d') return promptRoteiroGenerico(p);
  return `Você adapta uma história escolhida para o motor de vídeo cartoon do meu-bot-video (cenário: escritório; só música e efeitos,
sem narração nem legenda). O motor tem cenas fixas em ordem; você decide quais cenas OPCIONAIS da dor entram, escreve os textos
que aparecem dentro da cena, escolhe as cores do elenco, as placas e a música. Tudo o que a história pede e o motor não sabe
fazer vai em "naoDaAinda" (seja honesto e específico).

HISTÓRIA ESCOLHIDA:
${JSON.stringify(p.ideia, null, 1)}

${p.estrutura && p.estrutura !== 'livre' ? textoEstrutura(p.estrutura) + '\nUse as batidas para decidir quais cenas entram e o que o resumo mostra.\n' : ''}
CENAS OPCIONAIS DA DOR (true = entra): ${JSON.stringify(CENAS)}
Cenas fixas (sempre entram): dono cansado à noite e dormindo na mesa; ele escreve uma frase e os agentes saem do notebook; agentes atendem
WhatsApp, lançam no financeiro (moedas num pote com placa), anotam no CRM (a cliente Ana acena, calendário "SEXTA"), organizam os e-mails e a
bagunça; cartão "Aguardando você" (proposta da Ana, R$ 2.400 em 3 vezes) com Confirmar; dono vai embora feliz às 18h; agentes à noite; cartão final.

GOSTOS DA PESSOA:
${ler('gostos/GOSTOS.md')}

${textoElenco()}

MÚSICAS DISPONÍVEIS (licença livre): ${JSON.stringify(musicas())}
JÁ USADAS EM VÍDEOS ANTERIORES (NÃO repita): ${JSON.stringify(usadas(p.id))}
${TEXTO_MUSICA}
A frase que o dono digita tem que ser EXATAMENTE uma destas (são do site): ${JSON.stringify(ORDENS)}

Responda SÓ com um bloco \`\`\`json neste formato:
{"cenas":{"emails":true,"whats":true,"pilha":true,"contas":true,"espera":true,"vizinha":true},
 "textos":{"whatsapp":["6 mensagens curtas de clientes, até 26 caracteres cada"],"emails":["8 assuntos de e-mail do nicho, até 26 caracteres"],"ordem":"uma das frases acima"},
 "placas":{"diploma1":"até 10 letras","diploma2":"até 10 letras","pote":"até 11 letras"},
 "elenco":{"voce":{"pele":"#hex","camisa":"#hex","gravata":"#hex","cabelo":"#hex","estilo":"curto|longo","oculos":true,"bigode":false},
           "rival":{"pele":"#hex","camisa":"#hex","gravata":"#hex","cabelo":"#hex","estilo":"curto|longo","oculos":false,"bigode":false}},
 "musica":{"dor":"id tenso/calmo","virada":"id animado"},
 "resumo":["uma linha por cena, na ordem, dizendo o que o espectador vê"],
 "naoDaAinda":["o que a história pede e o motor ainda não faz"]}`;
}
const hex = (v, d) => /^#[0-9a-f]{6}$/i.test(v || '') ? v : d;
const txt = (v, n, d) => typeof v === 'string' && v.trim() ? v.trim().slice(0, n) : d;
// motores novos: mantém só as chaves do roteiroExemplo, corta textos, confere a frase e as músicas
function validaGenerico(r, ex, id = null, semOrdem = false) {
  const limpa = (v, e, fundo = 0) => {
    if (fundo > 4) return undefined;
    if (Array.isArray(e)) return Array.isArray(v) ? v.slice(0, 30).map(x => limpa(x, e[0], fundo + 1)).filter(x => x !== undefined) : undefined;
    if (e && typeof e === 'object') { if (!v || typeof v !== 'object') return undefined; const o = {}; for (const k of Object.keys(e)) { const x = limpa(v[k], e[k], fundo + 1); if (x !== undefined) o[k] = x; } return o; }
    if (typeof e === 'boolean') return typeof v === 'boolean' ? v : undefined;
    if (typeof e === 'number') return typeof v === 'number' && isFinite(v) ? v : undefined;
    return typeof v === 'string' ? v.slice(0, 300) : typeof v === 'number' || typeof v === 'boolean' ? v : undefined;
  };
  const o = limpa(r, ex || {}) || {};
  const pedeOrdem = !semOrdem || !ex || !!(ex.textos && 'ordem' in ex.textos);      // motor com cenário próprio pode não ter frase digitada
  if (pedeOrdem) o.textos = { ...(o.textos || {}), ordem: ORDENS.includes(r.textos?.ordem) ? r.textos.ordem : ORDENS[0] };
  o.musica = escolheMusica(r.musica, id);
  o.resumo = (r.resumo || []).slice(0, 30).map(x => txt(x, 200, '')); o.naoDaAinda = (r.naoDaAinda || []).slice(0, 12).map(x => txt(x, 240, ''));
  return o;
}
function validaRoteiro(r, id = null) {
  const cenas = {};
  for (const k of Object.keys(CENAS)) cenas[k] = r.cenas?.[k] !== false;
  const lista = (a, n, max, d) => Array.isArray(a) && a.length >= n ? a.slice(0, n).map(x => txt(x, max, '…')) : d;
  const fixo = papel => { const x = elenco().find(e => e.papel === papel); return x ? { ...x.cores, estilo: x.estilo, oculos: x.oculos, bigode: x.bigode } : {}; };
  const pessoa = (v = {}, d) => ({ pele: hex(v.pele, d.pele), camisa: hex(v.camisa, d.camisa), gravata: hex(v.gravata, d.gravata), cabelo: hex(v.cabelo, d.cabelo),
    estilo: v.estilo === 'longo' ? 'longo' : 'curto', oculos: !!v.oculos, bigode: !!v.bigode, terno: true });
  return {
    cenas,
    textos: { whatsapp: lista(r.textos?.whatsapp, 6, 28, undefined), emails: lista(r.textos?.emails, 8, 28, undefined), ordem: ORDENS.includes(r.textos?.ordem) ? r.textos.ordem : ORDENS[0] },
    placas: { diploma1: txt(r.placas?.diploma1, 10, 'DIPLOMA').toUpperCase(), diploma2: txt(r.placas?.diploma2, 10, 'CURSO').toUpperCase(), pote: txt(r.placas?.pote, 11, 'CAIXA').toUpperCase() },
    elenco: { voce: pessoa({ ...fixo('voce'), ...(r.elenco?.voce || {}) }, { pele: '#f2c49c', camisa: '#1e3a5f', gravata: '#c0353a', cabelo: '#3a2a20', ...fixo('voce') }), rival: pessoa({ ...fixo('rival'), ...(r.elenco?.rival || {}) }, { pele: '#c99067', camisa: '#2f8f8a', gravata: '#f2c230', cabelo: '#2a1a14', ...fixo('rival') }) },
    musica: escolheMusica(r.musica, id),
    resumo: (r.resumo || []).slice(0, 30).map(x => txt(x, 200, '')), naoDaAinda: (r.naoDaAinda || []).slice(0, 12).map(x => txt(x, 240, '')),
  };
}

// ——— minutagem: os segundos de cada cena, pelo que o motor declara no estilo.json e o roteiro troca em `tempos` ———
const minutagemDoMotor = slug => lerMinutagem(motorInfo(slug));
// junta ao roteiro já validado o que vale para qualquer motor com minutagem: `tempos` limpos e o mínimo de cenas opcionais ligadas
function comMinutagem(slug, bruto, o) {
  const mt = minutagemDoMotor(slug); if (!mt) return o;
  if (o.cenas) { const lig = cenasLigadas(mt, o.cenas); for (const c of mt.cenas) if (c.opcional && c.id in o.cenas) o.cenas[c.id] = lig[c.id]; }
  const tp = normalizaTempos(mt, bruto?.tempos); if (Object.keys(tp).length) o.tempos = tp;
  const fl = validaFalas(mt, bruto?.falas); if (Object.keys(fl).length) o.falas = fl;      // narração opcional (pagina/voz.mjs)
  if (bruto?.voz) o.voz = validaVoz(bruto.voz);
  return o;
}

// ——— montagem de um motor de estilo (uma vez por estilo, em segundo plano) ———
const MONTAGENS = {};
// Um render pesado por vez neste Mac, venha de onde vier: o render de um vídeo e o render de teste da conferência de um
// motor usam a máquina inteira (4 trabalhadores) e o de teste mede movimento e tempo. Só o passo do render entra aqui, nunca
// a espera por um motor: um vídeo que espera o motor dele não pode segurar a vez que a conferência desse motor precisa.
let vezDoRender = Promise.resolve();
function naVezDoRender(f) { const r = vezDoRender.then(f); vezDoRender = r.catch(() => {}); return r; }
// O que a página vê de uma montagem: a fase, as últimas linhas, uma linha por agente (montagem em paralelo) e os minutos por etapa.
const vistaMontagem = (v, n) => ({ fase: v.fase, erro: v.erro || null, fim: !!v.fim, log: v.log.slice(-n), minutos: Math.round((Date.now() - (v.inicio || Date.now())) / 60000),
  agentes: Object.entries(v.agentes || {}).map(([nome, a]) => ({ nome, fase: a.fase, ultimo: a.log.at(-1) || '' })), etapas: (v.etapas || []).map(e => ({ nome: e.nome, min: +(e.s / 60).toFixed(1) })) });
const PATH_EXTRA = `${process.env.HOME}/.local/bin:/opt/homebrew/bin:/usr/local/bin:${process.env.PATH}`;
const noArquivo = (dir, linha) => { try { fs.appendFileSync(path.join(dir, 'montagem.log'), `${new Date().toISOString()} ${linha}\n`); } catch {} };
// nome: o agente ganha uma linha própria no andamento (job.agentes). sessao: id de sessão do Claude; com retomar=true a
// conversa daquele agente continua (--resume), o que deixa vários agentes na mesma pasta sem um pegar a conversa do outro.
function agenteLongo(prompt, cwd, job, { continuar = false, timeout = 60 * 60 * 1000, nome = null, sessao = null, retomar = false } = {}) {
  const ag = nome ? ((job.agentes ||= {})[nome] ||= { fase: 'trabalhando', log: [] }) : null; if (ag) ag.fase = 'trabalhando';
  const diz = (curto, longo) => { const pre = nome ? `[${nome}] ` : ''; noArquivo(cwd, pre + longo); job.log.push(pre + curto); if (ag) { ag.log.push(curto); if (ag.log.length > 60) ag.log.shift(); } };
  return new Promise((ok, falha) => {
    const ferramentas = ['Read', 'Write', 'Edit', 'Glob', 'Grep', 'Bash(node:*)', 'Bash(ffmpeg:*)', 'Bash(ffprobe:*)', 'Bash(sh:*)', 'Bash(ls:*)', 'Bash(cp:*)', 'Bash(mkdir:*)', `Bash(${PY}:*)`].join(',');
    const args = ['-p', '--output-format', 'stream-json', '--verbose', '--allowedTools', ferramentas,
      '--add-dir', path.join(LEMO, 'styles'), '--add-dir', path.join(LEMO, 'core'), '--add-dir', path.join(RAIZ, 'estilos'), '--add-dir', MOTORES, '--add-dir', path.join(RAIZ, 'docs'), '--add-dir', path.join(RAIZ, 'ferramentas'), ...(sessao ? (retomar ? ['--resume', sessao] : ['--session-id', sessao]) : continuar ? ['--continue'] : [])];
    const p = spawn('claude', args, { cwd, env: { ...process.env, PATH: PATH_EXTRA } });
    let resto = '', final = null;
    const t = setTimeout(() => p.kill('SIGTERM'), timeout);
    p.stdout.on('data', d => {
      resto += d; const linhas = resto.split('\n'); resto = linhas.pop();
      for (const l of linhas) { let ev; try { ev = JSON.parse(l); } catch { continue; }
        if (ev.type === 'assistant') for (const c of ev.message?.content || []) {
          if (c.type === 'tool_use') { const i = c.input || {}, o = (i.file_path || i.command || i.pattern || '').toString(); diz(`🛠 ${c.name} ${o.replace(cwd + '/', '').slice(0, 140)}`, `🛠 ${c.name} ${o.slice(0, 200)}`); }
          else if (c.type === 'text' && c.text.trim()) { const l = '💬 ' + c.text.trim().split('\n')[0].slice(0, 160); job.log.push((nome ? `[${nome}] ` : '') + l); if (ag) ag.log.push(l); }
        }
        if (ev.type === 'result') final = ev;
        if (job.log.length > 300) job.log.splice(0, job.log.length - 300);
      }
    });
    p.stderr.on('data', d => job.log.push(String(d).slice(0, 200)));
    p.on('error', e => { clearTimeout(t); if (ag) ag.fase = 'erro'; falha(e); });
    p.on('close', c => { clearTimeout(t); if (final && !final.is_error) { if (ag) ag.fase = 'terminou'; ok(final.result || ''); } else { if (ag) ag.fase = 'erro'; falha(new Error(final?.result || `o agente${nome ? ' ' + nome : ''} parou (código ${c})`)); } });
    p.stdin.end(prompt);
  });
}
// ——— medição: quanto cada etapa da montagem levou (job.etapas, montagem.log e a linha "MOTOR pronto") ———
function etapa(job, dir, nome) {
  const t0 = Date.now(); noArquivo(dir, `⏱ começa: ${nome}`);
  return () => { const s = Math.round((Date.now() - t0) / 1000); (job.etapas ||= []).push({ nome, s }); noArquivo(dir, `⏱ termina: ${nome} (${s} s)`); };
}
const cronometrar = async (job, dir, nome, f) => { const fim = etapa(job, dir, nome); try { return await f(); } finally { fim(); } };
const resumoEtapas = job => (job.etapas || []).map(e => `${e.nome} ${(e.s / 60).toFixed(1)}`).join(' · ');
// A mesma conferência do servidor, para o agente rodar antes de dizer que terminou (render de teste + verificação de movimento).
const CONFERIR = slug => `sh ${JSON.stringify(path.join(RAIZ, 'ferramentas', 'conferir-motor.sh'))} ${slug} --video`;
const LEITURAS = slug => `1. ${path.join(RAIZ, 'estilos', 'CONTRATO.md')} — o contrato (arquivos, roteiro, história do meu-bot, regras fixas, planta e módulos, conferência). Siga à risca.
2. ${path.join(LEMO, 'styles', slug, 'STYLE.md')} — a identidade do estilo (fixa).
3. ${path.join(RAIZ, 'docs', 'produto.md')} — os fatos do produto (não invente nada além disto).
4. O exemplo que já funciona: ${path.join(MOTORES, 'cartoon-3d')} (main.js, mix.py, tempos.json, estilo.json, index.html, fonts.css). Repare na minutagem: uma tabela só (tempos.json), o relógio entortado por cena (paraBase) igual no desenho e no som, e as marcas. A conta pronta está em ${path.join(RAIZ, 'estilos', 'lib', 'relogio.js')} e relogio.py: copie os dois para a pasta do motor.
5. Só para aprender TÉCNICA: ${path.join(LEMO, 'styles', slug, 'DEMO.md')} e ${path.join(LEMO, 'styles', slug, 'demo')}. Nunca copie a história, os personagens, os planos ou os tempos da demo.
6. Se precisar: ${path.join(LEMO, 'TECHNIQUE.md')} e ${path.join(LEMO, 'core', 'README.md')}.`;
// ——— montagem em paralelo (MONTAGEM_PARALELA=1): planta → agentes ao mesmo tempo, cada um com os seus arquivos → integrador ———
// Opções do módulo que o app grava (MODULO_OPCOES; página Módulos › Vídeo cartoon). Lidas a cada uso: mudar não pede reinício.
const OPCOES_ARQ = process.env.MODULO_OPCOES || path.join(process.env.HOME, '.local/share/meu-bot/modulos/video-cartoon/opcoes.json');
const opcao = (k, d) => { try { const v = JSON.parse(fs.readFileSync(OPCOES_ARQ, 'utf8'))[k]; return v === undefined ? d : v; } catch { return d; } };
// Vários agentes ao mesmo tempo: a opção "MONTAGEM_PARALELA" do módulo; a variável de ambiente (1 ou 0) vence, para testes.
const paralela = () => process.env.MONTAGEM_PARALELA === '1' || (process.env.MONTAGEM_PARALELA !== '0' && opcao('MONTAGEM_PARALELA', false) === true);
function promptPlanta(slug) {
  const e = estiloDe(slug) || { nome: slug };
  return `Você é o ARQUITETO do motor do estilo "${e.nome}" (${slug}) do meu-bot-video, na pasta atual (${path.join(MOTORES, slug)}).
Depois de você, outros agentes vão escrever AO MESMO TEMPO as cenas e o som, cada um nos seus arquivos. O seu trabalho é curto
(alvo: 5 minutos) e decide tudo o que eles precisam combinar. NÃO escreva as cenas nem o mix.py.

Leia nesta ordem:
${LEITURAS(slug)}

Grave nesta pasta:
- planta.json, no formato da seção "Planta e módulos" do contrato: dur, cenas (com de/ate e a parte da história), som (cada evento
  com o tempo), paleta, dividirVisual, modulos (arquivo, dono, exporta, janela, o que desenha) e o que o base.js oferece.
  dividirVisual = true quando a dor e a virada dão para escrever em arquivos separados (o normal); false só se o estilo for uma
  cena única que não se divide.
- base.js: o que os módulos compartilham (paleta, fontes, easing, câmera viva de ${path.join(RAIZ, 'estilos', 'lib', 'camera-viva.js')} copiada para cá,
  pincéis/primitivas do estilo). Pequeno e estável: os outros agentes não podem mudar este arquivo.
- main.js FINO: lê ./roteiro.json (com padrões), importa os módulos listados na planta e chama cada um na sua janela de tempo;
  expõe window.DUR, window.render(t) e window.READY. Deve funcionar enquanto um módulo ainda não existe (import dinâmico com
  try/catch, desenhando só o fundo), para cada agente conferir a sua parte sozinho.
- tempos.json (a tabela única: cenas na ordem com a duração padrão, opcionais e marcas; os tempos da planta saem dela) e, no main.js,
  a leitura de roteiro.tempos com o relógio entortado por cena (seção "Minutagem" do contrato): window.render = t => frame(paraBase(t)) e window.MARCAS.
- index.html, fonts.css e as fontes copiadas para cá; estilo.json inicial (pronto: false, versao: 1, capacidades, roteiroExemplo, duracaoTipica, minutagem).
O filme é VERTICAL 1080×1920 (a demo é 16:9: recomponha, não estique).
Termine respondendo só com o JSON {"ok": true, "resumo": "..."}.`;
}
const lerPlanta = dir => { const p = JSON.parse(fs.readFileSync(path.join(dir, 'planta.json'), 'utf8')); if (!(p.dur > 0) || !Array.isArray(p.modulos) || !p.modulos.length) throw new Error('a planta.json veio sem dur ou sem modulos'); return p; };
function promptVisual(slug, dono, planta) {
  const meus = planta.modulos.filter(m => m.dono === dono).map(m => m.arquivo), outros = planta.modulos.filter(m => m.dono !== dono).map(m => m.arquivo);
  return `Você é o agente "${dono}" do motor do estilo ${slug} do meu-bot-video, na pasta atual (${path.join(MOTORES, slug)}).
Outros agentes estão escrevendo OUTROS arquivos desta pasta agora mesmo. Leia primeiro a planta.json e o base.js daqui, depois:
${LEITURAS(slug)}

VOCÊ ESCREVE SÓ: ${meus.join(', ')}. Cada um exporta o que a planta diz, para a janela de tempo dele.
NÃO edite: main.js, base.js, planta.json, estilo.json, mix.py${outros.length ? ', ' + outros.join(', ') : ''}. Se precisar de algo fora da interface da planta,
escreva o pedido em pendencias-${dono}.md (uma linha por pedido) e siga com o que tem: o integrador resolve depois.
Capriche: é montado UMA vez e reutilizado em todos os vídeos do estilo; tudo guiado pelo roteiro.json, com padrão no código.
Confira a SUA parte: quadros dentro das suas janelas com
  node ${path.join(LEMO, 'core', 'render', 'still.mjs')} <esta pasta> <tempos> --size 1080x1920 --out <esta pasta>/conferencia-${dono}
(rode com a pasta atual sendo ${LEMO} se ele reclamar de caminho), abra os quadros (Read) e corrija texto cortado, tela vazia, quadro preto, rosto fora do quadro.
Termine respondendo só com o JSON {"ok": true, "resumo": "..."}.`;
}
function promptSom(slug) {
  return `Você é o agente "som" do motor do estilo ${slug} do meu-bot-video, na pasta atual (${path.join(MOTORES, slug)}).
Outros agentes estão escrevendo as cenas agora mesmo. Leia primeiro a planta.json daqui (dur e a lista "som", com o tempo de cada evento), depois
${path.join(RAIZ, 'estilos', 'CONTRATO.md')} (a linha do mix.py e as regras) e o exemplo ${path.join(MOTORES, 'cartoon-3d', 'mix.py')}.

VOCÊ ESCREVE SÓ: mix.py. Ele lê roteiro.json (se existir), a planta.json e o tempos.json, e grava out/mix.wav (48 kHz, estéreo, duração = a soma das cenas ligadas,
com roteiro.tempos por cima do padrão) e out/marcas.json; cada som é posto pelo mesmo relógio entortado do main.js (seção "Minutagem" do contrato), para casar com a imagem em qualquer minutagem:
música da biblioteca (campo musica do roteiro, com padrão) + efeitos sintetizados em numpy nos tempos da planta. Só numpy e soundfile.
NÃO edite nenhum outro arquivo; o que faltar na planta vai em pendencias-som.md.
Confira: rode ${PY} mix.py e veja que out/mix.wav existe e tem a duração certa.
Termine respondendo só com o JSON {"ok": true, "resumo": "..."}.`;
}
function promptIntegrar(slug, falhas) {
  return `Você é o INTEGRADOR do motor do estilo ${slug} do meu-bot-video, na pasta atual (${path.join(MOTORES, slug)}).
A planta.json combinou os tempos e os módulos; agentes separados escreveram as cenas e o mix.py. Agora junte tudo:
1. Leia a planta.json, o main.js, cada módulo e os arquivos pendencias-*.md (pedidos que os agentes deixaram). Resolva os pedidos e o que não encaixar.
${falhas.length ? `2. Estes agentes NÃO terminaram: ${falhas.join('; ')}. Escreva você o que faltou, seguindo a planta.
` : ''}3. Atualize o estilo.json (capacidades e roteiroExemplo fiéis ao que o motor faz de verdade) e escreva o CREDITS.
4. Faça a conferência completa, a MESMA do servidor: ${CONFERIR(slug)}
   Ela faz quadros, som, o render de teste e a verificação de movimento. Só termine quando sair "RESULT: PASS"; se reprovar,
   corrija (câmera viva, cenas paradas, cortes secos) e rode de novo. Abra também os quadros (Read) e corrija o que estiver errado.
Termine respondendo só com o JSON {"ok": true, "resumo": "..."}.`;
}
async function montarEmParalelo(slug, job, dir) {
  job.sessoes = {}; const sess = n => (job.sessoes[n] = randomUUID());
  job.fase = 'planta: combinando os tempos e os módulos';
  await cronometrar(job, dir, 'planta', () => agenteLongo(promptPlanta(slug), dir, job, { nome: 'planta', sessao: sess('planta'), timeout: 20 * 60 * 1000 }));
  const planta = lerPlanta(dir);
  const donos = [...new Set(planta.modulos.map(m => m.dono))];
  const time = [...donos.map(d => [d, promptVisual(slug, d, planta)]), ['som', promptSom(slug)]];
  job.fase = `${time.length} agentes montando ao mesmo tempo (${time.map(x => x[0]).join(', ')})`;
  const rs = await Promise.allSettled(time.map(([n, pr]) => cronometrar(job, dir, n, () => agenteLongo(pr, dir, job, { nome: n, sessao: sess(n) }))));
  const falhas = rs.map((r, i) => r.status === 'rejected' ? `${time[i][0]} (${String(r.reason?.message || r.reason).slice(0, 120)})` : null).filter(Boolean);
  if (falhas.length === time.length) throw new Error('nenhum agente terminou: ' + falhas.join('; '));
  job.fase = 'integrando e conferindo o conjunto';
  await cronometrar(job, dir, 'integrador', () => agenteLongo(promptIntegrar(slug, falhas), dir, job, { nome: 'integrador', sessao: sess('integrador') }));
}
function promptMontar(slug) {
  const e = estiloDe(slug) || { nome: slug };
  return `Você vai montar o MOTOR do estilo "${e.nome}" (${slug}) para o meu-bot-video, na pasta atual (${path.join(MOTORES, slug)}).
É montado UMA vez e reutilizado em todos os vídeos desse estilo, então capriche e deixe tudo guiado pelo roteiro.json.

Leia nesta ordem:
${LEITURAS(slug)}

O filme é VERTICAL 1080×1920 (a demo é 16:9: recomponha tudo para vertical, não estique). Copie para cá as fontes e o que mais usar.
No fim faça a conferência completa, a MESMA que o servidor faz depois: ${CONFERIR(slug)}
Ela faz quadros, som, o render de teste e a verificação de movimento. Só termine quando sair "RESULT: PASS"; se reprovar, corrija
(câmera viva, cenas paradas, cortes secos) e rode de novo. Abra também os quadros (Read) e corrija o que estiver errado.
Termine respondendo só com o JSON {"ok": true, "resumo": "..."}.`;
}
async function conferirMotor(slug, job) {
  const dir = path.join(MOTORES, slug);
  for (const f of ['index.html', 'main.js', 'mix.py', 'estilo.json']) if (!fs.existsSync(path.join(dir, f))) throw new Error(`falta o arquivo ${f}`);
  const conf = path.join(dir, 'conferencia'); fs.rmSync(conf, { recursive: true, force: true });
  job.fase = 'conferindo quadros e som'; fs.mkdirSync(path.join(dir, 'out'), { recursive: true });
  // quadros e som não disputam nada: rodam juntos. O render de teste vem depois, sozinho (um render pesado por vez neste Mac).
  await cronometrar(job, dir, 'conferência: quadros e som', () => Promise.all([
    rodar('node', ['core/render/still.mjs', dir, '2', '12', '24', '36', '--size', '1080x1920', '--out', conf], { cwd: LEMO }, job),
    rodar(PY, [path.join(dir, 'mix.py')], { cwd: dir }, job).catch(e => { throw new Error('mix.py: ' + e.message); }),
  ]));
  if (!fs.existsSync(path.join(dir, 'out', 'mix.wav'))) throw new Error('mix.py: não gravou out/mix.wav');
  job.fase = 'esperando a vez do render de teste';
  const teste = path.join(dir, 'out', 'teste.mp4');
  await naVezDoRender(() => { job.fase = 'conferindo movimento (render de teste)'; return cronometrar(job, dir, 'conferência: render de teste', () => rodar('node', ['core/render/video.mjs', dir, '--fps', '30', '--workers', '4', '--size', '1080x1920', '--out', teste], { cwd: LEMO, env: { RENDER_SLOTS: '1' } }, job)); });
  const q = { log: [] }; await rodar(PY, ['-I', path.join(RAIZ, 'pagina', 'qa.py'), teste, '--kit', KIT, '--estilo', path.join(dir, 'estilo.json')], {}, q).catch(() => {});
  job.qa = q.log.filter(l => /PASS|FAIL|LOW|ok /.test(l));
  if (!q.log.some(l => /RESULT: PASS/.test(l))) throw new Error('o render de teste não passou no qa_motion: ' + job.qa.filter(l => /FAIL/.test(l)).join(' | '));
  if (!fs.existsSync(path.join(dir, 'poster.jpg'))) await rodar('ffmpeg', ['-loglevel', 'error', '-y', '-ss', '12', '-i', teste, '-frames:v', '1', '-vf', 'scale=540:960', path.join(dir, 'poster.jpg')], {}, job);
}
// Até MONTAGENS_SIMULTANEAS montagens ao mesmo tempo (opção do módulo, padrão 2; a variável de ambiente vence, para testes).
// Conta junto o cenário de um vídeo (criarCenario): pesa o mesmo que um motor. Quem não cabe espera em MONTAGENS[slug].fila,
// e a fila fica também em motores/fila.json, para sobreviver a um reinício da página.
const limiteDeMontagens = () => limite(process.env.MONTAGENS_SIMULTANEAS ?? opcao('MONTAGENS_SIMULTANEAS', 2));
const emProducao = () => Object.values(MONTAGENS).filter(m => !m.fim && !m.fila).length + Object.values(CENARIOS).filter(c => !c.fim && !c.espera).length;
const filaDeMontagens = () => Object.entries(MONTAGENS).filter(([, m]) => m.fila).map(([slug, m]) => ({ slug, pedidoEm: m.pedidoEm }));
const ARQ_FILA = path.join(MOTORES, 'fila.json');
function anotaFila() {
  const fila = filaDeMontagens(), ativos = emProducao();
  for (const { slug } of fila) MONTAGENS[slug].fase = faseDaFila(naFrente(fila, slug, ativos));
  try { fs.mkdirSync(MOTORES, { recursive: true }); fs.writeFileSync(ARQ_FILA, JSON.stringify(fila)); } catch {}
}
async function montarMotor(slug) {
  if (motorPronto(slug) || (MONTAGENS[slug] && !MONTAGENS[slug].fim)) return;
  if (emProducao() >= limiteDeMontagens()) { MONTAGENS[slug] = { fase: 'na fila', log: [], fila: true, pedidoEm: Date.now() }; anotaFila(); log('MOTOR na fila', slug, `(${emProducao()} em produção, limite ${limiteDeMontagens()})`); return; }
  const job = MONTAGENS[slug] = { fase: 'o agente está montando o motor', log: [], inicio: Date.now(), tentativa: 1 }; log('MOTOR montagem começou', slug);
  const dir = path.join(MOTORES, slug); fs.mkdirSync(dir, { recursive: true });
  try {
    if (paralela()) await montarEmParalelo(slug, job, dir);
    else await cronometrar(job, dir, 'agente', () => agenteLongo(promptMontar(slug), dir, job));
    await concluirMontagem(slug, job, dir);
  } catch (e) { Object.assign(job, { fase: 'erro', fim: true, erro: e.message }); log('MOTOR ERRO', slug, e.message); }
  proximaDaFila();
}
async function concluirMontagem(slug, job, dir) {
    for (;;) {
      try { await conferirMotor(slug, job); break; }
      catch (e) {
        if (job.tentativa >= 3) throw e;
        job.tentativa++; job.fase = `o agente está corrigindo (tentativa ${job.tentativa})`; job.log.push('⚠ ' + e.message); log('MOTOR conferência falhou, corrigindo', slug, e.message);
        const dono = job.sessoes ? (/^mix\.py/.test(e.message) && job.sessoes.som ? 'som' : 'integrador') : null;   // montagem em paralelo: a correção volta para quem escreveu
        const pedido = `A conferência automática do motor falhou: ${e.message}\nÚltimas linhas do log:\n${job.log.slice(-15).join('\n')}\nCorrija o motor nesta pasta, refaça a conferência (${CONFERIR(slug)}) e termine com o JSON {"ok": true, "resumo": "..."}.`;
        await cronometrar(job, dir, `correção ${job.tentativa}${dono ? ' (' + dono + ')' : ''}`, () => agenteLongo(pedido, dir, job, dono ? { nome: dono, sessao: job.sessoes[dono], retomar: true } : { continuar: true }));
      }
    }
    const info = motorInfo(slug) || {}; info.pronto = true; info.slug = slug; info.montadoEm = new Date().toISOString();
    fs.writeFileSync(path.join(dir, 'estilo.json'), JSON.stringify(info, null, 1));
    Object.assign(job, { fase: 'pronto', fim: true, pronto: true, minutos: Math.round((Date.now() - job.inicio) / 60000) }); log('MOTOR pronto', slug, `${job.minutos} min`, resumoEtapas(job) ? `(${resumoEtapas(job)})` : '');
    noArquivo(dir, `⏱ pronto em ${job.minutos} min: ${resumoEtapas(job)}`);
}
// Abriu vaga (uma montagem ou um cenário terminou): entram os mais antigos da fila, até encher o limite.
function proximaDaFila() {
  for (const slug of quemEntra(filaDeMontagens(), emProducao(), limiteDeMontagens())) { delete MONTAGENS[slug]; montarMotor(slug); }
  anotaFila();
}
// Ao subir: quem estava na fila quando a página saiu volta para ela, na mesma ordem (depois de adotarMontagens, que conta como em produção).
function retomarFila() {
  let fila = []; try { fila = lerFila(fs.readFileSync(ARQ_FILA, 'utf8')); } catch {}
  for (const { slug } of fila) { if (!estiloDe(slug) || motorPronto(slug) || MONTAGENS[slug]) continue; log('MOTOR volta para a fila depois do reinício', slug); montarMotor(slug); }
  anotaFila();
}
// Ao subir: adota montagens que continuaram rodando depois de um reinício do servidor (o agente não morre com o servidor)
function adotarMontagens() {
  let pids = [];
  try { pids = require_exec('pgrep', ['-f', 'claude -p --output-format stream-json']).split('\n').filter(Boolean).map(Number); } catch {}
  const porPasta = {};
  for (const pid of pids) {
    let cwd = ''; try { cwd = require_exec('lsof', ['-a', '-p', String(pid), '-d', 'cwd', '-Fn']).split('\n').find(l => l.startsWith('n'))?.slice(1) || ''; } catch {}
    if (cwd.startsWith(MOTORES + path.sep)) (porPasta[cwd] ||= []).push(pid);
  }
  for (const [cwd, vivos] of Object.entries(porPasta)) {
    const slug = path.basename(cwd); if (motorPronto(slug) || MONTAGENS[slug]) continue;
    const job = MONTAGENS[slug] = { fase: `o agente está montando o motor (acompanhamento retomado${vivos.length > 1 ? `, ${vivos.length} agentes` : ''})`, log: ['(andamento anterior em montagem.log)'], inicio: Date.now(), tentativa: 1, adotado: vivos };
    log('MOTOR adotado depois do reinício', slug, 'pids', vivos.join(','));
    const t = setInterval(async () => {
      if (vivos.some(pid => { try { process.kill(pid, 0); return true; } catch { return false; } })) return;
      clearInterval(t); job.fase = 'o agente terminou; conferindo';
      try { await concluirMontagem(slug, job, cwd); } catch (e) { Object.assign(job, { fase: 'erro', fim: true, erro: e.message }); log('MOTOR ERRO', slug, e.message); }
      proximaDaFila();
    }, 10000);
  }
}

// ——— etapa Cenário (opcional, antes do roteiro): um cenário criado para a história deste vídeo ———
// O motor do estilo é montado uma vez, com o cenário dele. Quando a história se passa em outro lugar, o agente propõe o
// cenário a partir do contexto (pedido, história, o que o motor já mostra), a pessoa ajusta e confirma, e o agente o constrói
// numa CÓPIA do motor (motores/cenario-<id do projeto>), que só este vídeo usa: o motor do estilo não muda.
const CENARIOS = {};
const motorDoCenario = id => `cenario-${id}`;
const gravaProjeto = p => fs.writeFileSync(path.join(DADOS, 'projetos', p.id, 'projeto.json'), JSON.stringify(p, null, 2));
const cenarioAtivo = id => !!(CENARIOS[id] && !CENARIOS[id].fim);
function limpaProposta(r = {}) {
  const lista = (a, n, max) => (Array.isArray(a) ? a : String(a || '').split('\n')).map(x => String(x).trim()).filter(Boolean).slice(0, n).map(x => x.slice(0, max));
  return { lugar: txt(r.lugar, 60, ''), descricao: txt(r.descricao, 900, ''), elementos: lista(r.elementos, 12, 260), mantem: lista(r.mantem, 8, 160), porque: txt(r.porque, 300, '') };
}
function promptProporCenario(p, dica = '') {
  const e = estiloDe(p.estilo) || { nome: p.estilo };
  return `Você prepara o CENÁRIO de um vídeo de divulgação do meu-bot no estilo "${e.nome}" (vertical, só música e efeitos, sem narração
nem legenda). A história escolhida se passa num lugar que o motor deste estilo ainda não mostra. Proponha esse cenário A PARTIR DO
CONTEXTO: o lugar tem de ser o da história, e cada ação da dor e da virada precisa de um objeto ou canto do cenário para acontecer.

O PEDIDO DA PESSOA: "${p.frase || ''}"

HISTÓRIA ESCOLHIDA:
${JSON.stringify(p.ideia, null, 1)}

${capacidadesDe(p.estilo)}

O QUE A PESSOA CONSIDERA BOM:
${ler('gostos/GOSTOS.md').slice(0, 2500)}
${dica ? `\nA PESSOA PEDIU NESTA PROPOSTA: "${dica}"\n` : ''}
Regras: a HISTÓRIA e os GOSTOS mandam. Se a história tem os agentes do meu-bot, a frase digitada e os cartões, eles continuam;
se a história ou os gostos dizem que o vídeo não tem produto, marca, texto na tela ou cartão final, o cenário também não tem, e
"mantem" não os lista. Não invente fatos do produto; nada de marcas nem pessoas reais; as regras fixas dos gostos (paleta, o que
não pode aparecer) valem para o cenário inteiro; a técnica do estilo continua (materiais, traço, luz), sem virar desenho realista.

Responda SÓ com um bloco \`\`\`json:
{"lugar":"nome curto do lugar","descricao":"2 a 4 frases: o que se vê no quadro, a hora do dia, o clima","elementos":["5 a 9 objetos ou cantos do cenário, cada um com a ação da história que acontece ali"],"mantem":["o que continua igual ao motor de hoje (só o que a história usa)"],"porque":"uma frase: por que este cenário serve a esta história"}`;
}
function promptCenario(estilo, motor, p) {
  const e = estiloDe(estilo) || { nome: estilo }, c = p.cenario.proposta, dir = path.join(MOTORES, motor);
  return `Você vai criar um CENÁRIO NOVO num motor de estilo do meu-bot-video. A pasta atual (${dir}) é uma CÓPIA do motor do estilo
"${e.nome}" (${estilo}), feita só para um vídeo. Trabalhe SÓ nesta pasta: o motor original (${path.join(MOTORES, estilo)}) não pode mudar.

O CENÁRIO A CRIAR (aprovado pela pessoa; também em ./cenario.json, com o pedido e a história):
- lugar: ${c.lugar}
- o que se vê: ${c.descricao}
- objetos e cantos (e a ação que acontece em cada um):\n${c.elementos.map(x => '  · ' + x).join('\n')}
${c.mantem.length ? `- continua igual ao motor de hoje:\n${c.mantem.map(x => '  · ' + x).join('\n')}\n` : ''}
A HISTÓRIA DESTE VÍDEO:
${JSON.stringify(p.ideia, null, 1)}

Leia antes:
1. ${path.join(RAIZ, 'estilos', 'CONTRATO.md')} — o contrato do motor (arquivos, roteiro, minutagem, regras fixas, conferência). Continua valendo inteiro.
2. Os arquivos desta pasta: estilo.json (capacidades, roteiroExemplo, minutagem), tempos.json, main.js e os módulos que ele importa, mix.py.
3. ${path.join(LEMO, 'styles', estilo, 'STYLE.md')} — a identidade do estilo (fixa): o cenário novo usa os mesmos materiais, traço, paleta e luz.
4. ${path.join(RAIZ, 'docs', 'produto.md')} — os fatos do produto (não invente nada além disto).

O que fazer:
- Troque o cenário do motor pelo lugar acima: o fundo, os móveis e os objetos de cena. As cenas da dor passam a acontecer nos
  objetos deste lugar (reescreva as que dependiam do cenário antigo; cena que continua fazendo sentido pode ficar).
- As cenas seguem A HISTÓRIA DESTE VÍDEO, batida por batida (gancho, cada ação da dor, virada, final). O que a história usa do
  motor de hoje (personagens, agentes do meu-bot, frase digitada, cartão "Aguardando você", cartão final) fica como está; o que
  a história ou os gostos da pessoa dizem que NÃO entra (produto, marca, texto na tela, cartão final, endereço de site) sai das
  cenas deste motor. Nesse ponto a história e os gostos valem mais que a parte "história do meu-bot" do contrato; as regras
  técnicas do contrato (arquivos, roteiro, minutagem, tamanho, movimento, tudo local) continuam inteiras.
- As regras fixas dos gostos da pessoa (paleta, o que nunca aparece) valem para tudo o que você desenhar:
${ler('gostos/GOSTOS.md').slice(0, 2500).split('\n').map(l => '  > ' + l).join('\n')}
- Mantenha o motor guiado pelo roteiro.json e funcionando sem ele. Se mudar, tirar ou criar cenas, deixe coerentes entre si:
  tempos.json (cenas e marcas), a minutagem do estilo.json (mesmos ids e durações), o main.js e o mix.py (os efeitos seguem as cenas).
- Atualize no estilo.json: "capacidades" (descreva ESTE cenário e as cenas de agora, concreto: entra no prompt de quem escreve o
  roteiro) e "roteiroExemplo" (o formato exato do roteiro deste motor; campo que as cenas não usam mais, como "textos.ordem"
  quando ninguém digita frase, sai do exemplo). Deixe "pronto": false: o servidor marca depois de conferir.
- Refaça o poster.jpg com um quadro do cenário novo.

No fim faça a conferência completa, a MESMA que o servidor faz depois: ${CONFERIR(motor)}
Se o estilo.json tem "minutagem", rode também: node ${JSON.stringify(path.join(RAIZ, 'ferramentas', 'conferir-minutagem.mjs'))} ${motor}
Só termine quando sair "RESULT: PASS"; se reprovar, corrija e rode de novo. Abra os quadros (Read) e confira que o lugar se reconhece
sem legenda e que nada do cenário antigo sobrou em cena.
Termine respondendo só com o JSON {"ok": true, "resumo": "o que o cenário mostra e o que mudou nas cenas"}.`;
}
async function criarCenario(id) {
  const p = lerProjeto(id, 'projeto.json'); if (!p?.cenario?.proposta) return;
  const estilo = p.estilo || 'cartoon-3d', motor = motorDoCenario(id), dir = path.join(MOTORES, motor);
  const job = CENARIOS[id] = { fase: 'preparando', log: [], inicio: Date.now(), tentativa: 1 }; log('CENÁRIO começou', id, '·', p.cenario.proposta.lugar);
  const marca = c => { const q = lerProjeto(id, 'projeto.json'); if (!q) return; q.cenario = { ...(q.cenario || {}), ...c }; if (c.estado === 'pronto') { q.etapa = 'roteiro'; fs.rmSync(path.join(DADOS, 'projetos', id, 'roteiro.json'), { force: true }); } gravaProjeto(q); };
  try {
    job.espera = true;               // enquanto espera, não ocupa vaga de montagem
    while (!motorPronto(estilo)) {   // o cenário nasce de uma cópia do motor do estilo: espera a montagem dele
      const m = MONTAGENS[estilo]; if (!m) montarMotor(estilo); else if (m.erro) throw new Error('a montagem do motor do estilo falhou: ' + m.erro);
      job.fase = 'esperando o motor do estilo ficar pronto'; await new Promise(r => setTimeout(r, 5000));
      if (!lerProjeto(id, 'projeto.json')) throw new Error('o projeto foi excluído');
    }
    // o mesmo limite das montagens de motor; quem já está na fila de motores tem a vez antes (proximaDaFila roda na hora em que a vaga abre)
    while (emProducao() >= limiteDeMontagens() || filaDeMontagens().length) {
      job.fase = faseDaFila(emProducao() + filaDeMontagens().length); await new Promise(r => setTimeout(r, 5000));
      if (!lerProjeto(id, 'projeto.json')) throw new Error('o projeto foi excluído');
    }
    job.espera = false;
    fs.rmSync(dir, { recursive: true, force: true });
    fs.cpSync(path.join(MOTORES, estilo), dir, { recursive: true, filter: f => !/\/(out|conferencia[^/]*|montagem\.log)(\/|$)/.test(f.slice(MOTORES.length)) });
    const info = motorInfo(motor) || {}; delete info.montadoEm;
    fs.writeFileSync(path.join(dir, 'estilo.json'), JSON.stringify({ ...info, pronto: false, baseDe: estilo, cenario: p.cenario.proposta.lugar }, null, 1));
    fs.writeFileSync(path.join(dir, 'cenario.json'), JSON.stringify({ pedido: p.frase || '', historia: p.ideia, cenario: p.cenario.proposta }, null, 1));
    job.fase = 'o agente está criando o cenário';
    await cronometrar(job, dir, 'agente', () => agenteLongo(promptCenario(estilo, motor, p), dir, job));
    await concluirMontagem(motor, job, dir);      // a mesma conferência de um motor novo (quadros, som, render de teste, movimento)
    marca({ estado: 'pronto', motor, erro: null }); log('CENÁRIO pronto', id);
  } catch (e) { Object.assign(job, { fase: 'erro', fim: true, erro: e.message }); marca({ estado: 'erro', erro: e.message }); log('CENÁRIO ERRO', id, e.message); }
  proximaDaFila();
}
// O que a página vê da etapa. Criação que ficou para trás num reinício do servidor: o agente segue vivo e a montagem é
// adotada (adotarMontagens) pelo nome da pasta; aqui o projeto acompanha essa adoção e fecha a etapa quando ela termina.
function vistaCenario(p) {
  if (!p.cenario) return null;
  const id = p.id, motor = motorDoCenario(id); let job = CENARIOS[id] || null;
  if (p.cenario.estado === 'criando' && !cenarioAtivo(id)) {
    const adotada = MONTAGENS[motor];
    if (motorPronto(motor)) { p.cenario = { ...p.cenario, estado: 'pronto', motor, erro: null }; p.etapa = 'roteiro'; gravaProjeto(p); }
    else if (adotada && !adotada.fim) job = adotada;
    else { p.cenario = { ...p.cenario, estado: 'erro', erro: adotada?.erro || job?.erro || 'a criação do cenário parou antes de terminar' }; gravaProjeto(p); }
  }
  return { ...p.cenario, job: job ? vistaMontagem(job, 8) : null };
}
// Apaga a cópia do motor de um projeto, se nenhum outro projeto (um clone) a usa.
function soltaCenario(p, excetoId = p.id) {
  const motor = p?.cenario?.motor || motorDoCenario(p.id); if (!/^cenario-[a-z0-9-]+$/.test(motor)) return;
  if (projetos().some(q => q.id !== excetoId && q.cenario?.motor === motor)) return;
  fs.rmSync(path.join(MOTORES, motor), { recursive: true, force: true });
}

// ——— etapas 6–8: render, verificação, entrega (um render por vez neste Mac; os outros pedidos esperam na fila) ———
const JOBS = {};
// O render usa a máquina inteira (4 trabalhadores): dois juntos ficam mais lentos que um depois do outro. Então o pedido
// de um segundo vídeo não é recusado: entra na fila e começa sozinho quando o anterior termina.
let filaDoRender = Promise.resolve();
const jobAtivo = id => !!(JOBS[id] && !JOBS[id].pronto && !JOBS[id].erro);
function pedirVideo(id, opt = {}) {
  const naFrente = Object.values(JOBS).filter(j => !j.pronto && !j.erro).length;
  JOBS[id] = { fase: naFrente > 0 ? 'na fila' : 'preparando', log: [], pronto: false, erro: null, inicio: Date.now(), previa: !!opt.previa, som: !!opt.som, fila: naFrente > 0 };
  filaDoRender = filaDoRender.then(() => (opt.som ? gerarSom(id) : gerarVideo(id, opt))).catch(() => {});
  return { naFila: naFrente };
}
function rodar(cmd, args, opt, job) {
  return new Promise((ok, falha) => {
    const p = spawn(cmd, args, { ...opt, env: { ...process.env, PATH: `${process.env.HOME}/.local/bin:/opt/homebrew/bin:/usr/local/bin:${process.env.PATH}`, ...(opt.env || {}) } });
    const pega = d => { for (const l of String(d).split('\n').filter(Boolean)) { job.log.push(l.slice(0, 300)); if (job.log.length > 200) job.log.shift(); } };
    p.stdout.on('data', pega); p.stderr.on('data', pega);
    p.on('error', falha); p.on('close', c => c === 0 ? ok() : falha(new Error(`${path.basename(cmd)} terminou com código ${c}`)));
  });
}
// ——— narração (opcional): fala de cada cena pela voz local, antes do som, porque a duração da fala manda nos segundos da cena ———
const VOZ_PREP = { fase: null, log: [], erro: null };
function prepararVoz() {      // instala a voz local nas fontes de render (pacotes + modelo, ~350 MB, uma vez)
  if (VOZ_PREP.fase === 'instalando') return; Object.assign(VOZ_PREP, { fase: 'instalando', log: [], erro: null }); log('VOZ preparo começou');
  rodar('sh', ['plugin/skills/lemo-opuscar/scripts/setup.sh', 'deps', 'voice'], { cwd: LEMO, env: { LEMO_OPUSCAR_HOME: LEMO } }, VOZ_PREP)
    .then(() => { VOZ_PREP.fase = vozPronta({ lemo: LEMO }) ? 'pronta' : 'erro'; if (VOZ_PREP.fase === 'erro') VOZ_PREP.erro = 'a instalação terminou mas o modelo de voz não apareceu'; log('VOZ preparo', VOZ_PREP.fase); })
    .catch(e => { VOZ_PREP.fase = 'erro'; VOZ_PREP.erro = e.message + ' | ' + VOZ_PREP.log.slice(-2).join(' / '); log('VOZ preparo ERRO', VOZ_PREP.erro); });
}
const estadoDaVoz = id => ({ pronta: vozPronta({ lemo: LEMO }), vozes: vozesDe(), limite: LIMITE_FALA, preparo: VOZ_PREP.fase ? { fase: VOZ_PREP.fase, erro: VOZ_PREP.erro, log: VOZ_PREP.log.slice(-2) } : null, ultima: id ? lerProjeto(id, 'out/voz.json') : null });
// Gera as falas do roteiro, acerta `tempos` (a cena dura pelo menos a fala) no roteiro do projeto e devolve onde cada fala entra.
async function narrar(id, estilo, rt, job) {
  const dir = path.join(DADOS, 'projetos', id), relato = path.join(dir, 'out', 'voz.json'), mt = minutagemDoMotor(estilo);
  if (!mt || !rt.voz?.ligada || !Object.keys(rt.falas || {}).length) { fs.rmSync(relato, { force: true }); return []; }
  job.fase = 'voz';
  const m0 = minutagemDe(mt, rt), feitas = await falar({ falas: rt.falas, voz: rt.voz, cenas: m0.cenas.filter(c => c.ligada).map(c => c.id), pasta: path.join(dir, 'voz'), lemo: LEMO, rodar, job });
  const { tempos, avisos } = temposComVoz(mt, m0, rt.tempos, feitas), tp = normalizaTempos(mt, tempos);
  if (JSON.stringify(tp) !== JSON.stringify(normalizaTempos(mt, rt.tempos))) {      // a fala pediu mais tempo: vale para a tela também
    if (Object.keys(tp).length) rt.tempos = tp; else delete rt.tempos;
    fs.writeFileSync(path.join(dir, 'roteiro.json'), JSON.stringify(rt, null, 2));
  }
  const falas = minutagemDe(mt, rt).cenas.filter(c => c.ligada && feitas[c.id]).map(c => ({ cena: c.id, rotulo: c.rotulo, t: Math.round((c.ini + FOLGA.antes) * 1000) / 1000, dur: feitas[c.id].dur, cenaDur: c.dur, texto: feitas[c.id].texto, arquivo: feitas[c.id].arquivo }));
  fs.writeFileSync(relato, JSON.stringify({ voz: rt.voz, avisos, falas: falas.map(({ arquivo, ...f }) => f) }, null, 1));
  return falas;
}
function promptFalas(p, rt, m) {
  const cenas = m.cenas.filter(c => c.ligada);
  return `Você escreve a NARRAÇÃO de um vídeo vertical curto (Reels) do meu-bot-video, em português do Brasil. O vídeo já está roteirizado;
a narração é uma voz que acompanha as cenas. Escreva UMA fala curta por cena, para ser OUVIDA (frases simples, sem siglas, sem
parênteses, sem emoji). Uma voz sintética vai ler: escreva números por extenso quando soar melhor ("quarenta mensagens") e evite
palavras em inglês. Fatos do produto só os deste texto:
${ler('docs/produto.md').slice(0, 2500)}

HISTÓRIA:
${JSON.stringify(p.ideia, null, 1)}

O QUE O ESPECTADOR VÊ (resumo do roteiro): ${JSON.stringify(rt.resumo || [])}
A frase que o dono digita na virada: ${JSON.stringify(rt.textos?.ordem || '')}

CENAS (na ordem; números em caracteres: até o "ideal" a fala cabe na cena como está; entre o "ideal" e o "max" a cena estica para caber, e o vídeo fica mais longo; acima do "max" não cabe):
${cenas.map(c => `- ${c.id}: ${c.rotulo} (${c.parte}) · ideal até ${Math.max(16, Math.floor((c.dur - FOLGA.antes - FOLGA.depois) * 14))} · max ${Math.max(20, Math.floor((c.max - FOLGA.antes - FOLGA.depois) * 12))}`).join('\n')}

Regras: a fala diz o que a imagem NÃO diz sozinha (o sentimento, a consequência), sem descrever o desenho; a dor na 2ª pessoa
("você"); a virada e o OK no presente; a última cena (cartão final) convida a conhecer o meu-bot-video. Cena que fica melhor só
com som pode ficar sem fala (deixe de fora). Prefira ficar no "ideal"; nunca passe do "max".

Responda SÓ com um bloco \`\`\`json: { "falas": { "<id da cena>": "texto" } }`;
}
// O som de um projeto (trilha + efeitos do motor), sem render: copia o motor para build/, compõe a trilha gerada se o roteiro
// pedir e roda o mix.py. É o começo de todo vídeo e, sozinho, a etapa de Áudio (ouvir antes de renderizar).
async function prepararSom(id, job) {
  const dir = path.join(DADOS, 'projetos', id), build = path.join(dir, 'build'), out = path.join(dir, 'out');
  const estilo = motorDe(lerProjeto(id, 'projeto.json'));      // o motor do estilo ou a cópia com o cenário deste vídeo
  while (!motorPronto(estilo)) {   // o motor ainda está sendo montado: espera
    const m = MONTAGENS[estilo]; if (!m) montarMotor(estilo); else if (m.erro) throw new Error('a montagem do motor do estilo falhou: ' + m.erro);
    job.fase = 'esperando o motor do estilo'; await new Promise(r => setTimeout(r, 5000));
  }
  fs.rmSync(build, { recursive: true, force: true }); fs.cpSync(path.join(MOTORES, estilo), build, { recursive: true, filter: f => !/\/(out|conferencia)(\/|$)/.test(f) }); fs.mkdirSync(out, { recursive: true }); fs.mkdirSync(path.join(build, 'out'), { recursive: true });
  const rt = JSON.parse(fs.readFileSync(path.join(dir, 'roteiro.json'), 'utf8'));
  const falas = await narrar(id, estilo, rt, job);      // antes de tudo: a fala pode esticar cenas
  for (const [papel, v] of Object.entries(rt.musica || {})) if (String(v).startsWith('gerada:')) {   // trilha em código, gravada onde os motores procuram
    job.fase = 'compondo a trilha'; const nome = `mbv-gerada-${id}-${papel}-${v.slice(7)}`, wav = path.join(build, 'out', nome + '.wav');
    const pasta = path.join(path.dirname(casa(CFG.musicas)), 'tracks');
    if (!fs.existsSync(path.join(pasta, nome + '.mp3'))) {   // a mesma semente dá a mesma trilha: não compõe de novo a que já existe
      await rodar(PY, [path.join(VIRALSTICK, 'audio', 'music.py'), '--mood', v.slice(7), '--intensity', papel === 'dor' ? '0.45' : '0.65', '--dur', '75', '--seed', String(id.length * 7 + papel.length), '--out', wav], {}, job);
      await rodar('ffmpeg', ['-loglevel', 'error', '-y', '-i', wav, '-b:a', '192k', path.join(pasta, nome + '.mp3')], {}, job); }
    rt.musica[papel] = nome;
  }
  fs.writeFileSync(path.join(build, 'roteiro.json'), JSON.stringify(rt, null, 2));
  job.fase = 'som'; await rodar(PY, [path.join(build, 'mix.py')], { cwd: build }, job);
  if (falas.length) {      // a narração por cima do som do motor, com a trilha abaixando sob a voz
    const plano = path.join(build, 'out', 'voz-plano.json'); fs.writeFileSync(plano, JSON.stringify(falas.map(f => ({ arquivo: f.arquivo, t: f.t }))));
    await rodar(PY, [path.join(RAIZ, 'pagina', 'voz_mix.py'), path.join(build, 'out', 'mix.wav'), plano], {}, job);
  }
  return { dir, build, out, estilo };
}
async function gerarSom(id) {
  const job = JOBS[id] = { fase: 'preparando', log: [], pronto: false, erro: null, inicio: Date.now(), previa: false, som: true }; log('SOM começou', id);
  try {
    const { build, out } = await prepararSom(id, job);
    await rodar('ffmpeg', ['-loglevel', 'error', '-y', '-i', path.join(build, 'out', 'mix.wav'), '-b:a', '160k', path.join(out, 'som.mp3')], {}, job);
    Object.assign(job, { fase: 'pronto', pronto: true, segundos: Math.round((Date.now() - job.inicio) / 1000) }); log(`SOM pronto ${id} em ${job.segundos}s`);
  } catch (e) { job.erro = e.message; job.fase = 'erro'; log('SOM ERRO', id, e.message, '|', job.log.slice(-3).join(' / ')); }
}
// previa = render rápido (12 quadros/s, reduzido para 432×768) para aprovar antes do final: sem acabamento, sem verificação, sem entrega, sem marcar a música como usada
async function gerarVideo(id, { previa = false } = {}) {
  const job = JOBS[id] = { fase: 'preparando', log: [], pronto: false, erro: null, inicio: Date.now(), previa }; log(previa ? 'PRÉVIA começou' : 'VÍDEO começou', id);
  try {
    const { dir, build, out } = await prepararSom(id, job);
    job.fase = 'esperando a vez do render';
    await naVezDoRender(() => { job.fase = 'render'; return rodar('node', ['core/render/video.mjs', build, '--fps', previa ? '12' : '30', '--workers', '4', '--size', '1080x1920', '--out', path.join(build, 'out', 'video.mp4')], { cwd: LEMO, env: { RENDER_SLOTS: '1' } }, job); });   // o motor sempre desenha em 1080×1920: a prévia reduz depois
    if (previa) {
      const pv = path.join(out, 'previa.mp4'), peq = path.join(build, 'out', 'previa-peq.mp4'); job.fase = 'junção com o som';
      await rodar('ffmpeg', ['-loglevel', 'error', '-y', '-i', path.join(build, 'out', 'video.mp4'), '-vf', 'scale=432:768', '-c:v', 'libx264', '-crf', '24', peq], {}, job);
      await rodar('sh', [path.join(LEMO, 'core/render/mux.sh'), peq, path.join(build, 'out', 'mix.wav'), pv, '12', '0'], { cwd: LEMO, env: { LEMO_COLOR: 'bt709' } }, job);
      await rodar('ffmpeg', ['-loglevel', 'error', '-y', '-i', pv, '-vf', 'fps=0.85,scale=216:384,tile=8x6', '-frames:v', '1', path.join(out, 'folha-previa.jpg')], {}, job);
      Object.assign(job, { fase: 'pronto', pronto: true, segundos: Math.round((Date.now() - job.inicio) / 1000) }); log(`PRÉVIA pronta ${id} em ${job.segundos}s`); return;
    }
    job.fase = 'acabamento';
    const final = path.join(out, `${id}.mp4`);
    await rodar('sh', [path.join(RAIZ, 'pagina', 'acabamento.sh'), path.join(build, 'out', 'video.mp4'), path.join(build, 'out', 'mix.wav'), final, LEMO], { cwd: LEMO }, job);
    job.fase = 'verificação';
    await rodar('ffmpeg', ['-loglevel', 'error', '-y', '-i', final, '-vf', 'fps=0.85,scale=270:480,tile=8x6', '-frames:v', '1', path.join(out, 'folha.jpg')], {}, job);
    const q = { log: [] }; await rodar(PY, ['-I', path.join(RAIZ, 'pagina', 'qa.py'), final, '--kit', KIT, '--estilo', path.join(build, 'estilo.json')], {}, q).catch(() => {});   // metas do estilo (estilo.json → qa)
    fs.writeFileSync(path.join(out, 'qa.txt'), q.log.join('\n'));
    const passou = q.log.some(l => /RESULT: PASS/.test(l));
    try { fs.mkdirSync(casa(CFG.entregas), { recursive: true }); fs.copyFileSync(final, path.join(casa(CFG.entregas), `${id}.mp4`)); } catch (e) { job.log.push('não copiei para entregas: ' + e.message); }
    for (const [papel, faixa] of Object.entries(lerProjeto(id, 'roteiro.json')?.musica || {}))
      fs.appendFileSync(path.join(DADOS, 'gostos/musicas-usadas.jsonl'), JSON.stringify({ em: new Date().toISOString(), faixa, papel, projeto: id }) + '\n');
    const p = JSON.parse(fs.readFileSync(path.join(dir, 'projeto.json'), 'utf8')); p.etapa = 'avaliar'; p.video = `${id}.mp4`; p.qa = passou ? 'PASS' : 'FAIL';
    fs.writeFileSync(path.join(dir, 'projeto.json'), JSON.stringify(p, null, 2));
    Object.assign(job, { fase: 'pronto', pronto: true, qa: q.log.filter(l => /PASS|FAIL|LOW|ok /.test(l)), passou, segundos: Math.round((Date.now() - job.inicio) / 1000) });
    log(`VÍDEO pronto ${id} em ${job.segundos}s, verificação: ${passou ? 'PASS' : 'FAIL ' + job.qa.filter(l => /FAIL/.test(l)).join(' | ')}`);
  } catch (e) { job.erro = e.message; job.fase = 'erro'; log('VÍDEO ERRO', id, e.message, '|', job.log.slice(-3).join(' / ')); }
}

// ——— projetos ———
function novoProjeto(estilo, modo) {
  const agora = new Date(), id = `${agora.toISOString().slice(0, 10)}-${estilo}-${agora.getTime().toString(36).slice(-5)}`;
  const p = { id, titulo: `Novo vídeo · ${estiloDe(estilo)?.nome || estilo}`, estilo, modo, criado: agora.toISOString(), etapa: 'ideia' };
  fs.mkdirSync(path.join(DADOS, 'projetos', id), { recursive: true }); fs.writeFileSync(path.join(DADOS, 'projetos', id, 'projeto.json'), JSON.stringify(p, null, 2));
  fs.appendFileSync(path.join(DADOS, 'gostos/estilos-usados.jsonl'), JSON.stringify({ em: p.criado, estilo, modo, projeto: id }) + '\n');
  if (!motorPronto(estilo)) montarMotor(estilo);
  return p;
}
const slug = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 48);
function projetos() {
  const dir = path.join(DADOS, 'projetos');
  return fs.readdirSync(dir).filter(n => fs.existsSync(path.join(dir, n, 'projeto.json')))
    .map(n => JSON.parse(fs.readFileSync(path.join(dir, n, 'projeto.json'), 'utf8'))).sort((a, b) => b.criado.localeCompare(a.criado));
}

// ——— HTTP ———
const corpo = req => new Promise((ok, falha) => { let s = ''; req.on('data', d => { s += d; if (s.length > 1e6) req.destroy(); }); req.on('end', () => { try { ok(s ? JSON.parse(s) : {}); } catch (e) { falha(e); } }); });
const json = (res, code, obj) => { res.writeHead(code, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }); res.end(JSON.stringify(obj)); };

http.createServer(async (req, res) => {
  const u = new URL(req.url, 'http://127.0.0.1'), t0 = Date.now();
  res.on('finish', () => { if (res.statusCode === 409 && /\/roteiro$/.test(u.pathname)) return;   // esperando o motor do estilo: estado normal, não falha
    if (req.method !== 'GET' || res.statusCode >= 400) log(`${res.statusCode >= 400 ? 'PEDIDO FALHOU' : 'pedido'} ${req.method} ${u.pathname} ${res.statusCode} ${Date.now() - t0}ms`); });
  if (TOKEN) {
    const ck = /(?:^|;\s*)mbv=([^;]+)/.exec(req.headers.cookie || '')?.[1];
    if (u.searchParams.get('token') === TOKEN) res.setHeader('set-cookie', `mbv=${TOKEN}; HttpOnly; SameSite=Strict; Path=/`);
    else if (ck !== TOKEN) { res.writeHead(403); return res.end('sem token'); }
  }
  try {
    if (u.pathname === '/api/saude') return json(res, 200, { ok: true });
    if (u.pathname === '/api/estado' && req.method === 'GET') return json(res, 200, { projetos: projetos(), gostos: ler('gostos/GOSTOS.md'), ocupado: agentesEmCurso > 0, avaliacoes: avaliacoes(200).split('\n').filter(Boolean).length });
    if (u.pathname === '/api/ideias' && req.method === 'POST') {
      const { frase, projeto } = await corpo(req); if (!frase || frase.length > 600) return json(res, 400, { erro: 'escreva sobre o que é o vídeo (até 600 caracteres)' });
      const pj = projeto ? lerProjeto(projeto, 'projeto.json') : null, estilo = pj?.estilo || 'cartoon-3d';
      const r = extrairJSON(await agente(promptIdeias(frase, estilo, pj?.estrutura || 'livre')));
      return json(res, 200, { frase, ideias: (r.ideias || []).slice(0, 3) });
    }
    if (u.pathname === '/api/avaliar' && req.method === 'POST') {
      const { alvo, nota, comentario, ref } = await corpo(req);
      if (![1, -1].includes(nota)) return json(res, 400, { erro: 'nota é 1 ou -1' });
      fs.appendFileSync(path.join(DADOS, 'gostos/avaliacoes.jsonl'), JSON.stringify({ em: new Date().toISOString(), alvo: String(alvo || '').slice(0, 40), nota, comentario: String(comentario || '').slice(0, 600), ref }) + '\n');
      return json(res, 200, { ok: true });
    }
    if (u.pathname === '/api/escolher' && req.method === 'POST') {
      const { frase, ideia, projeto, cenario } = await corpo(req); if (!ideia?.titulo) return json(res, 400, { erro: 'ideia sem título' });
      let p = projeto ? lerProjeto(projeto, 'projeto.json') : null;
      if (!p) p = novoProjeto('cartoon-3d', 'escolha');   // pedido sem projeto (versão antiga da página)
      const dir = path.join(DADOS, 'projetos', p.id);
      if (cenarioAtivo(p.id)) return json(res, 409, { erro: 'o cenário deste vídeo ainda está sendo criado' });
      if (p.cenario) soltaCenario(p);      // história trocada: o cenário da anterior não serve mais
      Object.assign(p, { titulo: ideia.titulo, frase, etapa: cenario ? 'cenario' : 'roteiro', ideia }); delete p.video; delete p.qa; delete p.cenario;
      if (cenario) p.cenario = { estado: 'proposta' };
      fs.rmSync(path.join(dir, 'roteiro.json'), { force: true });
      fs.writeFileSync(path.join(dir, 'projeto.json'), JSON.stringify(p, null, 2));
      const id = p.id;
      fs.appendFileSync(path.join(DADOS, 'gostos/avaliacoes.jsonl'), JSON.stringify({ em: p.criado, alvo: 'ideia-escolhida', nota: 1, comentario: `escolheu "${ideia.titulo}" para o pedido "${frase}"`, ref: id }) + '\n');
      return json(res, 200, p);
    }
    if (u.pathname === '/api/gostos/resumir' && req.method === 'POST') {
      const txt = await agente(promptResumo()); const m = txt.match(/```(?:markdown|md)?\s*([\s\S]*?)```/);
      return json(res, 200, { proposta: (m ? m[1] : txt).trim() + '\n' });   // só grava com o OK da pessoa (PUT abaixo)
    }
    if (u.pathname === '/api/gostos' && req.method === 'PUT') {
      const { texto } = await corpo(req); if (typeof texto !== 'string' || texto.length < 20) return json(res, 400, { erro: 'texto curto demais' });
      fs.writeFileSync(path.join(DADOS, 'gostos/GOSTOS.md'), texto); return json(res, 200, { ok: true });
    }
    let m;
    if ((m = u.pathname.match(/^\/api\/projeto\/([a-z0-9-]+)\/clonar$/)) && req.method === 'POST') {
      const o = lerProjeto(m[1], 'projeto.json'); if (!o) return json(res, 404, { erro: 'projeto não existe' });
      const agora = new Date(), estilo = o.estilo || 'cartoon-3d', id = `${agora.toISOString().slice(0, 10)}-${estilo}-${agora.getTime().toString(36).slice(-5)}`;
      const p = { id, titulo: o.titulo, estilo, estrutura: o.estrutura, modo: o.modo, frase: o.frase, ideia: o.ideia, criado: agora.toISOString(), etapa: 'editar', clonadoDe: o.id, ...(o.cenario?.estado === 'pronto' ? { cenario: o.cenario } : {}) };
      const dir = path.join(DADOS, 'projetos', id); fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(path.join(dir, 'projeto.json'), JSON.stringify(p, null, 2));
      const rt = lerProjeto(o.id, 'roteiro.json'); if (rt) fs.writeFileSync(path.join(dir, 'roteiro-original.json'), JSON.stringify(rt, null, 2));
      fs.appendFileSync(path.join(DADOS, 'gostos/estilos-usados.jsonl'), JSON.stringify({ em: p.criado, estilo, modo: 'clone', projeto: id }) + '\n');
      return json(res, 200, p);
    }
    if ((m = u.pathname.match(/^\/api\/projeto\/([a-z0-9-]+)\/historia$/)) && req.method === 'PUT') {
      const p = lerProjeto(m[1], 'projeto.json'); if (!p) return json(res, 404, { erro: 'projeto não existe' });
      const { ideia } = await corpo(req); if (!ideia?.titulo?.trim()) return json(res, 400, { erro: 'a história precisa de um título' });
      const antes = p.ideia || {}, nova = { ...antes };
      for (const k of ['titulo', 'nicho', 'gancho', 'virada', 'final']) if (typeof ideia[k] === 'string') nova[k] = ideia[k].trim().slice(0, 1200);
      if (Array.isArray(ideia.dor)) nova.dor = ideia.dor.map(x => String(x).trim()).filter(Boolean).slice(0, 12).map(x => x.slice(0, 400));
      const mudou = ['titulo', 'gancho', 'dor', 'virada', 'final'].filter(k => JSON.stringify(antes[k]) !== JSON.stringify(nova[k]));
      Object.assign(p, { ideia: nova, titulo: nova.titulo, etapa: 'roteiro' }); delete p.video; delete p.qa;
      const dir = path.join(DADOS, 'projetos', p.id); fs.rmSync(path.join(dir, 'roteiro.json'), { force: true });
      fs.writeFileSync(path.join(dir, 'projeto.json'), JSON.stringify(p, null, 2));
      if (mudou.length) fs.appendFileSync(path.join(DADOS, 'gostos/avaliacoes.jsonl'), JSON.stringify({ em: new Date().toISOString(), alvo: 'historia-editada', nota: 1,
        comentario: `editou ${mudou.join(', ')} da história "${antes.titulo}"${p.clonadoDe ? ' (clone de ' + p.clonadoDe + ')' : ''}`, ref: { antes: Object.fromEntries(mudou.map(k => [k, antes[k]])), depois: Object.fromEntries(mudou.map(k => [k, nova[k]])) } }) + '\n');
      return json(res, 200, p);
    }
    if (u.pathname === '/api/elenco' && req.method === 'GET') return json(res, 200, { personagens: elenco() });
    if (u.pathname === '/api/elenco' && req.method === 'PUT') {   // salva/atualiza personagens da série por papel (voce, rival, …)
      const { personagens } = await corpo(req); if (!Array.isArray(personagens) || !personagens.length) return json(res, 400, { erro: 'nenhum personagem' });
      const atual = elenco(), hexOk = v => /^#[0-9a-f]{6}$/i.test(v || '');
      for (const p of personagens.slice(0, 8)) { if (!/^[a-z0-9-]{2,20}$/.test(p.papel || '')) continue;
        const cores = Object.fromEntries(Object.entries(p.cores || {}).filter(([k, v]) => /^[a-z]{2,12}$/.test(k) && hexOk(v)));
        const novo = { papel: p.papel, nome: txt(p.nome, 60, ''), descricao: txt(p.descricao, 300, ''), cores, estilo: p.estilo === 'longo' ? 'longo' : 'curto', oculos: !!p.oculos, bigode: !!p.bigode };
        const i = atual.findIndex(x => x.papel === p.papel); if (i >= 0) atual[i] = { ...atual[i], ...novo, nome: novo.nome || atual[i].nome, descricao: novo.descricao || atual[i].descricao }; else atual.push(novo); }
      fs.writeFileSync(path.join(DADOS, 'gostos/elenco.json'), JSON.stringify({ personagens: atual }, null, 2) + '\n'); return json(res, 200, { personagens: atual });
    }
    if (u.pathname === '/api/estruturas' && req.method === 'GET') return json(res, 200, { estruturas: estruturas(), ultimas: ultimasEstruturas(2) });
    if ((m = u.pathname.match(/^\/api\/projeto\/([a-z0-9-]+)\/estrutura$/)) && req.method === 'POST') {
      const p = lerProjeto(m[1], 'projeto.json'); if (!p) return json(res, 404, { erro: 'projeto não existe' });
      const { estrutura, modo } = await corpo(req); if (!estruturaDe(estrutura)) return json(res, 400, { erro: 'estrutura desconhecida' });
      Object.assign(p, { estrutura, modoEstrutura: modo === 'aleatorio' ? 'aleatorio' : 'escolha' });
      fs.writeFileSync(path.join(DADOS, 'projetos', p.id, 'projeto.json'), JSON.stringify(p, null, 2)); return json(res, 200, p);
    }
    if (u.pathname === '/api/estilos' && req.method === 'GET') {
      const ult = ultimosEstilos(3);
      return json(res, 200, { ultimos: ult, estilos: catalogo().map(e => ({ ...e, pronto: motorPronto(e.slug), montando: !!(MONTAGENS[e.slug] && !MONTAGENS[e.slug].fim), recente: ult.includes(e.slug) })),
        montagens: Object.fromEntries(Object.entries(MONTAGENS).map(([k, v]) => [k, vistaMontagem(v, 6)])) });
    }
    if ((m = u.pathname.match(/^\/estilos\/poster\/([a-z0-9-]+)\.jpg$/))) {
      const s1 = m[1], f = [path.join(MOTORES, s1, 'poster.jpg'), path.join(LEMO, 'styles', s1, 'poster.jpg')].find(x => fs.existsSync(x));
      if (!f) { res.writeHead(404); return res.end(); }
      res.writeHead(200, { 'content-type': 'image/jpeg', 'cache-control': 'max-age=3600' }); return fs.createReadStream(f).pipe(res);
    }
    if (u.pathname === '/api/estilos/sortear' && req.method === 'POST') {
      const { soProntos } = await corpo(req), ult = ultimosEstilos(3);
      let pool = catalogo().filter(e => !ult.includes(e.slug)); if (soProntos) pool = pool.filter(e => motorPronto(e.slug));
      if (!pool.length) return json(res, 409, { erro: soProntos ? 'ainda não há outro estilo pronto além dos últimos usados: desligue "só prontos"' : 'nenhum estilo disponível' });
      const e = pool[Math.floor(Math.random() * pool.length)]; return json(res, 200, { estilo: { ...e, pronto: motorPronto(e.slug) } });
    }
    if (u.pathname === '/api/estilos/sugerir' && req.method === 'POST') {
      const { frase } = await corpo(req), ult = ultimosEstilos(3), cat = catalogo().filter(e => !ult.includes(e.slug));
      const lista = cat.map(e => `${e.slug} | ${e.nome} | ${e.categoria} | ${e.linha}${motorPronto(e.slug) ? ' | PRONTO' : ''}`).join('\n');
      const r = extrairJSON(await agente(`Você escolhe o estilo visual do próximo vídeo de divulgação do meu-bot (vídeos verticais, só música e efeitos, sem narração nem
legenda; a história mostra a dor do dono de um negócio e a virada com os agentes do meu-bot).
${frase ? `SOBRE O QUE É O VÍDEO: "${frase}"\n` : ''}
GOSTOS DA PESSOA:\n${ler('gostos/GOSTOS.md')}\nAVALIAÇÕES RECENTES:\n${avaliacoes(60) || '(nenhuma)'}
ÚLTIMOS ESTILOS USADOS (não sugira): ${JSON.stringify(ult)}
ESTILOS (slug | nome | categoria | linha | PRONTO = gera em ~2 min; os outros levam ~30 min para montar na 1ª vez):
${lista}

Sugira 3 estilos BEM diferentes entre si que sirvam para propaganda de produto e contem bem essa história sem palavras.
Responda SÓ com um bloco \`\`\`json: {"sugestoes":[{"slug":"…","porque":"uma frase citando os gostos"}]}`));
      const ok = new Set(cat.map(e => e.slug));
      return json(res, 200, { sugestoes: (r.sugestoes || []).filter(x => ok.has(x.slug)).slice(0, 3).map(x => ({ ...catalogo().find(e => e.slug === x.slug), porque: txt(x.porque, 300, ''), pronto: motorPronto(x.slug) })) });
    }
    if (u.pathname === '/api/projeto/novo' && req.method === 'POST') {
      const { estilo, modo } = await corpo(req); if (!estiloDe(estilo)) return json(res, 400, { erro: 'estilo desconhecido' });
      return json(res, 200, novoProjeto(estilo, modo === 'aleatorio' ? 'aleatorio' : 'escolha'));
    }
    if ((m = u.pathname.match(/^\/api\/motor\/([a-z0-9-]+)\/montar$/)) && req.method === 'POST') { if (!estiloDe(m[1])) return json(res, 404, { erro: 'estilo desconhecido' }); delete MONTAGENS[m[1]]; montarMotor(m[1]); return json(res, 200, { ok: true }); }
    if ((m = u.pathname.match(/^\/api\/projeto\/([a-z0-9-]+)$/)) && req.method === 'GET') {
      const id = m[1]; const p = lerProjeto(id, 'projeto.json'); if (!p) return json(res, 404, { erro: 'projeto não existe' });
      const est = p.estilo || 'cartoon-3d', cenario = vistaCenario(p), mot = motorDe(p);      // vistaCenario pode fechar a etapa: vem antes de motorDe
      return json(res, 200, { estrutura: estruturaDe(p.estrutura) || null, projeto: p, cenario, roteiro: lerProjeto(id, 'roteiro.json'), job: JOBS[id] || null, cenas: mot === 'cartoon-3d' ? CENAS : null,
        minutagem: minutagemDe(minutagemDoMotor(mot), lerProjeto(id, 'roteiro.json') || {}), alvo: Number(opcao('DURACAO', 55)) || 55, duracaoTipica: motorInfo(mot)?.duracaoTipica || null,
        trilhas: { livres: musicas().filter(x => !usadas(id).includes(x.id)), climas: CLIMAS }, voz: estadoDaVoz(id),
        estilo: { ...(estiloDe(est) || { slug: est }), pronto: motorPronto(est), montagem: MONTAGENS[est] ? vistaMontagem(MONTAGENS[est], 8) : null } });
    }
    if ((m = u.pathname.match(/^\/api\/projeto\/([a-z0-9-]+)$/)) && req.method === 'DELETE') {
      const id = m[1], dir = path.join(DADOS, 'projetos', id);
      if (JOBS[id] && !JOBS[id].pronto && !JOBS[id].erro) return json(res, 409, { erro: 'este vídeo ainda está sendo gerado' });
      if (cenarioAtivo(id)) return json(res, 409, { erro: 'o cenário deste vídeo ainda está sendo criado' });
      const pd = lerProjeto(id, 'projeto.json'); if (!pd) return json(res, 404, { erro: 'projeto não existe' });
      if (pd.cenario) soltaCenario(pd);
      fs.rmSync(dir, { recursive: true, force: true }); delete JOBS[id]; delete CENARIOS[id]; return json(res, 200, { ok: true });
    }
    if ((m = u.pathname.match(/^\/api\/projeto\/([a-z0-9-]+)\/roteiro$/))) {
      const id = m[1], dir = path.join(DADOS, 'projetos', id); const p = lerProjeto(id, 'projeto.json'); if (!p) return json(res, 404, { erro: 'projeto não existe' });
      const est = motorDe(p), marca = etapa => { if (p.etapa !== etapa) { p.etapa = etapa; fs.writeFileSync(path.join(dir, 'projeto.json'), JSON.stringify(p, null, 2)); } };
      const valida = r => comMinutagem(est, r, est !== 'cartoon-3d' ? validaGenerico(r, motorInfo(est)?.roteiroExemplo, p.id, est.startsWith('cenario-')) : validaRoteiro(r, p.id));
      if (req.method === 'POST') {
        if (p.etapa === 'cenario') return json(res, 409, { erro: 'termine a etapa Cenário antes do roteiro' });
        if (p.estilo && p.estilo !== 'cartoon-3d' && !motorPronto(p.estilo)) return json(res, 409, { erro: 'o motor deste estilo ainda está sendo montado; o roteiro sai assim que ele ficar pronto', esperando: true });
        const r = valida(extrairJSON(await agente(promptRoteiro(p)))); fs.writeFileSync(path.join(dir, 'roteiro.json'), JSON.stringify(r, null, 2)); if (p.etapa === 'audio') marca('roteiro'); return json(res, 200, { roteiro: r, cenas: est === 'cartoon-3d' ? CENAS : null, minutagem: minutagemDe(minutagemDoMotor(est), r) }); }
      if (req.method === 'PUT') { const r = valida(await corpo(req)); fs.writeFileSync(path.join(dir, 'roteiro.json'), JSON.stringify(r, null, 2));
        if (u.searchParams.get('aprovar') === '1') marca('audio'); else if (u.searchParams.get('aprovar') === '0') marca('roteiro');   // roteiro aprovado → etapa de Áudio; "mudar o roteiro" volta
        return json(res, 200, { roteiro: r, minutagem: minutagemDe(minutagemDoMotor(est), r) }); }
    }
    if ((m = u.pathname.match(/^\/api\/projeto\/([a-z0-9-]+)\/cenario\/(propor|criar|pular)$/)) && req.method === 'POST') {
      const id = m[1], p = lerProjeto(id, 'projeto.json'); if (!p) return json(res, 404, { erro: 'projeto não existe' });
      if (!p.ideia) return json(res, 400, { erro: 'escolha a história antes do cenário' });
      if (cenarioAtivo(id) || jobAtivo(id)) return json(res, 409, { erro: cenarioAtivo(id) ? 'o cenário deste vídeo já está sendo criado' : 'este vídeo está sendo gerado' });
      const b = await corpo(req);
      if (m[2] === 'pular') {      // segue com o cenário que o motor do estilo já tem
        soltaCenario(p); delete p.cenario; p.etapa = 'roteiro'; gravaProjeto(p); return json(res, 200, { projeto: p });
      }
      if (m[2] === 'propor') {     // o agente lê o contexto (pedido, história, o que o motor mostra) e propõe; nada é construído ainda
        const proposta = limpaProposta(extrairJSON(await agente(promptProporCenario(p, txt(b.dica, 300, '')))));
        if (!proposta.lugar || !proposta.descricao) return json(res, 502, { erro: 'o agente não devolveu uma proposta de cenário; peça de novo' });
        const q = lerProjeto(id, 'projeto.json') || p; q.cenario = { estado: 'proposta', proposta }; q.etapa = 'cenario'; delete q.video; delete q.qa; gravaProjeto(q);
        return json(res, 200, { cenario: q.cenario });
      }
      const proposta = limpaProposta(b.proposta || p.cenario?.proposta);
      if (!proposta.lugar || !proposta.descricao) return json(res, 400, { erro: 'diga o lugar e o que se vê nele' });
      p.cenario = { estado: 'criando', proposta, pedidoEm: new Date().toISOString() }; p.etapa = 'cenario'; delete p.video; delete p.qa; gravaProjeto(p);
      fs.appendFileSync(path.join(DADOS, 'gostos/avaliacoes.jsonl'), JSON.stringify({ em: new Date().toISOString(), alvo: 'cenario-aprovado', nota: 1, comentario: `pediu o cenário "${proposta.lugar}" para a história "${p.ideia.titulo}"`, ref: id }) + '\n');
      criarCenario(id); return json(res, 200, { cenario: vistaCenario(p) });
    }
    if ((m = u.pathname.match(/^\/api\/projeto\/([a-z0-9-]+)\/ajustar$/)) && req.method === 'POST') {   // tempos que levam o total do roteiro enviado até a duração alvo
      const p = lerProjeto(m[1], 'projeto.json'); if (!p) return json(res, 404, { erro: 'projeto não existe' });
      const mt = minutagemDoMotor(motorDe(p)); if (!mt) return json(res, 400, { erro: 'este estilo ainda não deixa mudar os tempos das cenas' });
      const b = await corpo(req), alvo = Number(b.alvo) > 0 ? Number(b.alvo) : Number(opcao('DURACAO', 55)) || 55, tempos = ajustarAoAlvo(mt, b.roteiro || {}, alvo);
      return json(res, 200, { tempos, minutagem: minutagemDe(mt, { ...(b.roteiro || {}), tempos }) });
    }
    if (u.pathname === '/api/voz' && req.method === 'GET') return json(res, 200, estadoDaVoz());
    if (u.pathname === '/api/voz/preparar' && req.method === 'POST') { if (!vozPronta({ lemo: LEMO })) prepararVoz(); return json(res, 200, estadoDaVoz()); }
    if ((m = u.pathname.match(/^\/api\/projeto\/([a-z0-9-]+)\/falas$/)) && req.method === 'POST') {   // o agente escreve uma fala por cena, no tamanho que cabe em cada uma
      const id = m[1], p = lerProjeto(id, 'projeto.json'), rt = lerProjeto(id, 'roteiro.json'); if (!p || !rt) return json(res, 400, { erro: 'aprove o roteiro antes' });
      const est = motorDe(p), mt = minutagemDoMotor(est); if (!mt) return json(res, 400, { erro: 'a narração só existe nos estilos que deixam mudar os tempos das cenas' });
      const falas = validaFalas(mt, extrairJSON(await agente(promptFalas(p, rt, minutagemDe(mt, rt)))).falas);
      rt.falas = falas; rt.voz = validaVoz({ ...(rt.voz || {}), ligada: true }); fs.writeFileSync(path.join(DADOS, 'projetos', id, 'roteiro.json'), JSON.stringify(rt, null, 2));
      return json(res, 200, { roteiro: rt, minutagem: minutagemDe(mt, rt) });
    }
    if ((m = u.pathname.match(/^\/api\/projeto\/([a-z0-9-]+)\/som$/)) && req.method === 'POST') {   // etapa de Áudio: só o som (trilha + efeitos), para ouvir antes do render
      const id = m[1]; if (!lerProjeto(id, 'roteiro.json')) return json(res, 400, { erro: 'aprove o roteiro antes' });
      if (jobAtivo(id)) return json(res, 409, { erro: 'este vídeo já está sendo gerado ou na fila' });
      return json(res, 200, { ok: true, ...pedirVideo(id, { som: true }) });
    }
    if ((m = u.pathname.match(/^\/api\/projeto\/([a-z0-9-]+)\/gerar$/)) && req.method === 'POST') {
      const id = m[1]; if (!lerProjeto(id, 'roteiro.json')) return json(res, 400, { erro: 'aprove o roteiro antes' });
      if (jobAtivo(id)) return json(res, 409, { erro: 'este vídeo já está sendo gerado ou na fila' });
      return json(res, 200, { ok: true, ...pedirVideo(id) });
    }
    if ((m = u.pathname.match(/^\/api\/projeto\/([a-z0-9-]+)\/previa$/)) && req.method === 'POST') {
      const id = m[1]; if (!lerProjeto(id, 'roteiro.json')) return json(res, 400, { erro: 'salve o roteiro antes' });
      if (jobAtivo(id)) return json(res, 409, { erro: 'este vídeo já está sendo gerado ou na fila' });
      return json(res, 200, { ok: true, ...pedirVideo(id, { previa: true }) });
    }
    if ((m = u.pathname.match(/^\/projetos\/([a-z0-9-]+)\/out\/([\w.-]+)$/))) {
      const f = path.join(DADOS, 'projetos', m[1], 'out', m[2]); if (!fs.existsSync(f)) { res.writeHead(404); return res.end(); }
      const st = fs.statSync(f), tipo = TIPOS[path.extname(f)] || 'text/plain; charset=utf-8', rg = /bytes=(\d*)-(\d*)/.exec(req.headers.range || '');
      if (rg) { const a = +rg[1] || 0, b = rg[2] ? +rg[2] : st.size - 1; res.writeHead(206, { 'content-type': tipo, 'content-range': `bytes ${a}-${b}/${st.size}`, 'accept-ranges': 'bytes', 'content-length': b - a + 1 }); return fs.createReadStream(f, { start: a, end: b }).pipe(res); }
      res.writeHead(200, { 'content-type': tipo, 'content-length': st.size, 'accept-ranges': 'bytes' }); return fs.createReadStream(f).pipe(res);
    }
    // estáticos
    const f = path.join(UI, u.pathname === '/' ? 'index.html' : path.normalize(u.pathname).replace(/^(\.\.[/\\])+/, ''));
    if (f.startsWith(UI) && fs.existsSync(f) && fs.statSync(f).isFile()) { res.writeHead(200, { 'content-type': TIPOS[path.extname(f)] || 'application/octet-stream' }); return fs.createReadStream(f).pipe(res); }
    res.writeHead(404); res.end('não achei');
  } catch (e) { log('ERRO', req.method, u.pathname, e.message); json(res, 500, { erro: e.message }); }
}).listen(PORTA, '127.0.0.1', () => { log(`Estúdio do meu-bot-video em http://127.0.0.1:${PORTA}`); adotarMontagens(); retomarFila(); });
