// papel.js — o palco do motor "Colagem de papel": papel de verdade em 3D (three.js), fotografado de frente.
// Cada peça é um plano levemente abaulado com textura de alfa recortado, a alguns milímetros da parede, que projeta
// sombra. A sombra macia, o desfoque de lente e o borrão de movimento saem de somar N tomadas do mesmo instante com a
// luz, a lente e o relógio da câmera levemente deslocados. As peças andam em 15 poses por segundo; a câmera é contínua.
// Tudo é função pura de t: nada aqui guarda estado de um quadro para o outro.
import * as THREE from './vendor/three.module.js';
export { THREE };

// ——— conta de padaria ———
export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const lerp = (a, b, k) => a + (b - a) * k;
export const seg = (t, a, b) => clamp((t - a) / (b - a));
export const suave = x => { x = clamp(x); return x * x * (3 - 2 * x); };
export const suave5 = x => { x = clamp(x); return x * x * x * (x * (x * 6 - 15) + 10); };
export const sai2 = x => 1 - (1 - clamp(x)) ** 2;
export const sai3 = x => 1 - (1 - clamp(x)) ** 3;
export const entra2 = x => clamp(x) ** 2;
export const acaso = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
export const INF = 1e9, GRAU = Math.PI / 180;

// ——— quadro ———
export const QL = 1080, QA = 1920;
const q = new URLSearchParams(location.search);
const ESC = Math.min(1, innerWidth / QL) || 1;                       // --size 540x960 dá uma prova em meia resolução
const PL = Math.round(QL * ESC), PA = Math.round(QA * ESC);
export const AMOSTRAS = Math.max(1, +q.get('n') || 16);             // tomadas somadas por quadro com a câmera calma; num giro, até 4× isto
const tela = document.getElementById('c');
export const R = new THREE.WebGLRenderer({ canvas: tela, antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
R.setPixelRatio(1); R.setSize(PL, PA, false);
R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFShadowMap;
R.setClearColor(0x050404, 1);
export const cena = new THREE.Scene();
export const FOV = 40, TG = Math.tan(FOV * GRAU / 2);
export const cam = new THREE.PerspectiveCamera(FOV, QL / QA, 0.05, 90);
cena.add(cam);
export const dist = h => h / 2 / TG;                                 // distância da câmera para ver `h` unidades de altura na parede

// ——— luz: uma direcional que acompanha a câmera (faz a sombra) e uma ambiente ———
const AMB = 0.40, DIR = 0.62, LUZ_DIR = new THREE.Vector3(-0.42, 0.55, 1).normalize(), LUZ_L = 17, LUZ_RAIO = 0.95;
const amb = new THREE.AmbientLight(0xfff4e6, AMB * Math.PI); cena.add(amb);
const sol = new THREE.DirectionalLight(0xfffaf0, DIR * Math.PI / LUZ_DIR.z); cena.add(sol, sol.target);
sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048); sol.shadow.bias = -0.0006; sol.shadow.normalBias = 0.012; sol.shadow.radius = 2.2;
const SC = sol.shadow.camera; SC.near = 1; SC.far = LUZ_L + 4.2;
const luzU = new THREE.Vector3(1, 0, 0).cross(LUZ_DIR).normalize(), luzV = new THREE.Vector3().crossVectors(LUZ_DIR, luzU).normalize();

// ——— texturas ———
const TEX = {}, MAT = {};
const anis = Math.min(8, R.capabilities.getMaxAnisotropy());
function acerta(t, cor = true) { if (cor) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = anis; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; return t; }
export async function carrega(nomes) {
  const L = new THREE.TextureLoader();
  await Promise.all(nomes.map(async n => { TEX[n.replace(/\.\w+$/, '')] = acerta(await L.loadAsync('./assets/' + n)); }));
  const f = TEX.fibra; f.colorSpace = THREE.NoColorSpace; f.wrapS = f.wrapT = THREE.RepeatWrapping; f.channel = 1;
  for (const n of Object.keys(TEX)) if (n.startsWith('liso-')) TEX[n].wrapS = TEX[n].wrapT = THREE.RepeatWrapping;
}
export const tex = n => { if (!TEX[n]) throw new Error('falta a textura ' + n); return TEX[n]; };
export function registra(nome, t) { TEX[nome] = acerta(t); t.name = nome; return t; }
function material(t, o = {}) {
  const chave = t.uuid + (o.cor || '') + (o.liso ? 'L' : '');
  return MAT[chave] ||= new THREE.MeshLambertMaterial({ map: t, alphaTest: o.liso ? 0 : 0.5, side: THREE.DoubleSide, bumpMap: TEX.fibra, bumpScale: o.relevo ?? 1.6, color: o.cor || 0xffffff });
}

// ——— peças impressas na hora (o texto vem do roteiro): polígono cortado a tesoura, papel liso e tinta ———
export const PXU = 220;                                              // pixels de textura por unidade do mundo
const padroes = {};
export function folhaImpressa(nome, larg, alt, desenha, o = {}) {
  const w = Math.round(larg * PXU), h = Math.round(alt * PXU), cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const g = cv.getContext('2d'), s = o.semente ?? (nome.length * 7.3 + larg * 3.1), j = (o.torto ?? 0.02) * PXU, m = 3;
  const P = o.forma ? o.forma(w, h) : [[m, m], [w - m, m], [w - m, h - m], [m, h - m]];
  g.beginPath(); P.forEach(([x, y], i) => { const X = x + (acaso(s + i * 2.1) - .5) * j, Y = y + (acaso(s + i * 3.7 + 1) - .5) * j; i ? g.lineTo(clamp(X, 1, w - 1), clamp(Y, 1, h - 1)) : g.moveTo(clamp(X, 1, w - 1), clamp(Y, 1, h - 1)); }); g.closePath(); g.clip();
  const cor = o.papel || 'creme', img = tex('liso-' + cor).image;
  padroes[cor] ||= g.createPattern(img, 'repeat'); g.fillStyle = padroes[cor]; g.save(); g.translate(-acaso(s) * 400, -acaso(s + 1) * 400); g.fillRect(0, 0, w + 400, h + 400); g.restore();
  desenha(g, w, h, PXU);
  const t = registra(nome, new THREE.CanvasTexture(cv)); t.userData.texto = !o.semTexto; return t;
}

// ——— geometria de papel: plano abaulado (as bordas levantam da parede), com uv1 para o relevo de fibra ———
function folhaGeo(w, h, uv, curva, s, pino) {
  const nx = Math.max(2, Math.min(10, Math.round(w * 3))), ny = Math.max(2, Math.min(10, Math.round(h * 3)));
  const g = new THREE.PlaneGeometry(w, h, nx, ny), P = g.attributes.position, U = g.attributes.uv, U1 = new Float32Array(P.count * 2);
  const a = .5 + acaso(s) * .9, b = .5 + acaso(s + 1) * .9, c = (acaso(s + 2) - .5) * 1.2, ox = acaso(s + 3) * 9, oy = acaso(s + 4) * 9, m = Math.max(w, h);
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i), y = P.getY(i), u = x / (w / 2), v = y / (h / 2);
    P.setZ(i, curva * m * (a * u * u + b * v * v + c * u * v) * .5);
    P.setX(i, x - pino[0]); P.setY(i, y - pino[1]);
    U1[i * 2] = (x + ox) * .34; U1[i * 2 + 1] = (y + oy) * .34;
    if (uv) { U.setX(i, lerp(uv[0], uv[2], U.getX(i))); U.setY(i, lerp(uv[1], uv[3], U.getY(i))); }
  }
  g.setAttribute('uv1', new THREE.BufferAttribute(U1, 2)); g.computeVertexNormals(); return g;
}

