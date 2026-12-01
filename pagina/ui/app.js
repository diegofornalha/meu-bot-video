// Estúdio do meu-bot-video. Mesmo jeito do meu-bot: você escreve uma frase, o agente faz o trabalho, e nada segue sem o seu OK.
const $ = s => document.querySelector(s);
const ETAPAS = [
  ['Estilo', ''], ['Estrutura', ''], ['Ideia e história', ''], ['Roteiro', ''], ['Render', ''], ['Verificação', ''], ['Entrega', ''],
];
const api = async (url, opt = {}) => {
  const r = await fetch(url, { ...opt, headers: { 'content-type': 'application/json' }, body: opt.body && JSON.stringify(opt.body) });
  const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.erro || `erro ${r.status}`); return j;
};
const el = (tag, attrs = {}, ...kids) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(attrs)) k === 'class' ? e.className = v : k.startsWith('on') ? e.addEventListener(k.slice(2), v) : e.setAttribute(k, v);
  for (const k of kids.flat()) if (k != null) e.append(k.nodeType ? k : document.createTextNode(String(k))); return e; };

function desenhaEtapas(atual = 0, feitas = 0) {
  $('#etapas').replaceChildren(...ETAPAS.map(([n, s], i) => el('li', { class: i < feitas ? 'feita' : i === atual ? 'ativa' : '' }, n, i > 0 ? el('small', {}, s) : null)));
}
async function estado() {
  const s = await api('/api/estado');
  $('#projetos').replaceChildren(...(s.projetos.length ? s.projetos.map(p => el('li', { class: 'clicavel', onclick: () => abrirProjeto(p.id) },
    p.ideia ? el('button', { class: 'clonar', title: 'Clonar (mesmo estilo, editar a história)', onclick: ev => { ev.stopPropagation(); clonar(p.id); } }, '⧉') : null,
    el('button', { class: 'excluir', title: 'Excluir projeto', onclick: async ev => { ev.stopPropagation();
      try { await api(`/api/projeto/${p.id}`, { method: 'DELETE' }); if (atual?.projeto?.id === p.id || projAtual === p.id) { clearInterval(poll); atual = null; projAtual = null; tela('estilo'); } estado(); } catch (e) { alert(e.message); } } }, '×'),
    el('span', { class: `tag ${p.video ? 'pronto' : 'producao'}` }, p.video ? '✓ Pronto' : 'Em produção'), ' ', p.titulo, el('small', {}, `${p.criado.slice(0, 10)} · ${p.estilo || 'cartoon-3d'} · etapa: ${p.etapa}`))) : [el('li', {}, el('small', {}, 'nenhum ainda'))]));
  $('#gostos').value = s.gostos; $('#n-aval').textContent = s.avaliacoes ? `${s.avaliacoes} avaliações guardadas.` : '';
}
const fala = (quem, ...conteudo) => { const b = el('div', { class: `balao ${quem}` }, ...conteudo); $('#conversa').append(b); b.scrollIntoView({ behavior: 'smooth', block: 'end' }); return b; };

function cartaoIdeia(frase, ideia, i, todos) {
  const escolher = el('button', { class: 'primario' }, 'Escolher esta');
  const c = el('article', { class: 'cartao' },
    el('div', { class: 'nicho' }, ideia.nicho || ''), el('h3', {}, ideia.titulo),
    el('h5', {}, 'Gancho'), el('p', {}, ideia.gancho),
    el('h5', {}, 'A dor'), el('ul', {}, (ideia.dor || []).map(d => el('li', {}, d))),
    el('h5', {}, 'A virada'), el('p', {}, ideia.virada),
    el('h5', {}, 'Final'), el('p', {}, ideia.final),
    el('div', { class: 'porque' }, el('b', {}, 'Por que acho que você vai gostar: '), ideia.porque),
    ideia.precisaDeCenarioNovo ? el('div', { class: 'aviso' }, 'Precisa de um cenário novo no motor (hoje ele só tem o escritório).') : null,
    el('div', { class: 'acoes' }, escolher));
  escolher.onclick = async () => {
    escolher.disabled = true;
    try { const p = await api('/api/escolher', { method: 'POST', body: { frase, ideia, projeto: projAtual } });
      todos.forEach(x => x.classList.remove('escolhida')); c.classList.add('escolhida'); estado(); abrirProjeto(p.id, true);
    } catch (e) { fala('erro', e.message); escolher.disabled = false; }
  };
  return c;
}

