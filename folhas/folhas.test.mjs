// Testes do Estúdio de folhas que não precisam de Chrome, rede nem bibliotecas baixadas (rodam no checar.sh e na esteira).
import test from 'node:test'; import assert from 'node:assert/strict';
import { MOTORES, FORMATOS, QUADROS, SEGUNDOS_POR_QUADRO, validaPedido, instantesDe, grade, quadrosRepetidos, promptFolha, promptAjusteFolha, promptCorrecaoFolha, validaRespostaFolha, arquivoDaFolha, pastaDosQuadros, arquivoDoQuadro, nomeParaSalvar } from './folhas.mjs';
import { lerArgs, espalhados } from '../generativo/quadro.mjs';
import { acertaCfg } from '../generativo/render.mjs';

const pedido = (extra = {}) => validaPedido({ pedido: 'uma padaria abrindo de manhã', motor: 'ascii', formato: 'vertical', quadros: 6, ...extra });

test('motores: os que têm fotos da cena; o pixel art fica de fora', () => {
  assert.deepEqual(Object.keys(MOTORES).sort(), ['3dgs', 'ascii', 'misto', 'pilha']);
  assert.equal(validaPedido({ pedido: 'uma padaria abrindo de manhã', motor: 'pixel' }).motor, '3dgs');
  assert.equal(validaPedido({ pedido: 'uma padaria abrindo de manhã', motor: 'pixel' }, { motor: 'pilha' }).motor, 'pilha');
});

test('pedido: frase curta é recusada; quadros ficam de 2 a 12 e a cena dura 2 s por quadro', () => {
  assert.throws(() => validaPedido({ pedido: 'oi' }), /uma frase/);
  const p = pedido();
  assert.deepEqual([p.motor, p.formato, p.quadros, p.duracao, p.fps, p.largura, p.altura], ['ascii', 'vertical', 6, 6 * SEGUNDOS_POR_QUADRO, 30, 1080, 1920]);
  assert.equal(pedido({ quadros: 99 }).quadros, QUADROS.max); assert.equal(pedido({ quadros: 1 }).quadros, QUADROS.min);
  assert.equal(pedido({ quadros: 'x' }).quadros, QUADROS.padrao);
  assert.equal(validaPedido({ pedido: 'uma padaria abrindo de manhã' }, { quadros: 9, formato: 'horizontal' }).quadros, 9);
  assert.equal(validaPedido({ pedido: 'uma padaria abrindo de manhã', formato: 'nada' }, { formato: 'horizontal' }).largura, FORMATOS.horizontal.largura);
});

test('o projeto de uma folha serve ao foto.mjs do agente: --folha <n> mostra os mesmos instantes da entrega', () => {
  for (const n of [2, 5, 6, 12]) {
    const p = pedido({ quadros: n }), cfg = acertaCfg(p);
    assert.equal(cfg.duracao, p.duracao);
    assert.deepEqual(instantesDe(p), espalhados(lerArgs(['--folha', String(n)], cfg.duracao).folha, cfg.duracao));
    assert.equal(instantesDe(p).length, n);
    assert.ok(instantesDe(p).every(t => t > 0 && t < p.duracao));
  }
  assert.deepEqual(instantesDe(pedido({ quadros: 3 })), [1, 3, 5]);
});

test('grade: cabe todo quadro, em pé até 6 por linha e deitado até 3', () => {
  for (let n = QUADROS.min; n <= QUADROS.max; n++) for (const f of Object.values(FORMATOS)) {
    const g = grade(n, f.largura, f.altura);
    assert.ok(g.colunas * g.linhas >= n, `${n} quadros cabem`); assert.ok(g.colunas * (g.linhas - 1) < n, `${n} quadros sem linha vazia`);
    assert.ok(g.colunas <= (f.altura > f.largura ? 6 : 3));
    assert.equal(g.larguraDoQuadro, f.altura > f.largura ? 540 : 960);
  }
  assert.deepEqual(grade(6, 1080, 1920), { colunas: 6, linhas: 1, larguraDoQuadro: 540 });
  assert.deepEqual(grade(12, 1080, 1920), { colunas: 6, linhas: 2, larguraDoQuadro: 540 });
  assert.deepEqual(grade(8, 1080, 1920), { colunas: 4, linhas: 2, larguraDoQuadro: 540 });
  assert.deepEqual(grade(4, 1920, 1080), { colunas: 2, linhas: 2, larguraDoQuadro: 960 });
  assert.deepEqual(grade(6, 1080, 1080), { colunas: 3, linhas: 2, larguraDoQuadro: 960 });
});

test('quadro repetido reprova, dizendo quais', () => {
  assert.deepEqual(quadrosRepetidos([{}, { igualAoAnterior: false }, { igualAoAnterior: false }]), []);
  const r = quadrosRepetidos([{ igualAoAnterior: false }, { igualAoAnterior: true }, { igualAoAnterior: false }, { igualAoAnterior: true }]);
  assert.equal(r.length, 2); assert.match(r[0], /quadros 1 e 2/); assert.match(r[1], /quadros 3 e 4/);
});

