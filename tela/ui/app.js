// Estúdio de tela: a lista de passo a passo (de lançamentos e de pedidos), cada um com roteiro, gravação e vídeo.
const $ = s => document.querySelector(s);
const el = (tag, attrs = {}, ...filhos) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(attrs)) { if (k === 'class') e.className = v; else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (v !== null && v !== undefined && v !== false) e.setAttribute(k, v === true ? '' : v); } for (const f of filhos.flat()) if (f !== null && f !== undefined && f !== false) e.append(f.nodeType ? f : String(f)); return e; };
async function api(metodo, rota, corpo) {
  const r = await fetch(rota, { method: metodo, headers: corpo ? { 'content-type': 'application/json' } : {}, body: corpo ? JSON.stringify(corpo) : undefined });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.erro || `HTTP ${r.status}`);
  return j;
}

const ETAPAS = {
  roteiro: ['o agente está escrevendo o roteiro…', 'andando'], 'roteiro-pronto': ['roteiro pronto', ''], 'na-fila': ['na fila para gravar', 'andando'],
  gravando: ['gravando no app…', 'andando'], revisando: ['revisando a gravação…', 'andando'], montando: ['montando no OpenScreen…', 'andando'],
  pronto: ['pronto', 'pronto'], erro: ['deu erro', 'erro'], fora: ['sem passo a passo', 'fora'], parado: ['interrompido', 'fora'],
};
const editando = new Set(); let ultimo = null, armado = null;

// Remover no meio (roteiro sendo escrito, gravando, montando): para o que está rodando e apaga o passo a passo.
// Dois cliques, porque não tem volta: o primeiro arma por 4 s.
function botaoRemover(p) {
  return el('button', { class: `remover${armado === p.id ? ' armado' : ''}`, title: 'Para o que está rodando e apaga este passo a passo', onclick: async () => {
    if (armado !== p.id) { armado = p.id; setTimeout(() => { if (armado === p.id) { armado = null; atualiza(); } }, 4000); return atualiza(); }
    armado = null; await api('DELETE', `/api/projeto/${p.id}`).catch(alerta); atualiza();
  } }, armado === p.id ? 'Confirmar remover?' : 'Remover');
}

function situacao(e) {
  const s = $('#situacao'); s.textContent = '';
  const selo = (txt, cls) => el('span', { class: `selo ${cls || ''}` }, txt);
  s.append(...[
    selo(`${e.app} ${e.versaoDoApp || '(não instalado)'}`, e.versaoDoApp ? 'ok' : 'erro'),
    selo(e.controle === 'ligado' ? 'controle remoto ligado' : e.controle, e.controle === 'ligado' ? 'ok' : 'erro'),
    selo(e.openscreen.instalado ? `OpenScreen ${e.openscreen.versao}` : 'OpenScreen não instalado', e.openscreen.ok ? 'ok' : 'erro'),
    selo(e.vigia.minutos ? `vigia a cada ${e.vigia.minutos} min · ${e.vigia.estado}` : 'vigia desligado', e.vigia.erro ? 'erro' : 'espera'),
    e.vigia.erro ? selo(e.vigia.erro, 'erro') : null,
    el('button', { onclick: async ev => { ev.target.disabled = true; await api('POST', '/api/lancamentos/verificar').catch(x => alerta(x)); setTimeout(atualiza, 1500); } }, 'Olhar lançamentos agora'),
  ].filter(Boolean));   // append(null) escreveria "null" na tela
}

