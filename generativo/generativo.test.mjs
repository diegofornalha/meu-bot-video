// Testes do Estúdio generativo que não precisam de Chrome, rede nem bibliotecas baixadas (rodam no checar.sh e na esteira).
import test from 'node:test'; import assert from 'node:assert/strict';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { celulas, grade, RAMPA } from './base/ascii.js';
import { posterizar, gradeDePixels } from './base/pixel.js';
import { MOTORES, FORMATOS, validaPedido, validaResposta, promptCena, promptPixel, promptAjuste, prepararPasta, ferramentasDe } from './motores.mjs';
import { arquivoDaRota, acertaCfg, problemasDasFotos, PALCOS } from './render.mjs';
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
  for (const m of Object.keys(MOTORES)) assert.ok(['mapa', 'linha', 'ilha', 'frase', 'traco', 'papel', 'palavras', 'luz'].includes(m) ? DO_MOTOR[m].length === 0 : DO_MOTOR[m]?.length, m);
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

// ——— motor de sprite stacking ———
import { deImagem, deVoxels, desenharPilha, caixaDoDesenho, sombraDaPilha, tracarContorno, escalaDaArte, corParaPixel } from './base/pilha.js';
import { promptPilha, promptDe, contratoDe, pastasDeLeitura } from './motores.mjs';
import { scriptDaPasta, comandoDoFatiador } from './pilha-py.mjs';
import { pythonDaPilha } from './fontes.mjs';

test('pilha: as medidas da lista de conferência da skill (reto de cima, 90°, inclinação, espaçamento)', () => {
  const p = deVoxels(10, 20, 8, () => '#ff0000'), caixa = o => caixaDoDesenho(desenharPilha(p, { contorno: null, ...o }));
  // olhando reto para baixo, sem giro: a largura de uma fatia e a altura da fatia + fatias − 1
  assert.deepEqual([caixa({ squash: 1 }).largura, caixa({ squash: 1 }).altura], [10, 27]);
  // a 90° a largura vira a altura da fatia
  assert.equal(caixa({ squash: 1, giro: Math.PI / 2 }).largura, 20);
  // 0,75 é visivelmente mais baixo que 1
  assert.ok(caixa({ squash: 0.75 }).altura < caixa({ squash: 1 }).altura);
  // espaçamento 0 desenha chapado (só a fatia); 2,5 separa as camadas
  assert.equal(caixa({ squash: 1, espacamento: 0 }).altura, 20);
  assert.ok(caixa({ squash: 1, espacamento: 2.5 }).altura > 27);
});
test('pilha: a fatia de cima cobre a de baixo, o centro de giro é simétrico e o contorno vem uma vez, por fora', () => {
  const p = deVoxels(6, 6, 2, (x, y, z) => (z === 0 ? '#0000ff' : '#00ff00'));
  const d = desenharPilha(p, { squash: 1, contorno: null }), verde = corParaPixel('#00ff00'), azul = corParaPixel('#0000ff');
  assert.equal(d.px[d.ay * d.w + d.ax], verde, 'no apoio, a fatia de cima');
  assert.ok([...d.px].includes(azul), 'a de baixo aparece na borda de baixo');
  // meia volta de um objeto simétrico de lados ímpares dá o mesmo desenho (sem o tremor do centro assimétrico; com lado
  // par o centro cai entre dois pixels e a meia volta desloca 1 px, o que é da técnica)
  const q = deVoxels(9, 13, 5, () => '#ffffff'), a = caixaDoDesenho(desenharPilha(q, { contorno: null })), b = caixaDoDesenho(desenharPilha(q, { contorno: null, giro: Math.PI }));
  assert.deepEqual(a, b);
  const c = desenharPilha(q, { contorno: '#000000' }), preto = corParaPixel('#000000');
  const pretos = [...c.px].filter(v => v === preto).length;
  assert.ok(pretos > 0); assert.equal(caixaDoDesenho(c).largura, a.largura + 2);
  assert.equal(tracarContorno(new Uint32Array(9).fill(0).map((_, i) => (i === 4 ? 1 : 0)), 3, 3, 7), 4);
});
test('pilha: fatia que ainda não chegou não é desenhada; o desvio de cada fatia desloca; a sombra é a base chapada', () => {
  const p = deVoxels(6, 6, 10, () => '#ff8800');
  const inteira = caixaDoDesenho(desenharPilha(p, { squash: 1, contorno: null })), meio = caixaDoDesenho(desenharPilha(p, { squash: 1, contorno: null, alturas: z => (z > 4 ? null : z) }));
  assert.equal(inteira.altura - meio.altura, 5);
  const torta = caixaDoDesenho(desenharPilha(p, { squash: 1, contorno: null, desvioX: z => z }));
  assert.equal(torta.largura, inteira.largura + 9);
  const s = sombraDaPilha(p, { squash: 1 });
  assert.deepEqual([caixaDoDesenho(s).largura, caixaDoDesenho(s).altura], [6, 6]);
});
test('pilha: a tira tem de dividir pelo número de fatias; a cor aceita #rgb, #rrggbb e [r, g, b]', () => {
  const rgba = new Uint8ClampedArray(6 * 2 * 4).fill(255);
  const p = deImagem(rgba, 6, 2, 3); assert.deepEqual([p.w, p.h, p.n], [2, 2, 3]);
  assert.throws(() => deImagem(rgba, 6, 2, 4), /não divide por 4 fatias/);
  rgba[3] = 0; assert.equal(deImagem(rgba, 6, 2, 3).px[0], 0, 'pixel transparente é vazio');
  assert.equal(corParaPixel('#f00'), corParaPixel([255, 0, 0])); assert.equal(corParaPixel('#102030'), 0xff302010);
  assert.throws(() => corParaPixel('vermelho'), /cor inválida/);
});
test('pilha: o pixel de arte é um inteiro que divide os dois lados do vídeo', () => {
  assert.equal(escalaDaArte(5, 1080, 1920), 5); assert.equal(escalaDaArte(7, 1080, 1920), 4); assert.equal(escalaDaArte(undefined, 1920, 1080), 4);
  assert.equal(escalaDaArte(6, 1080, 1080), 6);
});
test('motor pilha: a pasta nasce com a cena de exemplo e os três comandos; o agente só roda esses', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'mbv-pilha-'));
  const p = validaPedido({ pedido: 'um farol girando à noite', motor: 'pilha', formato: 'quadrado', duracao: 8 });
  assert.equal(p.motor, 'pilha');
  const cena = prepararPasta(p, tmp);
  for (const f of ['cena.js', 'foto.mjs', 'py.mjs', 'fatiar.mjs']) assert.ok(fs.existsSync(path.join(cena, f)), f);
  assert.ok(fs.statSync(path.join(cena, 'pilhas')).isDirectory());
  assert.match(fs.readFileSync(path.join(cena, 'cena.js'), 'utf8'), /q\.pilha\(/);
  fs.writeFileSync(path.join(cena, 'cena.js'), '// minha'); prepararPasta(p, tmp);
  assert.equal(fs.readFileSync(path.join(cena, 'cena.js'), 'utf8'), '// minha', 'não mexe na cena que já existe');
  const f = ferramentasDe('pilha');
  assert.match(f, /Bash\(node fatiar\.mjs:\*\)/); assert.match(f, /Bash\(node py\.mjs:\*\)/); assert.doesNotMatch(f, /Bash\(node:\*\)|Bash\(python/);
  assert.ok(pastasDeLeitura('pilha').includes(pastaDe('sprite-stacking')));
  assert.deepEqual(DO_MOTOR.pilha, ['sprite-stacking', 'python-pilha']);
  assert.ok(FONTES['python-pilha'].sobDemanda, 'o ambiente Python só é criado no primeiro vídeo do motor');
});
test('motor pilha: o prompt manda ler a skill, desenhar as quatro vistas, fatiar e olhar; o contrato é o da pilha', () => {
  const p = validaPedido({ pedido: 'um farol girando à noite', motor: 'pilha', formato: 'vertical', duracao: 10 });
  const contrato = fs.readFileSync(contratoDe('pilha'), 'utf8'), t = promptPilha(p, { contrato });
  assert.match(contratoDe('pilha'), /CONTRATO-PILHA\.md$/); assert.match(contratoDe('ascii'), /CONTRATO\.md$/);
  assert.match(t, /um farol girando à noite/); assert.match(t, /SKILL\.md/); assert.match(t, /node fatiar\.mjs/); assert.match(t, /node py\.mjs/); assert.match(t, /node foto\.mjs --folha 6/);
  assert.match(t, /1080 × 1920/); assert.match(t, /q\.pilha\(/);
  assert.equal(promptDe(p, { contrato }), t);
  assert.match(promptAjuste(p, 'deixa o farol maior', { conversaNova: true, contrato }), /as tiras em pilhas\//);
});
test('motor pilha: o py.mjs só roda script .py de dentro da pasta da cena; o fatiador é o da skill, no Python do motor', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'mbv-py-'));
  fs.writeFileSync(path.join(tmp, 'desenhar.py'), 'print(1)');
  assert.equal(scriptDaPasta(tmp, 'desenhar.py'), path.join(fs.realpathSync(tmp), 'desenhar.py').replace(fs.realpathSync(tmp), path.resolve(tmp)));
  assert.throws(() => scriptDaPasta(tmp, '../fora.py'), /pasta da cena/);
  assert.throws(() => scriptDaPasta(tmp, 'nada.py'), /não achei/);
  assert.throws(() => scriptDaPasta(tmp, 'desenhar.sh'), /\.py/);
  assert.throws(() => scriptDaPasta(tmp, '-c'), /uso:/);
  const [py, args] = comandoDoFatiador(['v.png', 'pilhas/x.png', '--slices', '36']);
  assert.equal(py, pythonDaPilha()); assert.match(args[0], /sprite-stacking-[\d.]+\/scripts\/views_to_slices\.py$/); assert.deepEqual(args.slice(1), ['v.png', 'pilhas/x.png', '--slices', '36']);
});
test('motor pilha: o palco é o pilha.html; a conferência reprova o vídeo sem nenhuma pilha', () => {
  assert.match(arquivoDaRota('/', { pasta: '/p', three: '/t', spark: '/s', inicio: 'pilha.html' }), /base\/pilha\.html$/);
  assert.match(arquivoDaRota('/', { pasta: '/p', three: '/t', spark: '/s' }), /base\/index\.html$/);
  const foto = (pilhas, igual) => ({ t: 1, luz: 0.3, contraste: 0.1, pilhas, igualAoAnterior: igual });
  assert.match(problemasDasFotos([foto(0, false), foto(0, false)]).join(' '), /nenhuma pilha/);
  assert.deepEqual(problemasDasFotos([foto(3, false), foto(3, false)]), []);
});

