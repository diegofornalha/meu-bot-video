// Tudo o que é texto dentro da cena: a tela do celular real, a tela do monitor de peças, os quadros impressos na parede e a placa.
// Desenho em canvas 2D (vira textura). Fonte: Fredoka (OFL).
export const MB = '#1f6feb', INK = '#1b2a34';
const F = (w, s) => `${w} ${s}px Fredoka`;
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));

export function rr(g, x, y, w, h, r, fill, stroke, lw = 0) {
  g.beginPath(); g.roundRect(x, y, w, h, r);
  if (fill) { g.fillStyle = fill; g.fill(); }
  if (stroke && lw) { g.lineWidth = lw; g.strokeStyle = stroke; g.stroke(); }
}
export function wrap(g, text, maxW) {
  const words = String(text).split(/\s+/), lines = []; let cur = '';
  for (const w of words) { const t = cur ? cur + ' ' + w : w; if (g.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; } else cur = t; }
  if (cur) lines.push(cur); return lines;
}
function lines(g, arr, x, y, lh) { arr.forEach((l, i) => g.fillText(l, x, y + i * lh)); return y + arr.length * lh; }
export function check(g, x, y, s, col = '#fff', lw = 0.22) {   // ✓ desenhado (a fonte não tem o glifo)
  g.save(); g.strokeStyle = col; g.lineWidth = s * lw; g.lineCap = g.lineJoin = 'round';
  g.beginPath(); g.moveTo(x - s * .42, y); g.lineTo(x - s * .12, y + s * .3); g.lineTo(x + s * .45, y - s * .32); g.stroke(); g.restore();
}
// ícone do meu-bot: quadrado azul arredondado com "mb" branco (aqui com pinos: é uma peça)
export function mbIcon(g, x, y, s, studs = true) {
  g.save(); g.translate(x, y);
  if (studs) { g.fillStyle = '#1858c4'; for (const dx of [-.25, .25]) { rr(g, (dx - .13) * s, -.62 * s, .26 * s, .16 * s, .05 * s, '#2a7bf5'); } }
  rr(g, -.5 * s, -.5 * s, s, s, .2 * s, MB);
  g.fillStyle = 'rgba(255,255,255,.18)'; rr(g, -.44 * s, -.44 * s, s * .88, s * .2, .1 * s, 'rgba(255,255,255,.16)');
  g.fillStyle = '#fff'; g.font = F(700, s * .5); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('mb', 0, s * .03);
  g.restore();
}
function statusBar(g, w, hora, dark) {
  g.fillStyle = dark ? '#fff' : INK; g.font = F(600, 30); g.textAlign = 'left'; g.textBaseline = 'middle';
  g.fillText(hora, 44, 46);
  g.textAlign = 'right'; rr(g, w - 92, 34, 52, 24, 7, null, dark ? '#fff' : INK, 3); rr(g, w - 88, 38, 34, 16, 4, dark ? '#fff' : INK);
}
const fmtH = h => { h = ((h % 24) + 24) % 24; const H = Math.floor(h), M = Math.floor((h - H) * 60); return `${String(H).padStart(2, '0')}:${String(M).padStart(2, '0')}`; };

