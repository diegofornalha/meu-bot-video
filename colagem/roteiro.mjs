// O pedido de um vídeo de colagem, o roteiro (uma frase por batida, com fatos e fontes), a pasta da cena e o que o
// agente recebe em cada etapa: escrever o roteiro, construir a cena, ajustar, corrigir.
// O caminho: pedido → roteiro → narração → construção → folha de teste → render.
import fs from 'node:fs'; import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { VOZES, VELOCIDADE } from './python.mjs';

const AQUI = path.dirname(fileURLToPath(import.meta.url));

export const FORMATOS = {
  horizontal: { rotulo: 'Horizontal 16:9', largura: 1920, altura: 1080, exemplo: 'alasca' },
  vertical: { rotulo: 'Vertical 9:16 (Reels, Shorts, TikTok)', largura: 1080, altura: 1920, exemplo: 'acre' },
};
export const FPS = 30;
/** Um vídeo curto: de 25 a 60 segundos de narração. As contas do roteiro saem daqui. */
export const BATIDAS = { min: 5, max: 16 };
export const PALAVRAS = { min: 45, max: 130 };
export const LIMITE_FALA = 170;        // caracteres por batida
export const MINUTOS = { roteiro: 15, construir: 45 };
/** O agente do roteiro pesquisa; o da cena lê, escreve e fotografa. Nunca o Python solto. */
export const FERRAMENTAS = { roteiro: 'Read,Glob,Grep,WebSearch,WebFetch', cena: 'Read,Write,Edit,Glob,Grep,Bash(node foto.mjs:*),Bash(ls:*)' };
// quem pesquisa o roteiro não roda comando nem escreve arquivo, mesmo num computador em que o Claude não pede permissão
export const PROIBIDAS = { roteiro: 'Bash,Write,Edit,NotebookEdit' };
export const pastasDeLeitura = () => [AQUI];

const txt = (v, n) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, n);
export const contaPalavras = t => String(t || '').split(/\s+/).filter(w => /[\p{L}\p{N}]/u.test(w)).length;
/** Quantos segundos a narração deve levar: cerca de 2,4 palavras por segundo na velocidade 1, mais os respiros. */
export function estimativa(batidas, velocidade = VELOCIDADE.padrao) {
  const palavras = batidas.reduce((s, b) => s + contaPalavras(b.fala), 0), pausas = batidas.reduce((s, b) => s + (String(b.fala).match(/[,;:—…]/g) || []).length * 0.28, 0) + batidas.length * 0.55;
  return { palavras, segundos: Math.round(palavras / (2.4 * velocidade) + pausas) };
}

/** Confere o pedido de um vídeo novo; devolve os dados do projeto ou lança o erro em português. */
export function validaPedido({ pedido, formato, voz, velocidade, narracao }, padroes = {}) {
  const texto = String(pedido || '').trim().slice(0, 4000);
  if (texto.length < 8) throw new Error('conte em uma frase que história o vídeo deve contar');
  const f = FORMATOS[formato] ? formato : (FORMATOS[padroes.formato] ? padroes.formato : 'horizontal');
  const v = VOZES.some(x => x.id === voz) ? voz : (VOZES.some(x => x.id === padroes.voz) ? padroes.voz : VOZES[0].id);
  let vel = Number(velocidade); if (!Number.isFinite(vel) || vel <= 0) vel = Number(padroes.velocidade) || VELOCIDADE.padrao;
  vel = Math.round(Math.min(VELOCIDADE.max, Math.max(VELOCIDADE.min, vel)) * 100) / 100;
  return { pedido: texto, formato: f, fps: FPS, largura: FORMATOS[f].largura, altura: FORMATOS[f].altura, narracao: narracao === 'enviada' ? 'enviada' : 'local', voz: v, velocidade: vel };
}

