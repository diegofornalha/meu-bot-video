// Estúdio de cinema: o pedido de um plano novo (frase, formato, duração) e a lista dos planos. Cada plano passa por
// duas paradas em que a pessoa decide: a ficha do plano (antes da construção) e o quadro de teste (antes do render).
const $ = s => document.querySelector(s);
const el = (tag, attrs = {}, ...filhos) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(attrs)) { if (k === 'class') e.className = v; else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (v !== null && v !== undefined && v !== false) e.setAttribute(k, v === true ? '' : v); } for (const f of filhos.flat()) if (f !== null && f !== undefined && f !== false) e.append(f.nodeType ? f : String(f)); return e; };
async function api(metodo, rota, corpo) {
  const r = await fetch(rota, { method: metodo, headers: corpo ? { 'content-type': 'application/json' } : {}, body: corpo ? JSON.stringify(corpo) : undefined });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.erro || `HTTP ${r.status}`);
  return j;
}

// etapa → [rótulo, classe, passo do caminho]
const ETAPAS = {
  'na-fila': ['na fila', 'andando', null], 'ficha-criando': ['o agente está escrevendo a ficha…', 'andando', 1], ficha: ['esperando você: confira a ficha', 'voce', 1],
  criando: ['o agente está construindo a cena…', 'andando', 2], conferindo: ['conferindo a cena…', 'andando', 2], testando: ['tirando o quadro de teste…', 'andando', 3],
  teste: ['esperando você: aprove o quadro de teste', 'voce', 3], renderizando: ['renderizando…', 'andando', 4],
  pronto: ['pronto', 'pronto', 5], erro: ['deu erro', 'erro', null], parado: ['interrompido', 'fora', null],
};
const PASSOS = ['Pedido', 'Ficha do plano', 'Construção', 'Quadro de teste', 'Render', 'Entrega'];
const PASSO_DA_TAREFA = { ficha: 1, construir: 2, ajuste: 2, teste: 3, render: 4 };
let ultimo = null, armado = null, montado = false;
const rascunhos = new Map();   // id → texto do ajuste que a pessoa está escrevendo (a lista é redesenhada a cada mudança)
const fichas = new Map();      // id → a ficha que a pessoa está editando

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
  const selo = (txt, ok) => el('span', { class: `selo ${ok ? 'ok' : 'erro'}` }, txt);
  const b = e.blender;
  s.append(
    selo(e.claude ? 'Claude Code' : 'falta o Claude Code (comando claude)', e.claude),
    selo(!b.tem ? 'falta o Blender (4.2 ou mais novo)' : b.serve ? `Blender ${b.versao}` : `Blender ${b.versao || '?'}: precisa do 4.2 ou mais novo`, b.tem && b.serve),
    selo(e.ffmpeg ? 'ffmpeg' : 'falta o ffmpeg', e.ffmpeg),
    el('span', { class: 'selo', title: 'Se o clipe for levar mais que isto, o Estúdio baixa a qualidade antes de pedir o seu OK. Muda nas opções do módulo.' }, `teto de render: ${e.teto} min`),
  );
  mostraAviso();
}

function formulario(e) {
  if (montado) return; montado = true;
  $('#receitas').textContent = `O agente escolhe a receita mais próxima do pedido: ${Object.values(e.receitas).map(r => r.rotulo.toLowerCase()).join(', ')}.`;
  const sel = $('#formato'); for (const [k, r] of Object.entries(e.formatos)) sel.append(el('option', { value: k, selected: k === e.padroes.formato }, r));
  const d = $('#duracao'); d.min = e.duracao.min; d.max = e.duracao.max; d.value = e.padroes.duracao || e.duracao.padrao;
}

// Remover no meio para o que está rodando e apaga o plano. Dois cliques, porque não tem volta: o primeiro arma por 4 s.
function botaoRemover(p, rotulo = 'Remover') {
  return el('button', { class: `remover${armado === p.id ? ' armado' : ''}`, title: 'Apaga este plano e a cena dele (a cópia na pasta de entregas fica)', onclick: async () => {
    if (armado !== p.id) { armado = p.id; setTimeout(() => { if (armado === p.id) { armado = null; ultimo = null; atualiza(); } }, 4000); ultimo = null; return atualiza(); }
    armado = null; await api('DELETE', `/api/projeto/${p.id}`).catch(alerta); atualiza();
  } }, armado === p.id ? 'Confirmar?' : rotulo);
}

