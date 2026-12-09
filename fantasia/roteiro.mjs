// O pedido de uma cena nova do Estúdio de fantasia, a pasta da cena e o que o agente recebe em cada etapa:
// escrever o roteiro da cena (elenco, cenário, planos), construir a cena no Blender, ajustar, corrigir.
// A biblioteca (bonecos de peças, cenário, efeitos, planos), o manual e os exemplos são do meu-bot-video.
import fs from 'node:fs'; import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const AQUI = path.dirname(fileURLToPath(import.meta.url)), CINEMA = path.resolve(AQUI, '..', 'cinema');
/** O palco que o Blender roda para este Estúdio (o cinema/blender.mjs lê de MBV_PALCO). */
export const PALCO = path.join(AQUI, 'base', 'palco.py');

/** O ponto de partida da cena: o exemplo que o agente recebe pronto e reescreve. */
export const BASES = {
  quarto: { rotulo: 'Interior', serve: 'cena dentro de um cômodo: quarto de poções, oficina, biblioteca, loja, cozinha' },
  castelo: { rotulo: 'Exterior', serve: 'cena ao ar livre: pátio de castelo, praça, ponte, jardim, ilhas flutuantes' },
};
export const FORMATOS = {
  horizontal: { rotulo: 'Horizontal 16:9', largura: 1920, altura: 1080 },
  vertical: { rotulo: 'Vertical 9:16 (Reels, Shorts, TikTok)', largura: 1080, altura: 1920 },
  quadrado: { rotulo: 'Quadrado 1:1', largura: 1080, altura: 1080 },
};
export const DURACAO = { min: 8, max: 20, padrao: 12 };
export const PLANOS = { min: 3, max: 6 };
export const FPS = 30;
export const MINUTOS_DO_AGENTE = 40;
/** As ferramentas do agente que constrói a cena: lê, escreve e fotografa. Nunca o Blender nem o Python soltos. */
export const FERRAMENTAS = 'Read,Write,Edit,Glob,Grep,Bash(node foto.mjs:*),Bash(ls:*)';
/** Pastas fora da cena que o agente pode ler: o manual, o contrato, a biblioteca, os exemplos e o mbv do cinema. */
export const pastasDeLeitura = () => [AQUI, path.join(CINEMA, 'base')];

/** Confere o pedido de uma cena nova; devolve os dados do projeto ou lança o erro em português. */
export function validaPedido({ pedido, formato, duracao }, padroes = {}) {
  const texto = String(pedido || '').trim().slice(0, 4000);
  if (texto.length < 8) throw new Error('conte em uma frase o que acontece na cena');
  const f = FORMATOS[formato] ? formato : (FORMATOS[padroes.formato] ? padroes.formato : 'horizontal');
  let d = Number(duracao); if (!Number.isFinite(d) || d <= 0) d = Number(padroes.duracao) || DURACAO.padrao;
  d = Math.round(Math.min(DURACAO.max, Math.max(DURACAO.min, d)));
  return { pedido: texto, formato: f, duracao: d, fps: FPS, largura: FORMATOS[f].largura, altura: FORMATOS[f].altura, semente: 7 };
}

/** A pasta da cena de um projeto (onde o agente trabalha). */
export const pastaDaCena = pastaDoProjeto => path.join(pastaDoProjeto, 'cena');

/** Deixa a pasta da cena pronta: o exemplo como cena.py (se ainda não há cena) e o foto.mjs, reescrito a cada vez. */
export function prepararPasta(p, pastaDoProjeto) {
  const cena = pastaDaCena(pastaDoProjeto); fs.mkdirSync(cena, { recursive: true });
  const arq = path.join(cena, 'cena.py'), base = BASES[p.ficha?.base] ? p.ficha.base : 'quarto';
  if (!fs.existsSync(arq)) fs.copyFileSync(path.join(AQUI, 'exemplos', `${base}.py`), arq);
  // o caminho do repositório muda (o app baixa de novo): o foto.mjs é reescrito a cada vez
  fs.writeFileSync(path.join(cena, 'foto.mjs'), `// Fotos rápidas da cena para olhar enquanto trabalha: node foto.mjs --folha 6 | node foto.mjs --t 1.5,3\nprocess.env.MBV_FOTO = '1';\nprocess.env.MBV_PALCO = ${JSON.stringify(PALCO)};\nawait import(${JSON.stringify(pathToFileURL(path.join(CINEMA, 'blender.mjs')).href)});\n`);
  return cena;
}

