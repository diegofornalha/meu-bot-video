// Estúdio de colagem: o pedido de um vídeo novo (história, formato, voz ou áudio enviado) e a lista dos vídeos. Cada
// vídeo passa por três paradas em que a pessoa decide: o roteiro (fatos e fontes), a narração e a folha de teste.
const $ = s => document.querySelector(s);
const el = (tag, attrs = {}, ...filhos) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(attrs)) { if (k === 'class') e.className = v; else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (v !== null && v !== undefined && v !== false) e.setAttribute(k, v === true ? '' : v); } for (const f of filhos.flat()) if (f !== null && f !== undefined && f !== false) e.append(f.nodeType ? f : String(f)); return e; };
async function api(metodo, rota, corpo) {
  const r = await fetch(rota, { method: metodo, headers: corpo ? { 'content-type': 'application/json' } : {}, body: corpo ? JSON.stringify(corpo) : undefined });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.erro || `HTTP ${r.status}`);
  return j;
}
/** Envia um arquivo no corpo do pedido. */
async function enviar(rota, arquivo) {
  const r = await fetch(rota, { method: 'PUT', headers: { 'content-type': arquivo.type || 'application/octet-stream' }, body: arquivo });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.erro || `HTTP ${r.status}`);
  return j;
}

// etapa → [rótulo, classe, passo do caminho]
const ETAPAS = {
  'na-fila': ['na fila', 'andando', null], 'esperando-audio': ['esperando você: envie o áudio', 'voce', 0], ouvindo: ['ouvindo a narração…', 'andando', 1],
  'roteiro-criando': ['o agente está pesquisando e escrevendo o roteiro…', 'andando', 1], roteiro: ['esperando você: confira o roteiro', 'voce', 1],
  narrando: ['narrando e marcando o tempo de cada palavra…', 'andando', 2], narracao: ['esperando você: ouça a narração', 'voce', 2],
  preparando: ['baixando tipos e mapas (só na primeira vez)…', 'andando', 3], criando: ['o agente está construindo a cena…', 'andando', 3], conferindo: ['conferindo a cena…', 'andando', 3],
  testando: ['montando a folha de teste…', 'andando', 4], teste: ['esperando você: aprove a folha de teste', 'voce', 4], renderizando: ['renderizando…', 'andando', 5],
  pronto: ['pronto', 'pronto', 6], erro: ['deu erro', 'erro', null], parado: ['interrompido', 'fora', null],
};
const PASSOS = ['Pedido', 'Roteiro', 'Narração', 'Construção', 'Folha de teste', 'Render', 'Entrega'];
const PASSO_DA_TAREFA = { roteiro: 1, narrar: 2, construir: 3, ajuste: 3, teste: 4, render: 5 };
let ultimo = null, armado = null, montado = false;
const rascunhos = new Map();   // id → texto do ajuste (ou da dica) que a pessoa está escrevendo: a lista é redesenhada a cada mudança
const roteiros = new Map();    // id → o roteiro que a pessoa está editando

// o aviso de erro fica 8 s na faixa de situação (ela é redesenhada a cada 2 s)
let aviso = null;
function alerta(x) { aviso = { texto: x.message || String(x), ate: Date.now() + 8000, cls: 'erro' }; mostraAviso(); }
function avisa(t) { aviso = { texto: t, ate: Date.now() + 12000, cls: 'ok' }; mostraAviso(); }
function mostraAviso() { const s = $('#situacao'); s.querySelector('.selo.alerta')?.remove(); if (aviso && Date.now() < aviso.ate) s.prepend(el('span', { class: `selo ${aviso.cls} alerta` }, aviso.texto)); }

// Salvar numa pasta: o Estúdio abre a janela de escolher pasta do sistema e copia o arquivo para lá.
async function salvarEm(p, oQue, botao) {
  botao.disabled = true;
  try { const r = await api('POST', `/api/projeto/${p.id}/salvar`, { oQue }); if (r.salvo) avisa(`Salvo em ${r.salvo}`); }
  catch (x) { alerta(x); } finally { botao.disabled = false; }
}

