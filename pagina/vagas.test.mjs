// Testes da fila de montagens do Estúdio de vídeo (sem disco, agente nem render; rodam no checar.sh).
import test from 'node:test'; import assert from 'node:assert/strict';
import { limite, emOrdem, quemEntra, naFrente, faseDaFila, lerFila } from './vagas.mjs';

test('limite: padrão 2, de 1 a 3, e valor sem sentido cai no padrão', () => {
  for (const v of [undefined, null, '', 'abc', 0, -1, NaN]) assert.equal(limite(v), 2);
  assert.equal(limite(1), 1); assert.equal(limite('1'), 1); assert.equal(limite(3), 3); assert.equal(limite(9), 3); assert.equal(limite(2.4), 2);
});
test('quem entra: os mais antigos primeiro, só até encher as vagas', () => {
  const fila = [{ slug: 'c', pedidoEm: 30 }, { slug: 'a', pedidoEm: 10 }, { slug: 'b', pedidoEm: 20 }];
  assert.deepEqual(emOrdem(fila).map(x => x.slug), ['a', 'b', 'c']);
  assert.deepEqual(quemEntra(fila, 2, 2), []);
  assert.deepEqual(quemEntra(fila, 1, 2), ['a']);
  assert.deepEqual(quemEntra(fila, 0, 2), ['a', 'b']);
  assert.deepEqual(quemEntra(fila, 0, 1), ['a']);          // limite 1: o comportamento de antes, um por vez
  assert.deepEqual(quemEntra(fila, 5, 2), []);             // mais ativos que o limite (o limite baixou no meio): ninguém entra
  assert.deepEqual(quemEntra([], 0, 2), []);
});
test('na frente: conta quem está em produção e quem chegou antes; o texto da fase acompanha', () => {
  const fila = [{ slug: 'b', pedidoEm: 20 }, { slug: 'a', pedidoEm: 10 }];
  assert.equal(naFrente(fila, 'a', 2), 2); assert.equal(naFrente(fila, 'b', 2), 3); assert.equal(naFrente(fila, 'x', 2), 0);
  assert.equal(faseDaFila(1), 'na fila (1 montagem na frente)'); assert.equal(faseDaFila(3), 'na fila (3 montagens na frente)'); assert.match(faseDaFila(0), /^na fila/);
});
test('arquivo da fila: lixo vira lista vazia; repetido e slug estranho saem; volta em ordem de chegada', () => {
  assert.deepEqual(lerFila('não é json'), []); assert.deepEqual(lerFila('{"a":1}'), []); assert.deepEqual(lerFila(''), []);
  const l = lerFila(JSON.stringify([{ slug: 'b', pedidoEm: 20 }, { slug: '../fora', pedidoEm: 1 }, { slug: 'a', pedidoEm: 10 }, { slug: 'b', pedidoEm: 5 }, null, { pedidoEm: 3 }]));
  assert.deepEqual(l, [{ slug: 'a', pedidoEm: 10 }, { slug: 'b', pedidoEm: 20 }]);
});