// ——— motor Mapa animado ———
import { cameraEm, projeta, vaoMaximo, cortarLegendas, acertaFilme, CAMADAS } from './base/mapa.js';
import { promptMapa, DE_MAPA } from './motores.mjs';

const PAISES = JSON.parse(fs.readFileSync(new URL('./base/mapa/paises.json', import.meta.url), 'utf8')), EM_PE = { largura: 1080, altura: 1920 };
const filmeMinimo = (extra = {}) => ({ camera: [{ t: 0, lon: -50, lat: -10, vao: 40 }], camadas: [{ tipo: 'pais', nome: 'Brasil', cor: '#39d353', de: 0 }], legendas: [[0, 2, 'O Brasil visto de cima']], ...extra });

test('mapa: a cena de exemplo passa na conferência, e a lista de nomes é a dos contornos', async () => {
  const { criar } = await import('./exemplos/mapa.js'), f = acertaFilme(await criar({}), { paises: PAISES });
  assert.ok(f.camera.length > 2 && f.camadas.length > 5);
  assert.deepEqual(fs.readFileSync(new URL('./base/mapa/paises.txt', import.meta.url), 'utf8').trim().split('\n'), Object.keys(PAISES));
  for (const n of ['Brasil', 'Estados Unidos', 'Egito', 'Israel', 'República Democrática do Congo']) assert.ok(PAISES[n], n);
});
test('mapa: a câmera chega na chave na hora, espera quando há "corre" e nunca mostra a borda do mapa', () => {
  const chaves = [{ t: 0, lon: 0, lat: 0, vao: 40 }, { t: 10, lon: 60, lat: 20, vao: 40, corre: 2 }];
  assert.ok(Math.abs(cameraEm(chaves, 7.9, EM_PE).lon) < 0.5); assert.ok(Math.abs(cameraEm(chaves, 10, EM_PE).lon - 60) < 0.5);
  for (const c of [{ lat: 89, vao: 30 }, { lat: -89, vao: 60 }, { lat: 40, vao: 300 }]) for (const giro of [-4, 0, 4]) {
    const cam = cameraEm([{ t: 0, lon: 0, giro, ...c }], 1, EM_PE), norte = projeta(cam, cam.lon, 90, EM_PE), sul = projeta(cam, cam.lon, -90, EM_PE), em = ([x0, y0], x) => y0 + (x - x0) * Math.tan(cam.giro);   // a altura da borda inclinada em cada lado do quadro
    assert.ok([0, 1080].every(x => em(norte, x) <= 1 && em(sul, x) >= 1919), JSON.stringify([c, giro, norte, sul]));
  }
  assert.equal(vaoMaximo(1080, 1920), 90);
});
test('mapa: a projeção põe o lugar da câmera no meio e resolve a volta dos 180 graus', () => {
  const cam = { lon: 190, lat: 0, giro: 0, k: 10 };
  assert.deepEqual(projeta(cam, 190, 0, EM_PE), [540, 960]); assert.deepEqual(projeta(cam, -170, 0, EM_PE), [540, 960]);
  assert.deepEqual(projeta(cam, 180, 10, EM_PE), [440, 860]);
});
test('mapa: legendas em pedaços curtos, sem palavra solta no fim, do começo ao fim da frase', () => {
  const l = cortarLegendas([[1, 5, 'Treze navios saem de Lisboa rumo às'], [6, 7, 'Fim']]);
  assert.deepEqual(l.map(x => x.texto), ['Treze navios saem', 'de Lisboa rumo às', 'Fim']);
  assert.equal(l[0].de, 1); assert.ok(Math.abs(l[1].ate - 5) < 1e-9);
});
test('mapa: o filme com erro é recusado dizendo tudo o que falta de uma vez', () => {
  assert.doesNotThrow(() => acertaFilme(filmeMinimo(), { paises: PAISES }));
  const ruim = filmeMinimo({ camera: [{ t: 0, lon: 170, lat: 0, vao: 40 }, { t: 2, lon: -170, lat: 0, vao: 5 }], camadas: [{ tipo: 'pais', nome: 'Brazil', cor: 'verde', de: 0 }, { tipo: 'nuvem', de: 0 }, { tipo: 'rota', pontos: [[0, 0]], de: 1, ate: 1 }], legendas: [[0, 2, 'a'], [1, 3, 'b']] });
  assert.throws(() => acertaFilme(ruim, { paises: PAISES }), e => { for (const x of ['volta no mundo', 'borra', '"Brazil"', '#rrggbb', 'tipo desconhecido', 'pontos', '"ate"', 'legendas[1]']) assert.ok(e.message.includes(x), x); return true; });
});
test('motor mapa: pasta, palco, contrato e prompt; pesquisa só pela busca e não precisa baixar nada', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'mbv-mapa-'));
  try {
    const p = validaPedido({ pedido: 'por que o canal de Suez importa', motor: 'mapa', duracao: 20 }), cena = prepararPasta(p, tmp);
    assert.match(fs.readFileSync(path.join(cena, 'cena.js'), 'utf8'), /camadas/); assert.deepEqual(faltando('mapa', { MEU_BOT_VIDEO_DADOS: '/nada' }), []);
    assert.match(arquivoDaRota('/', { pasta: '/p', three: '/t', spark: '/s', inicio: PALCOS.mapa }), /base\/mapa\.html$/);
    const contrato = fs.readFileSync(contratoDe('mapa'), 'utf8'), t = promptDe(p, { contrato });
    assert.match(contratoDe('mapa'), /CONTRATO-MAPA\.md$/); assert.equal(t, promptMapa(p, { contrato }));
    for (const x of ['canal de Suez', 'até 50 palavras', 'paises.txt', 'node foto.mjs --folha 10']) assert.ok(t.includes(x), x);
    for (const k of Object.keys(CAMADAS)) assert.ok(contrato.includes('| `' + k + '` |'), k);
    assert.match(ferramentasDe('mapa'), /WebSearch/); assert.doesNotMatch(ferramentasDe('mapa'), /WebFetch/); assert.doesNotMatch(ferramentasDe('3dgs'), /WebSearch/);
  } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
  const foto = camadas => ({ t: 1, luz: 0.3, contraste: 0.1, camadas, avisos: [], igualAoAnterior: false });
  assert.match(problemasDasFotos([foto(0), foto(0)]).join(' '), /nenhuma camada/); assert.deepEqual(problemasDasFotos([foto(2), foto(0)]), []);
});
test('motores linha e ilha: palco, contrato, exemplo e prompt de cada um; nada para baixar', async () => {
  const { criar: linha } = await import('./exemplos/linha.js'), { criar: ilha } = await import('./exemplos/ilha.js'), l = await linha(), i = await ilha();
  assert.ok(PAISES[l.pais] && l.anos.length >= 2 && typeof l.bandeira === 'function'); assert.ok(i.cenas[0].de === 0 && i.elenco.length <= 5);
  for (const [m, pede] of [['linha', 'foto.legenda'], ['ilha', 'virada engraçada']]) {
    const p = validaPedido({ pedido: 'a história do Paraguai', motor: m, duracao: 20 }), contrato = fs.readFileSync(contratoDe(m), 'utf8'), t = promptDe(p, { contrato });
    assert.equal(p.motor, m); assert.deepEqual(faltando(m, { MEU_BOT_VIDEO_DADOS: '/nada' }), []); assert.ok(t.includes(pede) && t.includes(MOTORES[m].rotulo) && t.includes(contrato), m);
    assert.ok(!t.includes('undefined'), m); assert.ok(fs.existsSync(new URL(`./base/${PALCOS[m]}`, import.meta.url))); assert.match(ferramentasDe(m), /WebSearch/);
  }
  for (const m of Object.keys(DE_MAPA)) assert.ok(MOTORES[m] && PALCOS[m], m);
});
test('mapa em quadrinhos: a legenda sai uma palavra por vez', () => {
  assert.deepEqual(cortarLegendas([[0, 2, 'E ninguém acha']], 1).map(x => x.texto), ['E', 'ninguém', 'acha']);
});

