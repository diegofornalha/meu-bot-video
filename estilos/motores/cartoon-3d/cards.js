import { P } from './perfil.js';
// Cartões de interface desenhados à mão (Canvas2D) que vivem no mundo 3D. Texto real de agentesgrok.com.
import { INK } from './toon.js';
export const NAVY = '#0d2236', SEC = '#52677a', GREEN = '#128a4a', GREEN_BG = '#e6f6ec', BLUE = '#1f6feb';
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));

export function wrap(g, text, maxW) {
  const words = text.split(' '), lines = []; let cur = '';
  for (const w of words) { const t = cur ? cur + ' ' + w : w; if (g.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; } else cur = t; }
  if (cur) lines.push(cur); return lines;
}
export function rr(g, x, y, w, h, r, fill, ink = 8, color = INK) {
  g.beginPath(); g.roundRect(x, y, w, h, r); if (fill) { g.fillStyle = fill; g.fill(); } if (ink) { g.lineWidth = ink; g.strokeStyle = color; g.stroke(); }
}
// balão de conversa; side 'in' (cliente, branco, esquerda) ou 'out' (agente, verde, direita). Retorna a altura.
export function bubble(g, x, y, maxW, text, side, size = 34, a = 1) {
  g.font = `500 ${size}px Inter`; const lines = wrap(g, text, maxW - 48), lh = size * 1.28;
  const w = Math.min(maxW, Math.max(...lines.map(l => g.measureText(l).width)) + 48), h = lines.length * lh + 34;
  const bx = side === 'out' ? x + maxW - w : x;
  g.save(); g.globalAlpha = a;
  rr(g, bx + 5, y + 7, w, h, 26, 'rgba(36,23,38,.25)', 0);
  rr(g, bx, y, w, h, 26, side === 'out' ? GREEN_BG : '#ffffff', 6);
  g.fillStyle = side === 'out' ? '#0b4f2b' : NAVY; g.textBaseline = 'top';
  lines.forEach((l, i) => g.fillText(l, bx + 24, y + 18 + i * lh));
  g.restore();
  return h;
}

// Notificação flutuante (gancho): balão branco com "nova mensagem".
export function drawNotif(g, cw, ch, text) {
  g.clearRect(0, 0, cw, ch);
  g.font = '600 26px Inter'; g.fillStyle = '#e0453c';
  rr(g, 8, 8, cw - 22, ch - 22, 34, '#ffffff', 8);
  g.fillStyle = '#e0453c'; g.beginPath(); g.arc(52, 52, 18, 0, Math.PI * 2); g.fill();
  g.fillStyle = SEC; g.textBaseline = 'middle'; g.fillText(P.gancho.origem, 84, 52);
  g.font = '600 36px Inter'; g.fillStyle = NAVY; g.textBaseline = 'top';
  wrap(g, text, cw - 90).forEach((l, i) => g.fillText(l, 36, 86 + i * 46));
}

// Frase digitada no Mac: "Você escreve uma frase."
export function drawPrompt(g, cw, ch, text, caret) {
  g.clearRect(0, 0, cw, ch);
  rr(g, 14, 18, cw - 28, ch - 36, 36, 'rgba(36,23,38,.28)', 0);
  rr(g, 8, 8, cw - 28, ch - 36, 36, '#ffffff', 9);
  g.font = '700 28px Inter'; g.fillStyle = BLUE; g.textBaseline = 'top'; g.fillText('meu-bot', 44, 38);
  g.font = '500 26px Inter'; g.fillStyle = SEC; g.fillText('nova ordem', 190, 40);
  g.font = '600 54px Inter'; g.fillStyle = NAVY;
  const lines = wrap(g, text, cw - 110); lines.forEach((l, i) => g.fillText(l, 44, 96 + i * 68));
  if (caret) { const l = lines[lines.length - 1] || '', x = 44 + g.measureText(l).width + 4, y = 96 + (lines.length - 1) * 68; g.fillStyle = BLUE; g.fillRect(x, y, 6, 60); }
}

