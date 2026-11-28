// meu-bot · motor "Brick Toy": um escritório de peças sobre uma mesa de madeira real, filmado como macro de brinquedo.
// Sem narração, sem legenda: o texto só aparece em telas (o celular real, o monitor de peças), quadros e placas.
// Ato 1 (a dor): mensagens no celular gigante, torre de e-mails que desaba, contas de papel que soterram o dono, cliente esperando, noite.
// Ato 2 (a virada): ele escreve UMA frase pulando no teclado do celular; peças azuis saem da tela e se montam em agentes "mb".
// Ato 3: "Aguardando você" (ele pisa em Confirmar), ele vai descansar ao lado da xícara; os agentes seguem trabalhando. Cartão final.
// Bonecos e peças andam a 12 qps; câmera, foco e luz a cada quadro. Tudo é função pura de t.
import * as THREE from 'three';
import { makePost } from './post.js';
import { clamp, lerp, seg, ss, eio, eo, back, hash, mulberry, q12 } from './lib.js';
import { COL, BRICK, PLATE, brick, plate, round, mesh, roundGeo, brickGeo, plastic } from './bricks.js';
import { buildSet, TOP, PHONE, CUP, DESK, WALL_Z, BOARD, CLOCK } from './set.js';
import { makePerson, makeAgent, walkPose } from './actors.js';
import * as S from './screens.js';

await Promise.all(['500 40px Fredoka', '600 40px Fredoka', '700 40px Fredoka'].map(f => document.fonts.load(f)));
const W = 1080, H = 1920;
const V = (x, y, z) => new THREE.Vector3(x, y, z);

// ——— roteiro (opcional: sem ele, usa os padrões) ———
const RT = await fetch('./roteiro.json').then(r => r.ok ? r.json() : {}).catch(() => ({}));
const TX = RT.textos || {};
const FRASES = ['Responda quem perguntar preço e horário. Se pedirem desconto, me chame.', 'Paguei R$ 320 de luz hoje.', 'Anote que a Ana quer a proposta até sexta.',
  'Veja no site do fornecedor se o pedido 1042 já saiu.', 'Resuma os e-mails de hoje e me diga o que é urgente.', 'Faça do mesmo jeito da semana passada.'];
const ORDEM = typeof TX.ordem === 'string' && TX.ordem.trim() ? TX.ordem.trim() : FRASES[0];
const MSGS = (Array.isArray(TX.whatsapp) && TX.whatsapp.length ? TX.whatsapp : ['Oi! Vocês têm horário amanhã à tarde?', 'Qual é o preço?', 'Tem desconto?', 'Ainda está aberto?', 'Alguém aí?', 'Oi???'])
  .slice(0, 6).map((m, i) => typeof m === 'string' ? { txt: m, quem: ['Cliente', 'Marcos', 'Júlia', 'Cliente', 'Rafa', 'Cliente'][i] } : { txt: String(m.texto || m.txt || ''), quem: String(m.quem || 'Cliente') });
const CONTAS = (Array.isArray(TX.contas) && TX.contas.length ? TX.contas : ['CONTA DE LUZ', 'BOLETO', 'NOTA FISCAL']).slice(0, 3).map(s => String(s).toUpperCase().slice(0, 14));
while (CONTAS.length < 3) CONTAS.push('BOLETO');
const CAST = {
  voce: { pele: '#f2c49c', camisa: '#0055bf', calca: '#1b2a34', cabelo: '#4a3020', gravata: '#c91a09', estilo: 'curto' },
  cliente: { pele: '#c99067', camisa: '#237841', calca: '#6c6e68', cabelo: '#1b1b1b', gravata: null, estilo: 'curto' },
};
for (const [k, v] of Object.entries(RT.elenco || {})) if (CAST[k] && v && typeof v === 'object') for (const [a, b] of Object.entries(v)) if (a in CAST[k] || a === 'sapato') CAST[k][a] = b;

// ——— linha do tempo (tempos-base; cena desligada some e o resto anda para trás) ———
const BASE = [['abre', 0, 2.4], ['mensagens', 2.4, 4.4], ['emails', 6.8, 4.6], ['contas', 11.4, 4.0], ['espera', 15.4, 3.8], ['noite', 19.2, 4.0],
  ['ordem', 23.2, 4.2], ['agentes', 27.4, 2.8], ['stW', 30.2, 2], ['stF', 32.2, 2], ['stC', 34.2, 2], ['stN', 36.2, 2], ['stE', 38.2, 2], ['ok', 40.2, 4.6], ['sai', 44.8, 3.6], ['fim', 48.4, 4.8]];
const OPC = ['mensagens', 'emails', 'contas', 'espera', 'noite'];
const ON = Object.fromEntries(BASE.map(([k]) => [k, !(OPC.includes(k) && RT.cenas && RT.cenas[k] === false)]));
const B0 = Object.fromEntries(BASE.map(([k, s]) => [k, s])), BD = Object.fromEntries(BASE.map(([k, , d]) => [k, d]));
const START = {}; { let a = 0; for (const [k, , d] of BASE) { START[k] = a; if (ON[k]) a += d; } }
const DUR = START.fim + BD.fim;
const toBase = t => { for (let i = BASE.length - 1; i >= 0; i--) { const [k, s0] = BASE[i]; if (ON[k] && t >= START[k]) return s0 + (t - START[k]); } return t; };
const toAct = tb => { for (let i = BASE.length - 1; i >= 0; i--) { const [k, s0] = BASE[i]; if (tb >= s0) return START[k] + (ON[k] ? tb - s0 : 0); } return tb; };
const sceneOf = tb => { for (let i = BASE.length - 1; i >= 0; i--) if (tb >= BASE[i][1]) return BASE[i][0]; return 'abre'; };
const prevOn = k => { const i = BASE.findIndex(b => b[0] === k); for (let j = i - 1; j >= 0; j--) if (ON[BASE[j][0]]) return BASE[j][0]; return null; };
// momentos-chave (tempo-base)
const K = { sendAt: 26.7, collapse: 10.3, tent: 13.25, tentOff: 14.5, press: 42.95, confirm: 43.0 };

// ——— render ———
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(2); renderer.setSize(W, H);
renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.15;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.getElementById('stage').appendChild(renderer.domElement);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(36, W / H, .5, 3000);
const post = makePost(renderer, scene, camera, W, H, { ssaa: 2, ao: true, aoRadius: 3.5, aoThickness: 3, aoAmt: .9 });
post.bloom.strength = .16; post.bloom.threshold = 1.25;
const VG = post.vig.uniforms; VG.amt.value = .34; VG.warm.value = -.35; VG.contrast.value = .26; VG.sat.value = 1.1;

const set = await buildSet(scene, renderer, RT);
const FL = set.FL, DT = DESK.top;
const OWN_D = V(-7, FL, -1.4);    // o lugar do dono: atrás da mesa, de frente para a câmera; o monitor olha para ele

