// O que é só do Estúdio de folhas: o pedido de uma folha de quadros, a grade da imagem entregue, o que o agente recebe
// e o que ele responde. A cena, o palco e as fotos são os do Estúdio generativo (../generativo): uma folha é a mesma
// cena.js, fotografada em N instantes em vez de renderizada.
import { MOTORES as TODOS, FORMATOS } from '../generativo/motores.mjs';
import { pastaDe } from '../generativo/fontes.mjs';
import { espalhados } from '../generativo/quadro.mjs';
import { slug } from '../generativo/salvar.mjs';

export { FORMATOS };
/** Os motores que fazem folha: os que têm fotos da cena. O pixel art (pixelcore) grava o filme inteiro
 *  e os de mapa, o corte 3D, a fachada, o mecanismo, a cidade de blocos, a frase que vira cena, o traço único, o teatro de papel, as palavras com cartões e a luz no escuro contam a história ao longo do tempo: ficam de fora. */
export const MOTORES = Object.fromEntries(Object.entries(TODOS).filter(([k]) => !['pixel', 'mapa', 'linha', 'ilha', 'corte', 'abre', 'mecanismo', 'blocos', 'frase', 'traco', 'papel', 'palavras', 'luz'].includes(k)));
export const QUADROS = { min: 2, max: 12, padrao: 6 };
/** Cada quadro é um instante da cena; a cena dura este tanto por quadro. */
export const SEGUNDOS_POR_QUADRO = 2;
export const FPS = 30;

/** Confere o pedido de uma folha nova; devolve os dados do projeto ou lança o erro em português. */
export function validaPedido({ pedido, motor, formato, quadros }, padroes = {}) {
  const texto = String(pedido || '').trim().slice(0, 4000);
  if (texto.length < 8) throw new Error('conte em uma frase o que a folha deve mostrar');
  const m = MOTORES[motor] ? motor : (MOTORES[padroes.motor] ? padroes.motor : '3dgs');
  const f = FORMATOS[formato] ? formato : (FORMATOS[padroes.formato] ? padroes.formato : 'vertical');
  let n = Number(quadros); if (!Number.isFinite(n) || n <= 0) n = Number(padroes.quadros) || QUADROS.padrao;
  n = Math.round(Math.min(QUADROS.max, Math.max(QUADROS.min, n)));
  return { pedido: texto, motor: m, formato: f, quadros: n, duracao: n * SEGUNDOS_POR_QUADRO, fps: FPS, largura: FORMATOS[f].largura, altura: FORMATOS[f].altura };
}

/** O instante (s) de cada quadro da folha, na ordem. É o mesmo que `node foto.mjs --folha <n>` mostra ao agente. */
export const instantesDe = p => espalhados(p.quadros, p.duracao);

/**
 * A grade da folha entregue: quadros em pé cabem até 6 por linha (540 px cada); deitados e quadrados, até 3 (960 px).
 * Devolve { colunas, linhas, larguraDoQuadro }.
 */
export function grade(n, largura, altura) {
  const emPe = altura > largura;
  const colunas = emPe ? (n <= 6 ? n : Math.ceil(n / 2)) : (n <= 3 ? n : n === 4 ? 2 : 3);
  return { colunas, linhas: Math.ceil(n / colunas), larguraDoQuadro: emPe ? 540 : 960 };
}

/** Quadros vizinhos que saíram idênticos (numa folha, quadro repetido é quadro perdido). */
export function quadrosRepetidos(fotos) {
  const p = []; fotos.forEach((f, i) => { if (i && f.igualAoAnterior) p.push(`os quadros ${i} e ${i + 1} saíram idênticos: cada quadro tem de mostrar um momento diferente`); });
  return p;
}

const RESPOSTA = `## A resposta: só um JSON, neste formato
\`\`\`json
{ "titulo": "até 8 palavras", "resumo": "o que a folha conta, em uma ou duas frases",
  "quadros": [ { "n": 1, "o_que": "o que se vê neste quadro" } ],
  "faltou": "o que do pedido não coube ou não ficou bom, ou vazio" }
\`\`\``;
const fatos = produto => produto ? `\n## Fatos do produto (só se a folha for sobre o meu-bot)\nNada sobre o produto é inventado: preço, número, função e frase vêm daqui. Se o pedido for de outro assunto, ignore esta seção.\n${produto}\n` : '';
const seg = t => `${String(t).replace('.', ',')} s`;
const olhar = p => `\`node foto.mjs --folha ${p.quadros}\``;

