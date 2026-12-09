// Estúdio de folhas: o pedido de uma folha nova (frase, motor, formato, número de quadros) e a lista das folhas, cada
// uma com o andamento, a imagem pronta, o que se vê em cada quadro e o pedido de ajuste.
const $ = s => document.querySelector(s);
const el = (tag, attrs = {}, ...filhos) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(attrs)) { if (k === 'class') e.className = v; else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (v !== null && v !== undefined && v !== false) e.setAttribute(k, v === true ? '' : v); } for (const f of filhos.flat()) if (f !== null && f !== undefined && f !== false) e.append(f.nodeType ? f : String(f)); return e; };
async function api(metodo, rota, corpo) {
  const r = await fetch(rota, { method: metodo, headers: corpo ? { 'content-type': 'application/json' } : {}, body: corpo ? JSON.stringify(corpo) : undefined });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.erro || `HTTP ${r.status}`);
  return j;
}

const ETAPAS = {
  'na-fila': ['na fila', 'andando'], preparando: ['baixando as bibliotecas do motor…', 'andando'], criando: ['o agente está criando a cena…', 'andando'],
  conferindo: ['fotografando e conferindo os quadros…', 'andando'], montando: ['montando a folha…', 'andando'],
  pronto: ['pronta', 'pronto'], erro: ['deu erro', 'erro'], parado: ['interrompida', 'fora'],
};
let ultimo = null, armado = null, motor = null, montado = false;
const rascunhos = new Map();   // id → texto do ajuste que a pessoa está escrevendo (a lista é redesenhada a cada mudança)

// o aviso de erro fica 8 s na faixa de situação (ela é redesenhada a cada 2 s)
let aviso = null;
function alerta(x) { aviso = { texto: x.message || String(x), ate: Date.now() + 8000, cls: 'erro' }; mostraAviso(); }
function avisa(t) { aviso = { texto: t, ate: Date.now() + 12000, cls: 'ok' }; mostraAviso(); }
function mostraAviso() { const s = $('#situacao'); s.querySelector('.selo.alerta')?.remove(); if (aviso && Date.now() < aviso.ate) s.prepend(el('span', { class: `selo ${aviso.cls} alerta` }, aviso.texto)); }

// Salvar numa pasta: o Estúdio abre a janela de escolher pasta do sistema e copia a folha para lá.
async function salvarEm(p, botao) {
  botao.disabled = true;
  try { const r = await api('POST', `/api/projeto/${p.id}/salvar`); if (r.salvo) avisa(`Salva em ${r.salvo}`); }
  catch (x) { alerta(x); } finally { botao.disabled = false; }
}

function situacao(e) {
  const s = $('#situacao'); s.textContent = '';
  const selo = (txt, ok) => el('span', { class: `selo ${ok ? 'ok' : 'erro'}` }, txt);
  s.append(
    selo(e.claude ? 'Claude Code' : 'falta o Claude Code (comando claude)', e.claude),
    selo(e.chrome ? 'Chrome' : 'falta o Google Chrome', e.chrome),
    selo(e.ffmpeg ? 'ffmpeg' : 'falta o ffmpeg', e.ffmpeg),
    ...Object.values(e.fontes).map(f => el('span', { class: `selo ${f.instalado ? 'ok' : 'espera'}`, title: `licença ${f.licenca}` }, f.instalado ? `${f.rotulo} ${f.versao}` : `${f.rotulo} ${f.versao}: baixa no primeiro uso`)),
  );
  mostraAviso();
}

function formulario(e) {
  if (montado) { for (const b of document.querySelectorAll('.motor')) b.setAttribute('aria-checked', String(b.dataset.motor === motor)); return; }
  montado = true; motor = e.motores[e.padroes.motor] ? e.padroes.motor : Object.keys(e.motores)[0];
  const caixa = $('#motores');
  for (const [k, m] of Object.entries(e.motores)) caixa.append(el('button', { type: 'button', class: 'motor', role: 'radio', 'data-motor': k, 'aria-checked': String(k === motor), onclick: () => { motor = k; formulario(e); } }, el('strong', {}, m.rotulo), el('span', {}, m.frase)));
  const sel = $('#formato'); for (const [k, r] of Object.entries(e.formatos)) sel.append(el('option', { value: k, selected: k === e.padroes.formato }, r));
  const q = $('#quadros'); q.min = e.quadros.min; q.max = e.quadros.max; q.value = e.padroes.quadros || e.quadros.padrao;
}