const seg = s => `${Number(s).toFixed(Number.isInteger(Number(s)) ? 0 : 1)} s`;
const minutos = m => m < 1 ? 'menos de 1 minuto' : m < 1.5 ? 'cerca de 1 minuto' : `cerca de ${Math.round(m)} minutos`;

/** O caminho do plano, com o passo de agora em destaque. */
function caminho(p, cls, passo) {
  const agora = passo ?? PASSO_DA_TAREFA[p.fazendo] ?? 0;
  return el('ol', { class: 'passos-do-plano' }, PASSOS.map((n, i) => el('li', { class: p.etapa === 'pronto' || i < agora ? 'feito' : i === agora ? (cls === 'voce' ? 'voce' : 'agora') : '' }, n)));
}

/** A ficha do plano, editável: a pessoa confirma antes de o agente construir. */
function cartaoFicha(p, e, pedir) {
  const f = fichas.get(p.id) || { ...p.ficha, textos: (p.ficha.textos || []).join('\n') };
  const guarda = () => fichas.set(p.id, f);
  const campo = (k, rotulo, linhas = 2) => el('label', {}, rotulo, el('textarea', { rows: linhas, oninput: ev => { f[k] = ev.target.value; guarda(); } }, f[k] || ''));
  const dica = el('input', { type: 'text', placeholder: 'Opcional: o que a outra ficha deve ter de diferente', value: rascunhos.get(p.id) || '', oninput: ev => rascunhos.set(p.id, ev.target.value) });
  return el('div', { class: 'ficha' },
    el('h4', {}, 'Ficha do plano'),
    el('p', { class: 'meta' }, `Receita: ${e.receitas[p.ficha.receita]?.rotulo || p.ficha.receita}. Mude o que quiser; o agente constrói exatamente o que estiver escrito aqui.`),
    p.ficha.precisa ? el('p', { class: 'nota' }, `Falta você dizer: ${p.ficha.precisa}`) : null,
    p.ficha.faltou ? el('p', { class: 'nota' }, `A receita não dá: ${p.ficha.faltou}`) : null,
    el('label', {}, 'Título', el('input', { type: 'text', value: f.titulo || '', oninput: ev => { f.titulo = ev.target.value; guarda(); } })),
    Object.entries(e.rotulosDaFicha).map(([k, r]) => campo(k, r, k === 'animacao' || k === 'desenho' ? 3 : 2)),
    campo('textos', 'Textos na tela (um por linha; vazio = o plano não tem texto)', 2),
    el('div', { class: 'linha' },
      el('button', { class: 'principal', title: 'O agente constrói a cena no Blender a partir desta ficha', onclick: () => { const ficha = { ...f, textos: String(f.textos || '').split('\n') }; fichas.delete(p.id); rascunhos.delete(p.id); pedir('ficha', { ficha }); } }, 'Confirmar a ficha e construir')),
    el('div', { class: 'ajuste' }, dica, el('button', { title: 'O agente escreve outra ficha para o mesmo pedido', onclick: () => { const d = dica.value.trim(); fichas.delete(p.id); rascunhos.delete(p.id); pedir('outra-ficha', { dica: d }); } }, 'Pedir outra ficha')));
}
const fichaLida = (p, e) => el('details', { class: 'ficha-lida-caixa' }, el('summary', {}, `Ficha do plano (${e.receitas[p.ficha.receita]?.rotulo || p.ficha.receita})`),
  el('ul', { class: 'ficha-lida' }, Object.entries(e.rotulosDaFicha).filter(([k]) => p.ficha[k]).map(([k, r]) => el('li', {}, el('b', {}, `${r}: `), p.ficha[k])),
    el('li', {}, el('b', {}, 'Textos na tela: '), p.ficha.textos?.length ? p.ficha.textos.join(' · ') : 'nenhum')));