// ——— elenco ———
const voce = makePerson(CAST.voce); scene.add(voce.root);
const cliente = makePerson(CAST.cliente); scene.add(cliente.root);
const mbTex = (() => { const c = document.createElement('canvas'); c.width = 340; c.height = 200; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.font = '700 150px Fredoka'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('mb', 170, 108); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
const AG = [0, 1, 2, 3].map(() => { const a = makeAgent(mbTex); scene.add(a.root); a.rest = a.parts.map(p => p.position.clone()); return a; });
// postos: 0 WhatsApp (ao lado do celular), 1 financeiro (quadro de contas), 2 CRM (quadro de clientes), 3 navegador/Gmail (monitor)
const POST = [{ p: V(23.0, 0, -7.5), ry: Math.PI / 2 }, { p: V(11.2, FL, -6.6), ry: -.6 }, { p: V(-10.2, FL, -7.0), ry: .6 }, { p: OWN_D.clone(), ry: 0 }];

// ——— adereços que se mexem ———
const PHONE_LAUNCH = V(PHONE.x, PHONE.y + .6, PHONE.z - 2);
const env = [];   // e-mails: ladrilho branco 2×3 + lacre vermelho + selo azul
const TOWER = V(1.0, FL, -6.0);
for (let i = 0; i < 22; i++) {
  const g = new THREE.Group(); const b = brick(2, 3, COL.white, { h: PLATE, tile: true }); g.add(b);
  const s = mesh(roundGeo(.5, .12, { tile: true }), i % 4 === 0 ? COL.red : '#d6534a'); s.position.set(0, PLATE, 0); g.add(s);
  const st = mesh(brickGeo(1, 1, .1, { tile: true }), COL.blue); st.position.set(.45, PLATE, -1); st.scale.set(.7, 1, .7); g.add(st);
  scene.add(g); env.push(g);
}
const coins = [...Array(12)].map(() => { const m = round(.5, COL.yellow, { h: PLATE }); scene.add(m); return m; });
const COINS_AT = V(12.6, FL, -8.6);
const crmTile = brick(2, 3, '#7a3fb0', { h: PLATE, tile: true }); scene.add(crmTile);
const confetti = [...Array(26)].map((_, i) => { const m = (i % 3 ? plate(1, 1, [COL.red, COL.yellow, COL.mb, COL.green, COL.white, COL.orange][i % 6]) : plate(1, 2, [COL.yellow, COL.red, COL.mb][i % 3])); scene.add(m); return m; });
const zz = [0, 1, 2].map(() => { const g = new THREE.Group(); const m = plastic(COL.white);
  const top = new THREE.Mesh(new THREE.BoxGeometry(1.3, .32, .32), m); top.position.y = .6; const bot = top.clone(); bot.position.y = -.6;
  const dg = new THREE.Mesh(new THREE.BoxGeometry(.32, 1.55, .32), m); dg.rotation.z = -.82; g.add(top, bot, dg); g.traverse(o => { if (o.isMesh) o.castShadow = true; }); scene.add(g); return g; });
const bang = new THREE.Group(); { const c = brick(1, 1, COL.red, { h: 1.6, tile: true }); c.position.y = .8; const d = round(.5, COL.red, { h: PLATE, tile: true }); bang.add(c, d); } scene.add(bang);
const steam = [...Array(6)].map(() => { const m = round(.5, '#e8eef3', { h: PLATE, trans: true }); scene.add(m); return m; });
const BUBBLE = [0, 1, 2].map(() => { const m = round(.5, '#ffffff', { h: PLATE, tile: true }); scene.add(m); return m; });

// papéis reais (contas): folhas finas com uma leve curva; a terceira cai por cima do dono e vira uma "barraca"
const sheets = [[26, 37], [26, 12], [12, 26]].map(([w, l], i) => {
  const c = document.createElement('canvas'); c.width = 520; c.height = Math.round(520 * l / w); S.paperBill(c.getContext('2d'), c.width, c.height, CONTAS[i], i + 3);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const geo = new THREE.PlaneGeometry(w, l, 24, 24); geo.rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: t, roughness: .85, side: THREE.DoubleSide })); m.castShadow = m.receiveShadow = true;
  m.userData.base = geo.attributes.position.array.slice(); m.userData.w = w; m.userData.l = l; scene.add(m); return m;
});
const SHEET_REST = [{ p: V(-40, .06, -6), ry: .4 }, { p: V(42, .06, 24), ry: -.3 }, { p: V(0, 0, 17), ry: 0 }];
const TENT_AT = V(0, 0, 17);   // onde o dono fica e a folha cai em cima dele
function bendSheet(m, tent, curl) {   // tent 0..1: vira barraca com pico na cabeça do dono; curl: ondula as pontas
  const a = m.geometry.attributes.position, b = m.userData.base, hw = m.userData.w / 2;
  for (let i = 0; i < a.count; i++) {
    const x = b[i * 3], z = b[i * 3 + 2], r = Math.abs(x) / hw;
    const tentY = Math.max(.1, 11.2 * (1 - Math.pow(r, .8)) * (1 - .15 * Math.abs(z) / (m.userData.l / 2)));
    a.array[i * 3 + 1] = lerp(curl * (r * r * .8 + Math.sin(z * .3) * .2), tentY, tent);
  }
  a.needsUpdate = true; m.geometry.computeVertexNormals();
}

// xícara (topo, para o vapor de peças)
const cupBox = new THREE.Box3(); scene.traverse(o => { if (o.name === 'tea_set_01_cup_small_01') cupBox.setFromObject(o); });
const CUP_TOP = cupBox.isEmpty() ? V(CUP.x, 8, CUP.z) : V((cupBox.min.x + cupBox.max.x) / 2, cupBox.max.y, (cupBox.min.z + cupBox.max.z) / 2);

// ——— física pré-simulada: a torre de e-mails desaba (gravidade de brinquedo, quique ~0,3, atrito, deita no chão) ———
const TOWER_N = env.length, ENV_H = PLATE;
const slotOf = i => V(TOWER.x + (hash(i * 3.1) - .5) * .35, TOWER.y + i * ENV_H, TOWER.z + (hash(i * 7.7) - .5) * .35);
const slotYaw = i => (hash(i * 1.9) - .5) * .5;
const staticGround = (x, z) => {
  if (x > DESK.x - 3 && x < DESK.x + 3 && z > DESK.z - 1.5 && z < DESK.z + 1.5) return DT;
  if (x > -14 && x < 14 && z > WALL_Z - .5 && z < WALL_Z + .5) return 99;
  return (Math.abs(x) < 14 && z > -11 && z < 10) ? FL : (Math.abs(x) < 16 && Math.abs(z) < 12) ? TOP : 0;
};
const SIM = (() => {
  const R = mulberry(17), G = 260, DTs = 1 / 240, N = Math.round(1.8 / DTs), out = [];
  const dir = V(.35, 0, 1).normalize(), side = V(1, 0, -.35).normalize();
  const st = env.map((_, i) => {
    const p = slotOf(i).add(V(0, ENV_H / 2, 0)), hgt = i * ENV_H;
    const v = dir.clone().multiplyScalar(2.5 + hgt * 2.3 + R() * 2).addScaledVector(side, (R() - .5) * 7).add(V(0, R() * 4, 0));
    return { p, v, q: new THREE.Quaternion().setFromEuler(new THREE.Euler(0, slotYaw(i), 0)), w: V((R() - .5) * 10, (R() - .5) * 7, (R() - .5) * 10), rest: false, still: 0, land: null, delay: (TOWER_N - 1 - i) * .006 };
  });
  const half = V(1, ENV_H / 2, 1.5), corners = [-1, 1].flatMap(a => [-1, 1].flatMap(b => [-1, 1].map(c => V(a * half.x, b * half.y, c * half.z))));
  const _v = V(0, 0, 0), _q = new THREE.Quaternion();
  for (let f = 0; f <= N; f++) {
    if (f % 5 === 0) out.push(st.map(s => [s.p.x, s.p.y, s.p.z, s.q.x, s.q.y, s.q.z, s.q.w]));   // 48 amostras/s
    st.forEach((s, i) => {
      if (s.rest || f * DTs < s.delay) return;
      s.v.y -= G * DTs; s.p.addScaledVector(s.v, DTs);
      const wl = s.w.length(); if (wl > 1e-5) { _q.setFromAxisAngle(_v.copy(s.w).divideScalar(wl), wl * DTs); s.q.premultiply(_q); }
      let low = Infinity, lc = null; for (const c of corners) { const w = c.clone().applyQuaternion(s.q).add(s.p); if (w.y < low) { low = w.y; lc = w; } }
      const gy = staticGround(lc.x, lc.z);
      if (gy > 50) { s.v.z = Math.abs(s.v.z) * .4; s.p.z += .05; return; }   // bateu na parede
      if (low < gy) {
        if (s.land === null) s.land = f * DTs;
        s.p.y += gy - low; if (s.v.y < 0) s.v.y *= -.3; s.v.x *= .9; s.v.z *= .9; s.w.multiplyScalar(.8);
        const up = V(0, 1, 0).applyQuaternion(s.q), tgt = V(0, Math.sign(up.y) || 1, 0);
        const ax = new THREE.Vector3().crossVectors(up, tgt); const ang = Math.asin(clamp(ax.length(), 0, 1));
        if (ang > 1e-4) { _q.setFromAxisAngle(ax.normalize(), ang * .2); s.q.premultiply(_q); }
        if (s.v.length() < 1.0 && Math.abs(up.y) > .98) { if (++s.still > 8) { s.rest = true; const e = new THREE.Euler().setFromQuaternion(s.q, 'YXZ'); s.q.setFromEuler(new THREE.Euler(0, e.y, 0)); s.p.y = gy + ENV_H / 2; } }
      }
    });
  }
  // depois: quem caiu por cima de outro sobe (empilha), aos poucos a partir do instante em que tocou o chão
  const fin = out[out.length - 1], dy = fin.map(() => 0), order = st.map((s, i) => i).sort((a, b) => (st[a].land ?? 9) - (st[b].land ?? 9));
  order.forEach((i, n) => { for (let m = 0; m < n; m++) { const j = order[m]; if (Math.abs(fin[i][0] - fin[j][0]) < 1.8 && Math.abs(fin[i][2] - fin[j][2]) < 2.2 && Math.abs(fin[i][1] + dy[i] - fin[j][1] - dy[j]) < ENV_H * .9) dy[i] = Math.max(dy[i], fin[j][1] + dy[j] + ENV_H - fin[i][1]); } });
  out.forEach((fr, f) => fr.forEach((b, i) => { b[1] += dy[i] * ss(seg(f / 48, (st[i].land ?? 0) - .05, (st[i].land ?? 0) + .1)); }));
  return out;
})();
const simAt = (i, ts) => { const f = Math.min(SIM.length - 1, Math.max(0, Math.round(ts * 48))); return SIM[f][i]; };
const ENV_REST = env.map((_, i) => SIM[SIM.length - 1][i]);

