// Testes da janela em que o Estúdio trabalha (node --test tela/*.test.mjs): um controle de mentira no lugar do app.
import test from 'node:test'; import assert from 'node:assert/strict';
import { abrirJanela, MAQUINA_FIXA, PORTAS } from './controle.mjs';

/** Controle de mentira: `janelas` é o que o `app` devolve; `abrir(maquina, janelas)` faz o papel do janela_abrir. */
function falso(app, janelas, abrir = (m, js) => { if (!js.some(j => j.maquina === m)) js.push({ maquina: m, foco: false }); }) {
  const chamadas = [];
  return { app, chamadas, janelas, async chama(nome, args) {
    chamadas.push([nome, args]);
    if (nome === 'app') return { app, janelas: janelas.map(j => ({ ...j })) };
    if (nome === 'janela_abrir') { abrir(args.maquina, janelas); return 'ok'; }
    throw new Error(`ferramenta inesperada: ${nome}`);
  } };
}
const pedidos = c => c.chamadas.filter(([n]) => n === 'janela_abrir').map(([, a]) => a.maquina);
const recusa = fixa => (m, js) => { if (m !== fixa) throw new Error(`janela_abrir: este app só abre a máquina "${fixa}"`); if (!js.length) js.push({ maquina: fixa, foco: true }); };

test('o app compartilhado é de máquina fixa e tem porta', () => {
  assert.ok(MAQUINA_FIXA.has('meu-bot-compartilhado-staging'));
  for (const a of MAQUINA_FIXA) assert.ok(PORTAS[a], `${a} sem porta`);
});

test('máquina fixa com a janela aberta: usa a janela dele e não pede nenhuma', async () => {
  const c = falso('meu-bot-compartilhado-staging', [{ maquina: 'meu-box-compartilhado', foco: true }], () => { throw new Error('não era para pedir janela'); });
  assert.equal(await abrirJanela(c, 'local'), 'meu-box-compartilhado');
  assert.deepEqual(pedidos(c), []);
  assert.deepEqual(c.janelas, [{ maquina: 'meu-box-compartilhado', foco: true }]);
});

test('máquina fixa com mais de uma janela: fica com a que está em foco', async () => {
  const c = falso('meu-bot-compartilhado-staging', [{ maquina: 'a', foco: false }, { maquina: 'b', foco: true }]);
  assert.equal(await abrirJanela(c), 'b');
  assert.deepEqual(pedidos(c), []);
});

test('máquina fixa sem janela nenhuma: a recusa diz a máquina e é essa que abre', async () => {
  const c = falso('meu-bot-compartilhado-staging', [], recusa('meu-box-compartilhado'));
  assert.equal(await abrirJanela(c, 'local'), 'meu-box-compartilhado');
  assert.deepEqual(pedidos(c), ['local', 'meu-box-compartilhado']);
  assert.deepEqual(c.janelas.map(j => j.maquina), ['meu-box-compartilhado']);
});

test('app de máquina fixa fora da lista: a recusa basta, sem pedir a janela que já está aberta', async () => {
  const c = falso('meu-bot-outro-staging', [{ maquina: 'meu-box-x', foco: true }], recusa('meu-box-x'));
  assert.equal(await abrirJanela(c, 'local'), 'meu-box-x');
  assert.deepEqual(pedidos(c), ['local']);
});

test('app comum: pede a janela local, como sempre', async () => {
  const c = falso('meu-bot-staging', [{ maquina: 'local', foco: true }]);
  assert.equal(await abrirJanela(c), 'local');
  assert.deepEqual(pedidos(c), ['local']);
});

test('app comum só com janela remota aberta: abre a local e grava nela', async () => {
  const c = falso('meu-bot-staging', [{ maquina: 'meu-box-1', foco: true }]);
  assert.equal(await abrirJanela(c, 'local'), 'local');
  assert.deepEqual(pedidos(c), ['local']);
});

test('app que responde ok mas fica em outra janela (build antigo): vale a que ele tem', async () => {
  const c = falso('meu-bot-outro-staging', [{ maquina: 'meu-box-x', foco: true }], () => {});
  assert.equal(await abrirJanela(c, 'local'), 'meu-box-x');
});

test('outro erro do janela_abrir sobe como veio', async () => {
  const c = falso('meu-bot-staging', [], () => { throw new Error('janela_abrir: máquina desconhecida'); });
  await assert.rejects(abrirJanela(c, 'nao-existe'), /máquina desconhecida/);
});
