import { P } from './perfil.js';
// Mundo: uma rua de cidade pequena pintada (casas com fachada pintada em Canvas2D, telhados, árvores, postes),
// sombreamento em dois tons (MeshToonMaterial) e céu em degradê. Tudo determinístico.
import * as THREE from './vendor/three.module.js';
import { drawSign } from './cards.js';

const rnd = (s) => { const x = Math.sin(s * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const grad3 = (() => { const d = new Uint8Array([95, 95, 95, 255, 175, 175, 175, 255, 255, 255, 255, 255]); const t = new THREE.DataTexture(d, 3, 1); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();
export const toon = (color, extra = {}) => new THREE.MeshToonMaterial({ color, gradientMap: grad3, ...extra });
const tex = (cv) => { const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

// fachada pintada; devolve {map, emissive} (janelas acesas à noite)
function facade(w, h, base, seed, shop) {
  const S = 128, cw = Math.round(w * S), ch = Math.round(h * S);
  const c = canvas(cw, ch), g = c.getContext('2d'), e = canvas(cw, ch), ge = e.getContext('2d');
  ge.fillStyle = '#000'; ge.fillRect(0, 0, cw, ch);
  g.fillStyle = base; g.fillRect(0, 0, cw, ch);
  // manchas de tinta
  for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(${rnd(seed + i) > .5 ? '255,255,255' : '60,40,50'},${.03 + rnd(seed * 3 + i) * .04})`; g.beginPath(); g.ellipse(rnd(seed + i * 7) * cw, rnd(seed + i * 13) * ch, 30 + rnd(i) * 90, 20 + rnd(i + 1) * 60, 0, 0, 7); g.fill(); }
  // rodapé e cornija
  g.fillStyle = 'rgba(40,25,40,.28)'; g.fillRect(0, ch - 0.55 * S, cw, 0.55 * S);
  g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(0, 0, cw, 0.28 * S); g.fillStyle = '#0b0a0c'; g.fillRect(0, 0.28 * S, cw, 5); g.fillRect(0, ch - 0.55 * S, cw, 5);
  const floors = Math.max(2, Math.round(h / 2.9)), cols = Math.max(2, Math.round(w / 2.4));
  for (let f = 0; f < floors; f++) for (let k = 0; k < cols; k++) {
    const fx = (k + .5) / cols * cw, fy = ch - (f + .62) * (ch - 0.3 * S) / floors;
    if (f === 0 && shop) continue;
    if (f === 0 && k === Math.floor(cols / 2)) { // porta
      const dw = 1.1 * S, dh = 2.15 * S, x = fx - dw / 2, y = ch - 0.55 * S - dh + 0.55 * S - 6;
      g.fillStyle = ['#2f5f6a', '#7a2f2a', '#3b5b9a', '#5d7a3a'][seed % 4]; g.fillRect(x, y, dw, dh);
      g.lineWidth = 6; g.strokeStyle = '#0b0a0c'; g.strokeRect(x, y, dw, dh);
      g.fillStyle = '#e8c45a'; g.beginPath(); g.arc(x + dw * .78, y + dh * .55, 7, 0, 7); g.fill();
      ge.fillStyle = '#000'; continue;
    }
    const ww = 0.95 * S, wh = 1.35 * S, x = fx - ww / 2, y = fy - wh / 2;
    // venezianas
    g.fillStyle = ['#2f6a5a', '#7a3b3b', '#3b5b9a', '#5d7a3a', '#6a4a8a'][(seed + k) % 5];
    g.fillRect(x - ww * .42, y, ww * .38, wh); g.fillRect(x + ww * 1.04, y, ww * .38, wh);
    g.lineWidth = 4; g.strokeStyle = '#0b0a0c'; g.strokeRect(x - ww * .42, y, ww * .38, wh); g.strokeRect(x + ww * 1.04, y, ww * .38, wh);
    const gr = g.createLinearGradient(x, y, x + ww, y + wh); gr.addColorStop(0, '#4c6fa0'); gr.addColorStop(.5, '#7fa3cf'); gr.addColorStop(1, '#35507a');
    g.fillStyle = gr; g.fillRect(x, y, ww, wh);
    g.fillStyle = '#f3efe4'; g.fillRect(x + ww / 2 - 4, y, 8, wh); g.fillRect(x, y + wh * .45, ww, 8);
    g.lineWidth = 7; g.strokeStyle = '#0b0a0c'; g.strokeRect(x, y, ww, wh);
    g.fillStyle = '#f3efe4'; g.fillRect(x - 12, y + wh, ww + 24, 14); g.strokeRect(x - 12, y + wh, ww + 24, 14);
    if (rnd(seed * 11 + f * 5 + k) > 0.3) { ge.fillStyle = rnd(seed + f + k * 3) > .5 ? '#ffcf7a' : '#ffb85c'; ge.fillRect(x, y, ww, wh); ge.fillStyle = '#5a3a10'; ge.fillRect(x + ww / 2 - 4, y, 8, wh); ge.fillRect(x, y + wh * .45, ww, 8); }
  }
  if (shop) { // vitrine e porta da loja
    const y = ch - 0.55 * S - 2.4 * S, x = 0.5 * S, vw = cw - 1.0 * S;
    g.fillStyle = '#5a3a2a'; g.fillRect(x - 10, y - 10, vw + 20, 2.4 * S + 10);
    const gr = g.createLinearGradient(0, y, 0, y + 2.4 * S); gr.addColorStop(0, '#8fb3d9'); gr.addColorStop(1, '#4a6b94');
    g.fillStyle = gr; g.fillRect(x, y, vw, 2.4 * S - 6);
    // prateleiras com produtos
    for (let r = 0; r < 3; r++) { g.fillStyle = '#7a5236'; g.fillRect(x + 10, y + 40 + r * 0.72 * S + 60, vw - 20, 10);
      for (let i = 0; i < 14; i++) { g.fillStyle = P.vitrine[(i + r) % P.vitrine.length]; const bx = x + 26 + i * (vw - 50) / 14, bh = 30 + rnd(i + r * 9) * 34; g.fillRect(bx, y + 100 + r * 0.72 * S - bh, 26, bh); } }
    g.lineWidth = 8; g.strokeStyle = '#0b0a0c'; g.strokeRect(x, y, vw, 2.4 * S - 6);
    ge.fillStyle = '#ffd08a'; ge.fillRect(x, y, vw, 2.4 * S - 6);
  }
  return { map: tex(c), emissive: tex(e) };
}

function roofGeo(w, d, h) {
  const s = new THREE.Shape(); s.moveTo(-d / 2 - .35, 0); s.lineTo(d / 2 + .35, 0); s.lineTo(0, h); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: w + 0.5, bevelEnabled: false }); g.translate(0, 0, -(w + .5) / 2); g.rotateY(Math.PI / 2); return g;
}

export function buildWorld(scene, keep = []) {
  const near = (x, r) => keep.some(k => Math.abs(k - x) < r);
  const W = { houses: [], windowMats: [], lamps: [], lampMats: [] };
  // chão
  const sc = canvas(1024, 1024), sg = sc.getContext('2d');
  sg.fillStyle = '#a99a88'; sg.fillRect(0, 0, 1024, 1024);
  for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) { const v = rnd(x * 31 + y * 7); sg.fillStyle = `hsl(28,${10 + v * 10}%,${55 + v * 10}%)`; sg.beginPath(); sg.roundRect(x * 32 + 2 + (y % 2) * 16, y * 32 + 2, 28, 28, 7); sg.fill(); }
  const st = tex(sc); st.wrapS = st.wrapT = THREE.RepeatWrapping; st.repeat.set(60, 6);
  const street = new THREE.Mesh(new THREE.PlaneGeometry(240, 24), toon('#ffffff', { map: st }));
  street.rotation.x = -Math.PI / 2; street.position.set(10, 0, 4); scene.add(street);
  const walk = new THREE.Mesh(new THREE.BoxGeometry(240, 0.18, 4.6), toon('#d9cfbf')); walk.position.set(10, 0.09, -6.0); scene.add(walk);
  const curb = new THREE.Mesh(new THREE.BoxGeometry(240, 0.22, 0.3), toon('#bdb3a3')); curb.position.set(10, 0.11, -3.6); scene.add(curb);
  // fundo: segunda fileira de casas baixa e colinas
  const hill = new THREE.Mesh(new THREE.SphereGeometry(60, 24, 12), toon('#7fb069')); hill.position.set(-20, -42, -120); hill.scale.set(2.2, 1, 1); scene.add(hill);
  const hill2 = new THREE.Mesh(new THREE.SphereGeometry(50, 24, 12), toon('#8fbf74')); hill2.position.set(70, -36, -110); hill2.scale.set(2, 1, 1); scene.add(hill2);

  const colors = ['#b5654a', '#efe0c0', '#d9a441', '#c9714f', '#8fb7d6', '#9ccaa6', '#e8b4a0', '#d6c27a'];
  const roofC = ['#5a3b4a', '#3d4f6b', '#6b3a32', '#4a4a5a'];
  const list = [{ cx: 0, w: 8, i: 0, shop: true }];
  for (let xr = 4, k = 1; xr < 64; k += 2) { const w = 6 + Math.floor(rnd(k * 3) * 3); list.push({ cx: xr + w / 2, w, i: k }); xr += w; }
  for (let xl = -4, k = 2; xl > -40; k += 2) { const w = 6 + Math.floor(rnd(k * 3) * 3); list.push({ cx: xl - w / 2, w, i: k }); xl -= w; }
  for (const { cx, w, i, shop: isShop } of list) {
    const h = isShop ? 8.4 : [7, 8.4, 9.8][i % 3], d = 7;
    const col = isShop ? P.fachada : colors[i % colors.length];
    const f = facade(w, h, col, i + 1, isShop);
    const side = toon(col), front = toon('#ffffff', { map: f.map, emissiveMap: f.emissive, emissive: new THREE.Color('#ffffff'), emissiveIntensity: 0 });
    front.userData.night = isShop ? 0.3 : 0.95; W.windowMats.push(front);
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [side, side, side, side, front, side]);
    body.position.set(cx, h / 2, -8.3 - d / 2); scene.add(body);
    const roof = new THREE.Mesh(roofGeo(w, d, 2.6 + rnd(i) * 1.2), toon(roofC[i % 4])); roof.position.set(cx, h, body.position.z); scene.add(roof);
    const chim = new THREE.Mesh(new THREE.BoxGeometry(0.7, 2.2, 0.7), toon('#8c4a3a')); chim.position.set(cx + w * .25, h + 1.6, body.position.z - 1); scene.add(chim);
    W.houses.push({ cx, w, h, shop: !!isShop });
  }
  W.shopX = 0;
  // loja: toldo listrado + placa + balcão
  const sx = W.shopX;
  const ac = canvas(512, 256), ag = ac.getContext('2d');
  for (let k = 0; k < 16; k++) { ag.fillStyle = k % 2 ? '#f3efe4' : P.toldo; ag.fillRect(k * 32, 0, 32, 256); }
  ag.fillStyle = '#0b0a0c'; ag.fillRect(0, 250, 512, 6);
  const awn = new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.12, 2.2), [toon(P.toldo), toon(P.toldo), toon('#ffffff', { map: tex(ac) }), toon(P.toldoEscuro), toon(P.toldo), toon(P.toldo)]);
  awn.position.set(sx, 3.55, -7.2); awn.rotation.x = 0.32; scene.add(awn);
  const sgc = canvas(1024, 192); drawSign(sgc.getContext('2d'), 1024, 192);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 0.98), new THREE.MeshBasicMaterial({ map: tex(sgc), toneMapped: false }));
  sign.position.set(sx, 4.55, -8.25); scene.add(sign); W.sign = sign;
  const counter = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.9, 0.9), toon('#9a6a44')); counter.position.set(sx, 0.45, -6.3); scene.add(counter);
  const ctop = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.1, 1.05), toon('#6b4a30')); ctop.position.set(sx, 0.95, -6.3); scene.add(ctop);
  W.counterTop = 1.0;
  // notebook (sem logo)
  const lap = new THREE.Group();
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.03, 0.42), toon('#c9ced6')); base.position.y = 0.015; lap.add(base);
  const scr = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.42, 0.025), toon('#b9bfc8')); scr.position.set(0, 0.21, -0.2); scr.rotation.x = 0.0; lap.add(scr);
  lap.position.set(sx + 0.95, 1.0, -6.2); lap.rotation.y = Math.PI - 0.5; scene.add(lap); W.laptop = lap;
  // caixotes de frutas
  [[-2.4, P.caixotes.cores[0]], [2.4, P.caixotes.cores[1]]].forEach(([dx, c], k) => {
    const tipo = P.caixotes.tipo;
    if (tipo === 'pneu') { // pilha de pneus
      for (let j = 0; j < 3; j++) { const p = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.16, 10, 24), toon('#2a2a30')); p.rotation.x = Math.PI / 2; p.position.set(sx + dx, 0.18 + j * 0.3, -6.6); scene.add(p);
        const r = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.12, 20), toon(c)); r.position.set(sx + dx, 0.18 + j * 0.3, -6.6); scene.add(r); }
      return;
    }
    const cr = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.6, 0.7), toon(tipo === 'vaso' ? '#c9714f' : '#b07a4a')); cr.position.set(sx + dx, 0.48, -6.6); scene.add(cr);
    if (tipo === 'vaso') { // folhagem com flores
      const b = new THREE.Mesh(new THREE.IcosahedronGeometry(0.5, 1), toon('#4f9a4a')); b.position.set(sx + dx, 1.05, -6.6); b.scale.set(1.1, 0.8, 0.8); scene.add(b);
      for (let j = 0; j < 7; j++) { const f = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), toon(c)); f.position.set(sx + dx - .4 + (j % 4) * .27, 1.1 + (j % 3) * .12, -6.25 + (j % 2) * -.12); scene.add(f); }
      return;
    }
    for (let j = 0; j < 6; j++) { const f = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 8), toon(c)); f.position.set(sx + dx - .3 + (j % 3) * .3, 0.86, -6.75 + Math.floor(j / 3) * .28); scene.add(f); }
  });
  // árvores e postes
  for (let k = -30; k < 62; k += 9) {
    if (Math.abs(k + 2.5 - sx) < 5 || near(k + 2.5, 3.2)) continue;
    const t = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 2.6, 8), toon('#6b4a30')); t.position.set(k + 2.5, 1.3, -4.6); scene.add(t);
    const c = new THREE.Mesh(new THREE.IcosahedronGeometry(1.35, 1), toon(['#4f9a4a', '#5fa84f', '#478f45'][Math.abs(k) % 3])); c.position.set(k + 2.5, 3.3, -4.6); c.scale.set(1, 1.15, 1); scene.add(c);
  }
  const lampMat = new THREE.MeshBasicMaterial({ color: '#fff2c4', toneMapped: false });
  for (let k = -26; k < 62; k += 12) {
    if (near(k, 2.4)) continue;
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 3.6, 8), toon('#2c3340')); p.position.set(k, 1.8, -3.95); scene.add(p);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.42, 0.36), toon('#2c3340')); head.position.set(k, 3.75, -3.95); scene.add(head);
    const glass = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.3, 0.38), lampMat); glass.position.set(k, 3.72, -3.95); scene.add(glass);
    W.lamps.push(k);
  }
  W.lampMat = lampMat;
  return W;
}

// céu em degradê com estrelas e lua (noite) / sol (dia)
export function makeSky() {
  const m = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, night: { value: 0 }, moon: { value: new THREE.Vector3(.35, .45, -1).normalize() } },
    vertexShader: `varying vec3 vd; void main(){ vd = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `uniform vec3 top, hor, moon; uniform float night; varying vec3 vd;
      float h(vec3 p){ return fract(sin(dot(p, vec3(12.9898,78.233,37.719)))*43758.5453); }
      void main(){ float y = clamp(vd.y,0.,1.); vec3 c = mix(hor, top, pow(y, .55));
        if(night>0.){ vec3 q = floor(vd*420.); float s = step(.9965, h(q)) * smoothstep(.05,.3,vd.y); c += vec3(s)*night*.9;
          float md = dot(vd, moon); c = mix(c, vec3(1.,.97,.86), smoothstep(.9992,.9995,md)*night); c += vec3(.25,.28,.4)*smoothstep(.985,.9995,md)*night*.35; }
        gl_FragColor = vec4(c,1.); }`,
  });
  const s = new THREE.Mesh(new THREE.SphereGeometry(480, 32, 16), m); s.layers.set(2); return s;
}