function situacao(e) {
  const s = $('#situacao'); s.textContent = '';
  const selo = (txt, cls) => el('span', { class: `selo ${cls}` }, txt);
  const falta = Object.values(e.fontes).filter(f => !f.instalado).length;
  s.append(
    selo(e.claude ? 'Claude Code' : 'falta o Claude Code (comando claude)', e.claude ? 'ok' : 'erro'),
    selo(e.python ? 'Python' : 'falta o Python 3.9 ou mais novo', e.python ? 'ok' : 'erro'),
    selo(e.ffmpeg ? 'ffmpeg' : 'falta o ffmpeg', e.ffmpeg ? 'ok' : 'erro'),
    selo(e.voz ? 'voz local' : 'voz local ainda não preparada (dá para enviar o seu áudio)', e.voz ? 'ok' : 'espera'),
    selo(falta ? 'tipos e mapas: baixados no primeiro vídeo' : 'tipos e mapas', falta ? 'espera' : 'ok'),
  );
  mostraAviso();
}

function modoDaNarracao() {
  const enviada = $('#narracao').value === 'enviada';
  $('#envio').classList.toggle('aberto', enviada); $('#voz').hidden = enviada; $('#campo-velocidade').hidden = enviada;
  $('#criar').textContent = enviada ? 'Enviar o áudio e escrever o roteiro' : 'Escrever o roteiro';
}
function formulario(e) {
  if (montado) return; montado = true;
  const sel = $('#formato'); for (const [k, r] of Object.entries(e.formatos)) sel.append(el('option', { value: k, selected: k === e.padroes.formato }, r));
  const voz = $('#voz'); for (const v of e.vozes) voz.append(el('option', { value: v.id, selected: v.id === e.padroes.voz }, `Voz: ${v.nome}`));
  const vel = $('#velocidade'); vel.min = e.velocidade.min; vel.max = e.velocidade.max; vel.value = e.padroes.velocidade || e.velocidade.padrao;
  if (!e.voz) $('#narracao').value = 'enviada';
  $('#narracao').addEventListener('change', modoDaNarracao); modoDaNarracao();
}

// Remover no meio para o que está rodando e apaga o vídeo. Dois cliques, porque não tem volta: o primeiro arma por 4 s.
function botaoRemover(p, rotulo = 'Remover') {
  return el('button', { class: `remover${armado === p.id ? ' armado' : ''}`, title: 'Apaga este vídeo e a cena dele (a cópia na pasta de entregas fica)', onclick: async () => {
    if (armado !== p.id) { armado = p.id; setTimeout(() => { if (armado === p.id) { armado = null; ultimo = null; atualiza(); } }, 4000); ultimo = null; return atualiza(); }
    armado = null; await api('DELETE', `/api/projeto/${p.id}`).catch(alerta); atualiza();
  } }, armado === p.id ? 'Confirmar?' : rotulo);
}

const seg = s => `${String(Math.round(Number(s) * 10) / 10).replace('.', ',')} s`;
const minutos = m => m < 1 ? 'menos de 1 minuto' : m < 1.5 ? 'cerca de 1 minuto' : `cerca de ${Math.round(m)} minutos`;
const versao = p => encodeURIComponent(p.atualizado);

/** O caminho do vídeo, com o passo de agora em destaque. */
function caminho(p, cls, passo) {
  const agora = passo ?? PASSO_DA_TAREFA[p.fazendo] ?? 0;
  return el('ol', { class: 'passos-do-plano' }, PASSOS.map((n, i) => el('li', { class: p.etapa === 'pronto' || i < agora ? 'feito' : i === agora ? (cls === 'voce' ? 'voce' : 'agora') : '' }, n)));
}

const listaDeFontes = r => r.fontes?.length ? el('ul', { class: 'fontes' }, r.fontes.map(f => el('li', {}, f.url ? el('a', { href: f.url, target: '_blank', rel: 'noreferrer' }, f.titulo || f.url) : f.titulo))) : el('p', { class: 'nota' }, 'O roteiro veio sem fontes: confira os fatos antes de seguir.');

