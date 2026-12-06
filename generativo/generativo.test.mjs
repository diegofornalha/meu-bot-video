// Testes do Estúdio generativo que não precisam de Chrome, rede nem bibliotecas baixadas (rodam no checar.sh e na esteira).
import test from 'node:test'; import assert from 'node:assert/strict';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { celulas, grade, RAMPA } from './base/ascii.js';
import { posterizar, gradeDePixels } from './base/pixel.js';
import { MOTORES, FORMATOS, validaPedido, validaResposta, promptCena, promptPixel, promptAjuste, prepararPasta, ferramentasDe } from './motores.mjs';
import { arquivoDaRota, acertaCfg, problemasDasFotos } from './render.mjs';
import { lerArgs, espalhados } from './quadro.mjs';
import { FONTES, DO_MOTOR, pastaDe, faltando } from './fontes.mjs';
import { candidatos } from './navegador.mjs';
import { nomeParaSalvar, caminhoLivre } from './salvar.mjs';

test('ascii: o escuro vira o primeiro caractere da rampa e o claro o último', () => {
  const rgba = new Uint8ClampedArray([0, 0, 0, 255, 255, 255, 255, 255, 128, 128, 128, 255]);
  const { indices } = celulas(rgba, 3, 1, { rampa: RAMPA });
  assert.equal(indices[0], 0); assert.equal(indices[1], RAMPA.length - 1);
  assert.ok(indices[2] > 0 && indices[2] < RAMPA.length - 1);
});
test('ascii: inverter troca as pontas; a cor da célula vai ao máximo do canal mais forte', () => {
  const rgba = new Uint8ClampedArray([0, 0, 0, 255, 255, 255, 255, 255, 100, 50, 0, 255]);
  const { indices, cores } = celulas(rgba, 3, 1, { rampa: RAMPA, inverter: true });
  assert.equal(indices[0], RAMPA.length - 1); assert.equal(indices[1], 0);
  const normal = celulas(rgba, 3, 1, { rampa: RAMPA });
  assert.equal(normal.cores[6], 255); assert.ok(Math.abs(normal.cores[7] - 127.5) <= 1); assert.equal(normal.cores[8], 0);
  assert.ok(cores[6] < 255);
});
test('ascii: a grade cobre o quadro inteiro com células de letra (mais altas que largas)', () => {
  const g = grade(1080, 1920, 96);
  assert.equal(g.colunas, 96); assert.ok(g.celA > g.celL);
  assert.ok(Math.abs(g.linhas * g.celA - 1920) < 0.001);
  assert.equal(grade(1080, 1920, 5000).colunas, 400);
});

test('pixels do combinado: poucos tons por canal, blocos quadrados e limites', () => {
  const p = posterizar(new Uint8ClampedArray([0, 100, 255, 255, 130, 60, 200, 77]), 2);
  assert.deepEqual([...p], [0, 0, 255, 255, 255, 0, 255, 77]);   // o alfa não muda
  const cinzas = posterizar(Uint8ClampedArray.from({ length: 1024 }, (_, i) => i % 4 === 3 ? 255 : Math.floor(i / 4)), 5);
  assert.equal(new Set(cinzas.filter((_, i) => i % 4 === 0)).size, 5);
  // a sombra de um azul continua azul (o vermelho e o verde não passam do azul)
  const azul = posterizar(new Uint8ClampedArray([10, 22, 60, 255]), 6); assert.ok(azul[2] > azul[0] && azul[2] >= azul[1]);
  assert.deepEqual(gradeDePixels(1080, 1920, 135), { l: 135, a: 240 });
  assert.equal(gradeDePixels(1080, 1920, 5).l, 16); assert.equal(gradeDePixels(1080, 1920, 9999).l, 1080);
});
test('combinado: o agente recebe a regra de usar os três visuais; os outros motores não', () => {
  const p = validaPedido({ pedido: 'uma cidade à noite que acorda', motor: 'misto' });
  assert.equal(p.motor, 'misto');
  assert.ok(promptCena(p, { contrato: '' }).includes('visual(t)'));
  assert.ok(!promptCena({ ...p, motor: '3dgs' }, { contrato: '' }).includes('combina os três visuais'));
  assert.ok(fs.readFileSync(new URL('./exemplos/misto.js', import.meta.url), 'utf8').includes('export function visual'));
  assert.ok(fs.readFileSync(new URL('./CONTRATO.md', import.meta.url), 'utf8').includes('areaAscii'));
});