// ——— peças ———
const ATORES = [];
export const novoAtor = a => { ATORES.push(a); return a; };
/** o instante (tempo-base) da pose de uma peça no quadro q: as poses andam de 2 em 2 quadros reais, com a fase da peça */
export const pose = (q, fase, paraBase) => paraBase(Math.max(0, 2 * Math.floor((q - fase) / 2) + fase) / 30);
const janelaDe = o => { for (; o; o = o.parent) if (o.userData.janela) return o.userData.janela; return null; };
const ENTRADAS = {
  lente: (p, e, o) => { const k = 1 - e; p.sc *= 1 + .45 * k; p.z += k * (o.voo ?? 2.6); p.r += k * o.giro; p.x += k * o.vx * .5; p.y += k * o.vy * .5; },
  esq: (p, e) => { p.x -= (1 - e) * 7.5; p.r += (1 - e) * .25; p.z += (1 - e) * .5; },
  dir: (p, e) => { p.x += (1 - e) * 7.5; p.r -= (1 - e) * .25; p.z += (1 - e) * .5; },
  baixo: (p, e) => { p.y -= (1 - e) * 9; p.z += (1 - e) * .4; },
  cima: (p, e) => { p.y += (1 - e) * 9; p.z += (1 - e) * .4; },
  livro: (p, e) => { p.rx = -(1 - e) * 1.5; },                     // arma-se como livro que abre: dobra pela base
  nada: () => {},
};
const SAIDAS = {
  voa: (p, k, o) => { p.z += k * k * 9; p.x += o.vx * k * 4; p.y += o.vy * k * 3; p.r += o.giro * k * 3; p.sc *= 1 + k * .5; },
  cai: (p, k, o) => { p.y -= k * k * 13; p.r += o.giro * k * 2.4; p.z += k * .6; },
  esq: (p, k) => { p.x -= k * k * 9; p.r += k * .4; p.z += k * .4; },
  dir: (p, k) => { p.x += k * k * 9; p.r -= k * .4; p.z += k * .4; },
  cima: (p, k) => { p.y += k * k * 11; p.z += k * .4; },
  some: () => {},
};
let nPeca = 0; const TEXTOS = [];
/** peça(pai, textura, o): pendura um papel. o = { w|h, x, y, z, r, pino:[u,v] (onde a fita o prende, 0..1), curva, em, ent, dEnt, sai, said,
 *  dSai, balanco (graus), vida(p, s), sombra, uv, fase, quieta } — x, y são o CENTRO da peça em repouso. */