// ——— caminhar por waypoints (anda a 12 qps; pula degraus) ———
function pathAt(pts, u) {
  const L = [0]; for (let i = 0; i < pts.length - 1; i++) L.push(L[i] + pts[i].distanceTo(pts[i + 1]));
  const s = u * L[L.length - 1]; let i = 0; while (i < pts.length - 2 && s > L[i + 1]) i++;
  const a = pts[i], b = pts[i + 1], k = (s - L[i]) / Math.max(1e-6, L[i + 1] - L[i]);
  const p = a.clone().lerp(b, k); if (Math.abs(b.y - a.y) > .15) p.y = Math.max(a.y, b.y) * 1 + Math.sin(k * Math.PI) * 1.2 - (1 - k) * (Math.max(a.y, b.y) - a.y) - k * (Math.max(a.y, b.y) - b.y);
  return { p, dir: b.clone().sub(a), dist: s };
}
function walk(P, pts, t, t0, t1, stride = 2.4) {
  const u = seg(t, t0, t1), r = pathAt(pts, u); P.x = r.p.x; P.y = r.p.y; P.z = r.p.z;
  if (t > t0 && t < t1) { Object.assign(P, walkPose(r.dist / stride * Math.PI * 2, .6)); P.ry = Math.atan2(r.dir.x, r.dir.z); return true; }
  if (t >= t1) P.ry = Math.atan2(r.dir.x, r.dir.z);
  return false;
}
const typing = f => ({ armL: [-1.05 + (f % 2) * .14, .1], armR: [-1.05 + ((f + 1) % 2) * .14, .1], nod: .22 });
const blinkAt = (t, s) => Math.floor(t * 12 + s * 7) % 41 < 2;

// ——— o dono: cada cena sabe onde ele começa; entre cenas ele caminha do fim da anterior ———
const PH_KEY = (lx, lz) => V(PHONE.x + lx, PHONE.y, PHONE.z + lz);   // ponto na tela do celular (coordenadas locais)
const canv2loc = (cx, cy) => [-PHONE.w / 2 + cx / 720 * PHONE.w, -PHONE.l / 2 + cy / 1536 * PHONE.l];
const SEND = PH_KEY(...canv2loc(620, 1536 - 700 + 111)), BTN = PH_KEY(...canv2loc(S.APPROVAL_BTN.x + 245, S.APPROVAL_BTN.y + 10));
const EDGE = V(14.8, TOP, 2), EM = V(4.6, FL, 2.2), WATCH = V(22.5, 0, 7.5), REST = V(24.6, 0, -17.8);
const RUN_TO_PHONE = [V(-2.5, FL, -1.8), V(12, FL, -1.8), V(15.5, TOP, 4.5), V(24.2, 0, 5.2), V(26.2, PHONE.y, 5.2)];
function ownerScene(k, u) {
  const P = { x: OWN_D.x, y: OWN_D.y, z: OWN_D.z, ry: 0, e: 'neutral', blink: false }, f = Math.round(u * 12);
  switch (k) {
    case 'abre': Object.assign(P, typing(f), { e: 'tired' }); if (u > 1.4 && u < 1.9) { P.nod = -.05; P.look = .25; } break;
    case 'mensagens':
      if (u < .55) { Object.assign(P, typing(f), { e: 'tired' }); if (u > .25) { P.look = .9; P.e = 'surprised'; } break; }
      if (walk(P, [OWN_D, V(-2.5, FL, -1.8), V(12, FL, -1.8), EDGE], u, .55, 1.6, 2.2)) { P.e = 'worried'; break; }
      P.x = EDGE.x; P.y = EDGE.y; P.z = EDGE.z; P.ry = Math.PI / 2; P.nod = -.25;
      { const ph = Math.floor((u - 1.6) * 3) % 2; P.e = ph ? 'alarm' : 'worried'; P.armL = ph ? [-.3, 2.6] : [-2.5, .5]; P.armR = ph ? [-.3, 2.6] : [-2.5, .5]; if (!ph) P.nod = .1; P.bob = ph ? .25 : 0; }
      break;
    case 'emails': {
      const fromP = [EDGE, V(10, FL, 2.2), EM];
      if (walk(P, fromP, u, 0, .7, 2.2)) { P.e = 'worried'; break; }
      const c = K.collapse - B0.emails;
      if (u < c) { P.x = EM.x; P.y = EM.y; P.z = EM.z; P.ry = Math.atan2(TOWER.x - EM.x, TOWER.z - EM.z); P.nod = -.45 - seg(u, .7, c) * .25; P.e = 'worried'; P.armL = P.armR = [-.2, .3 + seg(u, 2.2, c) * .5]; P.look = Math.sin(f * 1.7) * .05; break; }
      const j = seg(u, c, c + .4), p = EM.clone().lerp(V(6.6, FL, 5.6), eo(j)); P.x = p.x; P.y = p.y + Math.sin(j * Math.PI) * 1.6; P.z = p.z; P.ry = Math.atan2(TOWER.x - EM.x, TOWER.z - EM.z) + .6 * ss(seg(u, c + .6, c + 1));
      const drop = ss(seg(u, c + .7, c + 1.1)); P.e = drop > .5 ? 'tired' : 'alarm'; P.armL = P.armR = [lerp(-.3, -.1, drop), lerp(2.7, .1, drop)]; P.nod = lerp(-.4, .45, drop);
      break; }
    case 'contas': {
      if (walk(P, [V(6.6, FL, 5.6), V(4, FL, 9.5), V(2, TOP, 11.6), V(1, 0, 13.6), TENT_AT], u, 0, .85, 2.2)) { P.e = 'worried'; break; }
      P.x = TENT_AT.x; P.y = 0; P.z = TENT_AT.z; P.ry = .25; const tl = K.tent - B0.contas, to = K.tentOff - B0.contas;
      if (u < tl) { P.nod = -.55; P.e = 'surprised'; P.armL = P.armR = [-.2, .4 + Math.sin(f) * .1]; }
      else if (u < to + .2) { P.e = 'alarm'; P.armL = P.armR = [-.1, 2.9 + (f % 2) * .15]; P.bob = (f % 3) * .1; }   // empurra a folha por baixo
      else { P.e = 'tired'; const dr = ss(seg(u, to + .2, to + .6)); P.armL = P.armR = [0, lerp(2.6, .12, dr)]; P.nod = .35 * dr; P.lean = .12 * dr; }
      break; }
    case 'espera': {
      if (walk(P, [TENT_AT, V(1, 0, 13.6), V(0, TOP, 11.4), V(-1.5, FL, 4), V(-2.4, FL, -1.8), OWN_D], u, 0, .75, 2.2)) { P.e = 'worried'; break; }
      Object.assign(P, typing(f)); P.armL = [-1.05 + (f % 2) * .3, .1]; P.armR = [-1.05 + ((f + 1) % 2) * .3, .1];   // digita rápido
      P.e = 'worried'; P.look = Math.floor(u * 1.6) % 2 ? -.75 : 0; P.nod = P.look ? 0 : .22;
      break; }
    case 'noite': {
      const sl = ss(seg(u, 1.6, 2.1)); Object.assign(P, typing(Math.round(u * 6)));
      P.e = sl > .5 ? 'sleep' : 'tired'; P.nod = lerp(.22, .42, sl); P.lean = .12 * sl; if (sl > 0) { P.armL = P.armR = [lerp(-1.05, -1.25, sl), .1]; } P.blink = u > 1.2 && u < 1.6 && f % 3 === 0; P.bob = (Math.floor(u * 3) % 2) * .12 * sl; P.tilt = Math.sin(Math.floor(u * 4) * 1.3) * .08 * sl;
      break; }
    case 'ordem': {
      if (u < .45) { P.e = u < .15 ? 'sleep' : 'surprised'; P.nod = u < .15 ? .6 : -.2; P.lean = u < .15 ? .22 : 0; P.armL = P.armR = [-1.1, .1]; P.look = u > .2 ? .7 : 0; break; }
      if (walk(P, [OWN_D, ...RUN_TO_PHONE], u, .45, 1.75, 2.6)) { P.e = 'happy'; P.lean = .18; break; }
      const ty = 3.15, sd = K.sendAt - B0.ordem - .08;
      if (u < ty) {   // pula de tecla em tecla
        const hop = Math.floor((u - 1.75) * 6), hk = ((u - 1.75) * 6) % 1, A = PH_KEY(-3 + hash(hop) * 6, 3.6 + hash(hop + 9) * 3.2), Bp = PH_KEY(-3 + hash(hop + 1) * 6, 3.6 + hash(hop + 10) * 3.2);
        const p = A.clone().lerp(Bp, ss(hk)); P.x = p.x; P.y = p.y + Math.sin(hk * Math.PI) * 1.4; P.z = p.z; P.ry = Math.PI; P.e = 'happy'; P.armL = P.armR = [-.4, .9 + Math.sin(hk * Math.PI) * .9]; P.legs = [-.3 * Math.sin(hk * Math.PI), .3 * Math.sin(hk * Math.PI)]; P.nod = .3; break; }
      const last = PH_KEY(-3 + hash(Math.floor((ty - 1.75) * 6)) * 6, 3.6 + hash(Math.floor((ty - 1.75) * 6) + 9) * 3.2);
      const j = seg(u, ty, sd), p = last.clone().lerp(SEND, ss(j)); P.x = p.x; P.y = p.y + Math.sin(j * Math.PI) * 2.4; P.z = p.z; P.ry = Math.PI - .5;
      P.armL = P.armR = [-.2, 2.2 * (1 - j) + .4]; P.e = 'happy';
      if (u >= sd) { const s2 = seg(u, sd, sd + .3); P.y = SEND.y + Math.max(0, Math.sin(s2 * Math.PI)) * .3; P.e = 'proud'; P.armL = P.armR = [-.2, 2.6]; }
      break; }
    case 'agentes': P.x = SEND.x; P.y = SEND.y; P.z = SEND.z; P.ry = -.9; P.e = u < .8 ? 'surprised' : 'happy'; P.armL = P.armR = [-.2, 2.6 + (f % 2) * .2]; P.look = -.4; P.nod = -.2; break;
    case 'stW': case 'stF': case 'stC': case 'stN': case 'stE': {
      if (k === 'stW' && walk(P, [SEND, PH_KEY(-4.2, 6.5), V(23.6, 0, 7.5), WATCH], u, 0, .9, 2.2)) { P.e = 'happy'; break; }
      P.x = WATCH.x; P.y = WATCH.y; P.z = WATCH.z; P.ry = .5; P.e = 'happy'; P.armL = P.armR = [.15, .55]; P.look = Math.sin(Math.floor(u * 1.5) * 2.1) * .5; P.blink = blinkAt(u, 3);
      break; }
    case 'ok': {
      if (walk(P, [WATCH, V(24.2, 0, 7.8), V(25.9, PHONE.y, 7.8), V(BTN.x, PHONE.y, 7.8), BTN], u, 0, 1.6, 2.4)) { P.e = 'neutral'; break; }
      const pr = K.press - B0.ok;
      P.x = BTN.x; P.y = BTN.y; P.z = BTN.z; P.ry = .35;
      if (u < pr - .35) { P.e = 'neutral'; P.nod = .35; P.look = -.2; P.armL = P.armR = [-.2, .2]; P.blink = blinkAt(u, 5); }
      else if (u < pr) { const j = seg(u, pr - .35, pr); P.y += Math.sin(j * Math.PI) * 1.8; P.legs = [-.5, -.5]; P.armL = P.armR = [-.4, 1.6]; P.e = 'happy'; }
      else { const j = seg(u, pr + .25, pr + .55); P.y += Math.sin(j * Math.PI) * 1.0; P.e = 'proud'; P.armL = P.armR = [-.15, 2.5 + (f % 2) * .12]; P.nod = -.15; }
      break; }
    case 'sai': case 'fim': {
      if (k === 'sai' && walk(P, [BTN, PH_KEY(0, -8.8), V(PHONE.x, 0, -11.2), REST], u, 0, 2.3, 2.4)) { P.e = 'happy'; break; }
      const sit = k === 'fim' ? 1 : ss(seg(u, 2.35, 2.9)); P.x = REST.x; P.y = 0; P.z = REST.z; P.ry = .6; P.sit = sit; P.lean = -.18 * sit;
      P.e = 'happy'; P.armL = P.armR = [.35 * sit, .35]; P.nod = -.12 * sit; P.blink = blinkAt(u, 8);
      if (k === 'fim' && u > 1.8 && u < 3.2) P.armR = [-.2, 2.5 + (f % 2) * .25];   // acena
      break; }
  }
  return P;
}
const END = {}; for (const [k] of BASE) { const P = ownerScene(k, BD[k] - 1e-3); END[k] = V(P.x, P.y, P.z); }
function ownerAt(tb) {
  const k = sceneOf(tb), u = q12(tb) - B0[k], P = ownerScene(k, u), pk = prevOn(k);
  if (pk && ['espera', 'noite', 'ordem', 'emails', 'contas', 'ok'].includes(k)) {   // cena anterior desligada: anda do fim da anterior até o começo desta
    const p0 = ownerScene(k, 0), pe = END[pk];
    if (pe.distanceTo(V(p0.x, p0.y, p0.z)) > 1.5 && u < .6) { const Q = {}; walk(Q, [pe, V(p0.x, p0.y, p0.z)], u, 0, .6, 2.4); return Object.assign(P, Q, { e: 'neutral' }); }
  }
  return P;
}