test('pedido: recusa frase curta, usa os padrões do módulo e limita a duração', () => {
  assert.throws(() => validaPedido({ pedido: 'oi' }), /uma frase/);
  const p = validaPedido({ pedido: 'uma cidade à noite', motor: 'nao-existe', duracao: 999 }, { motor: 'ascii', formato: 'horizontal' });
  assert.equal(p.motor, 'ascii'); assert.equal(p.formato, 'horizontal'); assert.equal(p.duracao, 60);
  assert.equal(p.largura, 1920); assert.equal(p.altura, 1080);
  assert.equal(validaPedido({ pedido: 'uma cidade à noite' }).motor, '3dgs');
});
test('formatos: lados pares, e o quadro da pixelcore amplia por 4 até o tamanho do vídeo', () => {
  for (const f of Object.values(FORMATOS)) {
    assert.equal(f.largura % 2, 0); assert.equal(f.altura % 2, 0);
    assert.equal(f.pixel[0] * 4, f.largura); assert.equal(f.pixel[1] * 4, f.altura);
  }
});
test('resposta do agente: aceita o formato, corta cena fora do vídeo e não quebra com lixo', () => {
  const p = { pedido: 'uma cidade à noite que acorda', duracao: 10 };
  const r = validaResposta({ titulo: 'Cidade', resumo: 'x', cenas: [{ de: 0, ate: 4, o_que: 'a' }, { de: 8, ate: 30, o_que: 'b' }, { de: 5, ate: 5, o_que: 'c' }] }, p);
  assert.equal(r.cenas.length, 2); assert.equal(r.cenas[1].ate, 10);
  assert.equal(validaResposta({}, p).titulo, p.pedido);
  assert.throws(() => validaResposta(null, p));
});
test('prompts: levam o pedido, o tamanho e o contrato; o ajuste em conversa nova leva a cena que já existe', () => {
  const p = validaPedido({ pedido: 'uma cidade à noite que acorda', motor: '3dgs', duracao: 8 });
  const t = promptCena(p, { contrato: 'CONTRATO-AQUI', produto: 'FATOS-AQUI' });
  for (const x of ['uma cidade à noite que acorda', '1080 × 1920', '8 s', 'CONTRATO-AQUI', 'FATOS-AQUI', 'node foto.mjs --folha 6']) assert.ok(t.includes(x), x);
  const px = promptPixel({ ...p, motor: 'pixel' }, { minutos: 30, porta: 8123 });
  for (const x of ['270 × 480', '--budget 30', '8123', 'SKILL.md']) assert.ok(px.includes(x), x);
  assert.ok(!promptAjuste(p, 'mais perto', {}).includes('CONTRATO'));
  assert.ok(promptAjuste({ ...p, resumo: 'RESUMO-ANTIGO' }, 'mais perto', { conversaNova: true, contrato: 'CONTRATO-AQUI' }).includes('RESUMO-ANTIGO'));
});
test('agente: quem escreve a cena 3D só roda o foto.mjs; nenhum motor ganha Bash solto', () => {
  assert.ok(ferramentasDe('3dgs').includes('Bash(node foto.mjs:*)'));
  for (const m of Object.keys(MOTORES)) assert.ok(!/(^|,)Bash(,|$)/.test(ferramentasDe(m)), m);
});
test('pasta da cena: nasce com o exemplo do motor e o foto.mjs, e não apaga a cena que já existe', () => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'mbv gen '));   // com espaço no caminho, como a pasta do app
  try {
    const cena = prepararPasta({ motor: 'ascii', formato: 'vertical' }, d);
    assert.ok(fs.readFileSync(path.join(cena, 'cena.js'), 'utf8').includes('export async function criar'));
    assert.ok(fs.readFileSync(path.join(cena, 'foto.mjs'), 'utf8').includes('quadro.mjs'));
    fs.writeFileSync(path.join(cena, 'cena.js'), '// minha');
    prepararPasta({ motor: 'ascii', formato: 'vertical' }, d);
    assert.equal(fs.readFileSync(path.join(cena, 'cena.js'), 'utf8'), '// minha');
  } finally { fs.rmSync(d, { recursive: true, force: true }); }
});
test('exemplos: cada motor de cena tem o seu, com criar(ctx)', () => {
  for (const m of Object.keys(MOTORES).filter(m => m !== 'pixel')) assert.ok(fs.readFileSync(new URL(`./exemplos/${m}.js`, import.meta.url), 'utf8').includes('export async function criar'), m);
});

