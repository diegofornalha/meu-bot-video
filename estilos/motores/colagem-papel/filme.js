// filme.js — o filme do meu-bot em colagem de papel (o roteiro visual do motor; o palco é o papel.js).
// UMA ideia visual: a parede é o dia do dono, coberta de papel. Ele (de costas, olhando a parede) apanha de mensagens,
// e-mails, contas e do relógio; na virada cola a ordem numa tira, a folha do dia é rasgada e a câmera mergulha pelo
// buraco para o outro lado, limpo, onde os agentes de papel azul trabalham. No fim a parede do começo volta arrumada.
// Painéis lado a lado na parede (um a cada PX unidades); a câmera troca de painel num giro rápido. Tempos no tempo-base.
import * as P from './papel.js';
const { THREE, peca, letras, contador, membro, parede, plano, tranco, folhaImpressa, painelGrupo, novoAtor, clamp, lerp, seg, suave, sai3, acaso, GRAU, INF, PXU, JEITOS_SEM_VERMELHO: SEMV } = P;

export const TEXTURAS = ['lua.png', 'fibra.png', 'liso-creme.jpg', 'liso-preto.jpg', 'liso-vermelho.jpg', 'liso-azul.jpg', 'liso-jornal.jpg', 'letras.png',
  'creme-a.png', 'creme-b.png', 'creme-c.png', 'vermelho-a.png', 'vermelho-b.png', 'vermelho-c.png', 'preto-a.png', 'fita.png', 'seta.png', 'raio.png', 'anel.png',
  'relogio.png', 'ponteiro.png', 'ponteiro-h.png', 'ponteiro-m.png', 'dono-corpo.png', 'dono-braco.png', 'dono-mao.png', 'dono-dedo.png',
  'agente-corpo.png', 'agente-braco.png', 'agente-perna.png', 'icone-mb.png', 'jornal-a.png', 'jornal-b.png',
  'foto-maquina.png', 'foto-telefone.png', 'foto-escritorio.png', 'foto-arquivos.png', 'foto-relogio.png', 'foto-caixa.png', 'folha.png', 'folha-e.png', 'folha-d.png'];

const PX = 13, ZT = -22, SX = 9;                                     // distância entre painéis; z da parede de trás; distância entre os postos
const CREME = '#ece4d2', TINTA = '#1a1716', CINZA = '#4a4440';
const MONO = (px, peso = 500) => `${peso} ${px}px "Plex Mono"`, GROT = (px, peso = 800) => `${peso} ${px}px Archivo`, COND = px => `700 ${px}px "Barlow Condensed"`, SERIFA = px => `600 ${px}px "Plex Serif"`;
const CARTAO = JSON.parse('{"marca":"meu-bot-video","endereco":"agentesgrok.com/meu-bot-video","requisito":"Para Mac com chip Apple (M1 ou mais novo)"}');   // os textos de estilos/lib/cartao-final.json
const reais = n => 'R$ ' + Math.round(n).toLocaleString('pt-BR');

// ——— tinta no papel (canvas) ———
const medidor = document.createElement('canvas').getContext('2d');
const largTexto = (t, f) => { medidor.font = f; return medidor.measureText(t).width; };
function quebra(texto, f, larg) { const ls = []; let l = ''; for (const p of String(texto).split(/\s+/)) { const c = l ? l + ' ' + p : p; if (l && largTexto(c, f) > larg) { ls.push(l); l = p; } else l = c; } if (l) ls.push(l); return ls; }
function escreve(g, texto, x, y, o = {}) {                           // devolve o y depois da última linha
  const f = o.f || MONO(40), ls = o.larg ? quebra(texto, f, o.larg) : [String(texto)], e = o.entre || parseInt(f.match(/(\d+)px/)[1]) * 1.3;
  g.font = f; g.fillStyle = o.cor || TINTA; g.textAlign = o.alinh || 'left'; g.textBaseline = 'alphabetic';
  ls.forEach((l, i) => g.fillText(l, x, y + i * e)); return y + ls.length * e;
}
const cantos = c => (w, h) => [[c, 3], [w - c, 3], [w - 3, c], [w - 3, h - c], [w - c, h - 3], [c, h - 3], [3, h - c], [3, c]];   // cartão de cantos cortados
/** balão de mensagem de papel: devolve { t, w, h } (unidades). cauda 'e' ou 'd' */
function balao(nome, texto, o = {}) {
  const fs = o.fs || 42, f = MONO(fs, 600), pad = 30, ls = quebra(texto, f, (o.larg || 2.6) * PXU - 2 * pad);
  const wpx = Math.max(...ls.map(l => largTexto(l, f))) + 2 * pad + 8, hpx = ls.length * fs * 1.3 + 2 * pad - 8, cau = 40, c = 22, e = o.cauda !== 'd';
  const forma = (w, h) => { const b = h - cau; return e ? [[c, 3], [w - c, 3], [w - 3, c], [w - 3, b - c], [w - c, b], [100, b], [34, h - 3], [44, b], [c, b], [3, b - c], [3, c]]
    : [[c, 3], [w - c, 3], [w - 3, c], [w - 3, b - c], [w - c, b], [w - 44, b], [w - 34, h - 3], [w - 100, b], [c, b], [3, b - c], [3, c]]; };
  const t = folhaImpressa(nome, wpx / PXU, (hpx + cau) / PXU, (g, w, h) => { ls.forEach((l, i) => escreve(g, l, pad + 4, pad + fs * .82 + i * fs * 1.3, { f, cor: o.cor || TINTA })); }, { forma, papel: o.papel || 'creme', torto: .012 });
  return { t, w: wpx / PXU, h: (hpx + cau) / PXU };
}
/** tira de papel com uma linha de texto (preto no creme ou creme no preto/vermelho) */
function tira(nome, texto, o = {}) {
  const fs = o.fs || 44, f = o.f || MONO(fs, 600), pad = o.pad ?? 22, wpx = largTexto(texto, f) + 2 * pad, hpx = fs * 1.55;
  const t = folhaImpressa(nome, wpx / PXU, hpx / PXU, (g, w, h) => escreve(g, texto, w / 2, h / 2 + fs * .34, { f, cor: o.cor || TINTA, alinh: 'center' }), { papel: o.papel || 'creme', torto: .014 });
  return { t, w: wpx / PXU, h: hpx / PXU };
}
function envelope(nome, assunto) {
  const t = folhaImpressa(nome, 2.3, 1.5, (g, w, h) => {
    g.strokeStyle = 'rgba(26,23,22,.55)'; g.lineWidth = 5; g.lineJoin = 'round'; g.beginPath(); g.moveTo(8, 10); g.lineTo(w / 2, h * .56); g.lineTo(w - 8, 10); g.stroke();
    g.lineWidth = 3; g.strokeStyle = 'rgba(26,23,22,.25)'; g.beginPath(); g.moveTo(8, h - 8); g.lineTo(w * .36, h * .44); g.moveTo(w - 8, h - 8); g.lineTo(w * .64, h * .44); g.stroke();
    g.fillStyle = TINTA; g.fillRect(w * .1, h * .66, w * .8, h * .2); escreve(g, assunto, w / 2, h * .66 + h * .2 * .68, { f: MONO(33, 600), cor: CREME, alinh: 'center' });
  }, { torto: .012 });
  return t;
}