import { naCurva, passo as passoDoCorte } from './base/corte.js';
test('motor corte 3D: só precisa do three, tem palco, contrato, licença do guia e prompt próprios', () => {
  const p = validaPedido({ pedido: 'o que há embaixo de uma rua', motor: 'corte', duracao: 20 }), contrato = fs.readFileSync(contratoDe('corte'), 'utf8'), t = promptDe(p, { contrato });
  assert.equal(p.motor, 'corte'); assert.deepEqual(faltando('corte', { MEU_BOT_VIDEO_DADOS: '/nada' }), ['three']); assert.ok(fs.existsSync(new URL(`./base/${PALCOS.corte}`, import.meta.url)));
  assert.match(contratoDe('corte'), /CONTRATO-CORTE\.md$/); for (const x of ['embaixo de uma rua', contrato, 'node foto.mjs --folha 8', 'corte.js']) assert.ok(t.includes(x), x.slice(0, 40));
  assert.ok(!t.includes('undefined')); assert.match(ferramentasDe('corte'), /WebSearch/); assert.match(fs.readFileSync(new URL('./base/corte-LICENCA.txt', import.meta.url), 'utf8'), /MIT License[\s\S]*Marina/);
  // o contrato só promete o que o kit tem
  const kit = fs.readFileSync(new URL('./base/corte.js', import.meta.url), 'utf8').match(/const kit = \{([^}]*)\}/)[1]; for (const [, n] of contrato.matchAll(/kit\.(\w+)\(/g)) assert.match(kit, new RegExp(`\\b${n}\\b`), n);
});
test('corte 3D: a câmera passa por todos os pontos, não passa do ponto e para onde dois são iguais', () => {
  const ts = [0, 2, 5, 6], vs = [0, 10, 10, 4]; ts.forEach((t, i) => assert.ok(Math.abs(naCurva(ts, vs, t) - vs[i]) < 1e-9));
  for (let t = 0; t <= 6; t += 0.05) { const v = naCurva(ts, vs, t); assert.ok(v >= -1e-9 && v <= 10 + 1e-9, `${t}: ${v}`); if (t > 2 && t < 5) assert.ok(Math.abs(v - 10) < 1e-9); }
  assert.equal(naCurva(ts, vs, -1), 0); assert.equal(naCurva(ts, vs, 9), 4); assert.equal(passoDoCorte(1, 1, 2), 0); assert.equal(passoDoCorte(2, 1, 2), 1);
});
test('motor fachada que se abre: usa o palco e o kit do corte 3D, com contrato e prompt próprios', () => {
  const p = validaPedido({ pedido: 'o que há dentro de um hospital', motor: 'abre', duracao: 24 }), contrato = fs.readFileSync(contratoDe('abre'), 'utf8'), t = promptDe(p, { contrato });
  assert.equal(p.motor, 'abre'); assert.equal(PALCOS.abre, PALCOS.corte); assert.deepEqual(faltando('abre', { MEU_BOT_VIDEO_DADOS: '/nada' }), ['three']); assert.match(ferramentasDe('abre'), /WebSearch/);
  assert.match(contratoDe('abre'), /CONTRATO-ABRE\.md$/); for (const x of ['dentro de um hospital', MOTORES.abre.rotulo, contrato, 'CONTRATO-CORTE.md` com Read']) assert.ok(t.includes(x), x.slice(0, 40)); assert.ok(!t.includes('undefined'));
  assert.ok(!promptDe({ ...p, motor: 'corte' }, { contrato: '' }).includes('com Read antes de escrever'));
  const kit = fs.readFileSync(new URL('./base/corte.js', import.meta.url), 'utf8').match(/const kit = \{([^}]*)\}/)[1]; for (const [, n] of contrato.matchAll(/kit\.(\w+)\(/g)) assert.match(kit, new RegExp(`\\b${n}\\b`), n);
  assert.match(fs.readFileSync(new URL('./base/corte-LICENCA.txt', import.meta.url), 'utf8'), /2026 zeshflow/);
});