$('#form-ideia').addEventListener('submit', async ev => {
  ev.preventDefault(); const frase = $('#frase').value.trim(); if (!frase) return;
  $('#pedir').disabled = true; fala('voce', frase); $('#frase').value = '';
  const pens = fala('agente', el('span', { class: 'pensando' }, 'Lendo seus gostos e pensando em 3 histórias'));
  try {
    const r = await api('/api/ideias', { method: 'POST', body: { frase, projeto: projAtual } });
    pens.replaceChildren('Aqui estão 3 histórias. Avalie com 👍/👎 (isso me ensina) e escolha uma para seguir.');
    const cards = []; const grid = el('div', { class: 'ideias' }); r.ideias.forEach((d, i) => { const c = cartaoIdeia(frase, d, i, cards); cards.push(c); grid.append(c); });
    $('#conversa').append(grid); grid.scrollIntoView({ behavior: 'smooth' });
  } catch (e) { pens.remove(); fala('erro', e.message); }
  $('#pedir').disabled = false;
});
$('#frase').addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); $('#form-ideia').requestSubmit(); } });

// memória de gostos
const tela = q => { for (const t of ['estilo', 'estrutura', 'ideia', 'gostos', 'projeto']) $('#tela-' + t).hidden = q !== t; if (q === 'estilo') { desenhaEtapas(0, 0); carregaEstilos(); } if (q === 'ideia') desenhaEtapas(2, 2); if (q === 'estrutura') desenhaEtapas(1, 1); };
$('#ver-gostos').onclick = () => { tela('gostos'); estado(); };
$('#voltar').onclick = () => tela(projAtual ? 'ideia' : 'estilo');
$('#salvar-gostos').onclick = async () => { await api('/api/gostos', { method: 'PUT', body: { texto: $('#gostos').value } }); $('#salvar-gostos').textContent = 'Salvo ✓'; setTimeout(() => $('#salvar-gostos').textContent = 'Salvar', 1500); };
$('#resumir').onclick = async () => {
  const b = $('#resumir'); b.disabled = true; b.textContent = 'O agente está lendo as avaliações…';
  try { const r = await api('/api/gostos/resumir', { method: 'POST' }); $('#proposta-texto').textContent = r.proposta; $('#proposta').hidden = false; }
  catch (e) { alert(e.message); }
  b.disabled = false; b.textContent = 'Pedir ao agente para resumir as avaliações';
};
$('#aceitar').onclick = async () => { await api('/api/gostos', { method: 'PUT', body: { texto: $('#proposta-texto').textContent } }); $('#proposta').hidden = true; estado(); };
$('#recusar').onclick = () => { $('#proposta').hidden = true; };