/** Os planos que a cena declarou (o palco grava planos.json a cada vez que roda): [{ de, ate }]. */
export function lerPlanos(cena) {
  try { const l = JSON.parse(fs.readFileSync(path.join(cena, 'planos.json'), 'utf8')); return Array.isArray(l) ? l.filter(x => Number.isFinite(x.de) && Number.isFinite(x.ate) && x.ate > x.de) : []; } catch { return []; }
}
/** O instante do meio de cada plano: é o quadro que a pessoa vê na folha de teste. */
export const meiosDosPlanos = (planos, duracao) => planos.map(x => +Math.min(duracao, (x.de + x.ate) / 2).toFixed(2));
/** A grade da folha de teste: [colunas, linhas] para n quadros. */
export function gradeDaFolha(n, deitado) {
  const colunas = deitado ? (n <= 1 ? 1 : n <= 4 ? 2 : 3) : Math.min(n, 3);
  return [colunas, Math.ceil(n / colunas)];
}

const ler = f => { try { return fs.readFileSync(f, 'utf8'); } catch { return ''; } };
const formatoEmTexto = p => `${p.largura} × ${p.altura} (${FORMATOS[p.formato].rotulo}), ${p.duracao} s a ${p.fps} quadros por segundo (${Math.round(p.duracao * p.fps)} quadros)`;
const gostosEmTexto = gostos => gostos ? `\n## O que a pessoa considera bom (as regras fixas dela valem; a cena não tem texto nem som de qualquer jeito)\n${gostos.slice(0, 2500)}\n` : '';

// ——— o roteiro da cena: o agente descreve elenco, cenário e planos; a pessoa ajusta e confirma ———
const CAMPOS = ['historia', 'elenco', 'cenario', 'planos', 'luz'];
export const ROTULOS_DA_FICHA = { historia: 'A história', elenco: 'O elenco', cenario: 'O cenário', planos: 'Os planos', luz: 'Luz e efeitos' };
const CATALOGO = `- Cabelo: curto, longo, coques, espetado, tigela, careca.
- Chapéu: bruxa, feltro, capuz, coroa, gorro, orelhas (de gato), ou nenhum.
- Túnica: sino (curta), longa (até o chão), capa, casaco.
- Na mão: cajado, lanterna, lupa, frasco, livro, varinha, ou nada.
- Rosto: neutro, feliz, susto, bravo, triste, falando, piscando.
- Gestos: andar, virar, girar, pular, levantar as mãos, acenar, apontar, estender a mão, olhar para algo, assentir, negar, inclinar, tremer, flutuar, aparecer, sumir, falar (só o gesto: a cena é muda).
- Cenário de interior: sala, janela, prateleira com frascos e livros, mesa, banco, vela, lampião, cartaz, vaso, pilha de livros, caldeirão, baú, tapete, círculo mágico.
- Cenário de exterior: céu com degradê, sol ou lua, piso de pedra, gramado, ilha flutuante, torre, árvore, pedra, nuvem, mureta, varal de luzes.
- Efeitos: poeira de luz, faíscas, fumaça, cone de luz, cristal, clarão, véu de cor, escurecer, tremor de câmera.`;