/** O campo de pedir ajuste (no quadro de teste e no clipe pronto). */
function campoAjuste(p, pedir, exemplo) {
  const campo = el('input', { type: 'text', placeholder: `O que mudar? Ex.: ${exemplo}`, value: rascunhos.get(p.id) || '', oninput: ev => rascunhos.set(p.id, ev.target.value) });
  const manda = () => { const t = campo.value.trim(); if (!t) return campo.focus(); rascunhos.delete(p.id); pedir('ajustar', { pedido: t }); };
  campo.addEventListener('keydown', ev => { if (ev.key === 'Enter') { ev.preventDefault(); manda(); } });
  return el('div', { class: 'ajuste' }, campo, el('button', { onclick: manda }, 'Pedir ajuste'));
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
  const [rot, cls, passo] = ETAPAS[p.etapa] || [p.etapa, '', null], andando = cls === 'andando';
  const pedir = (acao, corpo) => api('POST', `/api/projeto/${p.id}/${acao}`, corpo).then(() => { ultimo = null; atualiza(); }, alerta);
  const c = el('article', { class: 'cartao', id: `p-${p.id}` },
    el('div', { class: 'topo' }, el('h3', {}, p.titulo || p.pedido.slice(0, 60)), el('span', { class: 'lado' }, el('span', { class: `etapa ${cls === 'voce' ? 'andando' : cls}` }, rot),
      andando ? el('button', { class: 'pequeno', title: p.etapa === 'renderizando' ? 'Para o render; os quadros já feitos ficam guardados' : 'Para o que está rodando e deixa o plano aqui', onclick: () => pedir('parar') }, 'Interromper') : null, botaoRemover(p))),
    el('div', { class: 'meta' }, `${e.formatos[p.formato] || p.formato} · ${p.duracao} s · ${new Date(p.criado).toLocaleString('pt-BR')}`),
    caminho(p, cls, passo),
    el('div', { class: 'novidade' }, p.pedido),
    p.ficha && p.etapa !== 'ficha' ? fichaLida(p, e) : null,
    p.resumo ? el('p', {}, p.resumo) : null,
    p.cenas?.length ? el('ul', { class: 'cenas' }, p.cenas.map(x => el('li', {}, el('span', { class: 'tempo' }, `${seg(x.de)} – ${seg(x.ate)}`), el('span', {}, x.o_que)))) : null,
    p.erro ? el('p', { class: 'erro-txt' }, p.erro) : null,
    p.avisos?.length ? el('ul', { class: 'avisos' }, p.avisos.map(a => el('li', {}, a))) : null,
  );
  if (andando) { const b = andamento(p, p.etapa === 'renderizando'); if (b) c.append(b); }
  if (p.log?.length && (andando || p.etapa === 'erro')) c.append(el('div', { class: 'log' }, p.log.join('\n')));
  if (p.etapa === 'ficha' && p.ficha) c.append(cartaoFicha(p, e, pedir));
  if (p.etapa === 'teste' && p.teste) {
    const t = p.teste;
    c.append(el('div', { class: 'teste' },
      el('h4', {}, p.aprovado ? 'Quadro de teste (aprovado; o render foi interrompido)' : 'Quadro de teste'),
      el('p', { class: 'meta' }, `É o quadro dos ${seg(t.instante)}, na qualidade do clipe. O render do clipe inteiro deve levar ${minutos(t.minutos)}.`),
      t.reduziu ? el('p', { class: 'nota' }, `Para caber no teto de ${t.teto} minutos, a qualidade foi reduzida (${t.amostras} amostras): o quadro abaixo já mostra como fica.${t.cabe ? '' : ' Mesmo assim o render passa do teto.'}`) : null,
      t.problemas?.length ? el('ul', { class: 'avisos' }, t.problemas.map(a => el('li', {}, a))) : null,
      el('a', { href: `/projetos/${p.id}/${t.arquivo}`, target: '_blank', title: 'Abrir em tamanho real' }, el('img', { src: `/projetos/${p.id}/${t.arquivo}?v=${encodeURIComponent(p.atualizado)}`, alt: 'Quadro de teste do plano' })),
      el('div', { class: 'linha' }, el('button', { class: 'principal', onclick: () => pedir('aprovar') }, p.aprovado ? 'Continuar o render' : 'Aprovar e renderizar o clipe')),
      campoAjuste(p, pedir, 'câmera mais perto e a peça final em vermelho')));
  }
  if (p.video) {
    const v = `/projetos/${p.id}/${p.video}?v=${encodeURIComponent(p.atualizado)}`, deitado = p.largura >= p.altura;
    c.append(el('div', { class: 'video' },
      el('video', { src: v, class: deitado ? 'deitado' : '', controls: true, loop: true, preload: 'metadata', playsinline: true }),
      p.folha ? el('img', { src: `/projetos/${p.id}/folha.jpg?v=${encodeURIComponent(p.atualizado)}`, alt: 'Folha com 8 quadros do clipe' }) : null),
      el('div', { class: 'linha salvar' },
        el('a', { class: 'botao', href: `/projetos/${p.id}/${p.video}?baixar=1`, download: '', title: 'Baixa o clipe para a pasta de downloads' }, 'Baixar vídeo'),
        el('button', { title: 'Escolha a pasta e o Estúdio copia o clipe para lá', onclick: ev => salvarEm(p, 'video', ev.currentTarget) }, 'Salvar vídeo em uma pasta…'),
        p.folha ? el('a', { class: 'botao', href: `/projetos/${p.id}/folha.jpg?baixar=1`, download: '', title: 'Baixa a imagem com os quadros do clipe' }, 'Baixar imagem') : null,
        p.folha ? el('button', { title: 'Escolha a pasta e o Estúdio copia a imagem dos quadros para lá', onclick: ev => salvarEm(p, 'folha', ev.currentTarget) }, 'Salvar imagem em uma pasta…') : null),
      p.conferencia ? el('p', { class: 'meta' }, `${p.conferencia.segundos} s · ${p.conferencia.largura}×${p.conferencia.altura} · ${p.conferencia.mb} MB · versão ${p.versao}${p.renderSegundos ? ` · render em ${minutos(p.renderSegundos / 60).replace('cerca de ', '')}` : ''}`) : null,
      p.entregue ? el('p', { class: 'caminho' }, `Entregue em ${p.entregue}`) : null,
      p.versao > 1 ? el('p', { class: 'versoes' }, 'Versões anteriores:', Array.from({ length: p.versao - 1 }, (_, i) => el('a', { href: `/projetos/${p.id}/v${i + 1}.mp4`, target: '_blank' }, `v${i + 1}`))) : null);
  }
  if (!andando) {
    if (p.etapa === 'pronto' && p.temCena) c.append(campoAjuste(p, pedir, 'movimento mais lento e a câmera mais alta'));
    c.append(el('div', { class: 'linha' },
      p.etapa === 'erro' || p.etapa === 'parado' ? el('button', { class: 'principal', title: 'Segue de onde parou, com o que já está feito', onclick: () => pedir('continuar') }, 'Continuar') : null,
      p.etapa !== 'ficha' ? el('button', { title: 'O agente escreve outra ficha para o mesmo pedido e o plano recomeça dela', onclick: () => pedir('refazer') }, 'Recomeçar da ficha') : null));
  }
  return c;
}