// Remover no meio para o que está rodando e apaga a folha. Dois cliques, porque não tem volta: o primeiro arma por 4 s.
function botaoRemover(p, rotulo = 'Remover') {
  return el('button', { class: `remover${armado === p.id ? ' armado' : ''}`, title: 'Apaga esta folha e a cena dela (a cópia na pasta de entregas fica)', onclick: async () => {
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

function cartao(p, e) {
  const [rot, cls] = ETAPAS[p.etapa] || [p.etapa, ''], andando = cls === 'andando', m = e.motores[p.motor];
  const pedir = (acao, corpo) => api('POST', `/api/projeto/${p.id}/${acao}`, corpo).then(atualiza, alerta);
  const c = el('article', { class: 'cartao', id: `p-${p.id}` },
    el('div', { class: 'topo' }, el('h3', {}, p.titulo || p.pedido.slice(0, 60)), el('span', { class: 'lado' }, el('span', { class: `etapa ${cls}` }, rot),
      andando ? el('button', { class: 'pequeno', title: 'Para o que está rodando e deixa a folha aqui', onclick: () => pedir('parar') }, 'Interromper') : null, botaoRemover(p))),
    el('div', { class: 'meta' }, `${m?.rotulo || p.motor} · ${e.formatos[p.formato] || p.formato} · ${p.quadros} quadros · ${new Date(p.criado).toLocaleString('pt-BR')}`),
    el('div', { class: 'novidade' }, p.pedido),
    p.resumo ? el('p', {}, p.resumo) : null,
    p.erro ? el('p', { class: 'erro-txt' }, p.erro) : null,
    p.avisos?.length ? el('ul', { class: 'avisos' }, p.avisos.map(a => el('li', {}, a))) : null,
  );
  if (andando) { const b = andamento(p, false); if (b) c.append(b); }
  if (p.log?.length && (andando || p.etapa === 'erro')) c.append(el('div', { class: 'log' }, p.log.join('\n')));
  if (p.folha) {
    const v = `?v=${encodeURIComponent(p.atualizado)}`, folha = `/projetos/${p.id}/${p.folha}`;
    c.append(
      el('a', { class: 'folha', href: folha + v, target: '_blank', title: 'Abrir a folha em tamanho real' }, el('img', { src: folha + v, alt: `Folha com ${p.quadros} quadros: ${p.resumo || p.titulo || p.pedido}` })),
      // o que se vê em cada quadro; o número abre o quadro solto, em tamanho cheio
      el('ol', { class: 'quadros' }, Array.from({ length: p.quadros }, (_, i) => el('li', {},
        el('a', { class: 'tempo', href: `/projetos/${p.id}/quadros-v${p.versao}/quadro-${String(i + 1).padStart(2, '0')}.png${v}`, target: '_blank', title: 'Abrir este quadro em tamanho cheio' }, `quadro ${i + 1}`),
        el('span', {}, p.legendas?.[i] || '(o agente não descreveu este quadro)')))),
      el('div', { class: 'linha salvar' },
        el('a', { class: 'botao', href: `${folha}?baixar=1`, download: '', title: 'Baixa a folha para a pasta de downloads' }, 'Baixar a folha'),
        el('button', { title: 'Escolha a pasta e o Estúdio copia a folha para lá', onclick: ev => salvarEm(p, ev.currentTarget) }, 'Salvar em uma pasta…')),
      el('p', { class: 'meta' }, `${p.quadros} quadros em ${p.grade?.colunas || '?'} × ${p.grade?.linhas || '?'} · cada quadro em ${p.largura}×${p.altura} · ${p.mb} MB · versão ${p.versao}`),
      p.entregue ? el('p', { class: 'caminho' }, `Entregue em ${p.entregue}`) : null,
      p.versao > 1 ? el('p', { class: 'versoes' }, 'Versões anteriores:', Array.from({ length: p.versao - 1 }, (_, i) => el('a', { href: `/projetos/${p.id}/folha-v${i + 1}.jpg`, target: '_blank' }, `v${i + 1}`))) : null);
  }
  if (!andando) {
    if (p.temCena) {
      const campo = el('input', { type: 'text', placeholder: 'O que mudar? Ex.: o quadro 3 mais de perto e o último com o título em amarelo', value: rascunhos.get(p.id) || '', oninput: ev => rascunhos.set(p.id, ev.target.value) });
      const manda = () => { const t = campo.value.trim(); if (!t) return campo.focus(); rascunhos.delete(p.id); pedir('ajustar', { pedido: t }); };
      campo.addEventListener('keydown', ev => { if (ev.key === 'Enter') { ev.preventDefault(); manda(); } });
      c.append(el('div', { class: 'ajuste' }, campo, el('button', { class: 'principal', onclick: manda }, 'Pedir ajuste')));
    }
    c.append(el('div', { class: 'linha' }, el('button', { title: 'O agente escreve a cena de novo, do zero, para o mesmo pedido', onclick: () => pedir('refazer') }, 'Refazer do zero')));
  }
  return c;
}

async function atualiza() {
  let e; try { e = await api('GET', '/api/estado'); } catch (x) { return alerta(x); }
  situacao(e); formulario(e);
  // não redesenha a lista enquanto a pessoa escreve um ajuste
  const ativo = document.activeElement, ocupado = ativo?.closest?.('.ajuste') && ativo.value;
  const chave = JSON.stringify(e.projetos.map(p => [p.id, p.atualizado])) + (armado || '');
  if (chave === ultimo || (ocupado && ultimo !== null)) return; ultimo = chave;
  const lista = $('#lista'); lista.textContent = '';
  if (!e.projetos.length) lista.append(el('p', { class: 'vazio' }, 'Nenhuma folha ainda. Escreva acima o que a folha deve contar, escolha o motor e clique em Criar a folha.'));
  for (const p of e.projetos) lista.append(cartao(p, e));
}

$('#form-novo').addEventListener('submit', async ev => {
  ev.preventDefault();
  try { await api('POST', '/api/projeto/novo', { pedido: $('#pedido').value, motor, formato: $('#formato').value, quadros: Number($('#quadros').value) }); $('#pedido').value = ''; ultimo = null; atualiza(); } catch (x) { alerta(x); }
});
atualiza(); setInterval(atualiza, 2000);