// ——— agentes: montagem (peças voam do celular e encaixam) e trabalho ———
const ASM0 = B0.agentes + .25;
const partT = (i, j) => ASM0 + i * .12 + j * .22;
function agentsAt(tb, t) {
  const tq = q12(tb), f = Math.round(tq * 12);
  AG.forEach((a, i) => {
    const on = tb >= ASM0 + i * .12; a.root.visible = on; if (!on) return;
    const st = POST[i]; const P = { x: st.p.x, y: st.p.y, z: st.p.z, ry: st.ry, blink: blinkAt(tq, 11 + i), glow: 2.2 };
    const k = sceneOf(tb);
    // trabalho de cada um (12 qps)
    const tap = (f + i * 3) % 6 < 3;
    if (i === 0) { P.armR = [-1.3 + (tap ? .3 : 0), .1]; P.armL = [-.9, .1]; P.nod = .2; if (k === 'stW') P.look = Math.sin(f * .7) * .15; }
    if (i === 1) { const c = ((tq - B0.stF) * 1.6) % 1; P.armL = P.armR = [lerp(-1.4, -.6, Math.abs(Math.sin(c * Math.PI))), .15]; P.look = -.3; }
    if (i === 2) { P.armR = [-1.9 + (tap ? .25 : 0), .1]; P.armL = [-.2, .1]; P.look = .3; }
    if (i === 3) { Object.assign(P, typing(f + 1)); if (k === 'stE') { P.ry = 2.6; P.armL = P.armR = [-2.4 + (f % 2) * .4, .6]; P.nod = -.1; } }
    if (k === 'agentes' && tb < B0.agentes + 2.2) { P.armL = P.armR = [0, .1]; }
    if (tb >= K.confirm && tb < K.confirm + 1.2) { P.armL = P.armR = [-.2, 2.5 + (f % 2) * .2]; P.bob = (f % 2) * .25; }   // comemoram o OK
    if (k === 'sai' || k === 'fim') P.glow = 3.2;
    a.pose(P); a.root.updateMatrixWorld(true);
    // montagem
    a.parts.forEach((p, j) => {
      const t0 = partT(i, j), u = clamp((tb - t0) / .45);
      p.visible = tb >= t0;
      if (u >= 1) { p.position.copy(a.rest[j]); const fr = Math.floor((tb - t0 - .45) * 24); if (fr >= 0 && fr < 4) p.position.y += .35 * (1 - fr / 4); return; }
      const uq = clamp((q12(tb) - t0) / .45);
      const start = p.parent.worldToLocal(PHONE_LAUNCH.clone()), end = a.rest[j];
      p.position.copy(start).lerp(end, uq); p.position.y += Math.sin(uq * Math.PI) * 9 / (a.root.scale.x || 1);
      p.rotation.x += (1 - uq) * 4; p.rotation.y += (1 - uq) * 6;
    });
  });
}