/** O roteiro, editável: uma frase narrada por batida e o que aparece na tela. A pessoa confirma antes da narração. */
function cartaoRoteiro(p, pedir) {
  const r = roteiros.get(p.id) || { titulo: p.roteiro.titulo, batidas: p.roteiro.batidas.map(b => ({ ...b })) };
  const guarda = () => roteiros.set(p.id, r), enviado = p.narracao === 'enviada';
  const lista = el('ol', { class: 'batidas' });
  const desenha = () => {
    lista.textContent = '';
    r.batidas.forEach((b, i) => lista.append(el('li', {},
      el('div', { class: 'par' },
        el('textarea', { rows: 2, 'aria-label': `Fala da batida ${i + 1}`, readonly: enviado, title: enviado ? 'A fala é a do áudio que você enviou' : 'O que a voz diz; números por extenso', oninput: ev => { b.fala = ev.target.value; guarda(); } }, b.fala || ''),
        el('textarea', { rows: 1, class: 'tela', 'aria-label': `Na tela, batida ${i + 1}`, placeholder: 'Na tela: lugar, data, número, a nota em letra de marcador', oninput: ev => { b.tela = ev.target.value; guarda(); } }, b.tela || '')),
      !enviado && r.batidas.length > 3 ? el('button', { class: 'tirar', type: 'button', title: 'Tira esta batida do roteiro', onclick: () => { r.batidas.splice(i, 1); guarda(); desenha(); } }, 'Tirar') : null)));
  };
  desenha();
  const dica = el('input', { type: 'text', placeholder: 'Opcional: o que o outro roteiro deve ter de diferente', value: rascunhos.get(p.id) || '', oninput: ev => rascunhos.set(p.id, ev.target.value) });
  const outro = d => { roteiros.delete(p.id); rascunhos.delete(p.id); pedir('outro-roteiro', { dica: d }); };
  const e = p.estimativa;
  return el('div', { class: 'ficha' },
    el('h4', {}, 'Roteiro'),
    el('p', { class: 'meta' }, enviado ? 'A fala é a do seu áudio, dividida em batidas. Confira os fatos, as fontes e o que aparece na tela.' : `Uma frase por batida. Mude o que quiser: a voz narra exatamente o que estiver escrito aqui.${e ? ` Agora: ${e.palavras} palavras, cerca de ${e.segundos} s de narração.` : ''}`),
    p.avisosDoRoteiro?.map(a => el('p', { class: 'nota' }, a)),
    p.roteiro.disputado ? el('p', { class: 'nota' }, `Disputado ou incerto: ${p.roteiro.disputado}`) : null,
    p.roteiro.faltou ? el('p', { class: 'nota' }, `Não coube: ${p.roteiro.faltou}`) : null,
    el('label', {}, 'Título do vídeo', el('input', { type: 'text', value: r.titulo || '', oninput: ev => { r.titulo = ev.target.value; guarda(); } })),
    lista,
    !enviado ? el('div', { class: 'linha' }, el('button', { type: 'button', title: 'Acrescenta uma batida no fim', onclick: () => { r.batidas.push({ fala: '', tela: '' }); guarda(); desenha(); } }, 'Mais uma batida')) : null,
    p.roteiro.numero ? el('p', { class: 'lugares' }, el('b', {}, 'Número da revelação: '), p.roteiro.numero) : null,
    p.roteiro.regiao ? el('p', { class: 'lugares' }, el('b', {}, 'Região em amarelo: '), p.roteiro.regiao) : null,
    p.roteiro.lugares?.length ? el('p', { class: 'lugares' }, el('b', {}, 'Lugares no mapa: '), p.roteiro.lugares.map(l => `${l.nome} (${l.lat.toFixed(2)}, ${l.lon.toFixed(2)})`).join(' · ')) : null,
    el('h4', {}, 'Fontes'), listaDeFontes(p.roteiro),
    el('div', { class: 'linha' },
      el('button', { class: 'principal', title: enviado ? 'O Estúdio marca o tempo de cada palavra e o agente constrói a cena' : 'A voz local narra este roteiro; você ouve antes de seguir', onclick: () => { const roteiro = { titulo: r.titulo, batidas: r.batidas.filter(b => String(b.fala || '').trim()) }; roteiros.delete(p.id); rascunhos.delete(p.id); pedir('roteiro', { roteiro }); } }, enviado ? 'Confirmar o roteiro e construir' : 'Confirmar o roteiro e narrar')),
    el('div', { class: 'ajuste' }, dica, el('button', { title: 'O agente escreve outro roteiro para o mesmo pedido', onclick: () => outro(dica.value.trim()) }, 'Pedir outro roteiro')),
    p.roteiro.alternativas?.length ? el('p', { class: 'meta' }, 'Outras histórias que serviriam: ', p.roteiro.alternativas.map(a => el('button', { class: 'pequeno', title: 'Pede um roteiro desta história', onclick: () => outro(`Conte esta história: ${a}`) }, a))) : null);
}
const roteiroLido = p => el('details', { class: 'ficha-lida-caixa' }, el('summary', {}, `Roteiro (${p.roteiro.batidas.length} batidas, ${p.roteiro.fontes?.length || 0} fontes)`),
  el('ul', { class: 'ficha-lida' }, p.roteiro.batidas.map((b, i) => el('li', {}, el('b', {}, `${i + 1}. `), b.fala, b.tela ? el('span', { class: 'meta' }, ` — na tela: ${b.tela}`) : null))),
  listaDeFontes(p.roteiro));