import { perfilDeEngrenagem, anguloEngatado, naFila } from './base/mecanismo.js';
import { DE_DENTRO } from './motores.mjs';
test('motor mecanismo: contrato, prompt e palco; o contrato só promete peça que existe', () => {
  const p = validaPedido({ pedido: 'como a chave abre um cadeado', motor: 'mecanismo', duracao: 15 }), contrato = fs.readFileSync(contratoDe('mecanismo'), 'utf8'), t = promptDe(p, { contrato });
  assert.equal(p.motor, 'mecanismo'); assert.match(contratoDe('mecanismo'), /CONTRATO-MECANISMO\.md$/); for (const m of DE_DENTRO) { assert.equal(PALCOS[m], 'corte.html'); assert.deepEqual(faltando(m, { MEU_BOT_VIDEO_DADOS: '/nada' }), ['three']); }
  for (const x of ['abre um cadeado', MOTORES.mecanismo.rotulo, contrato, 'CONTRATO-CORTE.md` com Read', 'mecanismo.js']) assert.ok(t.includes(x), x.slice(0, 40)); assert.ok(!t.includes('undefined'));
  const l = f => fs.readFileSync(new URL(`./base/${f}`, import.meta.url), 'utf8'), kit = l('corte.js').match(/const kit = \{([^}]*)\}/)[1] + l('mecanismo.js').match(/return \{ (estudio[^}]*)\}/)[1]; for (const [, n] of contrato.matchAll(/kit\.(\w+)\(/g)) assert.match(kit, new RegExp(`\\b${n}\\b`), n);
});
test('mecanismo: engrenagens engatadas não se atravessam em nenhuma posição, e giram na relação certa', () => {
  const dentro = ([x, y], p) => { let d = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if (p[i][1] > y !== p[j][1] > y && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) d = !d; return d; };
  const poe = (p, a, dx, dy) => p.map(([x, y]) => [x * Math.cos(a) - y * Math.sin(a) + dx, x * Math.sin(a) + y * Math.cos(a) + dy]);
  for (const [za, zb, fi] of [[8, 8, 0.4], [8, 40, 0], [14, 42, 0], [14, 42, Math.PI], [12, 25, 0.9], [20, 20, -2]]) { const A = perfilDeEngrenagem(za, 0.2), B = perfilDeEngrenagem(zb, 0.2), d = (za + zb) * 0.1; for (let k = 0; k < 12; k++) { const ta = 0.3 + k * Math.PI * 2 / za / 12, a = poe(A, ta, 0, 0), b = poe(B, anguloEngatado(za, zb, fi, ta), Math.cos(fi) * d, Math.sin(fi) * d); assert.ok(!a.some(q => dentro(q, b)) && !b.some(q => dentro(q, a)), `${za}/${zb} em ${fi}, passo ${k}`); } assert.ok(Math.abs(anguloEngatado(za, zb, fi, 1) - anguloEngatado(za, zb, fi, 0) + za / zb) < 1e-9); }
  for (const n of [1, 4, 9]) for (let i = 0; i < n; i++) { assert.equal(naFila(0, i, n), 0); assert.ok(Math.abs(naFila(1, i, n) - 1) < 1e-9); } assert.ok(naFila(0.3, 0, 4) > naFila(0.3, 1, 4));
});