// ——— câmera (anda a cada quadro; enquadramento novo a cada ≤ 2,2 s; transições = movimento rápido, sem corte) ———
const sph = (tg, d, yaw, pitch) => { const y = THREE.MathUtils.degToRad(yaw), p = THREE.MathUtils.degToRad(pitch); return tg.clone().add(V(Math.sin(y) * Math.cos(p) * d, Math.sin(p) * d, Math.cos(y) * Math.cos(p) * d)); };
const SH = [];
const shot = (t0, a, b, o = {}) => SH.push({ t0, a, b: { ...a, ...b }, ...o });
const OWN = 'own';
// [alvo, distância, guinada°, inclinação°, fov]
shot(0.0, { tg: [-7, 6.8, -1.4], d: 24, yaw: 24, pitch: 13, fov: 32 }, { d: 20, yaw: 12, pitch: 15 }, { ap: 650 });
shot(1.2, { tg: [12, 3, -1], d: 50, yaw: 74, pitch: 22, fov: 44 }, { d: 44, yaw: 66, pitch: 25 }, { ap: 360, focus: [22, 1, 0] });
shot(2.4, { tg: [29, 1, -.6], d: 40, yaw: 0, pitch: 87, fov: 34 }, { d: 37, yaw: -3, pitch: 79 }, { ap: 300 });
shot(4.2, { tg: [21, 5, 1.6], d: 24.5, yaw: -78, pitch: 8, fov: 42 }, { d: 21, yaw: -68, pitch: 10 }, { ap: 600, focus: [14.8, 6.5, 2] });
shot(5.6, { tg: [14.8, 7.2, 2], d: 19.2, yaw: 78, pitch: 12, fov: 36 }, { d: 16.6, yaw: 68, pitch: 14 }, { ap: 650 });
shot(6.8, { tg: [10, 6, -2], d: 50, yaw: 72, pitch: 20, fov: 44 }, { d: 45, yaw: 64, pitch: 22 }, { ap: 380, focus: [4, 4, -3] });
shot(8.6, { tg: [2, 5.5, -4], d: 30, yaw: 42, pitch: 2, fov: 48 }, { d: 27, yaw: 36, pitch: 3 }, { ap: 550, focus: [1.2, 6, -6] });
shot(10.2, { tg: [3, 3, -1], d: 47.2, yaw: 28, pitch: 24, fov: 44 }, { d: 43.8, yaw: 32, pitch: 26 }, { ap: 500, shake: K.collapse });
shot(11.4, { tg: [0, 0, 6], d: 95, yaw: 12, pitch: 58, fov: 44 }, { d: 86, yaw: 8, pitch: 60 }, { ap: 260, focus: [0, 4, 14] });
shot(13.2, { tg: [0, 4, 17], d: 31.5, yaw: 34, pitch: 12, fov: 40 }, { d: 28, yaw: 42, pitch: 12 }, { ap: 600 });
shot(14.5, { tg: [0, 6.4, 17], d: 19.2, yaw: -12, pitch: 6, fov: 36 }, { d: 16.6, yaw: -20, pitch: 7 }, { ap: 650 });
shot(15.4, { tg: [-2.5, 6.6, 4], d: 26.2, yaw: -118, pitch: 9, fov: 38 }, { d: 23.6, yaw: -110, pitch: 9 }, { ap: 600, focus: [-1.5, 6.8, 4.8] });
shot(17.2, { tg: [CLOCK.x - 1.5, CLOCK.y, CLOCK.z], d: 17.5, yaw: -14, pitch: 2, fov: 34 }, { d: 14.9, yaw: -6 }, { ap: 600, focus: [CLOCK.x, CLOCK.y, CLOCK.z] });
shot(18.2, { tg: [-7, 6.8, -1.4], d: 19, yaw: -26, pitch: 14, fov: 34 }, { d: 17, yaw: -18, pitch: 16 }, { ap: 650 });
shot(19.2, { tg: [-6, 5.5, -2], d: 46, yaw: 36, pitch: 6, fov: 30 }, { d: 41, yaw: 32, pitch: 7 }, { ap: 420, focus: [-7, 6, -1.8] });
shot(21.2, { tg: [-7, 6.8, -1.4], d: 19, yaw: 16, pitch: 20, fov: 34 }, { d: 16.5, yaw: 8, pitch: 22 }, { ap: 650 });
shot(23.2, { tg: [-7, 7.0, -1.4], d: 18, yaw: -10, pitch: 15, fov: 34 }, { d: 16.5, yaw: -4 }, { ap: 650 });
shot(23.7, { tg: OWN, off: [3, 4, 0], d: 46, yaw: 4, pitch: 24, fov: 44 }, { yaw: -6, pitch: 22 }, { ap: 500 });
shot(24.9, { tg: [29, 1, .3], d: 40, yaw: 0, pitch: 87, fov: 34 }, { d: 37, yaw: 3, pitch: 79 }, { ap: 300 });
shot(26.3, { tg: [29, 1, -.6], d: 37, yaw: 5, pitch: 86, fov: 34 }, { d: 40, yaw: 1, pitch: 79 }, { ap: 300 });
shot(27.4, { tg: [14, 3, -2], d: 48, yaw: 80, pitch: 36, fov: 46 }, { d: 44, yaw: 72, pitch: 32 }, { ap: 340, focus: [6, 3, -4] });
shot(28.8, { tg: [0, 3.5, -5], d: 38.5, yaw: 8, pitch: 9, fov: 46 }, { d: 33.2, yaw: 0, pitch: 10 }, { ap: 480 });
shot(30.2, { tg: [29.3, 1, -.6], d: 40, yaw: 0, pitch: 87, fov: 34 }, { d: 37, yaw: -3, pitch: 79 }, { ap: 300 });
shot(32.2, { tg: [6.8, 3.3, -9.4], d: 29, yaw: -16, pitch: 6, fov: 36 }, { d: 26, yaw: -8, pitch: 7 }, { ap: 520, focus: [BOARD.ledger.x, BOARD.ledger.y, BOARD.ledger.z] });
shot(34.2, { tg: [-4.6, 3.3, -9.4], d: 29, yaw: -2, pitch: 6, fov: 36 }, { d: 26, yaw: -8, pitch: 7 }, { ap: 520, focus: [BOARD.crm.x, BOARD.crm.y, BOARD.crm.z] });
shot(36.2, { tg: [-7, DT + 1.8, 1.0], d: 12, yaw: 220, pitch: 16, fov: 34 }, { d: 10.5, yaw: 212, pitch: 14 }, { ap: 520, focus: [-7, DT + 1.8, 1.7] });
shot(38.2, { tg: [-4, 2.5, 2], d: 47.2, yaw: 36, pitch: 34, fov: 42 }, { d: 42, yaw: 30, pitch: 32 }, { ap: 420 });
shot(39.3, { tg: [29, 1, -.6], d: 40, yaw: 0, pitch: 87, fov: 34 }, { d: 37, yaw: -2, pitch: 79 }, { ap: 300 });
shot(40.6, { tg: [29, 1, -.4], d: 39, yaw: -2, pitch: 87, fov: 34 }, { d: 36, yaw: 2, pitch: 79 }, { ap: 300 });
shot(42.4, { tg: OWN, off: [0, 4.5, 0], d: 24, yaw: 35, pitch: 26, fov: 40 }, { d: 21, yaw: 22, pitch: 24 }, { ap: 600 });
shot(43.4, { tg: [29, 1, -.4], d: 38, yaw: 4, pitch: 86, fov: 34 }, { d: 36, yaw: 0, pitch: 79 }, { ap: 300 });
shot(44.8, { tg: OWN, off: [0, 4, 0], d: 26.2, yaw: 200, pitch: 16, fov: 40 }, { yaw: 214, pitch: 14 }, { ap: 520 });
shot(46.4, { tg: [10, 2, -6], d: 34, yaw: 30, pitch: 18, fov: 40 }, { d: 118, yaw: 18, pitch: 46 }, { ap: 330, focus: [18, 2, -10], ease: true });
shot(48.4, { tg: [10, 2, -6], d: 118, yaw: 18, pitch: 46, fov: 40 }, { tg: [6, 3, -4], d: 78, yaw: -42, pitch: 34 }, { ap: 260 });
SH.forEach((s, i) => s.t1 = i + 1 < SH.length ? SH[i + 1].t0 : B0.fim + BD.fim);
const ownerPos = tb => { const P = ownerAt(tb); return V(P.x, P.y, P.z); };
function shotState(s, tb, u) {
  const tgOf = o => o.tg === OWN ? ownerPos(tb).add(V(...(o.off || [0, 0, 0]))) : V(...o.tg);
  const a = s.a, b = s.b, k = s.ease ? eio(u) : ss(u) * .3 + u * .7;
  const tg = tgOf(a).lerp(tgOf(b), k), d = lerp(a.d, b.d, k), yaw = lerp(a.yaw, b.yaw, k), pitch = lerp(a.pitch, b.pitch, k), fov = lerp(a.fov, b.fov ?? a.fov, k);
  const pos = sph(tg, d, yaw, pitch);
  const focus = s.focus ? V(...s.focus) : tg;
  return { pos, look: tg, fov, focus, ap: s.ap ?? 600, d };
}
const shotsOn = () => SH.filter(s => ON[sceneOf(s.t0)]);
function camAt(t) {
  const tb = toBase(t), L = shotsOn();
  let i = L.findIndex(s => tb >= s.t0 && tb < s.t1); if (i < 0) i = L.length - 1;
  const s = L[i], c = shotState(s, tb, seg(tb, s.t0, s.t1));
  const tr = .36, ta = toAct(s.t0);   // transição: movimento rápido do plano anterior para este (em tempo real)
  if (i > 0 && t < ta + tr) { const pv = L[i - 1], pc = shotState(pv, toBase(ta - 1e-3), 1), k = eio((t - ta) / tr);
    c.pos = pc.pos.clone().lerp(c.pos, k); c.look = pc.look.clone().lerp(c.look, k); c.fov = lerp(pc.fov, c.fov, k); c.focus = pc.focus.clone().lerp(c.focus, k); c.ap = lerp(pc.ap, c.ap, k); c.d = lerp(pc.d, c.d, k); }
  // respiração de câmera na mão (suave, a cada quadro)
  c.pos.x += Math.sin(t * 1.3) * .05 * c.d / 20; c.pos.y += Math.sin(t * 1.7 + 1) * .04 * c.d / 20;
  if (s.shake !== undefined) { const sh = seg(tb, s.shake, s.shake + .12) * (1 - seg(tb, s.shake + .35, s.shake + .9)), fr = Math.floor(t * 24); c.pos.add(V(hash(fr) - .5, hash(fr + 99) - .5, 0).multiplyScalar(sh * 1.4)); }
  return c;
}

