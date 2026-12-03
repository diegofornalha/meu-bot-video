// meu-bot · motor "Assembly-Line Diagram" — roteiro → linha do tempo → câmera → quadro. render(t) é função pura de t.
// A câmera é sempre uma elevação frontal: corre com a carga, desce pelos canos, empurra e recua no plano do desenho.
import { C, g, cv, W, H, SC, setCam, setPal, screenSpace, clamp, lerp, seg, ss, eio, mix } from './lib.js';
import { mundo, RM, G } from './mundo.js';
import { camViva } from './camera-viva.js';

const PADRAO = {
  cenas: { mensagens: true, emails: true, contas: true, espera: true },
  textos: {
    ordem: 'Responda quem perguntar preço e horário. Se pedirem desconto, me chame.',
    whatsapp: ['Qual o preço?', 'Tem horário hoje?', 'Abrem no sábado?', 'Faz desconto?', 'Ainda tem vaga?'],
    emails: ['Orçamento', 'Nota fiscal', 'Reunião amanhã', 'Proposta', 'Boleto em aberto'],
    conta: 'Conta de luz', cliente: 'Oi! Vocês têm horário amanhã à tarde?',
  },
  numeros: { mensagens: 40, emails: 128, conta: 320, espera: 12 },
  placas: { negocio: 'Seu negócio' }, paleta: 'vinho',
};
const FRASES = ['Responda quem perguntar preço e horário. Se pedirem desconto, me chame.', 'Paguei R$ 320 de luz hoje.', 'Anote que a Ana quer a proposta até sexta.',
  'Veja no site do fornecedor se o pedido 1042 já saiu.', 'Resuma os e-mails de hoje e me diga o que é urgente.', 'Faça do mesmo jeito da semana passada.'];

// Dois relógios. O motor inteiro (câmera, mundo, som) é escrito no tempo-base: as durações do tempos.json. A minutagem do roteiro
// (`roteiro.tempos[cena]`, em segundos) só entorta o relógio: cada cena ligada corre mais devagar ou mais depressa por igual, e
// paraBase/paraReal são a mesma conta do mix.py. Assim o que acontece na imagem e o som que o acompanha esticam juntos.
let RT, T, D, ON, ORD, SHOTS, DUR, REAL, DR, DURR, MARCAS0;
const cenaEm = (t, ini) => { let k = ORD[0]; for (const c of ORD) if (t >= ini[c]) k = c; return k; };
const paraBase = t => { const k = cenaEm(t, REAL); return T[k] + (t - REAL[k]) * D[k] / DR[k]; };
const paraReal = tb => { const k = cenaEm(tb, T); return REAL[k] + (tb - T[k]) * DR[k] / D[k]; };
const str = (v, d, n) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, n) : d);
const int = (v, d, a, b) => (Number.isFinite(+v) && v !== null && v !== '' ? clamp(Math.round(+v), a, b) : d);
const lista = (v, d, n, len) => { const a = Array.isArray(v) ? v.filter(s => typeof s === 'string' && s.trim()).map(s => s.trim().slice(0, len)) : []; return a.length ? [...a, ...d].slice(0, n) : d; };
function monta(rt, tp) {
  rt = rt || {}; const tx = rt.textos || {}, nu = rt.numeros || {}, P = PADRAO;
  RT = {
    cenas: { ...P.cenas, ...(rt.cenas || {}) },
    textos: { ordem: FRASES.includes(tx.ordem) ? tx.ordem : str(tx.ordem, P.textos.ordem, 80), whatsapp: lista(tx.whatsapp, P.textos.whatsapp, 5, 24), emails: lista(tx.emails, P.textos.emails, 5, 22),
      conta: str(tx.conta, P.textos.conta, 16), cliente: str(tx.cliente, P.textos.cliente, 48) },
    numeros: { mensagens: int(nu.mensagens, 40, 2, 999), emails: int(nu.emails, 128, 2, 999), conta: int(nu.conta, 320, 1, 99999), espera: int(nu.espera, 12, 2, 99) },
    placas: { negocio: str((rt.placas || {}).negocio, P.placas.negocio, 16) }, paleta: rt.paleta === 'ameixa' ? 'ameixa' : 'vinho',
  };
  setPal(RT.paleta);
  // cenas opcionais da dor: ficam pelo menos `minimoOpcionais`
  ON = {}; for (const [k] of tp.cenas) ON[k] = !(tp.opcionais.includes(k) && RT.cenas[k] === false);
  for (const k of tp.opcionais) if (tp.opcionais.filter(o => ON[o]).length < tp.minimoOpcionais) ON[k] = true;
  T = {}; D = {}; ORD = []; let acc = 0;
  for (const [k, d] of tp.cenas) { T[k] = acc; D[k] = ON[k] ? d : 0; if (ON[k]) { ORD.push(k); acc += d; } }
  DUR = acc;
  REAL = {}; DR = {}; acc = 0;
  for (const [k, d] of tp.cenas) { const v = Number((rt.tempos || {})[k]); REAL[k] = acc; DR[k] = Number.isFinite(v) && v > 0 ? v : d; if (ON[k]) acc += DR[k]; }
  DURR = acc; window.DUR = DURR;
  // instantes com nome (tempos.json: marcas = { nome: [cena, segundos dentro da cena, no tempo-base] }), em segundos reais: o mix.py publica os mesmos
  window.MARCAS = Object.fromEntries(Object.entries(tp.marcas || {}).filter(([, [c]]) => ON[c]).map(([n, [c, dt]]) => [n, paraReal(T[c] + dt)]));
  planos();
}