// ——— projeto: roteiro → gerar → avaliar ———
let atual = null, poll = null;
const corpoP = (...k) => { $('#p-corpo').append(...k); k[k.length - 1]?.scrollIntoView?.({ behavior: 'smooth', block: 'end' }); };
const balao = (quem, ...k) => el('div', { class: `balao ${quem}` }, ...k);
$('#nova').onclick = () => { clearInterval(poll); projAtual = null; tela('estilo'); };
async function abrirProjeto(id, novo = false) {
  clearInterval(poll); tela('projeto'); $('#p-corpo').replaceChildren();
  const s = await api(`/api/projeto/${id}`); atual = s; projAtual = id;
  if (!s.projeto.ideia && !s.projeto.estrutura) return abrirEstrutura(s);
  if (s.projeto.etapa === 'editar') { $('#p-titulo').textContent = s.projeto.titulo; $('#p-sub').textContent = `Cópia · ${s.estilo?.nome || ''}${s.estrutura ? ' · ' + s.estrutura.nome : ''}`; desenhaEtapas(2, 2); return editarHistoria(id, s.projeto); }
  if (!s.projeto.ideia) return abrirIdeia(s);
  $('#p-titulo').textContent = s.projeto.titulo; $('#p-sub').textContent = `${s.estilo?.nome || ''} · ${s.projeto.ideia.nicho || ''} · pedido: “${s.projeto.frase}”`;
  if (s.job && !s.job.previa && !s.job.pronto && !s.job.erro) { desenhaEtapas(4, 4); return acompanhar(id); }   // prévia em andamento não é o vídeo final
  if (s.projeto.video) { desenhaEtapas(7, 7); return mostraVideo(id, s.projeto, s.job); }
  if (s.roteiro) { desenhaEtapas(3, 3); return mostraRoteiro(id, s.roteiro, s.cenas); }
  desenhaEtapas(3, 3); montarRoteiro(id);
}
async function montarRoteiro(id) {
  const b = balao('agente', el('span', { class: 'pensando' }, 'Transformando a história em cenas para o motor (cenas, textos, elenco, placas e música)'));
  corpoP(b);
  try { const r = await api(`/api/projeto/${id}/roteiro`, { method: 'POST' }); b.remove(); mostraRoteiro(id, r.roteiro, r.cenas); }
  catch (e) {
    if (/sendo montado/.test(e.message)) {   // motor do estilo ainda em montagem: mostra o andamento e tenta de novo sozinho
      b.replaceChildren(el('span', { class: 'pensando' }, 'O motor deste estilo está sendo montado (só na 1ª vez). O roteiro sai assim que ele ficar pronto'), el('pre', { class: 'log', id: 'log-motor' }));
      poll = setInterval(async () => { const s = await api(`/api/projeto/${id}`).catch(() => null); const mg = s?.estilo?.montagem;
        if (mg) b.querySelector('#log-motor').textContent = textoMontagem(mg);
        if (mg?.erro) { clearInterval(poll); b.replaceWith(balao('erro', 'A montagem do motor falhou: ' + mg.erro, ' ', el('button', { onclick: async () => { await api(`/api/motor/${s.estilo.slug}/montar`, { method: 'POST' }); abrirProjeto(id); } }, 'Tentar montar de novo'))); }
        if (s?.estilo?.pronto) { clearInterval(poll); b.remove(); montarRoteiro(id); } }, 5000);
      return;
    } b.replaceWith(balao('erro', e.message, ' ', el('button', { onclick: () => { montarRoteiro(id); } }, 'Tentar de novo'))); }
}
function mostraRoteiro(id, r, cenas) {
  const card = el('article', { class: 'cartao aguardando' }, el('span', { class: 'selo' }, 'Aguardando você'), el('h3', {}, 'Roteiro de cenas'));
  if (r.resumo?.length) card.append(el('h5', {}, 'O que o espectador vê'), el('ol', {}, r.resumo.map(x => el('li', {}, x))));
  if (!cenas) return mostraRoteiroGenerico(id, r, card);
  card.append(el('h5', {}, 'Cenas da dor (desmarque para tirar)'));
  const boxes = {};
  for (const [k, desc] of Object.entries(cenas)) { const cb = el('input', { type: 'checkbox' }); cb.checked = r.cenas[k] !== false; boxes[k] = cb; card.append(el('label', { class: 'cena' }, cb, ' ', desc)); }
  const campo = (rot, v) => { const i = el('input', { class: 'coment', value: v }); card.append(el('label', { class: 'campo' }, rot, i)); return i; };
  card.append(el('h5', {}, 'Textos dentro da cena'));
  const zap = (r.textos.whatsapp || []).map((m, i) => campo(`WhatsApp ${i + 1}`, m));
  const mails = (r.textos.emails || []).map((m, i) => campo(`E-mail ${i + 1}`, m));
  card.append(el('p', {}, el('b', {}, 'Frase que o dono digita: '), r.textos.ordem));
  card.append(el('h5', {}, 'Placas, elenco e música'),
    el('p', {}, `Placas: ${r.placas.diploma1} · ${r.placas.diploma2} · ${r.placas.pote}`),
    el('p', {}, 'Dono: ', ...cores(r.elenco.voce), r.elenco.voce.estilo === 'longo' ? ' cabelo comprido' : ' cabelo curto', r.elenco.voce.oculos ? ', óculos' : ''),
    el('p', {}, 'Vizinho: ', ...cores(r.elenco.rival)),
    el('button', { onclick: async ev => { const b = ev.target; b.disabled = true;
      const pers = ['voce', 'rival'].map(papel => { const x = r.elenco[papel]; return { papel, cores: { pele: x.pele, camisa: x.camisa, gravata: x.gravata, cabelo: x.cabelo }, estilo: x.estilo, oculos: x.oculos, bigode: x.bigode }; });
      try { await api('/api/elenco', { method: 'PUT', body: { personagens: pers } }); b.textContent = '✓ Elenco salvo para a série'; } catch (e) { b.textContent = e.message; b.disabled = false; } } }, 'Salvar este elenco para a série'),
    el('p', {}, `Música: ${r.musica.dor} (a dor) → ${r.musica.virada} (a virada)`));
  if (r.naoDaAinda?.length) card.append(el('div', { class: 'aviso' }, el('b', {}, 'O motor ainda não faz (fica de fora): '), r.naoDaAinda.join(' · ')));
  const gerar = el('button', { class: 'primario' }, 'Aprovar e gerar vídeo'), refazer = el('button', {}, 'Refazer roteiro');
  const coleta = () => ({ ...r, cenas: Object.fromEntries(Object.entries(boxes).map(([k, cb]) => [k, cb.checked])), textos: { ...r.textos, whatsapp: zap.length ? zap.map(i => i.value) : undefined, emails: mails.length ? mails.map(i => i.value) : undefined } });
  card.append(el('div', { class: 'acoes' }, botaoPrevia(id, coleta, card), gerar, refazer, el('small', { class: 'sub' }, 'Prévia ~30 s · vídeo final ~1 min neste Mac.')));
  corpoP(card);
  refazer.onclick = () => { card.remove(); montarRoteiro(id); };
  gerar.onclick = async () => {
    gerar.disabled = refazer.disabled = true;
    const novo = coleta();
    try { await api(`/api/projeto/${id}/roteiro`, { method: 'PUT', body: novo }); await api(`/api/projeto/${id}/gerar`, { method: 'POST' });
      card.classList.remove('aguardando'); card.querySelector('.selo').textContent = 'Aprovado'; desenhaEtapas(4, 4); acompanhar(id);
    } catch (e) { corpoP(balao('erro', e.message)); gerar.disabled = refazer.disabled = false; }
  };
}
const cores = p => ['pele', 'camisa', 'gravata', 'cabelo'].map(k => el('span', { class: 'cor', title: k, style: `background:${p[k]}` }));
const FASES = { 'na fila': 'Na fila: outro vídeo está sendo gerado; este começa sozinho em seguida', 'compondo a trilha': 'Compondo a trilha (gerada em código, sem repetir música)', 'junção com o som': 'Juntando a prévia com o som', 'esperando o motor do estilo': 'Esperando o agente terminar o motor do estilo (só na 1ª vez)', preparando: 'Preparando o motor', som: 'Fazendo a trilha e os efeitos', render: 'Renderizando os quadros', acabamento: 'Brilho suave e junção com o som', 'verificação': 'Verificando com o kit (movimento, quadros parados, cortes)' };
function acompanhar(id) {
  const b = balao('agente', el('span', { class: 'pensando', id: 'fase' }, 'Gerando o vídeo'), el('pre', { id: 'log', class: 'log' }));
  corpoP(b);
  poll = setInterval(async () => {
    const s = await api(`/api/projeto/${id}`).catch(() => null); if (!s?.job) return;
    const j = s.job; b.querySelector('#fase').textContent = FASES[j.fase] || j.fase; b.querySelector('#log').textContent = j.log.slice(-6).join('\n');
    if (j.erro) { clearInterval(poll); b.replaceWith(balao('erro', 'O vídeo não saiu: ' + j.erro, el('pre', { class: 'log' }, j.log.slice(-12).join('\n')))); }
    if (j.pronto) { clearInterval(poll); b.remove(); desenhaEtapas(7, 7); mostraVideo(id, s.projeto, j); estado(); }
  }, 1500);
}
function mostraVideo(id, p, j) {
  const v = el('video', { src: `/projetos/${id}/out/${p.video}?v=${Date.now()}`, controls: '', playsinline: '', class: 'video' });
  const card = el('article', { class: 'cartao' }, el('h3', {}, 'Vídeo pronto'),
    el('div', { class: 'video-linha' }, v, el('div', { class: 'video-lado' },
      el('p', {}, p.qa === 'PASS' ? '✓ Passou na verificação do kit.' : '⚠ Não passou em algum critério do kit (veja abaixo).'),
      j?.qa?.length ? el('pre', { class: 'log' }, j.qa.join('\n')) : null,
      el('a', { href: `/projetos/${id}/out/folha.jpg`, target: '_blank' }, 'Ver folha de quadros'),
      el('p', { class: 'sub' }, `Arquivo: projetos/${id}/out/${p.video}`),
      el('button', { class: 'primario', onclick: () => clonar(id) }, '⧉ Clonar: mesmo estilo, editar a história'),
      el('button', { onclick: async () => { card.remove(); const r = await api(`/api/projeto/${id}`); mostraRoteiro(id, r.roteiro, r.cenas); } }, 'Mudar o roteiro e gerar de novo'))));
  card.append(avaliarVideo(id, p, v));
  corpoP(card);
}
// avaliação do vídeo pronto: 👍/👎 geral e ajustes presos a um segundo do vídeo (viram regras visuais nos gostos)
function avaliarVideo(id, p, v) {
  let nota = 0; const fmt = t => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
  const sim = el('button', { class: 'nota' }, '👍 Gostei'), nao = el('button', { class: 'nota off' }, '👎 Não gostei');
  const marca = n => { nota = n; sim.classList.toggle('on', n === 1); nao.classList.toggle('on', n === -1); };
  sim.onclick = () => marca(1); nao.onclick = () => marca(-1);
  const geral = el('textarea', { class: 'coment', rows: '2', placeholder: 'O que funcionou ou não no vídeo (opcional)' });
  const enviar = el('button', { class: 'primario' }, 'Enviar avaliação'), ok = el('small', { class: 'sub' }, '');
  enviar.onclick = async () => { if (!nota) { ok.textContent = 'Escolha 👍 ou 👎 primeiro.'; return; }
    await api('/api/avaliar', { method: 'POST', body: { alvo: 'video', nota, comentario: geral.value.trim(), ref: { projeto: id, estilo: p.estilo || 'cartoon-3d' } } });
    ok.textContent = '✓ Guardado nos gostos.'; geral.value = ''; };
  const momento = el('input', { class: 'coment', placeholder: 'Pause o vídeo no ponto e escreva o ajuste (ex.: o agente está grande demais)' });
  const quando = el('button', {}, 'Marcar ajuste neste segundo'), lista = el('ul', { class: 'ajustes' });
  const atualiza = () => { quando.textContent = `Marcar ajuste aos ${fmt(v.currentTime || 0)}`; };
  v.addEventListener('timeupdate', atualiza); v.addEventListener('seeked', atualiza);
  quando.onclick = async () => { const txt = momento.value.trim(); if (!txt) { momento.focus(); return; } const t = Math.round((v.currentTime || 0) * 10) / 10;
    await api('/api/avaliar', { method: 'POST', body: { alvo: 'video-momento', nota: -1, comentario: `aos ${fmt(t)}: ${txt}`, ref: { projeto: id, estilo: p.estilo || 'cartoon-3d', t } } });
    lista.append(el('li', {}, `${fmt(t)} · ${txt}`)); momento.value = ''; };
  return el('div', { class: 'avaliar-video' }, el('h5', {}, 'O que achou deste vídeo?'), el('div', { class: 'acoes' }, sim, nao), geral, el('div', { class: 'acoes' }, enviar, ok),
    el('h5', {}, 'Ajustes num ponto do vídeo'), momento, el('div', { class: 'acoes' }, quando), lista);
}

