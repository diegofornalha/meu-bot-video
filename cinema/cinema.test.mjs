// Testes do Estúdio de cinema que não precisam do Blender, do agente nem de rede (rodam no checar.sh e na esteira).
import test from 'node:test'; import assert from 'node:assert/strict';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { RECEITAS, FORMATOS, DURACAO, FERRAMENTAS, validaPedido, validaFicha, validaResposta, prepararPasta, pastaDaCena, promptFicha, promptConstruir, promptAjuste, promptCorrecao, contrato } from './receitas.mjs';
import { lerVersao, versaoServe, argumentosDoPalco, lerSaida, lerArgs, espalhados, problemasDasFotos, acharBlender } from './blender.mjs';
import { AMOSTRAS, FOLGA, acertaCfg, orcamento, estimativaMin, quadrosQueFaltam } from './render.mjs';
import { nomeParaSalvar, caminhoLivre } from './salvar.mjs';

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'cinema-'));
const ficha = { receita: 'barras', titulo: 'Cinco barras', plano: 'cinco barras que crescem', desenho: 'barras cinza, a última azul #0038A8', animacao: '0–3 s sobem', luz: 'macia', acabamento: 'lente 40', textos: [] };

test('cada receita tem o texto dela e uma cena de exemplo com montar(ctx)', () => {
  for (const id of Object.keys(RECEITAS)) {
    assert.ok(fs.existsSync(path.join(AQUI, 'receitas', `${id}.md`)), `falta receitas/${id}.md`);
    const ex = fs.readFileSync(path.join(AQUI, 'exemplos', `${id}.py`), 'utf8');
    assert.match(ex, /^def montar\(ctx\):/m); assert.match(ex, /^import mbv/m); assert.match(ex, /mbv\.camera\(/);
  }
});
test('o agente nunca recebe o Blender, o Python nem um Bash solto', () => {
  const f = FERRAMENTAS.split(',');
  assert.ok(f.includes('Bash(node foto.mjs:*)'));
  for (const x of f) { assert.notEqual(x, 'Bash'); assert.doesNotMatch(x, /blender|python|Bash\(\*|Bash\(node:\*\)|WebFetch|WebSearch/i); }
});
test('pedido: frase curta é recusada; formato e duração caem nos padrões e nos limites', () => {
  assert.throws(() => validaPedido({ pedido: 'oi' }), /uma frase/);
  const p = validaPedido({ pedido: 'um dominó que cai', formato: 'nao-existe', duracao: 99 }, { formato: 'vertical' });
  assert.equal(p.formato, 'vertical'); assert.equal(p.duracao, DURACAO.max); assert.equal(p.largura, 1080); assert.equal(p.altura, 1920);
  assert.equal(validaPedido({ pedido: 'um dominó que cai', duracao: 1 }).duracao, DURACAO.min);
  assert.equal(validaPedido({ pedido: 'um dominó que cai' }).formato, 'horizontal');
  for (const f of Object.values(FORMATOS)) { assert.equal(f.largura % 2, 0); assert.equal(f.altura % 2, 0); }
});
test('ficha: receita desconhecida vira laço, textos viram lista, falta do essencial é erro', () => {
  const f = validaFicha({ ...ficha, receita: 'xyz', textos: 'Um\n\nDois' });
  assert.equal(f.receita, 'laco'); assert.deepEqual(f.textos, ['Um', 'Dois']);
  assert.throws(() => validaFicha({ receita: 'barras', plano: '' }), /o plano e o que se vê/);
  assert.throws(() => validaFicha(null), /formato combinado/);
});
test('prompts: a ficha lista as receitas; a construção leva a ficha, o contrato e os gostos; sem texto fica dito', () => {
  const p = { ...validaPedido({ pedido: 'cinco barras: 12, 18, 31, 47 e 82' }), ficha: validaFicha(ficha) };
  const a = promptFicha(p, { gostos: 'REGRA: zero texto na tela' });
  for (const id of Object.keys(RECEITAS)) assert.ok(a.includes(`\`${id}\``));
  assert.ok(a.includes('zero texto na tela')); assert.ok(a.includes('12, 18, 31, 47 e 82'));
  const b = promptConstruir(p, { contrato: contrato(), gostos: 'REGRA: zero texto na tela' });
  assert.ok(b.includes('#0038A8')); assert.ok(b.includes('NENHUM. O plano não tem texto.')); assert.ok(b.includes('Só `montar(ctx)`')); assert.ok(b.includes('zero texto na tela'));
  assert.ok(b.includes('node foto.mjs --folha 6')); assert.ok(b.includes('quadroDeTeste'));
  assert.ok(promptAjuste(p, 'câmera mais perto').includes('câmera mais perto'));
  assert.ok(promptAjuste(p, 'câmera mais perto', { conversaNova: true, contrato: contrato() }).includes('A ficha aprovada'));
  assert.ok(promptCorrecao(['quadro preto em 1.0 s']).includes('quadro preto em 1.0 s'));
});
test('o contrato não cita nada que a biblioteca não tenha', () => {
  const mbv = fs.readFileSync(path.join(AQUI, 'base', 'mbv.py'), 'utf8');
  const linha = contrato().split('\n').filter(l => l.includes('`cor`')).join(' ') + contrato().split('\n').filter(l => l.includes('`chave`')).join(' ');
  const nomes = [...linha.matchAll(/`([a-z_]+)`/g)].map(m => m[1]).filter(n => !['mbv', 'bpy'].includes(n));
  assert.ok(nomes.length >= 15);
  for (const n of nomes) assert.match(mbv, new RegExp(`^def ${n}\\(`, 'm'), `mbv.py não tem ${n}`);
});
test('resposta do agente: quadro de teste fora do plano cai em 70% da duração; cenas inválidas saem', () => {
  const p = { pedido: 'um dominó', duracao: 5, ficha: { titulo: 'Dominó' } };
  const r = validaResposta({ resumo: 'x', quadroDeTeste: 99, cenas: [{ de: 0, ate: 2, o_que: 'a' }, { de: 3, ate: 1, o_que: 'b' }] }, p);
  assert.equal(r.quadroDeTeste, 3.5); assert.equal(r.cenas.length, 1); assert.equal(r.titulo, 'Dominó');
  assert.equal(validaResposta({ quadroDeTeste: 2.2 }, p).quadroDeTeste, 2.2);
});
test('a pasta da cena nasce com o exemplo da receita e um foto.mjs que aponta para este repositório; a cena existente fica', () => {
  const d = tmp(), p = { ficha: { receita: 'domino' } };
  const cena = prepararPasta(p, d); assert.equal(cena, pastaDaCena(d));
  assert.equal(fs.readFileSync(path.join(cena, 'cena.py'), 'utf8'), fs.readFileSync(path.join(AQUI, 'exemplos', 'domino.py'), 'utf8'));
  const foto = fs.readFileSync(path.join(cena, 'foto.mjs'), 'utf8'); assert.ok(foto.includes('MBV_FOTO')); assert.ok(foto.includes('blender.mjs'));
  fs.writeFileSync(path.join(cena, 'cena.py'), '# minha'); prepararPasta(p, d);
  assert.equal(fs.readFileSync(path.join(cena, 'cena.py'), 'utf8'), '# minha');
  fs.rmSync(d, { recursive: true, force: true });
});
test('blender: versão lida do --version, mínimo 4.2, caminho pela variável de ambiente', () => {
  assert.deepEqual(lerVersao('Blender 4.5.17 LTS\n\tbuild date'), [4, 5, 17]); assert.deepEqual(lerVersao('Blender 5.0'), [5, 0, 0]); assert.equal(lerVersao('zsh: not found'), null);
  assert.ok(versaoServe([4, 2, 0])); assert.ok(versaoServe([5, 0, 0])); assert.ok(!versaoServe([4, 1, 9])); assert.ok(!versaoServe([3, 6, 0])); assert.ok(!versaoServe(null));
  const d = tmp(), falso = path.join(d, 'blender'); fs.writeFileSync(falso, '');
  assert.equal(acharBlender({ MEU_BOT_VIDEO_BLENDER: falso }), falso);
  fs.rmSync(d, { recursive: true, force: true });
});
test('blender: os argumentos rodam sem janela, num arquivo vazio, e o que é da cena vai depois do --', () => {
  const a = argumentosDoPalco({ cena: '/x/com espaco/cena', modo: 'render', amostras: 32, de: 10, ate: 20, saida: '/x/q' });
  assert.deepEqual(a.slice(0, 4), ['-b', '--factory-startup', '--python-exit-code', '1']);
  const i = a.indexOf('--'); assert.ok(i > 0 && a[i - 1].endsWith(path.join('base', 'palco.py')));
  const resto = a.slice(i + 1); assert.equal(resto[resto.indexOf('--cena') + 1], '/x/com espaco/cena'); assert.equal(resto[resto.indexOf('--de') + 1], '10'); assert.ok(!resto.includes('--instantes'));
  assert.equal(argumentosDoPalco({ cena: '/c', modo: 'foto', instantes: [0.5, 2] }).at(-1), '0.500,2.000');
});
test('blender: a saída do palco vira quadros, problemas (sem repetir) e erro', () => {
  const r = lerSaida('Fra:1 lixo\nMBV {"quadro":1,"t":0,"luz":0.5,"contraste":0.1}\nPROBLEMA: o texto "A" sai do quadro em 1 s\nPROBLEMA: o texto "A" sai do quadro em 1 s\nMBV {quebrado\nERRO: NameError: x\n');
  assert.equal(r.quadros.length, 1); assert.deepEqual(r.problemas, ['o texto "A" sai do quadro em 1 s']); assert.equal(r.erro, 'NameError: x');
});
test('foto.mjs: sem argumento é a folha de 6; limites de --folha e --t; instantes espalhados ficam dentro do plano', () => {
  assert.deepEqual(lerArgs([], 5), { instantes: null, folha: 6 }); assert.deepEqual(lerArgs(['--folha', '4'], 5), { instantes: null, folha: 4 });
  assert.deepEqual(lerArgs(['--t', '1.5,3'], 5).instantes, [1.5, 3]);
  assert.throws(() => lerArgs(['--folha', '40'], 5), /de 2 a 12/); assert.throws(() => lerArgs(['--t', '9'], 5), /entre 0 e 5/); assert.throws(() => lerArgs(['--t', 'a'], 5));
  const e = espalhados(6, 5); assert.equal(e.length, 6); assert.ok(e[0] > 0 && e[5] < 5);
});
test('conferência: erro do Blender, quadro preto, quadro de uma cor só, cena parada e nenhum quadro são reprovados; cena boa passa', () => {
  const bom = (t, igual = false) => ({ t, luz: 0.5, contraste: 0.1, igualAoAnterior: igual });
  assert.deepEqual(problemasDasFotos({ quadros: [bom(0), bom(1), bom(2)] }), []);
  assert.match(problemasDasFotos({ quadros: [], erro: 'NameError: x' })[0], /deu erro no Blender: NameError/);
  assert.match(problemasDasFotos({ quadros: [{ t: 0, luz: 0, contraste: 0 }, { t: 1, luz: 0, contraste: 0 }] })[0], /todos os quadros conferidos saíram pretos/);
  assert.match(problemasDasFotos({ quadros: [bom(0), { t: 1, luz: 0.001, contraste: 0 }, bom(2)] })[0], /quadro preto em 1\.0 s/);
  assert.match(problemasDasFotos({ quadros: [bom(0), { t: 1, luz: 0.9, contraste: 0.001 }, bom(2)] })[0], /uma cor só em 1\.0 s/);
  assert.match(problemasDasFotos({ quadros: [bom(0), bom(1, true), bom(2, true)] })[0], /cena está parada/);
  assert.match(problemasDasFotos({ quadros: [] })[0], /não gravou nenhum quadro/);
  assert.deepEqual(problemasDasFotos({ quadros: [bom(0), bom(1)], problemas: ['o texto "A" sai do quadro em 1 s'] }), ['o texto "A" sai do quadro em 1 s']);
});
test('formato do clipe: lados pares e duração em quadros inteiros', () => {
  const c = acertaCfg({ largura: 1081, altura: 1919, fps: 30, duracao: 4.01 });
  assert.equal(c.largura % 2, 0); assert.equal(c.altura % 2, 0); assert.equal(c.quadros, 120); assert.equal(c.duracao, 4);
});
test('orçamento: cabe no teto fica como está; acima do teto as amostras caem na proporção, até o mínimo; a estimativa leva folga', () => {
  assert.equal(estimativaMin(6, 150), +(15 * FOLGA).toFixed(1)); assert.ok(FOLGA >= 1.1);
  assert.deepEqual(orcamento({ segundosPorQuadro: 6, quadros: 150, amostras: 64, tetoMin: 30 }), { minutos: estimativaMin(6, 150), amostras: 64, reduziu: false, cabe: true });
  const o = orcamento({ segundosPorQuadro: 24, quadros: 150, amostras: 64, tetoMin: 30 });   // o dobro do teto (mais a folga) → menos da metade das amostras
  assert.ok(o.amostras < 32 && o.amostras >= 20); assert.ok(o.reduziu); assert.ok(o.cabe); assert.ok(o.minutos <= 30);
  const p = orcamento({ segundosPorQuadro: 600, quadros: 240, amostras: 64, tetoMin: 30 });
  assert.equal(p.amostras, AMOSTRAS.minimo); assert.ok(!p.cabe);
});
test('retomada do render: só os quadros que não estão no disco (ou estão vazios) faltam', () => {
  const d = tmp();
  assert.deepEqual(quadrosQueFaltam(d, 4), [1, 2, 3, 4]);
  fs.writeFileSync(path.join(d, '00001.png'), 'x'); fs.writeFileSync(path.join(d, '00002.png'), 'x'); fs.writeFileSync(path.join(d, '00003.png'), '');
  assert.deepEqual(quadrosQueFaltam(d, 4), [3, 4]);
  fs.rmSync(d, { recursive: true, force: true });
});
test('salvar: nome legível e sem sobrescrever o que já existe na pasta', () => {
  const d = tmp(), nome = nomeParaSalvar({ titulo: 'Dominó: a última peça', pedido: 'x', versao: 2 }, 'video');
  assert.match(nome, /^domino-a-ultima-peca.*\.mp4$/);
  fs.writeFileSync(path.join(d, nome), ''); assert.notEqual(caminhoLivre(d, nome), path.join(d, nome));
  fs.rmSync(d, { recursive: true, force: true });
});