async function atualiza() {
  let e; try { e = await api('GET', '/api/estado'); } catch (x) { return alerta(x); }
  situacao(e); formulario(e);
  // não redesenha a lista enquanto a pessoa escreve (ficha ou ajuste) ou assiste a um vídeo
  const ativo = document.activeElement, ocupado = (ativo?.closest?.('.ajuste') && ativo.value) || !!ativo?.closest?.('.ficha') || [...document.querySelectorAll('#lista video')].some(v => !v.paused && !v.ended);
  const chave = JSON.stringify(e.projetos.map(p => [p.id, p.atualizado])) + (armado || '');
  if (chave === ultimo || (ocupado && ultimo !== null)) return; ultimo = chave;
  const lista = $('#lista'); lista.textContent = '';
  if (!e.projetos.length) lista.append(el('p', { class: 'vazio' }, 'Nenhum plano ainda. Escreva acima o que o plano deve mostrar e clique em Escrever a ficha do plano.'));
  for (const p of e.projetos) lista.append(cartao(p, e));
}

$('#form-novo').addEventListener('submit', async ev => {
  ev.preventDefault();
  try { await api('POST', '/api/projeto/novo', { pedido: $('#pedido').value, formato: $('#formato').value, duracao: Number($('#duracao').value) }); $('#pedido').value = ''; ultimo = null; atualiza(); } catch (x) { alerta(x); }
});
atualiza(); setInterval(atualiza, 2000);
