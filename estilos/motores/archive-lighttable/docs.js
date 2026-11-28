// Os objetos da mesa: papéis do próprio negócio, desenhados em canvas (papel, fibras, dobras, quinas quebradas, lápis).
// Cada documento tem um tamanho em px de textura (= unidades do mundo quando k = 1), um fundo fixo (cache) e um desenho
// que depende de um estado pequeno (s); o main.js só redesenha quando o estado muda. O layout (linhas, pontos de leitura)
// sai daqui para as marcas do main.js.
export const INK = '#1b1d21', BLUE = '#1f6feb', GRAPH = 'rgba(62,64,70,0.82)', STAMP = '#8a2a2a', CLOCK = '#3f3570';
const F = { mono: 'PM', sans: 'PS', serif: 'PSerif', hand: 'Hand' };

function rngOf(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const cnv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
export function wrap(g, s, maxW) {
  const out = []; let line = '';
  for (const w of String(s).split(/\s+/)) { const t = line ? line + ' ' + w : w; if (g.measureText(t).width > maxW && line) { out.push(line); line = w; } else line = t; }
  if (line) out.push(line); return out;
}
function fit(g, s, maxW, font, size) { let z = size; do { g.font = font.replace('$', z); z -= 1; } while (g.measureText(s).width > maxW && z > 10); return z + 1; }
function txt(g, s, x, y, font, col, align = 'left', alpha = 1) { g.save(); g.globalAlpha *= alpha; g.font = font; g.fillStyle = col; g.textAlign = align; g.textBaseline = 'alphabetic'; g.fillText(s, x, y); g.restore(); }

// papel: borda irregular, quina quebrada opcional, fibras, dobras, manchas
function paperBase(w, h, seed, o = {}) {
  const c = cnv(w, h), g = c.getContext('2d'), r = rngOf(seed), M = 5, j = o.jag ?? 1.1;
  g.beginPath();
  const P = [];
  for (let x = M; x <= w - M; x += 14) P.push([x, M + (r() - .5) * j]);
  for (let y = M; y <= h - M; y += 14) P.push([w - M + (r() - .5) * j, y]);
  for (let x = w - M; x >= M; x -= 14) P.push([x, h - M + (r() - .5) * j]);
  for (let y = h - M; y >= M; y -= 14) P.push([M + (r() - .5) * j, y]);
  P.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.closePath();
  g.fillStyle = o.tone || '#f3f1ea'; g.fill();
  g.save(); g.clip();
  // fibras e grão do papel (a luz de baixo revela a massa)
  const n = Math.floor(w * h / (o.fibre ?? 260));
  for (let i = 0; i < n; i++) {
    const x = r() * w, y = r() * h, l = 2 + r() * 9, a = r() * Math.PI;
    g.strokeStyle = r() < .55 ? `rgba(90,80,60,${.025 + r() * .05})` : `rgba(255,255,255,${.05 + r() * .08})`;
    g.lineWidth = .6 + r() * .9; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
  }
  // nuvens de massa (papel mais grosso aqui e ali)
  for (let i = 0; i < 16; i++) { const x = r() * w, y = r() * h, rr = 40 + r() * 160; const gr = g.createRadialGradient(x, y, 0, x, y, rr);
    gr.addColorStop(0, `rgba(120,105,80,${.018 + r() * .03})`); gr.addColorStop(1, 'rgba(120,105,80,0)'); g.fillStyle = gr; g.fillRect(x - rr, y - rr, rr * 2, rr * 2); }
  for (const f of o.folds || []) {   // dobra: sombra + brilho
    g.lineWidth = 2.2; g.strokeStyle = 'rgba(70,60,45,0.10)'; g.beginPath(); g.moveTo(f[0], f[1]); g.lineTo(f[2], f[3]); g.stroke();
    g.lineWidth = 1.2; g.strokeStyle = 'rgba(255,255,255,0.35)'; g.beginPath(); g.moveTo(f[0] + 2, f[1] + 2); g.lineTo(f[2] + 2, f[3] + 2); g.stroke();
  }
  if (o.ring) { const [x, y, rr] = o.ring; g.lineWidth = 7; g.strokeStyle = 'rgba(120,80,40,0.08)'; g.beginPath(); g.arc(x, y, rr, 0.3, 5.9); g.stroke(); g.lineWidth = 2; g.strokeStyle = 'rgba(110,70,30,0.10)'; g.beginPath(); g.arc(x, y, rr + 3, 0.2, 5.2); g.stroke(); }
  g.restore();
  if (o.corner) {   // quina quebrada: recorta com borda irregular
    const [cx, cy, s] = o.corner === 'tr' ? [w, 0, o.cs || 60] : o.corner === 'bl' ? [0, h, o.cs || 60] : o.corner === 'br' ? [w, h, o.cs || 60] : [0, 0, o.cs || 60];
    const sx = cx ? -1 : 1, sy = cy ? -1 : 1;
    g.save(); g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + sx * s, cy);
    for (let k = 1; k < 8; k++) { const u = k / 8; g.lineTo(cx + sx * s * (1 - u) + (r() - .5) * 6, cy + sy * s * u + (r() - .5) * 6); }
    g.lineTo(cx, cy + sy * s); g.closePath(); g.fill(); g.restore();
  }
  if (o.perf) {   // papel térmico: serrilha nas pontas
    g.save(); g.globalCompositeOperation = 'destination-out';
    for (const yy of [0, h]) { g.beginPath(); for (let x = 0; x <= w; x += 16) { g.lineTo(x, yy); g.lineTo(x + 8, yy ? yy - 9 : 9); } g.lineTo(w, yy); g.closePath(); g.fill(); }
    g.restore();
  }
  return c;
}
function check(g, x, y, s, col, lw = 3) { g.save(); g.strokeStyle = col; g.lineWidth = lw; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + s * .38, y + s * .38); g.lineTo(x + s, y - s * .5); g.stroke(); g.restore(); }
function wipeClip(g, x, y, w, h, k) { g.beginPath(); g.rect(x, y, w * Math.max(0, Math.min(1, k)), h); g.clip(); }
const rowA = (lit, dim, i) => lit > i ? 1 : 1 - .62 * dim;   // linha acesa / apagada

