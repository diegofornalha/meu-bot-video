// Estúdio do meu-bot-video. Mesmo jeito do meu-bot: você escreve uma frase, o agente faz o trabalho, e nada segue sem o seu OK.
const $ = s => document.querySelector(s);
const ETAPAS = [
  ['Estilo', ''], ['Estrutura', ''], ['Ideia e história', ''], ['Cenário', 'se a história pedir'], ['Roteiro', ''], ['Áudio', ''], ['Render', ''], ['Verificação', ''], ['Entrega', ''],
];
const NA = { cenario: 3, roteiro: 4, audio: 5, render: 6, fim: 9 };   // posição de cada etapa na barra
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
  const novo = !!ideia.precisaDeCenarioNovo;      // a história se passa num lugar que o motor do estilo não mostra
  const escolher = el('button', { class: novo ? '' : 'primario' }, novo ? 'Escolher com o cenário do estilo' : 'Escolher esta');
  const comCenario = el('button', { class: novo ? 'primario' : 'link', title: 'O agente propõe o cenário a partir da história, você ajusta e confirma, e ele o constrói antes do roteiro' }, novo ? 'Criar o cenário desta história' : 'Criar um cenário próprio para esta história');
  const vai = async (b, cenario) => {
    escolher.disabled = comCenario.disabled = true;
    try { const p = await api('/api/escolher', { method: 'POST', body: { frase, ideia, projeto: projAtual, cenario } });
      todos.forEach(x => x.classList.remove('escolhida')); c.classList.add('escolhida'); estado(); abrirProjeto(p.id, true);
    } catch (e) { fala('erro', e.message); escolher.disabled = comCenario.disabled = false; }
  };
  const c = el('article', { class: 'cartao' },
    el('div', { class: 'nicho' }, ideia.nicho || ''), el('h3', {}, ideia.titulo),
    el('h5', {}, 'Gancho'), el('p', {}, ideia.gancho),
    el('h5', {}, 'A dor'), el('ul', {}, (ideia.dor || []).map(d => el('li', {}, d))),
    el('h5', {}, 'A virada'), el('p', {}, ideia.virada),
    el('h5', {}, 'Final'), el('p', {}, ideia.final),
    el('div', { class: 'porque' }, el('b', {}, 'Por que acho que você vai gostar: '), ideia.porque),
    ideia.cenario ? el('p', { class: 'onde' }, el('b', {}, 'Onde se passa: '), ideia.cenario) : null,
    novo ? el('div', { class: 'aviso' }, 'Este lugar ainda não existe no motor deste estilo. Dá para criá-lo antes do roteiro (uma etapa a mais, de 15 a 30 minutos) ou seguir com o cenário que o estilo já tem.') : null,
    el('div', { class: 'acoes' }, novo ? [comCenario, escolher] : [escolher, comCenario]));
  escolher.onclick = () => vai(escolher, false); comCenario.onclick = () => vai(comCenario, true);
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
  if (s.projeto.etapa === 'cenario') { desenhaEtapas(NA.cenario, NA.cenario); return mostraCenario(id, s); }
  if (s.job && !s.job.previa && !s.job.som && !s.job.pronto && !s.job.erro) { desenhaEtapas(NA.render, NA.render); return acompanhar(id); }   // prévia em andamento não é o vídeo final
  if (s.projeto.video) { desenhaEtapas(NA.fim, NA.fim); return mostraVideo(id, s.projeto, s.job); }
  if (s.roteiro && s.projeto.etapa === 'audio') { desenhaEtapas(NA.audio, NA.audio); return mostraAudio(id); }
  if (s.roteiro) { desenhaEtapas(NA.roteiro, NA.roteiro); return mostraRoteiro(id, s.roteiro, s.cenas); }
  desenhaEtapas(NA.roteiro, NA.roteiro); montarRoteiro(id);
}
// ——— etapa Cenário (opcional): o agente propõe o cenário pelo contexto da história, a pessoa confirma, ele constrói ———
async function mostraCenario(id, s) {
  const c = s.cenario || {}, pular = async () => { try { await api(`/api/projeto/${id}/cenario/pular`, { method: 'POST' }); estado(); abrirProjeto(id); } catch (e) { corpoP(balao('erro', e.message)); } };
  const semCenario = () => el('button', { class: 'link', onclick: pular }, 'Seguir com o cenário do estilo');
  if (c.estado === 'criando') return acompanharCenario(id, c);
  if (c.estado === 'erro') corpoP(balao('erro', 'Não consegui criar o cenário: ' + (c.erro || 'erro desconhecido') + '. Você pode tentar de novo, mudar a proposta ou seguir sem ele.'));
  if (!c.proposta) return proporCenario(id, '', semCenario);
  const p = c.proposta, lugar = el('input', { class: 'coment', value: p.lugar, maxlength: 60 }), desc = el('textarea', { rows: 4, maxlength: 900 }), elems = el('textarea', { rows: Math.max(5, p.elementos.length + 1) }), dica = el('input', { class: 'coment', maxlength: 300, placeholder: 'Ex.: mais simples, à noite, com balcão de atendimento' });
  desc.value = p.descricao; elems.value = p.elementos.join('\n');
  const criar = el('button', { class: 'primario' }, c.estado === 'erro' ? 'Tentar criar de novo' : 'Criar este cenário'), outra = el('button', {}, 'Propor outro');
  const card = el('article', { class: 'cartao aguardando cenario' }, el('span', { class: 'selo' }, 'Aguardando você'), el('h3', {}, 'O cenário desta história'),
    el('p', { class: 'sub' }, 'Proposto a partir do seu pedido e da história escolhida. Ajuste o que quiser: o agente constrói exatamente isto, numa cópia do motor que só este vídeo usa. O motor do estilo não muda.'),
    el('label', { class: 'campo' }, 'Lugar', lugar), el('label', { class: 'campo' }, 'O que se vê', desc), el('label', { class: 'campo' }, 'Objetos e cantos do cenário (um por linha, com a ação que acontece ali)', elems),
    p.mantem?.length ? el('p', {}, el('b', {}, 'Continua igual: '), p.mantem.join(' · ')) : null, p.porque ? el('div', { class: 'porque' }, el('b', {}, 'Por que este cenário: '), p.porque) : null,
    el('div', { class: 'aviso' }, 'Criar o cenário leva de 15 a 30 minutos e usa o Claude deste computador nesse tempo. O roteiro vem depois, já escrito para este lugar.'),
    el('div', { class: 'acoes' }, criar, semCenario()),
    el('label', { class: 'campo' }, 'Quer outra proposta? Diga o que mudar (opcional)', dica), el('div', { class: 'acoes' }, outra));
  corpoP(card);
  outra.onclick = () => { card.remove(); proporCenario(id, dica.value.trim(), semCenario); };
  criar.onclick = async () => { criar.disabled = outra.disabled = true;
    try { await api(`/api/projeto/${id}/cenario/criar`, { method: 'POST', body: { proposta: { ...p, lugar: lugar.value, descricao: desc.value, elementos: elems.value.split('\n') } } }); estado(); abrirProjeto(id); }
    catch (e) { corpoP(balao('erro', e.message)); criar.disabled = outra.disabled = false; } };
}
// Do roteiro (ou da espera pelo motor) para a etapa Cenário: a história já está escolhida.
const linkCenario = (id, rotulo = 'Criar um cenário próprio para esta história') => el('button', { class: 'link', title: 'O agente propõe o cenário a partir da história, você confirma e ele o constrói antes do roteiro',
  onclick: async ev => { ev.target.disabled = true; clearInterval(poll); $('#p-corpo').replaceChildren(); desenhaEtapas(NA.cenario, NA.cenario); proporCenario(id, '', () => el('button', { class: 'link', onclick: async () => { await api(`/api/projeto/${id}/cenario/pular`, { method: 'POST' }).catch(() => {}); abrirProjeto(id); } }, 'Seguir com o cenário do estilo')); } }, rotulo);
