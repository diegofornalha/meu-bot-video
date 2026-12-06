// O navegador do render: um Chrome sem janela, dirigido pelo protocolo dele (CDP), sem dependência nenhuma.
// Usa o WebSocket do próprio Node (22 ou mais novo). A página só enxerga 127.0.0.1: nada de CDN, fonte ou imagem de fora.
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { spawn } from 'node:child_process';

/** Onde procurar o Chrome, na ordem. CHROME (variável de ambiente) vence. */
export function candidatos(env = process.env, casa = os.homedir(), plataforma = process.platform) {
  const l = [];
  if (env.CHROME) l.push(env.CHROME);
  if (plataforma === 'darwin') {
    for (const raiz of ['/Applications', path.join(casa, 'Applications')]) {
      l.push(`${raiz}/Google Chrome.app/Contents/MacOS/Google Chrome`, `${raiz}/Chromium.app/Contents/MacOS/Chromium`,
        `${raiz}/Microsoft Edge.app/Contents/MacOS/Microsoft Edge`, `${raiz}/Brave Browser.app/Contents/MacOS/Brave Browser`);
    }
  } else {
    l.push('/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser', '/snap/bin/chromium', '/usr/bin/microsoft-edge');
  }
  return l;
}
export function acharChrome(env = process.env) { return candidatos(env).find(f => { try { return fs.statSync(f).isFile(); } catch { return false; } }) || null; }

const espera = ms => new Promise(r => setTimeout(r, ms));
/** A promessa, ou o erro `msg` se ela não voltar em `ms` (o temporizador não segura o processo depois). */
function comPrazo(promessa, ms, msg) { let t; return Promise.race([promessa, new Promise((_, falha) => { t = setTimeout(() => falha(new Error(msg)), ms); })]).finally(() => clearTimeout(t)); }

/**
 * Abre o Chrome sem janela numa página em branco de largura × altura e devolve como falar com ela.
 * { avalia(js), foto(), abre(url), erros, fecha() }. Erros da página (exceção, console.error, pedido que falhou) vão para `erros`.
 */