export function peca(pai, t, o = {}) {
  if (typeof t === 'string') t = tex(t);
  const n = ++nPeca, s0 = o.semente ?? n * 1.37;
  const iw = t.image.width, ih = t.image.height, prop = o.uv ? ((o.uv[2] - o.uv[0]) * iw) / ((o.uv[3] - o.uv[1]) * ih) : iw / ih;
  const h = o.h ?? o.w / prop, w = o.w ?? o.h * prop, pu = o.pino || [.5, .92];
  const pino = [(pu[0] - .5) * w, (pu[1] - .5) * h];
  const m = new THREE.Mesh(folhaGeo(w, h, o.uv, o.curva ?? .035, s0, pino), material(t, o));
  m.castShadow = o.sombra !== false; m.receiveShadow = true;
  const g = new THREE.Group(); g.add(m); pai.add(g);
  const r0 = o.r || 0, c = Math.cos(r0), sn = Math.sin(r0);
  const base = o.noPino ? { x: o.x || 0, y: o.y || 0, z: o.z ?? .05, r: r0 }                 // noPino: x, y dizem onde fica o PINO (não o centro)
    : { x: (o.x || 0) + pino[0] * c - pino[1] * sn, y: (o.y || 0) + pino[0] * sn + pino[1] * c, z: o.z ?? .05, r: r0 };
  const em = o.em ?? -INF, sai = o.sai ?? INF, dEnt = o.dEnt ?? .22, dSai = o.dSai ?? .4, ent = ENTRADAS[o.ent || (em > -INF ? 'lente' : 'nada')], said = SAIDAS[o.said || 'voa'];
  const vo = { giro: (acaso(s0 + 5) - .5) * 1.1, vx: (acaso(s0 + 6) - .5) * 2, vy: (acaso(s0 + 7) - .5) * 2, voo: o.voo };
  const bal = (o.balanco ?? clamp(3.6 / Math.max(w, h), 1.7, 4.5)) * GRAU, wb = 3.3 + acaso(s0 + 8) * 2.6, fb = acaso(s0 + 9) * 6.28;
  const fase = o.fase ?? n % 2, p = { x: 0, y: 0, z: 0, r: 0, rx: 0, ry: 0, sc: 1, vis: true, g, m, w, h, base, o, pino, em, sai, dEnt, nome: o.nome || t.name || '' };
  if ((o.texto ?? t.userData.texto) && o.texto !== false) TEXTOS.push(p);
  novoAtor({ pai, atualiza(q, paraBase) {
    const s = pose(q, fase, paraBase);                                  // 15 poses por segundo; metade das peças troca de pose no quadro par, metade no ímpar
    const vis = s >= em - 1e-6 && s < sai + dSai; g.visible = vis; if (!vis) return;
    p.x = base.x; p.y = base.y; p.z = base.z; p.r = base.r; p.rx = 0; p.ry = 0; p.sc = 1; p.zc = 1; p.vis = true; p.s = s;
    const u = s - em;
    if (u < dEnt) ent(p, sai3(u / dEnt), vo);
    else if (!o.quieta) { const a = u - dEnt; p.r += bal * Math.sin(wb * s + fb) + (u < 30 ? .07 * Math.exp(-7 * a) * Math.sin(21 * a) * Math.sign(vo.giro) : 0); p.zc = 1 + .35 * Math.sin(wb * .7 * s + fb * 2); }
    if (s >= sai) said(p, (s - sai) / dSai, vo);
    if (o.vida) o.vida(p, s);
    g.visible = p.vis; g.position.set(p.x, p.y, p.z); g.rotation.set(p.rx, p.ry, p.r); g.scale.set(p.sc, p.sc, p.sc * (p.zc || 1));
    m.castShadow = o.sombra !== false && !(o.sombraSoPousada && u < dEnt);
  } });
  return p;
}