async function proporCenario(id, dica, semCenario) {
  const b = balao('agente', el('span', { class: 'pensando' }, 'Lendo o pedido e a história para propor o cenário')); corpoP(b);
  try { await api(`/api/projeto/${id}/cenario/propor`, { method: 'POST', body: { dica } }); abrirProjeto(id); }
  catch (e) { b.replaceWith(balao('erro', e.message, ' ', el('button', { onclick: () => abrirProjeto(id) }, 'Tentar de novo'), ' ', semCenario())); }
}
function acompanharCenario(id, c) {
  const b = balao('agente', el('span', { class: 'pensando' }, `Criando o cenário “${c.proposta?.lugar || ''}” (de 15 a 30 minutos). Pode fechar esta página: o trabalho continua, e o roteiro sai quando ele ficar pronto`), el('pre', { class: 'log' }));
  corpoP(b); if (c.job) b.querySelector('pre').textContent = textoMontagem(c.job);
  poll = setInterval(async () => { const s = await api(`/api/projeto/${id}`).catch(() => null); if (!s) return;
    if (s.cenario?.job) b.querySelector('pre').textContent = textoMontagem(s.cenario.job);
    if (s.projeto.etapa !== 'cenario' || s.cenario?.estado !== 'criando') { clearInterval(poll); estado(); abrirProjeto(id); } }, 5000);
}
async function montarRoteiro(id) {
  const b = balao('agente', el('span', { class: 'pensando' }, 'Transformando a história em cenas para o motor (cenas, textos, elenco, placas e música)'));
  corpoP(b);
  try { const r = await api(`/api/projeto/${id}/roteiro`, { method: 'POST' }); b.remove(); mostraRoteiro(id, r.roteiro, r.cenas); }
  catch (e) {
    if (/sendo montado/.test(e.message)) {   // motor do estilo ainda em montagem: mostra o andamento e tenta de novo sozinho
      b.replaceChildren(el('span', { class: 'pensando' }, 'O motor deste estilo está sendo montado (só na 1ª vez). O roteiro sai assim que ele ficar pronto'), el('pre', { class: 'log', id: 'log-motor' }), atual?.cenario?.estado === 'pronto' ? '' : linkCenario(id));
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
  if (r.naoDaAinda?.length) card.append(el('div', { class: 'aviso' }, el('b', {}, 'O motor ainda não faz (fica de fora): '), r.naoDaAinda.join(' · '), atual?.cenario?.estado === 'pronto' ? '' : [el('br'), linkCenario(id, 'Criar um cenário próprio para esta história, que mostre isto')]));
  const gerar = el('button', { class: 'primario' }, 'Aprovar roteiro'), refazer = el('button', {}, 'Refazer roteiro');
  const semTempos = () => ({ ...r, cenas: Object.fromEntries(Object.entries(boxes).map(([k, cb]) => [k, cb.checked])), textos: { ...r.textos, whatsapp: zap.length ? zap.map(i => i.value) : undefined, emails: mails.length ? mails.map(i => i.value) : undefined } });
  const mt = tabelaMinutagem(id, r, boxes, semTempos); card.append(mt.caixa);
  const coleta = () => ({ ...semTempos(), tempos: mt.tempos() });
  card.append(el('div', { class: 'acoes' }, botaoPrevia(id, coleta, card), gerar, refazer, el('small', { class: 'sub' }, 'Prévia ~30 s · vídeo final ~1 min neste Mac.')));
  corpoP(card);
  refazer.onclick = () => { card.remove(); montarRoteiro(id); };
  gerar.onclick = async () => {
    gerar.disabled = refazer.disabled = true;
    const novo = coleta();
    try { await api(`/api/projeto/${id}/roteiro?aprovar=1`, { method: 'PUT', body: novo });
      card.remove(); desenhaEtapas(NA.audio, NA.audio); mostraAudio(id);
    } catch (e) { corpoP(balao('erro', e.message)); gerar.disabled = refazer.disabled = false; }
  };
}
const cores = p => ['pele', 'camisa', 'gravata', 'cabelo'].map(k => el('span', { class: 'cor', title: k, style: `background:${p[k]}` }));
const FASES = { 'na fila': 'Na fila: outro vídeo está sendo gerado; este começa sozinho em seguida', 'compondo a trilha': 'Compondo a trilha (gerada em código, sem repetir música)', 'junção com o som': 'Juntando a prévia com o som', 'esperando o motor do estilo': 'Esperando o agente terminar o motor do estilo (só na 1ª vez)', preparando: 'Preparando o motor', 'esperando a vez do render': 'Esperando a vez: a conferência de um motor está renderizando; este começa em seguida', voz: 'Gravando as falas com a voz local', som: 'Fazendo a trilha e os efeitos', render: 'Renderizando os quadros', acabamento: 'Brilho suave e junção com o som', 'verificação': 'Verificando com o kit (movimento, quadros parados, cortes)' };
// Andamento de um vídeo: a barra anda por etapa (o render é a maior parte) e o relógio conta desde o pedido, de segundo em segundo.
const AVANCO = { 'na fila': 2, preparando: 5, 'esperando o motor do estilo': 5, voz: 12, 'compondo a trilha': 18, som: 25, 'esperando a vez do render': 32, render: 40, 'junção com o som': 85, acabamento: 85, 'verificação': 93 };
const decorrido = desde => { const s = Math.max(0, Math.floor((Date.now() - desde) / 1000)), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60); return h ? `${h} h ${String(m).padStart(2, '0')} min` : m ? `${m} min ${String(s % 60).padStart(2, '0')} s` : `${s} s`; };
let inicioDoVideo = null;
setInterval(() => { const r = document.querySelector('.balao .relogio'); if (r && inicioDoVideo) r.textContent = decorrido(inicioDoVideo); }, 1000);
function acompanhar(id) {
  const barra = el('i', { id: 'barra-i' }), tempo = el('span', { class: 'relogio' }, '');
  const b = balao('agente', el('span', { class: 'pensando', id: 'fase' }, 'Gerando o vídeo'), el('div', { class: 'barra', role: 'progressbar', 'aria-label': 'Andamento do vídeo' }, barra), el('small', { class: 'andamento-txt' }, 'tempo decorrido: ', tempo), el('pre', { id: 'log', class: 'log' }));
  corpoP(b);
  poll = setInterval(async () => {
    const s = await api(`/api/projeto/${id}`).catch(() => null); if (!s?.job) return;
    const j = s.job; b.querySelector('#fase').textContent = FASES[j.fase] || j.fase; b.querySelector('#log').textContent = j.log.slice(-6).join('\n');
    barra.style.width = (AVANCO[j.fase] ?? 3) + '%'; if (j.inicio) { inicioDoVideo = j.inicio; tempo.textContent = decorrido(j.inicio); }
    if (j.erro) { clearInterval(poll); b.replaceWith(balao('erro', 'O vídeo não saiu: ' + j.erro, el('pre', { class: 'log' }, j.log.slice(-12).join('\n')))); }
    if (j.pronto) { clearInterval(poll); b.remove(); desenhaEtapas(NA.fim, NA.fim); mostraVideo(id, s.projeto, j); estado(); }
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

// ——— minutagem: os segundos de cada cena, com o total ao lado da duração alvo ———
const seg = v => `${(Math.round(v * 10) / 10).toLocaleString('pt-BR')} s`;
const relogio = t => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
// boxes = caixas liga/desliga das cenas opcionais (pelo id da cena); roteiroAgora() devolve o roteiro como está na tela (sem `tempos`)
function tabelaMinutagem(id, r, boxes, roteiroAgora) {
  const caixa = el('div', { class: 'minutagem' }, el('h5', {}, 'Minutagem'), el('p', { class: 'sub' }, 'Lendo os tempos das cenas…'));
  let campos = null;   // { id: input } quando o estilo deixa editar
  const tempos = () => campos ? Object.fromEntries(Object.entries(campos).map(([k, i]) => [k, Number(i.value)]).filter(([, v]) => v > 0)) : (r.tempos || {});
  api(`/api/projeto/${id}`).then(s => {
    const m = s.minutagem;
    if (!m) { caixa.replaceChildren(el('h5', {}, 'Minutagem'), el('p', { class: 'sub' }, `Este estilo ainda não deixa mudar os segundos de cada cena${s.duracaoTipica ? ` (o vídeo dele dura cerca de ${s.duracaoTipica} s)` : ''}.`)); return; }
    campos = {}; const linhas = {}, inicios = {};
    const tab = el('div', { class: 'mt-tab' });
    for (const c of m.cenas) {
      const i = el('input', { type: 'number', class: 'mt-seg', step: String(m.passo), min: String(c.min), max: String(c.max), value: String(r.tempos?.[c.id] ?? c.d), title: `de ${seg(c.min)} a ${seg(c.max)} (padrão ${seg(c.d)})` });
      campos[c.id] = i; inicios[c.id] = el('span', { class: 'mt-ini' }, '');
      linhas[c.id] = el('label', { class: 'mt-linha' }, inicios[c.id], el('span', { class: 'mt-rot' }, c.rotulo, c.opcional ? el('small', {}, ' · opcional') : null), i, el('span', { class: 'mt-un' }, 's'));
      i.addEventListener('input', soma); i.addEventListener('change', () => { const v = Math.min(c.max, Math.max(c.min, Number(i.value) || c.d)); i.value = String(Math.round(v / m.passo) * m.passo).slice(0, 6); soma(); });
      tab.append(linhas[c.id]);
    }
    const total = el('b', {}, ''), dif = el('span', { class: 'sub' }, ''), ajustar = el('button', {}, `Ajustar ao alvo (${seg(s.alvo)})`), padrao = el('button', {}, 'Voltar ao padrão');
    const ligada = c => !c.opcional || !boxes[c.id] || boxes[c.id].checked;
    function soma() { let acc = 0; for (const c of m.cenas) { const on = ligada(c); linhas[c.id].classList.toggle('fora', !on); campos[c.id].disabled = !on; inicios[c.id].textContent = on ? relogio(acc) : '—'; if (on) acc += Number(campos[c.id].value) || 0; }
      total.textContent = `Total: ${seg(acc)}`; const d = acc - s.alvo; dif.textContent = Math.abs(d) < 0.05 ? ' · no alvo' : ` · ${seg(Math.abs(d))} ${d > 0 ? 'acima' : 'abaixo'} do alvo de ${seg(s.alvo)}`; }
    for (const cb of Object.values(boxes)) cb.addEventListener('change', soma);
    ajustar.onclick = async () => { ajustar.disabled = true;
      try { const x = await api(`/api/projeto/${id}/ajustar`, { method: 'POST', body: { roteiro: { ...roteiroAgora(), tempos: tempos() } } }); for (const c of x.minutagem.cenas) campos[c.id].value = String(c.dur); soma(); }
      catch (e) { dif.textContent = ' · ' + e.message; } ajustar.disabled = false; };
    padrao.onclick = () => { for (const c of m.cenas) campos[c.id].value = String(c.d); soma(); };
    caixa.replaceChildren(el('h5', {}, 'Minutagem (segundos de cada cena)'), tab, el('div', { class: 'acoes' }, total, dif, ajustar, padrao),
      el('p', { class: 'sub' }, 'Tudo dentro da cena, a câmera e os efeitos de som esticam ou encolhem junto com ela.'));
    soma();
  }).catch(e => caixa.replaceChildren(el('h5', {}, 'Minutagem'), el('p', { class: 'sub' }, 'Não consegui ler os tempos das cenas: ' + e.message)));
  return { caixa, tempos };
}

// ——— etapa de Áudio (opcional): escolher a trilha e ouvir o som com as marcas das cenas antes de renderizar ———
async function mostraAudio(id) {
  const s = await api(`/api/projeto/${id}`), r = s.roteiro;
  const card = el('article', { class: 'cartao aguardando' }, el('span', { class: 'selo' }, 'Aguardando você'), el('h3', {}, 'Áudio'),
    el('p', { class: 'sub' }, 'Opcional: escolha a trilha e ouça o som com as cenas marcadas antes de gastar o render. Se preferir, gere o vídeo direto.'));
  const seletor = (papel, rot) => { const atual = r.musica?.[papel] || '', sel = el('select', { class: 'coment' });
    const ops = [[atual, `${atual} (escolha do roteiro)`], ...(s.trilhas?.livres || []).filter(t => t.id !== atual).map(t => [t.id, `${t.id} · ${t.mood} · ${t.bpm} bpm`]), ...(s.trilhas?.climas || []).map(c => [`gerada:${c}`, `trilha gerada em código · ${c}`]).filter(([v]) => v !== atual)];
    for (const [v, t] of ops) if (v) sel.append(el('option', { value: v }, t));
    card.append(el('label', { class: 'campo' }, rot, sel)); return sel; };
  const dor = seletor('dor', 'Na dor'), virada = seletor('virada', 'Na virada');
  // narração (opcional): voz local, uma fala por cena; a duração da fala manda nos segundos da cena
  const nar = el('div', { class: 'narracao' }); card.append(nar);
  let voz = { ligada: false, provedor: 'kokoro', voz: s.voz?.vozes?.[0]?.id, velocidade: 1, ...(r.voz || {}) }, falas = { ...(r.falas || {}) }, estadoVoz = s.voz || {};
  const cabe = c => Math.max(20, Math.floor((c.max - .5) * 12));
  const desenhaVoz = () => {
    nar.replaceChildren(el('h5', {}, 'Narração (opcional)'));
    if (!s.minutagem) return nar.append(el('p', { class: 'sub' }, 'Este estilo ainda não aceita narração (só os que deixam mudar os tempos das cenas).'));
    if (!estadoVoz.pronta) {
      const b = el('button', {}, 'Preparar a voz local'), info = el('p', { class: 'sub' }, 'A voz roda neste Mac, sem conta e sem enviar nada para fora. Preparar baixa cerca de 350 MB, uma vez só.');
      const acompanha = () => { b.disabled = true; const t2 = setInterval(async () => { const v = await api('/api/voz').catch(() => null); if (!v) return;
        info.textContent = v.preparo?.fase === 'instalando' ? `Instalando a voz local… ${v.preparo.log.slice(-1)[0] || ''}`.slice(0, 160) : info.textContent;
        if (v.pronta) { clearInterval(t2); estadoVoz = v; voz.ligada = true; desenhaVoz(); } else if (v.preparo?.fase === 'erro') { clearInterval(t2); b.disabled = false; nar.append(balao('erro', 'A voz não instalou: ' + v.preparo.erro)); } }, 2000); };
      b.onclick = async () => { await api('/api/voz/preparar', { method: 'POST' }).catch(e => nar.append(balao('erro', e.message))); acompanha(); };
      if (estadoVoz.preparo?.fase === 'instalando') acompanha();
      return nar.append(info, b);
    }
    const liga = el('input', { type: 'checkbox' }); liga.checked = !!voz.ligada; liga.onchange = () => { voz.ligada = liga.checked; desenhaVoz(); };
    nar.append(el('label', { class: 'cena' }, liga, ' Narrar este vídeo com a voz local'));
    if (!voz.ligada) return;
    const qual = el('select', { class: 'coment' }, (estadoVoz.vozes || []).map(v => el('option', { value: v.id }, v.nome))); qual.value = voz.voz; qual.onchange = () => { voz.voz = qual.value; };
    const vel = el('select', { class: 'coment' }, [[0.9, 'mais devagar'], [1, 'normal'], [1.1, 'mais rápida']].map(([v, t]) => el('option', { value: String(v) }, t))); vel.value = String(voz.velocidade); vel.onchange = () => { voz.velocidade = Number(vel.value); };
    const escrever = el('button', {}, Object.keys(falas).length ? 'Escrever as falas de novo' : 'Escrever as falas');
    escrever.onclick = async () => { escrever.disabled = true; escrever.textContent = 'Escrevendo as falas…';
      try { await api(`/api/projeto/${id}/roteiro`, { method: 'PUT', body: roteiro() }); const x = await api(`/api/projeto/${id}/falas`, { method: 'POST' }); falas = { ...(x.roteiro.falas || {}) }; desenhaVoz(); }
      catch (e) { nar.append(balao('erro', e.message)); escrever.disabled = false; escrever.textContent = 'Escrever as falas'; } };
    nar.append(el('label', { class: 'campo' }, 'Voz', qual), el('label', { class: 'campo' }, 'Ritmo', vel),
      el('p', { class: 'sub' }, 'Uma fala curta por cena (deixe em branco onde só o som basta). Se a fala for mais longa que a cena, a cena estica até o limite dela.'), escrever);
    const tab = el('div', { class: 'falas' });
    for (const c of s.minutagem.cenas.filter(x => x.ligada)) {
      const i = el('input', { class: 'coment', maxlength: String(estadoVoz.limite || 160), placeholder: 'sem fala', value: falas[c.id] || '' }), n = el('small', {}, '');
      const conta = () => { n.textContent = `${i.value.length}/${cabe(c)}`; n.className = i.value.length > cabe(c) ? 'passou' : ''; };
      i.oninput = () => { if (i.value.trim()) falas[c.id] = i.value; else delete falas[c.id]; conta(); }; conta();
      tab.append(el('div', { class: 'fala' }, el('span', {}, c.rotulo), i, n));
    }
    nar.append(tab);
  };
  const roteiro = () => ({ ...r, musica: { dor: dor.value, virada: virada.value }, falas, voz });
  desenhaVoz();
  const ouvir = el('button', {}, '♪ Ouvir o som'), gerar = el('button', { class: 'primario' }, 'Gerar vídeo'), voltar = el('button', {}, 'Mudar o roteiro');
  const area = el('div', { class: 'previa' });
  card.append(area, el('div', { class: 'acoes' }, ouvir, gerar, voltar, el('small', { class: 'sub' }, 'O som leva alguns segundos · o vídeo final ~1 min neste Mac.')));
  corpoP(card);
  let t = null; const trava = v => { ouvir.disabled = gerar.disabled = voltar.disabled = v; };
  ouvir.onclick = async () => {
    trava(true); area.replaceChildren(el('span', { class: 'pensando' }, voz.ligada && Object.keys(falas).length ? 'Gravando as falas e fazendo a trilha e os efeitos…' : 'Fazendo a trilha e os efeitos…'), el('pre', { class: 'log' }));
    try { await api(`/api/projeto/${id}/roteiro`, { method: 'PUT', body: roteiro() }); await api(`/api/projeto/${id}/som`, { method: 'POST' }); }
    catch (e) { area.replaceChildren(balao('erro', e.message)); trava(false); return; }
    t = setInterval(async () => {
      const x = await api(`/api/projeto/${id}`).catch(() => null), j = x?.job; if (!j?.som) return;
      area.querySelector('pre')?.replaceChildren(document.createTextNode(`${FASES[j.fase] || j.fase}\n${j.log.slice(-3).join('\n')}`));
      if (j.erro) { clearInterval(t); area.replaceChildren(balao('erro', 'O som não saiu: ' + j.erro)); trava(false); }
      if (j.pronto) { clearInterval(t); trava(false); ouvir.textContent = '♪ Ouvir de novo'; s.minutagem = x.minutagem; if (x.roteiro?.tempos) r.tempos = x.roteiro.tempos; else delete r.tempos;
        const u = x.voz?.ultima; area.replaceChildren(...tocador(id, x.minutagem, u), ...(u?.avisos || []).map(a => balao('erro', a))); }
    }, 1200);
  };
  gerar.onclick = async () => { trava(true); clearInterval(t);
    try { await api(`/api/projeto/${id}/roteiro`, { method: 'PUT', body: roteiro() }); await api(`/api/projeto/${id}/gerar`, { method: 'POST' });
      card.classList.remove('aguardando'); card.querySelector('.selo').textContent = 'Aprovado'; desenhaEtapas(NA.render, NA.render); acompanhar(id);
    } catch (e) { corpoP(balao('erro', e.message)); trava(false); } };
  voltar.onclick = async () => { trava(true); clearInterval(t);
    try { const x = await api(`/api/projeto/${id}/roteiro?aprovar=0`, { method: 'PUT', body: roteiro() }); card.remove(); desenhaEtapas(NA.roteiro, NA.roteiro); mostraRoteiro(id, x.roteiro, s.cenas); }
    catch (e) { corpoP(balao('erro', e.message)); trava(false); } };
}
// o som com a régua das cenas: clicar numa cena leva o som até ela; a cena que está tocando fica marcada
function tocador(id, m, narr = null) {
  const a = el('audio', { src: `/projetos/${id}/out/som.mp3?v=${Date.now()}`, controls: '', class: 'som' });
  const com = narr?.falas?.length ? `trilha, efeitos e ${narr.falas.length} fala${narr.falas.length > 1 ? 's' : ''}` : 'trilha e efeitos';
  if (!m) return [el('h5', {}, `Som do vídeo (${com})`), a];
  const on = m.cenas.filter(c => c.ligada), agora = el('p', { class: 'sub' }, '');
  const regua = el('div', { class: 'regua' }, on.map(c => { const b = el('button', { class: `trecho p-${c.parte}`, style: `flex:${c.dur} 1 0`, title: `${relogio(c.ini)} · ${c.rotulo} (${seg(c.dur)})` }, c.rotulo); b.onclick = () => { a.currentTime = c.ini; a.play(); }; c.b = b; return b; }));
  a.addEventListener('timeupdate', () => { const c = on.findLast(x => a.currentTime >= x.ini) || on[0]; for (const x of on) x.b.classList.toggle('tocando', x === c); agora.textContent = `${relogio(a.currentTime)} · ${c.rotulo}`; });
  return [el('h5', {}, `Som do vídeo (${seg(m.total)} · ${com}) · clique numa cena para ouvir a partir dela`), a, regua, agora];
}

// ——— roteiro de motores novos: textos editáveis, cenas liga/desliga ———
function mostraRoteiroGenerico(id, r, card) {
  const boxes = {}; const edit = []; const texto = (rot, obj, k) => { const i = el('input', { class: 'coment', value: obj[k] }); edit.push(() => { obj[k] = i.value; }); card.append(el('label', { class: 'campo' }, rot, i)); };
  if (r.cenas && Object.keys(r.cenas).length) { card.append(el('h5', {}, 'Cenas (desmarque para tirar)'));
    for (const k of Object.keys(r.cenas)) { const cb = el('input', { type: 'checkbox' }); cb.checked = r.cenas[k] !== false; boxes[k] = cb; edit.push(() => { r.cenas[k] = cb.checked; }); card.append(el('label', { class: 'cena' }, cb, ' ', k)); } }
  card.append(el('h5', {}, 'Textos dentro da cena'));
  for (const [k, v] of Object.entries(r.textos || {})) { if (k === 'ordem') continue;
    if (Array.isArray(v)) v.forEach((_, i) => typeof v[i] === 'string' && texto(`${k} ${i + 1}`, v, i)); else if (typeof v === 'string') texto(k, r.textos, k); }
  card.append(r.textos?.ordem ? el('p', {}, el('b', {}, 'Frase que o dono digita: '), r.textos.ordem) : '', el('p', {}, `Música: ${r.musica?.dor} (a dor) → ${r.musica?.virada} (a virada)`));
  if (r.naoDaAinda?.length) card.append(el('div', { class: 'aviso' }, el('b', {}, 'O motor ainda não faz (fica de fora): '), r.naoDaAinda.join(' · '), atual?.cenario?.estado === 'pronto' ? '' : [el('br'), linkCenario(id, 'Criar um cenário próprio para esta história, que mostre isto')]));
  const gerar = el('button', { class: 'primario' }, 'Aprovar roteiro'), refazer = el('button', {}, 'Refazer roteiro');
  const mt = tabelaMinutagem(id, r, boxes, () => { edit.forEach(f => f()); return r; }); card.append(mt.caixa);
  const coleta = () => { edit.forEach(f => f()); r.tempos = mt.tempos(); return r; };
  card.append(el('div', { class: 'acoes' }, botaoPrevia(id, coleta, card), gerar, refazer)); corpoP(card);
  refazer.onclick = () => { card.remove(); montarRoteiro(id); };
  gerar.onclick = async () => { gerar.disabled = refazer.disabled = true;
    try { await api(`/api/projeto/${id}/roteiro?aprovar=1`, { method: 'PUT', body: coleta() });
      card.remove(); desenhaEtapas(NA.audio, NA.audio); mostraAudio(id);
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
