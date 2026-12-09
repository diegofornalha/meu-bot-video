// Estúdio generativo: o pedido de um vídeo novo (frase, motor, formato, duração) e a lista dos vídeos, cada um com o
// andamento, o vídeo pronto e o pedido de ajuste.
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
  conferindo: ['conferindo a cena…', 'andando'], renderizando: ['renderizando…', 'andando'],
  pronto: ['pronto', 'pronto'], erro: ['deu erro', 'erro'], parado: ['interrompido', 'fora'],
};
let ultimo = null, armado = null, motor = null, montado = false;
const rascunhos = new Map();   // id → texto do ajuste que a pessoa está escrevendo (a lista é redesenhada a cada mudança)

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
  const d = $('#duracao'); d.min = e.duracao.min; d.max = e.duracao.max; d.value = e.padroes.duracao || e.duracao.padrao;
}

// Remover no meio para o que está rodando e apaga o vídeo. Dois cliques, porque não tem volta: o primeiro arma por 4 s.
function botaoRemover(p, rotulo = 'Remover') {
  return el('button', { class: `remover${armado === p.id ? ' armado' : ''}`, title: 'Apaga este vídeo e a cena dele (a cópia na pasta de entregas fica)', onclick: async () => {
    if (armado !== p.id) { armado = p.id; setTimeout(() => { if (armado === p.id) { armado = null; ultimo = null; atualiza(); } }, 4000); ultimo = null; return atualiza(); }
    armado = null; await api('DELETE', `/api/projeto/${p.id}`).catch(alerta); atualiza();
  } }, armado === p.id ? 'Confirmar?' : rotulo);
}

const seg = s => `${Number(s).toFixed(Number.isInteger(Number(s)) ? 0 : 1)} s`;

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
      andando ? el('button', { class: 'pequeno', title: 'Para o que está rodando e deixa o vídeo aqui', onclick: () => pedir('parar') }, 'Interromper') : null, botaoRemover(p))),
    el('div', { class: 'meta' }, `${m?.rotulo || p.motor} · ${e.formatos[p.formato] || p.formato} · ${p.duracao} s · ${new Date(p.criado).toLocaleString('pt-BR')}`),
    el('div', { class: 'novidade' }, p.pedido),
    p.resumo ? el('p', {}, p.resumo) : null,
    p.cenas?.length ? el('ul', { class: 'cenas' }, p.cenas.map(x => el('li', {}, el('span', { class: 'tempo' }, `${seg(x.de)} – ${seg(x.ate)}`), el('span', {}, x.o_que)))) : null,
    p.erro ? el('p', { class: 'erro-txt' }, p.erro) : null,
    p.avisos?.length ? el('ul', { class: 'avisos' }, p.avisos.map(a => el('li', {}, a))) : null,
  );
  if (andando) { const b = andamento(p, p.etapa === 'renderizando'); if (b) c.append(b); }
  if (p.log?.length && (andando || p.etapa === 'erro')) c.append(el('div', { class: 'log' }, p.log.join('\n')));
  if (p.video) {
    const v = `/projetos/${p.id}/${p.video}?v=${encodeURIComponent(p.atualizado)}`, deitado = p.largura > p.altura;
    c.append(el('div', { class: 'video' },
      el('video', { src: v, class: deitado ? 'deitado' : '', controls: true, preload: 'metadata', playsinline: true }),
      p.folha ? el('img', { src: `/projetos/${p.id}/folha.jpg?v=${encodeURIComponent(p.atualizado)}`, alt: 'Folha com 12 quadros do vídeo' }) : null),
      el('div', { class: 'linha salvar' },
        el('a', { class: 'botao', href: `/projetos/${p.id}/${p.video}?baixar=1`, download: '', title: 'Baixa o vídeo para a pasta de downloads' }, 'Baixar vídeo'),
        el('button', { title: 'Escolha a pasta e o Estúdio copia o vídeo para lá', onclick: ev => salvarEm(p, 'video', ev.currentTarget) }, 'Salvar vídeo em uma pasta…'),
        p.folha ? el('a', { class: 'botao', href: `/projetos/${p.id}/folha.jpg?baixar=1`, download: '', title: 'Baixa a imagem com os quadros do vídeo' }, 'Baixar imagem') : null,
        p.folha ? el('button', { title: 'Escolha a pasta e o Estúdio copia a imagem dos quadros para lá', onclick: ev => salvarEm(p, 'folha', ev.currentTarget) }, 'Salvar imagem em uma pasta…') : null),
      p.conferencia ? el('p', { class: 'meta' }, `${p.conferencia.segundos} s · ${p.conferencia.largura}×${p.conferencia.altura} · ${p.conferencia.mb} MB · versão ${p.versao}`) : null,
      p.entregue ? el('p', { class: 'caminho' }, `Entregue em ${p.entregue}`) : null,
      p.versao > 1 ? el('p', { class: 'versoes' }, 'Versões anteriores:', Array.from({ length: p.versao - 1 }, (_, i) => el('a', { href: `/projetos/${p.id}/v${i + 1}.mp4`, target: '_blank' }, `v${i + 1}`))) : null);
  }
  if (!andando) {
    if (p.temCena) {
      const campo = el('input', { type: 'text', placeholder: 'O que mudar? Ex.: câmera mais perto no começo e o título em amarelo', value: rascunhos.get(p.id) || '', oninput: ev => rascunhos.set(p.id, ev.target.value) });
      const manda = () => { const t = campo.value.trim(); if (!t) return campo.focus(); rascunhos.delete(p.id); pedir('ajustar', { pedido: t }); };
      campo.addEventListener('keydown', ev => { if (ev.key === 'Enter') { ev.preventDefault(); manda(); } });
      c.append(el('div', { class: 'ajuste' }, campo, el('button', { class: 'principal', onclick: manda }, 'Pedir ajuste')));
    }
    c.append(el('div', { class: 'linha' },
      el('button', { title: 'O agente escreve a cena de novo, do zero, para o mesmo pedido', onclick: () => pedir('refazer') }, 'Refazer do zero'),
      p.temCena ? el('button', { title: 'Renderiza de novo a cena que já existe, sem chamar o agente', onclick: () => pedir('renderizar') }, 'Renderizar de novo') : null));
  }
  return c;
}

async function atualiza() {
  let e; try { e = await api('GET', '/api/estado'); } catch (x) { return alerta(x); }
  situacao(e); formulario(e);
  // não redesenha a lista enquanto a pessoa escreve um ajuste ou assiste a um vídeo
  const ativo = document.activeElement, ocupado = (ativo?.closest?.('.ajuste') && ativo.value) || [...document.querySelectorAll('#lista video')].some(v => !v.paused && !v.ended);
  const chave = JSON.stringify(e.projetos.map(p => [p.id, p.atualizado])) + (armado || '');
  if (chave === ultimo || (ocupado && ultimo !== null)) return; ultimo = chave;
  const lista = $('#lista'); lista.textContent = '';
  if (!e.projetos.length) lista.append(el('p', { class: 'vazio' }, 'Nenhum vídeo ainda. Escreva acima o que o vídeo deve mostrar, escolha o motor e clique em Criar o vídeo.'));
  for (const p of e.projetos) lista.append(cartao(p, e));
}

$('#form-novo').addEventListener('submit', async ev => {
  ev.preventDefault();
  try { await api('POST', '/api/projeto/novo', { pedido: $('#pedido').value, motor, formato: $('#formato').value, duracao: Number($('#duracao').value) }); $('#pedido').value = ''; ultimo = null; atualiza(); } catch (x) { alerta(x); }
});
atualiza(); setInterval(atualiza, 2000);
