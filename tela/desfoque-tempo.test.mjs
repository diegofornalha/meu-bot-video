// Testes da hora e do lugar do desfoque (node --test tela/*.test.mjs): uma faixa de tela de mentira, 100 linhas de
// altura, com o "dado" (um desenho de linhas claras e escuras) numa altura e o resto liso.
import test from 'node:test'; import assert from 'node:assert/strict';
import { trilhaDoDesfoque, semRepetidos, desfoquesDoVideo, QPS, LARG } from './desfoque-tempo.mjs';

const ALTURA = 100, FUNDO = 30;
/** Uma faixa: fundo liso, `outro` (um botão) e o dado (10 linhas) com o topo em `dado`; null = não está na tela. */
function tira({ dado = null, outro = null, ponteiro = false } = {}) {
  const q = new Uint8Array(LARG * ALTURA).fill(FUNDO);
  const pinta = (topo, linhas, cor) => { for (let l = 0; l < linhas; l++) for (let c = 0; c < LARG; c++) q[(topo + l) * LARG + c] = cor(l, c); };
  if (outro !== null) pinta(outro, 10, () => 120);
  if (dado !== null) pinta(dado, 10, (l, c) => ((l * 7 + c * 3) % 5 < 2 ? 220 : 60));
  if (ponteiro) pinta(dado ?? 0, 10, () => 255);
  return q;
}
/** `trechos` = [[segundos, opções da tira]]. */
const gravacao = trechos => trechos.flatMap(([s, o]) => Array.from({ length: Math.round(s * QPS) }, () => tira(o)));
/** A caixa do revisor sobre o dado com o topo na linha 40: centro 45%, altura 10%. */
const caixa = (ini, fim, y = 45) => ({ ini, fim, y, h: 10 });
const trilha = (q, c, o) => trilhaDoDesfoque(q, ALTURA, c, o);

test('o revisor começou 2 s cedo: o desfoque só entra quando o dado aparece', () => {
  // o caso do "Este computador": um botão na área até os 14 s, o caminho da pasta dali até o fim (21,4 s)
  const q = gravacao([[14, { outro: 40 }], [7.4, { dado: 40 }]]);
  assert.deepEqual(trilha(q, caixa(12, 21), { total: 21.4 }), { trechos: [{ ini: 13.8, fim: 21.4, y: 45 }], acertado: true });
});

test('o revisor acertou: nada muda além da folga', () => {
  const q = gravacao([[5, {}], [5, { dado: 40 }], [5, {}]]);
  assert.deepEqual(trilha(q, caixa(5, 10)).trechos, [{ ini: 4.8, fim: 10.2, y: 45 }]);
});

test('a tela rola e o dado sobe: o desfoque vai junto, sem deixar o dado à vista na troca', () => {
  // o caso do chat: o dado na linha 40 até os 6 s, sobe 1 linha por 1 s (uma mensagem chegou) e depois 8 (a resposta)
  const q = gravacao([[2, {}], [4, { dado: 40 }], [1, { dado: 39 }], [5, { dado: 31 }]]);
  const { trechos, acertado } = trilha(q, caixa(2, 6.5));
  assert.equal(acertado, true);
  assert.deepEqual(trechos, [{ ini: 1.8, fim: 6.2, y: 45 }, { ini: 5.8, fim: 7.2, y: 44 }, { ini: 6.8, fim: 12, y: 36 }], 'cada altura vira um trecho, com um quadro de sobra de cada lado da troca: o dado nunca fica sem desfoque');
});

test('o revisor só viu o dado depois da rolagem: a trilha volta até onde ele apareceu', () => {
  const q = gravacao([[2, {}], [4, { dado: 40 }], [6, { dado: 31 }]]);
  assert.deepEqual(trilha(q, caixa(6.5, 12, 36)).trechos, [{ ini: 1.8, fim: 6.2, y: 45 }, { ini: 5.8, fim: 12, y: 36 }]);
});