// ——— celular ———
export function phoneLock(g, w, h, hora) {
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#2b3a55'); gr.addColorStop(1, '#141b28'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  statusBar(g, w, fmtH(hora), true);
  g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.font = F(500, 150); g.fillText(fmtH(hora), w / 2, 330);
}
// notificações de mensagens chegando: n = quantas já chegaram (fracionário: a última entra deslizando)
export function phoneNotifs(g, w, h, n, msgs, hora, total) {
  phoneLock(g, w, h, hora);
  const k = Math.floor(n), f = n - k;
  const show = Math.min(k + 1, msgs.length);
  for (let j = 0; j < show; j++) {
    const i = show - 1 - j;                               // a mais nova em cima
    const enter = i === k ? clamp(f * 3) : 1; if (enter <= 0) continue;
    const y = 420 + j * 196 - (i === k ? 0 : (1 - clamp(f * 3)) * 0) + (1 - enter) * -60;
    g.globalAlpha = enter;
    rr(g, 30, y, w - 60, 176, 34, 'rgba(250,250,247,.96)');
    rr(g, 58, y + 26, 54, 54, 14, '#5c6670'); g.fillStyle = '#fff'; g.font = F(700, 30); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(msgs[i].quem || 'C')[0], 85, y + 54);
    g.textAlign = 'left'; g.fillStyle = '#5c6670'; g.font = F(600, 24); g.fillText('WhatsApp · ' + (msgs[i].quem || 'Cliente'), 130, y + 44);
    g.textAlign = 'right'; g.fillText('agora', w - 62, y + 44);
    g.textAlign = 'left'; g.fillStyle = INK; g.font = F(500, 34);
    const ls = wrap(g, msgs[i].txt, w - 150).slice(0, 2); lines(g, ls, 64, y + 104, 42);
    g.globalAlpha = 1;
  }
  if (total) { rr(g, w / 2 - 150, h - 230, 300, 70, 35, '#e5483b'); g.fillStyle = '#fff'; g.font = F(700, 34); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(`+${total} mensagens`, w / 2, h - 194); }
}
function appHeader(g, w, title, sub, col = MB) {
  g.fillStyle = '#f4f6fb'; g.fillRect(0, 0, w, 9999);
  g.fillStyle = '#fff'; g.fillRect(0, 0, w, 220); g.fillStyle = '#e3e7ef'; g.fillRect(0, 218, w, 3);
  statusBar(g, w, '', false);
  if (col === MB) mbIcon(g, 92, 150, 76, false); else { rr(g, 54, 112, 76, 76, 38, col); g.fillStyle = '#fff'; g.font = F(700, 36); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(title[0], 92, 152); }
  g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillStyle = INK; g.font = F(700, 42); g.fillText(title, 150, 148);
  g.fillStyle = '#6b7686'; g.font = F(500, 26); g.fillText(sub, 150, 186);
}
function bubble(g, w, y, txt, mine, o = {}) {
  g.font = F(500, 37); const maxW = w * .74, ls = wrap(g, txt, maxW - 56), bw = Math.min(maxW, Math.max(...ls.map(l => g.measureText(l).width)) + 56), bh = ls.length * 46 + 36 + (o.tag ? 34 : 0);
  const x = mine ? w - 34 - bw : 34;
  rr(g, x, y, bw, bh, 26, mine ? (o.col || MB) : '#ffffff', mine ? null : '#dde2ea', 2);
  let ty = y + 46;
  if (o.tag) { g.fillStyle = mine ? 'rgba(255,255,255,.85)' : MB; g.font = F(600, 22); g.textAlign = 'left'; g.fillText(o.tag, x + 28, y + 36); ty += 34; g.font = F(500, 37); }
  g.fillStyle = mine ? '#fff' : INK; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; lines(g, ls, x + 28, ty, 46);
  return y + bh + 22;
}
// o app do meu-bot: a frase sendo digitada (typed = quantas letras), depois enviada (sent 0→1) e os agentes saindo
export function phoneOrder(g, w, h, frase, typed, sent, cursor) {
  appHeader(g, w, 'meu-bot', 'seus agentes');
  g.fillStyle = '#6b7686'; g.font = F(500, 28); g.textAlign = 'center'; g.fillText('O que os agentes devem fazer?', w / 2, 300);
  if (sent > 0) {
    const y = 360 - (1 - clamp(sent * 2)) * -40;
    g.globalAlpha = clamp(sent * 3); const yy = bubble(g, w, y, frase, true); g.globalAlpha = 1;
    if (sent > .45) { const a = clamp((sent - .45) * 4);
      g.globalAlpha = a; rr(g, 34, yy + 10, 470, 84, 42, '#e8f0fe'); mbIcon(g, 84, yy + 52, 52, false);
      g.fillStyle = MB; g.font = F(600, 30); g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText('Entendido. Agentes a caminho', 122, yy + 53); g.globalAlpha = 1; g.textBaseline = 'alphabetic'; }
  }
  // campo de texto (embaixo, sobre o teclado)
  const fy = h - 700;
  if (sent < .5) {
    g.globalAlpha = 1 - clamp(sent * 2);
    rr(g, 26, fy - 330, w - 52, 380, 34, '#ffffff', MB, 5);
    g.fillStyle = INK; g.font = F(500, 40); g.textAlign = 'left';
    const ls = wrap(g, frase.slice(0, typed), w - 140); const end = lines(g, ls.slice(-6), 60, fy - 262, 54);
    if (cursor) { const last = ls.length ? ls[Math.min(ls.length, 6) - 1] : ''; g.fillStyle = MB; g.fillRect(60 + g.measureText(last).width + 6, end - 54 - 36, 5, 46); }
    g.globalAlpha = 1;
  }
  // botão enviar + teclado de mentira (o boneco pula nele)
  rr(g, w - 170, fy + 70, 140, 80, 40, MB); g.fillStyle = '#fff'; g.font = F(700, 30); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('Enviar', w - 100, fy + 111);
  g.fillStyle = '#dfe3ea'; g.fillRect(0, fy + 180, w, h); g.textBaseline = 'alphabetic';
  const rows = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'];
  rows.forEach((r, j) => [...r].forEach((c, i) => { const kw = 62, x = 22 + i * 68 + j * 30, y = fy + 210 + j * 100; rr(g, x, y, kw, 84, 12, '#fff'); g.fillStyle = INK; g.font = F(500, 34); g.textAlign = 'center'; g.fillText(c, x + kw / 2, y + 56); }));
  rr(g, 150, fy + 510, 420, 84, 12, '#fff');
}
// WhatsApp do negócio atendido pelo agente (conversa de exemplo do site)
export function phoneChat(g, w, h, k) {
  appHeader(g, w, 'Ana', 'WhatsApp · atendido pelo agente', '#8a4fc0');
  let y = 270;
  const C = [['Oi! Vocês têm horário amanhã à tarde?', false], ['Olá, Ana! Temos às 14h e às 16h. Qual fica melhor para você?', true], ['16h', false], ['Pronto, reservado para amanhã às 16h. Te mando um lembrete de manhã.', true]];
  C.forEach(([t, mine], i) => { const a = clamp(k - i); if (a <= 0) return; g.globalAlpha = a; y = bubble(g, w, y + (1 - a) * 30, t, mine, mine ? { tag: 'agente meu-bot' } : {}); g.globalAlpha = 1; });
}
// "Aguardando você": press 0→1 aperta Confirmar; done = confirmado
export function phoneApproval(g, w, h, k, press, done) {
  appHeader(g, w, 'meu-bot', 'Nada importante sem o seu OK');
  const a = clamp(k * 3), y0 = 300 + (1 - a) * 60; g.globalAlpha = a;
  rr(g, 30, y0, w - 60, 1060, 44, '#ffffff', '#d5dbe6', 3);
  rr(g, 70, y0 + 46, 330, 62, 31, '#fff4d6'); g.fillStyle = '#9a6b00'; g.font = F(700, 30); g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText('Aguardando você', 96, y0 + 78);
  g.textBaseline = 'alphabetic'; g.fillStyle = INK; g.font = F(600, 50);
  const ls = wrap(g, 'A Ana pediu a proposta. Montei com a sua tabela: R$ 2.400 em 3 vezes. Envio?', w - 160);
  lines(g, ls, 66, y0 + 196, 66);
  // botões
  const by = y0 + 680, s = 1 - press * .06;
  g.save(); g.translate(w / 2, by + 70); g.scale(s, s);
  rr(g, -290, -70 + press * 6, 580, 140, 70, done ? '#1d9a55' : (press > 0 ? '#1857c2' : MB));
  g.fillStyle = '#fff'; g.font = F(700, 52); g.textAlign = 'center'; g.textBaseline = 'middle';
  if (done) { check(g, -150, press * 6, 56); g.fillText('Confirmado', 30, press * 6 + 2); } else g.fillText('Confirmar', 0, press * 6 + 2);
  g.restore();
  rr(g, w / 2 - 290, by + 180, 580, 120, 60, '#ffffff', '#c4ccd8', 4); g.fillStyle = '#5c6670'; g.font = F(600, 44); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('Recusar', w / 2, by + 242);
  g.globalAlpha = 1; g.textBaseline = 'alphabetic';
}
export const APPROVAL_BTN = { x: 360, y: 300 + 680 + 70 };   // centro do botão Confirmar no canvas 720×1536
// Gmail: resumo do que é urgente
export function phoneMail(g, w, h, k) {
  appHeader(g, w, 'meu-bot', 'Gmail · resumo de hoje');
  const items = [['Urgente', 'Ana quer a proposta até sexta.', '#e5483b'], ['Fornecedor', 'O pedido 1042 saiu hoje às 9h40.', MB], ['O resto', 'Pode ficar para depois.', '#7a8594']];
  items.forEach(([tag, t, c], i) => { const a = clamp(k * 3 - i); if (a <= 0) return; const y = 290 + i * 250 + (1 - a) * 40; g.globalAlpha = a;
    rr(g, 30, y, w - 60, 220, 34, '#fff', '#dde2ea', 2); rr(g, 64, y + 34, g.measureText(tag).width + 140, 52, 26, c);
    g.fillStyle = '#fff'; g.font = F(700, 28); g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(tag, 88, y + 61);
    g.fillStyle = INK; g.font = F(500, 38); g.textBaseline = 'alphabetic'; lines(g, wrap(g, t, w - 140), 66, y + 140, 48); g.globalAlpha = 1; });
}

