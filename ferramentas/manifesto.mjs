#!/usr/bin/env node
// A prova do modulos.json deste repositório, que é um AGREGADOR: cada entrada aponta para o repositório de um módulo
// (`{"repo": "<url>", "commit": "<40 hex>", "id": "<id>"}`) ou, como antes, traz o módulo numa pasta daqui (`pasta`).
// As regras são as do meu-bot (src/main/modulos/modulos-core.ts, `parseManifesto` e `repoRef`): o que ele recusa, esta
// prova recusa antes de a PR entrar.
//   node ferramentas/manifesto.mjs            confere o arquivo e, pela rede, cada repositório no commit fixado
//   node ferramentas/manifesto.mjs --local    só o arquivo (sem rede)
// Com a rede: lê o modulos.json de cada repositório no commit (sem baixar o resto) e confere que ele traz um módulo só,
// com o id declarado aqui, que nenhuma porta de página se repete, que o commit é o de uma marca
// `<id>-v<versão>` daquele repositório e que a tabela do README.md diz a porta certa. Repositório fora do alcance é aviso.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ID_RE = /^[a-z][a-z0-9-]{1,40}$/;
const VERSAO_RE = /^\d+\.\d+\.\d+$/;
const PASTA_RE = /^[a-z0-9][a-z0-9._-]{0,60}$/;
const SCRIPT_RE = /^[A-Za-z0-9_.-]{1,60}\.sh$/;
const PRODUTO_RE = /^meu-bot-[a-z0-9-]{1,30}$/;
export const COMMIT_RE = /^[0-9a-f]{40}$/;
const REPO_HTTPS_RE = /^(https|ssh):\/\/[A-Za-z0-9][A-Za-z0-9._~@:/-]{2,300}$/;
const REPO_SCP_RE = /^git@[A-Za-z0-9][A-Za-z0-9.-]{0,100}:[A-Za-z0-9][A-Za-z0-9._~/-]{2,200}$/;
/** A URL de um repositório git que o meu-bot aceita: https, ssh:// ou git@host:caminho; nunca file:// nem pasta local. */
export const repoValido = (url) => typeof url === 'string' && !url.includes('..') && (REPO_HTTPS_RE.test(url) || REPO_SCP_RE.test(url));
/** "dono/nome" de uma URL do GitHub (como o app mostra); fora dele, "host/caminho". */
export const rotuloRepo = (url) => url.replace(/\/+$/, '').replace(/\.git$/i, '').replace(/^(https|ssh):\/\//, '').replace(/^[^@/]*@/, '').replace(':', '/').replace(/^github\.com\//i, '');

/**
 * O modulos.json já lido → { erros, avisos, produto, repos, pastas }. `repos`: as entradas `repo` ({ url, commit, id });
 * `pastas`: as entradas com o módulo aqui ({ id, versao, pasta, scripts }). Não toca no disco nem na rede.
 */
export function conferirManifesto(raw) {
  const erros = [], avisos = [], repos = [], pastas = [];
  if (raw === null || typeof raw !== 'object' || Array.isArray(raw)) return { erros: ['modulos.json: não é um objeto'], avisos, produto: '', repos, pastas };
  const produto = typeof raw.produto === 'string' ? raw.produto.trim() : '';
  if (!PRODUTO_RE.test(produto)) erros.push('modulos.json: `produto` precisa ser meu-bot-<nome> (o add-on na licença)');
  const lista = Array.isArray(raw.modulos) ? raw.modulos : [];
  const idUsado = (id) => pastas.some((x) => x.id === id) || repos.some((x) => x.id === id);
  for (const [i, v] of lista.entries()) {
    const m = v !== null && typeof v === 'object' ? v : {};
    const id = typeof m.id === 'string' ? m.id.trim() : '';
    const onde = `modulos.json: módulo ${i + 1}${id ? ` (${id})` : ''}`;
    if (m.repo !== undefined) {
      if (m.pasta !== undefined) { erros.push(`${onde}: use pasta ou repo, não os dois`); continue; }
      if (!repoValido(m.repo)) { erros.push(`${onde}: repo precisa ser a URL de um repositório git (https://, ssh:// ou git@host:caminho)`); continue; }
      if (m.commit !== undefined && (typeof m.commit !== 'string' || !COMMIT_RE.test(m.commit))) { erros.push(`${onde}: commit precisa ser o hash inteiro (40 caracteres)`); continue; }
      if (m.id !== undefined && !ID_RE.test(id)) { erros.push(`${onde}: id inválido (letras minúsculas, números e hífen)`); continue; }
      if (repos.some((x) => x.url.toLowerCase() === m.repo.toLowerCase())) { erros.push(`${onde}: repo repetido`); continue; }
      if (m.id !== undefined && idUsado(id)) { erros.push(`${onde}: id repetido`); continue; }
      // O meu-bot aceita a entrada sem `id` e sem `commit`; aqui os dois são a regra da casa (README › Como um módulo chega a quem usa).
      if (m.id === undefined) erros.push(`${onde}: falta o id (aqui toda entrada repo diz o id do módulo que traz)`);
      if (m.commit === undefined) avisos.push(`${onde}: sem commit, o app segue o último commit do repositório; a regra aqui é fixar (node ferramentas/fixar.mjs)`);
      for (const k of Object.keys(m)) if (!['repo', 'commit', 'id'].includes(k)) avisos.push(`${onde}: o campo ${k} é ignorado numa entrada repo (a ficha vem do repositório do módulo)`);
      repos.push({ url: m.repo, commit: m.commit ?? null, id: m.id === undefined ? null : id });
      continue;
    }
    if (!ID_RE.test(id)) { erros.push(`${onde}: id inválido (letras minúsculas, números e hífen)`); continue; }
    if (idUsado(id)) { erros.push(`${onde}: id repetido`); continue; }
    const versao = typeof m.versao === 'string' ? m.versao.trim() : '';
    if (!VERSAO_RE.test(versao)) { erros.push(`${onde}: versao precisa ser x.y.z`); continue; }
    const pasta = (typeof m.pasta === 'string' && m.pasta.trim()) || id;
    if (!PASTA_RE.test(pasta)) { erros.push(`${onde}: pasta inválida`); continue; }
    const scripts = [m.instalar || 'instalar.sh', m.desinstalar || 'desinstalar.sh', ...(m.testar ? [m.testar] : [])];
    if (scripts.some((s) => typeof s !== 'string' || !SCRIPT_RE.test(s))) { erros.push(`${onde}: instalar/desinstalar/testar precisam ser <nome>.sh dentro da pasta`); continue; }
    pastas.push({ id, versao, pasta, scripts, porta: portaDe(m) });
  }
  if (lista.length === 0) erros.push('modulos.json: nenhum módulo');
  return { erros, avisos, produto, repos, pastas };
}
const portaDe = (m) => (m !== null && typeof m === 'object' && m.pagina !== null && typeof m.pagina === 'object' && Number.isInteger(m.pagina.porta) ? m.pagina.porta : null);

/** As entradas `pasta` no disco: os scripts existem e a seção de cima do <pasta>/CHANGELOG.md é a `versao`. */
export function conferirPastas(pastas, raiz) {
  const erros = [];
  for (const p of pastas) {
    for (const s of p.scripts) if (!fs.existsSync(path.join(raiz, p.pasta, s))) erros.push(`${p.id}: falta ${p.pasta}/${s}`);
    let topo = null;
    try { topo = /^## (\d+\.\d+\.\d+)/m.exec(fs.readFileSync(path.join(raiz, p.pasta, 'CHANGELOG.md'), 'utf8'))?.[1] ?? null; } catch { /* sem changelog */ }
    if (topo !== p.versao) erros.push(`versão ${p.id}: modulos.json diz ${p.versao} e o ${p.pasta}/CHANGELOG.md diz ${topo ?? 'nada'}`);
  }
  return erros;
}

/** Versão x.y.z → número comparável. */
const num = (v) => v.split('.').reduce((a, p) => a * 1000 + Number(p), 0);
/** A marca `<id>-v<x.y.z>` de maior versão entre as marcas de um repositório (`marcas`: nome → commit); null = nenhuma. */
export function marcaMaisNova(marcas, id) {
  let melhor = null;
  for (const [nome, commit] of Object.entries(marcas)) {
    if (!nome.startsWith(`${id}-v`)) continue;
    const versao = nome.slice(id.length + 2);
    if (VERSAO_RE.test(versao) && (melhor === null || num(versao) > num(melhor.versao))) melhor = { marca: nome, versao, commit };
  }
  return melhor;
}

/**
 * As entradas `repo` contra o que cada repositório traz. `lidos`: url → { commit, manifesto (o modulos.json dele, já
 * lido), marcas (nome → commit) }, { falha } (rede: vira aviso) ou { recusa } (o repositório não serve: vira erro). Devolve { erros, avisos, tabela: [{ id, porta, versao, commit, repo }] }.
 */
export function conferirRepos({ produto, repos, pastas }, lidos, readme = null) {
  const erros = [], avisos = [], tabela = [];
  const portas = new Map(pastas.filter((p) => p.porta !== null).map((p) => [p.porta, p.id]));
  for (const r of repos) {
    const nome = rotuloRepo(r.url), l = lidos[r.url];
    if (l === undefined || l.falha !== undefined) { avisos.push(`${nome}: não conferi pela rede (${l?.falha ?? 'não lido'})`); continue; }
    if (l.recusa !== undefined) { erros.push(`${nome}: ${l.recusa}`); continue; }
    const m = conferirManifesto(l.manifesto);
    if (m.erros.length > 0) { erros.push(`${nome}: o modulos.json dele não passa (${m.erros[0]})`); continue; }
    if (m.repos.length > 0) { erros.push(`${nome}: é um agregador, não um módulo`); continue; }
    if (m.pastas.length !== 1) { erros.push(`${nome}: traz ${m.pastas.length} módulos; o repositório de um módulo traz um só`); continue; }
    const mod = m.pastas[0];
    // O meu-bot não exige o mesmo `produto`: pelo agregador o módulo é ligado como sendo deste produto (MODULO_PRODUTO).
    if (m.produto !== produto) avisos.push(`${nome}: o modulos.json dele diz produto ${m.produto}; por aqui o app o liga como ${produto}`);
    if (r.id !== null && mod.id !== r.id) { erros.push(`${nome}: traz o módulo ${mod.id}, mas o modulos.json daqui diz ${r.id}`); continue; }
    if (tabela.some((t) => t.id === mod.id) || pastas.some((p) => p.id === mod.id)) { erros.push(`${nome}: id repetido (${mod.id})`); continue; }
    if (mod.porta !== null) {
      if (portas.has(mod.porta)) erros.push(`${nome}: a porta ${mod.porta} já é do módulo ${portas.get(mod.porta)}; os dois não cabem na mesma máquina`);
      else portas.set(mod.porta, mod.id);
    }
    const daVersao = l.marcas[`${mod.id}-v${mod.versao}`], nova = marcaMaisNova(l.marcas, mod.id);
    if (r.commit !== null && daVersao !== l.commit) erros.push(`${nome}: o commit fixado (${l.commit.slice(0, 7)}, versão ${mod.versao}) não é o da marca ${mod.id}-v${mod.versao}${daVersao ? ` (${daVersao.slice(0, 7)})` : ', que não existe'}`);
    if (r.commit !== null && nova !== null && num(nova.versao) > num(mod.versao)) avisos.push(`${nome}: fixado na ${mod.versao}; já existe a ${nova.versao} (node ferramentas/fixar.mjs)`);
    if (readme !== null && !readme.split('\n').some((linha) => linha.includes(`${nome}]`) && linha.includes(`\`${mod.id}\``) && (mod.porta === null || linha.includes(`| ${mod.porta} |`)))) erros.push(`README.md: a tabela não tem a linha de ${nome} com o id ${mod.id} e a porta ${mod.porta ?? '(sem página)'}`);
    tabela.push({ id: mod.id, porta: mod.porta, versao: mod.versao, commit: l.commit, repo: nome });
  }
  return { erros, avisos, tabela };
}

const git = (args, cwd) => spawnSync('git', args, { cwd, encoding: 'utf8', timeout: 120_000, env: { ...process.env, GIT_TERMINAL_PROMPT: '0', LC_ALL: 'C' } });
const ultima = (r) => ((r.stderr || r.error?.message || '').trim().split('\n').pop() || 'o git falhou').replace(/^(fatal|error): /, '').slice(0, 160);
/** As marcas de um repositório pela rede: nome → commit (a marca anotada vale pelo commit a que aponta). */
export function marcasDoRepo(url) {
  const r = git(['ls-remote', '--tags', '--', url]);
  if (r.status !== 0) return { falha: ultima(r) };
  const marcas = {};
  for (const l of r.stdout.split('\n')) {
    const m = /^([0-9a-f]{40})\trefs\/tags\/(.+?)(\^\{\})?$/.exec(l);
    if (m !== null && (m[3] !== undefined || marcas[m[2]] === undefined)) marcas[m[2]] = m[1];
  }
  return { marcas };
}
/** Lê pela rede o modulos.json de um repositório num commit (null = o último), sem baixar os outros arquivos. */
export function lerRepo(url, commit) {
  const t = marcasDoRepo(url);
  if (t.falha !== undefined) return { falha: t.falha };
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'agregador-'));
  try {
    let r = git(['init', '-q', dir]);
    if (r.status === 0) r = git(['fetch', '-q', '--depth', '1', '--filter=blob:none', '--no-tags', '--', url, commit ?? 'HEAD'], dir);
    if (r.status !== 0) return /not our ref|couldn't find remote ref|no such remote ref/i.test(r.stderr) ? { recusa: `o commit ${(commit ?? 'HEAD').slice(0, 7)} não existe nesse repositório` } : { falha: ultima(r) };
    const head = git(['rev-parse', 'FETCH_HEAD'], dir).stdout.trim();
    r = git(['show', 'FETCH_HEAD:modulos.json'], dir);
    if (r.status !== 0) return /does not exist|exists on disk, but not in/.test(r.stderr) ? { recusa: 'nesse commit não há um modulos.json na raiz' } : { falha: ultima(r) };
    try { return { commit: head, manifesto: JSON.parse(r.stdout), marcas: t.marcas }; } catch { return { recusa: 'o modulos.json dele não é um JSON válido' }; }
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const RAIZ = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
  let n = 0;
  const erro = (t) => { n++; console.log(`ERRO ${t}`); };
  let raw = null;
  try { raw = JSON.parse(fs.readFileSync(path.join(RAIZ, 'modulos.json'), 'utf8')); } catch (e) { erro(`json  modulos.json (${e.message})`); }
  if (raw !== null) {
    const m = conferirManifesto(raw);
    m.erros.forEach(erro); m.avisos.forEach((a) => console.log(`aviso ${a}`));
    conferirPastas(m.pastas, RAIZ).forEach(erro);
    if (m.erros.length === 0) {
      console.log(`ok   modulos.json: ${m.repos.length} módulo(s) por repositório e ${m.pastas.length} em pasta daqui`);
      if (process.argv.includes('--local')) console.log('aviso sem rede (--local): os repositórios dos módulos não foram conferidos');
      else {
        const lidos = Object.fromEntries(m.repos.map((r) => [r.url, lerRepo(r.url, r.commit)]));
        const c = conferirRepos(m, lidos, fs.readFileSync(path.join(RAIZ, 'README.md'), 'utf8'));
        c.erros.forEach(erro); c.avisos.forEach((a) => console.log(`aviso ${a}`));
        for (const t of c.tabela) console.log(`ok   módulo ${t.id} ${t.versao} porta ${t.porta ?? '-'} commit ${t.commit.slice(0, 7)} (${t.repo})`);
      }
    }
  }
  process.exit(n === 0 ? 0 : 1);
}