// ——— luz por hora (0 = dia, 1 = noite com a luminária acesa) ———
const nightAt = tb => tb < 19.0 ? 0 : tb < 19.5 ? seg(tb, 19.0, 19.5) : tb < 30.1 ? 1 : tb < 30.5 ? 1 - seg(tb, 30.1, 30.5) : tb < 44.8 ? 0 : .55 * ss(seg(tb, 45.2, 47.6));
const HOURS = [[0, 8.1], [2.4, 9.3], [6.8, 10.5], [11.4, 12.2], [15.4, 13.5], [16.6, 17.2], [19.2, 22.4], [23.2, 23.6], [30.1, 23.9], [30.2, 8.8], [44.8, 17.6], [53.2, 18.4]];
const hourAt = tb => { for (let i = 0; i < HOURS.length - 1; i++) if (tb < HOURS[i + 1][0]) return lerp(HOURS[i][1], HOURS[i + 1][1], seg(tb, HOURS[i][0], HOURS[i + 1][0])); return 18.4; };
const C = (a, b, k) => new THREE.Color(a).lerp(new THREE.Color(b), k);
function light(tb, focus, span) {
  const n = nightAt(tb), k = set.key;
  k.intensity = lerp(3.0, .12, n); k.color.copy(C('#fff4e8', '#9fb4ff', n));
  set.fill.intensity = lerp(.45, .25, n); set.softKey.intensity = lerp(6, .25, n); set.softRim.intensity = lerp(8, 1.6, n); set.softTop.intensity = lerp(4, .15, n);
  scene.environmentIntensity = lerp(.45, .04, n); set.bulb.intensity = n * 14000; set.fill.intensity = lerp(.45, .08, n);
  set.winMat.color.copy(C('#e3ecf6', '#1a2440', Math.min(1, n * 1.4)));
  VG.warm.value = lerp(-.35, -.1, n);
  k.target.position.copy(focus); k.position.copy(focus).add(V(-60, 110, 50)); k.target.updateMatrixWorld();
  Object.assign(k.shadow.camera, { left: -span, right: span, top: span, bottom: -span }); k.shadow.camera.updateProjectionMatrix();
}

// ——— telas, quadros, monitor ———
let lastKey = {};
const redraw = (id, key, obj, fn) => { if (lastKey[id] === key) return; lastKey[id] = key; obj.draw(fn); };
function screensAt(tb) {
  const tq = q12(tb), k = sceneOf(tb), hr = hourAt(tb);
  // celular
  const ph = set.scr;
  if (tb < B0.mensagens + .2 || !ON.mensagens && tb < B0.ordem + .3) redraw('ph', 'lock' + Math.floor(hr * 60), ph, (g, w, h) => S.phoneLock(g, w, h, hr));
  else if (tb < B0.ordem + .3) { const n = clamp((tq - B0.mensagens - .2) / .55, 0, MSGS.length - .001), tot = Math.min(99, Math.floor(6 + Math.max(0, tq - B0.mensagens) * 9));
    redraw('ph', 'n' + n.toFixed(2) + tot + Math.floor(hr * 60), ph, (g, w, h) => S.phoneNotifs(g, w, h, n, MSGS, hr, tot)); }
  else if (tb < B0.stW) { const ty = Math.floor(ORDEM.length * clamp((tq - (B0.ordem + 1.9)) / 1.25)), sent = clamp((tb - K.sendAt) / .6);
    redraw('ph', 'o' + ty + sent.toFixed(2) + (Math.floor(tb * 3) % 2), ph, (g, w, h) => S.phoneOrder(g, w, h, ORDEM, ty, sent, Math.floor(tb * 3) % 2 === 0 || ty < ORDEM.length)); }
  else if (tb < B0.stE + 1.0) { const kk = clamp((tq - B0.stW - .3) * 2.2, 0, 4); redraw('ph', 'c' + kk.toFixed(2), ph, (g, w, h) => S.phoneChat(g, w, h, kk)); }
  else if (tb < B0.ok) { const kk = clamp((tq - B0.stE - 1.05) * 1.5); redraw('ph', 'm' + kk.toFixed(2), ph, (g, w, h) => S.phoneMail(g, w, h, kk)); }
  else { const kk = clamp((tq - B0.ok) * 1.2), pr = clamp((tb - K.press + .05) / .1), done = tb >= K.confirm; redraw('ph', 'a' + kk.toFixed(2) + pr.toFixed(2) + done, ph, (g, w, h) => S.phoneApproval(g, w, h, kk, pr, done)); }
  const n = nightAt(tb); set.scr.mat.emissiveIntensity = lerp(.8, .62, n);
  // monitor
  const ms = set.monS;
  if (tb < B0.noite) redraw('mon', 'mess' + Math.floor(tb * 3), ms, (g, w, h) => S.monMess(g, w, h, Math.floor(tb * 3) / 3));
  else if (tb < B0.ordem + .5) redraw('mon', 'sl' + Math.floor(tb * 6), ms, (g, w, h) => S.monSleep(g, w, h, Math.floor(tb * 6) / 6));
  else if (tb < B0.stN) redraw('mon', 'mb' + Math.floor(tb * 6), ms, (g, w, h) => S.monMB(g, w, h, Math.floor(tb * 6) / 6));
  else if (tb < B0.stE) { const kk = clamp((tq - B0.stN - .2) * 1.2); redraw('mon', 'br' + kk.toFixed(2), ms, (g, w, h) => S.monBrowser(g, w, h, kk)); }
  else if (tb < B0.ok) { const kk = clamp((tq - B0.stE - .1) * .9); redraw('mon', 'ml' + kk.toFixed(2), ms, (g, w, h) => S.monMail(g, w, h, kk)); }
  else redraw('mon', 'mb' + Math.floor(tb * 6), ms, (g, w, h) => S.monMB(g, w, h, Math.floor(tb * 6) / 6));
  ms.mat.emissiveIntensity = lerp(.85, .7, n);
  // quadros
  if (tb < B0.stF) redraw('led', 'mess', set.led, (g, w, h) => S.boardLedger(g, w, h, 0, true));
  else { const kk = clamp((tq - B0.stF - .35) * .9); redraw('led', 'l' + kk.toFixed(2), set.led, (g, w, h) => S.boardLedger(g, w, h, kk, false)); }
  if (tb < B0.stC) redraw('crm', 'mess', set.crm, (g, w, h) => S.boardCRM(g, w, h, 0, true));
  else { const kk = clamp((tq - B0.stC - .5) * 1.4); redraw('crm', 'c' + kk.toFixed(2), set.crm, (g, w, h) => S.boardCRM(g, w, h, kk, false)); }
  set.led.mat.emissiveIntensity = set.crm.mat.emissiveIntensity = n * .25;
  // relógio de parede
  const hrw = hourAt(tb); set.hourH.rotation.z = -(hrw % 12) / 12 * Math.PI * 2; set.minH.rotation.z = -((hrw % 1) * 60) / 60 * Math.PI * 2;
}

