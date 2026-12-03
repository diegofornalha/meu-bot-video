// meu-bot · motor "Crayon Picture Book": uma folha comprida de papel onde a história é desenhada a giz de cera enquanto a câmera
// passeia. Tudo guiado pelo roteiro.json (funciona sem ele). Expõe window.DUR, window.render(t) (função pura de t) e window.READY.
import { makeComp } from './gl.js';
import { layer, clear, setCam, CAM, BOIL, PEN, ORG, W, H } from './crayon.js';
import { group, clearGroup } from './rig.js';
import { CENAS, POSTO } from './cenas.js';
import { relogio } from './relogio.js';
import { K } from './elenco.js';
import { camViva } from './camera-viva.js';
import { clamp, lerp, hash } from './lib.js';

// ——— roteiro ———
const RT = await fetch('./roteiro.json').then(r => r.ok ? r.json() : {}).catch(() => ({}));
const corta = (s, n, d) => { s = (typeof s === 'string' && s.trim()) ? s.trim() : d; return [...s].length > n ? [...s].slice(0, n - 1).join('').trimEnd() + '…' : s; };
const lista = (a, d, n, max) => { const o = []; for (let i = 0; i < n; i++) o.push(corta(Array.isArray(a) ? a[i] : null, max, d[i])); return o; };
const num = (v, d, a, b) => Number.isFinite(+v) && v !== null && v !== '' ? clamp(Math.round(+v), a, b) : d;
const tx = RT.textos || {}, nm = RT.numeros || {}, el = RT.elenco || {};
const CORES = Object.keys(K), nomeCor = (v, d) => CORES.includes(v) ? v : d;
const gente = (e, d) => ({ pele: nomeCor(e?.pele, d.pele), camisa: nomeCor(e?.camisa, d.camisa), calca: nomeCor(e?.calca, d.calca), cabelo: nomeCor(e?.cabelo, d.cabelo), estilo: e?.estilo === 'longo' || e?.estilo === 'curto' ? e.estilo : d.estilo, oculos: e?.oculos ?? d.oculos });
const R = {
  textos: {
    ordem: corta(tx.ordem, 80, 'Responda quem perguntar preço e horário. Se pedirem desconto, me chame.'),
    whatsapp: lista(tx.whatsapp, ['Oi, tudo bem?', 'Qual o preço?', 'Tem horário hoje?', 'Vocês abrem sábado?', 'Alô? Tem alguém?', 'Faz desconto?'], 6, 26),
    emails: lista(tx.emails, ['Orçamento urgente', 'Nota fiscal pendente', 'Reunião amanhã cedo', 'Dúvida sobre o pedido'], 4, 24),
    conta: corta(tx.conta, 16, 'Conta de luz'), cliente: corta(tx.cliente, 22, 'Oi? Tem alguém aí?'), noite: corta(tx.noite, 22, 'Ainda atende hoje?'), tchau: corta(tx.tchau, 16, 'Até amanhã!'),
  },
  numeros: { mensagens: num(nm.mensagens, 40, 2, 999), emails: num(nm.emails, 87, 2, 999), conta: num(nm.conta, 320, 1, 99999), espera: num(nm.espera, 20, 2, 99) },
  placas: { negocio: corta(RT.placas?.negocio, 14, 'Meu negócio') },
  elenco: { voce: gente(el.voce, { pele: 'pessego', camisa: 'vermelho', calca: 'violeta', cabelo: 'marrom', estilo: 'curto', oculos: false }), ana: gente(el.ana, { pele: 'pessego', camisa: 'verde', calca: 'violeta', cabelo: 'laranja', estilo: 'longo', oculos: false }) },
};

// ——— linha do tempo: cenas opcionais da dor podem ser desligadas (ficam pelo menos 2, para o filme ter ≥ 40 s) ———
// tempo-base: as durações do tempos.json (o mix.py lê o mesmo arquivo). O filme inteiro é desenhado nele; roteiro.tempos só entorta o relógio.
const TP = await fetch('./tempos.json').then(r => r.json());
for (const c of CENAS) { const d = (TP.cenas.find(([k]) => k === c.id) || [])[1]; if (d > 0) c.dur = d; }
const off = new Set(CENAS.filter(c => c.opc && RT.cenas && RT.cenas[c.id] === false).map(c => c.id));
for (const c of CENAS) if (c.opc && CENAS.filter(x => x.opc && !off.has(x.id)).length < TP.minimoOpcionais) off.delete(c.id);
const SEQ = []; { let t = 0, x = 0, last = null;
  for (const c of CENAS) { if (off.has(c.id)) continue; const o = c.abaixo && last ? [last.org[0], 3000] : [x, 0]; const s = { ...c, t0: t, org: o }; SEQ.push(s); t += c.dur; if (!c.abaixo) x += c.largura || 1500; last = s; }
}
export const DUR = +SEQ.reduce((a, c) => a + c.dur, 0).toFixed(3);
const T = Object.fromEntries(SEQ.map(c => [c.id, c.t0]));