// ——— o dono: de costas, olhando a parede (busto recortado em retícula, braços articulados) ———
const POSES = { baixo: [-8, -3], cabeca: [-165, 80], alto: [-166, -172], nuca: [-126, 90], meio: [-22, -170] };
/** chaves([[t, 'pose'], ...]) → s ⇒ [braço, antebraço] (graus; 0 = para baixo, negativo = para fora) */
const chaves = (ks, d = .3) => s => { let i = 0; while (i + 1 < ks.length && ks[i + 1][0] <= s) i++; const a = POSES[ks[Math.max(0, i - 1)][1]], b = POSES[ks[i][1]], k = i ? suave(seg(s, ks[i][0], ks[i][0] + d)) : 1; return [lerp(a[0], b[0], k), lerp(a[1], b[1], k)]; };
function dono(pai, o) {
  const H = o.h || 4.5, k = H / 1474, W = 999 * k, g = new THREE.Group(); pai.add(g);
  membro(g, 'dono-corpo', { h: H, junta: [.5, .5], z: 0, curva: .012 });
  const braco = lado => { const b = membro(g, 'dono-braco', { h: 515 * k, junta: [.5, .93], x: lado * W * .375, y: H * .2, z: .07, semente: 3 + lado }); b.scale.x = -lado;
    const m = membro(b, 'dono-mao', { h: 609 * k, junta: [.5, .95], y: -515 * k * .84, z: .05, semente: 5 + lado }); return [b, m]; };
  const [bE, mE] = braco(-1), [bD, mD] = braco(1), em = o.em ?? -INF, sai = o.sai ?? INF;
  novoAtor({ pai, atualiza(q, pb) {
    const s = P.pose(q, 0, pb), vis = s >= em && s < sai; g.visible = vis; if (!vis) return;
    const p = o.pose ? o.pose(s) : {}, e = p.e || POSES.baixo, d = p.d || e, sobe = sai3(seg(s, em, em + .4)), desce = seg(s, sai - .45, sai) ** 2;
    g.position.set(o.x + (p.dx || 0), o.y + (p.dy || 0) - (1 - sobe) * 5 - desce * 6, o.z ?? 1.2); g.rotation.z = (p.r || 0) * GRAU;
    bE.rotation.z = e[0] * GRAU; mE.rotation.z = (e[1] - e[0]) * GRAU; bD.rotation.z = -d[0] * GRAU; mD.rotation.z = -(d[1] - d[0]) * GRAU;
  } });
  return g;
}
// ——— o agente do meu-bot: boneco de papel azul com "mb" (corpo, dois braços, duas pernas) ———
function agente(pai, o) {
  const h = o.h || 1.9, k = h / 880, g = new THREE.Group(), tronco = new THREE.Group(); pai.add(g); g.add(tronco); tronco.position.y = 190 * k;
  membro(tronco, 'agente-corpo', { h: 696 * k, junta: [.5, .02], z: .04, curva: .02 });
  const perna = lado => { const p = membro(g, 'agente-perna', { h: 270 * k, junta: [.42, .92], x: lado * 72 * k, y: 215 * k, z: 0 }); p.scale.x = lado; return p; };
  const braco = lado => { const b = membro(tronco, 'agente-braco', { h: 299 * k, junta: [.5, .9], x: lado * 150 * k, y: 300 * k, z: .08 }); b.scale.x = lado; return b; };
  const pE = perna(-1), pD = perna(1), bE = braco(-1), bD = braco(1), em = o.em ?? -INF, sai = o.sai ?? INF, f0 = (o.x || 0) * 1.7 + (o.y || 0), fase = Math.round(acaso(f0) * 1.2) % 2;
  novoAtor({ pai, atualiza(q, pb) {
    const s = P.pose(q, fase, pb), vis = s >= em && s < sai + .5; g.visible = vis; if (!vis) return;
    const v = o.vida ? o.vida(s) || {} : {}, u = s - em, ent = sai3(seg(s, em, em + .3)), fora = seg(s, sai, sai + .5);
    const pulo = (v.pulo ?? Math.abs(Math.sin(s * 5.2 + f0))) * .09 * h;
    g.position.set((o.x || 0) + (v.dx || 0) + fora * fora * 9 * (o.foge ?? 1), (o.y || 0) + (v.dy || 0) + pulo - (o.ent === 'baixo' ? (1 - ent) * h * 1.1 : 0), o.z ?? .5);
    g.rotation.x = o.ent === 'baixo' ? 0 : -(1 - ent) * 1.45;                             // arma-se como livro que abre
    g.rotation.z = fora * -.3; tronco.rotation.z = ((v.r ?? 5 * Math.sin(s * 3.1 + f0)) + .16 * 57 * Math.exp(-6 * u) * Math.sin(17 * u)) * GRAU;
    const and = fora > 0 || v.anda ? Math.sin(s * 14) * 32 : 0;
    bE.rotation.z = (v.bE ?? -18 + 16 * Math.sin(s * 4.3 + f0)) * GRAU; bD.rotation.z = (v.bD ?? 18 + 16 * Math.sin(s * 4.3 + f0 + 2)) * GRAU;
    pE.rotation.z = (and - 4) * GRAU; pD.rotation.z = (-and + 4) * GRAU;
  } });
  return g;
}