// ---------- os planos: [instante na cena, x, y, z do mundo no centro da zona segura, deriva em px de tela/s (x, y), ganho de zoom/s] ----------
const st = (r, cx, cy, zc) => { const q = RM[r]; return [[0, q.x + q.w / 2, q.y + q.h / 2 - 30, 940 / q.w, 30, -6, .02], [1.22, cx, cy, zc, -22, 8, .03]]; };
const PL = {
  abre: [[0, 356, -900, 1.2, 0, 300, 0], [1.1, 920, -235, .6, 0, 14, .012], [2.85, 356, -60, 1.3, 0, 150, .1]],
  mensagens: [[0, 356, 400, 1.5, 0, -18, .02], [1.6, 348, 362, 2.0, 12, 10, .02]],
  emails: [[0, 920, 400, 1.5, 0, -18, .02], [1.6, 912, 362, 2.0, 12, 10, .02]],
  contas: [[0, 1484, 400, 1.5, 0, -18, .02], [1.6, 1476, 362, 2.0, 12, 10, .02]],
  espera: [[0, 268, 1050, 1.7, 0, -10, .1], [.55, 272, 1036, 3.75, 0, 0, .03], [2.3, 268, 1026, 4.1, -6, 0, .02]],
  gargalo: [[0, 930, 1090, 1.75, -20, 0, .03], [1.25, 920, 1050, 1.04, 0, 18, .012], [2.45, 920, 900, .58, 0, 60, 0]],
  noite: [[0, 1200, 965, 2.9, 0, 0, .05], [1.35, 1010, 1130, 1.7, -20, 0, .03], [2.6, 920, 1075, 1.12, 0, 0, .02]],
  ordem: [[0, 950, 1170, 2.3, 0, -20, .03], [.6, 920, 985, 1.4, 0, 0, .025], [2.15, 925, 975, 1.62, 6, 0, .02], [3.3, 1210, 1080, 1.9, 120, 0, 0]],
  agentes: [[0, 1572, 1010, 1.95, 0, 20, .03], [1.15, 1580, 1180, 2.45, 16, 0, .03]],
  stW: st('C1', 690, 1750, 2.35), stF: st('C2', 1180, 1750, 2.2), stC: st('D1', 400, 2400, 2.3), stN: st('D2', 880, 2400, 2.3), stE: st('D3', 1470, 2390, 2.2),
  ok: [[0, 905, 1040, 1.2, 0, 10, .012], [1.75, 1100, 1140, 1.85, 16, 0, .03], [3.2, 900, 1050, 1.24, 8, 0, .015]],
  alivio: [[0, 1985, 2585, 1.9, 60, 0, 0], [1.55, 920, 1215, .405, 0, 0, .006, .7], [3.0, 940, 1235, .43, 6, 0, .006, .5]],
  fim: [[0, 2600, 2025, .96, 0, 0, .008, .75], [2.6, 2600, 2022, 1.0, 0, 0, .004, .6]],
};
function planos() {
  SHOTS = [];
  for (const k of ORD) for (const p of PL[k]) SHOTS.push({ t: T[k] + p[0], x: p[1], y: p[2], z: p[3], vx: p[4] / p[3], vy: p[5] / p[3], vz: p[6], tr: p[7] || .46 });
}
const pos = (s, t) => { const u = t - s.t; return { x: s.x + s.vx * u, y: s.y + s.vy * u, z: s.z * (1 + s.vz * u) }; };
function camera(t) {
  let i = 0; while (i + 1 < SHOTS.length && SHOTS[i + 1].t <= t) i++;
  const s = SHOTS[i]; let c = pos(s, t);
  if (i > 0 && t - s.t < s.tr) { const p = pos(SHOTS[i - 1], t), k = eio((t - s.t) / s.tr); c = { x: lerp(p.x, c.x, k), y: lerp(p.y, c.y, k), z: Math.exp(lerp(Math.log(p.z), Math.log(c.z), k)) }; }
  const v = camViva(t, { passo: 99, push: 1, pushGanho: 0, deriva: 7, roll: .4, folga: 0, dur: DUR });   // a parte "viva": respiração, deriva e inclinação mínima
  return { x: c.x + (v.tx - 540) / c.z, y: c.y + (v.ty - 960) / c.z, z: c.z * v.S, r: v.roll };
}