// prévia: salva o roteiro, gera um render pequeno (~30 s) e mostra no próprio cartão, antes de aprovar o final
function botaoPrevia(id, coleta, card) {
  const b = el('button', {}, '▶ Ver prévia (~30 s)');
  b.onclick = async () => {
    b.disabled = true; card.querySelector('.previa')?.remove();
    const area = el('div', { class: 'previa' }, el('span', { class: 'pensando' }, 'Fazendo a prévia em tamanho pequeno…'), el('pre', { class: 'log' }));
    card.append(area);
    try { await api(`/api/projeto/${id}/roteiro`, { method: 'PUT', body: coleta() }); await api(`/api/projeto/${id}/previa`, { method: 'POST' }); }
    catch (e) { area.replaceChildren(balao('erro', e.message)); b.disabled = false; return; }
    const t = setInterval(async () => {
      const s = await api(`/api/projeto/${id}`).catch(() => null); const j = s?.job; if (!j?.previa) return;
      area.querySelector('pre')?.replaceChildren(document.createTextNode(`${FASES[j.fase] || j.fase}\n${j.log.slice(-4).join('\n')}`));
      if (j.erro) { clearInterval(t); area.replaceChildren(balao('erro', 'A prévia não saiu: ' + j.erro)); b.disabled = false; }
      if (j.pronto) { clearInterval(t); b.disabled = false; b.textContent = '▶ Refazer prévia';
        area.replaceChildren(el('h5', {}, `Prévia (${j.segundos} s para gerar) — confira e, se estiver bom, aprove o vídeo final`),
          el('video', { src: `/projetos/${id}/out/previa.mp4?v=${Date.now()}`, controls: '', playsinline: '', class: 'video previa-video' }),
          el('a', { href: `/projetos/${id}/out/folha-previa.jpg?v=${Date.now()}`, target: '_blank' }, 'Ver folha de quadros da prévia')); }
    }, 1500);
  };
  return b;
}

