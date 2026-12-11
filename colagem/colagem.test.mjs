// Testes do Estúdio de colagem que não precisam de Python, de voz nem do agente. Rodar: node --test colagem/*.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { FORMATOS, BATIDAS, FERRAMENTAS, PROIBIDAS, validaPedido, validaRoteiro, avisosDoRoteiro, estimativa, contaPalavras, falasDe, prepararPasta, pastaDaCena, promptRoteiro, promptRoteiroDoAudio, promptConstruir, promptAjuste, promptCorrecao, validaResposta, contrato } from './roteiro.mjs';
import { quadrosDe, espalhados, ambiente, VOZES, VELOCIDADE, FPS, VOZ_EM, RESPIRO } from './python.mjs';
import { ARQUIVOS, pastaDe, faltando, estado } from './fontes.mjs';

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const ROTEIRO = {
  titulo: 'O estado que custou uma ferrovia', gancho: 'Em mil novecentos e três, o Brasil comprou o Acre.',
  batidas: [{ fala: 'Em mil novecentos e três, o Brasil comprou o Acre.', tela: '1903' }, { fala: 'A terra era da Bolívia.', tela: 'LA PAZ' },
    { fala: 'O preço: dois milhões de libras.', tela: '2 MILHÕES' }, { fala: 'E o Acre ficou brasileiro.', tela: 'BRASILEIRO.' }, 'Fim da história.'],
  lugares: [{ nome: 'Petrópolis', lon: -43.18, lat: -22.51 }, { nome: 'sem lugar', lon: 'x', lat: 2 }, { nome: 'fora', lon: 500, lat: 0 }],
  fontes: [{ titulo: 'Tratado de Petrópolis', url: 'https://example.org/tratado' }, { titulo: 'endereço ruim', url: 'javascript:alert(1)' }],
  numero: '2.000.000 de libras', alternativas: ['a', 'b', 'c', 'd'],
};

test('o pedido: formato, voz e velocidade caem em valores que existem', () => {
  assert.throws(() => validaPedido({ pedido: 'oi' }), /história/);
  const p = validaPedido({ pedido: 'Como o Brasil comprou o Acre', formato: 'vertical', voz: 'ninguem', velocidade: 9 });
  assert.equal(p.largura, 1080); assert.equal(p.altura, 1920); assert.equal(p.voz, VOZES[0].id); assert.equal(p.velocidade, VELOCIDADE.max); assert.equal(p.narracao, 'local');
  const q = validaPedido({ pedido: 'Como o Brasil comprou o Acre', formato: 'redondo', narracao: 'enviada' }, { formato: 'vertical', voz: 'pf_dora', velocidade: 0.9 });
  assert.equal(q.formato, 'vertical'); assert.equal(q.voz, 'pf_dora'); assert.equal(q.velocidade, 0.9); assert.equal(q.narracao, 'enviada');
  assert.equal(validaPedido({ pedido: 'Como o Brasil comprou o Acre' }).formato, 'horizontal');
});

test('o roteiro: fica só o que é válido e a frase solta vira batida', () => {
  const r = validaRoteiro(ROTEIRO);
  assert.equal(r.batidas.length, 5); assert.equal(r.batidas[4].fala, 'Fim da história.');
  assert.deepEqual(r.lugares, [{ nome: 'Petrópolis', lon: -43.18, lat: -22.51 }]);
  assert.equal(r.fontes[0].url, 'https://example.org/tratado'); assert.equal(r.fontes[1].url, '');
  assert.equal(r.alternativas.length, 3);
  assert.throws(() => validaRoteiro({ batidas: ['uma', 'duas'] }), /3 batidas/);
  assert.throws(() => validaRoteiro(null), /formato/);
  assert.deepEqual(falasDe(r).batidas[1], 'A terra era da Bolívia.');
});

test('os avisos do roteiro: poucas batidas, sem fontes, algarismos na fala', () => {
  const r = validaRoteiro({ batidas: ['Em 1903 o Brasil comprou o Acre.', 'Era da Bolívia.', 'Ficou brasileiro.'] });
  const a = avisosDoRoteiro(r, 0.95).join(' | ');
  assert.match(a, /só 3 batidas/); assert.match(a, /sem fontes/); assert.match(a, /algarismos/);
  const bom = validaRoteiro({ ...ROTEIRO, batidas: [...ROTEIRO.batidas, 'Mais uma frase.'] });
  assert.deepEqual(avisosDoRoteiro(bom, 0.95), []);
});

test('a estimativa cresce com as palavras e diminui com a velocidade', () => {
  assert.equal(contaPalavras('O preço: dois milhões — de libras.'), 6);
  const b = validaRoteiro(ROTEIRO).batidas, lento = estimativa(b, 0.8), rapido = estimativa(b, 1.15);
  assert.equal(lento.palavras, rapido.palavras); assert.ok(lento.segundos > rapido.segundos); assert.ok(rapido.segundos > 5);
});

test('os quadros saem do timing com as mesmas contas do palco.py', () => {
  const t = { duracao: 10, batidas: [{ palavras: [{ p: 'a', t: 0.1 }] }, { palavras: [{ p: 'b', t: 4.0 }] }] };
  const q = quadrosDe(t);
  assert.equal(q.dur, Math.ceil((10 + RESPIRO) * FPS) + VOZ_EM); assert.deepEqual(q.inicio, [0, 4 * FPS + VOZ_EM - 6]);
  const e = espalhados(12, 0, q.dur); assert.equal(e.length, 12); assert.ok(e[0] > 0 && e[11] < q.dur); assert.deepEqual([...e].sort((a, b) => a - b), e);
  const py = fs.readFileSync(path.join(AQUI, 'base/palco.py'), 'utf8');
  assert.match(py, new RegExp(`VOZ_EM = ${VOZ_EM}\\b`)); assert.match(py, new RegExp(`RESPIRO = ${RESPIRO}\\b`));
});