// Celular gigante (atendimento). k = quantos balões já chegaram (fracionário anima o último).
export function drawPhone(g, cw, ch, k) {
  g.clearRect(0, 0, cw, ch);
  rr(g, 20, 20, cw - 40, ch - 40, 70, '#1b2430', 12);
  rr(g, 44, 44, cw - 88, ch - 88, 50, '#efe9df', 0);
  g.save(); g.beginPath(); g.roundRect(44, 44, cw - 88, ch - 88, 50); g.clip();
  g.fillStyle = '#0f5c39'; g.fillRect(44, 44, cw - 88, 150);
  g.fillStyle = '#ffd9b0'; g.beginPath(); g.arc(120, 120, 38, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#7a4a2a'; g.font = '700 36px Inter'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('A', 120, 122); g.textAlign = 'left';
  g.fillStyle = '#ffffff'; g.font = '700 40px Inter'; g.fillText('Ana', 180, 106); g.font = '500 26px Inter'; g.fillStyle = '#cfe9db'; g.fillText('WhatsApp · cliente', 180, 146);
  const msgs = [
    ['in', 'Oi! Vocês têm horário amanhã à tarde?'],
    ['out', 'Olá, Ana! Temos às 14h e às 16h. Qual fica melhor para você?'],
    ['in', '16h'],
    ['out', 'Pronto, reservado para amanhã às 16h. Te mando um lembrete de manhã.'],
  ];
  let y = 220;
  msgs.forEach(([s, t], i) => {
    const a = clamp(k - i); if (a <= 0) return;
    const off = (1 - a) * 40;
    y += bubble(g, 70, y + off, cw - 140, t, s, 34, a) + 22;
  });
  g.restore();
}

// Livro-caixa (financeiro). k: 0..1 entra o pedido, 1..2 carimbo "Lançado", 2..3 resumo.
export function drawLedger(g, cw, ch, k) {
  g.clearRect(0, 0, cw, ch);
  rr(g, 30, 30, cw - 50, ch - 50, 34, 'rgba(36,23,38,.28)', 0);
  rr(g, 18, 18, cw - 50, ch - 50, 34, '#fffaf0', 11);
  g.fillStyle = NAVY; g.font = '700 50px Garamond'; g.textBaseline = 'top'; g.fillText('Contas da empresa', 62, 62);
  g.font = '500 28px Inter'; g.fillStyle = SEC; g.fillText('Financeiro · novembro', 64, 128);
  g.strokeStyle = '#d9cdb5'; g.lineWidth = 4;
  for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(62, 250 + i * 92); g.lineTo(cw - 82, 250 + i * 92); g.stroke(); }
  const rows = [['Aluguel', 'pago'], ['Internet', 'pago'], ['Fornecedor', 'pago']];
  g.font = '500 32px Inter';
  rows.forEach(([a, b], i) => { g.fillStyle = '#8a94a0'; g.fillText(a, 64, 190 + i * 92); g.fillText(b, cw - 190, 190 + i * 92); });
  const a = clamp(k);
  if (a > 0) { g.save(); g.globalAlpha = a; g.fillStyle = NAVY; g.font = '700 36px Inter'; g.fillText('Luz', 64, 190 + 3 * 92 + (1 - a) * 30); g.fillText('R$ 320', cw - 250, 190 + 3 * 92 + (1 - a) * 30); g.restore(); }
  const s = clamp(k - 1);
  if (s > 0) { // carimbo
    const sc = 1 + (1 - s) * 1.4; g.save(); g.globalAlpha = Math.min(1, s * 2.5); g.translate(cw / 2, 560); g.rotate(-0.16); g.scale(sc, sc);
    rr(g, -200, -62, 400, 124, 20, 'rgba(230,246,236,.9)', 12, GREEN); g.fillStyle = GREEN; g.font = '800 64px Inter'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('LANÇADO', 0, 4);
    g.restore();
  }
  const r = clamp(k - 2);
  if (r > 0) {
    g.save(); g.globalAlpha = r;
    g.font = '500 30px Inter'; const h = bubble(g, 54, 690 + (1 - r) * 30, cw - 130, 'Em novembro a energia já soma R$ 940, 12% acima de outubro.', 'out', 32);
    g.restore();
  }
}

// CRM: quadro com fichas; k 0..1 a ficha da Ana chega, 1..2 o lembrete é anotado.
export function drawCRM(g, cw, ch, k) {
  g.clearRect(0, 0, cw, ch);
  rr(g, 30, 30, cw - 50, ch - 50, 34, 'rgba(36,23,38,.28)', 0);
  rr(g, 18, 18, cw - 50, ch - 50, 34, '#f5f7f9', 11);
  g.fillStyle = NAVY; g.font = '700 50px Garamond'; g.textBaseline = 'top'; g.fillText('CRM · clientes', 62, 62);
  const cols = ['Novo', 'Proposta', 'Fechado'];
  const colW = (cw - 140) / 3;
  cols.forEach((c, i) => {
    const x = 62 + i * (colW + 8);
    rr(g, x, 150, colW, ch - 230, 20, '#e4e9ee', 0);
    g.fillStyle = SEC; g.font = '600 26px Inter'; g.fillText(c, x + 16, 166);
    for (let j = 0; j < (i === 1 ? 1 : 2); j++) rr(g, x + 12, 214 + j * 96, colW - 24, 80, 14, '#ffffff', 4, '#c8d1da');
  });
  const a = clamp(k), x0 = 62 + (colW + 8) - (1 - a) * 200, y0 = 310 + (1 - a) * 140;
  if (a > 0) {
    g.save(); g.globalAlpha = Math.min(1, a * 2); g.translate(x0 + colW / 2, y0 + 120); g.rotate((1 - a) * -0.3);
    rr(g, -colW / 2 - 30, -120, colW + 60, 250, 20, '#fff7c2', 8);
    g.fillStyle = NAVY; g.font = '700 40px Inter'; g.fillText('Ana', -colW / 2 - 6, -96);
    g.font = '500 29px Inter'; wrap(g, 'Quer a proposta até sexta.', colW + 10).forEach((l, i) => g.fillText(l, -colW / 2 - 6, -42 + i * 38));
    g.restore();
  }
  const b = clamp(k - 1);
  if (b > 0) { g.save(); g.globalAlpha = b; rr(g, 62, ch - 160, cw - 150, 70, 35, GREEN_BG, 5, GREEN); g.fillStyle = GREEN; g.font = '700 30px Inter'; g.fillText('✓  Anotado no CRM', 92, ch - 140); g.restore(); }
}

