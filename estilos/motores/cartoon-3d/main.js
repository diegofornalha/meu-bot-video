// meu-bot · v12 · "A dor do dono do escritório" — cartoon 3D, só música + efeitos, sem narração e sem legenda.
// A história é contada só pela imagem: ato 1 (a dor, 7h → 23h), ato 2 (o meu-bot resolve), ato 3 (ele vai embora às 18h).
// Regras de movimento do kit ricksclips-style (câmera sempre andando, enquadramento novo a cada ≤ 2,2 s, rostos vivos, objetos 3D).
import * as THREE from './vendor/three.module.js';
import { drawOwner, drawAgent, INK, SOMBRA } from './toon.js';
import * as K from './cards.js';
import { makeSky } from './world.js';
import { buildRoom, makeStack, makePool, signMat } from './office.js';

const W = 1080, H = 1920;
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const sm = x => { x = clamp(x); return x * x * x * (x * (x * 6 - 15) + 10); };
const ease = (t, a, b) => sm((t - a) / (b - a));
const backOut = x => { x = clamp(x); const c = 1.9; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
const lerp = (a, b, k) => a + (b - a) * k;
const v3 = (x, y, z) => new THREE.Vector3(x, y, z);
const rnd = s => { const x = Math.sin(s * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const blinkAt = (t, seed) => { const per = 1.4 + rnd(seed) * 0.9; return ((t + rnd(seed + 1) * per) % per) < 4 / 30; };

// ——— linha do tempo (s) ———
// ——— roteiro (projetos/<id>/roteiro.json, copiado para cá no build): liga/desliga cenas, textos, elenco, placas ———
const RT = await fetch('./roteiro.json').then(r => r.ok ? r.json() : {}).catch(() => ({}));
// tempos da v12 (início e duração de cada cena); A(t) leva um tempo da v12 para a linha do tempo deste roteiro
const TP = await fetch('./tempos.json').then(r => r.json());
const BASE = TP.cenas, OPCIONAIS = TP.opcionais;
const ON = Object.fromEntries(BASE.map(([k]) => [k, !(OPCIONAIS.includes(k) && RT.cenas && RT.cenas[k] === false)]));
// Linha do tempo de base (durações padrão): é nela que as cenas, a câmera e o relógio são escritos.
const START = {}; { let acc = 0; for (const [k, , d] of BASE) { START[k] = acc; if (ON[k]) acc += d; } }
const A = abs => { for (let i = BASE.length - 1; i >= 0; i--) { const [k, s0] = BASE[i]; if (abs >= s0) return START[k] + (ON[k] ? abs - s0 : 0); } return abs; };
// Minutagem: roteiro.tempos[cena] troca a duração de uma cena. O filme inteiro continua rodando na linha de base; o tempo
// real é deformado cena a cena (paraBase). Tudo dentro da cena estica ou encolhe junto, e o mix.py usa a mesma conta
// (A() dele já devolve o tempo real), então cada efeito sonoro cai no mesmo quadro do evento que ele acompanha.
const D = Object.fromEntries(BASE.map(([k, , d]) => { const v = Number(RT.tempos?.[k]); return [k, Number.isFinite(v) && v > 0 ? v : d]; }));
const REAL = {}; { let acc = 0; for (const [k] of BASE) { REAL[k] = acc; if (ON[k]) acc += D[k]; } }
const LIGADAS = BASE.filter(([k]) => ON[k]);
const paraBase = t => { let c = LIGADAS[0]; for (const x of LIGADAS) { if (t >= REAL[x[0]]) c = x; else break; } const [k, , d] = c; return START[k] + (t - REAL[k]) * d / D[k]; };
const paraReal = tb => { let c = LIGADAS[0]; for (const x of LIGADAS) { if (tb >= START[x[0]]) c = x; else break; } const [k, , d] = c; return REAL[k] + (tb - START[k]) * D[k] / d; };
export const DUR = REAL.fim + D.fim;
const T0 = TP.marcas;   // instantes com nome (na linha de base): começo das cenas e eventos no meio delas
export const T = Object.fromEntries(Object.entries(T0).map(([k, v]) => [k, A(v)]));
const FIM = T.fim;
// hora do relógio na parede por instante
const HOURS = [[0, 7], [4, 8.5], [8.5, 10], [13, 13], [17.5, 15], [21.5, 17.8], [26, 23], [31, 23.6], [34.5, 23.8], [36.5, 9], [47.5, 18], [50, 21], [53, 21.3]];
HOURS.forEach(h => h[0] = A(h[0]));
function hourAt(t) { for (let i = 0; i < HOURS.length - 1; i++) { const [a, ha] = HOURS[i], [b, hb] = HOURS[i + 1]; if (t < b) return hb < ha ? ha + (t - a) * 0.05 : lerp(ha, hb, (t - a) / (b - a)); } return 21.3; }
// 0 = dia, 1 = noite (entardecer no meio)
function nightAt(t) { const h = hourAt(t); return h >= 20 || h < 6 ? 1 : h > 17 ? (h - 17) / 3 : 0; }

const CAST = {
  voce: { pele: '#f2c49c', camisa: '#1e3a5f', avental: '#1e3a5f', calca: '#1e2a40', cabelo: '#3a2a20', estilo: 'curto', bigode: false, terno: true, gravata: '#c0353a', oculos: true },
  rival: { pele: '#c99067', camisa: '#2f8f8a', avental: '#2f8f8a', calca: '#2a3a40', cabelo: '#2a1a14', estilo: 'longo', bigode: false, terno: true, gravata: '#f2c230' },
  cliente: { pele: '#e0b08a', camisa: '#8c3b2a', avental: '#8c3b2a', calca: '#33384f', cabelo: '#6b6b6b', estilo: 'curto', bigode: true },
  zap: { pele: '#c99067', camisa: '#3a8a5a', avental: '#3a8a5a', calca: '#33384f', cabelo: '#222222', estilo: 'curto', bigode: false },
  ana: { pele: '#f5c9a0', camisa: '#8a4fc0', avental: '#8a4fc0', calca: '#33384f', cabelo: '#b5653a', estilo: 'longo', bigode: false },
};

for (const [k, v] of Object.entries(RT.elenco || {})) if (CAST[k] && v && typeof v === 'object') Object.assign(CAST[k], v, v.camisa ? { avental: v.camisa } : {});

// ——— renderer ———
const R = new THREE.WebGLRenderer({ canvas: document.getElementById('gl'), antialias: false, preserveDrawingBuffer: true });
R.setPixelRatio(1); R.setSize(W, H, false);
const rtN = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, depthTexture: new THREE.DepthTexture(W, H) });
const rtC = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 });
const rtP = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType });   // cena já com o contorno, antes do desfoque
R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; R.shadowMap.autoUpdate = false;
const scene = new THREE.Scene();
const cam = new THREE.PerspectiveCamera(44, W / H, 0.05, 200);
const sky = makeSky(); scene.add(sky);
const hemi = new THREE.HemisphereLight('#eef4ff', '#b59a7a', 1.9); scene.add(hemi);
const sun = new THREE.DirectionalLight('#fff2dc', 2.6); sun.position.set(-4, 8, 6); scene.add(sun); scene.add(sun.target);
// Só os personagens projetam sombra (o sol "atravessa" as paredes: é um cenário de teatro); o mundo todo a recebe.
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03; sun.shadow.radius = 5;
{ const sc = sun.shadow.camera; sc.left = -7; sc.right = 7; sc.top = 7; sc.bottom = -7; sc.near = 0.5; sc.far = 40; sc.updateProjectionMatrix(); }
const lamp = new THREE.PointLight('#ffc070', 0, 7, 1.4); lamp.position.set(-1.0, 1.5, -0.6); scene.add(lamp);
const moon = new THREE.PointLight('#8fa8ff', 0, 10, 1.2); moon.position.set(-2.2, 2.2, -2.8); scene.add(moon);

