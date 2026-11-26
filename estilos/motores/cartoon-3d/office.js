// Escritórios de advocacia em 3D (duas salas lado a lado, porta entre elas). Tudo geometria real com contorno de tinta;
// só os personagens são cartões 2D. Devolve os objetos animáveis (relógio, ventilador, vapor, pilha, moedas, envelopes...).
import * as THREE from './vendor/three.module.js';
import { toon } from './world.js';

const rnd = s => { const x = Math.sin(s * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const tex = c => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const box = (w, h, d, mat, x, y, z, parent) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); parent.add(m); return m; };

function signTex(text, bg, fg, w = 512, h = 160, font = 'Garamond', size = 84) {
  const c = cv(w, h), g = c.getContext('2d');
  g.fillStyle = bg; g.fillRect(0, 0, w, h); g.lineWidth = 12; g.strokeStyle = '#0b0a0c'; g.strokeRect(6, 6, w - 12, h - 12);
  g.fillStyle = fg; g.font = `800 ${size}px ${font}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, w / 2, h / 2 + 4);
  return tex(c);
}
export const signMat = (text, bg, fg, o = {}) => new THREE.MeshBasicMaterial({ map: signTex(text, bg, fg, o.w, o.h, o.font, o.size) });

function floorTex(base) {
  const c = cv(512, 512), g = c.getContext('2d');
  for (let i = 0; i < 8; i++) for (let j = 0; j < 4; j++) {
    const v = rnd(i * 13 + j * 7); g.fillStyle = `hsl(${base},${38 + v * 12}%,${44 + v * 10}%)`;
    const off = (i % 2) * 64; g.fillRect(j * 128 - off, i * 64, 128, 64); g.fillRect(j * 128 - off + 512, i * 64, 128, 64);
    g.fillStyle = 'rgba(20,10,10,.55)'; g.fillRect(0, i * 64, 512, 3); g.fillRect(j * 128 - off, i * 64, 3, 64);
  }
  const t = tex(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 3); return t;
}
function wallTex(col, stripe) {
  const c = cv(256, 256), g = c.getContext('2d'); g.fillStyle = col; g.fillRect(0, 0, 256, 256);
  g.fillStyle = stripe; for (let x = 0; x < 256; x += 32) g.fillRect(x, 0, 12, 256);
  const t = tex(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(6, 3); return t;
}
// paisagem atrás da janela (dia e noite)
function viewTex(night) {
  const c = cv(1024, 512), g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, night ? '#0b1636' : '#3e7fd2'); gr.addColorStop(1, night ? '#3a4f8f' : '#bcd6f0');
  g.fillStyle = gr; g.fillRect(0, 0, 1024, 512);
  if (night) { g.fillStyle = '#fff6dc'; g.beginPath(); g.arc(780, 110, 46, 0, 7); g.fill(); for (let i = 0; i < 70; i++) { g.fillStyle = 'rgba(255,255,255,.8)'; g.fillRect(rnd(i) * 1024, rnd(i + 9) * 260, 3, 3); } }
  for (let i = 0; i < 14; i++) {
    const x = i * 78 - 20, w = 60 + rnd(i) * 50, h = 140 + rnd(i * 3) * 220;
    g.fillStyle = night ? ['#1d2a52', '#26335f', '#1a2448'][i % 3] : ['#8a9cb8', '#9fb0c8', '#7d8fae'][i % 3]; g.fillRect(x, 512 - h, w, h);
    g.lineWidth = 4; g.strokeStyle = '#0b0a0c'; g.strokeRect(x, 512 - h, w, h);
    for (let yy = 512 - h + 16; yy < 500; yy += 28) for (let xx = x + 8; xx < x + w - 10; xx += 18) {
      g.fillStyle = night ? (rnd(xx * yy) > 0.45 ? '#ffd27a' : '#2b3a66') : '#dfe9f5'; g.fillRect(xx, yy, 9, 14);
    }
  }
  return tex(c);
}

// uma sala; ox = centro em x; palette = {wall, stripe, wood, accent}; door = 'right' | 'left' | null
export function buildRoom(scene, ox, pal, door) {
  const R = { group: new THREE.Group(), anim: {} }; const G = R.group; G.position.x = ox; scene.add(G);
  const W = 9, D = 7, H = 3.6, bz = -3.5;
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(W, D + 4), toon('#ffffff', { map: floorTex(pal.floorHue) })); floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0, 0); G.add(floor);
  const wallM = toon('#ffffff', { map: wallTex(pal.wall, pal.stripe) }), wain = toon(pal.wood);
  // parede do fundo com janela (aberta entre x -3.3..-1.1, y 1.0..2.7)
  const wx0 = -3.3, wx1 = -1.1, wy0 = 1.0, wy1 = 2.7;
  box(wx0 + W / 2, H, 0.2, wallM, (-W / 2 + wx0) / 2, H / 2, bz, G);
  box(W / 2 - wx1, H, 0.2, wallM, (wx1 + W / 2) / 2, H / 2, bz, G);
  box(wx1 - wx0, wy0, 0.2, wallM, (wx0 + wx1) / 2, wy0 / 2, bz, G);
  box(wx1 - wx0, H - wy1, 0.2, wallM, (wx0 + wx1) / 2, (H + wy1) / 2, bz, G);
  const frameM = toon('#f3efe4');
  [[wx0, 0.1], [wx1, 0.1], [(wx0 + wx1) / 2, 0.06]].forEach(([x, w]) => box(w, wy1 - wy0, 0.16, frameM, x, (wy0 + wy1) / 2, bz + 0.02, G));
  [wy0, wy1, (wy0 + wy1) / 2].forEach(y => box(wx1 - wx0 + 0.1, 0.08, 0.18, frameM, (wx0 + wx1) / 2, y, bz + 0.02, G));
  box(wx1 - wx0 + 0.4, 0.08, 0.3, frameM, (wx0 + wx1) / 2, wy0 - 0.04, bz + 0.12, G);
  R.viewDay = viewTex(false); R.viewNight = viewTex(true);
  R.viewMat = new THREE.MeshBasicMaterial({ map: R.viewDay }); const view = new THREE.Mesh(new THREE.PlaneGeometry(9, 4.5), R.viewMat); view.position.set(-2.2, 1.9, bz - 2.5); G.add(view);
  // cortinas
  [wx0 - 0.25, wx1 + 0.25].forEach((x, i) => { const c = box(0.4, 2.2, 0.12, toon(pal.accent), x, 1.95, bz + 0.15, G); R.anim['cortina' + i] = c; });
  // rodapé de madeira
  box(W, 0.9, 0.05, wain, 0, 0.45, bz + 0.12, G); box(W, 0.06, 0.1, toon('#3a2a20'), 0, 0.92, bz + 0.13, G);
  // paredes laterais (porta na direita: z -1.6..-0.3, y 0..2.3)
  const side = (x, withDoor) => {
    if (!withDoor) { box(0.2, H, D, wallM, x, H / 2, bz + D / 2, G); return; }
    const z0 = -1.7, z1 = -0.3, dh = 2.35;
    box(0.2, H, z0 - bz, wallM, x, H / 2, (bz + z0) / 2, G);
    box(0.2, H, bz + D - z1, wallM, x, H / 2, (z1 + bz + D) / 2, G);
    box(0.2, H - dh, z1 - z0, wallM, x, (H + dh) / 2, (z0 + z1) / 2, G);
    [z0, z1].forEach(z => box(0.26, dh, 0.1, frameM, x, dh / 2, z, G)); box(0.26, 0.1, z1 - z0 + 0.1, frameM, x, dh, (z0 + z1) / 2, G);
  };
  side(-W / 2, door === 'left'); side(W / 2, door === 'right');
  box(W, 0.1, D, toon('#f6f2ea'), 0, H, bz + D / 2, G);
  // mesa
  const woodM = toon(pal.desk), dz = -0.55;
  box(2.6, 0.09, 1.1, woodM, 0, 0.8, dz, G);
  box(2.5, 0.72, 0.08, toon(pal.deskDark), 0, 0.4, dz + 0.5, G);
  [-1.2, 1.2].forEach(x => box(0.1, 0.76, 1.0, toon(pal.deskDark), x, 0.38, dz, G));
  R.deskTop = 0.845; R.dz = dz;
  // cadeira atrás
  box(0.8, 1.3, 0.12, toon('#3a2a30'), 0.05, 0.95, -1.75, G);
  // estante à direita com livros
  const shx = 2.6;
  box(1.9, 2.8, 0.45, toon('#6b4a30'), shx, 1.4, bz + 0.33, G);
  for (let r = 0; r < 4; r++) {
    box(1.75, 0.05, 0.42, toon('#4a3020'), shx, 0.35 + r * 0.66, bz + 0.38, G);
    let x = shx - 0.82;
    for (let k = 0; x < shx + 0.8; k++) { const w = 0.07 + rnd(r * 31 + k) * 0.07, h = 0.36 + rnd(r * 7 + k * 3) * 0.2;
      const b = box(w, h, 0.3, toon(['#c0353a', '#2f5f9a', '#3a8a5a', '#d9a441', '#6a4a8a', '#8c3b2a', '#1e3a5f'][(r * 3 + k) % 7]), x + w / 2, 0.38 + r * 0.66 + h / 2, bz + 0.42, G);
      if (rnd(k + r * 11) > 0.85) b.rotation.z = 0.18; x += w + 0.012; }
  }
  // diplomas e relógio
  const dip = new THREE.Mesh(new THREE.PlaneGeometry(0.75, 0.55), signMat(pal.dip1 || 'DIPLOMA', '#fffaf0', '#7a2f2a', { w: 400, h: 300, size: 64 })); dip.position.set(0.0, 2.35, bz + 0.13); G.add(dip);
  box(0.85, 0.65, 0.04, toon('#c8a24a'), 0.0, 2.35, bz + 0.09, G);
  const dip2 = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.45), signMat(pal.dip2 || 'DIREITO', '#fffaf0', '#1e3a5f', { w: 400, h: 300, size: 64 })); dip2.position.set(0.95, 2.15, bz + 0.13); G.add(dip2);
  box(0.7, 0.55, 0.04, toon('#3a2a20'), 0.95, 2.15, bz + 0.09, G);
  const clockFace = new THREE.Mesh(new THREE.CircleGeometry(0.34, 32), new THREE.MeshBasicMaterial({ map: (() => { const c = cv(256, 256), g = c.getContext('2d'); g.fillStyle = '#fffaf0'; g.beginPath(); g.arc(128, 128, 124, 0, 7); g.fill(); g.lineWidth = 12; g.strokeStyle = '#0b0a0c'; g.stroke(); g.fillStyle = '#0b0a0c'; for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; g.fillRect(128 + Math.sin(a) * 100 - 5, 128 - Math.cos(a) * 100 - 5, 10, 10); } return tex(c); })() }));
  clockFace.position.set(-0.4, 3.0, bz + 0.135); G.add(clockFace); box(0.76, 0.76, 0.06, toon('#3a2a20'), -0.4, 3.0, bz + 0.08, G).geometry = new THREE.CylinderGeometry(0.38, 0.38, 0.06, 32).rotateX(Math.PI / 2);
  const hand = (len, w) => { const p = new THREE.Group(); const m = new THREE.Mesh(new THREE.BoxGeometry(w, len, 0.02), toon('#0b0a0c')); m.position.y = len / 2; p.add(m); p.position.set(-0.4, 3.0, bz + 0.15); G.add(p); return p; };
  R.anim.hourH = hand(0.18, 0.04); R.anim.minH = hand(0.27, 0.03);
  // planta
  box(0.5, 0.5, 0.5, toon('#c9714f'), -3.7, 0.25, -2.6, G).geometry = new THREE.CylinderGeometry(0.28, 0.22, 0.5, 16);
  const leaves = new THREE.Group(); leaves.position.set(-3.7, 0.5, -2.6); G.add(leaves);
  for (let i = 0; i < 6; i++) { const l = new THREE.Mesh(new THREE.IcosahedronGeometry(0.32, 0), toon(['#4f9a4a', '#5fa84f'][i % 2])); l.position.set(Math.sin(i * 1.7) * 0.25, 0.35 + i * 0.16, Math.cos(i * 1.7) * 0.2); l.scale.set(1, 1.4, 0.7); leaves.add(l); }
  R.anim.plant = leaves;
  // ventilador de teto
  const fan = new THREE.Group(); fan.position.set(0.2, H - 0.35, -0.8); G.add(fan);
  const fanHub = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.14, 16), toon('#2c3340')); fan.add(fanHub);
  box(0.04, 0.35, 0.04, toon('#2c3340'), 0, 0.2, 0, fan);
  for (let i = 0; i < 4; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.03, 0.16), toon('#8a5a3a')); b.position.x = 0.5; const p = new THREE.Group(); p.rotation.y = i * Math.PI / 2; p.add(b); fan.add(p); }
  R.anim.fan = fan;
  // abajur de mesa
  box(0.2, 0.04, 0.2, toon('#2c3340'), -1.0, R.deskTop + 0.02, dz - 0.2, G);
  box(0.03, 0.45, 0.03, toon('#2c3340'), -1.0, R.deskTop + 0.24, dz - 0.2, G);
  const shade = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.2, 20, 1, true), toon(pal.accent, { side: THREE.DoubleSide })); shade.position.set(-1.0, R.deskTop + 0.5, dz - 0.2); G.add(shade);
  R.bulb = new THREE.MeshBasicMaterial({ color: '#fff2c4' }); const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 8), R.bulb); bulb.position.set(-1.0, R.deskTop + 0.42, dz - 0.2); G.add(bulb);
  // notebook (sem logo), celular, caneca
  const lap = new THREE.Group(); lap.position.set(0.55, R.deskTop, dz + 0.05); lap.rotation.y = Math.PI - 0.35; G.add(lap);
  box(0.62, 0.03, 0.42, toon('#c9ced6'), 0, 0.015, 0, lap); const scr = box(0.62, 0.42, 0.025, toon('#b9bfc8'), 0, 0.21, -0.2, lap);
  R.laptop = lap;
  const mug = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.065, 0.16, 16), toon('#f3efe4')); mug.position.set(1.05, R.deskTop + 0.08, dz + 0.15); G.add(mug);
  R.mugPos = new THREE.Vector3(ox + 1.05, R.deskTop + 0.18, dz + 0.15);
  return R;
}

// pilha de processos: pastas que vão caindo uma a uma
export function makeStack(scene, x, y, z, n = 22) {
  const cols = ['#e8c77a', '#d9b45a', '#8fb7d6', '#e8a0a0', '#f3efe4'];
  const items = [];
  for (let i = 0; i < n; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.055, 0.32), toon(cols[i % cols.length])); m.visible = false; scene.add(m); items.push(m); }
  const label = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.16), signMat('PROCESSOS', '#fffaf0', '#c0353a', { w: 400, h: 128, font: 'Inter', size: 60 }));
  scene.add(label);
  return { items, label, x, y, z };
}
export function poseStack(S, count, t) {
  S.items.forEach((m, i) => {
    const k = count - i; m.visible = k > 0; if (!m.visible) return;
    const fall = Math.min(1, k); const yy = S.y + i * 0.058 + (1 - fall) * 0.9;
    m.position.set(S.x + Math.sin(i * 2.3) * 0.025, yy, S.z + Math.cos(i * 1.7) * 0.02); m.rotation.y = Math.sin(i * 3.1) * 0.12 + (1 - fall) * 0.6;
  });
  const top = S.y + Math.max(0, Math.min(count, S.items.length)) * 0.058;
  S.label.position.set(S.x, Math.max(S.y + 0.2, top + 0.15), S.z + 0.2);
}

// moedas (honorários) e envelopes (e-mails): pool de objetos 3D
export function makePool(scene, kind, n) {
  const arr = [];
  for (let i = 0; i < n; i++) {
    let m;
    if (kind === 'coin') m = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.022, 20), toon('#f2c230'));
    else if (kind === 'env') { m = new THREE.Group(); const b = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.22, 0.02), toon('#ffffff')); m.add(b);
      const f = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.1, 3), toon('#e8e2d4')); f.rotation.z = Math.PI; f.position.set(0, 0.06, 0.012); f.scale.set(1, 1, 0.1); m.add(f); }
    else if (kind === 'steam') m = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), toon('#ffffff'));
    else if (kind === 'confetti') m = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.1, 0.008), toon(['#1f6feb', '#128a4a', '#f2c230', '#e0453c', '#ffffff'][i % 5]));
    m.visible = false; scene.add(m); arr.push(m);
  }
  return arr;
}
