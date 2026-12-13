// O contrato do agregador com o meu-bot: as regras do modulos.json para as entradas `repo` (o módulo mora em outro
// repositório) e `pasta` (mora aqui), o que cada repositório precisa trazer, e as marcas que o workflow Entrar cria.
// Sem rede: o que vem dos repositórios entra aqui como dado de mentira.
//   node --test tests/*.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { conferirManifesto, conferirPastas, conferirRepos, marcaMaisNova, repoValido, rotuloRepo } from '../ferramentas/manifesto.mjs';
import { marcasDe, naFila } from '../ferramentas/entrar.mjs';

const RAIZ = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const A = 'a'.repeat(40), B = 'b'.repeat(40);
const U = 'https://github.com/dono/meu-bot-video-x';
const man = (...modulos) => ({ produto: 'meu-bot-video', modulos });
const errosDe = (...modulos) => conferirManifesto(man(...modulos)).erros;
/** O modulos.json do repositório de um módulo. */
const doModulo = (id, porta, versao = '1.2.3', mais = {}) => ({ produto: 'meu-bot-video', modulos: [{ id, versao, pasta: 'modulo', ...(porta ? { pagina: { rotulo: 'Página', porta, caminho: '/' } } : {}), ...mais }] });

test('o modulos.json deste repositório: só entradas repo, todas com id e commit fixado', () => {
  const m = conferirManifesto(JSON.parse(fs.readFileSync(path.join(RAIZ, 'modulos.json'), 'utf8')));
  assert.deepEqual(m.erros, []);
  assert.deepEqual(m.avisos, []);
  assert.equal(m.produto, 'meu-bot-video');
  assert.deepEqual(m.repos.map((r) => r.id), ['video-cartoon', 'video-tela', 'video-generativo', 'folha-de-quadros', 'video-cinema', 'video-fantasia', 'video-colagem', 'video-biblia']);
  for (const r of m.repos) { assert.match(r.commit, /^[0-9a-f]{40}$/, r.id); assert.match(r.url, /^https:\/\/github\.com\/diegofornalha\/meu-bot-video-[a-z]+$/, r.id); }
  const readme = fs.readFileSync(path.join(RAIZ, 'README.md'), 'utf8');
  for (const r of m.repos) assert.ok(readme.split('\n').some((l) => l.includes(`(${r.url})`) && l.includes(`\`${r.id}\``)), `README.md: falta a linha de ${r.id} na tabela`);
});

test('entrada repo: URL, id e commit', () => {
  assert.deepEqual(errosDe({ repo: U, commit: A, id: 'video-x' }), []);
  assert.match(errosDe({ repo: 'file:///tmp/x', id: 'video-x' })[0], /repo precisa ser a URL/);
  assert.match(errosDe({ repo: '../x', id: 'video-x' })[0], /repo precisa ser a URL/);
  assert.match(errosDe({ repo: 'https://github.com/dono/../x', id: 'video-x' })[0], /repo precisa ser a URL/);
  assert.match(errosDe({ repo: U, commit: 'abc1234', id: 'video-x' })[0], /commit precisa ser o hash inteiro/);
  assert.match(errosDe({ repo: U, commit: A.toUpperCase(), id: 'video-x' })[0], /commit precisa ser o hash inteiro/);
  assert.match(errosDe({ repo: U, commit: A, id: 'Video X' })[0], /id inválido/);
  assert.match(errosDe({ repo: U, commit: A })[0], /falta o id/);
  assert.match(errosDe({ repo: U, commit: A, id: 'video-x', pasta: 'modulo' })[0], /pasta ou repo/);
  assert.match(errosDe({ repo: U, commit: A, id: 'video-x' }, { repo: U.replace('dono', 'Dono'), commit: B, id: 'video-y' })[0], /repo repetido/);
  assert.match(errosDe({ repo: U, commit: A, id: 'video-x' }, { repo: `${U}2`, commit: B, id: 'video-x' })[0], /id repetido/);
  assert.ok(repoValido('git@github.com:dono/repo.git') && repoValido('ssh://git@host/dono/repo') && !repoValido('http://github.com/dono/repo') && !repoValido(7));
  assert.equal(rotuloRepo('https://github.com/Dono/Repo.git'), 'Dono/Repo');
});

