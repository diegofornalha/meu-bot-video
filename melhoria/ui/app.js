// Estúdio de melhoria: escolher a cena, separar o pedido em efeitos, acompanhar um por vez, comparar e renderizar.
const $ = s => document.querySelector(s);
const el = (tag, attrs = {}, ...filhos) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(attrs)) { if (k === 'class') e.className = v; else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (v !== null && v !== undefined && v !== false) e.setAttribute(k, v === true ? '' : v); } for (const f of filhos.flat()) if (f !== null && f !== undefined && f !== false) e.append(f.nodeType ? f : String(f)); return e; };
async function api(metodo, rota, corpo) {
  const r = await fetch(rota, { method: metodo, headers: corpo ? { 'content-type': 'application/json' } : {}, body: corpo ? JSON.stringify(corpo) : undefined });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.erro || `HTTP ${r.status}`);
  return j;
}

const ETAPAS = {
  'na-fila': ['na fila', 'andando'], preparando: ['baixando as bibliotecas…', 'andando'], capturando: ['guardando o estado atual…', 'andando'], criando: ['o agente está fazendo o efeito…', 'andando'],
  conferindo: ['conferindo e medindo o FPS…', 'andando'], renderizando: ['renderizando o vídeo…', 'andando'], esperando: ['esperando você', 'fora'], pronto: ['pronta', 'pronto'], erro: ['deu erro', 'erro'], parado: ['interrompida', 'fora'],
};
const ARQUIVO = '__arquivo';
let ultimo = null, armado = null, montado = false, itens = null, regras = '', estadoDaVez = null;
const rascunhos = new Map(), cortes = new Map();   // o ajuste que a pessoa está escrevendo e a posição de cada comparação sobrevivem ao redesenho

// o aviso de erro fica 8 s na faixa de situação (ela é redesenhada a cada 2 s)
let aviso = null;
function alerta(x) { aviso = { texto: x.message || String(x), ate: Date.now() + 8000, cls: 'erro' }; mostraAviso(); }
function avisa(t) { aviso = { texto: t, ate: Date.now() + 12000, cls: 'ok' }; mostraAviso(); }
function mostraAviso() { const s = $('#situacao'); s.querySelector('.selo.alerta')?.remove(); if (aviso && Date.now() < aviso.ate) s.prepend(el('span', { class: `selo ${aviso.cls} alerta` }, aviso.texto)); }

function situacao(e) {
  const s = $('#situacao'), selo = (t, ok) => el('span', { class: `selo ${ok ? 'ok' : 'erro'}` }, t); s.textContent = '';
  s.append(selo(e.claude ? 'Claude Code' : 'falta o Claude Code (comando claude)', e.claude), selo(e.chrome ? 'Chrome' : 'falta o Google Chrome', e.chrome), selo(e.ffmpeg ? 'ffmpeg' : 'falta o ffmpeg', e.ffmpeg),
    ...Object.values(e.fontes).map(f => el('span', { class: `selo ${f.instalado ? 'ok' : 'espera'}` }, `${f.rotulo} ${f.versao}${f.instalado ? '' : ': baixa no primeiro uso'}`)), e.referencias ? el('span', { class: 'selo', title: e.referencias }, 'repositórios de consulta') : '');
  mostraAviso();
}

function formulario(e) {
  const sel = $('#cena'), chave = e.cenas.map(c => c.id).join();
  if (sel.dataset.chave !== chave) { const v = sel.value; sel.dataset.chave = chave; sel.replaceChildren(...e.cenas.map(c => el('option', { value: c.id }, `${c.titulo} (${c.largura}×${c.altura}, ${c.duracao} s)`)), el('option', { value: ARQUIVO }, 'Outra cena: apontar o arquivo…')); if (v) sel.value = v; trocaCena(); }
  if (!montado) { montado = true; for (const [k, r] of Object.entries(e.formatos)) $('#formato').append(el('option', { value: k, selected: k === 'horizontal' }, r)); }
}
function trocaCena() { const a = $('#cena').value === ARQUIVO, c = estadoDaVez?.cenas.find(x => x.id === $('#cena').value); $('#de-arquivo').hidden = !a; const d = a ? Number($('#duracao').value) || 12 : c?.duracao || 12; $('#instante').max = d; $('#instante').value = +(d * 0.3).toFixed(1); }
$('#cena').addEventListener('change', trocaCena); $('#duracao').addEventListener('change', trocaCena);