/** Confere o roteiro (o do agente ou o que a pessoa editou). Lança se falta o essencial. */
export function validaRoteiro(r, p = {}) {
  if (!r || typeof r !== 'object') throw new Error('o roteiro não veio no formato combinado');
  const batidas = (Array.isArray(r.batidas) ? r.batidas : []).map(b => typeof b === 'string' ? { fala: b } : b || {})
    .map(b => ({ fala: txt(b.fala, LIMITE_FALA), tela: txt(b.tela, 200) })).filter(b => contaPalavras(b.fala) > 0).slice(0, BATIDAS.max + 8);
  if (batidas.length < 3) throw new Error('o roteiro precisa de pelo menos 3 batidas (uma frase narrada em cada)');
  const lugares = (Array.isArray(r.lugares) ? r.lugares : []).map(l => ({ nome: txt(l?.nome, 60), lon: Number(l?.lon), lat: Number(l?.lat) }))
    .filter(l => l.nome && Number.isFinite(l.lon) && Number.isFinite(l.lat) && Math.abs(l.lon) <= 180 && Math.abs(l.lat) <= 90).slice(0, 20);
  const fontes = (Array.isArray(r.fontes) ? r.fontes : []).map(f => typeof f === 'string' ? { titulo: f, url: '' } : { titulo: txt(f?.titulo, 160), url: /^https?:\/\//.test(String(f?.url || '')) ? String(f.url).slice(0, 400) : '' }).filter(f => f.titulo || f.url).slice(0, 12);
  return {
    titulo: txt(r.titulo, 90) || String(p.pedido || '').slice(0, 60), gancho: txt(r.gancho, 300), batidas, lugares,
    numero: txt(r.numero, 80), regiao: txt(r.regiao, 200), disputado: txt(r.disputado, 600), fontes,
    alternativas: (Array.isArray(r.alternativas) ? r.alternativas : []).map(a => txt(a, 160)).filter(Boolean).slice(0, 3), faltou: txt(r.faltou, 400),
  };
}
/** O que avisar à pessoa sobre o roteiro, sem impedir que ela siga. */
export function avisosDoRoteiro(r, velocidade, { enviada = false } = {}) {
  const e = estimativa(r.batidas, velocidade), a = [];
  if (r.batidas.length < BATIDAS.min) a.push(`só ${r.batidas.length} batidas: o vídeo fica curto demais (o ideal é de ${BATIDAS.min} a ${BATIDAS.max})`);
  if (r.batidas.length > BATIDAS.max) a.push(`${r.batidas.length} batidas: o vídeo fica longo (o ideal é até ${BATIDAS.max})`);
  if (!enviada && e.palavras > PALAVRAS.max) a.push(`${e.palavras} palavras, cerca de ${e.segundos} s de narração: esta versão foi feita para vídeos de até um minuto`);
  if (!r.fontes.length) a.push('o roteiro veio sem fontes: confira os fatos antes de seguir');
  if (!enviada && r.batidas.some(b => /\d/.test(b.fala))) a.push('há algarismos na narração: escreva os números por extenso na fala (a voz local lê melhor) e deixe os algarismos para a tela');
  return a;
}
/** O roteiro.json que a voz e o alinhamento leem: só as falas. */
export const falasDe = r => ({ batidas: r.batidas.map(b => b.fala) });

/** A pasta da cena de um projeto (onde o agente trabalha). */
export const pastaDaCena = pastaDoProjeto => path.join(pastaDoProjeto, 'cena');
/** Deixa a pasta da cena pronta: o roteiro em texto e o foto.mjs, reescrito a cada vez (o caminho do repositório muda). */
export function prepararPasta(p, pastaDoProjeto) {
  const cena = pastaDaCena(pastaDoProjeto); fs.mkdirSync(cena, { recursive: true });
  fs.writeFileSync(path.join(cena, 'roteiro.json'), JSON.stringify(p.roteiro, null, 1));
  fs.writeFileSync(path.join(cena, 'foto.mjs'), `// Para olhar a cena enquanto trabalha: node foto.mjs --folha 12 | --batida 4 | --t 3.5,10 | --palavras | --conferir\nprocess.env.MBV_FOTO = '1';\nawait import(${JSON.stringify(pathToFileURL(path.join(AQUI, 'python.mjs')).href)});\n`);
  return cena;
}

const ler = f => { try { return fs.readFileSync(f, 'utf8'); } catch { return ''; } };
export const contrato = () => ler(path.join(AQUI, 'CONTRATO.md'));
const formatoEmTexto = p => `${p.largura} × ${p.altura} (${FORMATOS[p.formato].rotulo}), ${p.fps} quadros por segundo`;
const gostosEmTexto = gostos => gostos ? `\n## O que a pessoa considera bom (as regras fixas dela valem mais que o manual)\n${gostos.slice(0, 2500)}\n` : '';

const FORMATO_DO_ROTEIRO = `## A resposta: só um JSON, neste formato
\`\`\`json
{ "titulo": "título do vídeo que esconde o final, até 60 caracteres",
  "gancho": "a primeira frase, a que prende",
  "batidas": [ { "fala": "a frase narrada, com os números por extenso", "tela": "o que aparece escrito e desenhado: lugar, data, número em algarismos, a piada em letra de marcador" } ],
  "lugares": [ { "nome": "Sitka", "lon": -135.34, "lat": 57.05 } ],
  "regiao": "a região que pinta de amarelo no mapa e como achá-la (país, estado ou o contorno aproximado)",
  "numero": "o número verdadeiro da revelação, como aparece na tela",
  "disputado": "o que é disputado ou incerto e como o roteiro tratou; vazio se nada",
  "fontes": [ { "titulo": "de onde veio cada fato", "url": "https://..." } ],
  "alternativas": ["outra história que serviria ao pedido, em uma frase", "mais uma"],
  "faltou": "o que do pedido não coube, ou vazio" }
\`\`\``;

const REGRAS_DO_ROTEIRO = `## Como é um bom roteiro de história no mapa
- A história é REAL e ANDA NO MAPA: uma compra, uma guerra, uma viagem, uma rota, uma fronteira, como um país se formou. Tem um número verdadeiro e surpreendente para a grande revelação.
- De ${BATIDAS.min} a ${BATIDAS.max} batidas, uma frase curta em cada, ${PALAVRAS.min} a ${PALAVRAS.max} palavras ao todo (de 25 a 60 segundos narrados). Cada batida tem até ${LIMITE_FALA} caracteres.
- A forma: GANCHO na região da história (ela pinta de amarelo; o ano entra em letras de recorte) → ABRE o mapa até o outro lado → as CAUSAS, com datas → o ACONTECIMENTO, com o número verdadeiro → a REAÇÃO (a batida da piada) → o PRÓXIMO LUGAR → as CONSEQUÊNCIAS, com lugar e ano → o DESFECHO, com a frase final.
- Na FALA os números vão por extenso ("mil oitocentos e sessenta e sete"): a voz lê melhor. Os algarismos ficam na TELA.
- Português do Brasil falado, frases que alguém diria. Nada de "não é X, é Y", listas forçadas de três ou moral de uma linha no fim.
- Cada nome de lugar, data e número é verdadeiro. Fronteiras e nomes são os da época da história. Distâncias: calcule pelo círculo máximo, não chute.
- "lugares" traz a longitude e a latitude de cada lugar citado (oeste e sul são negativos), com duas casas decimais.
- Pessoas reais aparecem como figuras genéricas com uma etiqueta de nome, nunca um retrato. Sem marcas, sem personagens com direito autoral.`;

/** O roteiro: o agente pesquisa e escreve; a pessoa ajusta e confirma. */
export function promptRoteiro(p, { gostos = '', dica = '' } = {}) {
  return `Você escreve o ROTEIRO de um vídeo curto de "história no mapa", no Estúdio de colagem do meu-bot-video: um mapa gravado em papel, uma câmera que voa entre lugares reais, recortes, tinta amarela e letras de recorte que caem nas palavras da narração. Responda em português do Brasil. Não construa nada agora: só o roteiro.

## O pedido da pessoa
${p.pedido}

## O vídeo
${formatoEmTexto(p)}. A narração é feita por voz local a partir do seu texto.

${REGRAS_DO_ROTEIRO}

## Pesquise antes de escrever
- Confira CADA fato com WebSearch e WebFetch. Prefira fonte primária e instituição de respeito (arquivo nacional, universidade, enciclopédia). Wikipédia serve de ponto de partida, não de única fonte.
- História bíblica: a fonte é o próprio texto (livro, capítulo e versículo em "fontes"); os lugares seguem a identificação mais aceita, e o que for incerto vai em "disputado".
- O que é disputado entre historiadores entra com cautela na fala ("cerca de", "segundo os jornais da época") e é explicado em "disputado".
- Se o pedido não diz qual história contar, escolha a melhor e ponha outras duas em "alternativas". Se diz, "alternativas" fica vazio.
${gostosEmTexto(gostos)}${dica ? `\n## A pessoa pediu nesta proposta\n${dica}\n` : ''}
${FORMATO_DO_ROTEIRO}`;
}

/** Áudio enviado pela pessoa: a fala já existe; o agente só divide em batidas e levanta lugares, fatos e fontes. */
export function promptRoteiroDoAudio(p, transcricao, { gostos = '', dica = '' } = {}) {
  return `Você prepara o ROTEIRO de um vídeo de "história no mapa" a partir de uma NARRAÇÃO JÁ GRAVADA, no Estúdio de colagem do meu-bot-video: um mapa gravado em papel, uma câmera que voa entre lugares reais, recortes, tinta amarela e letras de recorte que caem nas palavras da narração. Responda em português do Brasil. Não construa nada agora: só o roteiro.

## O pedido da pessoa
${p.pedido}

## O que a narração diz (transcrito por reconhecimento de fala: pode ter palavras erradas)
${transcricao.slice(0, 6000)}

## O que fazer
- Divida a narração em batidas, na ordem: cada batida é um trecho seguido do texto acima, de uma ou duas frases. NÃO reescreva a fala: corrija só o que o reconhecimento claramente errou (um nome próprio, um número). Nenhuma palavra fica de fora e nenhuma é acrescentada.
- Para cada batida, escreva em "tela" o que aparece: lugar, data, número em algarismos, uma nota em letra de marcador.
- "lugares" traz a longitude e a latitude de cada lugar citado (oeste e sul são negativos).
- Confira os fatos da narração com WebSearch e WebFetch. O que a narração diz e não se confirma vai em "disputado": a fala não muda, mas a tela não repete o que é duvidoso.
- História bíblica: a fonte é o próprio texto (livro, capítulo e versículo em "fontes").
- De ${BATIDAS.min} a ${BATIDAS.max + 8} batidas, conforme o tamanho da narração. "alternativas" fica vazio.
${gostosEmTexto(gostos)}${dica ? `\n## A pessoa pediu nesta proposta\n${dica}\n` : ''}
${FORMATO_DO_ROTEIRO}`;
}

const roteiroEmTexto = r => `Título: ${r.titulo}
${r.batidas.map((b, i) => `- batida ${i}: "${b.fala}"${b.tela ? `\n    na tela: ${b.tela}` : ''}`).join('\n')}
Lugares: ${r.lugares.map(l => `${l.nome} (${l.lon}, ${l.lat})`).join(' · ') || '(procure as coordenadas dos lugares citados e confira)'}
Região em destaque: ${r.regiao || '(a que a história pede)'}
Número da revelação: ${r.numero || '(o da narração)'}${r.disputado ? `\nDisputado (a tela não afirma isto): ${r.disputado}` : ''}`;

const RESPOSTA = `## A resposta: só um JSON, neste formato
\`\`\`json
{ "titulo": "o título do vídeo, até 60 caracteres", "resumo": "o que o vídeo mostra, em uma ou duas frases",
  "faltou": "o que do roteiro não coube ou não ficou bom, ou vazio" }
\`\`\``;

export function promptConstruir(p, { contrato: c = '', gostos = '' } = {}) {
  const ex = FORMATOS[p.formato].exemplo;
  return `Você constrói um vídeo de "história no mapa" em colagem, a partir de um roteiro que a pessoa aprovou e de uma narração já gravada, no Estúdio de colagem do meu-bot-video. Tudo é desenhado por código, em Python. Responda em português do Brasil. Todo texto que aparece no vídeo é em português do Brasil, com acentos.

## O pedido original
${p.pedido}

## O roteiro aprovado (é o que vale)
${roteiroEmTexto(p.roteiro)}

## O vídeo
${formatoEmTexto(p)}. A narração já está gravada e o tempo de cada palavra está em \`timing.json\`, nesta pasta: cada coisa que aparece cai na palavra que a nomeia.

## Como trabalhar
- Leia primeiro \`${path.join(AQUI, 'MANUAL.md')}\` (o ofício e o visual, que não muda), depois o exemplo que funciona, \`${path.join(AQUI, 'exemplos', ex, 'cena.py')}\` (é do mesmo formato deste vídeo), e \`${path.join(AQUI, 'base', 'figuras.py')}\` (as figuras prontas e o pintor para desenhar as que faltam).
- Você está na pasta da cena. O vídeo é o arquivo \`cena.py\` daqui: escreva-o no formato do exemplo. Copie a ESTRUTURA do exemplo, não a história, os lugares nem as piadas dele.
- Comece por \`node foto.mjs --palavras\`: mostra o quadro de cada palavra, batida por batida. É dali que saem as \`deixa(batida, "palavra")\`.
- Ordem: o MAPA (janela 25 graus além de qualquer enquadramento, região em destaque, fronteiras e nomes da época, rótulos) → a câmera → as peças → os elementos de cada batida, na forma da história do manual.
- **Olhe**: \`node foto.mjs --folha 12\` e leia \`fotos/folha.jpg\` com Read. Para uma batida, \`node foto.mjs --batida 4\`; para ver de perto, \`node foto.mjs --t 12.5\` e leia \`fotos/\`. A primeira foto demora mais (o mapa é desenhado e guardado); mudar o MAPA desenha de novo.
- Corrija o que a foto mostrar: peças uma sobre a outra, texto cortado ou ilegível, o cartão de título cobrindo a ação, trecho sem nada novo, mapa acabando dentro do quadro, lugar errado no mapa. Olhe de novo. No mínimo quatro olhadas; pare quando a folha inteira estiver boa, não quando o código estiver escrito.
- Antes de terminar, \`node foto.mjs --conferir\` tem de sair sem nenhuma linha PROBLEMA.
- Figura que falta: desenhe com o pintor \`fg.Pic\` dentro da própria \`cena.py\`, no estilo das de \`figuras.py\`. Pessoa real é sempre uma figura genérica com etiqueta de nome.
- Cada data, número e lugar na tela é o do roteiro. Não invente fato. Coordenada de lugar: use as do roteiro; se faltar alguma, use a que você sabe com segurança.
- Você não renderiza o vídeo: o Estúdio mostra a folha de teste à pessoa e só renderiza com o OK dela.
- Só mexa nos arquivos desta pasta. Não use \`cd\`.
${gostosEmTexto(gostos)}
${c ? `## O contrato da cena\n${c}\n` : ''}
${RESPOSTA}`;
}

export function promptAjuste(p, pedido, { contrato: c = '', gostos = '', conversaNova = false } = {}) {
  return `${conversaNova ? `Você ajusta um vídeo de "história no mapa" em colagem que já existe, no Estúdio de colagem do meu-bot-video (Python). A cena está em \`cena.py\`, nesta pasta; leia antes \`${path.join(AQUI, 'MANUAL.md')}\`.\n\n## O roteiro\n${roteiroEmTexto(p.roteiro)}\n\n## O vídeo\n${formatoEmTexto(p)}.\n${gostosEmTexto(gostos)}\n${c ? `## O contrato da cena\n${c}\n\n` : ''}` : ''}## A pessoa viu a folha de teste e pediu um ajuste
${pedido}

Mude só o que o pedido pede, na \`cena.py\`. A narração e os tempos não mudam. Olhe de novo (\`node foto.mjs --folha 12\` e as batidas que mudaram), e termine com \`node foto.mjs --conferir\` sem PROBLEMA.

${RESPOSTA}`;
}

export function promptCorrecao(problemas) {
  return `A conferência do Estúdio reprovou a cena:
${problemas.slice(0, 12).map(x => `- ${x}`).join('\n')}

Corrija a \`cena.py\`, olhe (\`node foto.mjs --folha 12\`) e rode \`node foto.mjs --conferir\` até não sobrar PROBLEMA.

${RESPOSTA}`;
}

/** Confere a resposta do agente da cena. */
export function validaResposta(r, p = {}) {
  r = r && typeof r === 'object' ? r : {};
  return { titulo: txt(r.titulo, 90) || p.titulo || p.roteiro?.titulo || '', resumo: txt(r.resumo, 600), faltou: txt(r.faltou, 400) };
}
