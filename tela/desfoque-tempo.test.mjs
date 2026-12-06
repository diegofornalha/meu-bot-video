// Testes da hora do desfoque (node --test tela/*.test.mjs): a área da caixa de mentira, um quadro por valor.
import test from 'node:test'; import assert from 'node:assert/strict';
import { horaDoDesfoque, QPS, LARG, ALT } from './desfoque-tempo.mjs';

const quadro = (v, mexe = 0) => { const q = new Uint8Array(LARG * ALT).fill(v); for (let i = 0; i < mexe; i++) q[i] = 255; return q; };
/** `trechos` = [[segundos, valor]]: a área mostra `valor` por `segundos`. */
const gravacao = trechos => trechos.flatMap(([s, v]) => Array.from({ length: Math.round(s * QPS) }, () => quadro(v)));

test('o revisor começou 2 s cedo: o desfoque só entra quando o dado aparece', () => {
  // o caso do "Este computador": outra coisa na área até os 14 s, o caminho da pasta dali até o fim (21,4 s)
  const q = gravacao([[14, 40], [7.4, 90]]);
  const h = horaDoDesfoque(q, { ini: 12, fim: 21 }, { total: 21.4 });
  assert.deepEqual(h, { ini: 13.8, fim: 21.4, acertado: true }, 'entra 0,2 s antes do dado e vai até o fim, onde o dado ainda está');
});

test('o revisor acertou: nada muda além da folga', () => {
  const q = gravacao([[5, 40], [5, 90], [5, 40]]);
  const h = horaDoDesfoque(q, { ini: 5, fim: 10 });
  assert.equal(h.ini, 4.8); assert.equal(h.fim, 10.2);
});

test('o dado some antes do que o revisor disse: o desfoque sai com ele', () => {
  const q = gravacao([[2, 40], [4, 90], [6, 40]]);
  const h = horaDoDesfoque(q, { ini: 2, fim: 9 });
  assert.equal(h.ini, 1.8); assert.equal(h.fim, 6.2);
});

test('o ponteiro passa por cima por meio segundo: o trecho não se parte', () => {
  const q = gravacao([[3, 40], [6, 90]]);
  for (let i = Math.round(5 * QPS); i < Math.round(5.6 * QPS); i++) q[i] = quadro(200);
  const h = horaDoDesfoque(q, { ini: 3, fim: 9 });
  assert.equal(h.ini, 2.8); assert.equal(h.fim, 9);
});

test('um ponto ou outro mudando (o ponteiro na beirada) ainda é o mesmo quadro', () => {
  const q = gravacao([[2, 40], [4, 90]]); q[15] = quadro(90, 20);
  assert.equal(horaDoDesfoque(q, { ini: 2, fim: 6 }).ini, 1.8);
});

test('a área muda o tempo todo (rolagem, digitação): vale o que o revisor deu', () => {
  const q = Array.from({ length: 10 * QPS }, (_, i) => quadro((i * 37) % 256));
  assert.deepEqual(horaDoDesfoque(q, { ini: 2, fim: 8 }), { ini: 2, fim: 8, acertado: false });
});

test('trecho curto demais para ler, ou fora da gravação: vale o revisor', () => {
  assert.equal(horaDoDesfoque(gravacao([[4, 40]]), { ini: 1, fim: 1.1 }).acertado, false);
  assert.equal(horaDoDesfoque(gravacao([[4, 40]]), { ini: 9, fim: 12 }).acertado, false);
});

test('o dado está na tela a gravação inteira: o desfoque também', () => {
  const h = horaDoDesfoque(gravacao([[8, 90]]), { ini: 3, fim: 6 });
  assert.equal(h.ini, 0); assert.equal(h.fim, 8);
});