const PAL_A = { dip1: RT.placas?.diploma1, dip2: RT.placas?.diploma2, wall: '#e9dcc0', stripe: '#e2d2b2', wood: '#7a5236', desk: '#9a6a44', deskDark: '#6b4a30', accent: '#c0353a', floorHue: 28 };
const PAL_B = { wall: '#d6ece0', stripe: '#c9e3d4', wood: '#4f7a62', desk: '#c9a46a', deskDark: '#8a6a3a', accent: '#1f6feb', floorHue: 35 };
const SALA_A = buildRoom(scene, 0, PAL_A, 'right');
const B = buildRoom(scene, 9.2, PAL_B, 'left');
const doorSign = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.28), signMat('AO LADO →', '#fffaf0', '#1e3a5f', { w: 512, h: 160, font: 'Inter', size: 70 }));
doorSign.position.set(4.38, 2.62, -1.0); doorSign.rotation.y = -Math.PI / 2; scene.add(doorSign);
const DT = SALA_A.deskTop;
const stack = makeStack(scene, -0.75, DT + 0.03, -0.55, 40);
const coins = makePool(scene, 'coin', 26), envs = makePool(scene, 'env', 26); envs.forEach(e => e.rotation.order = 'YXZ'); const _x0 = 0, steam = makePool(scene, 'steam', 10), conf = makePool(scene, 'confetti', 40);
const bills = makePool(scene, 'env', 14); bills.forEach(b => b.rotation.order = 'YXZ'); bills.forEach(b => b.children[0].material = new THREE.MeshToonMaterial({ color: '#f6e7b0' }));
const toon = c => new THREE.MeshToonMaterial({ color: c });
const jar = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.2, 0.36, 24, 1, true), new THREE.MeshToonMaterial({ color: '#cfe8f0', side: THREE.DoubleSide })); jar.position.set(1.55, 0.18, -0.25); scene.add(jar);
const jarLab = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.15), signMat(RT.placas?.pote || 'CAIXA', '#f2c230', '#5a3a00', { w: 512, h: 150, font: 'Inter', size: 62 })); jarLab.position.set(1.55, 0.48, -0.03); scene.add(jarLab);
const tray = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.08, 0.36), toon('#c0353a')); tray.position.set(-1.25, DT + 0.04, -0.15); scene.add(tray);
const trayLab = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.13), signMat('URGENTE', '#c0353a', '#ffffff', { w: 400, h: 124, font: 'Inter', size: 66 })); trayLab.position.set(-1.25, DT + 0.2, 0.04); scene.add(trayLab);
const cal = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.6), signMat('SEXTA', '#ffffff', '#c0353a', { w: 400, h: 400, font: 'Inter', size: 96 })); cal.position.set(-3.95, 2.0, -3.38); scene.add(cal);
// telefone fixo (toca sem parar), sanduíche intocado, café derramado, "!" do cliente, bolsa da vizinha
const fone = new THREE.Group(); fone.position.set(-0.15, DT, -0.2); scene.add(fone);
{ const b = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.1, 0.24), toon('#2c3340')); b.position.y = 0.05; fone.add(b);
  const hs = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.06, 0.08), toon('#c0353a')); hs.position.set(0, 0.13, 0); fone.add(hs); fone.userData.hs = hs; }
const sand = new THREE.Group(); sand.position.set(0.95, DT, 0.12); scene.add(sand);
{ const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.18, 0.02, 24), toon('#ffffff')); sand.add(plate);
  [['#e8c77a', 0.03], ['#5fa84f', 0.055], ['#e0453c', 0.07], ['#e8c77a', 0.095]].forEach(([c, y]) => { const s = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.025, 0.16), toon(c)); s.position.y = y; sand.add(s); }); }
const puddle = new THREE.Mesh(new THREE.CircleGeometry(0.3, 28), toon('#5a3520')); puddle.rotation.x = -Math.PI / 2; puddle.position.set(1.0, DT + 0.004, -0.15); scene.add(puddle);
const mug = SALA_A.group.children.find(o => o.geometry && o.geometry.type === 'CylinderGeometry' && Math.abs(o.position.x - 1.05) < 0.01);
const bang = new THREE.Group(); scene.add(bang);
{ const bar = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.3, 0.06), toon('#e0453c')); bar.position.y = 0.22; bang.add(bar); const dot = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 8), toon('#e0453c')); bang.add(dot); }
const bag = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.3, 0.12), toon('#5a3b2a')); scene.add(bag);
const nuvem = makePool(scene, 'steam', 6); nuvem.forEach(n => n.material = toon('#8a8f9a'));   // nuvenzinha de cansaço

// ——— cartões ———
const cards = [];
const maskMat = (map) => new THREE.ShaderMaterial({ uniforms: { map: { value: map } }, side: THREE.DoubleSide,
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader: `uniform sampler2D map; varying vec2 vUv; void main(){ if(texture2D(map,vUv).a < .5) discard; gl_FragColor = vec4(.5,.5,1.,0.); }` });
// ——— personagens planos dentro da luz da cena ———
// O personagem continua sendo um desenho 2D num plano virado para a câmera. O que o prende à cena é receber a mesma luz
// (cor e força do céu, do sol/lua e do abajur, calculadas no ponto onde ele está), um degradê e um filete de luz do lado
// de onde ela vem, sombra projetada de verdade no chão e nos móveis e o mesmo desfoque de profundidade do cenário.
const litMat = (map) => new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: true,
  uniforms: { map: { value: map }, luz: { value: new THREE.Color(1, 1, 1) }, chave: { value: new THREE.Color(1, 1, 1) }, dir: { value: new THREE.Vector2(-0.6, 0.6) }, proprio: { value: 0 } },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader: `uniform sampler2D map; uniform vec3 luz, chave; uniform vec2 dir; uniform float proprio; varying vec2 vUv;
    void main(){ vec4 c = texture2D(map, vUv); if (c.a < .02) discard;
      vec2 p = (vUv - .5) * vec2(1.2, 2.);                       // posição no plano, em "metros" do desenho
      float g = smoothstep(-.75, .75, dot(dir, p));             // lado da luz ↔ lado da sombra
      vec3 l = luz * mix(.80, 1.10, g);
      float tinta = smoothstep(.03, .12, dot(c.rgb, vec3(.33)));  // o contorno ameixa não recebe filete
      float borda = c.a * (1. - texture2D(map, vUv + dir * vec2(.05, .03)).a);
      l += chave * borda * tinta * .55;
      l = max(l, vec3(proprio));                                 // quem tem luz própria (os agentes) não apaga
      gl_FragColor = vec4(c.rgb * l, c.a); }` });
const sombraMat = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: THREE.DoubleSide });
const lit = [];
function iluminado(c, proprio = 0) {
  const tx = c.m.userData.mat.map; c.m.userData.mat = c.m.material = litMat(tx); c.m.material.uniforms.proprio.value = proprio;
  // projetor da sombra: o mesmo recorte, virado para o sol (sombra inteira mesmo com o personagem de lado para a luz)
  const s = new THREE.Mesh(c.m.geometry, sombraMat); s.layers.set(1); s.castShadow = true; s.visible = false;
  s.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: tx, alphaTest: 0.5, side: THREE.DoubleSide });
  scene.add(s); c.sombra = s; lit.push(c); return c;
}
const _c = new THREE.Color(), _d = new THREE.Vector3(), _p = new THREE.Vector3();
// Luz que chega num ponto da sala (linear, já dividida por π como nos materiais do mundo) e de onde vem a principal.
function luzEm(pos, out) {
  out.luz.copy(hemi.color).multiplyScalar(0.62).add(_c.copy(hemi.groundColor).multiplyScalar(0.38)).multiplyScalar(hemi.intensity);
  let melhor = sun.intensity * 0.55; out.chave.copy(sun.color).multiplyScalar(melhor); out.de.copy(sun.position).sub(sun.target.position).normalize();
  out.luz.add(out.chave);
  for (const pl of [lamp, moon]) { if (pl.intensity <= 0) continue;
    _d.copy(pl.position).sub(pos); const d = Math.max(0.35, _d.length());
    const k = pl.intensity * Math.pow(d, -pl.decay) * Math.pow(clamp(1 - Math.pow(d / pl.distance, 4)), 2) * 0.3;
    _c.copy(pl.color).multiplyScalar(k); out.luz.add(_c);
    if (k > melhor) { melhor = k; out.chave.copy(_c); out.de.copy(_d).normalize(); } }
  out.luz.multiplyScalar(1 / Math.PI); out.chave.multiplyScalar(1 / Math.PI);
  // piso de leitura: o rosto nunca some no escuro, mas guarda a cor da luz
  let y = out.luz.r * 0.2126 + out.luz.g * 0.7152 + out.luz.b * 0.0722;
  out.luz.lerp(_c.setScalar(y), 0.3);                                  // pele e roupa guardam a cor própria: a luz tinge, não pinta
  const alvo = clamp(y, 0.55, 1.02); out.luz.multiplyScalar(alvo / Math.max(y, 1e-3));
  return out;
}
const _luz = { luz: new THREE.Color(), chave: new THREE.Color(), de: new THREE.Vector3() };
function integrar() {
  const sx = sun.position.x - sun.target.position.x, sz = sun.position.z - sun.target.position.z;
  for (const c of lit) { const m = c.m, s = c.sombra; s.visible = m.visible; if (!m.visible) continue;
    s.position.copy(m.position); s.scale.copy(m.scale); s.rotation.set(0, Math.atan2(sx, sz), 0);
    _p.copy(m.position); _p.y += 1.0 * m.scale.y; luzEm(_p, _luz);
    const u = m.material.uniforms; u.luz.value.copy(_luz.luz); u.chave.value.copy(_luz.chave);
    const ry = m.rotation.y; u.dir.value.set(_luz.de.x * Math.cos(ry) - _luz.de.z * Math.sin(ry), _luz.de.y).normalize(); }
}
function card(wm, hm, cw, ch, { face = 'yaw', anchor = 'bottom' } = {}) {
  const c0 = document.createElement('canvas'); c0.width = cw; c0.height = ch;
  const tx = new THREE.CanvasTexture(c0); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8;
  const geo = new THREE.PlaneGeometry(wm, hm); if (anchor === 'bottom') geo.translate(0, hm / 2, 0);
  const mat = new THREE.MeshBasicMaterial({ map: tx, transparent: true, alphaTest: 0.02, side: THREE.DoubleSide, fog: false });
  const m = new THREE.Mesh(geo, mat); m.layers.set(1); m.userData = { mat, mask: maskMat(tx), face };
  const c = { m, g: c0.getContext('2d'), draw(fn) { fn(this.g, cw, ch); tx.needsUpdate = true; } };
  scene.add(m); cards.push(c); return c;
}
const person = () => iluminado(card(1.2, 2.0, 600, 1000));
const voce = person(), rival = person(), cliente = person(), zap = person(), ana = person();
const agents = [0, 1, 2, 3, 4, 5].map(() => iluminado(card(0.68, 1.13, 600, 1000), 0.62));
const notifs = [0, 1, 2, 3, 4, 5].map(() => card(1.0, 0.45, 620, 280, { face: 'screen', anchor: 'center' }));
const inbox = card(1.0, 1.15, 640, 740, { face: 'screen', anchor: 'center' });
const prompt = card(1.3, 0.7, 820, 440, { face: 'screen', anchor: 'center' });
const approval = card(1.3, 1.08, 820, 680, { face: 'screen', anchor: 'center' });
const zz = card(0.5, 0.5, 300, 300, { face: 'screen', anchor: 'center' });
const chips = [0, 1, 2].map(() => card(0.8, 0.2, 440, 110, { face: 'screen', anchor: 'center' }));
const poofs = [0, 1, 2].map(() => card(0.8, 0.8, 256, 256, { face: 'screen', anchor: 'center' }));
const phoneC = card(1.0, 1.73, 640, 1110, { face: 'fixed' }); phoneC.m.position.set(-2.75, 0.55, -1.75);
const ledgerC = card(1.05, 1.58, 700, 1050, { face: 'fixed' }); ledgerC.m.position.set(2.55, 0.5, -1.55);
const crmC = card(1.1, 1.65, 700, 1050, { face: 'fixed' }); crmC.m.position.set(-3.3, 0.45, 0.4); crmC.m.rotation.y = 0.6;
const wood = new THREE.MeshToonMaterial({ color: '#7a5236' });
const easels = [[phoneC, 0], [ledgerC, 0], [crmC, 0.6]].map(([c, ry]) => { const g = new THREE.Group(); g.position.copy(c.m.position); g.rotation.y = ry; scene.add(g);
  for (const dx of [-0.4, 0.4]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.62, 0.06), wood); l.position.set(dx, -0.24, -0.05); g.add(l); } return g; });
