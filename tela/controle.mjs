// O controle remoto do app meu-bot (o mesmo MCP que um agente usa para mexer no app): HTTP em 127.0.0.1:<porta>/mcp,
// `Authorization: Bearer <token>`. O token e a porta ficam no settings.json do app, em ~/Library/Application Support/<app>.
// É por aqui que o Estúdio de tela abre páginas, clica, digita e tira a imagem da janela (print_janela, por dentro do
// app: não precisa da permissão de Gravação de Tela do macOS e funciona com a janela atrás de outras).
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';

/** A porta padrão de cada app (Produto.portaMcp do meu-bot; derivado: portaMcp do produto.json dele). */
export const PORTAS = { 'meu-bot': 7830, 'meu-bot-staging': 7831, 'meu-bot-admin': 7833, 'meu-bot-video-staging': 7850, 'meu-bot-compartilhado-staging': 7870 };
export const APPS = Object.keys(PORTAS);

/** Lê porta e token do app; erro em português quando o app não tem o controle remoto ligado. */
export function acessoDoApp(app) {
  const f = path.join(os.homedir(), 'Library', 'Application Support', app, 'settings.json');
  let st; try { st = JSON.parse(fs.readFileSync(f, 'utf8')); } catch { throw new Error(`não achei o ${app} neste Mac (sem ${f}): abra o app uma vez`); }
  if (!st.mcpLigado || !st.mcpToken) throw new Error(`o controle remoto do ${app} está desligado: ligue em Configurações → Controle remoto`);
  const porta = Number(st.mcpPorta) || PORTAS[app];
  if (!porta) throw new Error(`não sei a porta do controle remoto do ${app}`);
  return { url: `http://127.0.0.1:${porta}/mcp`, token: st.mcpToken };
}

/** Cliente mínimo: `chama(ferramenta, args)` devolve o texto (ou o JSON, se for JSON) ou a imagem (Buffer). */
export function controle(app) {
  const { url, token } = acessoDoApp(app);
  let id = 0;
  async function bruto(name, args = {}) {
    let r;
    try { r = await fetch(url, { method: 'POST', headers: { Authorization: `Bearer ${token}`, 'X-Meu-Bot-Cliente': 'estudio-de-tela', 'content-type': 'application/json', accept: 'application/json, text/event-stream' }, body: JSON.stringify({ jsonrpc: '2.0', id: ++id, method: 'tools/call', params: { name, arguments: args } }) }); }
    catch (e) { throw new Error(`o ${app} não respondeu no controle remoto (${url}): o app está aberto? (${e.cause?.code || e.message})`); }
    const t = await r.text();
    if (!r.ok) throw new Error(`controle remoto do ${app}: HTTP ${r.status} ${t.slice(0, 200)}`);
    const linha = t.startsWith('{') ? t : (t.split('\n').find(l => l.startsWith('data:')) || '').slice(5);
    const j = JSON.parse(linha);
    if (j.error) throw new Error(`${name}: ${j.error.message}`);
    const c = j.result?.content || [];
    if (j.result?.isError) throw new Error(`${name}: ${c.map(x => x.text).join(' ').replace(/^Erro:\s*/, '')}`);
    return c;
  }
  return {
    app,
    async chama(name, args) { const c = await bruto(name, args); const txt = c.filter(x => x.type === 'text').map(x => x.text).join('\n'); try { return JSON.parse(txt); } catch { return txt; } },
    async imagem(args = {}) { const c = await bruto('print_janela', args); const img = c.find(x => x.type === 'image'); if (!img) throw new Error('print_janela não devolveu imagem'); return Buffer.from(img.data, 'base64'); },
  };
}

/** Apps de máquina fixa: só têm a janela de uma máquina remota (nunca a "local"), e o nome dela está nas `janelas` do `app`. */
export const MAQUINA_FIXA = new Set(['meu-bot-compartilhado-staging']);

/**
 * Deixa aberta a janela em que o Estúdio vai trabalhar e devolve a máquina dela. Olha primeiro as `janelas` da
 * ferramenta `app`: app de máquina fixa (o meu-bot-compartilhado) com a janela dele aberta não recebe pedido nenhum,
 * porque pedir a "local" a ele abria uma janela "este Mac" que não é dele (build antigo) ou é recusado (meu-bot #608),
 * e toda ação seguinte parava em "nenhuma janela aberta da máquina local". Nos outros casos pede a janela; se o app
 * recusa dizendo qual máquina abre, é essa que vale.
 */
export async function abrirJanela(c, pedida = 'local') {
  const janelas = async () => { const a = await c.chama('app'); return Array.isArray(a?.janelas) ? a.janelas : []; };
  const daVez = js => (js.find(j => j.foco) || js[0])?.maquina;
  let js = await janelas();
  if (MAQUINA_FIXA.has(c.app) && js.length && !js.some(j => j.maquina === pedida)) return daVez(js);
  try { await c.chama('janela_abrir', { maquina: pedida }); }
  catch (e) {
    const fixa = /só abre a máquina "([^"]+)"/.exec(String(e?.message))?.[1];
    if (!fixa) throw e;
    if (!(await janelas()).some(j => j.maquina === fixa)) await c.chama('janela_abrir', { maquina: fixa });   // app aberto sem janela
    return fixa;
  }
  js = await janelas();
  // app que respondeu ok mas ficou em outra janela (máquina fixa em build antigo): vale a que ele tem
  return js.some(j => j.maquina === pedida) || !js.length ? pedida : daVez(js);
}