// ——— roteiro de motores novos: textos editáveis, cenas liga/desliga ———
function mostraRoteiroGenerico(id, r, card) {
  const edit = []; const texto = (rot, obj, k) => { const i = el('input', { class: 'coment', value: obj[k] }); edit.push(() => { obj[k] = i.value; }); card.append(el('label', { class: 'campo' }, rot, i)); };
  if (r.cenas && Object.keys(r.cenas).length) { card.append(el('h5', {}, 'Cenas (desmarque para tirar)'));
    for (const k of Object.keys(r.cenas)) { const cb = el('input', { type: 'checkbox' }); cb.checked = r.cenas[k] !== false; edit.push(() => { r.cenas[k] = cb.checked; }); card.append(el('label', { class: 'cena' }, cb, ' ', k)); } }
  card.append(el('h5', {}, 'Textos dentro da cena'));
  for (const [k, v] of Object.entries(r.textos || {})) { if (k === 'ordem') continue;
    if (Array.isArray(v)) v.forEach((_, i) => typeof v[i] === 'string' && texto(`${k} ${i + 1}`, v, i)); else if (typeof v === 'string') texto(k, r.textos, k); }
  card.append(el('p', {}, el('b', {}, 'Frase que o dono digita: '), r.textos?.ordem || ''), el('p', {}, `Música: ${r.musica?.dor} (a dor) → ${r.musica?.virada} (a virada)`));
  if (r.naoDaAinda?.length) card.append(el('div', { class: 'aviso' }, el('b', {}, 'O motor ainda não faz (fica de fora): '), r.naoDaAinda.join(' · ')));
  const gerar = el('button', { class: 'primario' }, 'Aprovar e gerar vídeo'), refazer = el('button', {}, 'Refazer roteiro');
  card.append(el('div', { class: 'acoes' }, botaoPrevia(id, () => { edit.forEach(f => f()); return r; }, card), gerar, refazer)); corpoP(card);
  refazer.onclick = () => { card.remove(); montarRoteiro(id); };
  gerar.onclick = async () => { gerar.disabled = refazer.disabled = true; edit.forEach(f => f());
    try { await api(`/api/projeto/${id}/roteiro`, { method: 'PUT', body: r }); await api(`/api/projeto/${id}/gerar`, { method: 'POST' });
      card.classList.remove('aguardando'); card.querySelector('.selo').textContent = 'Aprovado'; desenhaEtapas(4, 4); acompanhar(id);
    } catch (e) { corpoP(balao('erro', e.message)); gerar.disabled = refazer.disabled = false; } };
}