/** O prompt de quem escreve a cena de uma folha. `contrato` = texto do contrato do motor; `produto` = docs/produto.md. */
export function promptFolha(p, { contrato, produto = '' }) {
  const m = MOTORES[p.motor], ts = instantesDe(p), pilha = p.motor === 'pilha', S = pilha ? pastaDe('sprite-stacking') : '';
  return `Você cria uma folha de quadros (um storyboard numa imagem só) gerada por código, a partir do pedido de uma pessoa, no motor "${m.rotulo}" do Estúdio de folhas do meu-bot-video. ${m.frase}
Responda em português do Brasil. Texto que aparece nos quadros também é em português do Brasil, com acentos.

## O pedido
${p.pedido}

## A folha
${p.quadros} quadros, cada um em ${p.largura} × ${p.altura} (${FORMATOS[p.formato].rotulo}), lidos da esquerda para a direita e de cima para baixo.
**Não há vídeo.** A entrega é a imagem com os ${p.quadros} quadros parados: o que conta é cada quadro, sozinho e na sequência.

Por baixo, a folha é uma cena animada de ${p.duracao} s (o contrato abaixo fala em vídeo: é a mesma cena). O Estúdio fotografa a cena nestes instantes e monta a folha:
${ts.map((t, i) => `- quadro ${i + 1}: ${seg(t)}`).join('\n')}

## Como trabalhar
${pilha ? `- A técnica vem da skill sprite-stacking, em \`${S}\`. Leia \`${S}/SKILL.md\` primeiro: os passos 1 (as quatro vistas), 2 (fatiar e conferir) e a tabela de lições no fim são o método. O passo 3 dela (desenhar na tela) já está pronto aqui: é o palco do Estúdio, pelo contrato abaixo. Não escreva outro renderizador, nem HTML, nem canvas próprio.\n` : ''}- Você está na pasta da cena. A folha sai do arquivo \`cena.js\` daqui. Já existe uma cena de exemplo que funciona: leia para ver o formato e **substitua por inteiro** pela cena do pedido (nada do exemplo fica).
- Antes de escrever, decida em uma linha por quadro o que se vê em cada um dos ${p.quadros}: uma história com começo, meio e fim, em que cada quadro tem um momento e um enquadramento diferentes do vizinho. Decida também a paleta (3 a 5 cores). Um pedido vago ("uma folha sobre café") vira uma sequência concreta e visual, não slides com texto.
- Cada quadro tem uma janela de ${SEGUNDOS_POR_QUADRO} s na cena, com o instante da foto no meio. **Segure o momento do quadro em volta do instante dele** e faça a passagem para o próximo perto da borda da janela: foto tirada no meio de uma fusão ou de um movimento rápido sai borrada ou sem assunto.
${pilha ? `- **Cada objeto de destaque nasce de quatro vistas** (de cima, de lado, de frente e de trás): desenhe-as em pixel art num script Python com Pillow (\`node py.mjs desenhar.py\`), como diz o caminho "c" do passo 1 da skill, e fatie com \`node fatiar.mjs vistas.png pilhas/<nome>.png --slices <n> --preview conferir-<nome>.png\` (as opções são as do passo 2 da skill; para o que não é veículo, passe \`--top-nose down\`).
- **Olhe a folha de conferência** (\`conferir-<nome>.png\`, com Read) logo depois de fatiar, antes de escrever a cena. Objeto que saiu quadrado, com saliência virando parede ou com pedaço sumindo é corrigido nas vistas e fatiado de novo. Objeto simples de apoio pode vir de \`pilhas.deVoxels\`, sem vistas.
- Sprite stacking se mostra pelo ângulo: de um quadro para o outro, gire os objetos ou a câmera, para a folha mostrar o volume.\n` : ''}- Escreva a cena e **olhe**: ${olhar(p)} e leia \`fotos/folha.jpg\` com Read. Essa imagem tem exatamente os ${p.quadros} quadros da entrega, na ordem. Depois, quadro a quadro, \`node foto.mjs --t <s>\` com o instante dele e leia a foto em tamanho real.
- Corrija o que a foto mostrar (assunto cortado ou pequeno, quadro vazio, dois quadros quase iguais, texto que não cabe ou que não se lê no quadro reduzido, quadro pego no meio de uma passagem) e olhe de novo. No mínimo três olhadas; pare quando a folha inteira estiver boa, não quando o código estiver escrito.
${p.motor === 'misto' ? '- Este motor combina três visuais na mesma cena: gaussian splats, ASCII e pixels (a função `visual(t)` do contrato). Os três aparecem na folha, cada um em pelo menos um quadro inteiro, e a troca serve à história (algo que se revela, se transforma, se compara lado a lado).\n' : ''}- Erro que o \`foto.mjs\` imprimir (linha "ERRO" ou "PROBLEMA") tem de sumir antes de terminar.
- Só mexa nos arquivos desta pasta.${pilha ? ' Não use `cd`; os três comandos (`node foto.mjs`, `node py.mjs`, `node fatiar.mjs`) rodam daqui.' : ` Pode ler \`${pastaDe('three')}\` (o three.js: \`build/\` e \`examples/jsm/\`) para conferir um complemento.`}