test('servidor da cena: a rota não sai da pasta dela, da base nem das bibliotecas', () => {
  const onde = { pasta: '/p/cena', three: '/f/three', spark: '/f/spark', base: '/r/base' };
  assert.equal(arquivoDaRota('/', onde), '/r/base/index.html');
  assert.equal(arquivoDaRota('/cena.js', onde), '/p/cena/cena.js');
  assert.equal(arquivoDaRota('/_base/palco.js', onde), '/r/base/palco.js');
  assert.equal(arquivoDaRota('/_lib/three/build/three.module.js', onde), '/f/three/build/three.module.js');
  assert.equal(arquivoDaRota('/_lib/spark/dist/spark.module.js', onde), '/f/spark/dist/spark.module.js');
  for (const r of ['/../projeto.json', '/%2e%2e/projeto.json', '/_base/../../etc/passwd', '/_lib/three/../../x', '/a/../../x']) {
    const f = arquivoDaRota(r, onde);
    assert.ok(f === null || ['/p/cena', '/r/base', '/f/three'].some(raiz => f.startsWith(raiz + '/')), `${r} → ${f}`);
  }
  assert.equal(arquivoDaRota('/%E0%A4%A', onde), null);
});
test('render: lados pares, quadros inteiros e fps dentro do limite', () => {
  const c = acertaCfg({ largura: 1081, altura: 1919, fps: 30, duracao: 10.02, motor: '3dgs' });
  assert.equal(c.largura % 2, 0); assert.equal(c.altura % 2, 0); assert.equal(c.quadros, 301);
  assert.ok(Math.abs(c.duracao - 301 / 30) < 1e-9);
  assert.equal(acertaCfg({ largura: 100, altura: 100, fps: 500, duracao: 1 }).fps, 60);
});
test('conferência: acusa erro da página, quadro preto e cena parada; cena boa passa', () => {
  const boa = [{ t: 1, luz: 0.2, contraste: 0.2, igualAoAnterior: false }, { t: 5, luz: 0.3, contraste: 0.2, igualAoAnterior: false }, { t: 9, luz: 0.25, contraste: 0.2, igualAoAnterior: false }];
  assert.deepEqual(problemasDasFotos(boa, []), []);
  assert.match(problemasDasFotos(boa, ['TypeError: x'])[0], /erro na página/);
  assert.match(problemasDasFotos(boa.map(f => ({ ...f, luz: 0, contraste: 0 })), [])[0], /pretos/);
  assert.match(problemasDasFotos([boa[0], { ...boa[1], luz: 0.001, contraste: 0.001 }, boa[2]], [])[0], /quadro preto em 5\.0 s/);
  assert.match(problemasDasFotos(boa.map((f, i) => ({ ...f, igualAoAnterior: i > 0 })), [])[0], /parada/);
});
test('fotos do agente: --t e --folha, com limites', () => {
  assert.deepEqual(lerArgs([], 10), { instantes: null, folha: 6 });
  assert.deepEqual(lerArgs(['--t', '0,4.5,10'], 10).instantes, [0, 4.5, 10]);
  assert.equal(lerArgs(['--folha', '8'], 10).folha, 8);
  assert.throws(() => lerArgs(['--t', '11'], 10)); assert.throws(() => lerArgs(['--folha', '40'], 10));
  const e = espalhados(5, 10); assert.equal(e.length, 5); assert.ok(e[0] > 0 && e[4] < 10);
});

test('fontes: versão fixa, sha256 nos pacotes do npm e pasta por versão dentro dos dados', () => {
  for (const n of ['three', 'spark']) assert.match(FONTES[n].sha256, /^[0-9a-f]{64}$/);
  assert.match(FONTES.pixelcore.url, /[0-9a-f]{40}$/);
  const env = { MEU_BOT_VIDEO_DADOS: '/tmp/dados-que-nao-existem' };
  assert.equal(pastaDe('spark', env), `/tmp/dados-que-nao-existem/generativo/fontes/spark-${FONTES.spark.versao}`);
  assert.deepEqual(faltando('pixel', env), ['pixelcore']);
  for (const m of Object.keys(MOTORES)) assert.ok(DO_MOTOR[m]?.length, m);
});
test('salvar: nome legível com a versão, e nunca por cima de um arquivo que já existe', () => {
  const p = { titulo: 'Coração: do ASCII à luz!', pedido: 'x', versao: 3 };
  assert.equal(nomeParaSalvar(p, 'video'), 'coracao-do-ascii-a-luz-v3.mp4');
  assert.equal(nomeParaSalvar(p, 'video', 1), 'coracao-do-ascii-a-luz-v1.mp4');
  assert.equal(nomeParaSalvar(p, 'folha'), 'coracao-do-ascii-a-luz-quadros.jpg');
  assert.equal(nomeParaSalvar({ pedido: '???' }, 'video'), 'video-v1.mp4');
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'mbv salvar '));
  try {
    assert.equal(caminhoLivre(d, 'a-v1.mp4'), path.join(d, 'a-v1.mp4'));
    fs.writeFileSync(path.join(d, 'a-v1.mp4'), ''); fs.writeFileSync(path.join(d, 'a-v1-2.mp4'), '');
    assert.equal(caminhoLivre(d, 'a-v1.mp4'), path.join(d, 'a-v1-3.mp4'));
  } finally { fs.rmSync(d, { recursive: true, force: true }); }
});
test('navegador: CHROME vence a busca; cada sistema tem os seus lugares', () => {
  assert.equal(candidatos({ CHROME: '/x/chrome' }, '/casa', 'darwin')[0], '/x/chrome');
  assert.ok(candidatos({}, '/casa', 'darwin').some(f => f.includes('Google Chrome.app')));
  assert.ok(candidatos({}, '/casa', 'linux').includes('/usr/bin/chromium'));
});