// ——— etapa 0: estilo (modo escolha e modo aleatório) ———
let projAtual = null, ESTILOS = [], sorteado = null;
const lerModo = () => { try { return localStorage.getItem('mbv-modo') || 'escolha'; } catch { return 'escolha'; } };
function modo(m) { try { localStorage.setItem('mbv-modo', m); } catch {} document.querySelectorAll('#modos button').forEach(b => b.classList.toggle('on', b.dataset.modo === m));
  $('#modo-escolha').hidden = m !== 'escolha'; $('#modo-aleatorio').hidden = m !== 'aleatorio'; if (m === 'aleatorio' && !sorteado) sortear(); }
document.querySelectorAll('#modos button').forEach(b => b.onclick = () => modo(b.dataset.modo));
const selo = e => e.pronto ? el('span', { class: 'selo-e pronto' }, '⚡ pronto') : e.montando ? el('span', { class: 'selo-e montando' }, '🛠 montando…') : el('span', { class: 'selo-e' }, '🛠 montar 1x');
function cartaoEstilo(e, { porque, modoUso = 'escolha', grande = false } = {}) {
  return el('article', { class: `estilo${grande ? ' grande' : ''}${e.recente ? ' recente' : ''}` },
    el('img', { src: `/estilos/poster/${e.slug}.jpg`, loading: 'lazy', alt: '' }),
    el('div', { class: 'estilo-info' }, el('div', { class: 'estilo-topo' }, el('b', {}, e.nome), selo(e)), el('small', {}, e.categoria + (e.recente ? ' · usado há pouco' : '')),
      el('p', {}, e.linha), porque ? el('p', { class: 'porque' }, porque) : null,
      grande ? null : el('button', { class: 'primario', onclick: () => usarEstilo(e, modoUso) }, 'Usar este estilo')));
}
async function carregaEstilos() {
  const r = await api('/api/estilos'); ESTILOS = r.estilos;
  const cats = [...new Set(ESTILOS.map(e => e.categoria))].sort(); const sel = $('#categoria'), v = sel.value;
  sel.replaceChildren(el('option', { value: '' }, 'Todas as categorias'), ...cats.map(c => el('option', { value: c }, c))); sel.value = v;
  const prontos = ESTILOS.filter(e => e.pronto && !e.recente).length; if (!$('#so-prontos').dataset.mexido) $('#so-prontos').checked = prontos >= 2;
  filtra(); desenhaMontagens(r.montagens);
}
function filtra() {
  const q = $('#busca').value.trim().toLowerCase(), c = $('#categoria').value, so = $('#filtro-prontos').checked;
  const lista = ESTILOS.filter(e => (!q || (e.nome + ' ' + e.linha + ' ' + e.slug).toLowerCase().includes(q)) && (!c || e.categoria === c) && (!so || e.pronto))
    .sort((a, b) => (b.pronto - a.pronto) || (a.recente - b.recente));
  $('#grade').replaceChildren(...lista.map(e => cartaoEstilo(e)));
}
$('#busca').oninput = filtra; $('#categoria').onchange = filtra; $('#filtro-prontos').onchange = filtra;
$('#form-sugerir').addEventListener('submit', async ev => { ev.preventDefault(); const b = $('#sugerir'); b.disabled = true;
  $('#sugestoes').replaceChildren(balao('agente', el('span', { class: 'pensando' }, 'Lendo seus gostos e escolhendo 3 estilos que você ainda não usou')));
  try { const r = await api('/api/estilos/sugerir', { method: 'POST', body: { frase: $('#frase-estilo').value.trim() } });
    $('#sugestoes').replaceChildren(el('div', { class: 'ideias' }, r.sugestoes.map(e => cartaoEstilo({ ...e, montando: ESTILOS.find(x => x.slug === e.slug)?.montando }, { porque: e.porque }))));
  } catch (e) { $('#sugestoes').replaceChildren(balao('erro', e.message)); }
  b.disabled = false; });
