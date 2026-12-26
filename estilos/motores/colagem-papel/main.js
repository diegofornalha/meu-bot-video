// meu-bot · motor "Colagem de papel" — o dia do dono é uma parede coberta de papel; na virada ele escreve UMA frase, a
// folha do dia é rasgada e a câmera mergulha para o outro lado, limpo, onde os agentes de papel azul trabalham.
// main.js: lê o roteiro e a tabela de tempos, monta o filme (filme.js) no palco (papel.js) e publica DUR, render, MARCAS, READY.
import { relogio } from './relogio.js';
import * as P from './papel.js';
import { monta, TEXTURAS } from './filme.js';

const clamp = P.clamp, cut = (s, n) => { s = String(s ?? '').trim(); return s.length > n ? s.slice(0, n - 1) + '…' : s; };
const RT = await fetch('./roteiro.json').then(r => r.ok ? r.json() : {}).catch(() => ({}));
const rt = RT.textos || {}, rn = RT.numeros || {};
const lista = (v, def, max) => def.map((d, i) => cut((Array.isArray(v) && typeof v[i] === 'string' && v[i].trim()) || d, max));
const int = (v, d, a, b) => Number.isFinite(+v) && v !== null && v !== '' ? Math.round(clamp(+v, a, b)) : d;
const TX = {
  ordem: cut(rt.ordem || 'Responda quem perguntar preço e horário. Se pedirem desconto, me chame.', 90),
  titulo: cut(rt.titulo || 'Seu dia', 10),
  mensagens: lista(rt.mensagens || rt.whatsapp, ['Qual o preço?', 'Tem horário hoje?', 'Oi, tudo bem?', 'Manda a proposta?', 'Abrem no sábado?', 'Cadê meu pedido?'], 18),
  emails: lista(rt.emails, ['Proposta até sexta', 'Boleto em aberto', 'Pedido 1042', 'Reunião amanhã 9h', 'Orçamento urgente'], 20),
  conta: cut(rt.conta || 'Conta de luz', 16),
  cliente: cut(rt.cliente || 'Oi! Vocês têm horário amanhã à tarde?', 44),
};
const NUM = { mensagens: int(rn.mensagens, 40, 2, 999), emails: int(rn.emails, 86, 2, 999), conta: int(rn.conta, 320, 1, 99999), espera: int(rn.espera, 47, 2, 99) };

// ——— linha do tempo: o filme é escrito no tempo-base (tempos.json); roteiro.tempos só entorta o relógio ———
const TP = await fetch('./tempos.json').then(r => r.json());
const BASE = TP.cenas, OPC = TP.opcionais;
const ON = Object.fromEntries(BASE.map(([k]) => [k, !(OPC.includes(k) && RT.cenas && RT.cenas[k] === false)]));
for (const k of OPC) if (OPC.filter(o => ON[o]).length < TP.minimoOpcionais) ON[k] = true;      // a dor fica com pelo menos uma cena (e o filme com ≥ 40 s)
const T = {}, D = {}; let acc = 0; for (const [k, d] of BASE) { T[k] = acc; D[k] = d; if (ON[k]) acc += d; }
const rel = relogio(BASE.filter(([k]) => ON[k]).map(([id, d]) => ({ id, d })), RT.tempos);

await Promise.all(['500 40px "Plex Mono"', '600 40px "Plex Mono"', '600 40px "Plex Serif"', '800 40px Archivo', '500 40px Archivo', '700 40px "Barlow Condensed"', '400 40px Limelight'].map(s => document.fonts.load(s)));
await Promise.all([P.carrega(TEXTURAS), P.carregaLetras()]);
monta({ T, D, ON, TX, NUM, DUR: acc });

window.DUR = rel.dur;
window.MARCAS = rel.marcas(Object.fromEntries(Object.entries(TP.marcas).filter(([, [c]]) => ON[c]).map(([k, [c, dt]]) => [k, T[c] + dt])));
window.render = t => P.desenha(+t || 0, rel.paraBase);
window.zonaSegura = () => P.zonaSegura(rel.dur, rel.paraBase);      // ferramenta de montagem (tools/zona.mjs)
window.render(0);
window.READY = true;