test('entrada repo sem commit passa com aviso (o app seguiria o último commit); versão e pasta não são pedidas', () => {
  const m = conferirManifesto(man({ repo: U, id: 'video-x' }));
  assert.deepEqual(m.erros, []);
  assert.match(m.avisos[0], /sem commit/);
  assert.deepEqual(m.repos, [{ url: U, commit: null, id: 'video-x' }]);
  assert.match(conferirManifesto(man({ repo: U, commit: A, id: 'video-x', versao: '1.0.0' })).avisos[0], /versao é ignorado/);
});

test('entrada pasta segue valendo, sozinha ou misturada com repo', () => {
  const m = conferirManifesto(man({ id: 'meu-modulo', versao: '0.1.0', pasta: 'modulo', testar: 'testar.sh' }, { repo: U, commit: A, id: 'video-x' }));
  assert.deepEqual(m.erros, []);
  assert.deepEqual(m.pastas, [{ id: 'meu-modulo', versao: '0.1.0', pasta: 'modulo', scripts: ['instalar.sh', 'desinstalar.sh', 'testar.sh'], porta: null }]);
  assert.equal(m.repos.length, 1);
  assert.match(errosDe({ id: 'meu-modulo', pasta: 'modulo' })[0], /versao precisa ser x\.y\.z/);
  assert.match(errosDe({ id: 'meu-modulo', versao: '0.1.0', pasta: '../fora' })[0], /pasta inválida/);
  assert.match(errosDe({ id: 'meu-modulo', versao: '0.1.0', instalar: 'rm -rf.sh' })[0], /<nome>\.sh/);
  assert.match(errosDe({ id: 'video-x', versao: '0.1.0' }, { repo: U, commit: A, id: 'video-x' })[0], /id repetido/);
  assert.match(conferirManifesto({ produto: 'outro', modulos: [] }).erros.join('\n'), /produto[\s\S]*nenhum módulo/);
  assert.match(conferirManifesto([]).erros[0], /não é um objeto/);
});

test('entrada pasta no disco: scripts presentes e a versão do CHANGELOG.md da pasta', () => {
  const raiz = fs.mkdtempSync(path.join(os.tmpdir(), 'agregador teste '));
  try {
    fs.mkdirSync(path.join(raiz, 'modulo'));
    fs.writeFileSync(path.join(raiz, 'modulo', 'instalar.sh'), '');
    fs.writeFileSync(path.join(raiz, 'modulo', 'CHANGELOG.md'), '# x\n\n## 0.2.0 · hoje\n\n## 0.1.0\n');
    const { pastas } = conferirManifesto(man({ id: 'meu-modulo', versao: '0.1.0', pasta: 'modulo' }));
    assert.deepEqual(conferirPastas(pastas, raiz), ['meu-modulo: falta modulo/desinstalar.sh', 'versão meu-modulo: modulos.json diz 0.1.0 e o modulo/CHANGELOG.md diz 0.2.0']);
  } finally { fs.rmSync(raiz, { recursive: true, force: true }); }
});

