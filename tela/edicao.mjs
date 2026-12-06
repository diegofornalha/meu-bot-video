// Da captura ao MP4, pelo OpenScreen: projeto com o vídeo, o ponteiro (cursor e zooms nos cliques, planejados pelo
// próprio OpenScreen com as regras do openscreen-motion), o formato do destino, o título e um texto por passo, os
// desfoques de dado pessoal, e a exportação. As regras de texto (tela/REGRAS.md §Edição) estão aqui no código.
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { abrir } from './openscreen.mjs';

const RAIZ = path.dirname(fileURLToPath(import.meta.url));   // fileURLToPath: o caminho do app tem espaço ("Application Support")
export const DESTINOS = JSON.parse(fs.readFileSync(path.join(RAIZ, 'destinos.json'), 'utf8'));
export const COR = '#2f6fed';   // a placa dos textos: o azul do meu-bot

/** Conta palavras como o leitor conta: o texto de um passo tem até 6, o título até 8. */
export const palavras = t => String(t || '').trim().split(/\s+/).filter(Boolean).length;
export function avisosDeTexto(titulo, passos) {
  const a = [];
  if (palavras(titulo) > 8) a.push(`o título tem ${palavras(titulo)} palavras (até 8 leem bem)`);
  passos.forEach((p, i) => { if (palavras(p.legenda) > 6) a.push(`o texto do passo ${i + 1} tem ${palavras(p.legenda)} palavras (até 6)`); });
  return a;
}

/**
 * Zooms nos cliques (tela/REGRAS.md §Movimento, do openscreen-motion): cliques a menos de 3 s viram um zoom só; nada nos
 * 2,5 s iniciais nem no último 1 s; o zoom entra 0,5 s antes do clique e segura até 1,5 s depois do último clique do grupo
 * (pelo menos 1,5 s); 1,5 s aberto entre um zoom e o próximo; profundidade 2 (1,5×), mirando a média dos cliques.
 */
export function planejarZooms(eventos, total) {
  const cliques = eventos.filter(e => e.click).map(e => ({ t: e.at / 1000, x: e.x, y: e.y })).filter(c => c.t >= 2.5 && c.t <= total - 1);
  const grupos = [];
  for (const c of cliques) { const g = grupos.at(-1); if (g && c.t - g.at(-1).t < 3) g.push(c); else grupos.push([c]); }
  const zooms = []; let livreDesde = 2.5;
  for (const g of grupos) {
    const ini = Math.max(g[0].t - 0.5, livreDesde), fim = Math.min(total - 1, Math.max(g.at(-1).t + 1.5, ini + 1.5));
    if (fim - ini < 1.5) continue;
    const cx = g.reduce((s, c) => s + c.x, 0) / g.length, cy = g.reduce((s, c) => s + c.y, 0) / g.length;
    zooms.push({ startSec: +ini.toFixed(2), endSec: +fim.toFixed(2), depth: 2, focus: { cx: +cx.toFixed(3), cy: +cy.toFixed(3) } });
    livreDesde = fim + 1.5;
  }
  return zooms;
}

/**
 * `cap` = { video, ponteiro, marcas, segundos } (de captura.mjs); `borroes` = [{ ini, fim, x, y, w, h }] em segundos e
 * porcentagem da imagem gravada. Devolve { final, folha, largura, altura, avisos }.
 */
/**
 * A caixa do desfoque, a partir da caixa justa que o revisor deu (centro x, y e tamanho w, h, em % do quadro): a folga
 * é nossa e pequena (o revisor lê quadros de 640 px, erra por um ponto ou dois), 2 pontos de cada lado na largura e 1,5
 * na altura, sem sair do quadro. Antes a folga era pedida ao revisor, 3 pontos de cada lado: uma linha de texto virava
 * uma tarja de 8% da altura, por cima do título de cima e do cartão de baixo.
 */
export const FOLGA = { x: 2, y: 1.5 };
export function caixaDoDesfoque({ x, y, w, h }) {
  const lado = (c, t, f) => { const a = Math.max(0, c - t / 2 - f), b = Math.min(100, c + t / 2 + f); return [+((a + b) / 2).toFixed(2), +Math.max(1, b - a).toFixed(2)]; };
  const [cx, cw] = lado(x, w, FOLGA.x), [cy, ch] = lado(y, h, FOLGA.y);
  return { x: cx, y: cy, w: cw, h: ch };
}