// ——— monitor de peças (4,6 × 3,0 pinos) ———
export function monMess(g, w, h, t) {   // planilha bagunçada, células vermelhas piscando
  g.fillStyle = '#f7f7f2'; g.fillRect(0, 0, w, h); g.fillStyle = '#d9dde3'; g.fillRect(0, 0, w, 64);
  g.fillStyle = INK; g.font = F(600, 34); g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText('planilha_final_FINAL2', 24, 34);
  for (let r = 0; r < 6; r++) for (let c = 0; c < 4; c++) { const x = 20 + c * 182, y = 84 + r * 66, red = (r * 3 + c + Math.floor(t * 3)) % 7 === 0;
    rr(g, x, y, 170, 56, 6, red ? '#f3c2bd' : '#ffffff', '#c9ced6', 2); g.fillStyle = red ? '#b3261e' : '#8a93a0'; g.fillRect(x + 14, y + 22, 60 + ((r * 7 + c * 3) % 5) * 16, 12); }
}
export function monSleep(g, w, h, t) { g.fillStyle = '#0c1424'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(120,150,210,.5)'; g.font = F(600, 44); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(fmtH(23 + (t % 1) * .6), w / 2 + Math.sin(t) * 80, h / 2 + Math.cos(t * .7) * 60); }
export function monBrowser(g, w, h, k) {   // navegador: o agente abre o site do fornecedor
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#e8ebf0'; g.fillRect(0, 0, w, 80); rr(g, 20, 16, w - 40, 48, 24, '#fff'); g.fillStyle = '#6b7686'; g.font = F(500, 28); g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText('site do fornecedor', 50, 41);
  g.fillStyle = INK; g.font = F(700, 46); g.fillText('Pedido 1042', 34, 140);
  const a = clamp(k * 2 - .3); g.globalAlpha = a;
  rr(g, 34, 186, 250, 58, 29, '#1d9a55'); check(g, 68, 215, 30); g.fillStyle = '#fff'; g.font = F(700, 32); g.fillText('Saiu hoje', 96, 216);
  g.fillStyle = INK; g.font = F(500, 34); g.fillText('às 9h40 · entrega', 34, 300); g.fillText('prevista para quinta', 34, 350);
  g.globalAlpha = 1;
  mbIcon(g, w - 70, h - 66, 70, false);
}
export function monMail(g, w, h, k) { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); g.fillStyle = '#e8ebf0'; g.fillRect(0, 0, w, 80);
  g.fillStyle = '#6b7686'; g.font = F(600, 30); g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText('Gmail · caixa de entrada', 28, 41);
  for (let i = 0; i < 5; i++) { const d = clamp(k * 6 - i); const y = 100 + i * 76; rr(g, 20, y, w - 40, 64, 10, d > .5 ? '#eef6f0' : '#f6f7f9'); g.fillStyle = d > .5 ? '#1d9a55' : '#9aa3ae'; g.fillRect(40, y + 26, 220 + (i * 53 % 160), 12); if (d > .5) check(g, w - 70, y + 32, 34, '#1d9a55'); } }