export function monta({ T, D, ON, TX, NUM, DUR }) {
  const F = new THREE.Group(), B = new THREE.Group(); P.cena.add(F, B); P.OPC.frente = F; P.OPC.tras = B; P.OPC.zTras = ZT;
  const dores = ['mensagens', 'emails', 'papeis', 'espera'].filter(k => ON[k]);
  const X = { abre: 0, fim: -PX }; dores.forEach((k, i) => { X[k] = (i + 1) * PX; }); X.ordem = (dores.length + 1) * PX;
  const fimDe = k => T[k] + D[k], jan = (k, a = .7, b = .7) => [T[k] - a, fimDe(k) + b];
  const HX = X.ordem - .3, HY = -1.1;                                 // centro do buraco (mundo): por onde a câmera mergulha
  B.position.set(HX, HY, ZT);

  // ——— paredes ———
  const esq = -PX - 12, dir = X.ordem + 12;
  parede(F, 0x1b1817, (esq + X.ordem - 5) / 2, 0, 0, X.ordem - 5 - esq, 18);
  parede(F, 0x1b1817, (X.ordem + 5 + dir) / 2, 0, 0, dir - X.ordem - 5, 18);
  const buraco = [...Array(46)].map((_, i) => { const a = i / 46 * 2 * Math.PI, r = 1 + .13 * (acaso(i * 3.3) - .5) + .07 * Math.sin(a * 5 + 1); return [-.3 + 1.52 * r * Math.cos(a), HY + 1.95 * r * Math.sin(a)]; });
  parede(F, 0x1b1817, X.ordem, 0, 0, 10, 18, buraco);
  parede(B, 'liso-creme', 34, 0, 0, 110, 20);

  // ——— o que enche as bordas de um painel: jornal e fotos em retícula dos lados, papel liso nos cantos ———
  const RET = ['foto-telefone', 'jornal-a', 'foto-maquina', 'foto-escritorio', 'jornal-b', 'foto-relogio', 'foto-caixa', 'foto-arquivos'];
  function bordas(p, n, o = {}) {
    const f = i => RET[(n * 3 + i) % RET.length], reto = o.reto ? 0 : 1, v = o.semVermelho ? ['preto-a', 'creme-b'] : ['vermelho-a', 'vermelho-b'];
    const larg = (nome, h) => nome === 'foto-telefone' ? { h: h * 1.05 } : nome === 'foto-arquivos' ? { w: h * 1.25 } : { h };
    peca(p, f(0), { ...larg(f(0), 3.3), x: -3.05, y: 1.9, z: .03, r: -.05 * reto });
    peca(p, f(1), { ...larg(f(1), 3.0), x: 3.25, y: -1.1, z: .035, r: .06 * reto });
    peca(p, f(2), { ...larg(f(2), 2.5), x: -2.2, y: -4.45, z: .05, r: .05 * reto });
    peca(p, f(3), { ...larg(f(3), 2.4), x: 3.0, y: 2.7, z: .045, r: -.04 * reto });
    peca(p, v[0], { w: 3.1, x: -2.2, y: 4.55, z: .1, r: -.08 * reto });
    peca(p, 'creme-a', { w: 2.9, x: 2.1, y: 4.7, z: .12, r: .06 * reto });
    peca(p, v[1], { w: 2.3, x: 2.7, y: -4.2, z: .1, r: .1 * reto });
    peca(p, 'creme-c', { w: 2.3, x: -3.3, y: -1.7, z: .08, r: -.07 * reto });
    // dois papéis perto da lente, fora de foco (dão profundidade e riscam o quadro no giro)
    peca(p, o.semVermelho ? 'creme-b' : 'vermelho-c', { w: .95, x: -1.22, y: 2.02, z: 8.4, r: .4, sombra: false, balanco: 1.2 });
    peca(p, 'creme-c', { w: 1.0, x: 1.3, y: -2.05, z: 8.0, r: -.3, sombra: false, balanco: 1.2 });
  }
  // papéis no caminho entre dois painéis
  const caminho = (pai, x, n, semVermelho) => { peca(pai, semVermelho ? 'creme-a' : (n % 2 ? 'vermelho-b' : 'creme-b'), { w: 3, x: x - 1.2, y: 2.4, z: .06, r: .2 }); { const f = RET[(n + 3) % RET.length]; peca(pai, f, { ...(f === 'foto-arquivos' ? { w: 3.3 } : { h: 3.2 }), x: x + 1.4, y: -2.2, z: .05, r: -.1 }); } peca(pai, 'creme-c', { w: 2.6, x: x + .2, y: -4.6, z: .08, r: .15 }); };

  // ——— poses do dono na dor: leva as mãos à cabeça quando a coisa aperta ———
  const donoNaDor = (p, a, d, ks) => dono(p, { x: -.35, y: -3.85, h: 4.5, z: 1.5, em: a + .1, sai: a + d + .3,
    pose: s => { const e = chaves(ks.map(([t, n]) => [a + t, n]))(s), aperto = clamp((s - a) / d); return { e: [e[0] + 5 * Math.sin(s * 6.1), e[1] + 7 * Math.sin(s * 7.7 + 1)], d: [e[0] * .96 + 5 * Math.sin(s * 5.3 + 2), e[1] + 7 * Math.sin(s * 6.9)], r: 2.2 * Math.sin(s * 4.6) * (.5 + aperto), dx: .08 * Math.sin(s * 6.3) * (.3 + aperto), dy: .07 * Math.sin(s * 8.1) }; } });

  // ==================================================== ABRE — a parede do dia
  { const a = T.abre, p = painelGrupo(F, X.abre, 0, 0, [-1, fimDe('abre') + .7]); bordas(p, 0);
    caminho(F, PX / 2, 0);
    letras(p, TX.titulo, { h: .74, x: -.3, y: 2.74, z: .5, em: a + .15, passo: .09, maxL: 4.4, semente: 4 });
    peca(p, 'creme-b', { w: 3.4, x: -.2, y: .35, z: .14, r: .03, em: a + .05, ent: 'cima', dEnt: .34 });
    peca(p, 'jornal-b', { h: 6.4, x: 1.1, y: .3, z: .1, r: -.05, em: a + 1.75, ent: 'dir', dEnt: .34 });
    peca(p, 'relogio', { h: 2.3, x: -.35, y: .7, z: .3, em: a + .55, pino: [.5, .5], balanco: .8 });
    const giraPonteiro = (vel, f0) => (pp, s) => { pp.r = -(s - a) * vel + f0; };
    peca(p, 'ponteiro-h', { h: .62, x: -.35, y: .7, z: .36, pino: [.5, .04], noPino: true, em: a + .7, ent: 'nada', quieta: true, vida: giraPonteiro(.9, 2.4) });
    peca(p, 'ponteiro', { h: .9, x: -.35, y: .7, z: .4, pino: [.5, .03], noPino: true, em: a + .7, ent: 'nada', quieta: true, vida: giraPonteiro(10.5, 0) });
    peca(p, 'foto-telefone', { h: 2.1, x: -2.0, y: .2, z: .45, r: -.12, em: a + 1.0 });
    peca(p, 'foto-maquina', { w: 2.0, x: 1.35, y: -.55, z: .5, r: .1, em: a + 1.3 });
    peca(p, 'raio', { h: 1.25, x: 1.35, y: 1.7, z: .6, r: -.2, em: a + 1.7 });
    peca(p, 'anel', { w: 2.9, x: -.35, y: .7, z: .65, r: .1, em: a + 2.5, pino: [.5, .5], balanco: 1.6 });
    peca(p, 'seta', { h: 1.2, x: -2.05, y: 2.0, z: .7, r: Math.PI + .25, em: a + 3.0 });
    donoNaDor(p, a + 1.5, D.abre - 1.5, [[0, 'baixo'], [1.3, 'meio'], [2.0, 'cabeca']]);
    for (const t of [.55, 1.0, 1.3, 2.5]) tranco(a + t, .8);
    plano(a - 1, a + 2.2, { x: -.15, y: .6, h: 11.8 }, { x: .05, y: .4, h: 10.0 });
    plano(a + 2.2, fimDe('abre'), { x: -.1, y: .3, h: 9.3, r: -1 }, { x: .05, y: .2, h: 8.8, r: .6 }, .34);
  }

  // ==================================================== MENSAGENS — balões chovendo, contador
  if (ON.mensagens) { const a = T.mensagens, d = D.mensagens, p = painelGrupo(F, X.mensagens, 0, 0, jan('mensagens')); bordas(p, 1); caminho(F, X.mensagens + PX / 2, 1);
    const casas = String(NUM.mensagens).length, lc = casas * .9 * .62, lp = P.larguraLetras('MENSAGENS', .4), x0 = -.3 - (lc + .25 + lp) / 2;
    contador(p, s => 1 + (NUM.mensagens - 1) * suave(seg(s, a + .5, a + d - .7)), { casas, h: .9, x: x0 + lc / 2, y: 2.95, z: .55, em: a + .4, semente: 21 });
    letras(p, 'MENSAGENS', { h: .4, x: x0 + lc + .25 + lp / 2, y: 2.9, z: .5, em: a + .3, passo: .04, semente: 9 });
    peca(p, 'vermelho-a', { w: 3.6, x: -.2, y: .6, z: .12, r: -.04, em: a + .1, ent: 'cima', dEnt: .3 });
    peca(p, 'jornal-a', { h: 7.0, x: -1.1, y: .2, z: .1, r: .07, em: a + 1.9, ent: 'esq', dEnt: .34 });
    const pos = [[-1.25, 1.9], [.3, 1.35], [-.95, .65], [.4, .1], [-1.2, -.5], [.25, 1.95], [-.1, .45], [-.5, -.9], [.45, .8], [-1.1, 1.2], [.35, -.6], [-.4, 1.55]];
    pos.forEach(([x, y], i) => { const b = balao('msg' + i, TX.mensagens[i % TX.mensagens.length], { cauda: i % 2 ? 'd' : 'e', papel: i % 3 === 2 ? 'jornal' : 'creme', larg: 2.15, fs: 38 });
      peca(p, b.t, { w: b.w, x, y, z: .25 + i * .05, r: (acaso(i * 7.7) - .5) * .34, em: a + .45 + i * (d - 1.3) / pos.length, dEnt: .2 }); if (i % 2 === 0) tranco(a + .45 + i * (d - 1.3) / pos.length + .2, .7); });
    peca(p, 'raio', { h: 1.1, x: 1.9, y: 1.7, z: .95, r: .15, em: a + 1.6 });
    peca(p, 'seta', { h: 1.15, x: -2.2, y: 1.9, z: .95, r: Math.PI - .3, em: a + d - 1.2 });
    donoNaDor(p, a, d, [[0, 'baixo'], [1.1, 'meio'], [2.3, 'cabeca']]);
    plano(a, a + d * .5, { x: X.mensagens - .1, y: .55, h: 11.4 }, { x: X.mensagens, y: .4, h: 10.1 }, .46);
    plano(a + d * .5, a + d, { x: X.mensagens - .1, y: .5, h: 9.3, r: -1.2 }, { x: X.mensagens + .05, y: .4, h: 8.8, r: .5 }, .32);
  }

  // ==================================================== E-MAILS — envelopes empilhando
  if (ON.emails) { const a = T.emails, d = D.emails, p = painelGrupo(F, X.emails, 0, 0, jan('emails')); bordas(p, 2); caminho(F, X.emails + PX / 2, 2);
    const casas = String(NUM.emails).length, lc = casas * .9 * .62, lp = P.larguraLetras('E-MAILS', .46), x0 = -.3 - (lc + .25 + lp) / 2;
    contador(p, s => 1 + (NUM.emails - 1) * suave(seg(s, a + .5, a + d - .7)), { casas, h: .9, x: x0 + lc / 2, y: 2.95, z: .55, em: a + .4, semente: 33 });
    letras(p, 'E-MAILS', { h: .46, x: x0 + lc + .25 + lp / 2, y: 2.9, z: .5, em: a + .3, passo: .04, semente: 12 });
    peca(p, 'creme-a', { w: 3.9, x: -.25, y: .5, z: .12, r: .05, em: a + .1, ent: 'cima', dEnt: .3 });
    peca(p, 'vermelho-a', { w: 5.6, x: .3, y: -.3, z: .1, r: -.06, em: a + .2, ent: 'dir', dEnt: .3 });
    peca(p, 'jornal-b', { h: 6.6, x: .9, y: .5, z: .09, r: -.08, em: a + 1.7, ent: 'dir', dEnt: .34 });
    const n = 9;
    for (let i = 0; i < n; i++) { const t = envelope('env' + i, TX.emails[i % TX.emails.length]), y = -.55 + i * .3, lado = i % 2 ? 1 : -1;
      peca(p, t, { w: 2.3, x: -.3 + lado * (.35 + .25 * acaso(i * 3.1)), y, z: .25 + i * .06, r: lado * .09 + (acaso(i * 5.3) - .5) * .12, em: a + .45 + i * (d - 1.4) / n, ent: lado > 0 ? 'dir' : 'esq', dEnt: .24 }); if (i % 2) tranco(a + .45 + i * (d - 1.4) / n + .22, .6); }
    peca(p, 'seta', { h: 1.2, x: 1.85, y: 1.3, z: .95, r: Math.PI * .5 + .2, em: a + 1.5 });
    peca(p, 'anel', { w: 1.9, x: x0 + lc / 2, y: 2.95, z: .9, r: -.05, em: a + d - 1.2, pino: [.5, .5], balanco: 2 });
    donoNaDor(p, a, d, [[0, 'baixo'], [.9, 'meio'], [2.0, 'cabeca']]);
    plano(a, a + d * .5, { x: X.emails - .1, y: .55, h: 11.4 }, { x: X.emails, y: .4, h: 10.1 }, .46);
    plano(a + d * .5, a + d, { x: X.emails - .1, y: .5, h: 9.3, r: 1.2 }, { x: X.emails + .05, y: .4, h: 8.8, r: -.5 }, .32);
  }

  // ==================================================== PAPÉIS — a conta que vence hoje
  if (ON.papeis) { const a = T.papeis, d = D.papeis, p = painelGrupo(F, X.papeis, 0, 0, jan('papeis')); bordas(p, 3); caminho(F, X.papeis + PX / 2, 3);
    letras(p, 'CONTAS', { h: .6, x: -.3, y: 3.0, z: .5, em: a + .3, passo: .06, semente: 15 });
    ['creme-b', 'jornal-b', 'creme-c', 'creme-a', 'jornal-a'].forEach((n, i) => peca(p, n, { h: 2.6 + (i % 2) * .5, x: -.3 + (acaso(i * 4.1) - .5) * 1.9, y: .7 + (acaso(i * 6.3) - .5) * 1.1, z: .12 + i * .05, r: (acaso(i * 2.9) - .5) * .5, em: a + .15 + i * .16, ent: i % 2 ? 'cima' : 'lente', dEnt: .22 }));
    peca(p, 'vermelho-b', { h: 6.0, x: .9, y: .4, z: .11, r: .05, em: a + 1.95, ent: 'baixo', dEnt: .34 });
    const conta = folhaImpressa('conta', 2.9, 3.5, (g, w, h) => {
      g.fillStyle = TINTA; g.fillRect(0, 0, w, h * .15); escreve(g, TX.conta.toLocaleUpperCase('pt-BR'), w / 2, h * .105, { f: COND(64), cor: CREME, alinh: 'center' });
      g.fillStyle = 'rgba(26,23,22,.5)'; for (let i = 0; i < 4; i++) g.fillRect(w * .1, h * (.22 + i * .05), w * (.8 - (i % 2) * .25), 7);
      escreve(g, 'TOTAL A PAGAR', w / 2, h * .43, { f: MONO(34, 600), alinh: 'center' });
      g.strokeStyle = TINTA; g.lineWidth = 5; g.setLineDash([16, 12]); g.strokeRect(w * .08, h * .47, w * .84, h * .25); g.setLineDash([]);
      for (let i = 0; i < 26; i++) g.fillRect(w * .1 + i * w * .031, h * .86, (i % 3 ? 5 : 12), h * .09);      // código de barras
    }, { forma: cantos(30) });
    peca(p, conta, { w: 2.9, x: -.3, y: .55, z: .45, r: -.04, em: a + 1.0, ent: 'esq', dEnt: .3 }); tranco(a + 1.26, 1);
    letras(p, reais(NUM.conta), { h: .66, x: -.32, y: .45, z: .6, em: a + 1.5, passo: .07, maxL: 2.5, semente: 17, balanco: 1.2 });
    const vence = tira('vence', 'VENCE HOJE', { f: COND(96), fs: 96, papel: 'vermelho', cor: CREME, pad: 60 });
    peca(p, vence.t, { w: 3.3, x: -.42, y: -.62, z: .85, r: .13, em: a + 2.3 - .2, dEnt: .2, balanco: 1.2 }); tranco(a + 2.3, 1.2);
    peca(p, 'raio', { h: 1.2, x: -2.05, y: 1.7, z: .95, r: -.2, em: a + 2.9 });
    peca(p, 'seta', { h: 1.2, x: 1.95, y: 1.6, z: 1.0, r: Math.PI * .5 - .15, em: a + 3.1 });
    donoNaDor(p, a, d, [[0, 'baixo'], [1.3, 'meio'], [2.4, 'cabeca']]);
    plano(a, a + d * .5, { x: X.papeis - .1, y: .55, h: 11.4 }, { x: X.papeis, y: .4, h: 10.1 }, .46);
    plano(a + d * .5, a + d, { x: X.papeis - .1, y: .5, h: 9.3, r: -1.2 }, { x: X.papeis + .05, y: .4, h: 8.8, r: .5 }, .32);
  }

  // ==================================================== ESPERA — o relógio corre, a cliente desiste
  if (ON.espera) { const a = T.espera, d = D.espera, p = painelGrupo(F, X.espera, 0, 0, jan('espera')); bordas(p, 4); caminho(F, X.espera + PX / 2, 4);
    const lc = 2 * .9 * .62, lp = P.larguraLetras('MIN', .5), x0 = -.3 - (lc + .2 + lp) / 2;
    contador(p, s => 1 + (NUM.espera - 1) * seg(s, a + .6, a + 2.9), { casas: 2, h: .9, x: x0 + lc / 2, y: 2.95, z: .55, em: a + .4, semente: 41 });
    letras(p, 'MIN', { h: .5, x: x0 + lc + .2 + lp / 2, y: 2.9, z: .5, em: a + .35, passo: .05, semente: 19 });
    peca(p, 'vermelho-b', { h: 3.5, x: -1.3, y: .9, z: .12, r: .06, em: a + .1, ent: 'cima', dEnt: .3 });
    peca(p, 'jornal-a', { h: 6.8, x: .9, y: -.2, z: .1, r: .08, em: a + 1.9, ent: 'dir', dEnt: .34 });
    peca(p, 'relogio', { h: 2.3, x: -1.3, y: 1.1, z: .3, em: a + .3, pino: [.5, .5], balanco: .7 }); tranco(a + .52, 1);
    peca(p, 'ponteiro-h', { h: .62, x: -1.3, y: 1.1, z: .36, pino: [.5, .04], noPino: true, em: a + .5, ent: 'nada', quieta: true, vida: (pp, s) => { pp.r = -(s - a) * .7 + 1.9; } });
    peca(p, 'ponteiro', { h: .9, x: -1.3, y: 1.1, z: .4, pino: [.5, .03], noPino: true, em: a + .5, ent: 'nada', quieta: true, vida: (pp, s) => { pp.r = -(s - a) * 8.4; } });
    const b = balao('cliente', TX.cliente, { larg: 2.3, cauda: 'd', fs: 38 });
    peca(p, b.t, { w: b.w, x: .45, y: -.35, z: .5, r: -.05, em: a + .8, ent: 'dir', dEnt: .24 }); tranco(a + 1.04, .8);
    peca(p, 'fita', { w: 2.9, x: .45, y: -.3, z: .8, r: .62, em: a + 2.9 - .16, dEnt: .16, balanco: .8 }); peca(p, 'fita', { w: 2.9, x: .45, y: -.3, z: .86, r: -.62, em: a + 3.12 - .16, dEnt: .16, balanco: .8 }); tranco(a + 2.9, 1.2); tranco(a + 3.12, 1.2);
    const f = tira('fechou', 'já fechou com outro', { papel: 'preto', cor: CREME, fs: 40 });
    peca(p, f.t, { w: f.w, x: .2, y: -1.3, z: .95, r: .04, em: a + 3.35, dEnt: .2 });
    donoNaDor(p, a, d, [[0, 'baixo'], [1.6, 'meio'], [2.95, 'cabeca']]);
    plano(a, a + d * .5, { x: X.espera - .1, y: .55, h: 11.4 }, { x: X.espera, y: .4, h: 10.1 }, .46);
    plano(a + d * .5, a + d, { x: X.espera - .1, y: .5, h: 9.3, r: 1.2 }, { x: X.espera + .05, y: .4, h: 8.8, r: -.5 }, .32);
  }

  // ==================================================== ORDEM — a tira com a frase; a folha do dia é rasgada; mergulho
  { const a = T.ordem, d = D.ordem, tr = a + 3.3, p = painelGrupo(F, X.ordem, 0, 0, jan('ordem', .7, 1.3)); bordas(p, 5);
    peca(p, 'preto-a', { w: 5.1, x: -.3, y: 2.55, z: .2, r: -.012, em: a + .25, dEnt: .26, balanco: .5 }); peca(p, 'preto-a', { w: 5.0, x: -.25, y: 2.05, z: .22, r: Math.PI + .01, em: a + .25, dEnt: .26, balanco: .5 }); tranco(a + .5, 1);
    // a frase, palavra por palavra (cada uma num retalho datilografado)
    let fs = 54; const pal = TX.ordem.split(/\s+/), lw = t => largTexto(t, MONO(fs, 600)) / PXU + .16, GAP = .05, MAXL = 4.35;
    const linhas = () => { const ls = [[]]; let L = 0; for (const w of pal) { const l = lw(w); if (ls[ls.length - 1].length && L + l + GAP > MAXL) { ls.push([]); L = 0; } ls[ls.length - 1].push(w); L += l + GAP; } return ls; };
    while (linhas().length > 3 && fs > 36) fs -= 2;
    const ls = linhas(), eh = fs * 1.5 / PXU + .07, y0 = 2.3 + (ls.length - 1) * eh / 2; let n = 0; const quando = [];
    ls.forEach((linha, li) => { let x = -.3 - (linha.reduce((s, w) => s + lw(w) + GAP, -GAP)) / 2;
      for (const w of linha) { const t = tira('ord' + n, w, { fs, pad: .08 * PXU }), te = a + .6 + n * (1.5 / pal.length); quando.push([te, x + t.w / 2, y0 - li * eh]);
        peca(p, t.t, { w: t.w, x: x + t.w / 2, y: y0 - li * eh, z: .34 + n * .012, r: (acaso(n * 3.7) - .5) * .09, em: te, dEnt: .17, balanco: .9, pino: [.5, .5] }); x += lw(w) + GAP; n++; } });
    // a mão do dono acompanha as palavras e sai
    peca(p, 'dono-dedo', { h: 3.7, x: 0, y: 0, z: 1.3, pino: [.22, .97], noPino: true, em: a + .45, ent: 'baixo', dEnt: .3, sai: a + 2.45, said: 'cai', dSai: .5, quieta: true,
      vida: (pp, s) => { let i = 0; while (i + 1 < quando.length && quando[i + 1][0] <= s) i++; const [te, x, y] = quando[i], k = clamp((s - te) / .12); pp.x += x + .1; pp.y += y - .42 - .12 * Math.sin(k * Math.PI); pp.r += -.1 + x * .06; } });
    // a folha do dia cobre o buraco; em cima dela, restos do dia; no rasgo, as metades abrem como portas e caem
    const LF = 4.3, AF = LF * 1363 / 1141, we = LF * 641 / 1141, wd = LF * 646 / 1141, hx = -.3;
    peca(p, 'folha', { w: LF, x: hx, y: HY, z: .2, r: 0, sai: tr, said: 'some', dSai: 0, balanco: .35, pino: [.5, .5], curva: .012 });
    const porta = lado => (pp, s) => { const k = seg(s, tr, tr + .55), q = seg(s, tr + .5, tr + 1.2); pp.ry = lado * suave(k) * 2.2; pp.x += lado * (.25 * k + 5 * q * q); pp.y -= 7 * q * q; pp.r += lado * q * .9; pp.z += .5 * k; };
    peca(p, 'folha-e', { w: we, x: hx - LF / 2 + we / 2, y: HY, z: .2, em: tr, ent: 'nada', sai: tr + 1.3, said: 'some', dSai: 0, quieta: true, pino: [.03, .5], curva: .012, vida: porta(-1) });
    peca(p, 'folha-d', { w: wd, x: hx + LF / 2 - wd / 2, y: HY, z: .21, em: tr, ent: 'nada', sai: tr + 1.3, said: 'some', dSai: 0, quieta: true, pino: [.97, .5], curva: .012, vida: porta(1) });
    tranco(tr, 1.6); tranco(tr + .2, 1);
    const resto = (t, o) => peca(p, t, { z: .32, texto: false, sai: tr - .05 + acaso(o.x * 9) * .12, said: 'voa', dSai: .5, ...o });
    resto(balao('r1', TX.mensagens[0], { larg: 2.2 }).t, { w: 1.7, x: hx - .9, y: HY + 1.2, r: -.1 }); resto(envelope('r2', TX.emails[0]), { w: 1.7, x: hx + .8, y: HY + .35, r: .12 });
    resto('relogio', { h: 1.25, x: hx - .9, y: HY - .9, r: .1, pino: [.5, .5] }); resto('fita', { w: 1.9, x: hx + .7, y: HY - 1.0, r: .5, z: .4 }); resto('seta', { h: .9, x: hx + 1.3, y: HY + 1.5, r: 2.6, z: .42 });
    // do outro lado, dois agentes espiam pelo buraco (a primeira coisa azul do filme)
    agente(p, { x: hx - .75, y: HY - 1.5, h: 1.7, z: -.5, em: tr + .45, ent: 'baixo', sai: a + d + 1, foge: 0, vida: s => ({ bE: -150 + 20 * Math.sin(s * 9), r: -8 }) });
    agente(p, { x: hx + .8, y: HY - 1.65, h: 1.7, z: -.8, em: tr + .62, ent: 'baixo', sai: a + d + 1, foge: 0, vida: s => ({ bD: 150 + 20 * Math.sin(s * 9 + 1), r: 8 }) });
    plano(a, a + 1.7, { x: X.ordem - .1, y: .6, h: 11.2 }, { x: X.ordem, y: .5, h: 10.1 }, .46);
    plano(a + 1.7, tr - .25, { x: X.ordem - .05, y: .75, h: 9.4, r: 1 }, { x: X.ordem, y: .65, h: 9.0, r: -.4 }, .34);
    plano(tr - .25, fimDe('ordem'), { x: HX + .3, y: .3, h: 10.3 }, { x: HX, y: -.1, h: 9.5 }, .34);
  }

  // ==================================================== o outro lado: a parede limpa dos agentes
  const jb = (k0, k1 = k0) => [T[k0] - 1.6, fimDe(k1) + .8];
  const cartao = (nome, w, h, des, o = {}) => folhaImpressa(nome, w, h, des, { forma: cantos(o.canto ?? 28), ...o });
  const cabecalho = (g, w, hh, txt) => { g.fillStyle = TINTA; g.fillRect(0, 0, w, hh); escreve(g, txt, w / 2, hh * .68, { f: COND(Math.round(hh * .62)), cor: CREME, alinh: 'center' }); };
  const calmo = (p, n) => { peca(p, RET[(n * 2 + 1) % RET.length], { h: 2.3, x: -3.3, y: 3.6, z: .04, r: 0 }); peca(p, 'preto-a', { w: 2.6, x: 3.2, y: -4.4, z: .05, r: 0 }); peca(p, RET[(n * 2 + 4) % RET.length], { h: 2.2, x: 3.4, y: 3.9, z: .04, r: 0 }); peca(p, 'preto-a', { w: 2.4, x: -3.3, y: -4.5, z: .05, r: Math.PI });
    peca(p, 'creme-b', { w: .95, x: 1.3, y: 2.0, z: 8.2, r: -.3, sombra: false, balanco: 1.2 }); };
  { // AGENTES — chegam, a ordem pregada no alto
    const a = T.agentes, d = D.agentes, p = painelGrupo(B, 0, 0, 0, [T.ordem + 3, fimDe('agentes') + .8]); calmo(p, 0);
    letras(p, 'MEU-BOT', { h: .78, x: -.3, y: 3.1, z: .4, em: a - .2, passo: .06, jeitos: SEMV, semente: 23 });
    const fo = MONO(36, 600), lo = quebra(TX.ordem, fo, 4.1 * PXU - 80), ho = (lo.length * 48 + 70) / PXU;
    const rec = cartao('recado', 4.1, ho, (g, w, h) => { lo.forEach((l, i) => escreve(g, l, w / 2, 70 + i * 48, { f: fo, alinh: 'center' })); });
    peca(p, 'preto-a', { w: 4.7, x: -.3, y: 1.55, z: .1, r: .02, balanco: .5 }); peca(p, rec, { w: 4.1, x: -.3, y: 1.6, z: .25, r: -.015, em: a - .35, dEnt: .26, balanco: .7 });
    [-2.0, -1.15, -.3, .55, 1.4].forEach((x, i) => agente(p, { x, y: -2.2 + (i % 2) * .25, h: 1.75, z: .5 + i * .03, em: a - .25 + i * .13, sai: a + d - .75 + i * .1, vida: s => ({ anda: s > a + d - .9 }) }));
    plano(a, a + d, { x: HX, y: HY + .3, h: 10.6, zp: ZT }, { x: HX, y: HY + .2, h: 9.4, zp: ZT }, 1.5);
  }
  // os cinco postos: cada um com o seu quadro preto, o nome em letras de bilhete e um agente trabalhando
  const POSTOS = [
    ['whats', 'WHATSAPP', (p, a) => {
      const b1 = balao('w1', TX.cliente, { larg: 2.6, papel: 'jornal', fs: 38 }), b2 = balao('w2', 'Olá, Ana! Temos às 14h e às 16h. Qual fica melhor para você?', { larg: 2.7, cauda: 'd', fs: 38 });
      peca(p, b1.t, { w: b1.w, x: -.75, y: 1.35, z: .3, r: -.03, em: a + .45, ent: 'esq', dEnt: .22 }); peca(p, b2.t, { w: b2.w, x: .25, y: -.1, z: .36, r: .03, em: a + 1.0, dEnt: .2 });
      letras(p, '16H', { h: .62, x: .75, y: -1.45, z: .5, em: a + 1.5, passo: .07, jeitos: SEMV, semente: 51 }); return [1.0, 1.5]; }],
    ['fin', 'FINANCEIRO', (p, a) => {
      const r = cartao('recibo', 2.9, 3.1, (g, w, h) => { cabecalho(g, w, h * .16, 'LANÇAMENTO'); escreve(g, TX.conta, w / 2, h * .3, { f: MONO(44, 600), alinh: 'center' });
        g.fillStyle = 'rgba(26,23,22,.45)'; for (let i = 0; i < 3; i++) g.fillRect(w * .12, h * (.72 + i * .06), w * (.76 - i * .14), 7); escreve(g, 'Contas da empresa', w / 2, h * .66, { f: MONO(34), alinh: 'center' }); });
      peca(p, r, { w: 2.9, x: -.1, y: .35, z: .3, r: .03, em: a + .45, ent: 'cima', dEnt: .24 });
      letras(p, reais(NUM.conta), { h: .6, x: -.1, y: .35, z: .45, em: a + .95, passo: .06, maxL: 2.5, jeitos: SEMV, semente: 53, balanco: 1.2 });
      const l = tira('lancado', 'LANÇADO', { f: COND(88), fs: 88, papel: 'preto', cor: CREME, pad: 44 }); peca(p, l.t, { w: l.w, x: .55, y: -1.4, z: .6, r: -.13, em: a + 1.5, dEnt: .17 }); return [.95, 1.5]; }],
    ['crm', 'CRM', (p, a) => {
      const f = cartao('ficha', 3.3, 2.3, (g, w, h) => { cabecalho(g, w, h * .2, 'FICHA DA CLIENTE'); escreve(g, 'Ana', w * .08, h * .48, { f: SERIFA(92) }); escreve(g, 'quer a proposta até', w * .08, h * .68, { f: MONO(36) });
        g.strokeStyle = TINTA; g.lineWidth = 4; g.setLineDash([14, 10]); g.strokeRect(w * .08, h * .74, w * .5, h * .18); g.setLineDash([]); });
      peca(p, 'creme-b', { h: 3.3, x: .5, y: .2, z: .24, r: .12, em: a + .35, dEnt: .22 }); peca(p, f, { w: 3.3, x: -.15, y: .55, z: .32, r: -.04, em: a + .5, ent: 'dir', dEnt: .24 });
      letras(p, 'SEXTA', { h: .5, x: -.2, y: -.2, z: .46, em: a + 1.0, passo: .06, jeitos: SEMV, semente: 55, balanco: 1.2 });
      const l = tira('anotado', 'anotado no CRM', { papel: 'preto', cor: CREME, fs: 40 }); peca(p, l.t, { w: l.w, x: .35, y: -1.5, z: .55, r: .05, em: a + 1.5, dEnt: .18 }); return [1.0, 1.5]; }],
    ['nav', 'NAVEGADOR', (p, a) => {
      const j = cartao('janela', 3.5, 2.7, (g, w, h) => { g.fillStyle = TINTA; g.fillRect(0, 0, w, h * .17); g.fillStyle = CREME; for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(46 + i * 44, h * .085, 13, 0, 7); g.fill(); }
        g.fillRect(w * .26, h * .04, w * .68, h * .09); escreve(g, 'site do fornecedor', w * .6, h * .108, { f: MONO(30, 600), alinh: 'center' });
        escreve(g, 'Pedido', w * .08, h * .36, { f: SERIFA(60) }); g.fillStyle = 'rgba(26,23,22,.45)'; for (let i = 0; i < 2; i++) g.fillRect(w * .08, h * (.82 + i * .07), w * (.8 - i * .3), 7); });
      peca(p, j, { w: 3.5, x: -.15, y: .5, z: .3, r: .025, em: a + .45, ent: 'dir', dEnt: .3 });
      letras(p, '1042', { h: .62, x: -.15, y: .35, z: .45, em: a + .95, passo: .07, jeitos: SEMV, semente: 57, balanco: 1.2 });
      const l = tira('saiu', 'saiu hoje às 9h40', { papel: 'preto', cor: CREME, fs: 40 }); peca(p, l.t, { w: l.w, x: .3, y: -1.5, z: .55, r: -.05, em: a + 1.5, dEnt: .18 }); return [.95, 1.5]; }],
    ['gmail', 'GMAIL', (p, a) => {
      for (let i = 0; i < 3; i++) peca(p, envelope('g' + i, TX.emails[i % TX.emails.length]), { w: 2.0, x: -1.0 + i * .12, y: 1.5 - i * .3, z: .28 + i * .05, r: -.1 + i * .06, em: a + .4 + i * .1, ent: 'esq', dEnt: .2 });
      const r = cartao('resumo', 3.0, 2.5, (g, w, h) => { cabecalho(g, w, h * .2, 'RESUMO DE HOJE'); for (let i = 0; i < 3; i++) { g.fillStyle = i ? 'rgba(26,23,22,.4)' : TINTA; g.fillRect(w * .1, h * (.34 + i * .2), 20, 20); g.fillRect(w * .2, h * (.345 + i * .2), w * (i ? .6 : .0), 8); }
        escreve(g, 'urgente', w * .2, h * .385, { f: MONO(40, 600) }); });
      peca(p, r, { w: 3.0, x: .25, y: -.25, z: .45, r: .04, em: a + .9, ent: 'dir', dEnt: .28 });
      const casas = String(NUM.emails).length; letras(p, String(NUM.emails), { h: .56, x: -.9, y: -1.55, z: .6, em: a + 1.4, passo: .07, jeitos: SEMV, semente: 59 });
      const l = tira('lidos', 'e-mails lidos', { papel: 'preto', cor: CREME, fs: 40 }); peca(p, l.t, { w: l.w, x: -.9 + casas * .2 + 1.25, y: -1.55, z: .55, r: .03, em: a + 1.55, dEnt: .18 }); return [.9, 1.4]; }],
  ];
  const quadro = cartao('quadro', 4.7, 4.5, () => {}, { papel: 'preto', canto: 40, semTexto: true });
  POSTOS.forEach(([id, nome, conteudo], i) => { const a = T[id], d = D[id], cx = SX * (i + 1), cy = i % 2 ? -1.1 : 1.1, p = painelGrupo(B, cx, cy, 0, jb(id)); calmo(p, i + 1);
    peca(B, i % 2 ? 'creme-a' : 'jornal-a', { h: 3, x: cx - SX / 2, y: cy * .3 + 2.2, z: .06, r: .1 }); peca(B, 'preto-a', { w: 2.8, x: cx - SX / 2 + .6, y: -2.6, z: .07, r: -.12 });
    peca(p, quadro, { w: 4.7, x: -.2, y: .05, z: .12, r: (i % 2 ? .02 : -.02), balanco: .45, pino: [.5, .5] });
    letras(p, nome, { h: .6, x: -.3, y: 2.88, z: .4, em: a + .22, passo: .045, maxL: 4.3, jeitos: SEMV, semente: 61 + i });
    const [g1, g2] = conteudo(p, a); tranco(a + g1 + .2, .9); tranco(a + g2 + .2, .9);
    agente(p, { x: -1.72, y: -3.05, h: 2.25, z: .7, em: a + .05, sai: a + d + .9, foge: 0, vida: s => { const k1 = Math.exp(-7 * Math.abs(s - a - g1)), k2 = Math.exp(-7 * Math.abs(s - a - g2)); return { bD: 30 + 120 * Math.max(k1, k2) + 14 * Math.sin(s * 6), pulo: Math.abs(Math.sin(s * 6)) + 1.5 * k2 }; } });
    plano(a, a + d, { x: HX + cx - .15, y: HY + cy + .4, h: 9.9, zp: ZT, r: i % 2 ? 1 : -1 }, { x: HX + cx + .05, y: HY + cy + .3, h: 8.9, zp: ZT, r: i % 2 ? -.5 : .5 }, .44);
  });

  // ==================================================== OK — "Aguardando você": a proposta da Ana, Confirmar e Recusar
  { const a = T.ok, d = D.ok, tq = a + 2.6, cx = SX * 6, p = painelGrupo(B, cx, 0, 0, jb('ok')); calmo(p, 7);
    peca(B, 'jornal-b', { h: 3, x: cx - SX / 2, y: 1.8, z: .06, r: -.1 });
    const CY = .35, AC = 5.0, loc = y => (AC / 2 - y) * PXU;          // cartão de 4,5 × 5,0; loc(y) = pixel da altura y (unidades, a partir do centro)
    const c = cartao('aguardando', 4.3, AC, (g, w, h) => { cabecalho(g, w, .66 * PXU, 'AGUARDANDO VOCÊ');
      escreve(g, 'A Ana pediu a proposta. Montei com a sua tabela:', w * .08, loc(1.22), { f: MONO(42), larg: w * .84, entre: 58 });
      escreve(g, 'em 3 vezes. Envio?', w * .08, loc(-.45), { f: MONO(42) });
      g.fillStyle = 'rgba(26,23,22,.35)'; g.fillRect(w * .08, loc(-.82), w * .84, 5); });
    peca(p, 'preto-a', { w: 5.3, x: -.3, y: CY + .2, z: .1, r: .03, balanco: .4 }); peca(p, 'preto-a', { w: 5.2, x: -.25, y: CY - 1.3, z: .11, r: Math.PI, balanco: .4 });
    peca(p, c, { w: 4.3, x: -.3, y: CY, z: .25, r: -.012, em: a + .3, ent: 'cima', dEnt: .32, balanco: 1.15, pino: [.5, .96], curva: .014 }); tranco(a + .56, 1.2);
    letras(p, 'R$ 2.400', { h: .64, x: -.45, y: CY + .28, z: .42, em: a + .85, passo: .07, jeitos: SEMV, semente: 71, balanco: 1 });
    const bt = (nome, txt, papel, cor) => cartao(nome, 1.9, .78, (g, w, h) => { if (papel === 'creme') { g.strokeStyle = TINTA; g.lineWidth = 7; g.strokeRect(10, 10, w - 20, h - 20); } escreve(g, txt, w / 2, h * .66, { f: GROT(56, 700), cor, alinh: 'center' }); }, { papel, canto: 22 });
    const BY = CY - 1.6, aperta = (pp, s) => { const k = s >= tq ? Math.exp(-9 * (s - tq)) : 0; pp.sc *= 1 - .1 * k; pp.z -= .05 * k; };
    peca(p, bt('confirmar', 'Confirmar', 'preto', CREME), { w: 1.9, x: -1.32, y: BY, z: .5, r: .02, em: a + 1.25, dEnt: .2, balanco: 2.2, pino: [.5, .5], vida: aperta });
    peca(p, bt('recusar', 'Recusar', 'creme', TINTA), { w: 1.9, x: .72, y: BY, z: .5, r: -.02, em: a + 1.4, dEnt: .2, balanco: 2.2, pino: [.5, .5], sai: tq + .2, said: 'voa', dSai: .45 });
    // a mão do dono vem de baixo e aperta o Confirmar (o pino é a ponta do dedo)
    peca(p, 'dono-dedo', { h: 4.0, x: -1.3, y: BY - .1, z: 1.3, pino: [.22, .97], noPino: true, em: a + 1.9, ent: 'baixo', dEnt: .4, sai: tq + .7, said: 'cai', dSai: .5, quieta: true,
      vida: (pp, s) => { const k = suave(seg(s, tq - .22, tq)), v = seg(s, tq, tq + .2); const h = (1 - k) * seg(s, a + 2.2, a + 2.3); pp.y += -1.1 * (1 - k) - .25 * v + .16 * h * Math.sin(s * 13); pp.x += .5 * h * Math.sin(s * 5.5) + .5 * (1 - k); pp.z -= .6 * k - .3 * v; pp.r += -.06 + .05 * h * Math.sin(s * 7); } });
    tranco(tq, 1.8);
    // a proposta sai voando: passa pela lente e some para cima
    peca(p, 'folha', { w: 2.6, x: -.2, y: CY + .2, z: .9, r: .15, em: tq + .32, ent: 'baixo', dEnt: .2, sai: tq + .52, said: 'voa', dSai: .5, voo: 1, texto: false });
    letras(p, 'ENVIADO', { h: .5, x: .72, y: BY, z: .7, em: tq + .5, passo: .05, jeitos: SEMV, semente: 73, maxL: 1.85 });
    agente(p, { x: 1.45, y: CY - 3.55, h: 1.35, z: .8, em: a + .5, sai: a + d + .9, foge: 0, vida: s => ({ pulo: s > tq ? 2.6 * Math.abs(Math.sin((s - tq) * 9)) * Math.exp(-(s - tq) * 1.3) + .4 : .5 * Math.abs(Math.sin(s * 4)), bE: s > tq ? -150 : undefined, bD: s > tq ? 150 : undefined }) });
    agente(p, { x: -2.05, y: CY - 3.7, h: 1.2, z: .75, em: a + .8, sai: a + d + .9, foge: 0, vida: s => ({ pulo: s > tq ? 2.2 * Math.abs(Math.sin((s - tq) * 9 + 1)) * Math.exp(-(s - tq) * 1.3) + .4 : .9 * Math.abs(Math.sin(s * 5 + 1)), bD: s > tq ? 150 : 60 + 50 * Math.sin(s * 7), bE: s > tq ? -150 : undefined, r: 7 * Math.sin(s * 3.7) }) });
    plano(a, a + 1.9, { x: HX + cx - .1, y: HY + .45, h: 10.6, zp: ZT }, { x: HX + cx, y: HY + .3, h: 9.6, zp: ZT }, .44);
    plano(a + 1.9, tq + .55, { x: HX + cx - .1, y: HY + .1, h: 9.3, zp: ZT, r: -1.2 }, { x: HX + cx - .05, y: HY, h: 8.8, zp: ZT, r: -.3 }, .36);
    plano(tq + .55, a + d, { x: HX + cx, y: HY + .1, h: 9.0, zp: ZT, r: .8 }, { x: HX + cx, y: HY + .2, h: 9.9, zp: ZT }, .36);
  }

  // ==================================================== ALÍVIO — 18:00: ele vai embora, os agentes seguem
  { const a = T.alivio, d = D.alivio, cx = SX * 7, p = painelGrupo(B, cx, 0, 0, jb('alivio')); calmo(p, 8);
    peca(B, 'creme-a', { h: 2.6, x: cx - SX / 2, y: -1.8, z: .06, r: .1 });
    letras(p, '18:00', { h: .72, x: -.3, y: 3.1, z: .4, em: a + .3, passo: .08, jeitos: SEMV, semente: 81 });
    // a parede arrumada: os cinco cartões em fila, cada um com o seu agente
    ['WHATSAPP', 'FINANCEIRO', 'CRM', 'NAVEGADOR', 'GMAIL'].forEach((n, i) => { const col = i % 2, lin = Math.floor(i / 2), x = i === 4 ? -.45 : -1.5 + col * 2.1, y = 1.3 - lin * 1.25;
      const t = cartao('mini' + i, 1.95, 1.15, (g, w, h) => { cabecalho(g, w, h * .36, n); g.fillStyle = 'rgba(26,23,22,.42)'; for (let k = 0; k < 2; k++) g.fillRect(w * .1, h * (.56 + k * .18), w * (.76 - k * .3), 8); g.fillStyle = TINTA; g.beginPath(); g.arc(w * .86, h * .68, 16, 0, 7); g.fill(); }, { canto: 18 });
      peca(p, t, { w: 1.95, x, y, z: .2 + i * .02, r: 0, em: a + .15 + i * .1, dEnt: .2, balanco: .5, pino: [.5, .5] });
      agente(p, { x: x + .78, y: y - .62, h: 1.0, z: .5 + i * .02, em: a + .5 + i * .1, sai: a + d + .9, foge: 0, vida: s => ({ pulo: 1.6 * Math.abs(Math.sin(s * 5.5 + i)), bE: -70 + 60 * Math.sin(s * 8 + i), bD: 70 + 60 * Math.sin(s * 8 + i + 2), r: 9 * Math.sin(s * 4 + i) }) }); });
    peca(p, 'preto-a', { w: 6.4, x: 0, y: 3.9, z: .09, r: .03, em: a + 2.2, ent: 'cima', dEnt: .34, balanco: .6 }); peca(p, 'preto-a', { w: 6.2, x: .2, y: 2.4, z: .1, r: Math.PI - .02, em: a + 2.3, ent: 'cima', dEnt: .34, balanco: .6 });
    peca(p, 'lua', { h: 1.05, x: 1.45, y: 3.25, z: .3, em: a + 2.6, pino: [.5, .5], balanco: 2 });
    // os agentes passam papel um para o outro (por baixo dos títulos dos cartões)
    for (let i = 0; i < 8; i++) { const t0 = a + .9 + i * .36, ida = i % 2 === 0, x0 = ida ? -.6 : 1.5, y0 = .5 - (Math.floor(i / 2) % 2) * 1.25;
      peca(p, i % 2 ? 'creme-c' : 'jornal-b', { w: .42, x: x0, y: y0, z: .9, pino: [.5, .5], em: t0, ent: 'nada', sai: t0 + .5, said: 'some', dSai: 0, quieta: true, sombra: true, vida: (pp, s) => { const k = seg(s, t0, t0 + .5); pp.x += (ida ? 2.1 : -2.1) * k; pp.y += .28 * Math.sin(k * Math.PI); pp.r = k * 5; } }); }
    const fr = tira('dorme', 'Trabalha enquanto você dorme', { fs: 40 }); peca(p, fr.t, { w: Math.min(4.6, fr.w), x: -.3, y: 2.28, z: .6, r: -.015, em: a + 2.5, dEnt: .22, balanco: .6 }); tranco(a + 2.7, .8);
    // o dono, de costas, mãos na nuca; depois vai embora (desce do quadro)
    dono(p, { x: -.3, y: -3.75, h: 4.5, z: 1.5, em: a + .2, sai: a + d - .05, pose: s => { const e = chaves([[a, 'baixo'], [a + .7, 'nuca']], .5)(s), b = 6 * Math.sin(s * 2.6); return { e: [e[0] + b, e[1] - b], r: 2.4 * Math.sin(s * 1.9), dy: .1 * Math.sin(s * 2.6), dx: .08 * Math.sin(s * 1.3) }; } });
    plano(a, a + d, { x: HX + cx - .1, y: HY + .45, h: 9.0, zp: ZT }, { x: HX + cx, y: HY + .3, h: 10.8, zp: ZT }, .44);
  }

  // ==================================================== FIM — a parede do começo, arrumada, com o cartão final
  { const a = T.fim, d = D.fim, p = painelGrupo(F, X.fim, 0, 0, [a - .2, DUR + 1]); bordas(p, 0, { reto: true, semVermelho: true });
    peca(p, 'foto-telefone', { h: 2.1, x: -2.35, y: -2.2, z: .1, r: 0 }); peca(p, 'foto-maquina', { w: 2.0, x: 2.0, y: -3.5, z: .1, r: 0 }); peca(p, 'relogio', { h: 1.5, x: 2.2, y: 3.3, z: .2, r: 0, pino: [.5, .5], balanco: .6 });
    peca(p, 'ponteiro-h', { h: .4, x: 2.2, y: 3.3, z: .24, pino: [.5, .04], noPino: true, quieta: true, r: Math.PI }); peca(p, 'ponteiro-m', { h: .58, x: 2.2, y: 3.3, z: .27, pino: [.5, .03], noPino: true, quieta: true, vida: (pp, s) => { pp.r = -(s - a) * .5; } });
    // os papéis do dia, agora em ordem: uma fila reta embaixo e outra em cima
    [balao('f1', TX.mensagens[0], { larg: 2.0, fs: 34 }).t, envelope('f2', TX.emails[0]), 'creme-a', envelope('f3', TX.emails[1])].forEach((t, i) => peca(p, t, { w: 1.5, x: -2.55 + i * 1.62, y: -2.72, z: .12 + i * .01, r: 0, balanco: 2.6, texto: false, vida: (pp, s) => { pp.y += .16 * Math.max(0, Math.sin(s * 3.4 - i * 1.1)) ** 2; } }));
    ['creme-c', 'jornal-a', 'foto-arquivos', 'creme-b'].forEach((t, i) => peca(p, t, { h: 1.3, x: -2.6 + i * 1.55, y: 3.95, z: .12, r: 0, balanco: 2.6, vida: (pp, s) => { pp.y += .16 * Math.max(0, Math.sin(s * 3.4 + i * 1.1 + 2)) ** 2; } }));
    const c = cartao('final', 4.3, 4.9, (g, w, h) => {
      escreve(g, CARTAO.marca, w / 2, h * .575, { f: GROT(96, 800), alinh: 'center' });
      let fs = 60; while (largTexto(CARTAO.endereco, GROT(fs, 600)) > w * .88) fs -= 1; escreve(g, CARTAO.endereco, w / 2, h * .715, { f: GROT(fs, 600), alinh: 'center' });
      g.fillStyle = TINTA; g.fillRect(w * .2, h * .775, w * .6, 5);
      let f2 = 40; while (largTexto(CARTAO.requisito, GROT(f2, 500)) > w * .88) f2 -= 1; escreve(g, CARTAO.requisito, w / 2, h * .86, { f: GROT(f2, 500), cor: CINZA, alinh: 'center' }); }, { canto: 40 });
    peca(p, 'preto-a', { w: 5.3, x: -.3, y: .55, z: .12, r: .02, em: a + .2, dEnt: .26, balanco: .35, pino: [.5, .5] });
    peca(p, c, { w: 4.3, x: -.3, y: .45, z: .3, r: -.01, em: a + .55 - .3, ent: 'cima', dEnt: .3, balanco: .75, pino: [.5, .97], curva: .014 }); tranco(a + .55, 1.6);
    peca(p, 'icone-mb', { h: 1.7, x: -.3, y: 1.75, z: .5, r: .03, em: a + .95, dEnt: .22, balanco: .9, pino: [.5, .5] }); tranco(a + 1.17, 1);
    agente(p, { x: -1.9, y: 1.0, h: 1.3, z: .8, em: a + 1.5, sai: INF, vida: s => ({ bE: -130 + 40 * Math.sin(s * 8), bD: 40 + 30 * Math.sin(s * 5), pulo: 1.5 * Math.abs(Math.sin(s * 4.4)), r: 8 * Math.sin(s * 3.3) }) });
    agente(p, { x: 1.3, y: 1.0, h: 1.3, z: .8, em: a + 1.8, sai: INF, vida: s => ({ bD: 130 + 40 * Math.sin(s * 8 + 1), bE: -40 + 30 * Math.sin(s * 5 + 2), pulo: 1.5 * Math.abs(Math.sin(s * 4.4 + 1.5)), r: 8 * Math.sin(s * 3.3 + 2) }) });
    const carrega = (t0, dur, y, lado, h, papel) => { const x0 = -.15 - lado * 4.3, anda = s => lado * 8.6 * seg(s, t0, t0 + dur);
      agente(p, { x: x0, y, h, z: .95, em: t0 - .1, sai: t0 + dur, foge: 0, ent: 'baixo', vida: s => ({ dx: anda(s), anda: true, bE: -158 + 8 * Math.sin(s * 9), bD: 158 + 8 * Math.sin(s * 9 + 2), r: lado * 5 + 4 * Math.sin(s * 9), pulo: .8 * Math.abs(Math.sin(s * 9)) }) });
      peca(p, papel, { w: h * .72, x: x0, y: y + h * 1.16, z: 1.05, em: t0 - .1, ent: 'nada', sai: t0 + dur, said: 'some', dSai: 0, quieta: true, texto: false, vida: (pp, s) => { pp.x += anda(s); pp.y += .07 * h * Math.abs(Math.sin(s * 9)); pp.r = lado * -.12 + .08 * Math.sin(s * 9); } }); };
    carrega(a + 1.5, 2.9, -3.5, 1, 1.05, 'creme-b'); carrega(a + 3.3, 2.9, -3.55, -1, 1.0, 'jornal-b'); carrega(a + 2.2, 3.0, 3.0, -1, .9, 'creme-c'); carrega(a + 4.2, 3.0, 2.95, 1, .9, 'creme-a');
    plano(a, DUR + 1, { x: X.fim - .15, y: .35, h: 11.0 }, { x: X.fim - .1, y: .3, h: 9.7 }, 0);
    // a cortina: dois papéis batem na lente, a câmera troca de parede com a lente tapada, e eles saem
    const vai = (lado, at) => t => { const u = t - a - at, k = u < 0 ? 1 - sai3(seg(u, -.26, -.03)) : seg(u, .05, .3) ** 2; return { vis: u > -.3 && u < .34, x: lado * 1.5 * k * (u < 0 ? 1 : -1), y: .1 * lado + (u < 0 ? .5 : -.9) * k, r: lado * (.12 + .5 * k) }; };
    P.naLente('foto-escritorio', { w: 2.3, z: -1.55, pos: vai(-1, 0) }); P.naLente('jornal-a', { w: 1.75, z: -1.75, pos: vai(1, .02) });
  }
}