function drawPoof(g, cw, ch, k) {
  g.clearRect(0, 0, cw, ch); if (k <= 0 || k >= 1) return;
  g.save(); g.globalAlpha = 1 - k * k; g.translate(cw / 2, ch / 2);
  for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2, r = 30 + k * 70; g.beginPath(); g.arc(Math.cos(a) * r, Math.sin(a) * r, 34 * (1 - k * .6), 0, 7); g.fillStyle = '#ffffff'; g.fill(); g.lineWidth = 7; g.strokeStyle = INK; g.stroke(); }
  g.restore();
}

// ——— composição ———
const quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const post = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
  depthTest: false, depthWrite: false,
  uniforms: { tC: { value: rtC.texture }, tN: { value: rtN.texture }, tD: { value: rtN.depthTexture }, px: { value: new THREE.Vector2(1 / W, 1 / H) }, near: { value: 0.05 }, far: { value: 200 } },
  vertexShader: `varying vec2 uv0; void main(){ uv0 = uv; gl_Position = vec4(position.xy,0.,1.); }`,
  fragmentShader: `
    uniform sampler2D tC, tN, tD; uniform vec2 px; uniform float near, far; varying vec2 uv0;
    float invz(vec2 u){ float d = texture2D(tD,u).r; float z = d*2.-1.; return (far+near-z*(far-near))/(2.*near*far); }
    vec3 toSRGB(vec3 c){ c = max(c, 0.); return mix(c*12.92, 1.055*pow(c, vec3(1./2.4))-.055, step(.0031308, c)); }
    void main(){
      vec3 col = texture2D(tC, uv0).rgb; float w0 = invz(uv0), d0 = 1./w0; vec4 n0 = texture2D(tN, uv0);
      float r = mix(2.6, 1.6, smoothstep(2., 14., d0)); float e = 0., mask = n0.a;
      vec2 os[4]; os[0]=vec2(px.x*r,0.); os[1]=vec2(0.,px.y*r); os[2]=vec2(px.x,px.y)*r*.72; os[3]=vec2(px.x,-px.y)*r*.72;
      for(int i=0;i<4;i++){ vec2 a = uv0+os[i], b = uv0-os[i]; float wa = invz(a), wb = invz(b);
        float lap = abs(wa + wb - 2.*w0)/w0, jump = max(abs(wa-w0), abs(wb-w0))/w0;
        e = max(e, smoothstep(.05,.12,lap)*smoothstep(.03,.08,jump));
        vec4 na = texture2D(tN,a), nb = texture2D(tN,b); mask = min(mask, min(na.a, nb.a));
        float nd = max(1.-dot(na.rgb*2.-1., n0.rgb*2.-1.), 1.-dot(nb.rgb*2.-1., n0.rgb*2.-1.)); e = max(e, smoothstep(.22,.4,nd)*.85); }
      col = mix(col, vec3(.0012,.0011,.0013), e*mask);
      float l = dot(col, vec3(.2126,.7152,.0722)); col = mix(vec3(l), col, 1.1);
      gl_FragColor = vec4(col, 1.); }`,
}));
// desfoque de profundidade: o que está longe (ou colado na lente) em relação ao foco perde nitidez, cenário e personagens juntos
const dof = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
  depthTest: false, depthWrite: false,
  uniforms: { tP: { value: rtP.texture }, tD: { value: rtN.depthTexture }, px: { value: new THREE.Vector2(1 / W, 1 / H) }, near: { value: 0.05 }, far: { value: 200 }, foco: { value: 4 }, forca: { value: 1 } },
  vertexShader: `varying vec2 uv0; void main(){ uv0 = uv; gl_Position = vec4(position.xy,0.,1.); }`,
  fragmentShader: `
    uniform sampler2D tP, tD; uniform vec2 px; uniform float near, far, foco, forca; varying vec2 uv0;
    float dist(vec2 u){ float z = texture2D(tD,u).r*2.-1.; return (2.*near*far)/(far+near-z*(far-near)); }
    float coc(float d){ float k = (d - foco)/foco; return forca * (k > 0. ? smoothstep(.35, 1.6, k) * 7. : smoothstep(.45, .85, -k) * 9.); }
    vec3 toSRGB(vec3 c){ c = max(c, 0.); return mix(c*12.92, 1.055*pow(c, vec3(1./2.4))-.055, step(.0031308, c)); }
    void main(){
      float d0 = dist(uv0), r0 = coc(d0); vec3 acc = texture2D(tP, uv0).rgb; float w = 1.;
      for (int i = 1; i <= 24; i++){ float fi = float(i); float a = fi * 2.39996, rpx = sqrt(fi / 24.) * 9.;
        vec2 u = uv0 + vec2(cos(a), sin(a)) * rpx * px; float dt = dist(u), rt = coc(dt);
        // espalhar-como-juntar: o vizinho só entra se o desfoque dele alcança este ponto; o fundo não invade quem está mais nítido na frente
        float alc = dt > d0 + .1 ? min(rt, r0) : rt; float k = smoothstep(rpx - 1., rpx + 1., alc);
        acc += texture2D(tP, u).rgb * k; w += k; }
      vec3 col = acc / w;
      vec2 q = uv0-.5; col *= 1. - .3*dot(q*vec2(1.3,.9), q*vec2(1.3,.9));
      gl_FragColor = vec4(toSRGB(col), 1.); }`,
}));
const dofScene = new THREE.Scene(); dofScene.add(dof);
const postScene = new THREE.Scene(); postScene.add(post);
const normalMat = new THREE.MeshNormalMaterial();
const worldMeshes = []; scene.traverse(o => { if (o.isMesh && o.layers.mask === 1) { worldMeshes.push({ o, mat: o.material }); o.receiveShadow = true; } });

