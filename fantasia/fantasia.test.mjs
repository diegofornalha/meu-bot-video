// Testes do Estúdio de fantasia que não precisam do Blender, do agente nem de rede (rodam no checar.sh e na esteira).
import test from 'node:test'; import assert from 'node:assert/strict';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { BASES, PALCO, DURACAO, FERRAMENTAS, ROTULOS_DA_FICHA, pastasDeLeitura, validaPedido, validaFicha, validaResposta, prepararPasta, pastaDaCena, lerPlanos, meiosDosPlanos, gradeDaFolha, promptFicha, promptConstruir, promptAjuste, promptCorrecao, contrato } from './roteiro.mjs';
import { argumentosDoPalco } from '../cinema/blender.mjs';

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'fantasia-'));
const ficha = { base: 'quarto', titulo: 'O feitiço', historia: 'a aprendiz tenta um feitiço e dá certo', elenco: 'aprendiz: cabelo curto, chapéu de bruxa', cenario: 'quarto de poções', planos: '0–4 s · aberto · ela chega\n4–8 s · perto · o feitiço\n8–12 s · aberto · comemora', luz: 'velas' };
const py = f => fs.readFileSync(path.join(AQUI, 'base', f), 'utf8');

test('cada ponto de partida tem uma cena de exemplo com montar(ctx), planos e bonecos da biblioteca', () => {
  for (const id of Object.keys(BASES)) {
    const ex = fs.readFileSync(path.join(AQUI, 'exemplos', `${id}.py`), 'utf8');
    assert.match(ex, /^def montar\(ctx\):/m); assert.match(ex, /planos\.plano\(/); assert.match(ex, /boneco\(/);
    assert.doesNotMatch(ex, /mbv\.camera\(|mbv\.texto\(/, 'o exemplo não cria câmera nem texto por fora');
  }
});
test('o palco deste Estúdio existe e é o que o Blender recebe quando MBV_PALCO aponta para ele', () => {
  assert.ok(fs.existsSync(PALCO));
  const antes = process.env.MBV_PALCO;
  try {
    process.env.MBV_PALCO = PALCO; assert.ok(argumentosDoPalco({ cena: '/x', modo: 'foto' }).includes(PALCO));
    delete process.env.MBV_PALCO; assert.ok(argumentosDoPalco({ cena: '/x', modo: 'foto' }).some(a => a.endsWith(path.join('cinema', 'base', 'palco.py'))));
  } finally { if (antes === undefined) delete process.env.MBV_PALCO; else process.env.MBV_PALCO = antes; }
});
test('o agente nunca recebe o Blender, o Python nem um Bash solto, e lê a biblioteca daqui e o mbv do cinema', () => {
  const f = FERRAMENTAS.split(',');
  assert.ok(f.includes('Bash(node foto.mjs:*)'));
  for (const x of f) { assert.notEqual(x, 'Bash'); assert.doesNotMatch(x, /blender|python|Bash\(\*|Bash\(node:\*\)|WebFetch|WebSearch/i); }
  const l = pastasDeLeitura(); assert.ok(l.includes(AQUI)); assert.ok(l.some(d => fs.existsSync(path.join(d, 'mbv.py'))));
});
test('pedido: frase curta é recusada; formato e duração caem nos padrões e nos limites', () => {
  assert.throws(() => validaPedido({ pedido: 'oi' }), /uma frase/);
  const p = validaPedido({ pedido: 'uma bruxa faz um feitiço', formato: 'nao-existe', duracao: 99 }, { formato: 'vertical' });
  assert.equal(p.formato, 'vertical'); assert.equal(p.duracao, DURACAO.max); assert.equal(p.largura, 1080); assert.equal(p.altura, 1920);
  assert.equal(validaPedido({ pedido: 'uma bruxa faz um feitiço', duracao: 1 }).duracao, DURACAO.min);
  assert.equal(validaPedido({ pedido: 'uma bruxa faz um feitiço' }).formato, 'horizontal');
});
test('roteiro: precisa da história e dos planos; base desconhecida vira interior; campos são cortados', () => {
  assert.throws(() => validaFicha({ titulo: 'x', historia: 'h' }), /história e os planos/);
  const f = validaFicha({ ...ficha, base: 'lua', elenco: 'x'.repeat(5000) });
  assert.equal(f.base, 'quarto'); assert.equal(f.elenco.length, 1600); assert.equal(f.titulo, 'O feitiço');
  assert.deepEqual(Object.keys(ROTULOS_DA_FICHA), ['historia', 'elenco', 'cenario', 'planos', 'luz']);
});
test('os prompts levam o pedido, o roteiro, o catálogo de peças e a regra de não copiar personagem', () => {
  const p = { ...validaPedido({ pedido: 'uma bruxa faz um feitiço no quarto' }), ficha: validaFicha(ficha) };
  const a = promptFicha(p, { gostos: 'zero texto', dica: 'mais engraçado' });
  for (const x of ['uma bruxa faz um feitiço', 'espetado', 'caldeirão', 'mais engraçado', 'zero texto', '`castelo`', 'que já existe']) assert.ok(a.includes(x), `falta "${x}" no prompt do roteiro`);
  const b = promptConstruir(p, { contrato: contrato() });
  for (const x of ['O feitiço', 'a aprendiz tenta um feitiço', 'MANUAL.md', 'node foto.mjs --folha 6', 'Planos sem buraco', 'nunca de costas']) assert.ok(b.includes(x), `falta "${x}" no prompt de construir`);
  assert.ok(promptAjuste(p, 'túnica verde').includes('túnica verde')); assert.ok(promptAjuste(p, 'x', { conversaNova: true, contrato: 'c' }).includes('já está nesta pasta'));
  assert.ok(promptCorrecao(['plano com buraco']).includes('- plano com buraco'));
});
test('resposta de quem construiu: cenas fora da duração são acertadas e o título cai no do roteiro', () => {
  const p = { pedido: 'uma bruxa', duracao: 12, ficha: validaFicha(ficha) };
  const r = validaResposta({ resumo: 'r', cenas: [{ de: 0, ate: 4, o_que: 'chega' }, { de: 4, ate: 99, o_que: 'feitiço' }, { de: 5, ate: 5, o_que: 'vazia' }] }, p);
  assert.equal(r.titulo, 'O feitiço'); assert.equal(r.cenas.length, 2); assert.equal(r.cenas[1].ate, 12);
  assert.equal(validaResposta({}, p).cenas.length, 0);
});
test('a pasta da cena nasce com o exemplo da base e um foto.mjs que aponta para o palco daqui', () => {
  const d = tmp();
  try {
    const cena = prepararPasta({ ficha: { base: 'castelo' } }, d);
    assert.equal(cena, pastaDaCena(d));
    assert.match(fs.readFileSync(path.join(cena, 'cena.py'), 'utf8'), /pátio do castelo/);
    const foto = fs.readFileSync(path.join(cena, 'foto.mjs'), 'utf8');
    assert.ok(foto.includes(JSON.stringify(PALCO))); assert.match(foto, /MBV_FOTO = '1'/); assert.match(foto, /cinema\/blender\.mjs/);
    fs.writeFileSync(path.join(cena, 'cena.py'), '# minha cena'); prepararPasta({ ficha: { base: 'quarto' } }, d);
    assert.equal(fs.readFileSync(path.join(cena, 'cena.py'), 'utf8'), '# minha cena', 'a cena que já existe não é trocada pelo exemplo');
  } finally { fs.rmSync(d, { recursive: true, force: true }); }
});
test('folha de teste: um instante no meio de cada plano e uma grade que cabe', () => {
  const d = tmp();
  try {
    assert.deepEqual(lerPlanos(d), []);
    fs.writeFileSync(path.join(d, 'planos.json'), JSON.stringify([{ de: 0, ate: 3 }, { de: 3, ate: 5.5 }, { de: 5.5, ate: 12 }, { de: 4, ate: 2 }, { de: 'x', ate: 1 }]));
    const pl = lerPlanos(d); assert.equal(pl.length, 3);
    assert.deepEqual(meiosDosPlanos(pl, 12), [1.5, 4.25, 8.75]);
  } finally { fs.rmSync(d, { recursive: true, force: true }); }
  assert.deepEqual(gradeDaFolha(1, true), [1, 1]); assert.deepEqual(gradeDaFolha(4, true), [2, 2]); assert.deepEqual(gradeDaFolha(5, true), [3, 2]); assert.deepEqual(gradeDaFolha(6, true), [3, 2]);
  assert.deepEqual(gradeDaFolha(4, false), [3, 2]); assert.deepEqual(gradeDaFolha(2, false), [2, 1]);
});
test('o catálogo que o roteiro promete é o que a biblioteca tem', () => {
  const a = promptFicha({ ...validaPedido({ pedido: 'uma bruxa faz um feitiço' }) });
  const lista = nome => [...new RegExp(`^${nome} = \\(([^)]*)\\)`, 'm').exec(py('boneco.py'))[1].matchAll(/'([^']+)'/g)].map(m => m[1]);
  for (const x of [...lista('CABELOS'), ...lista('CHAPEUS').filter(c => c !== 'orelhas'), ...lista('TUNICAS'), ...lista('ACESSORIOS')]) assert.ok(a.includes(x), `o roteiro não cita a peça "${x}"`);
  for (const x of [.../^EXPRESSOES = \(([^)]*)\)/m.exec(py('rosto.py'))[1].matchAll(/'([^']+)'/g)].map(m => m[1])) assert.ok(a.includes(x), `o roteiro não cita o rosto "${x}"`);
  const manual = fs.readFileSync(path.join(AQUI, 'MANUAL.md'), 'utf8'), ctr = contrato();
  for (const f of [...py('boneco.py').matchAll(/^    def ([a-z]\w+)\(self/gm)].map(m => m[1]).filter(n => !['onde', 'cabeca_em', 'rosto_em', 'posar'].includes(n))) assert.ok(manual.includes(f), `o manual não cita o gesto ${f}`);
  for (const [arq, fora] of [['cenario.py', []], ['efeitos.py', []]]) for (const f of [...py(arq).matchAll(/^def ([a-z]\w+)\(/gm)].map(m => m[1]).filter(n => !fora.includes(n))) assert.ok(ctr.includes(`\`${f}\``), `o contrato não cita ${arq.replace('.py', '')}.${f}`);
});