// ——— câmera viva: empurrão contínuo, deriva e inclinação (camera-viva.js) + reenquadramentos por cena + chicote entre cenas ———
const sm = x => { x = clamp(x); return x * x * x * (x * (x * 6 - 15) + 10); };
function camCena(c, t) {
  const lt = clamp(t - c.t0, 0, c.dur), q = c.calma;
  const b = camViva(t, { inicio: c.t0, dur: c.dur, push: q ? 0.97 : 1.05, pushGanho: q ? 0.06 : 0.09, deriva: q ? 14 : 20, roll: q ? 1.1 : 1.5, folga: -4000 });
  let j = 0; for (let i = 0; i < c.shots.length; i++) if (lt >= c.shots[i].at) j = i;
  const a = c.shots[Math.max(0, j - 1)], s = c.shots[j], u = j ? sm((lt - s.at) / 0.45) : 1;
  const z = lerp(a.z, s.z, u), fx = lerp(a.f[0], s.f[0], u), fy = lerp(a.f[1], s.f[1], u);
  return [c.org[0] + fx + (b.tx - 540), c.org[1] + fy + (b.ty - 960), b.S * z, b.roll * Math.PI / 180];
}
const WH0 = 0.22, WH1 = 0.28;
function camera(t) {
  let k = 0; for (let i = 0; i < SEQ.length; i++) if (t >= SEQ[i].t0) k = i;
  const c = SEQ[k], nx = SEQ[k + 1], pv = SEQ[k - 1];
  let cam = camCena(c, t), anc = c;
  if (pv && t < c.t0 + WH1) { const u = sm((t - (c.t0 - WH0)) / (WH0 + WH1)); const a = camCena(pv, t); cam = cam.map((v, i) => lerp(a[i], v, u)); cam[2] *= 1 - 0.1 * Math.sin(u * Math.PI); }
  else if (nx && t > nx.t0 - WH0) { const u = sm((t - (nx.t0 - WH0)) / (WH0 + WH1)); const b = camCena(nx, t); cam = cam.map((v, i) => lerp(v, b[i], u)); cam[2] *= 1 - 0.1 * Math.sin(u * Math.PI); if (u > 0.5) anc = nx; }
  if (pv && t < c.t0 + WH1 && sm((t - (c.t0 - WH0)) / (WH0 + WH1)) < 0.5) anc = pv;
  // âncora do papel: perto da câmera (precisão do ruído no shader), trocada só no meio de um movimento rápido
  let ax = anc.org[0], ay = anc.org[1];
  if (anc.id === 'trabalho') ax += POSTO(clamp(Math.floor((t - anc.t0 + 1.5 - 0.22) / 1.5), 0, 4));
  return { cam, anc: [ax, ay], cena: c };
}

// ——— camadas ———
const comp = makeComp(document.getElementById('gl'), W, H);
const G = { HID: group(), BG: { f: layer(), l: layer() }, PR: group(), WASH: layer(), CH: group(), DK: group(), FX: group(), UI: group() };
const GRUPOS = [G.HID, G.PR, G.CH, G.DK, G.FX, G.UI];
const PAPEL = [0.957, 0.937, 0.890], AGUADA = [0.40, 0.66, 0.95];   // papel #f4efe3; a única aquarela do filme: azul-céu

function frame(t) {
  t = clamp(t, 0, DUR - 1e-4);
  BOIL.step = Math.floor(t * 15 + 1e-6);
  const { cam, anc, cena } = camera(t);
  setCam(cam[0], cam[1], cam[2], cam[3]);
  BOIL.amp = cena.calma ? 0.55 : 1;
  GRUPOS.forEach(clearGroup); clear(G.BG.f); clear(G.BG.l); clear(G.WASH);
  const rad = Math.hypot(W, H) / 2 / cam[2] + 80;
  for (const c of SEQ) {
    const x0 = c.org[0] - 240, x1 = c.org[0] + (c.largura || 1500) - 180, y0 = c.org[1] - 100, y1 = c.org[1] + 2000;
    if (cam[0] + rad < x0 || cam[0] - rad > x1 || cam[1] + rad < y0 || cam[1] - rad > y1) continue;
    ORG.x = c.org[0]; ORG.y = c.org[1]; PEN.line = PEN.fill = 1;
    c.draw(t - c.t0, c.dur, R, G);
  }
  PEN.line = PEN.fill = 1;
  if (G.WASH.dirty) {   // o pincel contorna personagens, mesa e cartões (a aguada nunca pinta os personagens)
    const g = G.WASH.g; g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'destination-out'; g.globalAlpha = 1;
    for (const C of [G.CH, G.DK, G.FX, G.UI]) if (C.k.dirty) g.drawImage(C.k.c, 0, 0);
    g.restore();
  }
  comp.paperCam(cam[0] - anc[0], cam[1] - anc[1], cam[2], cam[3]);
  comp.begin(PAPEL);
  const go = { goff: [hash(BOIL.step) * 300, hash(BOIL.step + 7) * 300] };
  const grp = (C, o) => { if (C.k.dirty) comp.knock(C.k.c, PAPEL); if (C.f.dirty) comp.crayon(C.f.c, o); if (C.l.dirty) comp.crayon(C.l.c, o); };
  grp(G.HID); if (G.BG.f.dirty) comp.crayon(G.BG.f.c); if (G.BG.l.dirty) comp.crayon(G.BG.l.c); grp(G.PR);
  if (G.WASH.dirty) comp.wash(G.WASH.c, { color: AGUADA, resist: 0.95, edge: 1.3, gran: 0.5 });
  grp(G.CH, go); grp(G.DK); grp(G.FX, go); grp(G.UI);
  comp.finish({ vig: 0.24, emb: 0.5 });
}

await Promise.all(['400 40px "Patrick Hand"', '700 40px Mali'].map(f => document.fonts.load(f, 'meu-bot ãéç R$')));
const REL = relogio(SEQ.map(c => ({ id: c.id, d: c.dur })), RT.tempos);      // a mesma conta do mix.py (relogio.py)
window.DUR = REL.dur; window.T = T; window.SEQ = SEQ.map(c => ({ id: c.id, parte: c.parte, t0: c.t0, dur: c.dur }));
window.MARCAS = REL.marcas({ ...T, ...Object.fromEntries(Object.entries(TP.marcas || {}).filter(([, [k]]) => k in T).map(([n, [k, dt]]) => [n, T[k] + dt])) });
window.render = t => frame(REL.paraBase(t)); frame(0); window.READY = true;