/** A narração: a pessoa ouve antes de o agente construir a cena em cima dos tempos dela. */
function cartaoNarracao(p, e, pedir) {
  const voz = el('select', { 'aria-label': 'Voz' }, e.vozes.map(v => el('option', { value: v.id, selected: v.id === p.voz }, v.nome)));
  const vel = el('input', { type: 'number', step: '0.01', min: e.velocidade.min, max: e.velocidade.max, value: p.velocidade, 'aria-label': 'Velocidade' });
  return el('div', { class: 'ficha' },
    el('h4', {}, 'Narração'),
    el('p', { class: 'meta' }, `${seg(p.voz_segundos)} de narração, voz ${e.vozes.find(v => v.id === p.voz)?.nome || p.voz}, velocidade ${String(p.velocidade).replace('.', ',')}. O vídeo inteiro é montado em cima destes tempos: ouça antes de seguir.`),
    el('audio', { src: `/projetos/${p.id}/voz.mp3?v=${versao(p)}`, controls: true, preload: 'metadata' }),
    el('div', { class: 'linha' }, el('button', { class: 'principal', title: 'O agente constrói a cena: cada coisa cai na palavra que a nomeia', onclick: () => pedir('narracao') }, 'Aprovar a narração e construir')),
    el('div', { class: 'linha' }, voz, el('label', { class: 'campo' }, 'Velocidade ', vel),
      el('button', { title: 'Narra o mesmo roteiro com outra voz ou velocidade', onclick: () => pedir('narrar-de-novo', { voz: voz.value, velocidade: Number(vel.value) }) }, 'Narrar de novo'),
      el('button', { title: 'Volta ao roteiro para mudar o texto', onclick: () => pedir('voltar-ao-roteiro') }, 'Mudar o roteiro')));
}

/** O campo de pedir ajuste (na folha de teste e no vídeo pronto). */
function campoAjuste(p, pedir, exemplo) {
  const campo = el('input', { type: 'text', placeholder: `O que mudar? Ex.: ${exemplo}`, value: rascunhos.get(p.id) || '', oninput: ev => rascunhos.set(p.id, ev.target.value) });
  const manda = () => { const t = campo.value.trim(); if (!t) return campo.focus(); rascunhos.delete(p.id); pedir('ajustar', { pedido: t }); };
  campo.addEventListener('keydown', ev => { if (ev.key === 'Enter') { ev.preventDefault(); manda(); } });
  return el('div', { class: 'ajuste' }, campo, el('button', { onclick: manda }, 'Pedir ajuste'));
}
const NOMES = { peca: 'recorte', folha: 'folha', etiqueta: 'etiqueta', recorte: 'jornal', bloco: 'tinta', movel: 'peça que anda', titulo: 'título', nota: 'nota', tinta: 'traço', resgate: 'letras de recorte', pintura: 'pinta de amarelo' };
/** A tabela das batidas: a frase e o que cai em qual palavra (o cartão de título fica de fora: ele é igual em todas). */
function tabelaDasBatidas(batidas) {
  return el('details', {}, el('summary', {}, 'O que cai em qual palavra'), el('table', { class: 'tabela-batidas' }, batidas.map(b => el('tr', {},
    el('td', { class: 'n' }, String(b.n + 1)),
    el('td', {}, b.texto, el('div', { class: 'cai' }, b.itens.filter(i => !(i.tipo === 'folha' || /^FIG\. \d+$/.test(i.o_que))).map(i => `${NOMES[i.tipo] || i.tipo}${i.o_que && !['traço'].includes(i.o_que) ? ` “${i.o_que}”` : ''} em “${i.palavra.replace(/[.,;:!?]+$/, '')}”`).join(' · ')))))));
}