// Navegador: site do fornecedor + e-mails resumidos.
export function drawBrowser(g, cw, ch, k) {
  g.clearRect(0, 0, cw, ch);
  rr(g, 30, 30, cw - 50, ch - 50, 30, 'rgba(36,23,38,.28)', 0);
  rr(g, 18, 18, cw - 50, ch - 50, 30, '#ffffff', 11);
  g.save(); g.beginPath(); g.roundRect(18, 18, cw - 50, ch - 50, 30); g.clip();
  g.fillStyle = '#e4e9ee'; g.fillRect(18, 18, cw - 50, 100);
  ['#e0453c', '#e0a83a', '#3aa35d'].forEach((c, i) => { g.fillStyle = c; g.beginPath(); g.arc(64 + i * 40, 68, 13, 0, Math.PI * 2); g.fill(); });
  rr(g, 200, 44, cw - 290, 50, 25, '#ffffff', 0); g.fillStyle = SEC; g.font = '500 24px Inter'; g.textBaseline = 'middle'; g.fillText('site do fornecedor · pedidos', 226, 70);
  g.restore();
  g.textBaseline = 'top'; g.fillStyle = NAVY; g.font = '700 50px Garamond'; g.fillText('Pedido 1042', 62, 150);
  const a = clamp(k);
  rr(g, 62, 230, cw - 150, 26, 13, '#e4e9ee', 0); rr(g, 62, 230, (cw - 150) * a, 26, 13, GREEN, 0);
  if (a >= 1) { g.font = '600 32px Inter'; g.fillStyle = GREEN; g.fillText('Saiu hoje às 9h40', 62, 280); g.font = '500 28px Inter'; g.fillStyle = SEC; g.fillText('Entrega prevista para quinta', 62, 326); }
  const b = clamp(k - 1);
  if (b > 0) {
    g.save(); g.globalAlpha = b;
    g.fillStyle = NAVY; g.font = '700 38px Garamond'; g.fillText('Gmail · resumo de hoje', 62, 410 + (1 - b) * 20);
    bubble(g, 54, 470 + (1 - b) * 20, cw - 130, 'Resuma os e-mails de hoje e me diga o que é urgente.', 'in', 31);
    g.restore();
  }
}

// "Aguardando você": a proposta. press 0..1 = toque no Confirmar; done = enviado.
export function drawApproval(g, cw, ch, press, done) {
  g.clearRect(0, 0, cw, ch);
  rr(g, 30, 30, cw - 50, ch - 50, 44, 'rgba(36,23,38,.3)', 0);
  rr(g, 18, 18, cw - 50, ch - 50, 44, '#ffffff', 11);
  rr(g, 60, 60, 300, 58, 29, '#fff4d6', 0); g.fillStyle = '#9a6a00'; g.font = '700 28px Inter'; g.textBaseline = 'middle'; g.fillText('Aguardando você', 86, 90);
  g.textBaseline = 'top'; g.fillStyle = NAVY; g.font = '600 50px Inter';
  wrap(g, 'A Ana pediu a proposta. Montei com a sua tabela: R$\u00a02.400 em 3\u00a0vezes. Envio?', cw - 150).forEach((l, i) => g.fillText(l, 62, 146 + i * 64));
  const by = ch - 190, bw = (cw - 160) / 2;
  const pr = clamp(press);
  g.save(); g.translate(62 + bw / 2, by + 50); const s = 1 - Math.sin(pr * Math.PI) * 0.08; g.scale(s, s);
  rr(g, -bw / 2, -50, bw, 100, 50, done ? GREEN : '#0d2236', 8);
  g.fillStyle = '#ffffff'; g.font = '700 38px Inter'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(done ? '✓ Enviado' : 'Confirmar', 0, 3);
  g.restore();
  rr(g, 62 + bw + 36, by, bw, 100, 50, '#ffffff', 6, '#c8d1da');
  g.fillStyle = SEC; g.font = '700 38px Inter'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('Recusar', 62 + bw + 36 + bw / 2, by + 53); g.textAlign = 'left';
}