// ——— adereços por instante ———
function propsAt(tb, t) {
  const tq = q12(tb), f = Math.round(tq * 12);
  // celular vibrando (mensagens)
  const buzz = ON.mensagens && tb > B0.mensagens + .2 && tb < B0.emails && ((tq - B0.mensagens) % .55) < .25;
  set.phone.position.set(PHONE.x + (buzz ? (f % 2 ? .18 : -.18) : 0), 0, PHONE.z); set.phone.rotation.y = buzz ? (f % 2 ? .015 : -.015) : 0;
  // e-mails: voam do celular para a torre, balançam, desabam (física), depois o agente arruma na bandeja
  const land = i => B0.emails + .45 + i * .13, cT = K.collapse;
  const TRAY = set.tray.position, traySlot = i => V(TRAY.x + (i % 2 ? .75 : -.75), TRAY.y + PLATE * .25 + Math.floor(i / 2) * PLATE, TRAY.z);
  env.forEach((e, i) => {
    const sortT = B0.stE + .25 + i * .055;
    let p, q = null, yaw = slotYaw(i);
    if (tb >= sortT) { const u = clamp((tq - sortT) / .4), r = ENV_REST[i], a = V(r[0], r[1], r[2]), b = traySlot(i); p = a.lerp(b, u); p.y += Math.sin(u * Math.PI) * 5; e.position.copy(p); e.rotation.set(0, lerp(new THREE.Euler().setFromQuaternion(new THREE.Quaternion(r[3], r[4], r[5], r[6]), 'YXZ').y, 0, u), 0); e.visible = true; return; }
    if (!ON.emails) { if (i > 9) { e.visible = false; return; } const r = ENV_REST[i]; e.visible = true; e.position.set(r[0], r[1] - ENV_H / 2, r[2]); e.quaternion.set(r[3], r[4], r[5], r[6]); return; }
    if (tb < land(i) - .5) { e.visible = false; return; }
    e.visible = true;
    if (tb < land(i)) { const u = clamp((tq - land(i) + .5) / .5), a = PHONE_LAUNCH, b = slotOf(i); p = a.clone().lerp(b, u); p.y += Math.sin(u * Math.PI) * 14; e.position.copy(p); e.rotation.set((1 - u) * 5, yaw + (1 - u) * 4, (1 - u) * 2); return; }
    if (tb < cT) { p = slotOf(i); const fr = Math.floor((tb - land(i)) * 24); if (fr < 4) p.y += .35 * (1 - fr / 4);
      const wob = seg(tb, cT - .6, cT) * Math.sin(tb * 30) * .03 * i + seg(tb, cT - 1.2, cT) * .015 * i; p.x += wob; p.z += Math.abs(wob) * .5;
      e.position.copy(p); e.rotation.set(0, yaw, 0); return; }
    const s = simAt(i, tq - cT + 1e-3); e.position.set(s[0], s[1] - ENV_H / 2, s[2]); e.quaternion.set(s[3], s[4], s[5], s[6]);
  });
  // a bandeja aparece montada (encaixa) no começo da arrumação
  { const t0 = B0.stE + .05, u = clamp((tq - t0) / .3); set.tray.visible = tb >= t0; set.tray.position.y = FL + (1 - u) * 6 + (u >= 1 ? 0 : 0); set.tray.rotation.y = (1 - u) * 1.2; }
  // papéis (contas): caem flutuando, um vira barraca sobre o dono, depois tudo some quando o financeiro é lançado
  sheets.forEach((m, i) => {
    const t0 = i === 2 ? K.tent - 1.1 : B0.contas + .2 + i * .4, land = i === 2 ? K.tent : t0 + 1.4, away = B0.stF + .2 + i * .12;
    if (!ON.contas || tb < t0 || tb > away + .7) { m.visible = false; return; }
    m.visible = true; const r = SHEET_REST[i], u = clamp((tq - t0) / (land - t0));
    let p = r.p.clone(), ry = r.ry, rx = 0, rz = 0, tent = 0;
    if (u < 1) { p.y = lerp(42, i === 2 ? 0 : r.p.y, u * u * .6 + u * .4); p.x += Math.sin(u * 7 + i) * 6 * (1 - u); p.z += Math.cos(u * 5 + i) * 4 * (1 - u); rx = Math.sin(u * 6 + i) * .35 * (1 - u); rz = Math.cos(u * 5 + i * 2) * .4 * (1 - u); ry += (1 - u) * 1.2; }
    if (i === 2) {
      tent = tb < K.tent ? 0 : tb < K.tentOff ? 1 : 1 - ss(seg(tq, K.tentOff, K.tentOff + .35));
      if (tb >= K.tent && tb < K.tentOff) { p.y += (f % 3) * .25; rz = (f % 2 ? .03 : -.03); }   // ele empurra por baixo
      if (tb >= K.tentOff) { const s2 = ss(seg(tq, K.tentOff, K.tentOff + .6)); p.z += s2 * 18; p.x -= s2 * 3; ry += s2 * .4; }
    }
    if (tb > away) { const s2 = clamp((tq - away) / .6); p.z += s2 * s2 * 160; p.y += s2 * 3; }
    m.position.copy(p); m.rotation.set(rx, ry, rz); bendSheet(m, tent, i === 2 ? 0 : .6);
  });
  // moedas (financeiro): o agente empilha
  coins.forEach((c, i) => { const t0 = B0.stF + .3 + i * .12, u = clamp((tq - t0) / .3); c.visible = tb >= t0; if (!c.visible) return;
    const a = V(POST[1].p.x - .9, FL + 3.6, POST[1].p.z + .9), b = COINS_AT.clone().add(V(0, i * PLATE, 0)); const p = a.lerp(b, u); p.y += Math.sin(u * Math.PI) * 2.5; c.position.copy(p); c.rotation.set((1 - u) * 6, 0, 0); });
  // cartão da Ana (CRM): voa da mão do agente para o quadro e vira impresso
  { const t0 = B0.stC + .2, u = clamp((tq - t0) / .4); crmTile.visible = tb >= t0 && tb < t0 + .5; const a = V(POST[2].p.x + 1, FL + 3, POST[2].p.z + 1), b = V(BOARD.crm.x, BOARD.crm.y - 1.2, BOARD.crm.z + .2); const p = a.lerp(b, u); p.y += Math.sin(u * Math.PI) * 2; crmTile.position.copy(p); crmTile.rotation.set(Math.PI / 2 * u, 0, 0); }
  // confete de peças quando ele confirma
  confetti.forEach((c, i) => { const t0 = K.confirm + hash(i) * .1, u = (tq - t0); c.visible = u > 0 && u < 2.2; if (!c.visible) return;
    const a = hash(i * 3.3) * Math.PI * 2, sp = 6 + hash(i * 5.1) * 8, vx = Math.cos(a) * sp, vz = Math.sin(a) * sp, vy = 20 + hash(i * 7.7) * 14;
    const tt = Math.min(u, (vy + Math.sqrt(vy * vy + 2 * 90 * 1.5)) / 90); c.position.set(BTN.x + vx * tt, Math.max(PHONE.y, BTN.y + 1.5 + vy * tt - 45 * tt * tt), BTN.z + vz * tt); c.rotation.set(tt * 9 + i, tt * 7, 0); });
  // Z de peças (dormindo)
  zz.forEach((z, i) => { const t0 = B0.noite + 1.6 + i * .4, u = ((tq - t0) % 1.2) / 1.2; z.visible = ON.noite && tb > t0 && tb < B0.ordem + .1; if (!z.visible) return;
    z.position.set(OWN_D.x + .8 + u * 2.2, OWN_D.y + 8.6 + u * 3.5, OWN_D.z + .6); z.scale.setScalar(.8 + u * .9); z.rotation.set(0, 0, Math.sin(u * 3) * .2); });
  // "!" do cliente
  bang.visible = ON.espera && tb > B0.espera + .85 && tb < B0.noite; if (bang.visible) { const pc = cliente.root.position; const u = clamp((tq - B0.espera - .85) / .25); bang.position.set(pc.x, pc.y + 9.6 + (f % 4 < 2 ? .15 : 0), pc.z); bang.scale.setScalar(back(u)); }
  // vapor da xícara (peças translúcidas subindo)
  steam.forEach((s, i) => { const u = ((tq * .5 + i / steam.length) % 1); s.position.set(CUP_TOP.x + Math.sin(u * 5 + i) * .8, CUP_TOP.y + 1 + u * 7, CUP_TOP.z + Math.cos(u * 4 + i) * .5); s.scale.setScalar(1.2 - u * .8); s.visible = u < .92; });
  // bolinhas "digitando…" sobre o agente do WhatsApp
  BUBBLE.forEach((b, i) => { b.visible = tb > B0.stW && tb < B0.stF; b.position.set(POST[0].p.x + (i - 1) * 1.1, 7.2 + (f % 3 === i ? .4 : 0), POST[0].p.z); });
  set.mug.rotation.y = tq * .2;
}