const cl = (a, b, k) => new THREE.Color(a).lerp(new THREE.Color(b), k);
function setLight(n) {
  const dusk = Math.sin(Math.min(1, n) * Math.PI);   // pico de laranja no entardecer
  sky.material.uniforms.top.value.copy(cl('#3e7fd2', '#0b1636', n)); sky.material.uniforms.hor.value.copy(cl('#b8d0ec', '#30477f', n)); sky.material.uniforms.night.value = n > 0.8 ? 1 : 0;
  hemi.color.copy(cl('#eef4ff', '#6a80c8', n)).lerp(new THREE.Color('#ffc890'), dusk * 0.5); hemi.groundColor.copy(cl('#b59a7a', '#2a2440', n)); hemi.intensity = lerp(1.9, 1.45, n);
  sun.color.copy(cl('#fff2dc', '#a9b8ff', n)).lerp(new THREE.Color('#ff9a50'), dusk * 0.7); sun.intensity = lerp(2.6, 0.9, n);
  lamp.intensity = n * 7; moon.intensity = n > 0.8 ? 5 : 0;
  [SALA_A, B].forEach(r => { r.viewMat.map = n > 0.55 ? r.viewNight : r.viewDay; r.viewMat.color.copy(cl('#ffffff', '#ffffff', 0)).lerp(new THREE.Color('#ffb070'), dusk * 0.6); r.bulb.color.set(n > 0.3 ? '#fff2c4' : '#e9e4d8'); });
}

// ——— câmera ———
const S = (t0, p0, l0, p1, l1, fov = 44, roll = 0) => ({ t0: A(t0), p0: v3(...p0), l0: v3(...l0), p1: v3(...p1), l1: v3(...l1), fov, roll });
const SHOTS = [
  S(0.0, [1.7, 1.9, 3.1], [-0.6, 1.55, -1.2], [1.2, 1.8, 2.5], [-0.5, 1.55, -1.2], 48, -2),
  S(1.9, [0.9, 1.75, 1.4], [0, 1.55, -1.2], [0.55, 1.7, 0.9], [0, 1.55, -1.2], 44, 2),
  S(3.0, [2.0, 1.85, 2.5], [0.5, 1.6, -0.6], [1.6, 1.8, 2.0], [0.5, 1.6, -0.6], 46, -1.5),
  S(4.0, [-1.5, 1.95, 1.9], [-0.5, 1.8, -0.8], [-1.9, 1.9, 1.3], [-0.6, 1.8, -0.8], 46, 2),
  S(5.9, [0.3, 1.5, 1.3], [-0.15, 1.0, -0.2], [0.6, 1.75, 2.0], [0, 1.4, -0.8], 44, -2),
  S(7.3, [-0.2, 2.3, 0.6], [-0.4, 3.0, -3.4], [-0.35, 2.55, -0.2], [-0.4, 3.0, -3.4], 40, -1.5),
  S(8.5, [-0.6, 1.25, 0.15], [-0.75, 1.2, -0.55], [-0.4, 1.9, 1.4], [-0.75, 1.8, -0.6], 42, 1),
  S(10.3, [1.2, 2.1, 3.4], [-0.4, 1.9, -0.8], [0.9, 2.0, 3.0], [-0.4, 1.8, -0.8], 46, -2),
  S(11.6, [1.6, 1.8, 3.0], [-0.6, 1.0, -0.3], [2.0, 1.9, 3.6], [-0.8, 0.8, 0.0], 50, 2),
  S(13.0, [0.9, 1.5, 2.8], [2.1, 1.0, -1.0], [1.5, 1.4, 2.2], [2.2, 1.0, -1.0], 48, 2),
  S(14.4, [0.8, 1.75, 1.5], [0.1, 1.55, -1.0], [0.4, 1.7, 1.0], [0.1, 1.55, -1.0], 44, -2),
  S(15.6, [1.6, 1.2, 0.7], [1.0, 0.9, -0.25], [1.3, 1.35, 1.1], [0.9, 0.95, -0.25], 42, 2),
  S(17.5, [-0.1, 1.75, 3.8], [-1.0, 1.35, 0.1], [0.2, 1.8, 3.2], [-0.9, 1.35, 0.1], 50, -1.5),
  S(19.5, [1.5, 1.4, 1.2], [0.9, 1.0, 0.0], [1.0, 1.8, 1.6], [0.3, 1.6, -0.8], 44, 2),
  S(21.5, [1.8, 1.7, 1.6], [4.4, 1.5, -1.0], [2.7, 1.65, 0.4], [4.6, 1.4, -1.0], 44, -2),
  S(22.9, [4.5, 1.55, -1.0], [9.2, 1.4, -1.3], [10.6, 1.8, 2.4], [9.0, 1.5, -1.2], 46, 2),
  S(24.6, [1.0, 1.7, 1.6], [0, 1.6, -1.2], [0.6, 1.65, 1.1], [0, 1.6, -1.2], 44, -1.5),
  S(26.0, [2.4, 2.4, 4.6], [0, 1.4, -1.2], [1.6, 2.2, 3.6], [0, 1.4, -1.2], 46, 2),
  S(27.6, [-1.3, 1.85, 1.7], [-0.5, 1.75, -0.8], [-1.0, 1.8, 1.3], [-0.4, 1.7, -0.8], 44, -2),
  S(29.0, [1.2, 1.6, 2.5], [0, 1.35, -1.2], [0.7, 1.6, 1.8], [0, 1.35, -1.2], 44, -1.5),
  S(31.0, [1.4, 1.9, 3.3], [0.15, 1.75, -0.8], [1.0, 1.85, 2.6], [0.15, 1.75, -0.8], 44, -1.5),
  S(32.8, [1.0, 1.75, 2.3], [0.1, 1.75, -1.0], [0.7, 1.8, 1.9], [0.1, 1.8, -1.0], 44, 2),
  S(34.5, [0.7, 1.75, 2.0], [0.3, 1.3, -0.7], [0.4, 2.1, 3.8], [0, 1.2, -0.8], 48, 1.5),
  S(36.5, [-1.2, 1.65, 3.2], [-2.7, 1.2, -1.5], [-1.7, 1.55, 2.6], [-2.75, 1.2, -1.5], 50, -2),
  S(38.5, [0.9, 1.5, 2.8], [2.1, 1.0, -1.0], [1.5, 1.4, 2.2], [2.2, 1.0, -1.0], 48, 2),
  S(40.5, [-0.5, 1.6, 3.8], [-3.0, 1.15, 0.3], [-1.0, 1.55, 3.3], [-3.1, 1.15, 0.4], 48, -1.5),
  S(41.5, [-1.4, 1.75, 2.0], [-3.3, 1.55, -2.4], [-1.9, 1.8, 1.4], [-3.4, 1.6, -2.6], 46, 1.5),
  S(42.5, [0.3, 1.75, 2.3], [-1.3, 1.3, -1.2], [-0.2, 1.8, 2.8], [-1.0, 1.2, -0.6], 48, -2),
  S(44.5, [1.3, 2.0, 4.3], [0.15, 1.7, -0.8], [0.8, 1.95, 3.5], [0.15, 1.75, -0.8], 44, 1.5),
  S(46.1, [0.9, 1.6, 2.3], [0.1, 1.5, -1.0], [0.6, 1.65, 1.9], [0.1, 1.55, -1.0], 46, -2),
  S(47.5, [1.6, 1.9, 3.6], [-0.3, 1.4, -1.0], [0.9, 1.8, 3.0], [-0.8, 1.3, -1.0], 46, 2),
  S(50.0, [0.6, 2.0, 2.4], [0, 1.2, -1], [0.2, 2.9, 6.0], [0, 1.0, -1.4], 52, 2),
  S(51.3, [0.2, 1.7, 3.0], [-1.6, 1.0, -1.0], [0.5, 1.9, 3.6], [-1.4, 1.0, -1.0], 46, -1.5),
];
SHOTS.forEach((s, i) => s.t1 = i + 1 < SHOTS.length ? SHOTS[i + 1].t0 : FIM);
function shotState(s, t) { const k = s.t1 > s.t0 ? ease(t, s.t0, s.t1) : 1; return { p: s.p0.clone().lerp(s.p1, k), l: s.l0.clone().lerp(s.l1, k), fov: s.fov, roll: s.roll * (0.4 + 0.6 * k) }; }
function camAt(t) {
  let i = SHOTS.findIndex(s => t >= s.t0 && t < s.t1); if (i < 0) i = SHOTS.length - 1;
  const s = SHOTS[i], c = shotState(s, t), tr = 0.42;
  let j = i - 1; while (j >= 0 && SHOTS[j].t1 <= SHOTS[j].t0) j--;   // pula planos de cenas desligadas (duração zero)
  if (j >= 0 && t < s.t0 + tr) { const pv = shotState(SHOTS[j], s.t0), k = sm((t - s.t0) / tr);
    c.p = pv.p.clone().lerp(c.p, k); c.l = pv.l.clone().lerp(c.l, k); c.fov = lerp(pv.fov, c.fov, k); c.roll = lerp(pv.roll, c.roll, k); }
  c.p.x += Math.sin(t * 1.3) * 0.012 + Math.sin(t * 2.9) * 0.005; c.p.y += Math.sin(t * 1.7 + 1) * 0.01; c.roll += Math.sin(t * 0.9) * 0.6;
  return c;
}
const KICKS = [A(0.5), A(1.2), T.tomba, T.tomba + 0.35, T.cafe, T.agentes, T.stF + 0.6, T.okTap];
const kick = t => { let s = 0; for (const k of KICKS) { const f = Math.round((t - k) * 30); if (f >= 0 && f < 7) s += (f % 2 ? -1 : 1) * (1 - f / 7) * 0.03; } return s; };