// ——— letras de bilhete ———
let ATLAS = null;
export async function carregaLetras() { ATLAS = await fetch('./assets/letras.json').then(r => r.json()); }
const SEM_ACENTO = { 'Ä': 'A', 'Ë': 'E', 'Ï': 'I', 'Ö': 'O', 'Ü': 'U', 'È': 'E', 'Ì': 'I', 'Ò': 'O', 'Ù': 'U', 'Î': 'I', 'Û': 'U', 'Ñ': 'N', '–': '-', '—': '-', ';': ',', "'": ',' };
const glifo = ch => { ch = ch.toLocaleUpperCase('pt-BR'); ch = SEM_ACENTO[ch] || ch; return ATLAS.jeitos[0][ch] ? ch : null; };
export const JEITOS_TODOS = [0, 1, 2, 3, 4, 5], JEITOS_SEM_VERMELHO = [0, 1, 3, 4, 0, 4, 3, 1];
function uvLetra(jeito, ch) { const [x, y, w, h] = ATLAS.jeitos[jeito][ch], W = ATLAS.largura, H = ATLAS.altura; return { uv: [x / W, 1 - (y + h) / H, (x + w) / W, 1 - y / H], prop: w / h }; }
/** largura de uma palavra em letras de bilhete de altura h (o aperto < 1 encosta as letras) */
export function larguraLetras(texto, h, aperto = .9) { let L = 0; for (const c of texto) { const g = glifo(c); L += g ? uvLetra(0, g).prop * h * aperto : h * .38; } return L; }
/** letras(pai, texto, o): x é o CENTRO da palavra. o = { h, x, y, z, em, passo, sai, said, aperto, jeitos, semente, maxL, ent } */
export function letras(pai, texto, o = {}) {
  let h = o.h ?? .6; const ap = o.aperto ?? .9, js = o.jeitos || JEITOS_TODOS, s0 = o.semente ?? texto.length * 3 + (o.y || 0) * 7;
  let L = larguraLetras(texto, h, ap); if (o.maxL && L > o.maxL) { h *= o.maxL / L; L = o.maxL; }
  let cx = (o.x || 0) - L / 2, n = 0; const ps = [];
  for (const c of texto) {
    const g = glifo(c); if (!g) { cx += h * .38; continue; }
    const j = js[(n + Math.floor(acaso(s0) * 6)) % js.length], { uv, prop } = uvLetra(j, g), w = prop * h, la = w * ap;
    ps.push(peca(pai, 'letras', { uv, h, x: cx + la / 2, y: (o.y || 0) + (acaso(s0 + n * 1.7) - .5) * h * .2, z: (o.z ?? .2) + n * .012 + acaso(s0 + n) * .02, r: (acaso(s0 + n * 2.3 + 1) - .5) * .22,
      em: o.em === undefined ? undefined : o.em + n * (o.passo ?? .07), ent: o.ent, dEnt: o.dEnt ?? .2, sai: o.sai === undefined ? undefined : o.sai + n * .025, said: o.said || 'voa', dSai: o.dSai,
      balanco: o.balanco ?? 2.2, curva: .05, pino: [.5, .5], sombraSoPousada: true, vida: o.vida, semente: s0 + n * 9.1, texto: true, nome: `letras «${texto}»` }));
    cx += la; n++;
  }
  return { pecas: ps, largura: L, h };
}
/** contador em letras de bilhete: valor(s) → inteiro; cada casa troca de papel quando o algarismo muda. o = { casas, h, x, y, z, em, sai, prefixo, sufixo } */
export function contador(pai, valor, o = {}) {
  const h = o.h ?? .8, casas = o.casas ?? 2, js = o.jeitos || JEITOS_TODOS, cel = h * .62, s0 = o.semente ?? 77;
  const txt = n => (o.prefixo || '') + String(n).padStart(casas, ' ').slice(-casas) + (o.sufixo || '');
  const mod = txt(0), L = mod.length * cel, x0 = (o.x || 0) - L / 2 + cel / 2;
  for (let i = 0; i < mod.length; i++) {
    const fixo = (i < (o.prefixo || '').length) || (i >= mod.length - (o.sufixo || '').length);
    const opcoes = fixo ? [mod[i]] : '0123456789'.split('');
    opcoes.forEach((c, k) => {
      const g = glifo(c); if (!g) return; const j = js[(i * 2 + k) % js.length], { uv } = uvLetra(j, g);
      peca(pai, 'letras', { uv, h, x: x0 + i * cel, y: (o.y || 0) + (acaso(s0 + i * 3 + k) - .5) * h * .16, z: (o.z ?? .3) + i * .012, r: (acaso(s0 + i * 5 + k * 2) - .5) * .2, em: o.em, ent: o.ent, sai: o.sai, said: o.said, dEnt: .16,
        balanco: 2.4, curva: .05, pino: [.5, .5], fase: i % 2, semente: s0 + i * 11 + k, texto: true, nome: 'contador',
        vida: fixo ? undefined : (p, s) => { const t = txt(Math.max(0, Math.round(valor(s)))); p.vis = t[i] === c; } });
    });
  }
  return { largura: L };
}