test('o que cada repositório traz: um módulo só, o id declarado, portas sem repetir, commit de uma marca', () => {
  const m = conferirManifesto(man({ repo: U, commit: A, id: 'video-x' }, { repo: `${U}2`, commit: B, id: 'video-y' }));
  const bom = { [U]: { commit: A, manifesto: doModulo('video-x', 8865), marcas: { 'video-x-v1.2.3': A } }, [`${U}2`]: { commit: B, manifesto: doModulo('video-y', 8867), marcas: { 'video-y-v1.2.3': B } } };
  const readme = '| Vídeo X | `video-x` | [dono/meu-bot-video-x](u) | 8865 |\n| Vídeo Y | `video-y` | [dono/meu-bot-video-x2](u) | 8867 |';
  const r = conferirRepos(m, bom, readme);
  assert.deepEqual(r.erros, []); assert.deepEqual(r.avisos, []);
  assert.deepEqual(r.tabela, [{ id: 'video-x', porta: 8865, versao: '1.2.3', commit: A, repo: 'dono/meu-bot-video-x' }, { id: 'video-y', porta: 8867, versao: '1.2.3', commit: B, repo: 'dono/meu-bot-video-x2' }]);
  const com = (troca) => conferirRepos(m, { ...bom, [`${U}2`]: { ...bom[`${U}2`], ...troca } }, readme);
  assert.match(com({ manifesto: doModulo('video-y', 8865) }).erros[0], /a porta 8865 já é do módulo video-x/);
  assert.match(com({ manifesto: doModulo('video-z', 8867) }).erros[0], /traz o módulo video-z, mas o modulos\.json daqui diz video-y/);
  const outro = com({ manifesto: { produto: 'meu-bot-outro', modulos: doModulo('video-y', 8867).modulos } });
  assert.deepEqual(outro.erros, []); assert.match(outro.avisos[0], /diz produto meu-bot-outro; por aqui o app o liga como meu-bot-video/);
  assert.match(com({ manifesto: man({ repo: U, commit: A, id: 'video-y' }) }).erros[0], /é um agregador/);
  assert.match(com({ manifesto: { produto: 'meu-bot-video', modulos: [...doModulo('video-y', 8867).modulos, ...doModulo('video-w', 8869).modulos] } }).erros[0], /traz 2 módulos/);
  assert.match(com({ manifesto: doModulo('video-y', 8867, 'x') }).erros[0], /não passa/);
  assert.match(com({ marcas: {} }).erros[0], /não é o da marca video-y-v1\.2\.3, que não existe/);
  assert.match(com({ marcas: { 'video-y-v1.2.3': A } }).erros[0], /não é o da marca video-y-v1\.2\.3 \(aaaaaaa\)/);
  assert.match(com({ marcas: { 'video-y-v1.2.3': B, 'video-y-v1.10.0': A } }).avisos[0], /já existe a 1\.10\.0/);
  assert.match(com({ manifesto: doModulo('video-y', 8870) }).erros[0], /README\.md: a tabela não tem a linha/);
  // Repositório fora do alcance não reprova: vira aviso, e os outros seguem conferidos.
  const fora = conferirRepos(m, { [U]: bom[U], [`${U}2`]: { falha: 'sem rede' } }, readme);
  assert.deepEqual(fora.erros, []); assert.match(fora.avisos[0], /não conferi pela rede \(sem rede\)/); assert.equal(fora.tabela.length, 1);
  assert.match(conferirRepos(m, { ...bom, [`${U}2`]: { recusa: 'nesse commit não há um modulos.json na raiz' } }, readme).erros[0], /meu-bot-video-x2: nesse commit não há/);
  // Módulo em pasta daqui também disputa a porta.
  const misto = conferirManifesto(man({ id: 'meu-modulo', versao: '0.1.0', pagina: { rotulo: 'P', porta: 8865, caminho: '/' } }, { repo: U, commit: A, id: 'video-x' }));
  assert.match(conferirRepos(misto, bom).erros[0], /a porta 8865 já é do módulo meu-modulo/);
});

test('a marca mais nova de um módulo: maior versão, só as do id', () => {
  assert.deepEqual(marcaMaisNova({ 'video-x-v0.9.0': A, 'video-x-v0.10.0': B, 'video-xy-v9.0.0': A, 'v1.0.0': A, 'video-x-vfoo': A }, 'video-x'), { marca: 'video-x-v0.10.0', versao: '0.10.0', commit: B });
  assert.equal(marcaMaisNova({ 'v1.0.0': A }, 'video-x'), null);
});

test('Entrar: marca só para módulo em pasta daqui; entrada repo não gera marca (nem "vundefined")', () => {
  assert.deepEqual(marcasDe(JSON.parse(fs.readFileSync(path.join(RAIZ, 'modulos.json'), 'utf8')).modulos), []);
  assert.deepEqual(marcasDe([{ repo: U, commit: A, id: 'video-x' }, { id: 'meu-modulo', versao: '0.1.0', pasta: 'modulo' }, { id: 'sem-versao' }, null]), ['meu-modulo-v0.1.0']);
  assert.deepEqual(marcasDe(undefined), []);
});

test('Entrar: rascunho e NÃO MESCLAR ficam fora da fila', () => {
  const pr = { autor: 'diegofornalha', deFork: false, rascunho: false, rotulos: [], titulo: 'x', base: 'main' };
  assert.equal(naFila(pr, 'main').entra, true);
  assert.equal(naFila({ ...pr, rascunho: true }, 'main').motivo, 'rascunho');
  assert.equal(naFila({ ...pr, titulo: 'NÃO MESCLAR: agregador' }, 'main').entra, false);
  assert.equal(naFila({ ...pr, rotulos: ['nao-mesclar'] }, 'main').entra, false);
});