// ——— atuação ———
const place = (c, x, y, z, s = 1) => { c.m.visible = true; c.m.position.set(x, y, z); c.m.scale.setScalar(s); };
const EXPR = { worried: ['tired', 'surprised', 'tired', 'focus'], busy: ['focus', 'happy', 'focus', 'neutral'], joy: ['happy', 'neutral', 'happy', 'surprised'], mad: ['angry', 'focus', 'angry', 'angry'] };
const exprAt = (t, set, seed) => EXPR[set][Math.floor((t + rnd(seed) * 2) / (0.45 + rnd(seed + 3) * 0.3)) % 4];
const dart = (t, seed) => Math.sin(Math.floor(t * 2.2 + seed) * 2.7) * 0.7;
const sway = (t, seed) => Math.sin(t * 2.1 + seed) * 1.6;
const typing = (t, i) => ({ armL: 0.9 + Math.sin(t * 26 + i) * 0.18, bendL: 1.2, armR: 0.9 + Math.cos(t * 23 + i) * 0.18, bendR: 1.2 });
const agentPose = (t, i, extra = {}) => ({ e: exprAt(t, 'busy', 20 + i), glow: true, blink: blinkAt(t, 20 + i), look: dart(t, 20 + i), lean: sway(t, 20 + i), ...extra });
const seg = (t, a, b) => t >= a && t < b;

function actVoce(t) {
  let x = 0;
  const base = { blink: blinkAt(t, 1), look: dart(t, 1), lean: sway(t, 1) };
  let p;
  if (t < A(2.2)) p = { ...base, e: exprAt(t, 'worried', 1), sweat: true, armL: 2.3 + Math.sin(t * 9) * 0.2, bendL: 0.9, armR: 2.3 - Math.sin(t * 9) * 0.2, bendR: 0.9 };
  else if (t < T.whats) { const ty = Math.sin(t * 22) * 0.06; p = { ...base, e: 'tired', sweat: true, look: 0.5, armL: -0.15 + ty, bendL: -1.1, armR: -0.15 - ty, bendR: -1.1 }; }
  else if (t < T.pilha) p = { ...base, e: exprAt(t, 'worried', 2), sweat: true, phone: true, phoneGlow: Math.floor(t * 6) % 2 === 0, armR: 0.3, bendR: -2.9, armL: 0.9 + Math.sin(t * 5) * 0.4, bendL: 0.8 };
  else if (t < T.tomba) p = { ...base, e: exprAt(t, 'worried', 3), sweat: true, look: -0.8, armL: 0.2, armR: 0.2 };
  else if (t < T.contas) p = { ...base, e: t < T.tomba + 0.8 ? 'surprised' : 'tired', sweat: true, armL: t < T.tomba + 0.8 ? 2.5 : 0.2, armR: t < T.tomba + 0.8 ? 2.5 : 0.2, bendL: 0.3, bendR: 0.3 };
  else if (t < T.espera) p = { ...base, e: t > T.cafe && t < T.cafe + 0.8 ? 'surprised' : exprAt(t, 'worried', 4), sweat: true, lean: Math.sin(t * 4) * 7, look: Math.sin(t * 5) > 0 ? 1 : -1, armL: 0.6 + Math.sin(t * 8) * 0.6, bendL: 0.6, armR: 0.6 - Math.sin(t * 8) * 0.6, bendR: 0.6 };
  else if (t < T.vizinha) p = { ...base, e: exprAt(t, 'worried', 5), sweat: true, look: 0.6, phone: true, phoneGlow: true, armR: 0.3, bendR: -2.9, armL: 0.2 };
  else if (t < T.noite) p = { ...base, e: t > A(24.6) ? 'tired' : 'focus', look: t < A(24.6) ? 1 : 0, armL: 0.2, armR: 0.2, lean: t > A(24.6) ? 4 : base.lean };
  else if (t < T.dorme) { const ty = Math.sin(t * 10) * 0.05; p = { ...base, e: 'tired', blink: blinkAt(t, 1) || Math.sin(t * 3) > 0.7, armL: -0.15 + ty, bendL: -1.1, armR: -0.15 - ty, bendR: -1.1, lean: Math.sin(t * 1.2) * 4 }; }
  else if (t < T.ordem) p = { e: 'sleep', sleepTilt: 0.32, armL: -0.25, bendL: -1.5, armR: -0.25, bendR: -1.5, bob: Math.sin(t * 2.2) * 0.004 };
  else if (t < T.agentes) { const ty = Math.sin(t * 30) * 0.06; p = { ...base, e: t < T.ordem + 0.5 ? 'surprised' : exprAt(t, 'busy', 6), look: -0.3, armL: -0.15 + ty, bendL: -1.1, armR: -0.15 - ty, bendR: -1.1 }; }
  else if (t < T.stW) p = { ...base, e: t < T.agentes + 0.6 ? 'surprised' : 'happy', armL: 2.4, armR: 2.4, bendL: 0.3, bendR: 0.3 };
  else if (t < T.ok) p = { ...base, e: exprAt(t, 'joy', 7), armL: 2.9, bendL: 1.9, armR: 2.9, bendR: 1.9 };   // mãos atrás da cabeça
  else if (t < T.sai) { const tap = ease(t, T.okTap - 0.45, T.okTap - 0.05); p = { ...base, e: t > T.okTap ? 'happy' : 'focus', look: -0.5, armL: lerp(0.2, 2.2, tap), bendL: 0.5 * tap, armR: t > T.okTap ? 2.5 : 0.2, bendR: 0.3 }; }
  else if (t < T.fimNoite) { const go = ease(t, A(48.9), T.fimNoite); x = -go * 3.4;   // acena e vai embora
    p = { ...base, e: 'happy', look: -1, walk: go > 0 ? t * 9 : 0, armR: go > 0 ? 0.3 : 2.5 + Math.sin(t * 9) * 0.35, bendR: 0.3, armL: 0.3, lean: go > 0 ? -5 : base.lean };
    bag.visible = true; bag.position.set(x - 0.55, 0.75, -1.15); }
  else return;
  place(voce, x, 0, -1.25);
  voce.draw(g => drawOwner(g, p, CAST.voce));
}
function actRival(t) {
  const n = nightAt(t);
  if (t >= T.noite && t < T.fim) return;   // foi para casa
  let x = 9.2, p;
  if (t < T.vizinha + 1.4) { const sip = (t % 2.4) < 0.9; p = { e: exprAt(t, 'joy', 9), armR: sip ? 0.3 : 0.25, bendR: sip ? -2.7 : 0.2, armL: 1.9 + Math.sin(t * 7) * 0.25, bendL: 0.4 }; }
  else { const go = ease(t, A(24.0), A(25.6)); x = 9.2 - go * 2.5; p = { e: 'happy', look: -1, armR: 2.5 + Math.sin(t * 9) * 0.35, bendR: 0.3, armL: 0.3, walk: go > 0 && go < 1 ? t * 9 : 0 };
    bag.visible = true; bag.position.set(x - 0.5, 0.75, -1.15); }
  place(rival, x, 0, -1.25);
  rival.draw(g => drawOwner(g, { blink: blinkAt(t, 9), look: dart(t, 9) * 0.6, lean: sway(t, 9) - 3, ...p }, CAST.rival));
}

