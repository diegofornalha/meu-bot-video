// O pedido de melhoria: separa o texto da pessoa em efeitos (um por item numerado) e regras gerais, e escreve o que o agente recebe.
const CIRCULOS = '①②③④⑤⑥⑦⑧⑨⑩⑪⑫';
export const MAX_EFEITOS = 12;
const limpa = t => String(t || '').replace(/\s+/g, ' ').trim();

/** Texto livre → { regras, efeitos: [texto…] }. Item começa a linha com ①, "1.", "1)", "1 -" ou "-". Sem itens, o texto todo é um efeito. */
export function separarPedido(texto) {
  const t = String(texto || '').replace(/\r/g, '').trim().slice(0, 8000).replace(new RegExp(`[ \\t]+([${CIRCULOS}])[ \\t]*(?=\\p{Lu})`, 'gu'), '\n$1 ');
  const marca = new RegExp(`^\\s*(?:[${CIRCULOS}]\\s*|\\d{1,2}\\s*[.)]\\s+|\\d{1,2}\\s+[-–—]\\s+|[-*•]\\s+)(.+)$`, 'u');
  const linhas = t.split('\n'), onde = linhas.map(l => marca.exec(l)?.[1] ?? null), ultimo = onde.findLastIndex(x => x !== null);
  if (ultimo < 0) return { regras: '', efeitos: t ? [limpa(t)] : [] };
  const regras = [], efeitos = [];
  linhas.forEach((l, i) => {
    if (onde[i] !== null) efeitos.push(onde[i]);
    else if (!l.trim()) return;
    else if (!efeitos.length || i > ultimo) regras.push(l.trim());
    else efeitos[efeitos.length - 1] += ` ${l.trim()}`;      // continuação de um item do meio
  });
  return { regras: regras.join('\n'), efeitos: efeitos.map(limpa) };
}
/** Nome curto de um efeito, tirado do começo do pedido dele (o agente troca por um melhor). */
export const nomeCurto = t => { const p = limpa(t).split(/[.;:]/)[0].split(' '); return p.slice(0, 7).join(' ') + (p.length > 7 ? '…' : ''); };

/** Confere o que veio da página: { pedido, regras, efeitos, instante, sozinho }. */
export function validaPedido({ pedido, regras, efeitos, instante, sozinho }, duracao) {
  const s = Array.isArray(efeitos) ? { regras: String(regras || '').trim().slice(0, 4000), efeitos: efeitos.map(limpa) } : separarPedido(pedido);
  const l = s.efeitos.filter(x => x.length >= 4).map(x => x.slice(0, 1500));
  if (!l.length) throw new Error('diga o que melhorar na cena (um item por efeito)');
  if (l.length > MAX_EFEITOS) throw new Error(`são no máximo ${MAX_EFEITOS} efeitos por vez`);
  const t = Number(instante);
  return { pedido: String(pedido || '').slice(0, 8000), regras: s.regras, efeitos: l.map((x, i) => ({ n: i + 1, nome: nomeCurto(x), pedido: x, estado: 'espera', ligado: true })), instante: Number.isFinite(t) && t >= 0 && t <= duracao ? +t.toFixed(2) : +(duracao / 2).toFixed(2), sozinho: !!sozinho };
}

const RESPOSTA = `## A resposta: só um JSON, neste formato
\`\`\`json
{ "nome": "nome curto do efeito, até 6 palavras", "resumo": "o que mudou na imagem, em uma ou duas frases", "faltou": "o que do pedido não ficou bom, ou vazio" }
\`\`\``;

export function promptEfeito(p, e, { contrato, arquivo, three }) {
  const outros = p.efeitos.filter(x => x.n !== e.n);
  return `Você melhora uma cena de Three.js que já existe, um efeito por vez, no Estúdio de melhoria do meu-bot-video. Responda em português do Brasil.

## O efeito desta vez: o ${e.n}, e só ele
${e.pedido}

## O que a pessoa disse sobre o conjunto
${p.regras || '(nada além dos efeitos)'}
Composição e movimento da câmera não mudam: o enquadramento e o lugar das coisas continuam os da cena original, a não ser no que o próprio efeito pede.

## Os outros efeitos (não são seus agora)
${outros.length ? outros.map(x => `- ${x.n}. ${x.pedido} → ${x.estado === 'feito' ? `já feito, em \`efeitos/${String(x.n).padStart(2, '0')}.js\`${x.ligado ? '' : ' (desligado)'}` : x.estado === 'pulado' ? 'não vai ser feito' : 'vem depois; não adiante nada dele'}`).join('\n') : 'nenhum'}

## Como trabalhar
- Você está na pasta da cena. Leia \`original/cena.js\` inteira e olhe \`referencia/\` (as capturas do estado atual) antes de escrever.
- Escreva **só** \`${arquivo}\`. A original e os outros efeitos são só de leitura: o Estúdio desfaz qualquer mudança neles.
- Olhe: \`node foto.mjs\` monta antes e depois lado a lado em \`fotos/comparar.jpg\`; leia com Read. Use \`--t 1,4\` para outros instantes e \`--t 2 --grande\` para ver em tamanho real. No mínimo três olhadas, uma delas com dois instantes, para ver o movimento.
- O efeito tem de se notar e parecer parte da cena: mesma luz, mesma paleta, mesma escala. Exagero que chama mais atenção que o assunto é defeito.
- Linha "ERRO" ou "PROBLEMA" do \`foto.mjs\` tem de sumir. Ele também diz o tempo por quadro: o efeito mais simples que fica bom é o melhor.
- Pode ler \`${three}\` (o three.js) para conferir um complemento.

## O contrato do efeito (siga à risca)
${contrato}

${RESPOSTA}`;
}
export const promptAjuste = (p, e, pedido, arquivo) => `A pessoa viu o efeito ${e.n} ("${e.nome}") e pediu um ajuste:\n${pedido}\n\nMude só \`${arquivo}\`, siga o mesmo contrato, olhe com \`node foto.mjs\` até ficar bom e responda no mesmo formato.\n\n${RESPOSTA}`;
export const promptCorrecao = (problemas, arquivo) => `A conferência do Estúdio reprovou o efeito:\n${problemas.map(x => `- ${x}`).join('\n')}\n\nCorrija em \`${arquivo}\`, confira com \`node foto.mjs\` e responda no mesmo formato.\n\n${RESPOSTA}`;
export const validaResposta = (r, e) => ({ nome: limpa(r?.nome).slice(0, 60) || e.nome, resumo: limpa(r?.resumo).slice(0, 500), faltou: limpa(r?.faltou).slice(0, 500) });