test('o ambiente da cena leva o tamanho do quadro e as pastas dos tipos e dos mapas', () => {
  const env = { MEU_BOT_VIDEO_DADOS: '/tmp/pasta com espaco' }, a = ambiente('/x/cena', { largura: 1080, altura: 1920 }, env);
  assert.equal(a.COLAGEM_W, '1080'); assert.equal(a.COLAGEM_H, '1920'); assert.equal(a.COLAGEM_CENA, '/x/cena'); assert.equal(a.PYTHONHASHSEED, '0');
  assert.equal(a.COLAGEM_FONTES, pastaDe('tipos', env)); assert.equal(a.COLAGEM_GEO, pastaDe('mapas', env));
});

test('cada arquivo baixado tem endereço fixo e sha256; nada instalado numa pasta vazia', () => {
  for (const nome of ['tipos', 'mapas']) {
    const f = ARQUIVOS[nome]; assert.ok(f.licenca && f.rotulo && f.versao);
    for (const [nomeDoArquivo, url, sha256] of f.arquivos) { assert.ok(/^[\w.]+$/.test(nomeDoArquivo), nomeDoArquivo); assert.ok(/^[0-9a-f]{64}$/.test(sha256), nomeDoArquivo); assert.ok(/^https:\/\/raw\.githubusercontent\.com\/[^/]+\/[^/]+\/[0-9a-f]{40}\//.test(url), url); }
  }
  const env = { MEU_BOT_VIDEO_DADOS: fs.mkdtempSync(path.join(os.tmpdir(), 'colagem-teste-')) };
  assert.deepEqual(faltando(env).sort(), ['mapas', 'python', 'tipos']); assert.equal(estado(env).tipos.instalado, false);
  fs.rmSync(env.MEU_BOT_VIDEO_DADOS, { recursive: true, force: true });
});

test('cada formato tem a sua cena de exemplo, e o manual e o contrato citam o que existe', () => {
  for (const f of Object.values(FORMATOS)) assert.ok(fs.existsSync(path.join(AQUI, 'exemplos', f.exemplo, 'cena.py')), f.exemplo);
  const manual = fs.readFileSync(path.join(AQUI, 'MANUAL.md'), 'utf8');
  for (const m of manual.matchAll(/`(exemplos\/[\w-]+\/cena\.py)`/g)) assert.ok(fs.existsSync(path.join(AQUI, m[1])), m[1]);
  const figuras = fs.readFileSync(path.join(AQUI, 'base/figuras.py'), 'utf8');
  for (const m of (manual + contrato()).matchAll(/fg\.(\w+)\(/g)) assert.ok(new RegExp(`^(def|class) ${m[1]}\\b`, 'm').test(figuras), `fg.${m[1]} não existe em figuras.py`);
  assert.ok(contrato().length > 500);
});

test('os prompts levam o pedido, o formato, o exemplo certo e o contrato', () => {
  const p = { ...validaPedido({ pedido: 'Como o Brasil comprou o Acre', formato: 'vertical' }), roteiro: validaRoteiro(ROTEIRO), titulo: 'Acre' };
  const r = promptRoteiro(p, { gostos: 'sem piada', dica: 'mais curto' });
  assert.match(r, /Como o Brasil comprou o Acre/); assert.match(r, /1080 × 1920/); assert.match(r, /sem piada/); assert.match(r, /mais curto/); assert.match(r, /"fontes"/);
  assert.match(promptRoteiroDoAudio(p, 'em mil novecentos e três o brasil comprou o acre'), /NÃO reescreva a fala/);
  const c = promptConstruir(p, { contrato: 'CONTRATO-AQUI' });
  assert.match(c, /CONTRATO-AQUI/); assert.match(c, /exemplos\/acre\/cena\.py/); assert.match(c, /foto\.mjs/); assert.match(c, /dois milhões de libras/);
  assert.match(promptAjuste(p, 'aproxime a câmera na batida 3', {}), /aproxime a câmera/);
  assert.match(promptCorrecao(['a etiqueta "X" sai do quadro']), /sai do quadro/);
  assert.equal(validaResposta({ resumo: 'feito' }, p).titulo, 'Acre');
});

test('quem pesquisa não roda comando; quem constrói só roda o foto.mjs', () => {
  assert.doesNotMatch(FERRAMENTAS.roteiro, /Bash|Write|Edit/); assert.match(PROIBIDAS.roteiro, /Bash/);
  assert.match(FERRAMENTAS.cena, /Bash\(node foto\.mjs:\*\)/); assert.doesNotMatch(FERRAMENTAS.cena, /Bash,|Bash$|WebFetch|python/);
  assert.ok(BATIDAS.min < BATIDAS.max);
});

test('a pasta da cena ganha o roteiro e um foto.mjs que funciona de pasta com espaço', () => {
  const raiz = fs.mkdtempSync(path.join(os.tmpdir(), 'colagem com espaco-')), p = { roteiro: validaRoteiro(ROTEIRO) };
  const cena = prepararPasta(p, raiz);
  assert.equal(cena, pastaDaCena(raiz)); assert.equal(JSON.parse(fs.readFileSync(path.join(cena, 'roteiro.json'), 'utf8')).batidas.length, 5);
  const foto = fs.readFileSync(path.join(cena, 'foto.mjs'), 'utf8'); assert.match(foto, /MBV_FOTO/); assert.match(foto, /file:\/\/.*python\.mjs/);
  fs.rmSync(raiz, { recursive: true, force: true });
});