// ---------- o estado do mundo no instante t ----------
function estado(t) {
  const S = { t, T, RT, on: k => ON[k], l: k => t - T[k], in: k => ON[k] && t >= T[k] && t < T[k] + D[k] };
  let cena = ORD[0]; for (const k of ORD) if (t >= T[k]) cena = k; S.cena = cena;
  S.vir = t >= T.ordem; S.stT = ['stW', 'stF', 'stC', 'stN', 'stE'].map(k => T[k]); S.stOn = S.stT.map(a => ss(seg(t, a, a + .3)));
  S.cenOn = ss(seg(t, T.agentes - .25, T.agentes + .1));
  S.dia = t < T.ordem ? 1 - .8 * ss(seg(t, T.noite + .5, T.noite + 2.1)) : lerp(.2, 1, ss(seg(t, T.ordem, T.ordem + .3)));
  S.dusk = ss(seg(t, T.alivio + 2.2, T.alivio + 2.7));
  const hora = t < T.noite ? lerp(9, 18, seg(t, 0, T.noite)) : t < T.ordem ? lerp(18, 22, eio(seg(t, T.noite + .1, T.noite + 2.0))) : lerp(8, 18, seg(t, T.ordem, T.alivio + .5));
  S.hora = hora; const q = Math.floor(hora * 6) / 6, hh = Math.floor(q + 1e-6), mm = Math.round((q - hh) * 60); S.hhmm = String(hh).padStart(2, '0') + ':' + String(mm).padStart(2, '0');
  // monte de cada caixa de entrada e o número da fila: sobe na dor, esvazia quando a estação liga
  const N = [RT.numeros.mensagens, RT.numeros.emails, RT.numeros.conta], keys = ['mensagens', 'emails', 'contas'], est = [0, 4, 1];
  S.fill = []; S.fila = [];
  keys.forEach((k, j) => {
    const a = ON[k] ? T[k] : 0, b = ON[k] ? T[k] + 2.8 : T.gargalo, sai = S.stT[est[j]], up = ss(seg(t, a, b)), dn = seg(t, sai + .3, sai + 2.0);
    S.fill[j] = lerp(.22, 1, up) * (1 - ss(dn)) + (t > sai ? .06 : 0);
    S.fila[j] = j == 2 ? Math.round(lerp(1, 7, up) * (1 - dn)) : Math.round(lerp(3, N[j], up) * (1 - dn) + (t < T.ordem ? Math.max(0, t - b) * 1.5 : 0) * (1 - dn));
  });
  S.jam = lerp(.25, 1, ss(seg(t, 0, T.gargalo + 1.5))) * (1 - ss(seg(t, T.agentes, T.agentes + 1.6)));
  S.pressao = lerp(.3, .97, ss(seg(t, 0, T.gargalo + 2))) * (1 - .8 * ss(seg(t, T.agentes, T.stW + 1)));
  S.dono = ['mensagens', 'emails', 'contas'].includes(cena) ? cena : cena == 'ok' ? 'ok' : t >= T.alivio ? 'rua' : 'mesa';
  S.porta = ss(seg(t, T.alivio + .1, T.alivio + .45));
  return S;
}

function frame(t) {
  t = clamp(t, 0, DUR - 1e-4);
  const S = estado(t), c = camera(t);
  screenSpace(); g.globalAlpha = 1; g.fillStyle = mix(C.paper, C.ground, S.dusk * .26); g.fillRect(0, 0, W, H);
  setCam(c); mundo(S); screenSpace();
}
window.render = t => frame(paraBase(clamp(+t || 0, 0, DURR - 1e-4)));

async function inicia() {
  let rt = null;
  try { const r = await fetch('./roteiro.json', { cache: 'no-store' }); if (r.ok) rt = await r.json(); } catch (e) { /* sem roteiro: padrões */ }
  const tp = await (await fetch('./tempos.json', { cache: 'no-store' })).json();   // a tabela única de tempos: a mesma que o mix.py lê
  try { monta(rt, tp); } catch (e) { console.error(e); monta(null, tp); }
  try { await Promise.all(['900 40px BSD', '800 40px BSD', '700 40px ARC', '600 40px ARC', '800 40px ARC'].map(f => document.fonts.load(f, 'meu-bot áéçãõ R$'))); await document.fonts.ready; } catch (e) { /* segue com a fonte que houver */ }
  frame(0); window.READY = true;
  if (new URLSearchParams(location.search).has('play')) { const t0 = performance.now(); const loop = () => { window.render(((performance.now() - t0) / 1000) % DURR); requestAnimationFrame(loop); }; loop(); }
}
inicia();