// ——— andamento: a barra e o tempo decorrido desde que o trabalho começou (os relógios andam sozinhos, de segundo em segundo) ———
const decorrido = desde => { const s = Math.max(0, Math.floor((Date.now() - new Date(desde).getTime()) / 1000)), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60); return h ? `${h} h ${String(m).padStart(2, '0')} min` : m ? `${m} min ${String(s % 60).padStart(2, '0')} s` : `${s} s`; };
const relogio = desde => el('span', { class: 'relogio', 'data-desde': desde }, decorrido(desde));
setInterval(() => { for (const r of document.querySelectorAll('.relogio')) r.textContent = decorrido(r.dataset.desde); }, 1000);
/** A barra do projeto em andamento: com contagem quando o Estúdio sabe quanto falta (render), correndo quando não sabe (agente trabalhando). */
function andamento(p, contando) {
  if (!p.desde || p.etapa === 'na-fila') return null;
  const a = contando && p.andamento?.total ? p.andamento : null;
  return el('div', { class: 'andamento' },
    el('div', { class: `barra${a ? '' : ' correndo'}`, role: 'progressbar', 'aria-label': 'Andamento', ...(a ? { 'aria-valuemin': 0, 'aria-valuemax': a.total, 'aria-valuenow': a.feitos } : {}) }, el('i', { style: a ? `width:${Math.round(100 * a.feitos / a.total)}%` : null })),
    el('p', { class: 'meta' }, a ? `${a.feitos} de ${a.total} quadros · ` : '', 'tempo decorrido: ', relogio(p.desde)));
}

/** Áudio enviado: o projeto espera o arquivo. Serve também para quando o envio falhou no meio. */
function cartaoEnvio(p, pedir) {
  const audio = el('input', { type: 'file', accept: 'audio/*,.mp3,.wav,.m4a,.ogg' }), tempos = el('input', { type: 'file', accept: '.json,application/json' });
  return el('div', { class: 'ficha' }, el('h4', {}, 'Áudio da narração'),
    el('p', { class: 'meta' }, p.temVoz ? `Áudio recebido (${seg(p.voz_segundos)}).` : 'Envie o áudio da narração. O tempo de cada palavra (.json) é opcional: sem ele, o Estúdio ouve o áudio.'),
    el('div', { class: 'envio aberto' }, el('label', {}, 'Áudio ', audio), el('label', {}, 'Tempos (.json, opcional) ', tempos)),
    el('div', { class: 'linha' }, el('button', { class: 'principal', onclick: async ev => {
      const b = ev.currentTarget; b.disabled = true;
      try {
        if (audio.files[0]) await enviar(`/api/projeto/${p.id}/audio`, audio.files[0]); else if (!p.temVoz) throw new Error('escolha o arquivo de áudio');
        if (tempos.files[0]) await enviar(`/api/projeto/${p.id}/tempos`, tempos.files[0]);
        pedir('comecar');
      } catch (x) { alerta(x); b.disabled = false; }
    } }, 'Enviar e escrever o roteiro')));
}