function frame(t) {
  SOMBRA.pintada = false;
  cards.forEach(c => c.m.visible = false); [...coins, ...envs, ...steam, ...conf, ...bills, ...nuvem].forEach(m => m.visible = false);
  bag.visible = false; bang.visible = false;
  const n = nightAt(t); setLight(n);
  // ambiente vivo
  const hr = hourAt(t);
  [SALA_A, B].forEach((r, j) => { r.anim.fan.rotation.y = t * 6 + j; r.anim.plant.rotation.z = Math.sin(t * 1.4 + j) * 0.05; r.anim.cortina0.rotation.z = Math.sin(t * 1.1 + j) * 0.03; r.anim.cortina1.rotation.z = Math.sin(t * 1.3 + j) * 0.03;
    r.anim.hourH.rotation.z = -(hr % 12) / 12 * Math.PI * 2; r.anim.minH.rotation.z = -((hr % 1) * 60) / 60 * Math.PI * 2; });
  const spilled = ON.contas && t >= T.cafe && t < T.stE + 0.6;
  if (!spilled || t < T.cafe + 0.3) steam.forEach((m, i) => { const ph = ((t * 0.55 + i / steam.length) % 1); m.visible = true; m.position.set(SALA_A.mugPos.x + Math.sin(ph * 6 + i) * 0.04, SALA_A.mugPos.y + ph * 0.45, SALA_A.mugPos.z); m.scale.setScalar(0.6 + ph * 1.2); });
  // café derramado
  const tip = !ON.contas || t < T.cafe ? 0 : t < T.stE + 0.3 ? backOut(clamp((t - T.cafe) / 0.25)) : 1 - ease(t, T.stE + 0.3, T.stE + 0.6);
  if (mug) { mug.rotation.z = tip * 1.45; mug.position.y = DT + 0.08 - tip * 0.02; }
  const pud = !ON.contas || t < T.cafe + 0.1 ? 0 : t < T.stE + 0.3 ? sm((t - T.cafe - 0.1) / 0.6) : 1 - ease(t, T.stE + 0.3, T.stE + 0.7);
  puddle.visible = pud > 0.01; puddle.scale.setScalar(Math.max(0.01, pud) * (1 + Math.sin(t * 3) * 0.02));
  // sanduíche intocado (some quando a mesa fica arrumada)
  sand.visible = t < T.ok; sand.rotation.y = Math.sin(t * 0.5) * 0.05;
  // telefone fixo tocando
  const ring = (seg(t, T.whats, T.pilha) || seg(t, T.espera, T.vizinha)) && (t * 2.2 % 1) < 0.55;
  fone.userData.hs.position.y = 0.13 + (ring ? Math.abs(Math.sin(t * 60)) * 0.05 : 0); fone.rotation.z = ring ? Math.sin(t * 70) * 0.06 : 0;
  // pilha de processos: cresce, desaba, fica espalhada, o agente arruma
  stack.items.forEach((m, i) => {
    const cnt = t < T.pilha ? 9 : Math.min(40, 9 + (t - T.pilha) / 0.1); const k = cnt - i;
    const stacked = v3(stack.x + Math.sin(i * 2.3) * 0.025 + (i > 20 ? Math.sin(t * 6) * 0.004 * (i - 20) : 0), stack.y + i * 0.058, stack.z + Math.cos(i * 1.7) * 0.02);
    const floorP = v3(stack.x + (rnd(i) - 0.35) * 3.2, 0.03 + (i % 3) * 0.055, stack.z + 0.4 + rnd(i + 3) * 1.6);
    const shelf = v3(2.6, 0.5 + (i % 4) * 0.66, -3.1);
    if (!ON.pilha && t < T.stE + 0.15) { m.visible = i < 9; m.position.copy(stacked); m.rotation.set(0, Math.sin(i * 3.1) * 0.12, 0); return; }
    if (t < T.tomba) { m.visible = k > 0; if (!m.visible) return; const fall = Math.min(1, k); m.position.copy(stacked); m.position.y += (1 - fall) * 0.9; m.rotation.set(0, Math.sin(i * 3.1) * 0.12 + (1 - fall) * 0.6, 0); return; }
    if (t < T.stE + 0.15) { m.visible = true; const q = clamp((t - T.tomba - (39 - i) * 0.008) / 0.7); const pos = stacked.clone().lerp(floorP, sm(q)); pos.y += Math.sin(q * Math.PI) * (0.4 + i * 0.02); m.position.copy(pos); m.rotation.set(q * (rnd(i) - 0.5) * 6 * (q < 1 ? 1 : 0), Math.sin(i * 3.1) + q * rnd(i + 1) * 3, 0); return; }
    const q = clamp((t - T.stE - 0.15 - i * 0.025) / 0.5); m.visible = q < 1; if (!m.visible) return;
    const pos = (ON.pilha ? floorP : stacked).clone().lerp(shelf, sm(q)); pos.y += Math.sin(q * Math.PI) * 0.8; m.position.copy(pos); m.rotation.set(0, q * 4, 0); m.scale.setScalar(1 - q * 0.6);
  });
  stack.label.visible = ON.pilha ? t < T.tomba + 0.2 : t < T.stE; poseLabel(t);
  actVoce(t); actRival(t);
  // e-mails entrando pela janela (hook) e ficando na mesa até o agente arrumar
  envs.forEach((e, i) => { if (!ON.emails) return; const t0 = A(0.05) + i * 0.09, k = clamp((t - t0) / 0.55); if (t < t0) return;
    const rest = v3(-0.35 + (rnd(i) - 0.5) * 1.1, DT + 0.03 + (i % 5) * 0.022, -0.25 + (rnd(i + 4) - 0.5) * 0.5);
    const trayP = v3(-1.25, DT + 0.12 + Math.min(i, 10) * 0.012, -0.15);
    if (t < T.stE) { e.visible = true; e.position.set(lerp(-2.2, rest.x, k), lerp(2.0, rest.y, k) + Math.sin(k * Math.PI) * 0.5, lerp(-3.3, rest.z, k));
      e.rotation.set(Math.sin(k * 7 + i) * 0.4 * (1 - k) - k * Math.PI / 2, k * 2 + i, Math.sin(k * 5) * 0.5 * (1 - k)); return; }
    const q = clamp((t - T.stE - i * 0.05) / 0.45); e.visible = true; const pos = rest.clone().lerp(trayP, sm(q)); pos.y += Math.sin(q * Math.PI) * 0.35;
    e.position.copy(pos); e.rotation.set(-Math.PI / 2, (1 - q) * (i + 2) + q * 0, 0); });
  // caixa de entrada transbordando
  if (seg(t, A(2.6), T.whats)) { inbox.draw((g, cw, ch) => K.drawInbox(g, cw, ch, (t - A(2.6)) * 4, RT.textos?.emails)); place(inbox, 0.75, 1.75, -0.35, backOut(clamp((t - A(2.6)) / 0.25))); }
  // tempestade de WhatsApp (e um resto à noite)
  const msgs = (RT.textos?.whatsapp?.length >= 6 ? RT.textos.whatsapp : ['Oi, doutor!', 'Pode falar agora?', 'Viu meu processo?', 'Qual o valor da consulta?', 'Doutor???', 'Alô?']).slice(0, 6);
  const npos = [[-0.6, 1.95, -0.9], [0.05, 2.3, -0.95], [-0.8, 1.55, -0.6], [0.35, 1.7, -0.7], [-0.25, 2.65, -1.0], [-0.95, 2.35, -0.9]];
  if (seg(t, T.whats - 0.1, A(7.3))) notifs.forEach((nn, i) => { const t0 = T.whats + i * 0.45; if (t < t0) return; nn.draw((g, cw, ch) => K.drawNotif(g, cw, ch, msgs[i]));
    place(nn, npos[i][0], npos[i][1] + Math.sin((t - t0) * 8 + i) * 0.012, npos[i][2], 0.9 * backOut(clamp((t - t0) / 0.25))); });
  if (seg(t, A(27.6), T.dorme + 0.4)) notifs.slice(0, 2).forEach((nn, i) => { const t0 = A(27.7) + i * 0.6; if (t < t0) return; nn.draw((g, cw, ch) => K.drawNotif(g, cw, ch, msgs[i * 4]));
    place(nn, npos[i][0], npos[i][1], npos[i][2], 0.9 * backOut(clamp((t - t0) / 0.25))); });
  // contas: boletos voando em volta, livro bagunçado
  const ledgerOn = seg(t, T.contas, T.espera) || t >= T.stF;
  ledgerC.m.visible = ledgerOn; easels[1].visible = ledgerOn;
  if (seg(t, T.contas, T.espera)) ledgerC.draw((g, cw, ch) => K.drawMess(g, cw, ch, t));
  bills.forEach((b, i) => { if (!ON.contas || t < T.contas || t >= T.stF + 0.6) return; b.visible = true;
    const sw = clamp((t - T.contas - i * 0.06) / 2.2), ang = i * 0.9 + (t - T.contas) * 2.2, r = 0.45 + rnd(i) * 0.4;
    const air = v3(1.35 + Math.cos(ang) * r, 1.4 + Math.sin(ang * 1.3) * 0.35 + rnd(i) * 0.5, -0.7 + Math.sin(ang) * r * 0.5);
    const ground = v3(0.6 + (rnd(i + 2) - 0.5) * 3, 0.02 + (i % 2) * 0.01, 0.3 + rnd(i + 8) * 1.5);
    let pos = t < T.cafe ? v3(0.9, DT + 0.05, -0.3).lerp(air, sm(sw * 3)) : air.clone().lerp(ground, sm((t - T.cafe) / 0.8));
    if (t >= T.stF) pos = ground.clone().lerp(v3(2.55, 1.3, -1.5), sm((t - T.stF - i * 0.03) / 0.5));
    b.position.copy(pos); b.rotation.set(t < T.cafe + 0.8 ? ang * 2 : -Math.PI / 2, ang, t < T.cafe + 0.8 ? Math.sin(ang) : 0); });
  // cliente esperando, irritado, batendo o pé
  if (seg(t, T.espera, T.vizinha)) { place(cliente, -1.2, 0, 0.9);
    cliente.draw(g => drawOwner(g, { e: exprAt(t, 'mad', 51), blink: blinkAt(t, 51), look: 1, lean: Math.sin(t * 8) * 1.5, bob: Math.abs(Math.sin(t * 8)) * -0.006, armL: -0.5, bendL: -1.6, armR: -0.5, bendR: -1.6 }, CAST.cliente));
    bang.visible = true; const bk = backOut(clamp((t - T.espera - 0.4) / 0.3)); bang.position.set(-1.2, 2.15 + Math.sin(t * 6) * 0.03, 0.9); bang.scale.setScalar(bk * (1 + Math.sin(t * 10) * 0.08)); }
  // nuvenzinha de cansaço
  if (seg(t, A(24.6), T.dorme)) nuvem.forEach((c, i) => { c.visible = true; c.position.set(0.0 + Math.sin(t * 1.5 + i * 1.1) * 0.22, 2.15 + Math.cos(i * 1.7) * 0.07, -1.2); c.scale.setScalar(1.6 + Math.sin(t * 2 + i) * 0.2); });
  // agentes do vizinho (sempre trabalhando de dia)
  [[7.35, 0, -0.8], [11.0, 0, -0.9], [9.95, DT, -0.4]].forEach(([x, y, z], i) => { const a = agents[3 + i];
    if (seg(t, T.agentes - 0.3, T.fimNoite)) return; place(a, x + Math.sin(t * 0.8 + i) * (i === 1 ? 0.5 : 0.05), y, z);
    a.draw(g => drawAgent(g, agentPose(t, 3 + i, i === 1 ? { walk: t * 9, armL: 0.3 + Math.sin(t * 9) * 0.4, armR: 0.3 - Math.sin(t * 9) * 0.4 } : typing(t, i)))); });
  // a ordem (frase digitada)
  if (seg(t, T.ordem + 0.3, T.agentes + 0.2)) {
    const full = RT.textos?.ordem || 'Responda quem perguntar preço e horário. Se pedirem desconto, me chame.';
    const nn = Math.floor(full.length * clamp((t - T.ordem - 0.6) / 2.4)), send = clamp((t - T.agentes + 0.15) / 0.3);
    prompt.draw((g, cw, ch) => K.drawPrompt(g, cw, ch, full.slice(0, nn), Math.floor(t * 4) % 2 === 0 || nn < full.length));
    const p = v3(0.15, 2.15, -0.6).lerp(v3(0.55, 1.0, -0.5), sm(send)); place(prompt, p.x, p.y, p.z, backOut(clamp((t - T.ordem - 0.3) / 0.25)) * (1 - sm(send)) + 0.001);
  }
  // seus agentes
  const pf = t - T.agentes, homes = [[-1.95, 0, -1.2], [1.85, 0, -1.1], [-2.35, 0, 0.5]];
  poofs.forEach((p, i) => { if (pf > 0 && pf < 0.6) { p.draw((g, cw, ch) => drawPoof(g, cw, ch, pf / 0.6)); place(p, 0.3 + i * 0.3, 1.1 + i * 0.12, -0.4); } });
  if (pf > 0) agents.slice(0, 3).forEach((a, i) => {
    const k = clamp((pf - i * 0.12) / 0.55); if (pf - i * 0.12 < 0) return;
    let pos = v3(0.55, DT, -0.5).lerp(v3(...homes[i]), sm(k)); pos.y += Math.sin(k * Math.PI) * 0.8;
    const late = t >= T.fimNoite; if (late) pos = v3(...[[-2.0, 0, -1.2], [2.0, 0, -1.0], [-0.9, 0, 0.4]][i]).add(v3(Math.sin(t * 0.9 + i) * 0.4, 0, 0));
    place(a, pos.x, pos.y, pos.z, 0.35 + 0.65 * backOut(clamp(k * 1.6)));
    let extra = k < 1 ? { armL: 2.4, armR: 2.4, e: 'happy' } : typing(t, i);
    if (i === 1 && seg(t, T.stF - 0.1, T.stC)) extra = { armL: 2.2 + Math.sin(t * 10) * 0.3, bendL: 0.3, e: 'happy', armR: 0.3 };
    if (i === 2 && seg(t, T.stC - 0.1, T.stE)) extra = { armL: 1.9 + Math.sin(t * 6) * 0.15, bendL: 0.6, armR: 0.3, look: -1 };
    if (i === 0 && seg(t, T.stE - 0.1, T.ok)) extra = { armL: 2.0 + Math.sin(t * 8) * 0.5, bendL: 0.4, armR: 2.0 - Math.sin(t * 8) * 0.5, bendR: 0.4, e: 'happy' };
    if (seg(t, T.okTap, T.sai)) extra = { e: 'happy', armL: 2.5 + Math.sin(t * 12 + i) * 0.3, armR: 2.5 - Math.sin(t * 12 + i) * 0.3, hop: Math.max(0, Math.sin((t - T.okTap) * 9 + i)) * 0.06 };
    if (seg(t, T.sai, T.fimNoite)) extra = { e: 'happy', armR: 2.5 + Math.sin(t * 9 + i) * 0.3, armL: 0.3, look: -1 };
    if (late) extra = { walk: t * 9 + i, armL: 0.3 + Math.sin(t * 9 + i) * 0.4, armR: 0.3 - Math.sin(t * 9 + i) * 0.4, e: 'happy' };
    a.draw(g => drawAgent(g, agentPose(t, i, extra)));
  });
  // estações
  const pon = t >= T.stW - 0.3 && t < T.stC; phoneC.m.visible = pon; easels[0].visible = pon; crmC.m.visible = t >= T.stC - 0.3; easels[2].visible = crmC.m.visible;
  const popS = (c, t0) => c.m.scale.setScalar(backOut(clamp((t - t0) / 0.3)));
  popS(phoneC, T.stW - 0.3); popS(crmC, T.stC - 0.3); if (t >= T.stF) popS(ledgerC, T.stF - 0.1); else ledgerC.m.scale.setScalar(1);
  if (pon) phoneC.draw((g, cw, ch) => K.drawPhone(g, cw, ch, clamp((t - T.stW) / 0.3, 0, 4) + Math.max(0, t - T.stW - 0.3) * 2.2));
  if (seg(t, T.stW, T.stF + 0.4)) { place(zap, -3.5, 0, -1.2, 0.88);
    zap.draw(g => drawOwner(g, { e: t > T.stW + 0.7 ? exprAt(t, 'joy', 31) : 'neutral', blink: blinkAt(t, 31), look: 0.6, lean: sway(t, 31), phone: true, phoneGlow: true, armR: 0.3, bendR: -2.9, armL: t > T.stW + 1.0 ? 2.4 : 0.3, bendL: 0.3 }, CAST.zap)); }
  if (t >= T.stF) ledgerC.draw((g, cw, ch) => K.drawLedger(g, cw, ch, clamp((t - T.stF) / 0.3) + clamp((t - T.stF - 0.6) / 0.12) + clamp((t - T.stF - 1.0) / 0.3)));
  if (seg(t, T.stF + 0.3, T.stC + 1.0)) coins.forEach((c, i) => { const t0 = T.stF + 0.3 + i * 0.045, k = clamp((t - t0) / 0.5); if (t < t0) return; c.visible = true;
    const sx = 1.55 + (rnd(i) - 0.5) * 0.25, sz = -0.25 + (rnd(i + 5) - 0.5) * 0.2; c.position.set(lerp(2.1, sx, k), lerp(1.6, 0.06 + Math.min(i, 14) * 0.016, k * k), lerp(-1.0, sz, k)); c.rotation.set(k * 9 + i, 0, k * 5); });
  if (crmC.m.visible) crmC.draw((g, cw, ch) => K.drawCRM(g, cw, ch, clamp((t - T.stC) / 0.45) + clamp((t - T.stC - 1.4) / 0.3)));
  if (seg(t, A(41.5), T.stE + 0.3)) { place(ana, -3.0, 0, -2.4, backOut(clamp((t - A(41.5)) / 0.3)));
    ana.draw(g => drawOwner(g, { e: exprAt(t, 'joy', 41), blink: blinkAt(t, 41), look: 0.5, lean: sway(t, 41), armR: 2.4 + Math.sin(t * 10) * 0.3, bendR: 0.3, armL: 0.3 }, CAST.ana)); }
  cal.scale.setScalar(seg(t, A(41.9), A(42.45)) ? 1 + Math.sin(clamp((t - A(41.9)) / 0.55) * Math.PI) * 0.35 : 1);
  // pedido de OK
  if (seg(t, T.ok, T.sai - 0.1)) {
    const press = clamp((t - T.okTap + 0.1) / 0.2), done = t > T.okTap + 0.1;
    approval.draw((g, cw, ch) => K.drawApproval(g, cw, ch, press, done));
    place(approval, 0.15, 2.25 + Math.sin(t * 2) * 0.01, -0.45, backOut(clamp((t - T.ok) / 0.3)));
    if (done) conf.forEach((c, i) => { const k = clamp((t - T.okTap - 0.1 - rnd(i) * 0.2) / 1.4); if (k <= 0) return; c.visible = true;
      c.position.set(0.15 + (rnd(i * 3) - 0.5) * 2.4 * Math.min(1, k * 4), 2.6 + Math.sin(Math.min(1, k * 3) * Math.PI / 2) * 0.5 - k * k * 2.4, -0.4 + (rnd(i * 7) - 0.5) * 1.2); c.rotation.set(k * 12 + i, k * 9, i); });
  }
  // dormindo (ato 1) / agentes à noite (ato 3)
  if (seg(t, T.dorme, T.ordem)) { zz.draw((g, cw, ch) => K.drawZ(g, cw, ch)); place(zz, 0.55, 1.95 + Math.sin(t * 2) * 0.05, -1.1, 0.9); }
  if (t >= T.fimNoite) {
    const words = ['✓ Respondido', '✓ Lançado', '✓ Anotado'];
    chips.forEach((c, i) => { const ph = ((t * 0.7 + i * 0.33) % 1); c.draw((g, cw, ch) => K.drawChip(g, cw, ch, words[i]));
      const base = [[-2.0, 0, -1.2], [2.0, 0, -1.0], [-0.9, 0, 0.4]][i]; place(c, base[0], 1.3 + ph * 1.1, base[2], (ph < 0.12 ? backOut(ph / 0.12) : 1) * (ph > 0.85 ? 1 - (ph - 0.85) / 0.15 : 1)); });
  }
  // câmera e render
  const c = camAt(Math.min(t, FIM));
  cam.position.copy(c.p); cam.fov = c.fov; cam.updateProjectionMatrix(); cam.lookAt(c.l); cam.rotateZ(THREE.MathUtils.degToRad(c.roll) + kick(t));
  sky.position.copy(cam.position);
  cards.forEach(cd => { if (!cd.m.visible) return; const f = cd.m.userData.face;
    if (f === 'screen') cd.m.quaternion.copy(cam.quaternion);
    else if (f === 'yaw') { const d = cam.position.clone().sub(cd.m.position); cd.m.rotation.set(0, Math.atan2(d.x, d.z), 0); } });
  sun.target.position.set(c.l.x, 0, c.l.z); sun.position.set(c.l.x - 4, 8, c.l.z + 6); sun.target.updateMatrixWorld();   // mesma direção; a área de sombra acompanha o que a câmera olha
  integrar(); R.shadowMap.needsUpdate = true;
  dof.material.uniforms.foco.value = Math.max(1.2, c.p.distanceTo(c.l));
  worldMeshes.forEach(w => w.o.material = normalMat); cards.forEach(cd => cd.m.material = cd.m.userData.mask);
  cam.layers.set(0); cam.layers.enable(1); R.setRenderTarget(rtN); R.setClearColor(new THREE.Color(0.5, 0.5, 1.0), 1); R.clear(); R.render(scene, cam);
  worldMeshes.forEach(w => w.o.material = w.mat); cards.forEach(cd => cd.m.material = cd.m.userData.mat);
  cam.layers.enable(2); R.setRenderTarget(rtC); R.setClearColor('#000000', 1); R.clear(); R.render(scene, cam);
  R.setRenderTarget(rtP); R.render(postScene, quadCam);
  R.setRenderTarget(null); R.render(dofScene, quadCam);
  SOMBRA.pintada = true;
  overlay(t);
}
function poseLabel(t) { const cnt = t < T.pilha ? 9 : Math.min(40, 9 + (t - T.pilha) / 0.1); stack.label.position.set(stack.x, stack.y + cnt * 0.058 + 0.15, stack.z + 0.2); }

