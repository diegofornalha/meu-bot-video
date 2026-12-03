// O que entrou em cada lançamento de staging do meu-bot: as notas da release (`gh release view`) são os itens
// `### título` de docs/changelog, cumulativos desde a última estável; o novo de um staging é o que não estava no anterior.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';

export const REPO = 'diegofornalha/meu-bot';
const PATH = `${os.homedir()}/.local/bin:/opt/homebrew/bin:/usr/local/bin:${process.env.PATH}`;
const gh = a => { const r = spawnSync('gh', a, { encoding: 'utf8', env: { ...process.env, PATH } }); if (r.status !== 0) throw new Error(`gh ${a.slice(0, 2).join(' ')}: ${(r.stderr || r.stdout || '').trim().slice(0, 300) || 'falhou (o gh está instalado e logado?)'}`); return r.stdout; };

/** "1.3.0-staging.15" → [1,3,0,15]; estável "1.3.0" → [1,3,0,Infinity]. */
export const ordem = v => { const m = /(\d+)\.(\d+)\.(\d+)(?:-staging\.(\d+))?/.exec(v || ''); return m ? [+m[1], +m[2], +m[3], m[4] ? +m[4] : Infinity] : null; };
export const compara = (a, b) => { const x = ordem(a), y = ordem(b); if (!x || !y) return 0; for (let i = 0; i < 4; i++) if (x[i] !== y[i]) return x[i] < y[i] ? -1 : 1; return 0; };

/** Os itens de umas notas: [{ titulo, texto }] (o texto inclui as linhas "#### Novo/Corrigido" e os "- "). */
export function itens(notas) {
  return String(notas || '').split(/^### /m).slice(1).map(b => { const [t, ...r] = b.split('\n'); return { titulo: t.trim(), texto: r.join('\n').trim() }; }).filter(i => i.titulo);
}

/** Os stagings publicados, do mais novo ao mais velho: [{ tag, versao, em }]. */
export function stagings(limite = 30) {
  return JSON.parse(gh(['release', 'list', '-R', REPO, '--limit', String(limite), '--json', 'tagName,isPrerelease,publishedAt']))
    .filter(r => /-staging\.\d+$/.test(r.tagName)).map(r => ({ tag: r.tagName, versao: r.tagName.replace(/^v/, ''), em: r.publishedAt }))
    .sort((a, b) => compara(b.versao, a.versao));
}
export const notas = tag => JSON.parse(gh(['release', 'view', tag, '-R', REPO, '--json', 'body'])).body || '';

/** O que é novo no staging `tag` em relação ao anterior da lista. */
export function novidadesDe(tag, lista = stagings()) {
  const i = lista.findIndex(r => r.tag === tag); if (i < 0) throw new Error(`não achei o lançamento ${tag}`);
  const antes = lista[i + 1] ? new Set(itens(notas(lista[i + 1].tag)).map(x => x.titulo)) : new Set();
  return itens(notas(tag)).filter(x => !antes.has(x.titulo));
}

/** A versão do app instalado neste Mac ("1.3.0-staging.15"), ou null. */
export function versaoDoApp(app) {
  for (const d of [path.join(os.homedir(), 'Applications'), '/Applications']) {
    const plist = path.join(d, `${app}.app`, 'Contents', 'Info.plist');
    if (!fs.existsSync(plist)) continue;
    const r = spawnSync('/usr/libexec/PlistBuddy', ['-c', 'Print CFBundleShortVersionString', plist], { encoding: 'utf8' });
    if (r.status === 0) return r.stdout.trim();
  }
  return null;
}
