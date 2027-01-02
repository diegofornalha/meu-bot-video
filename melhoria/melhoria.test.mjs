// Testes do Estúdio de melhoria sem Chrome, rede nem agente: node --test melhoria/*.test.mjs
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { separarPedido, validaPedido, promptEfeito, validaResposta } from './pedido.mjs';
import { configDoPalco, julgar, instantesDaConferencia } from './palco.mjs';
import { retratar, restaurar } from './guarda.mjs';
import { lerArgs } from './foto.mjs';

const PIER = `Melhore a cena atual do Three.js sem alterar a composição nem o movimento da câmera.
Primeiro, salve uma captura de tela do estado atual.
① Coloque árvores fora da tela e projete no chão apenas as sombras.
② Varie a largura e os danos de cada tábua do píer. Faça com que as marcas de umidade se estendam.
③ Reflita o céu e a paisagem na água.
④ Mude o foco lentamente do carrilhão para o píer.
Não mude tudo de uma vez; implemente na ordem, começando por ①. Cada efeito pode ser desativado.`;

test('o pedido com ①②③④ vira quatro efeitos na ordem, e o resto são regras', () => {
  const r = separarPedido(PIER); assert.equal(r.efeitos.length, 4); assert.match(r.efeitos[0], /^Coloque árvores/); assert.match(r.efeitos[1], /umidade se estendam\.$/); assert.match(r.efeitos[3], /^Mude o foco/);
  assert.match(r.regras, /sem alterar a composição/); assert.match(r.regras, /começando por ①/);
});
test('outras listas, continuação de item, itens na mesma linha e texto sem lista', () => {
  assert.deepEqual(separarPedido('Regras\n1. névoa no vale\n   bem rasteira\n2) luz quente').efeitos, ['névoa no vale bem rasteira', 'luz quente']);
  assert.deepEqual(separarPedido('- chuva fina\n- poças').efeitos, ['chuva fina', 'poças']);
  assert.deepEqual(separarPedido('① Chuva fina. ② Poças no chão.').efeitos, ['Chuva fina.', 'Poças no chão.']);
  assert.deepEqual(separarPedido('deixe a água mais viva'), { regras: '', efeitos: ['deixe a água mais viva'] }); assert.deepEqual(separarPedido('  ').efeitos, []);
  assert.deepEqual(separarPedido('1.5 segundos de chuva no fim').efeitos, ['1.5 segundos de chuva no fim']);
});
test('validaPedido: aceita a lista conferida pela pessoa, acerta o instante e recusa o vazio', () => {
  const p = validaPedido({ efeitos: ['chuva fina', ' '], regras: 'sem mexer na câmera', instante: 99 }, 10); assert.equal(p.efeitos.length, 1); assert.equal(p.instante, 5); assert.equal(p.efeitos[0].estado, 'espera');
  assert.throws(() => validaPedido({ efeitos: [] }, 10), /diga o que melhorar/); assert.throws(() => validaPedido({ efeitos: Array(13).fill('chuva') }, 10), /máximo/);
});
test('o agente recebe um efeito só e sabe que os outros não são dele', () => {
  const p = { ...validaPedido({ pedido: PIER }, 10), largura: 1920, altura: 1080, duracao: 10 }; p.efeitos[0].estado = 'feito';
  const t = promptEfeito(p, p.efeitos[1], { contrato: 'CONTRATO', arquivo: 'efeitos/02.js', three: '/t' }); assert.match(t, /o 2, e só ele\nVarie a largura/); assert.match(t, /1\. Coloque árvores.*já feito/); assert.match(t, /3\. Reflita.*vem depois/); assert.match(t, /CONTRATO/);
  assert.equal(validaResposta({}, { nome: 'x' }).nome, 'x');
});
test('o palco só carrega efeitos prontos, com o que a pessoa deixou ligado', () => {
  const p = { largura: 10, altura: 10, fps: 30, duracao: 10, instante: 3, efeitos: [{ n: 1, nome: 'a', estado: 'feito', ligado: false }, { n: 2, nome: 'b', estado: 'espera' }] };
  assert.deepEqual(configDoPalco(p).efeitos, [{ n: 1, nome: 'a', arquivo: 'efeitos/01.js', ligadoNoInicio: false }]); assert.deepEqual(configDoPalco(p, { efeitos: [] }).efeitos, []); assert.deepEqual(instantesDaConferencia(p), [3, 1.5, 5, 8.5]);
});
test('a conferência reprova o que não desliga, não aparece, não se repete ou mexe na câmera', () => {
  const bom = { n: 1, desligado: [{ t: 0, parte: 0 }], ligado: [{ t: 0, parte: 0.2 }], repetido: { parte: 0 } }; assert.deepEqual(julgar(bom), []);
  assert.match(julgar({ ...bom, desligado: [{ t: 2, parte: 0.1 }] })[0], /desligado/); assert.match(julgar({ ...bom, ligado: [{ t: 0, parte: 0 }] })[0], /não muda a imagem/); assert.match(julgar({ ...bom, repetido: { parte: 0.1 } })[0], /mesmo instante/); assert.match(julgar({ ...bom, camera: [1] })[0], /câmera/); assert.deepEqual(julgar({ ...bom, camera: [2] }), []);
});
test('a guarda desfaz o que o agente mexe fora do efeito dele', () => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'guarda ')), w = (f, t) => { fs.mkdirSync(path.dirname(path.join(d, f)), { recursive: true }); fs.writeFileSync(path.join(d, f), t); }, l = f => fs.readFileSync(path.join(d, f), 'utf8');
  w('original/cena.js', 'A'); w('efeitos/01.js', 'B'); w('efeitos/02.js', ''); const r = retratar(d, ['efeitos/02.js']);
  w('original/cena.js', 'X'); fs.rmSync(path.join(d, 'efeitos/01.js')); w('efeitos/02.js', 'novo'); w('solto.js', '1'); w('fotos/a.png', '1');
  assert.deepEqual(restaurar(d, r, ['efeitos/02.js']).sort(), ['efeitos/01.js', 'original/cena.js', 'solto.js']); assert.equal(l('original/cena.js'), 'A'); assert.equal(l('efeitos/01.js'), 'B'); assert.equal(l('efeitos/02.js'), 'novo'); assert.ok(fs.existsSync(path.join(d, 'fotos/a.png'))); fs.rmSync(d, { recursive: true });
});
test('argumentos do foto.mjs', () => { const p = { duracao: 10, instante: 3 }; assert.deepEqual(lerArgs([], p), { instantes: [3], grande: false }); assert.deepEqual(lerArgs(['--t', '1,4', '--grande'], p), { instantes: [1, 4], grande: true }); assert.throws(() => lerArgs(['--t', '11'], p), /entre 0 e 10/); });