// ——— boneco articulado: grupo com junta (para o dono e os agentes) ———
/** membro(pai, textura, o): papel que gira em torno de uma junta. o = { h, junta:[u,v] na peça, x, y (onde a junta fica no pai), z } → Group */
export function membro(pai, t, o) {
  if (typeof t === 'string') t = tex(t);
  const prop = t.image.width / t.image.height, h = o.h, w = h * prop, ju = o.junta || [.5, .94];
  const m = new THREE.Mesh(folhaGeo(w, h, null, o.curva ?? .03, o.semente ?? h * 13.1, [(ju[0] - .5) * w, (ju[1] - .5) * h]), material(t, o));
  m.castShadow = true; m.receiveShadow = true; const g = new THREE.Group(); g.add(m); g.position.set(o.x || 0, o.y || 0, o.z || 0); pai.add(g); g.userData = { w, h, m }; return g;
}

// ——— paredes ———
export function parede(pai, cor, x, y, z, w, h, buraco) {
  let geo;
  if (buraco) { const s = new THREE.Shape(); s.moveTo(-w / 2, -h / 2); s.lineTo(w / 2, -h / 2); s.lineTo(w / 2, h / 2); s.lineTo(-w / 2, h / 2); s.closePath();
    const b = new THREE.Path(); buraco.forEach(([bx, by], i) => i ? b.lineTo(bx, by) : b.moveTo(bx, by)); b.closePath(); s.holes.push(b); geo = new THREE.ShapeGeometry(s); }
  else geo = new THREE.PlaneGeometry(w, h);
  const P = geo.attributes.position, U1 = new Float32Array(P.count * 2), U = geo.attributes.uv;
  for (let i = 0; i < P.count; i++) { U1[i * 2] = (P.getX(i) + x) * .34; U1[i * 2 + 1] = (P.getY(i) + y) * .34; U.setXY(i, (P.getX(i) + x) * .43, (P.getY(i) + y) * .43); }
  geo.setAttribute('uv1', new THREE.BufferAttribute(U1, 2));
  const mat = typeof cor === 'string' ? new THREE.MeshLambertMaterial({ map: tex(cor), bumpMap: TEX.fibra, bumpScale: 1.4 }) : new THREE.MeshLambertMaterial({ color: cor, bumpMap: TEX.fibra, bumpScale: 2.2 });
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.receiveShadow = true; m.castShadow = false; pai.add(m); return m;
}