const ui = document.getElementById('ui').getContext('2d');
const agentEnd = document.createElement('canvas'); agentEnd.width = 600; agentEnd.height = 1000;
function endCard(t) {
  const g = ui, L = t - FIM;
  const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#0d2236'); gr.addColorStop(1, '#1f4fa8'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  g.save(); g.translate(540, 700); g.rotate(L * 0.35); g.globalAlpha = 0.08; g.fillStyle = '#ffffff';
  for (let i = 0; i < 16; i++) { g.rotate(Math.PI / 8); g.beginPath(); g.moveTo(0, 0); g.lineTo(-90, -1500); g.lineTo(90, -1500); g.fill(); } g.restore();
  for (let i = 0; i < 46; i++) { const x = (rnd(i) * 1080 + Math.sin(L * 2 + i) * 30), y = ((rnd(i + 7) * 1920 + L * (180 + rnd(i + 3) * 160)) % 2000) - 40;
    g.save(); g.translate(x, y); g.rotate(L * 4 + i); g.fillStyle = ['#1f6feb', '#5df08f', '#f2c230', '#ffffff', '#e0453c'][i % 5]; g.fillRect(-9, -14, 18, 28); g.restore(); }
  const pop = d => backOut(clamp((L - d) / 0.3)), al = d => clamp((L - d) / 0.1);
  g.save(); g.translate(540, 470 + Math.sin(L * 3) * 8); const s = pop(0.05); g.scale(s, s); g.globalAlpha = al(0.05);
  K.rr(g, -118, -106, 236, 236, 56, INK, 0); K.rr(g, -126, -126, 252, 252, 58, '#1f6feb', 9, INK);
  g.fillStyle = '#fff'; g.font = '700 104px Inter'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('mb', 0, 4); g.restore();
  g.save(); g.globalAlpha = al(0.2); g.fillStyle = '#ffffff'; g.font = '700 132px Garamond'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.translate(540, 715); g.scale(pop(0.2), pop(0.2)); g.fillText('meu-bot', 0, 0); g.restore();
  g.save(); g.globalAlpha = al(0.4); g.fillStyle = '#c9d8ee'; g.font = '500 40px Inter'; g.textAlign = 'center'; g.fillText('O sistema operacional agêntico do empresário', 540, 815); g.restore();
  g.save(); g.translate(540, 950); const s3 = pop(0.6) * (1 + Math.sin(L * 5) * 0.025); g.scale(s3, s3); g.globalAlpha = al(0.6);
  K.rr(g, -372, -58, 760, 128, 64, INK, 0); K.rr(g, -380, -66, 760, 128, 64, '#e6f6ec', 8, INK);
  g.fillStyle = '#0b4f2b'; g.font = '800 56px Inter'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('Testar grátis por 3 dias', 0, 0); g.restore();
  g.save(); g.globalAlpha = al(0.9); g.fillStyle = '#ffffff'; g.font = '600 44px Inter'; g.textAlign = 'center'; g.fillText('Sem cartão de crédito', 540, 1080); g.restore();
  g.save(); g.globalAlpha = al(1.1); g.fillStyle = '#ffffff'; g.font = '800 64px Inter'; g.textAlign = 'center'; g.fillText('agentesgrok.com', 540, 1180); g.restore();
  g.save(); g.globalAlpha = al(1.3) * 0.85; g.fillStyle = '#c9d8ee'; g.font = '500 32px Inter'; g.textAlign = 'center'; g.fillText('Para Mac com chip Apple (M1 ou mais novo)', 540, 1245); g.restore();
  drawAgent(agentEnd.getContext('2d'), { e: 'happy', glow: true, armR: 2.5 + Math.sin(L * 9) * 0.35, bendR: 0.3, armL: 0.6 + Math.sin(L * 7) * 0.3, blink: blinkAt(t, 77), hop: Math.max(0, Math.sin(L * 5)) * 0.06, lean: Math.sin(L * 3) * 4 });
  g.save(); g.globalAlpha = al(0.3); g.translate(540, 1530); g.scale(pop(0.3) * 0.25, pop(0.3) * 0.25); g.drawImage(agentEnd, -300, -975); g.restore();
}
function overlay(t) {
  ui.clearRect(0, 0, W, H);
  const ir = ease(t, FIM - 0.35, FIM);
  if (ir > 0 && t < FIM) { ui.save(); ui.fillStyle = '#0d2236'; ui.beginPath(); ui.rect(0, 0, W, H); ui.arc(540, 900, (1 - ir) * 1250 + 1, 0, Math.PI * 2, true); ui.fill('evenodd');
    ui.lineWidth = 14; ui.strokeStyle = INK; ui.beginPath(); ui.arc(540, 900, (1 - ir) * 1250 + 1, 0, Math.PI * 2); ui.stroke(); ui.restore(); }
  if (t >= FIM) endCard(t);
}
await Promise.all([400, 500, 600, 700, 800].flatMap(w => [`${w} 40px Inter`, `${w} 40px Garamond`]).map(f => document.fonts.load(f)));
window.DUR = DUR; window.T = Object.fromEntries(Object.entries(T).map(([k, v]) => [k, paraReal(v)])); window.MARCAS = window.T; window.render = t => frame(paraBase(t)); frame(0); window.READY = true;