export function promptFicha(p, { gostos = '', dica = '' } = {}) {
  return `Você prepara o ROTEIRO de uma cena curta de animação 3D, que depois será construída no Blender, no Estúdio de fantasia do meu-bot-video. Responda em português do Brasil. Não construa nada agora: só o roteiro.

## O pedido da pessoa
${p.pedido}

## A cena
${formatoEmTexto(p)}. Muda: sem voz, sem som e sem texto na tela. A história é contada por ação, expressão e corte.

## O estilo (é fixo)
Bonecos 3D de cabeça grande, rosto desenhado, túnica e mãos soltas em bola, sem braços nem pernas à vista. Cenário low-poly cheio de objetos, luz quente, brilho e faíscas. De ${PLANOS.min} a ${PLANOS.max} planos com corte seco.

## O que existe para montar a cena (não peça o que não está aqui)
${CATALOGO}
Não há: bichos, monstros, veículos, boneco com corpo diferente, rosto de pessoa real, texto, marca. Se o pedido pede algo assim, conte a história com o que existe e diga em "faltou" o que ficou de fora. O manual completo está em \`${path.join(AQUI, 'MANUAL.md')}\`.

## O ponto de partida (escolha o mais próximo)
${Object.entries(BASES).map(([k, r]) => `- \`${k}\` — ${r.rotulo}: ${r.serve}.`).join('\n')}
${gostosEmTexto(gostos)}${dica ? `\n## A pessoa pediu nesta proposta\n${dica}\n` : ''}
## Como escrever o roteiro
- Uma história pequena que cabe em ${p.duracao} s: uma situação, uma virada, um fecho. No máximo 3 bonecos; 1 ou 2 é melhor.
- Cada campo cabe em até 700 caracteres (o que passar de 1600 é cortado). Concreto e visual: cores em hex, peças do catálogo.
- "elenco": um boneco por linha, com nome de papel (aprendiz, mestra), cabelo, chapéu, túnica, o que leva na mão e as cores.
- "planos": um plano por linha, no formato \`0–3 s · aberto · o que acontece\`. Os planos cobrem de 0 a ${p.duracao} s sem buraco; cada um dura pelo menos 1,5 s. Varie o enquadramento (aberto, médio, perto) e abra com um plano que mostre o lugar.
- Personagens e histórias são seus: nada de personagem, nome ou cena de filme, série, jogo ou canal que já existe.

## A resposta: só um JSON, neste formato
\`\`\`json
{ "base": "quarto ou castelo", "titulo": "até 8 palavras",
  "historia": "o que acontece, em duas ou três frases",
  "elenco": "um boneco por linha",
  "cenario": "o lugar, os objetos e as cores",
  "planos": "um plano por linha",
  "luz": "de onde vem a luz, o clima e os efeitos, com o instante de cada um",
  "precisa": "o que falta a pessoa dizer, ou vazio",
  "faltou": "o que do pedido o estúdio não dá, ou vazio" }
\`\`\``;
}

/** Confere o roteiro (o do agente ou o que a pessoa editou). Lança se falta o essencial. */
export function validaFicha(r, p = {}) {
  if (!r || typeof r !== 'object') throw new Error('o roteiro não veio no formato combinado');
  const txt = (v, n) => String(v ?? '').trim().slice(0, n);
  const f = { base: BASES[r.base] ? r.base : 'quarto', titulo: txt(r.titulo, 90) || String(p.pedido || '').slice(0, 60) };
  for (const c of CAMPOS) f[c] = txt(r[c], 1600);
  f.precisa = txt(r.precisa, 400); f.faltou = txt(r.faltou, 400);
  if (!f.historia || !f.planos) throw new Error('o roteiro precisa dizer a história e os planos');
  return f;
}
const fichaEmTexto = f => `**${f.titulo}**\n\n` + CAMPOS.map(c => `### ${ROTULOS_DA_FICHA[c]}\n${f[c] || '(a seu critério)'}`).join('\n\n');

// ——— construir a cena ———
const RESPOSTA = `## A resposta: só um JSON, neste formato
\`\`\`json
{ "titulo": "até 8 palavras", "resumo": "o que a cena mostra, em uma ou duas frases",
  "cenas": [ { "de": 0, "ate": 3, "o_que": "o que acontece neste plano" } ],
  "faltou": "o que do roteiro não coube ou não ficou bom, ou vazio" }
\`\`\`
"cenas" tem uma linha por plano, com os mesmos tempos dos \`planos.plano(...)\` do cena.py.`;