// o pedido vira uma lista que a pessoa confere antes de o agente começar
function mostraItens() {
  $('#itens').replaceChildren(...(itens || []).map((t, i) => el('li', {}, el('b', {}, `${i + 1}.`), el('textarea', { rows: 2, 'aria-label': `Efeito ${i + 1}`, oninput: ev => { itens[i] = ev.target.value; } }, t), el('button', { type: 'button', title: 'Tirar este efeito', onclick: () => { itens.splice(i, 1); if (!itens.length) itens = null; mostraItens(); } }, 'Tirar'))),
    itens && regras ? el('li', {}, el('b'), el('span', { class: 'novidade' }, `Vale para todos: ${regras}`)) : '');
  $('#criar').textContent = itens ? 'Guardar o estado atual e começar pelo 1' : 'Separar os efeitos';
}
$('#pedido').addEventListener('input', () => { if (itens) { itens = null; mostraItens(); } });
$('#form-novo').addEventListener('submit', async ev => {
  ev.preventDefault(); const b = $('#criar'); b.disabled = true;
  try {
    if (!itens) { const r = await api('POST', '/api/separar', { pedido: $('#pedido').value }); if (!r.efeitos.length) throw new Error('escreva o que melhorar na cena'); itens = r.efeitos; regras = r.regras; return mostraItens(); }
    const a = $('#cena').value === ARQUIVO;
    await api('POST', '/api/projeto/novo', { ...(a ? { arquivo: $('#arquivo').value || ' ?', formato: $('#formato').value, duracao: $('#duracao').value } : { cena: $('#cena').value }), pedido: $('#pedido').value, regras, efeitos: itens, instante: Number($('#instante').value), sozinho: $('#sozinho').checked });
    itens = null; $('#pedido').value = ''; mostraItens(); ultimo = null; atualiza();
  } catch (x) { alerta(x); } finally { b.disabled = false; }
});