async function sortear() {
  $('#sorteado').replaceChildren(balao('agente', 'Sorteando…'));
  try { const r = await api('/api/estilos/sortear', { method: 'POST', body: { soProntos: $('#so-prontos').checked } }); sorteado = r.estilo;
    $('#sorteado').replaceChildren(cartaoEstilo(sorteado, { modoUso: 'aleatorio', grande: true })); }
  catch (e) { sorteado = null; $('#sorteado').replaceChildren(balao('erro', e.message)); }
}
$('#sortear').onclick = sortear; $('#usar-sorteado').onclick = () => sorteado && usarEstilo(sorteado, 'aleatorio');
$('#so-prontos').onchange = () => { $('#so-prontos').dataset.mexido = 1; sortear(); };
async function usarEstilo(e, m) {
  try { const p = await api('/api/projeto/novo', { method: 'POST', body: { estilo: e.slug, modo: m } }); estado(); abrirProjeto(p.id); }
  catch (err) { alert(err.message); }
}
function abrirIdeia(s) {
  projAtual = s.projeto.id; tela('ideia'); $('#conversa').replaceChildren();
  const e = s.estilo || {};
  $('#chip-estilo').replaceChildren(el('div', { class: 'chip-estilo' }, el('img', { src: `/estilos/poster/${e.slug}.jpg`, alt: '' }),
    el('span', {}, el('b', {}, e.nome || e.slug), ' · ', e.pronto ? '⚡ pronto' : '🛠 o agente está montando o motor deste estilo em segundo plano (~30 min, só na 1ª vez). Pode seguir com a história.',
      s.estrutura ? el('span', {}, el('br'), 'Estrutura: ', el('b', {}, `${s.estrutura.icone} ${s.estrutura.nome}`), ' ', el('button', { class: 'link', onclick: () => abrirEstrutura(s) }, 'trocar')) : null)));
}
$('#trocar-estilo').onclick = () => { projAtual = null; tela('estilo'); };
// Andamento de uma montagem: a fase e os minutos; com vários agentes (montagem em paralelo), uma linha por agente.
function textoMontagem(mg) {
  const cab = `${mg.fase}${mg.minutos ? ` · ${mg.minutos} min` : ''}`;
  const etapas = (mg.etapas || []).length ? '\nfeito: ' + mg.etapas.map(e => `${e.nome} ${e.min} min`).join(' · ') : '';
  const ICONE = { trabalhando: '⏳', terminou: '✓', erro: '⚠' };
  if ((mg.agentes || []).length) return cab + etapas + '\n' + mg.agentes.map(a => `${ICONE[a.fase] || '·'} ${a.nome}: ${a.fase === 'trabalhando' ? (a.ultimo || 'começando') : a.fase}`).join('\n');
  return cab + etapas + '\n' + (mg.log || []).join('\n');
}
function desenhaMontagens(ms = {}) {
  const ativas = Object.entries(ms).filter(([, m]) => !m.fim || m.erro);
  $('#montagens').replaceChildren(...ativas.map(([k, m]) => el('div', { class: `montagem${m.erro ? ' erro' : ''}` }, el('b', {}, m.erro ? '⚠ ' : '🛠 ', k), el('small', {}, m.erro ? 'falhou: ' + m.erro.slice(0, 120) : `${m.fase}${m.minutos ? ` · ${m.minutos} min` : ''}${(m.agentes || []).length ? ' · ' + m.agentes.map(a => `${a.nome} ${a.fase === 'terminou' ? '✓' : a.fase === 'erro' ? '⚠' : '⏳'}`).join(' ') : ''}`))));
}
setInterval(async () => { const r = await api('/api/estilos').catch(() => null); if (r) { desenhaMontagens(r.montagens); if (!$('#tela-estilo').hidden) { ESTILOS = r.estilos; } } }, 8000);