test('o ponteiro passa por cima por meio segundo: o desfoque não pisca', () => {
  const q = gravacao([[3, {}], [6, { dado: 40 }]]);
  for (let i = Math.round(5 * QPS); i < Math.round(5.6 * QPS); i++) q[i] = tira({ dado: 40, ponteiro: true });
  assert.deepEqual(trilha(q, caixa(3, 9)).trechos, [{ ini: 2.8, fim: 9, y: 45 }]);
});

test('no meio do trecho do revisor o dado some da conta por 2 s: a caixa dele fica (na dúvida, cobre)', () => {
  const q = gravacao([[2, {}], [3, { dado: 40 }], [2, { dado: 40, ponteiro: true }], [3, { dado: 40 }]]);
  assert.deepEqual(trilha(q, caixa(2, 10)).trechos, [{ ini: 1.8, fim: 10, y: 45 }]);
});

test('a borda só é aparada até 3 s: mais que isso não é erro de borda, e a caixa do revisor fica', () => {
  const q = gravacao([[6, { outro: 40 }], [9, { dado: 40 }]]);
  assert.equal(trilha(q, caixa(5, 15)).trechos[0].ini, 5.8, '1 s de borda: aparado');
  assert.equal(trilha(q, caixa(2, 15)).trechos[0].ini, 1.8, '4 s sem o dado: fica o que o revisor deu');
});

test('a área muda o tempo todo (digitação, vídeo): vale o que o revisor deu', () => {
  const q = Array.from({ length: 10 * QPS }, (_, i) => new Uint8Array(LARG * ALTURA).map((_, k) => (i * 37 + k * 11) % 256));
  assert.deepEqual(trilha(q, caixa(2, 8)), { trechos: [{ ini: 2, fim: 8, y: 45 }], acertado: false });
});

test('trecho curto demais para ler, ou fora da gravação: vale o revisor', () => {
  assert.equal(trilha(gravacao([[4, { dado: 40 }]]), caixa(1, 1.1)).acertado, false);
  assert.equal(trilha(gravacao([[4, { dado: 40 }]]), caixa(9, 12)).acertado, false);
});

test('o dado está na tela a gravação inteira: o desfoque também', () => {
  assert.deepEqual(trilha(gravacao([[8, { dado: 40 }]]), caixa(3, 6)).trechos, [{ ini: 0, fim: 8, y: 45 }]);
});

test('duas caixas do revisor para o mesmo dado viram uma trilha só', () => {
  const a = { x: 62, w: 52, h: 9, o_que: 'caminho' }, b = { x: 62.2, w: 52, h: 8.5, o_que: 'caminho, depois da rolagem' };
  const r = semRepetidos([{ ...a, ini: 13.8, fim: 21.2, y: 24.6 }, { ...a, ini: 22.2, fim: 41.5, y: 16.5 }, { ...b, ini: 13.8, fim: 21.2, y: 25.1 }, { ...b, ini: 22.2, fim: 41.5, y: 17 }, { x: 77, w: 16, h: 9, ini: 16, fim: 21, y: 41, o_que: 'nome' }]);
  assert.deepEqual(r.map(x => [x.ini, x.y, x.o_que]), [[13.8, 24.6, 'caminho'], [16, 41, 'nome'], [22.2, 16.5, 'caminho']]);
});

test('desfoquesDoVideo: desligado, o vídeo sai sem desfoque e cada dado vira aviso', () => {
  const b = [{ ini: 3, fim: 7, x: 30, y: 42, w: 20, h: 3, o_que: 'e-mail' }];
  assert.deepEqual(desfoquesDoVideo(b, false), { borroes: [], avisos: ['aparece sem desfoque: e-mail (3–7 s)'] });
  assert.deepEqual(desfoquesDoVideo(b, true), { borroes: b, avisos: [] });
  assert.deepEqual(desfoquesDoVideo(undefined, false), { borroes: [], avisos: [] });
});