// Chip verde que sobe à noite ("✓ Respondido").
export function drawChip(g, cw, ch, text) {
  g.clearRect(0, 0, cw, ch);
  rr(g, 8, 8, cw - 16, ch - 16, (ch - 16) / 2, GREEN_BG, 7, GREEN);
  g.fillStyle = GREEN; g.font = '700 40px Inter'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, cw / 2, ch / 2 + 2); g.textAlign = 'left';
}

export function drawZ(g, cw, ch) {
  g.clearRect(0, 0, cw, ch);
  g.font = '800 120px Garamond'; g.lineWidth = 14; g.strokeStyle = INK; g.fillStyle = '#ffffff'; g.textBaseline = 'middle';
  [[30, 220, 1], [130, 130, .8], [210, 60, .6]].forEach(([x, y, s]) => { g.save(); g.translate(x, y); g.scale(s, s); g.strokeText('Z', 0, 0); g.fillText('Z', 0, 0); g.restore(); });
}

export function drawSign(g, cw, ch) {
  rr(g, 6, 6, cw - 12, ch - 12, 18, P.placaFundo, 10);
  g.fillStyle = P.placaCor; g.font = `800 ${P.placa.length > 10 ? 80 : 92}px Garamond`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(P.placa, cw / 2, ch / 2 + 6); g.textAlign = 'left';
}

// caixa de entrada transbordando (rolando sem fim)
export function drawInbox(g, cw, ch, k, lista) {
  g.clearRect(0, 0, cw, ch);
  rr(g, 18, 18, cw - 40, ch - 40, 30, '#ffffff', 10);
  g.save(); g.beginPath(); g.roundRect(18, 18, cw - 40, ch - 40, 30); g.clip();
  g.fillStyle = '#e4e9ee'; g.fillRect(18, 18, cw - 40, 96);
  g.fillStyle = NAVY; g.font = '700 40px Inter'; g.textBaseline = 'middle'; g.fillText('Caixa de entrada', 50, 66);
  g.fillStyle = '#e0453c'; g.beginPath(); g.arc(cw - 90, 66, 30, 0, 7); g.fill(); g.fillStyle = '#fff'; g.font = '800 30px Inter'; g.textAlign = 'center'; g.fillText('!', cw - 90, 68); g.textAlign = 'left';
  const subj = lista?.length >= 4 ? lista : ['Prazo do recurso', 'Cliente pedindo retorno', 'Boleto do escritório', 'Reunião remarcada', 'Contrato para revisar', 'Documentos pendentes', 'Cobrança de honorários', 'Audiência confirmada'];
  const off = (k * 90) % 90, first = Math.floor(k);
  for (let i = -1; i < 9; i++) {
    const y = 130 + i * 90 + off, s = subj[((first - i) % 8 + 8) % 8];
    g.fillStyle = i % 2 ? '#ffffff' : '#f5f7f9'; g.fillRect(18, y, cw - 40, 90);
    g.fillStyle = '#1f6feb'; g.beginPath(); g.arc(56, y + 45, 9, 0, 7); g.fill();
    g.fillStyle = NAVY; g.font = '700 32px Inter'; g.fillText(s, 84, y + 45);
  }
  g.restore();
}
// contas bagunçadas (antes do agente)
export function drawMess(g, cw, ch, k) {
  g.clearRect(0, 0, cw, ch);
  rr(g, 18, 18, cw - 50, ch - 50, 34, '#fffaf0', 11);
  g.fillStyle = NAVY; g.font = '700 50px Garamond'; g.textBaseline = 'top'; g.fillText('Contas da empresa', 62, 62);
  g.strokeStyle = '#d9cdb5'; g.lineWidth = 4;
  for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(62, 220 + i * 100); g.lineTo(cw - 82, 220 + i * 100); g.stroke(); }
  const rows = ['Luz', 'Aluguel', 'Honorários', 'Internet', 'Fornecedor'];
  g.font = '600 36px Inter';
  rows.forEach((r, i) => { g.fillStyle = '#8a94a0'; g.fillText(r, 64, 160 + i * 100); g.fillStyle = '#e0453c'; g.font = '800 48px Inter'; g.fillText('?', cw - 140 + Math.sin(k * 6 + i) * 6, 150 + i * 100); g.font = '600 36px Inter'; });
  g.save(); g.globalAlpha = .55; g.strokeStyle = '#e0453c'; g.lineWidth = 10; g.lineCap = 'round';
  g.beginPath(); for (let i = 0; i < 40; i++) { const x = 90 + i * 13, y = 760 + Math.sin(i * 1.7 + k * 3) * 40; i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); g.restore();
}