import { palavrasNoTempo, noArco, planoEm, mola } from './base/blocos.js';
test('motor cidade de blocos: contrato, prompt e palco; o contrato só promete peça, pose, bicho e coisa que existe', () => {
  const p = validaPedido({ pedido: 'uma cidade onde o ônibus é um leão', motor: 'blocos', duracao: 20 }), contrato = fs.readFileSync(contratoDe('blocos'), 'utf8'), t = promptDe(p, { contrato });
  assert.equal(p.motor, 'blocos'); assert.match(contratoDe('blocos'), /CONTRATO-BLOCOS\.md$/); assert.equal(PALCOS.blocos, 'corte.html'); assert.deepEqual(faltando('blocos', { MEU_BOT_VIDEO_DADOS: '/nada' }), ['three']);
  for (const x of ['o ônibus é um leão', MOTORES.blocos.rotulo, contrato, 'até 46 palavras', 'blocos.js']) assert.ok(t.includes(x), x.slice(0, 40)); assert.ok(!t.includes('undefined'));
  const l = f => fs.readFileSync(new URL(`./base/${f}`, import.meta.url), 'utf8'), b = l('blocos.js'), kit = l('corte.js').match(/const kit = \{([^}]*)\}/)[1] + b.match(/return \{ (clima[^}]*)\}/)[1]; for (const [, n] of contrato.matchAll(/kit\.(\w+)\(/g)) assert.match(kit, new RegExp(`\\b${n}\\b`), n);
  // as listas de nomes da tabela, uma a uma, têm de ser chaves do código
  for (const [, nomes] of contrato.matchAll(/(?:cabelo: |^\| `b\.pose[^|]*\| |caras: |cor \}\)` \| |coisa\(tipo\)` \| |tipo: (?=redonda))([a-z]+(?:, [a-z]+){2,})/gm)) for (const n of nomes.split(', ')) assert.match(b, new RegExp(`\\b${n}(:|')|'${n}'`), n);
});
test('cidade de blocos: a legenda reparte a frase sem perder palavra e sem buraco no tempo', () => {
  const f = 'Nesta cidade, o ônibus é um leão.', q = palavrasNoTempo(f, 1, 4); assert.equal(q.map(x => x.texto).join(' '), f); assert.equal(q[0].de, 1); assert.ok(Math.abs(q.at(-1).ate - 4) < 1e-9); q.slice(1).forEach((x, i) => assert.equal(x.de, q[i].ate)); assert.ok(q.some(x => x.texto === 'o ônibus')); for (const x of ['a', 'é um', 'ele é']) assert.equal(palavrasNoTempo(x, 0, 1).map(y => y.texto).join(' '), x);
  assert.deepEqual(noArco([0, 1, 0], [4, 0, 2], 3, 0), [0, 1, 0]); assert.deepEqual(noArco([0, 1, 0], [4, 0, 2], 3, 1), [4, 0, 2]); assert.equal(noArco([0, 0, 0], [4, 0, 2], 3, 0.5)[1], 3); assert.deepEqual([0, 1.9, 2, 9].map(t => planoEm([{ t: 0 }, { t: 2 }, { t: 5 }], t)), [0, 0, 1, 2]); assert.equal(mola(0), 0); assert.equal(mola(1), 1);
});

import * as FR from './base/frase.js';
test('motor frase que vira cena: contrato, prompt, palco e exemplo; nada para baixar', async () => {
  const p = validaPedido({ pedido: 'um dono de oficina que vive no telefone', motor: 'frase', duracao: 18 }), contrato = fs.readFileSync(contratoDe('frase'), 'utf8'), t = promptDe(p, { contrato });
  assert.equal(p.motor, 'frase'); assert.match(contratoDe('frase'), /CONTRATO-FRASE\.md$/); assert.deepEqual(faltando('frase', { MEU_BOT_VIDEO_DADOS: '/nada' }), []); assert.ok(fs.existsSync(new URL(`./base/${PALCOS.frase}`, import.meta.url)));
  for (const x of ['vive no telefone', MOTORES.frase.rotulo, contrato, 'node foto.mjs --folha 9', 'frase.js']) assert.ok(t.includes(x), x.slice(0, 40)); assert.ok(!t.includes('undefined'));
  for (const k of [...FR.PECAS, 'ret', 'oval', 'curva', 'em']) assert.ok(contrato.includes(`p.${k}(`), k); for (const k of Object.keys(FR.PALETA)) assert.ok(contrato.includes('`' + k + '`'), k); for (const k of FR.ESTILOS) assert.ok(contrato.includes('`' + k + '`'), k);
  const { criar } = await import('./exemplos/frase.js'), c = await criar(); assert.deepEqual(FR.errosDaCena(c), []);
  assert.match(FR.errosDaCena({ ...c, frase: 'curta' }).join(), /3 a 11/); assert.match(FR.errosDaCena({ ...c, estilos: ['flat', 'flat'] }).join(), /estilos/); assert.match(FR.errosDaCena({ ...c, recados: [[1, 1]] }).join(), /por palavra/); assert.match(FR.errosDaCena({ ...c, historias: [{ nome: 'uma' }] }).join(), /historias/); assert.match(FR.errosDaCena({ ...c, oferta: {} }).join(), /oferta\.valor/); assert.equal(FR.errosDaCena(null).length, 1);
});
test('frase que vira cena: tempos em ordem, trocas dentro do trecho, um lugar por palavra e risco que se repete', () => {
  for (const D of [4, 12, 18, 60]) for (const historias of [true, false]) { const T = FR.temposDe(D, { historias }); assert.deepEqual(FR.errosDosTempos(T, D), [], `${D}`); for (const n of [2, 3, 5, 7]) { const q = FR.trocasDe(n, T); assert.equal(q.length, n - 1); assert.ok(q.every((x, i) => x >= T.estilos && x <= T.ok && (!i || x > q[i - 1])), `${D} ${n}`); } }
  assert.equal(FR.errosDosTempos({ ...FR.temposDe(18), ok: 2 }, 18).length, 1);
  const de = [[0, 0], [10, 0], [20, 0]]; assert.deepEqual(FR.destinos(de, [[21, 5], [1, 5], [11, 5]]), [1, 2, 0]); const a = FR.arco(9); assert.equal(a.length, 9); assert.ok(a.every(([x, y]) => x > 350 && x < 1250 && y > 50 && y < 450));
  const f = FR.ret(0, 0, 200, 100, 20); assert.deepEqual(FR.treme(f, 3), FR.treme(f, 3)); assert.notDeepEqual(FR.treme(f, 3), FR.treme(f, 4)); assert.ok(FR.treme(f, 3).pts.every(([x, y]) => x > -6 && x < 206 && y > -6 && y < 106));
  assert.equal(FR.neonDa('#ffffff'), '#e8fbff'); assert.match(FR.neonDa('#ef6a4c'), /^#[0-9a-f]{6}$/);
});

import * as TR from './base/traco.js'; import * as PP from './base/papel.js'; import * as PL from './base/palavras.js';
const QUADROS_DE_TESTE = [[1080, 1920], [1920, 1080], [1080, 1080]];
const ensaia = async (motor, pedido, duracao, base) => {
  const p = validaPedido({ pedido, motor, duracao }), contrato = fs.readFileSync(contratoDe(motor), 'utf8'), t = promptDe(p, { contrato });
  assert.equal(p.motor, motor); assert.match(contratoDe(motor), new RegExp(`CONTRATO-${motor.toUpperCase()}\\.md$`)); assert.deepEqual(faltando(motor, { MEU_BOT_VIDEO_DADOS: '/nada' }), []); assert.ok(fs.existsSync(new URL(`./base/${PALCOS[motor]}`, import.meta.url)));
  for (const x of [pedido, MOTORES[motor].rotulo, contrato, 'node foto.mjs --folha', base]) assert.ok(t.includes(x), x.slice(0, 40)); assert.ok(!t.includes('undefined'));
  return { contrato, cena: await (await import(`./exemplos/${motor}.js`)).criar() };
};
test('motor traço único: contrato, prompt, palco e exemplo; nada para baixar', async () => {
  const { contrato, cena: c } = await ensaia('traco', 'o caminho do pão, do trigo à mesa', 16, 'traco.js');
  for (const k of [...TR.NOMES_DAS_PECAS, 'reta', 'curva', 'oval', 'volta', 'em', 'cheio', 'fio', 'vivo', 'lampada']) assert.ok(contrato.includes(`l.${k}(`), k); for (const k of [...TR.CABELOS, ...TR.POSES, ...TR.MODOS]) assert.ok(contrato.includes('`' + k + '`'), k); assert.match(contrato, /motor `linha`/);
  assert.deepEqual(TR.errosDaCena(c), []); const erro = x => TR.errosDaCena({ ...c, ...x }).join();
  assert.match(erro({ cenas: [] }), /1 a 8/); assert.match(erro({ cenas: [{ desenho() {} }] }), /quase nada/); assert.match(erro({ cenas: [{ desenho(l) { l.pessoa({ pose: 'voando' }); } }] }), /voando/); assert.match(erro({ cenas: [{ desenho(l) { l.reta([4000, 0]); } }] }), /grande demais/); assert.match(erro({ acende: 9 }), /acende/); assert.match(erro({ cores: { luz: 'azul' } }), /cores\.luz/); assert.equal(TR.errosDaCena(null).length, 1);
});
test('traço único: a linha não se parte, a caneta só anda para a frente e a câmera nunca a perde de vista', async () => {
  const { cenas, fecho } = await (await import('./exemplos/traco.js')).criar(), D = 16;
  for (const [largura, altura] of QUADROS_DE_TESTE) {
    const papel = TR.montaPapel(cenas, { largura, altura, fecho }), T = TR.temposDe(D, papel), cam = TR.cameraDe(papel, T, { largura, altura, duracao: D }), n = `${largura}x${altura}`;
    papel.P.slice(1).forEach((p, i) => assert.ok(Math.hypot(p.x - papel.P[i].x, p.y - papel.P[i].y) < 8, `${n}: a linha pula no ponto ${i}`));
    T.marcos.forEach((m, i) => assert.ok(m.de < m.ate && m.ate < m.sai && m.sai <= (T.marcos[i + 1]?.de ?? T.abre + 1e-6), `${n} ${i}`));
    let antes = -1; for (let t = 0; t <= D; t += 0.05) { const q = TR.pontaEm(t, papel, T), p = papel.P[Math.round(q)], [x, y, z] = cam(t); assert.ok(q >= antes - 1e-6, `${n}: a caneta voltou em ${t}`); antes = q; if (t < T.abre) assert.ok(Math.abs(p.x - x) * z < largura / 2 && Math.abs(p.y - y) * z < altura / 2, `${n}: a caneta saiu do quadro em ${t.toFixed(2)}`); }
    assert.equal(Math.round(antes), papel.P.length - 1);
    const [x, y, z] = cam(D); for (const c of papel.cenas) assert.ok(Math.abs(c.x - c.larg / 2 - x) * z < largura / 2 && Math.abs(c.x + c.larg / 2 - x) * z < largura / 2 && Math.abs(c.y0 - y) * z < altura / 2 && Math.abs(c.y1 - y) * z < altura / 2, `${n}: cena fora do plano final`);
  }
});
test('traço único: toda peça termina no chão, à direita, também espelhada (a luminária volta para onde saiu)', () => {
  for (const nome of TR.NOMES_DAS_PECAS.filter(k => k !== 'chao')) for (const vira of [false, true]) { const l = TR.novaCaneta(); l.reta([50, 0]); l[nome]({ vira, escala: 0.8 }); const [x, y] = l.onde; assert.ok(Math.abs(y) < 0.01 && (nome === 'luminaria' ? Math.abs(x - 50) < 0.01 : x > 60), `${nome} ${vira}: ${x}, ${y}`); }
  const l = TR.novaCaneta(); l.reta([10, 0]); l.volta(() => l.reta([10, -80], [60, -80])); assert.deepEqual(l.onde.map(Math.round), [10, 0]);
});
test('motor teatro de papel: contrato, prompt, palco e exemplo; nada para baixar', async () => {
  const { contrato, cena: c } = await ensaia('papel', 'uma avó que manda bolo para a rua inteira', 18, 'papel.js');
  for (const k of [...PP.NOMES_DAS_PECAS, ...PP.FERRAMENTAS]) assert.ok(contrato.includes(`p.${k}(`), k); for (const k of [...Object.keys(PP.CORES), ...PP.CABELOS]) assert.ok(contrato.includes('`' + k + '`'), k);
  assert.deepEqual(PP.errosDaCena(c, 18), []); const erro = (x, D = 18) => PP.errosDaCena({ ...c, ...x }, D).join();
  assert.match(erro({ sala: {} }), /sala\.desenho/); assert.match(erro({ rua: undefined }), /falta a rua/); assert.match(erro({ saidas: [[5, 6]] }), /1\.7 s/); assert.match(erro({}, 12), /saidas\[0\]/); assert.match(erro({ textos: [[0, 3, 'uma'], [2, 5, 'outra']] }), /textos\[1\]/); assert.match(erro({ cores: { mesa: 'marrom' } }), /cores\.mesa/); assert.equal(PP.errosDaCena(null, 18).length, 1);
});
test('teatro de papel: a janela enche o quadro na saída, a rua inteira aparece no fim e o que é da sala cabe em todo formato', () => {
  for (const [l, a] of QUADROS_DE_TESTE) {
    const m = PP.medidas(l, a), n = `${l}x${a}`, naTela = (k, [x, y]) => [(m.W / 2 + x * m.rua.s) * k.a + k.e, (m.rua.y + y * m.rua.s) * k.a + k.f], v = m.vidro, dentro = PP.cameraEm(0, m), fora = PP.cameraEm(1, m);
    const [x0, y0] = naTela(dentro, [-v.w / 2, m.janela - v.h / 2]), [x1, y1] = naTela(dentro, [v.w / 2, m.janela + v.h / 2]);
    for (const [q, w] of [[x0, 0], [y0, 0], [x1, m.W], [y1, m.H]]) assert.ok(Math.abs(q - w) < 0.01, `${n}: o vidro não encosta na borda (${q}, ${w})`);
    assert.ok(Math.abs(fora.a - 1) < 1e-9 && Math.abs(fora.e) < 1e-6 && Math.abs(fora.f) < 1e-6, n); assert.ok(naTela(fora, [0, m.rua.topo])[1] < 1);
    assert.ok(m.sala.dir >= 480 && m.sala.esq <= -480 && m.sala.topo <= -900, n); for (const [x, y, k] of m.lugares) assert.ok(Math.abs(x) + 170 * k <= m.sala.dir && y - 160 * k >= m.sala.topo, `${n}: lugar fora do quadro`);
  }
  assert.deepEqual([0, 5, 6.7, 10, 11.7, 15].map(t => PP.foraEm(t, [[5, 10]])), [0, 0, 1, 1, 0, 0]); assert.equal(PP.foraEm(9, [[5]]), 1); assert.equal(PP.foraEm(9, []), 0);
  assert.equal(PP.mola(0), 0); assert.ok(Math.abs(PP.mola(3) - 1) < 1e-3); assert.equal(PP.pose(0.99), 11 / 12);
  assert.deepEqual(PP.centroDaLuz([], { x: 1, y: 2 }), { x: 1, y: 2 }); assert.deepEqual(PP.centroDaLuz([[0, 0, 10, '#fff', 1], [10, 0, 10, '#fff', 1]]), { x: 5, y: 0 });
});
test('motor palavras e cartões: contrato, prompt, palco e exemplo; nada para baixar', async () => {
  const { contrato, cena: c } = await ensaia('palavras', 'como começar uma horta na varanda', 20, 'palavras.js');
  for (const k of [...Object.keys(PL.CARTOES), ...Object.keys(PL.ICONES), ...Object.keys(PL.CORES)]) assert.ok(contrato.includes('`' + k + '`'), k); for (const k of Object.keys(PL.ferramentas({}, PL.CORES)).filter(k => !['c', 'k'].includes(k))) assert.ok(contrato.includes(`d.${k}(`), k);
  assert.deepEqual(PL.errosDaCena(c, 20), []); const um = x => PL.errosDaCena({ falas: [{ de: 0, texto: 'Oi, *gente*', cartao: null, ...x }] }, 5).join();
  assert.equal(um({}), ''); assert.match(um({ texto: 'Oi, *gente' }), /asterisco/); assert.match(um({ texto: 'uma duas três quatro cinco seis sete oito nove dez' }), /reparta/); assert.match(um({ cartao: undefined }), /primeira fala/); assert.match(um({ cartao: { tipo: 'pizza' } }), /pizza/); assert.match(um({ cartao: { tipo: 'numero' } }), /numero/); assert.match(um({ cartao: { tipo: 'icones', itens: [{ icone: 'dragao', texto: 'x' }] } }), /icones/); assert.match(um({ tempos: [0.1] }), /por palavra \(2\)/); assert.match(um({ de: 2 }), /0,6 s/); assert.match(PL.errosDaCena(c, 16).join(), /falas\[5\]/); assert.equal(PL.errosDaCena(null, 5).length, 1);
});
test('palavras e cartões: a fala se reparte sem perder palavra, os tempos andam para a frente e as linhas cabem', () => {
  assert.deepEqual(PL.lerFala('Dez páginas *por dia*. | E só.'), [[{ s: 'Dez', forte: false }, { s: 'páginas', forte: false }, { s: 'por', forte: true }, { s: 'dia.', forte: true }], [{ s: 'E', forte: false }, { s: 'só.', forte: false }]]);
  const F = PL.monta([{ de: 0, texto: 'Quer ler *mais,* | mas falta tempo?' }, { de: 4, texto: 'Dois *tempos*', tempos: [4.5, 5.25] }], 8), T = F.flatMap(f => f.titulos), W = T.flatMap(t => t.palavras);
  assert.deepEqual(W.map(w => w.s), ['Quer', 'ler', 'mais,', 'mas', 'falta', 'tempo?', 'Dois', 'tempos']); W.slice(1).forEach((w, i) => assert.ok(w.t > W[i].t)); assert.deepEqual(W.slice(-2).map(w => w.t), [4.5, 5.25]); T.slice(1).forEach((t, i) => assert.equal(t.de, T[i].ate)); assert.deepEqual(F.map(f => f.cor), ['coral', 'sol']);
  const mede = w => w.s.length * 10, q = PL.lerFala('uma frase comprida que *pede quebra* de linha')[0], L = PL.emLinhas(q, 150, mede, 5); assert.deepEqual(L.flat(), q); assert.ok(L.every(l => l.reduce((s, w) => s + mede(w), 0) + 5 * (l.length - 1) <= 150)); assert.ok(L.every(l => l.every(w => w.forte === l[0].forte)));
  assert.equal(PL.sai(0), 0); assert.equal(PL.sai(1), 1); assert.equal(PL.salta(1), 1); assert.equal(PL.cor('#000000', '#ffffff', 0.5), '#808080');
});

import { pecasDeLuz, errosDoRoteiro, avisosDoRoteiro, cenaEm as cenaDeLuz, rosto, CARAS, FORMAS, PELES, ROUPAS, CABELOS, BICHOS, FUNDOS, pisca, passo as passoDeLuz, mola as molaDeLuz, raioDaTroca, tempoDaTroca } from './base/luz.js';
test('motor luz no escuro: contrato, prompt e palco; o contrato só promete peça e nome que existe, e não esquece nenhum', () => {
  const p = validaPedido({ pedido: 'a menor estrela guia um barco', motor: 'luz', duracao: 20 }), contrato = fs.readFileSync(contratoDe('luz'), 'utf8'), t = promptDe(p, { contrato });
  assert.equal(p.motor, 'luz'); assert.match(contratoDe('luz'), /CONTRATO-LUZ\.md$/); assert.equal(PALCOS.luz, 'luz.html'); assert.deepEqual(faltando('luz', { MEU_BOT_VIDEO_DADOS: '/nada' }), []);
  for (const x of ['a menor estrela guia um barco', MOTORES.luz.rotulo, contrato, 'até 42 palavras', 'luz.js']) assert.ok(t.includes(x), x.slice(0, 40)); assert.ok(!t.includes('undefined'));
  const g = new Proxy({}, { get: (o, k) => k === 'canvas' ? { width: 1080, height: 1920 } : k === 'createImageData' ? () => ({ data: new Uint8ClampedArray(4) }) : () => {} }), { kit } = pecasDeLuz({ g, L: 1000, A: 1778, D: 20, novaTela: () => [null, g], avisa() {} });
  for (const [, n] of contrato.matchAll(/kit\.(\w+)/g)) assert.ok(n in kit, n);
  const lista = r => contrato.match(r)[1].split(', ').sort();
  assert.deepEqual(lista(/forma: ([a-z, ]+)\./), Object.keys(FORMAS).sort()); assert.deepEqual(lista(/\| `cara` \| ([a-z, ]+)\./), Object.keys(CARAS).sort()); assert.deepEqual(lista(/pele: ([a-z, ]+)\./), Object.keys(PELES).sort());
  assert.deepEqual(lista(/roupa: ([a-z, ]+)\./), Object.keys(ROUPAS).sort()); assert.deepEqual(lista(/cabelo: ([a-z, ]+) \|/), [...CABELOS].sort()); assert.deepEqual(lista(/\| (gato, [a-z, ]+)\./), [...BICHOS].sort()); for (const f of Object.keys(FUNDOS)) assert.match(contrato, new RegExp(`\\b${f}\\b`), f);
});
test('luz no escuro: roteiro errado é recusado em português, o corrido dá aviso, e as curvas chegam onde dizem', () => {
  const f = () => {}, ok = [{ t: 0, desenha: f }, { t: 5, troca: 'circulo', desenha: f }]; assert.deepEqual(errosDoRoteiro(ok, [{ t: [0, 3], texto: 'oi' }], [], 10), []); assert.equal(errosDoRoteiro([], [], [], 10).length, 1);
  const e = errosDoRoteiro([{ t: 1, desenha: f }, { t: 1, troca: 'fusao' }, { t: 12, desenha: f }], [{ t: [3, 2], texto: 'x' }], [{ t: [0, 2] }], 10).join(' '); for (const x of ['começa em t: 0', 'falta desenha', 't tem de crescer', 'depois do fim', 'corte', 'legenda[0]', 'etiqueta[0]']) assert.ok(e.includes(x), x);
  assert.deepEqual(avisosDoRoteiro(ok, [{ t: [0, 3], texto: 'uma frase curta' }], [], 10), []); assert.equal(avisosDoRoteiro(ok, [{ t: [0, 1], texto: 'uma frase comprida demais para ler' }, { t: [0.5, 3], texto: 'oi' }], [{ t: [0, 0.5], texto: 'A' }], 6).length, 4);
  assert.deepEqual([0, 4.9, 5, 9].map(t => cenaDeLuz(ok, t)), [0, 0, 1, 1]); assert.throws(() => rosto('zangado'), /não conheço a cara/); assert.equal(rosto(['calmo', 'sono', 0.5]).fecha, 0.5); assert.equal(rosto(['calmo', 'sono', 9]).fecha, 1);
  assert.equal(pisca(1, 2), 0); assert.equal(pisca(2.08, 2), 1); assert.equal(pisca(3, 2), 0); assert.deepEqual([0, 1, 2].map(t => passoDeLuz(t, 0.5, 1.5)), [0, 0.5, 1]); assert.equal(molaDeLuz(0), 0); assert.ok(Math.abs(molaDeLuz(5) - 1) < 1e-3); for (const r of [707, 1020]) assert.ok(Math.abs(raioDaTroca(tempoDaTroca(r) - 0.13) - r) < 1e-6);
});
