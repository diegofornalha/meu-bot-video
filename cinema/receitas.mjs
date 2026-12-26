// As receitas do Estúdio de cinema (planos de poucos segundos feitos no Blender), o pedido de um plano novo, a pasta
// da cena e o que o agente recebe em cada etapa: propor a ficha do plano, construir a cena, ajustar, corrigir.
// As receitas e o manual são do meu-bot-video (texto próprio); a ordem do trabalho é a de qualquer estúdio:
// ficha → construir → conferir um quadro → renderizar.
import fs from 'node:fs'; import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const AQUI = path.dirname(fileURLToPath(import.meta.url));

export const RECEITAS = {
  barras: { rotulo: 'Gráfico de barras', serve: 'crescimento, comparação de tamanhos, "olha quanto este é maior"', precisa: 'os números, na ordem, e qual é o ponto do plano', duracao: 5 },
  domino: { rotulo: 'Dominó', serve: 'causa e consequência, uma decisão que leva a outra, "bastou uma"', precisa: 'o que a última peça representa', duracao: 5 },
  laco: { rotulo: 'Fundo em laço', serve: 'fundo calmo atrás de texto, de uma pessoa falando ou de uma tela; aberturas e encerramentos', precisa: 'as cores e quão calmo deve ser', duracao: 6 },
  cartao: { rotulo: 'Cartão de oferta', serve: 'anunciar uma oferta, um passe, um plano ou um convite; dar cara de produto a algo que não se vê', precisa: 'o nome de quem oferece, a oferta em uma a três palavras e a condição (prazo ou preço), se houver', duracao: 5 },
  equipe: { rotulo: 'Equipe no mural', serve: 'mostrar que o trabalho saiu: uma equipe (de pessoas, de agentes, de etapas) que faz muita coisa e entrega; apresentar uma promessa curta com simpatia', precisa: 'a frase que o mural revela no fim, em até umas 6 palavras', duracao: 6 },
};
export const FORMATOS = {
  horizontal: { rotulo: 'Horizontal 16:9', largura: 1920, altura: 1080 },
  vertical: { rotulo: 'Vertical 9:16 (Reels, Shorts, TikTok)', largura: 1080, altura: 1920 },
  quadrado: { rotulo: 'Quadrado 1:1', largura: 1080, altura: 1080 },
};
export const DURACAO = { min: 3, max: 8, padrao: 5 };
export const FPS = 30;
export const MINUTOS_DO_AGENTE = 30;
/** As ferramentas do agente que constrói a cena: lê, escreve e fotografa. Nunca o Blender nem o Python soltos. */
export const FERRAMENTAS = 'Read,Write,Edit,Glob,Grep,Bash(node foto.mjs:*),Bash(ls:*)';
/** Pastas fora da cena que o agente pode ler: o manual, o contrato, as receitas, a biblioteca e os exemplos. */
export const pastasDeLeitura = () => [AQUI];

/** Confere o pedido de um plano novo; devolve os dados do projeto ou lança o erro em português. */
export function validaPedido({ pedido, formato, duracao }, padroes = {}) {
  const texto = String(pedido || '').trim().slice(0, 4000);
  if (texto.length < 8) throw new Error('conte em uma frase o que o plano deve mostrar');
  const f = FORMATOS[formato] ? formato : (FORMATOS[padroes.formato] ? padroes.formato : 'horizontal');
  let d = Number(duracao); if (!Number.isFinite(d) || d <= 0) d = Number(padroes.duracao) || DURACAO.padrao;
  d = Math.round(Math.min(DURACAO.max, Math.max(DURACAO.min, d)));
  const k = padroes.quatroK ? 2 : 1;
  return { pedido: texto, formato: f, duracao: d, fps: FPS, largura: FORMATOS[f].largura * k, altura: FORMATOS[f].altura * k, semente: 7 };
}