// ——— cliente ———
const CU = V(-1.5, FL, 4.8), CU_RY = Math.atan2(OWN_D.x - CU.x, OWN_D.z - CU.z);
function clientAt(tb) {
  const on = ON.espera && tb >= B0.espera && tb < B0.noite; cliente.root.visible = on; if (!on) return;
  const u = q12(tb) - B0.espera, f = Math.round(u * 12), P = { e: 'mad', blink: blinkAt(u, 4) };
  if (walk(P, [V(8, FL, 9), CU], u, 0, .75, 2.2)) { P.e = 'neutral'; cliente.pose(P); return; }
  Object.assign(P, { x: CU.x, y: CU.y, z: CU.z, ry: CU_RY + (Math.floor(u * 1.5) % 2 ? .5 : 0), armL: [-.75, -.35], armR: [-.75, -.35], legs: [0, f % 4 < 2 ? -.3 : 0], look: Math.floor(u * 1.2) % 2 ? -.4 : .2 });
  cliente.pose(P);
}

// ——— cartão final (por cima do último plano, que continua se mexendo) ———
const ui = document.getElementById('ui').getContext('2d');
function brickIcon(g, x, y, s) {   // ícone azul "mb" como uma peça 2×2 vista de frente (pinos em cima)
  g.save(); g.translate(x, y);
  g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.ellipse(0, s * .62, s * .55, s * .08, 0, 0, 7); g.fill();
  for (const dx of [-.25, .25]) { const gr = g.createLinearGradient(0, -s * .66, 0, -s * .5); gr.addColorStop(0, '#5a9bff'); gr.addColorStop(1, '#1f6feb'); g.fillStyle = gr; g.beginPath(); g.roundRect((dx - .14) * s, -s * .66, s * .28, s * .18, s * .04); g.fill(); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect((dx - .1) * s, -s * .645, s * .08, s * .03); }
  const gr = g.createLinearGradient(0, -s * .5, 0, s * .5); gr.addColorStop(0, '#3d87ff'); gr.addColorStop(1, '#1757c9'); g.fillStyle = gr; g.beginPath(); g.roundRect(-s * .5, -s * .52, s, s * 1.04, s * .1); g.fill();
  g.fillStyle = '#1f6feb'; g.beginPath(); g.roundRect(-s * .5, -s * .52, s, s * .9, s * .1); g.fill();
  g.fillStyle = 'rgba(255,255,255,.22)'; g.beginPath(); g.roundRect(-s * .42, -s * .46, s * .84, s * .12, s * .06); g.fill();
  g.fillStyle = '#fff'; g.font = `700 ${s * .52}px Fredoka`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('mb', 0, -s * .05);
  g.restore();
}
const FALL = [...Array(90)].map((_, i) => ({ x: hash(i * 1.7) * 1060, sp: 300 + hash(i * 2.3) * 480, ph: hash(i * 3.1) * 2200, s: 50 + hash(i * 4.4) * 70, r: (hash(i * 5.5) - .5) * 6,
  c: [COL.red, COL.yellow, COL.mb, COL.green, COL.white, COL.orange][i % 6], w: 1 + (i % 3) }));
function brick2d(g, x, y, s, w, col, rot) {   // peça 2D (vista de frente, pinos em cima) para a chuva do cartão final
  g.save(); g.translate(x, y); g.rotate(rot); const bw = s * w * .5, bh = s * .6;
  g.fillStyle = col; g.beginPath(); g.roundRect(-bw / 2, -bh / 2, bw, bh, s * .08); g.fill();
  for (let k = 0; k < w; k++) { g.beginPath(); g.roundRect(-bw / 2 + (k + .5) * bw / w - s * .14, -bh / 2 - s * .14, s * .28, s * .16, s * .04); g.fill(); }
  g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(-bw / 2, bh / 2 - s * .1, bw, s * .1); g.fillStyle = 'rgba(255,255,255,.28)'; g.fillRect(-bw / 2 + s * .06, -bh / 2 + s * .06, bw - s * .12, s * .07);
  g.restore();
}
function endCard(t) {
  const L = toBase(t) - B0.fim, g = ui, X = 500;
  const step = q12(L), pop = d => { const u = clamp((step - d) / .25); return u <= 0 ? 0 : u < 1 ? .6 + .5 * Math.sin(u * Math.PI * .75) : 1; };
  const al = d => clamp((step - d) / .09);
  const a = ss(clamp(L / .5));
  g.fillStyle = `rgba(12,16,26,${.3 * a})`; g.fillRect(0, 0, W, H);
  // chuva de peças (atrás do painel), a 12 qps como o resto dos brinquedos
  FALL.forEach((b, i) => { const y = ((b.ph + step * b.sp) % 2300) - 180; g.globalAlpha = a; brick2d(g, b.x + Math.sin(step * 2 + i) * 30, y, b.s, b.w, b.c, b.r * step * .3 + i); });
  g.globalAlpha = 1;
  // painel escuro arredondado só atrás dos textos
  const pa = a * .86; g.fillStyle = `rgba(12,16,26,${pa})`; g.beginPath(); g.roundRect(50, 360, 900, 1080, 60); g.fill();
  const bob = i => Math.sin(L * 3.2 + i * 1.1) * 7;
  const item = (d, i, fn) => { const s = pop(d); if (s <= 0) return; g.save(); g.globalAlpha = al(d); g.translate(0, bob(i)); fn(s); g.restore(); };
  item(.1, 0, s => { g.translate(X, 560); g.scale(s, s); g.rotate(Math.sin(L * 2.6) * .06); brickIcon(g, 0, 0, 220); });
  item(.3, 1, s => { g.translate(X, 800); g.scale(s, s); g.fillStyle = '#ffffff'; g.font = '700 132px Fredoka'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('meu-bot', 0, 0); });
  item(.45, 2, s => { g.fillStyle = '#c9d8ee'; g.font = '500 40px Fredoka'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('O sistema operacional agêntico do empresário', X, 900); });
  item(.65, 3, s => { g.translate(X, 1040); const p = 1 + Math.sin(L * 5) * .035; g.scale(s * p, s * p); g.fillStyle = 'rgba(0,0,0,.3)'; g.beginPath(); g.roundRect(-376, -56, 752, 128, 30); g.fill();
    g.fillStyle = '#f2cd37'; g.beginPath(); g.roundRect(-380, -66, 760, 128, 30); g.fill(); g.fillStyle = '#d9b42a'; g.fillRect(-380, 44, 760, 18);
    for (let i = 0; i < 6; i++) { g.fillStyle = '#f5d75a'; g.beginPath(); g.roundRect(-330 + i * 132, -84, 72, 22, 6); g.fill(); }
    g.fillStyle = '#1b2a34'; g.font = '700 56px Fredoka'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('Testar grátis por 3 dias', 0, -4); });
  item(.85, 4, s => { g.fillStyle = '#ffffff'; g.font = '600 44px Fredoka'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('Sem cartão de crédito', X, 1170); });
  item(1.0, 5, s => { g.translate(X, 1262); g.scale(s, s); g.fillStyle = '#ffffff'; g.font = '700 66px Fredoka'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('agentesgrok.com', 0, 0); });
  item(1.15, 6, s => { g.fillStyle = '#c9d8ee'; g.font = '500 32px Fredoka'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('Para Mac com chip Apple (M1 ou mais novo)', X, 1338); });
}
function overlay(t) { ui.clearRect(0, 0, W, H); if (toBase(t) >= B0.fim) endCard(t); }

// ——— quadro ———
function render(t) {
  t = clamp(t, 0, DUR - 1e-4);
  const tb = toBase(t);
  const P = ownerAt(tb); voce.pose(P); voce.root.visible = true;
  clientAt(tb); agentsAt(tb, t); propsAt(tb, t); screensAt(tb);
  const c = camAt(t);
  camera.position.copy(c.pos); camera.fov = c.fov; camera.setViewOffset(W, H, 40, 60, W, H); camera.updateProjectionMatrix(); camera.lookAt(c.look);
  light(tb, c.focus, clamp(c.d * .7, 18, 110));
  post.dof.focus = camera.position.distanceTo(c.focus); post.dof.aper = c.ap; post.dof.maxCoc = 14;
  post.composer.render();
  overlay(t);
}

lastKey = {};
window.DUR = DUR; window.render = render; window.ON = ON; window.toBase = toBase;
render(0);
window.READY = true;