## O contrato da cena (siga à risca)
${contrato}
${fatos(produto)}
${RESPOSTA}`;
}

/** O pedido de ajuste: a pessoa viu a folha e quer mudar algo. Vai na mesma conversa do agente (ou numa nova, com o resumo). */
export function promptAjusteFolha(p, pedido, { conversaNova = false, contrato = '', produto = '' } = {}) {
  const base = `A pessoa viu a folha e pediu um ajuste:\n\n${pedido}\n\nMude a cena para atender ao ajuste, sem refazer os quadros que estavam bons. Olhe o resultado com ${olhar(p)} e as fotos em tamanho real, como antes.\n\n${RESPOSTA}`;
  if (!conversaNova) return base;
  const antes = `## O que já existe\nA cena desta folha já está nesta pasta (${p.motor === 'pilha' ? 'cena.js, os scripts das vistas e as tiras em pilhas/' : 'cena.js'}): leia antes de mexer. Resumo do que ela mostra: ${p.resumo || p.titulo || '(sem resumo)'}\n\n`;
  return `${promptFolha(p, { contrato, produto })}\n\n${antes}${base}`;
}

/** O pedido de correção: a conferência do Estúdio achou problema nos quadros. */
export const promptCorrecaoFolha = (p, problemas) => `A conferência do Estúdio reprovou a folha:\n${problemas.map(x => `- ${x}`).join('\n')}\n\nCorrija, confira com ${olhar(p)} (não pode sobrar linha "ERRO" nem "PROBLEMA") e responda de novo no mesmo formato.\n\n${RESPOSTA}`;

/** Confere a resposta do agente; devolve { titulo, resumo, legendas, faltou }. `legendas[i]` = o que se vê no quadro i + 1 ('' se ele não disse). */
export function validaRespostaFolha(r, p) {
  if (!r || typeof r !== 'object') throw new Error('o agente não respondeu no formato combinado');
  const txt = (v, n) => String(v ?? '').trim().slice(0, n);
  const legendas = Array.from({ length: p.quadros }, () => '');
  (Array.isArray(r.quadros) ? r.quadros : []).forEach((q, i) => { const n = Math.round(Number(q?.n)) || i + 1; if (n >= 1 && n <= p.quadros && !legendas[n - 1]) legendas[n - 1] = txt(q?.o_que, 300); });
  return { titulo: txt(r.titulo, 90) || p.pedido.slice(0, 60), resumo: txt(r.resumo, 600), legendas, faltou: txt(r.faltou, 600) };
}

/** Os arquivos de uma versão da folha, dentro da pasta do projeto. */
export const arquivoDaFolha = versao => `folha-v${versao}.jpg`;
export const pastaDosQuadros = versao => `quadros-v${versao}`;
export const arquivoDoQuadro = n => `quadro-${String(n).padStart(2, '0')}.png`;

/** O nome de arquivo de uma folha para quem baixa ou salva: título legível e versão. */
export function nomeParaSalvar(p, versao = p.versao) {
  const base = slug(p.titulo || p.pedido);
  return `${base === 'video' ? 'folha' : `${base}-folha`}-v${versao || 1}.jpg`;
}