/** A pasta da cena de um projeto (onde o agente trabalha). */
export const pastaDaCena = pastaDoProjeto => path.join(pastaDoProjeto, 'cena');

/** Deixa a pasta da cena pronta: o exemplo da receita como cena.py (se ainda não há cena) e o foto.mjs, reescrito a cada vez. */
export function prepararPasta(p, pastaDoProjeto) {
  const cena = pastaDaCena(pastaDoProjeto); fs.mkdirSync(cena, { recursive: true });
  const arq = path.join(cena, 'cena.py'), receita = RECEITAS[p.ficha?.receita] ? p.ficha.receita : 'laco';
  if (!fs.existsSync(arq)) fs.copyFileSync(path.join(AQUI, 'exemplos', `${receita}.py`), arq);
  // o caminho do repositório muda (o app baixa de novo): o foto.mjs é reescrito a cada vez
  fs.writeFileSync(path.join(cena, 'foto.mjs'), `// Fotos rápidas da cena para olhar enquanto trabalha: node foto.mjs --folha 6 | node foto.mjs --t 1.5,3\nprocess.env.MBV_FOTO = '1';\nawait import(${JSON.stringify(pathToFileURL(path.join(AQUI, 'blender.mjs')).href)});\n`);
  return cena;
}

const ler = f => { try { return fs.readFileSync(f, 'utf8'); } catch { return ''; } };
const formatoEmTexto = p => `${p.largura} × ${p.altura} (${FORMATOS[p.formato].rotulo}), ${p.duracao} s a ${p.fps} quadros por segundo (${Math.round(p.duracao * p.fps)} quadros)`;
const gostosEmTexto = gostos => gostos ? `\n## O que a pessoa considera bom (as regras fixas dela valem mais que a receita)\n${gostos.slice(0, 2500)}\n` : '';
const fatos = produto => produto ? `\n## Fatos do produto (só se o plano for sobre o meu-bot)\nNada sobre o produto é inventado: preço, número, função e frase vêm daqui. Se o pedido for de outro assunto, ignore esta seção.\n${produto.slice(0, 2500)}\n` : '';

// ——— a ficha do plano: o agente escolhe a receita e descreve o plano; a pessoa ajusta e confirma ———
const CAMPOS = ['plano', 'desenho', 'animacao', 'luz', 'acabamento'];
export const ROTULOS_DA_FICHA = { plano: 'O plano', desenho: 'O que se vê', animacao: 'O que se mexe', luz: 'Luz', acabamento: 'Acabamento' };

export function promptFicha(p, { gostos = '', produto = '', dica = '' } = {}) {
  return `Você prepara a FICHA de um plano de cinema de poucos segundos, que depois será construído no Blender, no Estúdio de cinema do meu-bot-video. Responda em português do Brasil. Não construa nada agora: só a ficha.

## O pedido da pessoa
${p.pedido}

## O plano
${formatoEmTexto(p)}. Sem som.

## As receitas (escolha a mais próxima do pedido)
${Object.entries(RECEITAS).map(([k, r]) => `- \`${k}\` — ${r.rotulo}: ${r.serve}. Precisa: ${r.precisa}.`).join('\n')}
O texto de cada receita está em \`${path.join(AQUI, 'receitas')}/<id>.md\`; o ofício, em \`${path.join(AQUI, 'MANUAL.md')}\`. Se nenhuma serve bem, escolha a mais próxima e diga em "faltou" o que o pedido pede e a receita não dá.
${gostosEmTexto(gostos)}${fatos(produto)}${dica ? `\n## A pessoa pediu nesta proposta\n${dica}\n` : ''}
## Como escrever a ficha
- Curta: cada campo cabe em até 700 caracteres (o que passar de 1600 é cortado).
- Concreta e visual: formas, cores (em hex), quantos objetos, onde a câmera está e para onde vai, o que acontece em cada trecho.
- Os números do pedido entram exatos. Não invente número, nome nem fato.
- "textos" é a lista do que aparece ESCRITO na tela, palavra por palavra. Se o pedido ou os gostos dizem sem texto, a lista fica vazia e o plano conta a história por forma, tamanho, cor e ordem.
- "precisa" é o que falta a pessoa dizer para o plano sair certo (um número, uma cor). Vazio se o pedido basta.