function tabelaPassos(rt) {
  const fmt = a => Object.entries(a).map(([k, v]) => `${k} ${typeof v === 'object' ? (v.texto || v.seletor || `#${v.n}`) : v}`).join('');
  return el('div', { class: 'tabela' }, el('table', { class: 'passos' },
    rt.preparo?.length ? el('tr', {}, el('td', { class: 'n' }, '·'), el('td', {}, el('em', {}, 'antes de gravar')), el('td', { class: 'acoes' }, rt.preparo.map(fmt).join(' → '))) : null,
    rt.passos.map((p, i) => el('tr', {}, el('td', { class: 'n' }, i + 1), el('td', {}, p.legenda), el('td', { class: 'acoes' }, p.acoes.map(fmt).join(' → '))))));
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

function cartao(p, e) {
  const [rot, cls] = ETAPAS[p.etapa] || [p.etapa, ''];
  const andando = cls === 'andando';
  const c = el('article', { class: 'cartao', id: `p-${p.id}` },
    el('div', { class: 'topo' }, el('h3', {}, p.roteiro?.titulo || p.titulo), el('span', { class: 'lado' }, el('span', { class: `etapa ${cls}` }, rot), andando ? el('button', { class: 'pequeno', title: 'Para o que está rodando e deixa este passo a passo aqui, para continuar depois', onclick: () => api('POST', `/api/projeto/${p.id}/parar`).then(atualiza, alerta) }, 'Interromper') : null, andando ? botaoRemover(p) : null)),
    el('div', { class: 'meta' }, p.origem === 'lancamento' ? `Novidade do ${p.release}` : 'Pedido seu', ` · ${e.destinos[p.destino] || p.destino} · ${new Date(p.criado).toLocaleString('pt-BR')}`),
    p.origem === 'lancamento' && p.texto ? el('div', { class: 'novidade' }, `${p.titulo}\n${p.texto}`) : p.pedido ? el('div', { class: 'novidade' }, p.pedido) : null,
    p.etapa === 'fora' ? el('p', { class: 'meta' }, p.motivo) : null,
    p.erro ? el('p', { class: 'erro-txt' }, p.erro) : null,
    p.roteiro ? tabelaPassos(p.roteiro) : null,
    p.avisos?.length ? el('ul', { class: 'avisos' }, p.avisos.map(a => el('li', {}, a))) : null,
  );
  if (editando.has(p.id)) {
    const ta = el('textarea', { class: 'json' }); ta.value = JSON.stringify(p.roteiro, null, 2);
    c.append(ta, el('div', { class: 'linha' },
      el('button', { class: 'principal', onclick: async () => { try { await api('PUT', `/api/projeto/${p.id}/roteiro`, { roteiro: JSON.parse(ta.value) }); editando.delete(p.id); atualiza(); } catch (x) { alerta(x); } } }, 'Salvar roteiro'),
      el('button', { onclick: () => { editando.delete(p.id); atualiza(); } }, 'Cancelar')));
  } else {
    c.append(el('div', { class: 'linha' },
      p.roteiro && !andando ? el('button', { class: 'principal', onclick: () => api('POST', `/api/projeto/${p.id}/gravar`).then(atualiza, alerta) }, p.video ? 'Gravar de novo' : 'Gravar') : null,
      p.roteiro && !andando ? el('button', { onclick: () => { editando.add(p.id); atualiza(); } }, 'Editar roteiro') : null,
      !andando ? el('button', { onclick: () => api('POST', `/api/projeto/${p.id}/roteiro`).then(atualiza, alerta) }, p.roteiro || p.etapa === 'fora' ? 'Refazer roteiro' : 'Escrever roteiro') : null,
      !andando ? el('button', { onclick: async () => { await api('DELETE', `/api/projeto/${p.id}`).catch(alerta); atualiza(); } }, 'Apagar') : null));
  }
  if (andando && p.etapa !== 'na-fila' && p.etapa !== 'roteiro') c.append(el('p', { class: 'meta' }, 'O app meu-bot está mexendo sozinho: não use a janela dele até acabar.'));
  if (andando) { const b = andamento(p, false); if (b) c.append(b); }
  if (p.log?.length && (andando || p.etapa === 'erro')) c.append(el('div', { class: 'log' }, p.log.join('\n')));
  if (p.video) {
    const v = `/projetos/${p.id}/final.mp4?v=${encodeURIComponent(p.atualizado)}`;
    c.append(el('div', { class: 'video' },
      el('video', { src: v, controls: true, preload: 'metadata', playsinline: true }),
      p.folha ? el('img', { src: `/projetos/${p.id}/folha.jpg?v=${encodeURIComponent(p.atualizado)}`, alt: 'Folha com 24 quadros do vídeo' }) : null),
      p.conferencia ? el('p', { class: 'meta' }, `${p.conferencia.segundos} s · ${p.conferencia.largura}×${p.conferencia.altura} · ${p.conferencia.mb} MB`) : null,
      p.entregue ? el('p', { class: 'caminho' }, `Entregue em ${p.entregue}`) : null);
  }
  return c;
}

function alerta(x) { const s = $('#situacao'); s.prepend(el('span', { class: 'selo erro' }, x.message || String(x))); }

async function atualiza() {
  let e; try { e = await api('GET', '/api/estado'); } catch (x) { return alerta(x); }
  situacao(e);
  const sel = $('#destino'); if (!sel.options.length) for (const [k, r] of Object.entries(e.destinos)) sel.append(el('option', { value: k, selected: k === e.destino }, r));
  const chave = JSON.stringify(e.projetos.map(p => [p.id, p.atualizado])) + [...editando].join() + (armado || '');
  if (chave === ultimo) return; ultimo = chave;
  const lista = $('#lista'); lista.textContent = '';
  if (!e.projetos.length) lista.append(el('p', { class: 'vazio' }, 'Nenhum passo a passo ainda. O vigia cria um para cada novidade do próximo lançamento do meu-bot-staging; ou peça um acima.'));
  for (const p of e.projetos) lista.append(cartao(p, e));
}

$('#form-novo').addEventListener('submit', async ev => {
  ev.preventDefault();
  try { await api('POST', '/api/projeto/novo', { pedido: $('#pedido').value, destino: $('#destino').value }); $('#pedido').value = ''; atualiza(); } catch (x) { alerta(x); }
});
atualiza(); setInterval(atualiza, 2000);