export function makeDocs(R) {
  const T = R.textos, P = R.placas;
  const emp = (P.empresa || 'MINHA EMPRESA').toUpperCase().slice(0, 24);
  const D = {};

  // ——— 01 recados do WhatsApp, impressos numa fita de papel térmico ———
  {
    const w = 560, h = 1560, base = paperBase(w, h, 11, { tone: '#f5f6f3', fibre: 420, perf: true, folds: [[0, 520, w, 512], [0, 1040, w, 1046]] });
    const msgs = T.whatsapp.slice(0, 11), hrs = ['07:12', '08:03', '09:26', '10:41', '11:58', '13:15', '14:37', '16:02', '18:24', '20:51', '22:04'];
    const rows = msgs.map((m, i) => ({ m, h: hrs[Math.round(i * (hrs.length - 1) / Math.max(1, msgs.length - 1))], y: 232 + i * 118 }));
    D.recados = { w, h, rows, lastY: rows[rows.length - 1].y,
      draw(g, s) {
        g.drawImage(base, 0, 0);
        txt(g, 'RECADOS', 36, 76, `600 34px ${F.mono}`, INK);
        txt(g, 'WhatsApp · ' + emp.toLowerCase(), 36, 112, `400 22px ${F.sans}`, '#55585e');
        txt(g, 'SEG 18 NOV', w - 36, 76, `500 22px ${F.mono}`, '#55585e', 'right');
        g.strokeStyle = 'rgba(27,29,33,.5)'; g.setLineDash([6, 6]); g.lineWidth = 1.5; g.beginPath(); g.moveTo(30, 140); g.lineTo(w - 30, 140); g.stroke(); g.setLineDash([]);
        txt(g, `${rows.length} mensagens · 0 respondidas`, 36, 178, `400 21px ${F.mono}`, '#6a6d73', 'left', s.rep > 0 ? .25 : 1);
        rows.forEach((r, i) => {
          const a = rowA(s.lit, s.dim, i);
          g.save(); g.globalAlpha = a;
          txt(g, r.h, 36, r.y, `500 22px ${F.mono}`, '#5b5e64');
          txt(g, 'cliente', 112, r.y, `400 20px ${F.mono}`, '#8a8d92');
          const z = fit(g, r.m, w - 72, `400 $px ${F.mono}`, 27); txt(g, r.m, 36, r.y + 38, `400 ${z}px ${F.mono}`, INK);
          g.restore();
          const k = Math.max(0, Math.min(1, s.rep - i));
          if (k > 0) { g.save(); wipeClip(g, 30, r.y + 46, w, 40, k * 1.2); check(g, 40, r.y + 70, 18, BLUE, 3.2);
            txt(g, `respondido ${r.h} · mb`, 70, r.y + 76, `500 21px ${F.mono}`, BLUE); g.restore(); }
          else { g.strokeStyle = `rgba(27,29,33,${.18 * a})`; g.lineWidth = 1.2; g.beginPath(); g.moveTo(36, r.y + 70); g.lineTo(200, r.y + 70); g.stroke(); }
        });
        if (s.rep > 0) txt(g, `${rows.length} mensagens · ${Math.min(rows.length, Math.floor(s.rep))} respondidas`, 36, 178, `500 21px ${F.mono}`, BLUE);
        // lápis do dono
        txt(g, 'responder!!', 330, 210, `600 34px ${F.hand}`, GRAPH, 'left', .9);
      } };
  }

  // ——— 02 caixa de entrada impressa (Gmail) + folhas de baixo ———
  {
    const w = 900, h = 1180, base = paperBase(w, h, 21, { tone: '#f4f3ef', corner: 'br', cs: 54, folds: [[0, 590, w, 596]] });
    const em = T.emails.slice(0, 8), who = T.remetentes || ['Cliente', 'Fornecedor', 'Banco', 'Ana', 'Contador', 'Cliente', 'Prefeitura', 'Cliente'];
    const hrs = ['06:58', '06:41', '06:12', '23:50', '22:37', '21:09', '19:44', '18:02'];
    const rows = em.map((m, i) => ({ m, who: who[i % who.length], h: hrs[i % hrs.length], y: 250 + i * 104 }));
    const urg = (T.urgentes || [0, 3]).filter(i => i < rows.length);
    D.inbox = { w, h, rows, urg,
      draw(g, s) {
        g.drawImage(base, 0, 0);
        txt(g, 'Caixa de entrada', 56, 96, `600 44px ${F.sans}`, INK);
        txt(g, 'Gmail · ' + emp.toLowerCase(), 58, 134, `400 24px ${F.sans}`, '#5b5e64');
        txt(g, '47 não lidas', w - 56, 96, `500 26px ${F.mono}`, INK, 'right', s.sum > 0 ? .3 : 1);
        txt(g, 'impresso SEG 18 NOV 07:30', w - 56, 134, `400 20px ${F.mono}`, '#6a6d73', 'right');
        g.fillStyle = 'rgba(27,29,33,.55)'; g.fillRect(56, 170, w - 112, 2);
        rows.forEach((r, i) => {
          const isU = urg.includes(i), a = s.urg > 0 ? (isU ? 1 : 1 - .6 * s.urg) : rowA(s.lit, s.dim, i);
          g.save(); g.globalAlpha = a;
          g.fillStyle = INK; g.beginPath(); g.arc(70, r.y - 10, 6, 0, 7); g.fill();
          txt(g, r.who, 92, r.y - 2, `600 24px ${F.sans}`, INK);
          txt(g, r.h, w - 56, r.y - 2, `400 22px ${F.mono}`, '#55585e', 'right');
          const z = fit(g, r.m, w - 150, `400 $px ${F.sans}`, 31); txt(g, r.m, 92, r.y + 38, `400 ${z}px ${F.sans}`, INK);
          g.fillStyle = 'rgba(27,29,33,.14)'; g.fillRect(56, r.y + 58, w - 112, 1.2);
          g.restore();
          if (isU && s.urg > 0) { g.save(); wipeClip(g, 0, r.y - 40, w, 100, s.urg * 1.3); g.fillStyle = BLUE; g.fillRect(40, r.y - 34, 6, 84);
            g.fillStyle = BLUE; g.beginPath(); g.roundRect(w - 230, r.y + 12, 174, 34, 4); g.fill(); txt(g, 'URGENTE', w - 143, r.y + 37, `600 21px ${F.mono}`, '#ffffff', 'center'); g.restore(); }
        });
        if (s.sum > 0) { g.save(); wipeClip(g, 0, 1090, w, 70, s.sum); txt(g, `resumo pronto · ${urg.length} urgentes · o resto fica para depois · mb`, 56, 1120, `500 22px ${F.mono}`, BLUE); g.restore(); }
        txt(g, 'ver tudo isso hoje??', 520, 1104, `600 38px ${F.hand}`, GRAPH, 'left', s.sum > 0 ? 0 : .9);
      } };
    const fb = (seed, title) => { const c = paperBase(w, h, seed, { tone: '#f2f1ec', folds: [[0, 400, w, 396]] }), g = c.getContext('2d'), r = rngOf(seed + 5);
      txt(g, title, 56, 90, `600 32px ${F.sans}`, '#33363b');
      for (let y = 150; y < h - 80; y += 40) { const l = 300 + r() * (w - 420); g.fillStyle = 'rgba(40,42,46,.16)'; g.fillRect(56, y, l, 10); }
      return c; };
    const fA = fb(31, 'Re: orçamento'), fB = fb(41, 'Fwd: boleto em aberto');
    D.folhaA = { w, h, draw(g) { g.drawImage(fA, 0, 0); } };
    D.folhaB = { w, h, draw(g) { g.drawImage(fB, 0, 0); } };
  }

  // ——— 03 conta de energia (paga, sem lançar) ———
  {
    const w = 620, h = 860, base = paperBase(w, h, 51, { tone: '#f3f4f0', folds: [[0, 287, w, 291], [0, 574, w, 571]] });
    D.conta = { w, h, val: [w / 2, 520],
      draw(g) {
        g.drawImage(base, 0, 0);
        txt(g, 'CONTA DE ENERGIA', 44, 82, `600 34px ${F.mono}`, INK);
        txt(g, emp, 44, 120, `400 22px ${F.sans}`, '#4a4d52');
        txt(g, 'REF. NOV', w - 44, 82, `500 24px ${F.mono}`, '#4a4d52', 'right');
        g.fillStyle = 'rgba(27,29,33,.5)'; g.fillRect(44, 146, w - 88, 2);
        const b = [.52, .6, .55, .7, .66, .74, .8]; b.forEach((v, i) => { g.fillStyle = i === 6 ? 'rgba(27,29,33,.75)' : 'rgba(27,29,33,.32)'; g.fillRect(64 + i * 66, 360 - v * 170, 40, v * 170); });
        txt(g, 'consumo dos últimos meses', 44, 398, `400 20px ${F.sans}`, '#55585e');
        txt(g, 'TOTAL A PAGAR', 44, 470, `500 24px ${F.mono}`, '#4a4d52');
        txt(g, 'R$ 320,00', w / 2, 548, `600 66px ${F.mono}`, INK, 'center');
        txt(g, 'vencimento 18/11', 44, 600, `400 22px ${F.mono}`, '#4a4d52');
        const r = rngOf(9); for (let x = 44; x < w - 44; x += 3 + Math.floor(r() * 5)) { g.fillStyle = INK; g.fillRect(x, 650, 1 + Math.floor(r() * 3), 110); }
        g.save(); g.translate(400, 440); g.rotate(-.22); g.strokeStyle = STAMP; g.lineWidth = 5; g.globalAlpha = .78; g.strokeRect(-110, -44, 220, 88);
        txt(g, 'PAGO', 0, 10, `600 52px ${F.mono}`, STAMP, 'center'); txt(g, '18 NOV', 0, 36, `500 20px ${F.mono}`, STAMP, 'center'); g.restore();
      } };
  }

  // ——— 04 livro-caixa: contas da empresa, novembro ———
  {
    const w = 960, h = 1180, base = paperBase(w, h, 61, { tone: '#f1efe6', ring: [770, 1000, 92], corner: 'tl', cs: 46 });
    const L = [['01/11', 'Aluguel', '2.800,00'], ['04/11', 'Internet', '189,90'], ['07/11', 'Energia · sala 1', '290,00'], ['12/11', 'Material', '412,30'], ['14/11', 'Energia · sala 2', '330,00']];
    const y0 = 250, dy = 74, luzRow = L.length;
    D.ledger = { w, h, luzY: y0 + luzRow * dy, y0, dy,
      draw(g, s) {
        g.drawImage(base, 0, 0);
        txt(g, 'Contas da empresa', 60, 104, `600 52px ${F.serif}`, INK);
        txt(g, 'NOVEMBRO', w - 60, 100, `500 28px ${F.mono}`, '#4a4d52', 'right');
        g.strokeStyle = 'rgba(40,90,80,.35)'; g.lineWidth = 1.4;
        for (let i = 0; i < 12; i++) { const y = y0 + 18 + i * dy - dy; g.beginPath(); g.moveTo(40, y); g.lineTo(w - 40, y); g.stroke(); }
        [170, 700].forEach(x => { g.beginPath(); g.moveTo(x, 150); g.lineTo(x, h - 120); g.stroke(); });
        txt(g, 'DATA', 60, 168, `500 20px ${F.mono}`, '#4a6a64'); txt(g, 'DESCRIÇÃO', 190, 168, `500 20px ${F.mono}`, '#4a6a64'); txt(g, 'VALOR R$', w - 60, 168, `500 20px ${F.mono}`, '#4a6a64', 'right');
        L.forEach((r, i) => { const y = y0 + i * dy, a = 1 - .55 * s.dim;
          txt(g, r[0], 62, y, `500 36px ${F.hand}`, GRAPH, 'left', a); txt(g, r[1], 192, y, `500 38px ${F.hand}`, GRAPH, 'left', a); txt(g, r[2], w - 62, y, `500 38px ${F.hand}`, GRAPH, 'right', a); });
        const yl = y0 + luzRow * dy;
        if (s.blue <= 0) { txt(g, 'luz ???', 192, yl, `600 40px ${F.hand}`, GRAPH, 'left', s.lit ? 1 : .8); txt(g, '?', w - 62, yl, `600 40px ${F.hand}`, GRAPH, 'right'); }
        else { g.save(); wipeClip(g, 40, yl - 44, w - 80, 64, s.blue);
          txt(g, '18/11', 62, yl, `500 30px ${F.mono}`, BLUE); txt(g, 'Energia · conta paga', 192, yl, `500 30px ${F.mono}`, BLUE); txt(g, '320,00', w - 62, yl, `600 30px ${F.mono}`, BLUE, 'right'); g.restore(); }
        if (s.box > 0) { const by = yl + 70; g.save(); wipeClip(g, 0, by, w, 150, s.box);
          g.strokeStyle = BLUE; g.lineWidth = 3; g.beginPath(); g.roundRect(170, by, w - 230, 116, 6); g.stroke();
          txt(g, 'lançado em contas da empresa · mb', 196, by + 42, `500 24px ${F.mono}`, BLUE);
          txt(g, 'energia em nov.: R$ 940 · 12% acima de out.', 196, by + 88, `500 26px ${F.mono}`, BLUE); g.restore(); }
        txt(g, 'TOTAL', 192, h - 70, `500 22px ${F.mono}`, '#4a6a64');
      } };
  }

  // ——— 05 ficha de cliente: Ana (cartão pautado) ———
  {
    const w = 860, h = 540, base = paperBase(w, h, 71, { tone: '#f3ecd9', fibre: 200, corner: 'tr', cs: 38 });
    D.ficha = { w, h, noteY: 360,
      draw(g, s) {
        g.drawImage(base, 0, 0);
        g.strokeStyle = 'rgba(190,60,60,.45)'; g.lineWidth = 2; g.beginPath(); g.moveTo(30, 120); g.lineTo(w - 30, 120); g.stroke();
        g.strokeStyle = 'rgba(70,110,170,.30)'; g.lineWidth = 1.3; for (let y = 180; y < h - 20; y += 60) { g.beginPath(); g.moveTo(30, y); g.lineTo(w - 30, y); g.stroke(); }
        txt(g, 'FICHA DE CLIENTE', 44, 64, `500 22px ${F.mono}`, '#5a5246');
        txt(g, 'Ana', 44, 106, `600 50px ${F.serif}`, INK);
        txt(g, 'Nº 0231', w - 44, 64, `500 22px ${F.mono}`, '#5a5246', 'right');
        txt(g, 'tel. (11) 9····-····', 48, 168, `400 26px ${F.mono}`, '#3d3a34', 'left', 1 - .5 * s.dim);
        txt(g, 'interesse: proposta', 48, 228, `400 26px ${F.mono}`, '#3d3a34', 'left', 1 - .5 * s.dim);
        txt(g, 'última conversa: seg', 48, 288, `400 26px ${F.mono}`, '#3d3a34', 'left', 1 - .5 * s.dim);
        if (s.lit > 0) { g.fillStyle = `rgba(255,255,255,${.45 * s.lit})`; g.fillRect(40, 318, 640, 58); }
        txt(g, 'quer a proposta até sexta!', 48, 362, `600 46px ${F.hand}`, GRAPH, 'left', 1);
        if (s.crm > 0) { g.save(); wipeClip(g, 0, 380, w, 160, s.crm);
          check(g, 52, 432, 22, BLUE, 3.4); txt(g, 'CRM: prazo da proposta · sexta', 90, 438, `500 27px ${F.mono}`, BLUE);
          txt(g, 'anotado pelo mb', 90, 484, `400 22px ${F.mono}`, BLUE); g.restore();
          g.save(); g.globalAlpha = Math.min(1, s.crm * 2); g.fillStyle = BLUE; g.beginPath(); g.roundRect(w - 170, 140, 120, 50, 5); g.fill(); txt(g, 'CRM', w - 110, 175, `600 28px ${F.mono}`, '#fff', 'center'); g.restore(); }
      } };
  }

  // ——— 06 cartão de ponto ———
  {
    const w = 400, h = 960, base = paperBase(w, h, 81, { tone: '#efe9d6', fibre: 220, folds: [[0, 700, w, 706]] });
    D.ponto = { w, h, segY: 330, terY: 430,
      draw(g, s) {
        g.drawImage(base, 0, 0);
        txt(g, 'CARTÃO DE PONTO', w / 2, 66, `600 28px ${F.mono}`, INK, 'center');
        txt(g, emp, w / 2, 100, `400 18px ${F.sans}`, '#4a4d52', 'center');
        txt(g, 'Nº 0418 · NOVEMBRO', w / 2, 130, `500 18px ${F.mono}`, '#4a4d52', 'center');
        g.strokeStyle = 'rgba(27,29,33,.5)'; g.lineWidth = 1.4; g.strokeRect(24, 170, w - 48, 700);
        [96, 238].forEach(x => { g.beginPath(); g.moveTo(x, 170); g.lineTo(x, 870); g.stroke(); });
        for (let y = 230; y < 870; y += 100) { g.beginPath(); g.moveTo(24, y); g.lineTo(w - 24, y); g.stroke(); }
        txt(g, 'DIA', 60, 210, `500 18px ${F.mono}`, '#4a4d52', 'center'); txt(g, 'ENTRADA', 167, 210, `500 18px ${F.mono}`, '#4a4d52', 'center'); txt(g, 'SAÍDA', 307, 210, `500 18px ${F.mono}`, '#4a4d52', 'center');
        txt(g, 'SEX', 60, 300, `500 22px ${F.mono}`, '#4a4d52', 'center'); txt(g, '07:10', 167, 300, `500 30px ${F.mono}`, CLOCK, 'center', .85); txt(g, '22:56', 307, 300, `500 30px ${F.mono}`, CLOCK, 'center', .85);
        txt(g, 'SEG', 60, 400, `500 22px ${F.mono}`, '#4a4d52', 'center'); txt(g, '07:02', 167, 400, `500 30px ${F.mono}`, CLOCK, 'center', .9);
        if (s.seg) txt(g, s.seg, 307, 400, `600 30px ${F.mono}`, CLOCK, 'center');
        txt(g, 'TER', 60, 500, `500 22px ${F.mono}`, '#4a4d52', 'center');
        if (s.ter > 0) { txt(g, '08:00', 167, 500, `500 30px ${F.mono}`, CLOCK, 'center'); g.save(); g.globalAlpha = Math.min(1, s.ter); txt(g, '18:00', 307, 500, `600 30px ${F.mono}`, CLOCK, 'center'); g.restore(); }
        if (s.ter > 0) txt(g, 'fui pra casa :)', 60, 930, `600 38px ${F.hand}`, GRAPH, 'left', Math.min(1, s.ter));
      } };
  }

  // ——— 07 a ordem: uma ficha em branco onde ele escreve uma frase ———
  {
    const w = 900, h = 480, base = paperBase(w, h, 91, { tone: '#f6f5f0', fibre: 320 });
    D.ordem = { w, h, lineY: 196, lh: 56,
      draw(g, s) {
        g.drawImage(base, 0, 0);
        txt(g, 'PARA: meu-bot', 50, 70, `500 24px ${F.mono}`, '#4a4d52');
        txt(g, 'UMA FRASE', w - 50, 70, `500 22px ${F.mono}`, '#4a4d52', 'right');
        g.fillStyle = 'rgba(27,29,33,.45)'; g.fillRect(50, 96, w - 100, 1.5);
        g.font = `500 36px ${F.mono}`; const lines = wrap(g, T.ordem, w - 110);
        let off = 0, caretDone = false;
        lines.forEach((l, i) => { const k = Math.max(0, Math.min(l.length, s.n - off));
          if (k > 0) txt(g, l.slice(0, k), 52, 168 + i * 56, `500 36px ${F.mono}`, INK);
          if (s.caret && !caretDone && s.n - off <= l.length) { g.font = `500 36px ${F.mono}`; const x = 52 + g.measureText(l.slice(0, k)).width; g.fillStyle = INK; g.fillRect(x + 2, 134 + i * 56, 3, 42); caretDone = true; }
          off += l.length + 1; });
        if (s.sent > 0) { g.save(); wipeClip(g, 0, h - 110, w, 90, s.sent); g.fillStyle = BLUE; g.fillRect(50, h - 96, w - 100, 3);
          check(g, 54, h - 46, 20, BLUE, 3.4); txt(g, 'recebida · os agentes já começaram', 90, h - 40, `500 25px ${F.mono}`, BLUE); g.restore(); }
      } };
  }

  // ——— 08 navegador: página do fornecedor impressa (pedido 1042) ———
  {
    const w = 900, h = 1080, base = paperBase(w, h, 101, { tone: '#f4f4f1', folds: [[w / 2, 0, w / 2 + 4, h]] });
    const st = [['Recebido', 'seg 11/11'], ['Em separação', 'qua 13/11'], ['Saiu para entrega', 'hoje às 9h40'], ['Entrega prevista', 'quinta']];
    D.pedido = { w, h, y0: 420, dy: 116,
      draw(g, s) {
        g.drawImage(base, 0, 0);
        g.strokeStyle = 'rgba(27,29,33,.45)'; g.lineWidth = 1.5; g.beginPath(); g.roundRect(40, 40, w - 80, 64, 32); g.stroke();
        txt(g, 'site do fornecedor › pedidos › 1042', 80, 82, `400 24px ${F.mono}`, '#4a4d52');
        txt(g, 'Acompanhe seu pedido', 52, 190, `600 46px ${F.sans}`, INK);
        txt(g, 'Pedido 1042', 52, 250, `500 34px ${F.mono}`, INK);
        txt(g, 'cliente: ' + emp.toLowerCase(), 52, 296, `400 24px ${F.sans}`, '#4a4d52');
        g.fillStyle = 'rgba(27,29,33,.35)'; g.fillRect(52, 340, w - 104, 1.5);
        st.forEach((r, i) => { const y = 420 + i * 116, k = Math.max(0, Math.min(1, s.print * 4 - i));
          g.strokeStyle = 'rgba(27,29,33,.6)'; g.lineWidth = 2; g.beginPath(); g.arc(76, y - 12, 14, 0, 7); g.stroke();
          if (i < 3) { g.beginPath(); g.moveTo(76, y + 4); g.lineTo(76, y + 88); g.stroke(); }
          txt(g, r[0], 112, y, `500 32px ${F.sans}`, INK, 'left', i >= 2 && s.print <= 0 ? .35 : 1);
          if (i < 2 || k > 0) { g.save(); if (i >= 2) wipeClip(g, 100, y + 6, w, 50, k); if (i < 2 || k > .5) { g.fillStyle = INK; g.beginPath(); g.arc(76, y - 12, 8, 0, 7); g.fill(); }
            txt(g, r[1], 112, y + 42, `400 28px ${F.mono}`, i >= 2 ? INK : '#4a4d52'); g.restore(); }
          else txt(g, '—', 112, y + 42, `400 28px ${F.mono}`, '#8a8d92');
        });
        if (s.note > 0) { g.save(); wipeClip(g, 0, 880, w, 170, s.note);
          txt(g, 'Quer que eu avise a cliente pelo WhatsApp?', 52, 920, `500 27px ${F.mono}`, BLUE);
          txt(g, '→ Avise.', 52, 970, `600 30px ${F.mono}`, BLUE); check(g, 220, 960, 20, BLUE, 3.4); txt(g, 'mb', w - 52, 970, `600 26px ${F.mono}`, BLUE, 'right'); g.restore(); }
        else txt(g, 'ver se já saiu...', 470, 990, `600 40px ${F.hand}`, GRAPH, 'left', .85);
      } };
  }

  // ——— 09 "Aguardando você" (a proposta da Ana) ———
  {
    const w = 900, h = 760, base = paperBase(w, h, 111, { tone: '#f8f8f5', fibre: 500, jag: .5 });
    D.card = { w, h, btn: [[60, 560, 370, 110], [470, 560, 370, 110]],
      draw(g, s) {
        g.drawImage(base, 0, 0);
        g.fillStyle = BLUE; g.beginPath(); g.roundRect(60, 56, 72, 72, 16); g.fill(); txt(g, 'mb', 96, 104, `700 34px ${F.sans}`, '#fff', 'center');
        txt(g, 'AGUARDANDO VOCÊ', 156, 88, `600 30px ${F.mono}`, BLUE);
        txt(g, 'nada importante sem o seu OK', 156, 122, `400 23px ${F.sans}`, '#55585e');
        g.font = `400 40px ${F.sans}`; wrap(g, 'A Ana pediu a proposta. Montei com a sua tabela: R$ 2.400 em 3 vezes. Envio?', w - 130).forEach((l, i) => txt(g, l, 62, 232 + i * 58, `400 40px ${F.sans}`, INK));
        const [a, b] = this.btn, c = s.conf;
        g.fillStyle = c > 0 ? '#1556c0' : BLUE; g.beginPath(); g.roundRect(...a, 14); g.fill();
        if (c > 0) { check(g, a[0] + 52, a[1] + 60, 30, '#fff', 5); txt(g, 'Confirmado', a[0] + a[2] / 2 + 26, a[1] + 70, `600 38px ${F.sans}`, '#fff', 'center'); }
        else txt(g, 'Confirmar', a[0] + a[2] / 2, a[1] + 70, `600 40px ${F.sans}`, '#fff', 'center');
        g.strokeStyle = 'rgba(27,29,33,.55)'; g.lineWidth = 3; g.beginPath(); g.roundRect(...b, 14); g.stroke();
        txt(g, 'Recusar', b[0] + b[2] / 2, b[1] + 70, `500 40px ${F.sans}`, INK, 'center', c > 0 ? .35 : 1);
        if (c > 0) txt(g, 'proposta enviada para a Ana · mb', 62, 718, `500 24px ${F.mono}`, BLUE, 'left', Math.min(1, c));
      } };
  }

  // ——— os agentes: discos de acetato azul com "mb" vazado ———
  {
    const w = 240, h = 240;
    D.disc = { w, h,
      draw(g) {
        g.clearRect(0, 0, w, h);
        g.fillStyle = 'rgba(31,111,235,0.9)'; g.beginPath(); g.arc(w / 2, h / 2, 112, 0, 7); g.fill();
        g.strokeStyle = 'rgba(12,50,120,0.95)'; g.lineWidth = 5; g.beginPath(); g.arc(w / 2, h / 2, 110, 0, 7); g.stroke();
        g.strokeStyle = 'rgba(200,225,255,0.9)'; g.lineWidth = 2; g.beginPath(); g.arc(w / 2, h / 2, 100, 0, 7); g.stroke();
        g.fillStyle = '#ffffff'; g.font = `700 92px ${F.sans}`; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillText('mb', w / 2, h / 2 + 30);
      } };
  }
  return D;
}
