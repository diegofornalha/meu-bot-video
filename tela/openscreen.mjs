// O OpenScreen (getopenscreen/openscreen, MIT) instalado neste Mac, falado pelo servidor MCP dele em stdio
// (`Openscreen mcp`: uma linha JSON-RPC por mensagem). É ele que põe o cursor, planeja os zooms nos cliques, desenha os
// textos e exporta o MP4. Referência do que usamos e por quê: tela/OPENSCREEN.md.
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';

export const VERSAO_MINIMA = [2, 4, 0];   // conferida com o 2.4.0: setPointerTrack, getContactSheet, addAnnotation
export const VERSAO_RECOMENDADA = '2.4.0';

/** Onde o app está: OPENSCREEN_EXE, ~/Applications ou /Applications. null se não está instalado. */
export function executavel() {
  const c = [process.env.OPENSCREEN_EXE, path.join(os.homedir(), 'Applications/Openscreen.app/Contents/MacOS/Openscreen'), '/Applications/Openscreen.app/Contents/MacOS/Openscreen'];
  return c.find(x => x && fs.existsSync(x)) || null;
}

/** A versão instalada, lida do Info.plist ("2.4.0"), ou null. */
export function versaoInstalada(exe = executavel()) {
  if (!exe) return null;
  const plist = path.resolve(path.dirname(exe), '..', 'Info.plist');
  const r = spawnSync('/usr/libexec/PlistBuddy', ['-c', 'Print CFBundleShortVersionString', plist], { encoding: 'utf8' });
  return r.status === 0 ? r.stdout.trim() : null;
}

export const versaoOk = v => { if (!v) return false; const a = v.split('.').map(Number); for (let i = 0; i < 3; i++) { if ((a[i] || 0) !== VERSAO_MINIMA[i]) return (a[i] || 0) > VERSAO_MINIMA[i]; } return true; };

/** Abre uma sessão MCP; `chama(ferramenta, args)` devolve o JSON da resposta (ou as imagens), `fecha()` encerra. */
export async function abrir() {
  const exe = executavel();
  if (!exe) throw new Error('o OpenScreen não está instalado: rode de novo o instalador do módulo (ele baixa a release oficial)');
  const v = versaoInstalada(exe);
  if (!versaoOk(v)) throw new Error(`o OpenScreen instalado (${v || '?'}) é mais velho que ${VERSAO_MINIMA.join('.')}: rode de novo o instalador do módulo`);
  const p = spawn(exe, ['mcp'], { stdio: ['pipe', 'pipe', 'pipe'] });
  let buf = '', id = 0, erro = '';
  const esperas = new Map();
  p.stdout.on('data', d => { buf += d; let i; while ((i = buf.indexOf('\n')) >= 0) { const l = buf.slice(0, i); buf = buf.slice(i + 1); let j; try { j = JSON.parse(l); } catch { continue; } const e = esperas.get(j.id); if (e) { esperas.delete(j.id); e(j); } } });
  p.stderr.on('data', d => { erro = (erro + d).slice(-2000); });
  p.on('exit', () => { for (const e of esperas.values()) e({ error: { message: `o OpenScreen saiu: ${erro.trim().split('\n').pop() || 'sem mensagem'}` } }); esperas.clear(); });
  const pede = (method, params, ms = 600000) => new Promise((ok, falha) => {
    const n = ++id, t = setTimeout(() => { esperas.delete(n); falha(new Error(`OpenScreen: ${method} passou de ${ms / 1000} s`)); }, ms);
    esperas.set(n, j => { clearTimeout(t); j.error ? falha(new Error(`OpenScreen: ${j.error.message}`)) : ok(j.result); });
    p.stdin.write(JSON.stringify({ jsonrpc: '2.0', id: n, method, params }) + '\n');
  });
  const ini = await pede('initialize', { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'estudio-de-tela', version: '0.1.0' } }, 60000);
  p.stdin.write(JSON.stringify({ jsonrpc: '2.0', method: 'notifications/initialized' }) + '\n');
  return {
    versao: ini.serverInfo?.version || v,
    async chama(name, args = {}, ms) {
      const r = await pede('tools/call', { name, arguments: args }, ms);
      const c = r.content || [];
      if (r.isError) throw new Error(`OpenScreen ${name}: ${c.map(x => x.text).join(' ').slice(0, 600)}`);
      const imagens = c.filter(x => x.type === 'image').map(x => Buffer.from(x.data, 'base64'));
      const txt = c.filter(x => x.type === 'text').map(x => x.text).join('\n');
      let dados = r.structuredContent ?? null; if (!dados) { try { dados = JSON.parse(txt); } catch { dados = txt; } }
      return imagens.length ? { dados, imagens } : dados;
    },
    fecha() { try { p.stdin.end(); p.kill(); } catch {} },
  };
}