export async function abrirNavegador({ largura, altura, sinal = null, chrome = acharChrome() } = {}) {
  if (!chrome) throw new Error('não achei o Google Chrome neste computador (instale o Chrome, ou aponte CHROME para um Chromium)');
  if (typeof WebSocket !== 'function') throw new Error('o Node deste computador é antigo: o render precisa do Node 22 ou mais novo');
  const perfil = fs.mkdtempSync(path.join(os.tmpdir(), 'mbv-generativo-'));
  const args = ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${perfil}`, '--no-first-run', '--no-default-browser-check',
    '--hide-scrollbars', '--mute-audio', '--disable-extensions', '--disable-background-networking', '--disable-sync', '--disable-component-update',
    '--force-device-scale-factor=1', '--force-color-profile=srgb', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader',
    '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows',
    // só 127.0.0.1: a cena não busca nada de fora
    '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1, EXCLUDE localhost',
    `--window-size=${largura},${altura}`, ...(process.platform === 'linux' ? ['--no-sandbox', '--use-angle=swiftshader'] : []), 'about:blank'];
  const proc = spawn(chrome, args, { stdio: ['ignore', 'ignore', 'pipe'] });
  let saiu = false, stderr = ''; proc.stderr.on('data', d => { stderr = (stderr + d).slice(-2000); }); proc.on('exit', () => { saiu = true; });
  const fecha = () => { try { proc.kill('SIGKILL'); } catch {} setTimeout(() => fs.rmSync(perfil, { recursive: true, force: true }), 300).unref?.(); };
  sinal?.addEventListener('abort', fecha, { once: true });
  try {
    // o Chrome escreve a porta que escolheu em DevToolsActivePort
    let porta = null;
    for (let i = 0; i < 150 && !porta; i++) {
      if (saiu) throw new Error(`o Chrome fechou ao abrir: ${stderr.slice(-300)}`);
      try { porta = Number(fs.readFileSync(path.join(perfil, 'DevToolsActivePort'), 'utf8').split('\n')[0]) || null; } catch {}
      if (!porta) await espera(100);
    }
    if (!porta) throw new Error('o Chrome não abriu a porta de controle em 15 s');
    const alvos = await (await fetch(`http://127.0.0.1:${porta}/json/list`)).json();
    const alvo = alvos.find(a => a.type === 'page'); if (!alvo) throw new Error('o Chrome abriu sem página');
    const ws = new WebSocket(alvo.webSocketDebuggerUrl);
    await new Promise((ok, falha) => { ws.addEventListener('open', ok, { once: true }); ws.addEventListener('error', () => falha(new Error('não consegui falar com o Chrome')), { once: true }); });
    let n = 0; const pend = new Map(), erros = [], ouvintes = new Map(), pedidos = new Map();
    ws.addEventListener('message', ev => {
      const m = JSON.parse(ev.data);
      if (m.id) { const p = pend.get(m.id); if (!p) return; pend.delete(m.id); m.error ? p.falha(new Error(m.error.message)) : p.ok(m.result); return; }
      if (m.method === 'Runtime.exceptionThrown') { const d = m.params.exceptionDetails; erros.push(`${d.exception?.description || d.text}${d.url ? ` (${path.basename(d.url)}:${d.lineNumber + 1})` : ''}`.slice(0, 600)); }
      if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') erros.push(('console.error: ' + m.params.args.map(a => a.value ?? a.description ?? '').join(' ')).slice(0, 600));
      if (m.method === 'Network.loadingFailed' && !m.params.canceled) erros.push(`não carregou: ${pedidos.get(m.params.requestId) || '?'} (${m.params.errorText})`);
      if (m.method === 'Network.requestWillBeSent') pedidos.set(m.params.requestId, m.params.request.url);
      if (m.method === 'Network.responseReceived' && m.params.response.status >= 400) erros.push(`não carregou: ${m.params.response.url} (HTTP ${m.params.response.status})`);
      ouvintes.get(m.method)?.(m.params);
    });
    ws.addEventListener('close', () => { for (const p of pend.values()) p.falha(new Error('o Chrome fechou no meio')); pend.clear(); });
    const manda = (method, params = {}) => new Promise((ok, falha) => { if (ws.readyState !== 1) return falha(new Error('o Chrome fechou no meio')); const id = ++n; pend.set(id, { ok, falha }); ws.send(JSON.stringify({ id, method, params })); });
    await manda('Page.enable'); await manda('Runtime.enable'); await manda('Network.enable');
    await manda('Emulation.setDeviceMetricsOverride', { width: largura, height: altura, deviceScaleFactor: 1, mobile: false });
    return {
      erros,
      async abre(url, { prazo = 60000 } = {}) {
        const carregou = new Promise(ok => ouvintes.set('Page.loadEventFired', ok));
        await manda('Page.navigate', { url });
        await comPrazo(carregou, prazo, `a página não carregou em ${Math.round(prazo / 1000)} s`);
      },
      /** Roda uma expressão na página e espera a promessa dela. Exceção vira Error com a mensagem da página. */
      async avalia(expressao, { prazo = 120000 } = {}) {
        const r = await comPrazo(manda('Runtime.evaluate', { expression: expressao, awaitPromise: true, returnByValue: true }), prazo, `a página não respondeu em ${Math.round(prazo / 1000)} s`);
        if (r.exceptionDetails) throw new Error((r.exceptionDetails.exception?.description || r.exceptionDetails.text || 'erro na página').slice(0, 600));
        return r.result.value;
      },
      /** A página inteira como PNG (Buffer). */
      async foto() { const r = await manda('Page.captureScreenshot', { format: 'png', optimizeForSpeed: true, captureBeyondViewport: false }); return Buffer.from(r.data, 'base64'); },
      fecha() { try { ws.close(); } catch {} sinal?.removeEventListener('abort', fecha); fecha(); },
    };
  } catch (e) { fecha(); throw e; }
}