// ——— câmera: planos encadeados; entre um e outro, um giro rápido (ou um corte tapado pela cortina) ———
const PLANOS = [], TRANCOS = [];
/** plano(t0, t1, de, ate): de/ate = { x, y, h (altura visível na parede), r (graus), zp (z da parede em foco) }. giro = segundos do giro de chegada (0 = troca tapada) */
export function plano(t0, t1, de, ate, giro = .42) { PLANOS.push({ t0, t1, de: { r: 0, zp: 0, ...de }, ate: { r: 0, zp: 0, ...de, ...ate }, giro }); }
export const tranco = (t, f = 1) => TRANCOS.push([t, f]);
const noPlano = (p, t) => { const k = (t - p.t0) / (p.t1 - p.t0), a = p.de, b = p.ate; return { x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k), h: lerp(a.h, b.h, k), r: lerp(a.r, b.r, k), zp: lerp(a.zp, b.zp, k) }; };
export function estadoCam(t) {
  let i = 0; while (i + 1 < PLANOS.length && PLANOS[i + 1].t0 <= t) i++;
  let e = noPlano(PLANOS[i], t);
  for (const j of [i, i + 1]) {                                     // perto de uma troca: mistura o plano que sai com o que entra
    const B = PLANOS[j], A = PLANOS[j - 1]; if (!A || !B || !(B.giro > 0)) continue;
    const a = B.giro * .42, b = B.giro * .58; if (t <= B.t0 - a || t >= B.t0 + b) continue;
    const k = suave5((t - (B.t0 - a)) / (a + b)), ea = noPlano(A, t), eb = noPlano(B, t), km = B.mergulho ? entra2(seg(t, B.t0 - a, B.t0 + b)) : k;
    e = { x: lerp(ea.x, eb.x, k), y: lerp(ea.y, eb.y, k), h: lerp(ea.h, eb.h, k), r: lerp(ea.r, eb.r, k), zp: lerp(ea.zp, eb.zp, km) };
  }
  // deriva lenta (nunca para) e trancos quando uma peça bate
  e.x += .045 * e.h * .1 * Math.sin(t * .83 + 1) * 2.2; e.y += .05 * e.h * .1 * Math.cos(t * .71) * 2.2; e.r += .55 * Math.sin(t * .93 + 2);
  e.px = .5 * Math.sin(t * .57 + .4); e.py = .34 * Math.cos(t * .49);     // a lente passeia um pouco: paralaxe
  for (const [tt, f] of TRANCOS) { const u = t - tt; if (u >= 0 && u < .5) { const d = Math.exp(-9 * u) * f; e.y -= .055 * d * Math.cos(38 * u); e.x += .02 * d * Math.sin(31 * u); e.r += .32 * d * Math.sin(27 * u); } }
  return e;
}
export const marcaMergulho = () => { PLANOS[PLANOS.length - 1].mergulho = true; };

// ——— coisas presas à lente (a cortina de papéis que tapa a troca de lugar) ———
const NA_LENTE = [];
export function naLente(t, o) {                                     // papel a ~1,6 unidade da lente; pos(tc) → { x, y, r, vis } em unidades da lente
  if (typeof t === 'string') t = tex(t);
  const prop = t.image.width / t.image.height, w = o.w, h = w / prop, m = new THREE.Mesh(folhaGeo(w, h, null, .02, w * 7, [0, 0]), material(t));
  m.castShadow = false; m.receiveShadow = false; m.visible = false; cam.add(m); NA_LENTE.push({ m, pos: o.pos, z: o.z ?? -1.6 }); return m;
}

// ——— a soma das tomadas ———
const alvoCena = new THREE.WebGLRenderTarget(PL, PA, { type: THREE.HalfFloatType, depthBuffer: true, samples: 0 });
const alvoSoma = new THREE.WebGLRenderTarget(PL, PA, { type: THREE.HalfFloatType, depthBuffer: false });
const camQ = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), geoQ = new THREE.PlaneGeometry(2, 2);
const VQ = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';
const matSoma = new THREE.ShaderMaterial({ uniforms: { t: { value: alvoCena.texture }, peso: { value: 1 } }, vertexShader: VQ, depthTest: false, depthWrite: false,
  blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
  fragmentShader: 'uniform sampler2D t; uniform float peso; varying vec2 vUv; void main(){ gl_FragColor = vec4(texture2D(t, vUv).rgb * peso, 1.); }' });