## A resposta: só um JSON, neste formato
\`\`\`json
{ "receita": "id de uma das receitas", "titulo": "até 8 palavras",
  "plano": "uma frase: o que é o plano e qual é o ponto dele",
  "desenho": "os objetos, as cores e o cenário",
  "animacao": "o que se mexe e quando, trecho a trecho, com os segundos",
  "luz": "de onde vem a luz e o clima",
  "acabamento": "lente, profundidade de campo, brilho",
  "textos": ["cada texto que aparece na tela"],
  "precisa": "o que falta a pessoa dizer, ou vazio",
  "faltou": "o que do pedido a receita não dá, ou vazio" }
\`\`\``;
}

/** Confere a ficha (a do agente ou a que a pessoa editou). Lança se falta o essencial. */
export function validaFicha(r, p = {}) {
  if (!r || typeof r !== 'object') throw new Error('a ficha não veio no formato combinado');
  const txt = (v, n) => String(v ?? '').trim().slice(0, n);
  const f = { receita: RECEITAS[r.receita] ? r.receita : 'laco', titulo: txt(r.titulo, 90) || String(p.pedido || '').slice(0, 60) };
  for (const c of CAMPOS) f[c] = txt(r[c], 1600);
  f.textos = (Array.isArray(r.textos) ? r.textos : String(r.textos || '').split('\n')).map(x => txt(x, 120)).filter(Boolean).slice(0, 12);
  f.precisa = txt(r.precisa, 400); f.faltou = txt(r.faltou, 400);
  if (!f.plano || !f.desenho) throw new Error('a ficha precisa dizer o plano e o que se vê');
  return f;
}
const fichaEmTexto = f => `${CAMPOS.map(c => `- **${ROTULOS_DA_FICHA[c]}:** ${f[c] || '(a seu critério)'}`).join('\n')}\n- **Textos na tela:** ${f.textos.length ? f.textos.map(t => `"${t}"`).join(' · ') : 'NENHUM. O plano não tem texto.'}`;

// ——— construir a cena ———
const RESPOSTA = `## A resposta: só um JSON, neste formato
\`\`\`json
{ "titulo": "até 8 palavras", "resumo": "o que o plano mostra, em uma ou duas frases",
  "cenas": [ { "de": 0, "ate": 2, "o_que": "o que acontece neste trecho" } ],
  "quadroDeTeste": 3.2,
  "faltou": "o que da ficha não coube ou não ficou bom, ou vazio" }
\`\`\`
"quadroDeTeste" é o instante (em segundos) do quadro que melhor representa o plano pronto: é o que a pessoa vai ver e aprovar antes do render.`;