// ——— etapa 1: estrutura da história ———
let ESTRUTURAS = [], ULT_ESTR = [];
async function abrirEstrutura(s) {
  projAtual = s.projeto.id; tela('estrutura');
  const e = s.estilo || {};
  $('#chip-estilo2').replaceChildren(el('div', { class: 'chip-estilo' }, el('img', { src: `/estilos/poster/${e.slug}.jpg`, alt: '' }), el('span', {}, 'Estilo: ', el('b', {}, e.nome || e.slug), e.pronto ? ' · ⚡ pronto' : ' · 🛠 motor sendo montado em segundo plano')));
  const r = await api('/api/estruturas'); ESTRUTURAS = r.estruturas; ULT_ESTR = r.ultimas;
  $('#grade-estruturas').replaceChildren(...ESTRUTURAS.filter(x => x.id !== 'livre').map(x => el('article', { class: `cartao estrutura${ULT_ESTR.includes(x.id) ? ' recente' : ''}`, id: 'estr-' + x.id },
    el('h3', {}, `${x.icone} ${x.nome}`), ULT_ESTR.includes(x.id) ? el('small', { class: 'sub' }, 'usada há pouco') : null, el('p', {}, x.linha),
    el('details', {}, el('summary', {}, `As ${x.batidas.length} batidas`), el('ol', {}, x.batidas.map(b => el('li', {}, b)))),
    el('p', { class: 'nicho' }, 'Bom para: ' + x.bomPara),
    el('div', { class: 'acoes' }, el('button', { class: 'primario', onclick: () => usarEstrutura(x.id, 'escolha') }, 'Usar esta')))));
}
async function usarEstrutura(id, m) { try { await api(`/api/projeto/${projAtual}/estrutura`, { method: 'POST', body: { estrutura: id, modo: m } }); estado(); abrirProjeto(projAtual); } catch (e) { alert(e.message); } }
$('#agente-escolhe').onclick = () => usarEstrutura('livre', 'escolha');
$('#sortear-estrutura').onclick = () => {
  const pool = ESTRUTURAS.filter(x => x.id !== 'livre' && !ULT_ESTR.includes(x.id)); const x = pool[Math.floor(Math.random() * pool.length)]; if (!x) return;
  document.querySelectorAll('.estrutura').forEach(c => c.classList.remove('sorteada')); const c = $('#estr-' + x.id); c.classList.add('sorteada'); c.scrollIntoView({ behavior: 'smooth', block: 'center' });
  const b = c.querySelector('.primario'); b.textContent = 'Usar esta (sorteada)'; b.onclick = () => usarEstrutura(x.id, 'aleatorio');
};
$('#estrutura-voltar').onclick = () => { projAtual = null; tela('estilo'); };

// ——— clonar e editar a história ———
async function clonar(id) { try { const p = await api(`/api/projeto/${id}/clonar`, { method: 'POST' }); estado(); abrirProjeto(p.id); } catch (e) { alert(e.message); } }
function editarHistoria(id, p) {
  const h = p.ideia || {}, area = (v, rows = 2) => el('textarea', { class: 'coment', rows: String(rows) }, v || '');
  const f = { titulo: el('input', { class: 'coment', value: h.titulo || '' }), gancho: area(h.gancho, 3), dor: area((h.dor || []).join('\n'), 6), virada: area(h.virada, 4), final: area(h.final, 3) };
  const salvar = el('button', { class: 'primario' }, 'Salvar e montar o roteiro');
  const card = el('article', { class: 'cartao' }, el('h3', {}, 'Edite a história'),
    el('p', { class: 'sub' }, 'Mesmo estilo e mesma estrutura do original. Mude o que quiser; o agente refaz o roteiro a partir daqui.'),
    el('h5', {}, 'Título'), f.titulo, el('h5', {}, 'Gancho (os primeiros 3 segundos)'), f.gancho,
    el('h5', {}, 'A dor (uma cena por linha)'), f.dor, el('h5', {}, 'A virada'), f.virada, el('h5', {}, 'Final'), f.final,
    el('div', { class: 'acoes' }, salvar));
  corpoP(card);
  salvar.onclick = async () => { salvar.disabled = true;
    try { await api(`/api/projeto/${id}/historia`, { method: 'PUT', body: { ideia: { titulo: f.titulo.value, gancho: f.gancho.value, dor: f.dor.value.split('\n'), virada: f.virada.value, final: f.final.value } } });
      estado(); abrirProjeto(id);
    } catch (e) { corpoP(balao('erro', e.message)); salvar.disabled = false; } };
}

modo(lerModo()); tela('estilo'); estado();