export function monMB(g, w, h, t) { g.fillStyle = '#eef3fd'; g.fillRect(0, 0, w, h); mbIcon(g, w / 2, h / 2 - 30, 150 + Math.sin(t * 4) * 6, false); g.fillStyle = MB; g.font = F(600, 38); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('agentes trabalhando', w / 2, h - 70); }

// ——— quadros impressos na parede (7 × 4,8 pinos) ———
function board(g, w, h, title, col) { rr(g, 0, 0, w, h, 22, '#fbfbf7'); rr(g, 0, 0, w, 92, 22, col); g.fillStyle = col; g.fillRect(0, 60, w, 32);
  g.fillStyle = '#fff'; g.font = F(700, 44); g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(title, 30, 48); }
export function boardLedger(g, w, h, k, mess) {
  board(g, w, h, 'Contas da empresa', '#237841');
  if (mess) { // dor: papéis riscados, pontos de interrogação
    for (let i = 0; i < 4; i++) { const y = 130 + i * 82; rr(g, 30, y, w - 60, 64, 10, '#fff', '#d0d4da', 2); g.fillStyle = '#c91a09'; g.font = F(700, 44); g.textAlign = 'center'; g.fillText('?', w - 70, y + 34); g.fillStyle = '#b8bec7'; g.fillRect(56, y + 26, 200 + i * 40, 14); }
    return; }
  const rows = [['Luz', 'R$ 320'], ['Energia em novembro', 'R$ 940']];
  rows.forEach(([a, b], i) => { const d = clamp(k * 2.5 - i * 1.1); if (d <= 0) return; const y = 130 + i * 110; g.globalAlpha = d;
    rr(g, 30, y, w - 60, 92, 14, i ? '#f1f7f2' : '#fff', '#cfe3d3', 2); g.fillStyle = INK; g.font = F(600, 38); g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(a, 56, y + 47);
    g.textAlign = 'right'; g.font = F(700, 38); g.fillText(b, w - 56, y + 47); g.globalAlpha = 1; });
  const s = clamp(k * 2.5 - 2.2); if (s > 0) { g.globalAlpha = s; g.fillStyle = '#237841'; g.font = F(600, 32); g.textAlign = 'left'; g.fillText('12% acima de outubro', 46, 386);
    g.save(); g.translate(w - 150, 405); g.rotate(-.12); rr(g, -110, -34, 220, 68, 14, null, '#1d9a55', 6); g.fillStyle = '#1d9a55'; g.font = F(700, 36); g.textAlign = 'center'; g.fillText('LANÇADO', 0, 2); g.restore(); g.globalAlpha = 1; }
}
export function boardCRM(g, w, h, k, mess) {
  board(g, w, h, 'Clientes (CRM)', '#7a3fb0');
  const cards = [['Ana', mess ? '???' : 'quer a proposta até sexta']];
  const base = [['Bruno', 'pediu orçamento'], ['Carla', 'voltar a ligar']];
  base.forEach(([n, d], i) => { const y = 120 + i * 92; rr(g, 30, y, w - 60, 78, 14, '#fff', '#ddd3ea', 2); g.fillStyle = INK; g.font = F(600, 32); g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(n, 54, y + 40); g.fillStyle = '#7a8594'; g.font = F(500, 28); g.textAlign = 'right'; g.fillText(mess ? '?' : d, w - 54, y + 40); });
  if (!mess) { const d = clamp(k * 2 - .8); if (d > 0) { const y = 316; g.globalAlpha = d; rr(g, 30, y, w - 60, 122, 16, '#efe6fa', '#7a3fb0', 4);
    g.fillStyle = '#7a3fb0'; g.font = F(700, 36); g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(cards[0][0], 56, y + 40); g.fillStyle = INK; g.font = F(500, 32); g.fillText(cards[0][1], 56, y + 88); g.globalAlpha = 1; } }
}
export function sign(g, w, h, text, bg, fg) { rr(g, 0, 0, w, h, 26, bg); g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; let s = 96; g.font = F(700, s); while (g.measureText(text).width > w - 60 && s > 30) { s -= 4; g.font = F(700, s); } g.fillText(text, w / 2, h / 2 + 4); }
// papel real (boleto/conta): cinza-claro, linhas e código de barras
export function paperBill(g, w, h, title, seed) {
  g.fillStyle = '#f6f3ea'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#2b2b2b'; g.font = F(700, 70); g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillText(title, 50, 110);
  g.fillStyle = '#9b9a95'; for (let i = 0; i < 9; i++) g.fillRect(50, 160 + i * 46, 200 + ((i * 97 + seed * 31) % 480), 14);
  g.strokeStyle = '#bdbab2'; g.lineWidth = 3; g.strokeRect(50, h - 260, w - 100, 120);
  g.fillStyle = '#c91a09'; g.font = F(700, 46); g.textAlign = 'right'; g.fillText('VENCE HOJE', w - 70, h - 186);
  g.fillStyle = '#1e1e1e'; for (let x = 50; x < w - 60;) { const bw = 3 + ((x * 7 + seed) % 11 > 6 ? 6 : 0); g.fillRect(x, h - 110, bw, 70); x += bw + 4 + ((x * 13 + seed) % 5); }
}