const matFim = new THREE.ShaderMaterial({ uniforms: { t: { value: alvoSoma.texture } }, vertexShader: VQ, depthTest: false, depthWrite: false,
  fragmentShader: `uniform sampler2D t; varying vec2 vUv;
    void main(){ vec3 c = max(texture2D(t, vUv).rgb, 0.);
      vec2 d = vUv - .5; c *= 1. - .10 * dot(d, d) * 2.;                                   // sombra de canto bem leve (a lente), longe de ser vinheta
      c = mix(c, c * c * (3. - 2. * c), .12);                                              // um nada de contraste
      c = mix(c * 12.92, 1.055 * pow(c, vec3(1. / 2.4)) - .055, step(.0031308, c));        // linear → sRGB
      gl_FragColor = vec4(c, 1.); }` });
const cenaSoma = new THREE.Scene(); cenaSoma.add(new THREE.Mesh(geoQ, matSoma));
const cenaFim = new THREE.Scene(); cenaFim.add(new THREE.Mesh(geoQ, matFim));
// sequências fixas (as mesmas em todo quadro: nada pisca): disco da lente, disco da luz, instante, fração de pixel
const OURO = 2.39996323, mdc = (a, b) => b ? mdc(b, a % b) : a, primoCom = (n, a) => { while (mdc(a, n) !== 1) a++; return a; };
const tabela = N => { const m1 = primoCom(N, Math.max(2, Math.round(N * .38))), m2 = primoCom(N, Math.max(3, Math.round(N * .62)));
  return [...Array(N)].map((_, i) => { const r = Math.sqrt((i + .5) / N), a = i * OURO, j = (i * m2 + 3) % N, r2 = Math.sqrt((j + .5) / N), a2 = j * OURO + 1.1;
    return { lx: r * Math.cos(a), ly: r * Math.sin(a), sx: r2 * Math.cos(a2), sy: r2 * Math.sin(a2), dt: (((i * m1 + 2) % N) + .5) / N - .5, jx: ((i * .7548777) % 1) - .5, jy: ((i * .5698403) % 1) - .5 }; }); };
const TABELAS = [1, 2, 4].map(k => tabela(AMOSTRAS * k));
// quanto a imagem anda (px) durante a exposição deste quadro: decide quantas tomadas somar (função só de t)
function tabelaDe(t, paraBase, tr) {
  const a = estadoCam(paraBase(Math.max(0, tr - OPC.obturador / 60))), b = estadoCam(paraBase(tr + OPC.obturador / 60)), u = QA / ((a.h + b.h) / 2);
  const px = Math.hypot(b.x - a.x, b.y - a.y) * u + Math.abs(b.h - a.h) / a.h * QA * .5 + Math.abs(b.zp - a.zp) * 60 + Math.abs(b.r - a.r) * 17;
  return TABELAS[px > 60 ? 2 : px > 14 ? 1 : 0];
}
export const OPC = { abertura: .075, obturador: .55, frente: null, tras: null, zTras: -14 };
const alvo = new THREE.Vector3();
function poeCamera(t, a) {
  const e = estadoCam(t), D = dist(e.h), ab = OPC.abertura * (e.h / 10);
  cam.position.set(e.x + e.px * .12 + a.lx * ab, e.y + e.py * .12 + a.ly * ab, e.zp + D);
  cam.up.set(Math.sin(e.r * GRAU), Math.cos(e.r * GRAU), 0); alvo.set(e.x, e.y, e.zp); cam.lookAt(alvo);
  cam.setViewOffset(PL, PA, a.jx, a.jy, PL, PA);
  for (const L of NA_LENTE) { const p = L.pos(t); L.m.visible = !!p.vis; if (p.vis) { L.m.position.set(p.x, p.y, L.z); L.m.rotation.z = p.r || 0; } }
  return e;
}
const JANELAS = [];
function atualizaTudo(tr, paraBase) {
  const q = Math.round(tr * 30), t = paraBase(tr), e0 = estadoCam(t), camZ = e0.zp + dist(e0.h);
  if (OPC.frente) OPC.frente.visible = camZ > -1.5;
  for (const g of JANELAS) g.visible = t >= g.userData.janela[0] && t <= g.userData.janela[1];
  for (const a of ATORES) { if (a.jan === undefined) a.jan = janelaDe(a.pai); if (a.jan && (t < a.jan[0] || t > a.jan[1])) continue; a.atualiza(q, paraBase); }
  return { t, e0, camZ };
}
/** desenha o instante tr (segundos reais); paraBase leva ao tempo-base em que o filme foi escrito (a minutagem entorta o relógio) */
export function desenha(tr, paraBase = x => x) {
  const { e0, camZ } = atualizaTudo(tr, paraBase), naFrente = camZ > .25;
  const zLuz = naFrente ? 0 : OPC.zTras, raio = Math.max(6.2, e0.h * .78);
  SC.left = -raio; SC.right = raio; SC.top = raio; SC.bottom = -raio; SC.updateProjectionMatrix();
  const AM = tabelaDe(e0, paraBase, tr);
  R.setRenderTarget(alvoSoma); R.setClearColor(0x000000, 1); R.clear();
  matSoma.uniforms.peso.value = 1 / AM.length;
  for (const a of AM) {
    const e = poeCamera(paraBase(Math.max(0, tr + a.dt * OPC.obturador / 30)), a);
    sol.target.position.set(e.x, e.y, zLuz); sol.position.copy(sol.target.position).addScaledVector(LUZ_DIR, LUZ_L).addScaledVector(luzU, a.sx * LUZ_RAIO).addScaledVector(luzV, a.sy * LUZ_RAIO);
    R.setRenderTarget(alvoCena); R.setClearColor(0x050404, 1); R.clear(); R.render(cena, cam);
    R.setRenderTarget(alvoSoma); R.autoClear = false; R.render(cenaSoma, camQ); R.autoClear = true;
  }
  R.setRenderTarget(null); R.render(cenaFim, camQ);
}
export const painelGrupo = (pai, x, y, z, janela) => { const g = new THREE.Group(); g.position.set(x, y, z); if (janela) { g.userData.janela = janela; JANELAS.push(g); } pai.add(g); return g; };

