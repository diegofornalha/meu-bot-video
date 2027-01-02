// Guarda da pasta da cena: o agente só pode mudar o arquivo do efeito da vez. O Estúdio tira um retrato antes e desfaz o resto depois.
import fs from 'node:fs'; import path from 'node:path';
const LIVRES = new Set(['fotos', '.claude']);
function arquivos(raiz, d = '') { return fs.readdirSync(path.join(raiz, d), { withFileTypes: true }).flatMap(e => { const r = d ? `${d}/${e.name}` : e.name; return !d && LIVRES.has(e.name) ? [] : e.isDirectory() ? arquivos(raiz, r) : [r]; }); }
/** O conteúdo de tudo, menos os `livres` (caminhos relativos que o agente pode mudar). */
export const retratar = (raiz, livres = []) => new Map(arquivos(raiz).filter(f => !livres.includes(f)).map(f => [f, fs.readFileSync(path.join(raiz, f))]));
/** Volta ao retrato: desfaz mudança e remoção, e tira arquivo novo. Devolve o que precisou desfazer. */
export function restaurar(raiz, retrato, livres = []) {
  const mexidos = [];
  if (!fs.existsSync(raiz)) return mexidos;   // o projeto foi removido no meio
  for (const [f, b] of retrato) { const c = path.join(raiz, f); if (!fs.existsSync(c) || !fs.readFileSync(c).equals(b)) { fs.mkdirSync(path.dirname(c), { recursive: true }); fs.writeFileSync(c, b); mexidos.push(f); } }
  for (const f of arquivos(raiz)) if (!retrato.has(f) && !livres.includes(f)) { fs.rmSync(path.join(raiz, f), { force: true }); mexidos.push(f); }
  return mexidos;
}