// Remover no meio para o que está rodando e apaga o trabalho. Dois cliques, porque não tem volta: o primeiro arma por 4 s.
function botaoRemover(p, rotulo = 'Remover') {
  return el('button', { class: `remover${armado === p.id ? ' armado' : ''}`, title: 'Apaga este trabalho (a cena de onde ele veio e o vídeo entregue ficam)', onclick: async () => {
    if (armado !== p.id) { armado = p.id; setTimeout(() => { if (armado === p.id) { armado = null; ultimo = null; atualiza(); } }, 4000); ultimo = null; return atualiza(); }
    armado = null; await api('DELETE', `/api/projeto/${p.id}`).catch(alerta); atualiza();
  } }, armado === p.id ? 'Confirmar?' : rotulo);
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

/** Antes e depois na mesma câmera, com uma divisória que se arrasta. */
function par(chave, p, antes, depois, nome) {
  const c = el('div', { class: 'par', style: `aspect-ratio:${p.largura}/${p.altura};max-width:calc(78vh * ${p.largura / p.altura});--corte:${cortes.get(chave) ?? 50}%` }, el('img', { src: depois, alt: `Depois: ${nome}`, loading: 'lazy' }), el('img', { class: 'cima', src: antes, alt: `Antes: ${nome}`, loading: 'lazy' }), el('i'), el('span', { class: 'e' }, 'antes'), el('span', { class: 'd' }, 'depois'));
  c.append(el('input', { type: 'range', min: 0, max: 100, value: cortes.get(chave) ?? 50, 'aria-label': `Comparar antes e depois: ${nome}`, oninput: ev => { cortes.set(chave, ev.target.value); c.style.setProperty('--corte', `${ev.target.value}%`); } })); return c;
}

const DO_EFEITO = { espera: 'na vez dele', fazendo: 'fazendo agora', feito: 'pronto', pulado: 'pulado' };
function linhaDoEfeito(p, e, pedir) {
  const feito = e.estado === 'feito', chave = `${p.id}-${e.n}`, titulo = el('h4', {}, `${e.n}. ${e.nome}`);
  const c = el('div', { class: `efeito ${e.estado}` }, el('div', { class: 'topo' },
    feito ? el('label', {}, el('input', { type: 'checkbox', checked: e.ligado, disabled: p.ocupado, title: 'Entra no vídeo', onchange: ev => pedir('ligado', { n: e.n, sim: ev.target.checked }) }), titulo) : titulo,
    el('span', { class: 'lado' }, el('span', { class: 'meta' }, feito && !e.ligado ? 'desligado' : DO_EFEITO[e.estado]), !p.ocupado && ['espera', 'pulado'].includes(e.estado) ? el('button', { class: 'pequeno', onclick: () => pedir('pular', { n: e.n }) }, e.estado === 'pulado' ? 'Incluir de novo' : 'Pular') : null)),
    el('div', { class: 'meta' }, e.pedido));
  if (!e.medidas || !e.fotos) return c;
  const f = l => `/projetos/${p.id}/fotos/${e.n}-${l}.png?v=${e.fotos}`;
  if (e.resumo) c.append(el('p', {}, e.resumo));
  if (e.faltou) c.append(el('ul', { class: 'avisos' }, el('li', {}, `o agente avisa: ${e.faltou}`)));
  c.append(par(chave, p, f('antes'), f('depois'), e.nome), el('p', { class: 'meta' }, `Aos ${p.instante} s, na mesma câmera: ${e.medidas.antes.fps} → ${e.medidas.depois.fps} FPS (${e.medidas.antes.ms} → ${e.medidas.depois.ms} ms por quadro) · mudou ${(e.mudou * 100).toFixed(0)} % da tela`));
  if (feito && !p.ocupado) {
    const campo = el('input', { type: 'text', placeholder: 'Ajustar só este efeito. Ex.: a sombra mais suave e mais lenta', value: rascunhos.get(chave) || '', oninput: ev => rascunhos.set(chave, ev.target.value) });
    const manda = () => { const t = campo.value.trim(); if (!t) return campo.focus(); rascunhos.delete(chave); campo.value = ''; pedir('ajustar', { n: e.n, pedido: t }); };
    campo.addEventListener('keydown', ev => { if (ev.key === 'Enter') { ev.preventDefault(); manda(); } }); c.append(el('div', { class: 'ajuste' }, campo, el('button', { onclick: manda }, 'Pedir ajuste')));
  }
  return c;
}

function cartao(p) {
  const [rot, cls] = ETAPAS[p.etapa] || [p.etapa, ''], andando = cls === 'andando', pedir = (acao, corpo = {}) => api('POST', `/api/projeto/${p.id}/${acao}`, corpo).then(() => { ultimo = null; return atualiza(); }, alerta);
  const c = el('article', { class: 'cartao', id: `p-${p.id}` },
    el('div', { class: 'topo' }, el('h3', {}, p.titulo), el('span', { class: 'lado' }, el('span', { class: `etapa ${cls}` }, rot), andando ? el('button', { class: 'pequeno', onclick: () => pedir('parar') }, 'Interromper') : null, botaoRemover(p))),
    el('div', { class: 'meta' }, `${p.largura}×${p.altura} · ${p.duracao} s · ${new Date(p.criado).toLocaleString('pt-BR')}${p.medida ? ` · original: ${p.medida.fps} FPS (${p.medida.ms} ms por quadro)` : ''}`),
    p.erro ? el('p', { class: 'erro-txt' }, p.erro) : null);
  if (andando) { const b = andamento(p, p.etapa === 'renderizando'); if (b) c.append(b); }
  if (p.log?.length && (andando || p.etapa === 'erro')) c.append(el('div', { class: 'log' }, p.log.join('\n')));
  const feitos = p.efeitos.filter(e => e.estado === 'feito'), q = p.efeitos.find(e => e.n === p.proximo);
  if (p.capturado) c.append(el('div', { class: 'linha' },
    !andando && q ? el('button', { class: 'principal', onclick: () => pedir('seguir') }, `Fazer o efeito ${q.n}: ${q.nome}`) : null,
    el('a', { class: 'botao', href: `/vivo/${p.id}/`, target: '_blank', title: 'A cena tocando, com cada efeito ligando e desligando e o FPS na mesma câmera' }, 'Ver ao vivo e comparar'),
    !andando && feitos.length ? el('button', { title: 'O vídeo sai com os efeitos marcados', onclick: () => pedir('render') }, p.video ? 'Renderizar de novo' : 'Renderizar o vídeo') : null,
    q ? el('label', { class: 'campo' }, el('input', { type: 'checkbox', checked: p.sozinho, onchange: ev => pedir('sozinho', { sim: ev.target.checked }) }), 'seguir sozinho') : null));
  if (p.video) c.append(el('video', { src: `/projetos/${p.id}/${p.video}`, controls: true, loop: true, playsinline: true, preload: 'metadata' }), el('div', { class: 'linha' }, el('a', { class: 'botao', href: `/projetos/${p.id}/${p.video}?baixar=1`, download: '' }, 'Baixar vídeo'), el('button', { onclick: ev => salvarEm(p, ev.currentTarget) }, 'Salvar em uma pasta…')), el('p', { class: 'meta' }, `Versão ${p.versao}, ${p.videoCom?.length ? `com os efeitos ${p.videoCom.join(', ')}` : 'sem efeitos'} · entregue em ${p.entregue}`));
  for (const e of p.efeitos) c.append(linhaDoEfeito(p, e, pedir));
  return c;
}
async function salvarEm(p, b) { b.disabled = true; try { const r = await api('POST', `/api/projeto/${p.id}/salvar`, {}); if (r.salvo) avisa(`Salvo em ${r.salvo}`); } catch (x) { alerta(x); } finally { b.disabled = false; } }

async function atualiza() {
  let e; try { e = await api('GET', '/api/estado'); } catch (x) { return alerta(x); }
  estadoDaVez = e; situacao(e); formulario(e);
  // não redesenha enquanto a pessoa escreve um ajuste, arrasta uma comparação ou vê um vídeo
  const a = document.activeElement, ocupado = (a?.closest?.('.ajuste') && a.value) || a?.closest?.('.par') || [...document.querySelectorAll('video')].some(v => !v.paused);
  const chave = JSON.stringify(e.projetos.map(p => [p.id, p.atualizado, p.ocupado])) + (armado || '');
  if (chave === ultimo || (ocupado && ultimo !== null)) return; ultimo = chave;
  $('#lista').replaceChildren(...(e.projetos.length ? e.projetos.map(cartao) : [el('p', { class: 'vazio' }, 'Nenhuma cena em melhoria. Escolha uma cena acima, cole o pedido e confira os efeitos separados.')]));
}
atualiza(); setInterval(atualiza, 2000);