function cartao(p, e) {
  const [rot, cls, passo] = ETAPAS[p.etapa] || [p.etapa, '', null], andando = cls === 'andando';
  const pedir = (acao, corpo) => api('POST', `/api/projeto/${p.id}/${acao}`, corpo).then(() => { ultimo = null; atualiza(); }, alerta);
  const deitado = p.largura >= p.altura;
  const c = el('article', { class: 'cartao', id: `p-${p.id}` },
    el('div', { class: 'topo' }, el('h3', {}, p.titulo || p.pedido.slice(0, 60)), el('span', { class: 'lado' }, el('span', { class: `etapa ${cls === 'voce' ? 'andando' : cls}` }, rot),
      andando ? el('button', { class: 'pequeno', title: 'Para o que está rodando e deixa o vídeo aqui', onclick: () => pedir('parar') }, 'Interromper') : null, botaoRemover(p))),
    el('div', { class: 'meta' }, `${e.formatos[p.formato] || p.formato} · ${p.narracao === 'enviada' ? 'áudio enviado' : `voz ${e.vozes.find(v => v.id === p.voz)?.nome || p.voz}`}${p.voz_segundos ? ` · ${seg(p.voz_segundos)}` : ''} · ${new Date(p.criado).toLocaleString('pt-BR')}`),
    caminho(p, cls, passo),
    el('div', { class: 'novidade' }, p.pedido),
    p.roteiro && p.etapa !== 'roteiro' ? roteiroLido(p) : null,
    p.resumo ? el('p', {}, p.resumo) : null,
    p.erro ? el('p', { class: 'erro-txt' }, p.erro) : null,
    p.avisos?.length ? el('ul', { class: 'avisos' }, p.avisos.map(a => el('li', {}, a))) : null,
  );
  if (andando) { const b = andamento(p, p.etapa === 'renderizando'); if (b) c.append(b); }
  if (p.log?.length && (andando || p.etapa === 'erro')) c.append(el('div', { class: 'log' }, p.log.join('\n')));
  if (p.etapa === 'esperando-audio') c.append(cartaoEnvio(p, pedir));
  if (p.etapa === 'roteiro' && p.roteiro) c.append(cartaoRoteiro(p, pedir));
  if (p.etapa === 'narracao') c.append(cartaoNarracao(p, e, pedir));
  if (p.etapa === 'teste' && p.teste) {
    const t = p.teste;
    c.append(el('div', { class: 'teste' },
      el('h4', {}, p.aprovado ? 'Folha de teste (aprovada; o render foi interrompido)' : 'Folha de teste'),
      el('p', { class: 'meta' }, `12 quadros do vídeo de ${seg(t.duracao)}, cada um com o número do quadro e o segundo. O render deve levar ${minutos(t.minutos)}.`),
      t.avisos?.length ? el('ul', { class: 'avisos' }, t.avisos.map(a => el('li', {}, a))) : null,
      el('a', { href: `/projetos/${p.id}/${t.arquivo}`, target: '_blank', title: 'Abrir em tamanho real' }, el('img', { class: deitado ? '' : 'em-pe', src: `/projetos/${p.id}/${t.arquivo}?v=${versao(p)}`, alt: 'Folha de teste: 12 quadros do vídeo' })),
      p.temVoz ? el('audio', { src: `/projetos/${p.id}/voz.mp3?v=${versao(p)}`, controls: true, preload: 'none' }) : null,
      t.batidas?.length ? tabelaDasBatidas(t.batidas) : null,
      el('div', { class: 'linha' }, el('button', { class: 'principal', onclick: () => pedir('aprovar') }, p.aprovado ? 'Renderizar de novo' : 'Aprovar e renderizar o vídeo')),
      campoAjuste(p, pedir, 'na batida 4, o cartão cobre a seta; e troque a nota por algo mais curto')));
  }
  if (p.video) {
    const v = `/projetos/${p.id}/${p.video}?v=${versao(p)}`;
    c.append(el('div', { class: 'video' },
      el('video', { src: v, class: deitado ? 'deitado' : '', controls: true, preload: 'metadata', playsinline: true }),
      p.folha ? el('img', { src: `/projetos/${p.id}/folha.jpg?v=${versao(p)}`, alt: 'Folha com 12 quadros do vídeo' }) : null),
      el('div', { class: 'linha salvar' },
        el('a', { class: 'botao', href: `/projetos/${p.id}/${p.video}?baixar=1`, download: '', title: 'Baixa o vídeo para a pasta de downloads' }, 'Baixar vídeo'),
        el('button', { title: 'Escolha a pasta e o Estúdio copia o vídeo para lá', onclick: ev => salvarEm(p, 'video', ev.currentTarget) }, 'Salvar vídeo em uma pasta…'),
        p.folha ? el('a', { class: 'botao', href: `/projetos/${p.id}/folha.jpg?baixar=1`, download: '', title: 'Baixa a imagem com os quadros do vídeo' }, 'Baixar imagem') : null,
        p.folha ? el('button', { title: 'Escolha a pasta e o Estúdio copia a imagem dos quadros para lá', onclick: ev => salvarEm(p, 'folha', ev.currentTarget) }, 'Salvar imagem em uma pasta…') : null),
      p.conferencia ? el('p', { class: 'meta' }, `${seg(p.conferencia.segundos)} · ${p.conferencia.largura}×${p.conferencia.altura} · ${String(p.conferencia.mb).replace('.', ',')} MB · com voz e efeitos · versão ${p.versao}${p.renderSegundos ? ` · render em ${minutos(p.renderSegundos / 60).replace('cerca de ', '')}` : ''}`) : '',
      p.entregue ? el('p', { class: 'caminho' }, `Entregue em ${p.entregue}`) : '',
      el('p', { class: 'meta' }, 'Litorais e fronteiras do Natural Earth (domínio público), simplificados nesta escala.'),
      p.versao > 1 ? el('p', { class: 'versoes' }, 'Versões anteriores:', Array.from({ length: p.versao - 1 }, (_, i) => el('a', { href: `/projetos/${p.id}/v${i + 1}.mp4`, target: '_blank' }, `v${i + 1}`))) : '');
  }
  if (!andando) {
    if (p.etapa === 'pronto' && p.temCena) c.append(campoAjuste(p, pedir, 'a câmera chega tarde na batida 6; e ponha uma etiqueta com o nome da cidade'));
    c.append(el('div', { class: 'linha' },
      p.etapa === 'erro' || p.etapa === 'parado' ? el('button', { class: 'principal', title: 'Segue de onde parou, com o que já está feito', onclick: () => pedir('continuar') }, 'Continuar') : null,
      p.roteiro && !['roteiro', 'esperando-audio'].includes(p.etapa) ? el('button', { title: 'Volta ao roteiro para mudar o texto; a narração e a cena são refeitas', onclick: () => pedir('voltar-ao-roteiro') }, 'Mudar o roteiro') : null,
      p.etapa !== 'esperando-audio' ? el('button', { title: 'O agente escreve outro roteiro para o mesmo pedido e o vídeo recomeça dele', onclick: () => pedir('refazer') }, 'Recomeçar do roteiro') : null));
  }
  return c;
}