export function promptConstruir(p, { contrato = '', gostos = '', produto = '' } = {}) {
  const f = p.ficha, r = RECEITAS[f.receita];
  return `Você constrói um plano de cinema de poucos segundos no Blender, a partir de uma ficha que a pessoa aprovou, no Estúdio de cinema do meu-bot-video. Responda em português do Brasil. Texto que aparece no plano também é em português do Brasil, com acentos.

## O pedido original
${p.pedido}

## A ficha aprovada (é o que vale)
Receita: ${r.rotulo}
${fichaEmTexto(f)}

## O plano
${formatoEmTexto(p)}. Sem som.

## Como trabalhar
- Leia primeiro \`${path.join(AQUI, 'MANUAL.md')}\` (o ofício), \`${path.join(AQUI, 'receitas', f.receita + '.md')}\` (a receita) e \`${path.join(AQUI, 'base', 'mbv.py')}\` (a biblioteca que você importa).
- Você está na pasta da cena. O plano é o arquivo \`cena.py\` daqui. Já existe o exemplo da receita, que funciona: leia para ver o formato e **reescreva** para a ficha (cores, números, textos e câmera são os da ficha, não os do exemplo).
- Construa na ordem do manual: objetos, materiais, luz, câmera, animação, acabamento.
- **Olhe**: \`node foto.mjs --folha 6\` e leia \`fotos/folha.jpg\` com Read. Nos instantes que importam, \`node foto.mjs --t <s>\` e leia a foto maior. A primeira foto demora mais (o Blender abre e prepara a placa de vídeo); as seguintes, poucos segundos cada.
- Corrija o que a foto mostrar (assunto cortado ou miúdo, luz chapada, texto que não cabe, quadro vazio, cena parada, cor fora da paleta) e olhe de novo. No mínimo três olhadas; pare quando a folha inteira estiver boa, não quando o código estiver escrito.
- Linha "ERRO" ou "PROBLEMA" que o \`foto.mjs\` imprimir tem de sumir antes de terminar.
- Você não renderiza o clipe: o Estúdio mostra um quadro de teste à pessoa e só renderiza com o OK dela.
- Só mexa nos arquivos desta pasta. Não use \`cd\`.

## O contrato da cena (siga à risca)
${contrato}
${gostosEmTexto(gostos)}${fatos(produto)}
${RESPOSTA}`;
}

/** O pedido de ajuste: a pessoa viu o quadro de teste (ou o clipe) e quer mudar algo. */
export function promptAjuste(p, pedido, ctx = {}) {
  const base = `A pessoa viu o ${p.video ? 'clipe' : 'quadro de teste'} e pediu um ajuste:\n\n${pedido}\n\nMude a cena para atender ao ajuste, sem refazer o que estava bom. Olhe o resultado com \`node foto.mjs --folha 6\` e as fotos maiores, como antes.\n\n${RESPOSTA}`;
  if (!ctx.conversaNova) return base;
  return `${promptConstruir(p, ctx)}\n\n## O que já existe\nO \`cena.py\` deste plano já está nesta pasta: leia antes de mexer. Resumo do que ele mostra: ${p.resumo || p.titulo || '(sem resumo)'}\n\n${base}`;
}

/** O pedido de correção: a conferência do Estúdio achou problema na cena. */
export const promptCorrecao = problemas => `A conferência do Estúdio reprovou a cena:\n${problemas.map(x => `- ${x}`).join('\n')}\n\nCorrija, confira com \`node foto.mjs --folha 6\` (não pode sobrar linha "ERRO" nem "PROBLEMA") e responda de novo no mesmo formato.\n\n${RESPOSTA}`;

/** Confere a resposta de quem construiu; devolve { titulo, resumo, cenas, quadroDeTeste, faltou }. */
export function validaResposta(r, p) {
  if (!r || typeof r !== 'object') throw new Error('o agente não respondeu no formato combinado');
  const txt = (v, n) => String(v ?? '').trim().slice(0, n);
  const cenas = (Array.isArray(r.cenas) ? r.cenas : []).slice(0, 12).map(c => ({ de: Math.max(0, Number(c.de) || 0), ate: Math.min(p.duracao, Number(c.ate) || 0), o_que: txt(c.o_que, 300) })).filter(c => c.o_que && c.ate > c.de);
  const t = Number(r.quadroDeTeste);
  return { titulo: txt(r.titulo, 90) || p.ficha?.titulo || p.pedido.slice(0, 60), resumo: txt(r.resumo, 600), cenas, quadroDeTeste: Number.isFinite(t) && t >= 0 && t <= p.duracao ? t : +(p.duracao * 0.7).toFixed(2), faltou: txt(r.faltou, 600) };
}
export const contrato = () => ler(path.join(AQUI, 'CONTRATO.md'));