/**
 * A cara do desfoque no OpenScreen. O padrão dele é o mosaico com grade branca, que numa tela escura (o tema do
 * meu-bot) vira um bloco cinza claro, mais chamativo que o dado que esconde. O borrão de verdade some no fundo, claro
 * ou escuro; a 20 uma linha de texto da janela não se lê.
 */
export const DESFOQUE = { type: 'blur', shape: 'rectangle', intensity: 20 };
export async function montar({ pasta, cap, titulo, destino = 'tutorial', borroes = [], desfoque = DESFOQUE, log = console.log, sinal = null }) {
  const d = DESTINOS[destino] || DESTINOS.tutorial;
  const os = await abrir();
  const corta = () => os.fecha();   // projeto removido no meio: o OpenScreen fecha e a chamada pendente falha
  sinal?.addEventListener('abort', corta, { once: true });
  try {
    if (sinal?.aborted) throw new Error('removido');
    log(`OpenScreen ${os.versao}: montando o projeto`);
    const proj = await os.chama('createProject', { title: titulo || 'Passo a passo', videoPath: cap.video });
    const projectId = proj.projectId || proj?.dados?.projectId;
    if (!projectId) throw new Error(`createProject não devolveu o projeto: ${JSON.stringify(proj).slice(0, 200)}`);
    await os.chama('setAspectRatio', { projectId, aspectRatio: d.formato });
    // num formato fixo o OpenScreen enche o quadro com a janela seguindo o cursor: o passo a passo quer a janela inteira
    if (d.formato !== 'auto') { try { await os.chama('setEditorSettings', { projectId, formatFollowCursor: false }); } catch (e) { log(`aviso: ${e.message}`); } }
    // os nossos zooms primeiro; o setPointerTrack só acrescenta zooms onde não há nenhum
    const zooms = planejarZooms(cap.ponteiro.events, cap.segundos);
    if (zooms.length) { const r = await os.chama('addZooms', { projectId, regions: zooms }); log(`zooms: ${r?.appliedCount ?? zooms.length} de ${zooms.length}`); }
    if (cap.ponteiro.events.length > 1) {
      const r = await os.chama('setPointerTrack', { projectId, recordingStartedAt: 0, events: cap.ponteiro.events });
      if (r?.autoZoomsAdded) log(`mais ${r.autoZoomsAdded} zoom(s) do OpenScreen nos cliques`);
    }
    const total = cap.segundos;
    // título nos primeiros 2,5 s (o resultado parado embaixo), um texto por passo enquanto ele acontece
    await os.chama('addAnnotation', { projectId, startSec: 0, endSec: Math.min(2.6, total), type: 'text', text: titulo, x: 50, y: 7, fontSize: 56, bold: true, color: '#ffffff', background: COR, animation: 'pop' });
    for (const m of cap.marcas) {
      const ini = Math.max(m.ini, 2.6), fim = Math.min(total, Math.max(m.fim, ini + 1.6));
      if (!m.legenda || fim - ini < 1) continue;
      await os.chama('addAnnotation', { projectId, startSec: +ini.toFixed(2), endSec: +fim.toFixed(2), type: 'text', text: m.legenda, x: 50, y: 7, fontSize: 40, bold: true, color: '#ffffff', background: COR, animation: 'pop' });
    }
    for (const b of borroes) await os.chama('addAnnotation', { projectId, startSec: b.ini, endSec: Math.min(total, b.fim), type: 'blur', x: b.x, y: b.y, width: b.w, height: b.h, blurData: desfoque });
    const final = path.join(pasta, 'final.mp4');
    log(`exportando ${d.rotulo}`);
    await os.chama('exportVideo', { projectId, path: final, quality: d.qualidade, fps: d.qps }, 900000);
    const folha = await os.chama('getContactSheet', { path: final, count: 24 });
    const img = folha?.imagens?.[0];
    if (img) fs.writeFileSync(path.join(pasta, 'folha.jpg'), img);
    return { final, folha: img ? path.join(pasta, 'folha.jpg') : null, projectId };
  } finally { sinal?.removeEventListener('abort', corta); os.fecha(); }
}