async function atualiza() {
  let e; try { e = await api('GET', '/api/estado'); } catch (x) { return alerta(x); }
  situacao(e); formulario(e);
  // não redesenha a lista enquanto a pessoa escreve (roteiro ou ajuste), escolhe um arquivo ou assiste a um vídeo ou ouve a narração
  const ativo = document.activeElement, ocupado = (ativo?.closest?.('.ajuste') && ativo.value) || !!ativo?.closest?.('.ficha')
    || [...document.querySelectorAll('#lista video, #lista audio')].some(v => !v.paused && !v.ended) || [...document.querySelectorAll('#lista input[type="file"]')].some(i => i.files.length);
  const chave = JSON.stringify(e.projetos.map(p => [p.id, p.atualizado])) + (armado || '');
  if (chave === ultimo || (ocupado && ultimo !== null)) return; ultimo = chave;
  const lista = $('#lista'); lista.textContent = '';
  if (!e.projetos.length) lista.append(el('p', { class: 'vazio' }, 'Nenhum vídeo ainda. Escreva acima que história contar e clique em Escrever o roteiro.'));
  for (const p of e.projetos) lista.append(cartao(p, e));
}

$('#form-novo').addEventListener('submit', async ev => {
  ev.preventDefault();
  const botao = $('#criar'), enviada = $('#narracao').value === 'enviada', audio = $('#audio').files[0], tempos = $('#tempos').files[0];
  if (enviada && !audio) return alerta(new Error('escolha o arquivo de áudio da narração'));
  botao.disabled = true;
  try {
    const p = await api('POST', '/api/projeto/novo', { pedido: $('#pedido').value, formato: $('#formato').value, narracao: enviada ? 'enviada' : 'local', voz: $('#voz').value, velocidade: Number($('#velocidade').value) });
    if (enviada) {   // o projeto nasce esperando o áudio; se o envio falhar, ele fica na lista para enviar de novo
      await enviar(`/api/projeto/${p.id}/audio`, audio);
      if (tempos) await enviar(`/api/projeto/${p.id}/tempos`, tempos);
      await api('POST', `/api/projeto/${p.id}/comecar`);
      $('#audio').value = ''; $('#tempos').value = '';
    }
    $('#pedido').value = '';
  } catch (x) { alerta(x); } finally { botao.disabled = false; ultimo = null; atualiza(); }
});
atualiza(); setInterval(atualiza, 2000);