/** conferência da zona segura do Reels (ferramenta de montagem: tools/zona.mjs): toda peça com texto, pousada, tem de ficar fora
 *  dos 250 px de cima, dos 380 px de baixo e dos 120 px da direita, e inteira dentro do quadro. Devolve as que saem, com o pior instante. */
export function zonaSegura(dur, paraBase = x => x, passo = 1 / 15) {
  const pior = {}, v = new THREE.Vector3(), semJit = { lx: 0, ly: 0, jx: 0, jy: 0 };
  for (let tr = 0; tr < dur; tr += passo) {
    const { t } = atualizaTudo(tr, paraBase), ea = estadoCam(t - .04), eb = estadoCam(t + .04);
    if (Math.hypot(eb.x - ea.x, eb.y - ea.y, (eb.zp - ea.zp) * .3, (eb.h - ea.h)) / .08 > 1.6) continue;      // no meio de um giro ou do mergulho
    poeCamera(t, semJit); cena.updateMatrixWorld(true); cam.updateMatrixWorld(true);
    for (const p of TEXTOS) {
      let vis = true; for (let o = p.g; o; o = o.parent) if (!o.visible) { vis = false; break; }
      if (!vis || p.s < p.em + p.dEnt + .05 || p.s >= p.sai - .02) continue;
      let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, atras = false;
      for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { v.set(sx * p.w / 2 * .94 - p.pino[0], sy * p.h / 2 * .94 - p.pino[1], 0).applyMatrix4(p.m.matrixWorld).project(cam); if (v.z > 1) atras = true;
        const X = (v.x + 1) * 540, Y = (1 - v.y) * 960; x0 = Math.min(x0, X); x1 = Math.max(x1, X); y0 = Math.min(y0, Y); y1 = Math.max(y1, Y); }
      if (atras || x1 < 0 || x0 > 1080 || y1 < 0 || y0 > 1920) continue;                                           // fora do quadro: não está em cena
      const d = Math.max(250 - y0, y1 - 1540, x1 - 960, -x0);
      if (d > 3 && (!pior[p.nome] || d > pior[p.nome].px)) pior[p.nome] = { px: Math.round(d), t: +tr.toFixed(2), lado: d === 250 - y0 ? 'cima' : d === y1 - 1540 ? 'baixo' : d === x1 - 960 ? 'direita' : 'esquerda' };
    }
  }
  return pior;
}