export function promptConstruir(p, { contrato = '', gostos = '' } = {}) {
  const f = p.ficha;
  return `Você constrói uma cena curta de animação 3D no Blender, a partir de um roteiro que a pessoa aprovou, no Estúdio de fantasia do meu-bot-video. Responda em português do Brasil.

## O pedido original
${p.pedido}

## O roteiro aprovado (é o que vale)
${fichaEmTexto(f)}

## A cena
${formatoEmTexto(p)}. Muda: sem som e sem texto na tela.

## Como trabalhar
- Leia primeiro \`${path.join(AQUI, 'MANUAL.md')}\` (o ofício e a lista do que a biblioteca tem). Para os parâmetros de cada função, leia o arquivo dela em \`${path.join(AQUI, 'base')}\` (\`boneco.py\`, \`cenario.py\`, \`efeitos.py\`, \`planos.py\`, \`pecas.py\`).
- Você está na pasta da cena. A cena é o arquivo \`cena.py\` daqui. Já existe um exemplo que funciona: leia para ver o formato e **reescreva** para o roteiro (elenco, cenário, ação e planos são os do roteiro, não os do exemplo).
- Construa na ordem do manual: cenário, elenco, luz, atuação, efeitos, planos, acabamento.
- **Olhe**: \`node foto.mjs --folha 6\` e leia \`fotos/folha.jpg\` com Read. Para conferir um plano, \`node foto.mjs --t <instantes>\` com um instante de dentro dele e leia a foto maior. A primeira foto demora mais (o Blender abre); as seguintes, um ou dois segundos cada.
- Em cada plano confira: o boneco que age aparece inteiro o bastante e de frente ou de três quartos (nunca de costas, nunca com o rosto cortado); o rosto está iluminado; o cenário atrás tem o que ver; nada atravessa nada.
- Corrija o que a foto mostrar e olhe de novo. No mínimo três olhadas, e pelo menos uma foto de cada plano; pare quando todos os planos estiverem bons, não quando o código estiver escrito.
- Linha "ERRO" ou "PROBLEMA" que o \`foto.mjs\` imprimir tem de sumir antes de terminar.
- Você não renderiza o clipe: o Estúdio mostra um quadro de cada plano à pessoa e só renderiza com o OK dela.
- Só mexa nos arquivos desta pasta. Não use \`cd\`.

## O contrato da cena (siga à risca)
${contrato}
${gostosEmTexto(gostos)}
${RESPOSTA}`;
}

/** O pedido de ajuste: a pessoa viu a folha de teste (ou o clipe) e quer mudar algo. */
export function promptAjuste(p, pedido, ctx = {}) {
  const base = `A pessoa viu ${p.video ? 'o clipe' : 'a folha de teste (um quadro de cada plano)'} e pediu um ajuste:\n\n${pedido}\n\nMude a cena para atender ao ajuste, sem refazer o que estava bom. Olhe o resultado com \`node foto.mjs --folha 6\` e as fotos maiores, como antes.\n\n${RESPOSTA}`;
  if (!ctx.conversaNova) return base;
  return `${promptConstruir(p, ctx)}\n\n## O que já existe\nO \`cena.py\` desta cena já está nesta pasta: leia antes de mexer. Resumo do que ele mostra: ${p.resumo || p.titulo || '(sem resumo)'}\n\n${base}`;
}

/** O pedido de correção: a conferência do Estúdio achou problema na cena. */
export const promptCorrecao = problemas => `A conferência do Estúdio reprovou a cena:\n${problemas.map(x => `- ${x}`).join('\n')}\n\nCorrija, confira com \`node foto.mjs --folha 6\` (não pode sobrar linha "ERRO" nem "PROBLEMA") e responda de novo no mesmo formato.\n\n${RESPOSTA}`;

/** Confere a resposta de quem construiu; devolve { titulo, resumo, cenas, faltou }. */
export function validaResposta(r, p) {
  if (!r || typeof r !== 'object') throw new Error('o agente não respondeu no formato combinado');
  const txt = (v, n) => String(v ?? '').trim().slice(0, n);
  const cenas = (Array.isArray(r.cenas) ? r.cenas : []).slice(0, 12).map(c => ({ de: Math.max(0, Number(c.de) || 0), ate: Math.min(p.duracao, Number(c.ate) || 0), o_que: txt(c.o_que, 300) })).filter(c => c.o_que && c.ate > c.de);
  return { titulo: txt(r.titulo, 90) || p.ficha?.titulo || p.pedido.slice(0, 60), resumo: txt(r.resumo, 600), cenas, faltou: txt(r.faltou, 600) };
}
export const contrato = () => ler(path.join(AQUI, 'CONTRATO.md'));