test('prompt: fala de folha e de quadros, com os instantes, o contrato e a foto certa; não promete vídeo', () => {
  const p = pedido(), t = promptFolha(p, { contrato: 'CONTRATO-AQUI', produto: 'FATOS-AQUI' });
  for (const x of ['uma padaria abrindo de manhã', '6 quadros', '1080 × 1920', 'CONTRATO-AQUI', 'FATOS-AQUI', 'node foto.mjs --folha 6', 'quadro 1: 1 s', 'quadro 6: 11 s', 'Não há vídeo', '"quadros"']) assert.ok(t.includes(x), x);
  assert.ok(!t.includes('"cenas"')); assert.ok(!/MP4|renderiz/i.test(t.replace('CONTRATO-AQUI', '')));
  assert.ok(!promptFolha(p, { contrato: 'C' }).includes('Fatos do produto'));
  assert.ok(promptFolha(pedido({ quadros: 9 }), { contrato: 'C' }).includes('node foto.mjs --folha 9'));
});

test('prompt por motor: o combinado pede os três visuais; o sprite stacking traz a skill e os comandos dele', () => {
  assert.match(promptFolha(pedido({ motor: 'misto' }), { contrato: 'C' }), /visual\(t\)/);
  assert.ok(!/visual\(t\)/.test(promptFolha(pedido(), { contrato: 'C' })));
  const t = promptFolha(pedido({ motor: 'pilha' }), { contrato: 'C' });
  assert.match(t, /SKILL\.md/); assert.match(t, /node fatiar\.mjs/); assert.match(t, /node py\.mjs/); assert.match(t, /Não use `cd`/);
  assert.ok(!/SKILL\.md/.test(promptFolha(pedido(), { contrato: 'C' })));
});

test('ajuste e correção: na conversa nova o ajuste leva o prompt inteiro e o resumo; os dois pedem a resposta no formato', () => {
  const p = { ...pedido(), resumo: 'RESUMO-AQUI' };
  const curto = promptAjusteFolha(p, 'o quadro 3 mais de perto', { contrato: 'C' });
  assert.match(curto, /o quadro 3 mais de perto/); assert.ok(!curto.includes('## O contrato')); assert.ok(curto.includes('"quadros"'));
  const novo = promptAjusteFolha(p, 'o quadro 3 mais de perto', { conversaNova: true, contrato: 'CONTRATO-AQUI' });
  for (const x of ['CONTRATO-AQUI', 'RESUMO-AQUI', 'o quadro 3 mais de perto', 'O que já existe']) assert.ok(novo.includes(x), x);
  const c = promptCorrecaoFolha(p, ['quadro preto em 3,0 s', 'os quadros 1 e 2 saíram idênticos']);
  assert.match(c, /- quadro preto em 3,0 s\n- os quadros 1 e 2/); assert.ok(c.includes('node foto.mjs --folha 6')); assert.ok(c.includes('"quadros"'));
});

test('resposta do agente: uma legenda por quadro, pelo número; o que falta fica vazio', () => {
  const p = pedido({ quadros: 4 });
  const r = validaRespostaFolha({ titulo: ' Padaria ', resumo: 'abre', quadros: [{ n: 2, o_que: 'forno' }, { n: 1, o_que: 'rua escura' }, { n: 9, o_que: 'fora' }, { n: 2, o_que: 'repetido' }, { o_que: 'sem número, vale a posição' }], faltou: '' }, p);
  assert.equal(r.titulo, 'Padaria'); assert.deepEqual(r.legendas, ['rua escura', 'forno', '', '']);
  assert.deepEqual(validaRespostaFolha({ quadros: [{ o_que: 'a' }, { o_que: 'b' }] }, p).legendas, ['a', 'b', '', '']);
  const vazio = validaRespostaFolha({}, p);
  assert.equal(vazio.titulo, p.pedido); assert.deepEqual(vazio.legendas, ['', '', '', '']);
  assert.throws(() => validaRespostaFolha(null, p));
});

test('nomes: a folha e os quadros de cada versão, e o nome legível para quem baixa', () => {
  assert.equal(arquivoDaFolha(3), 'folha-v3.jpg'); assert.equal(pastaDosQuadros(3), 'quadros-v3'); assert.equal(arquivoDoQuadro(7), 'quadro-07.png'); assert.equal(arquivoDoQuadro(12), 'quadro-12.png');
  assert.equal(nomeParaSalvar({ titulo: 'Padaria às 5 da manhã', versao: 2 }), 'padaria-as-5-da-manha-folha-v2.jpg');
  assert.equal(nomeParaSalvar({ pedido: 'café', versao: 0 }), 'cafe-folha-v1.jpg');
  assert.equal(nomeParaSalvar({ titulo: '!!!', versao: 1 }, 4), 'folha-v4.jpg');
});
