// O cenário: uma mesa de madeira real (nogueira, Poly Haven CC0), parede e janela da sala desfocadas ao fundo,
// objetos reais em escala (1 m = 125 pinos): celular, xícara com pires, luminária, livros, lápis.
// Sobre a mesa, uma base verde fosca com o escritório de peças. Luz de foto de brinquedo: chave direcional + softboxes.
// Técnica (luz, softbox, objetos em escala) aprendida em lemo-opuscar/styles/brick-toy/demo/set.js (LemoLab, MIT).
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import { COL, BRICK, PLATE, brick, plate, round, mesh, brickGeo, roundGeo, plastic, printed } from './bricks.js';
import { mulberry } from './lib.js';
import * as S from './screens.js';

export const M = 125, TOP = .3;
export const PHONE = { x: 29, z: 0, y: 1.05, w: 8.9, l: 19.0 };     // tela do celular (centro, topo)
export const CUP = { x: 31, z: -25 };
export const DESK = { x: -7, z: 1.2, top: TOP + PLATE + 2 * BRICK + PLATE };   // mesa de peças de frente para a câmera; o monitor olha para o dono (−z)
export const WALL_Z = -10.5;
export const BOARD = { crm: { x: -4.2, y: TOP + 3.1, z: WALL_Z + .62 }, ledger: { x: 5.6, y: TOP + 3.1, z: WALL_Z + .62 } };
export const CLOCK = { x: 12.6, y: TOP + 4.0, z: WALL_Z + .6 };

export async function buildSet(scene, renderer, RT) {
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), .04).texture;   // estúdio neutro (nada de tungstênio)
  scene.environmentIntensity = .45;
  scene.background = new THREE.Color('#2a2622');

  const tl = new THREE.TextureLoader(), tex = (f, srgb, rep = 3) => { const t = tl.load('assets/' + f); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep); t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
  const desk = new THREE.Mesh(new THREE.PlaneGeometry(520, 380), new THREE.MeshStandardMaterial({ map: tex('walnut_diff.jpg', true), normalMap: tex('walnut_nor.jpg'), roughnessMap: tex('walnut_rough.jpg'), roughness: 1, color: '#d8cfc4' }));
  desk.rotation.x = -Math.PI / 2; desk.position.set(0, 0, -30); desk.receiveShadow = true; scene.add(desk);
  const edge = new THREE.Mesh(new THREE.BoxGeometry(520, 8, 6), new THREE.MeshStandardMaterial({ map: tex('walnut_diff.jpg', true, 2), roughness: .6 })); edge.position.set(0, -4, 157); scene.add(edge);

  // a sala, desfocada ao fundo: parede, janela, quadro
  const wallMat = new THREE.MeshStandardMaterial({ color: '#cfc6b8', roughness: .95 });
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(1400, 700), wallMat); wall.position.set(0, 200, -220); scene.add(wall);
  const floorB = new THREE.Mesh(new THREE.PlaneGeometry(1400, 700), new THREE.MeshStandardMaterial({ color: '#5a4a3c', roughness: .9 })); floorB.rotation.x = -Math.PI / 2; floorB.position.set(0, -110, 0); scene.add(floorB);
  const winMat = new THREE.MeshBasicMaterial({ color: '#dfe9f5' });
  const win = new THREE.Mesh(new THREE.PlaneGeometry(220, 200), winMat); win.position.set(120, 170, -219); scene.add(win);
  const frameM = new THREE.MeshStandardMaterial({ color: '#f1ede4', roughness: .6 });
  for (const [w, h, x, y] of [[230, 10, 120, 270], [230, 10, 120, 70], [10, 210, 10, 170], [10, 210, 230, 170], [6, 200, 120, 170], [220, 6, 120, 170]]) { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, 6), frameM); b.position.set(x, y, -217); scene.add(b); }
  const pic = new THREE.Mesh(new THREE.BoxGeometry(90, 70, 3), new THREE.MeshStandardMaterial({ color: '#6f8f86', roughness: .8 })); pic.position.set(-140, 160, -218); scene.add(pic);

  // luz: chave quente-branca de cima/esquerda com sombra, fill frio, softboxes (reflexos retangulares no plástico)
  const key = new THREE.DirectionalLight('#fff4e8', 3.0); key.position.set(-60, 110, 50); key.target.position.set(0, 0, 0);
  key.castShadow = true; key.shadow.mapSize.set(4096, 4096); key.shadow.bias = -.0004; key.shadow.normalBias = .03; key.shadow.radius = 4;
  Object.assign(key.shadow.camera, { left: -40, right: 40, top: 40, bottom: -40, near: 10, far: 400 }); scene.add(key, key.target);
  const fill = new THREE.DirectionalLight('#cfe0ff', .45); fill.position.set(60, 40, -50); scene.add(fill);
  RectAreaLightUniformsLib.init();
  const box = (col, I, w, h, p, at) => { const l = new THREE.RectAreaLight(col, I, w, h); l.position.set(...p); l.lookAt(...at); scene.add(l); return l; };
  const softKey = box('#fff6ee', 6, 60, 40, [-40, 55, 60], [0, 4, 0]);
  const softRim = box('#e4eeff', 8, 60, 30, [45, 45, -70], [0, 6, 0]);
  const softTop = box('#fff6ee', 4, 50, 40, [10, 80, 10], [10, 0, -5]);

  // objetos reais
  const gl = new GLTFLoader(); const load = async n => (await gl.loadAsync(`assets/${n}/${n}.gltf`)).scene;
  const tea = await load('tea_set_01');
  const keep = { tea_set_01_cup_small_01: [CUP.x, CUP.z, .8], tea_set_01_saucer_circular_04: [CUP.x, CUP.z, 0] }, dead = [];
  tea.traverse(o => { if (!o.name.startsWith('tea_set_01_')) return; const k = keep[o.name]; if (!k) dead.push(o); else { o.position.set(k[0] / M, o.position.y + (o.name.includes('cup_small') ? .012 : 0), k[1] / M); o.rotation.y = k[2]; } });
  dead.forEach(o => o.parent.remove(o)); tea.scale.setScalar(M); scene.add(tea);
  const lamp = await load('desk_lamp_arm_01'); lamp.scale.setScalar(M); lamp.position.set(-95, 0, -70); lamp.rotation.y = 1.2; scene.add(lamp);
  for (const o of [tea, lamp]) o.traverse(m => { if (m.isMesh) m.castShadow = m.receiveShadow = true; });
  const bulb = new THREE.PointLight('#ffd49a', 0, 260, 1.6); bulb.position.set(-60, 48, -40); scene.add(bulb);
  // livros
  const R = mulberry(11), books = new THREE.Group(); books.position.set(-52, 0, -48); books.rotation.y = .5; scene.add(books);
  let by = 0; [[34, 4.2, 25, '#7b2d26'], [31, 3.4, 23, '#274b6d'], [33, 5, 24, '#3d5c3a'], [28, 3.6, 21, '#c9a45c']].forEach(([w, h, d, c]) => {
    const b = new THREE.Group(); b.position.y = by; b.rotation.y = (R() - .5) * .25;
    const cv = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ color: c, roughness: .75 })); cv.position.y = h / 2; b.add(cv);
    const pg = new THREE.Mesh(new THREE.BoxGeometry(w - .6, h - .7, d - .3), new THREE.MeshStandardMaterial({ color: '#efe6d2', roughness: .9 })); pg.position.set(.4, h / 2, 0); b.add(pg);
    b.traverse(m => { if (m.isMesh) m.castShadow = m.receiveShadow = true; }); books.add(b); by += h; });
  // lápis
  const pencil = new THREE.Group();
  const pb = new THREE.Mesh(new THREE.CylinderGeometry(.95, .95, 22, 6), new THREE.MeshStandardMaterial({ color: '#f3b61f', roughness: .45 }));
  const pw = new THREE.Mesh(new THREE.ConeGeometry(.95, 2.6, 6), new THREE.MeshStandardMaterial({ color: '#e9c89a', roughness: .8 })); pw.position.y = 12.3;
  const pl = new THREE.Mesh(new THREE.ConeGeometry(.3, .8, 12), new THREE.MeshStandardMaterial({ color: '#2b2b2b', roughness: .4 })); pl.position.y = 14;
  pencil.add(pb, pw, pl); pencil.rotation.set(Math.PI / 2, 0, 1.25); pencil.position.set(-36, .95, 16); pencil.traverse(m => { if (m.isMesh) m.castShadow = m.receiveShadow = true; }); scene.add(pencil);

  // celular real deitado na mesa (tela para cima, comprido no eixo z)
  const phone = new THREE.Group(); phone.position.set(PHONE.x, 0, PHONE.z); scene.add(phone);
  { const s = new THREE.Shape(), w = 9.6, l = 19.6, r = 1.4; s.moveTo(-w / 2 + r, -l / 2); s.lineTo(w / 2 - r, -l / 2); s.quadraticCurveTo(w / 2, -l / 2, w / 2, -l / 2 + r); s.lineTo(w / 2, l / 2 - r); s.quadraticCurveTo(w / 2, l / 2, w / 2 - r, l / 2); s.lineTo(-w / 2 + r, l / 2); s.quadraticCurveTo(-w / 2, l / 2, -w / 2, l / 2 - r); s.lineTo(-w / 2, -l / 2 + r); s.quadraticCurveTo(-w / 2, -l / 2, -w / 2 + r, -l / 2);
    const g = new THREE.ExtrudeGeometry(s, { depth: .8, bevelEnabled: true, bevelThickness: .12, bevelSize: .12, bevelSegments: 3 }); g.rotateX(Math.PI / 2); g.translate(0, .92, 0);
    const bodyM = new THREE.MeshPhysicalMaterial({ color: '#3a3d42', metalness: .7, roughness: .35, clearcoat: .6 });
    const pb = new THREE.Mesh(g, bodyM); pb.castShadow = pb.receiveShadow = true; phone.add(pb);
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(9.3, 19.3), new THREE.MeshPhysicalMaterial({ color: '#050608', roughness: .05, clearcoat: 1, metalness: .2 })); glass.rotation.x = -Math.PI / 2; glass.position.y = 1.045; phone.add(glass); }
  const scr = printed(PHONE.w, PHONE.l, 720, 1536); scr.m.rotation.x = -Math.PI / 2; scr.m.position.y = PHONE.y; scr.mat.color.set('#1a1a1a'); scr.mat.emissiveIntensity = .78; scr.mat.roughness = .15; phone.add(scr.m);

  // ——— o escritório de peças sobre a base verde (fosca) ———
  const bp = new THREE.Mesh(brickGeo(32, 24, .3), new THREE.MeshPhysicalMaterial({ color: '#4f9e3a', roughness: .55, clearcoat: .12, clearcoatRoughness: .5 }));
  bp.receiveShadow = bp.castShadow = true; scene.add(bp);
  const add = (m, x, y, z, ry = 0) => { m.position.set(x, y, z); m.rotation.y = ry; scene.add(m); return m; };
  // piso do escritório (ladrilhos claros)
  for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) add(plate(7, 7, (i + j) % 2 ? COL.tan : '#d9c48f', { tile: true }), -10.5 + i * 7, TOP, -7.5 + j * 7);
  const FL = TOP + PLATE;   // altura do piso
  // parede do fundo em aparelho de tijolos (branca com faixa azul-clara)
  const wallCols = [COL.white, COL.white, COL.white, '#9fc3e9', COL.white];
  for (let r = 0; r < 5; r++) { let x = -14 + (r % 2 ? 2 : 0); if (r % 2) add(brick(2, 1, wallCols[r]), -13, FL + r * BRICK, WALL_Z);
    while (x + 4 <= 14) { add(brick(4, 1, wallCols[r]), x + 2, FL + r * BRICK, WALL_Z); x += 4; } if (x < 14) add(brick(14 - x, 1, wallCols[r]), x + (14 - x) / 2, FL + r * BRICK, WALL_Z); }
  // quadros impressos (CRM e contas) e placa do negócio
  const crm = printed(7, 4.8, 700, 480); crm.m.position.set(BOARD.crm.x, BOARD.crm.y, BOARD.crm.z); scene.add(crm.m);
  const led = printed(7, 4.8, 700, 480); led.m.position.set(BOARD.ledger.x, BOARD.ledger.y, BOARD.ledger.z); scene.add(led.m);
  for (const b of [BOARD.crm, BOARD.ledger]) { add(brick(8, 1, COL.dgray, { h: PLATE }), b.x, b.y - 2.4 - .45, WALL_Z + .5); }
  const placaTxt = (RT.placas?.negocio || 'MEU NEGÓCIO').toUpperCase().slice(0, 16);
  add(brick(12, 1, COL.red, { h: PLATE }), 0.6, FL + 5 * BRICK, WALL_Z);
  const sg = printed(11, 2.2, 1000, 200); sg.m.position.set(0.6, FL + 5 * BRICK + PLATE + 1.1, WALL_Z); scene.add(sg.m);
  sg.draw((g, w, h) => S.sign(g, w, h, placaTxt, RT.placas?.fundo || '#c91a09', '#ffffff'));
  const sgBack = brick(12, 1, COL.red, { h: 2.4, tile: true }); sgBack.position.set(0.6, FL + 5 * BRICK + PLATE, WALL_Z - .55); scene.add(sgBack);
  // relógio de peças na parede (redondo 2×2 deitado de frente)
  const clock = new THREE.Group(); clock.position.set(CLOCK.x, CLOCK.y, CLOCK.z); scene.add(clock);
  { const face = mesh(roundGeo(1.5, PLATE, { tile: true }), COL.white); face.rotation.x = Math.PI / 2; clock.add(face);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(1.5, .16, 10, 36), plastic(COL.red)); rim.position.z = .2; clock.add(rim); }
  const hand = (len, w, col) => { const g = new THREE.Group(); const b = new THREE.Mesh(new THREE.BoxGeometry(w, len, .08), plastic(col)); b.position.y = len / 2; g.add(b); g.position.z = .45; clock.add(g); return g; };
  const hourH = hand(.8, .16, COL.black), minH = hand(1.2, .1, COL.black);
  // mesa com monitor e teclado
  const D = DESK;
  for (const [dx, dz] of [[-2.5, -1], [2.5, -1], [-2.5, 1], [2.5, 1]]) for (let i = 0; i < 2; i++) add(brick(1, 1, COL.brown), D.x + dx, FL + i * BRICK, D.z + dz);
  add(plate(6, 3, COL.brown), D.x, FL + 2 * BRICK, D.z);
  const dt = FL + 2 * BRICK + PLATE; D.top = dt;
  add(plate(2, 1, COL.dgray), D.x, dt, D.z + .8);
  const mon = new THREE.Mesh(new THREE.BoxGeometry(4.4, 2.7, .45), plastic(COL.black)); mon.position.set(D.x, dt + .45 + 1.35, D.z + 1.0); mon.castShadow = true; scene.add(mon);
  const monS = printed(4.0, 2.44, 760, 464); monS.m.rotation.y = Math.PI; monS.m.position.set(D.x, dt + .45 + 1.35, D.z + .76); monS.mat.color.set('#222'); scene.add(monS.m);
  add(plate(4, 1, COL.lgray, { tile: true }), D.x, dt, D.z - .6);
  const mug = add(round(.5, COL.white), D.x + 2.2, dt, D.z - .3);
  // planta no canto e arquivo
  add(round(1, COL.brown), -12.5, FL, -8.6); for (const [x, y, z] of [[-12.5, 1.3, -8.6], [-12.9, 2.4, -8.3], [-12.1, 3.2, -8.9], [-12.6, 4.0, -8.4]]) add(round(.5, COL.green), x, FL + y, z);
  // bandeja de e-mails (aparece montada pelo agente)
  const tray = new THREE.Group(); tray.position.set(-8.5, FL, 4.5); scene.add(tray);
  for (const [w, d, x, z] of [[5, 1, 0, -1.5], [5, 1, 0, 1.5], [1, 2, -2, 0], [1, 2, 2, 0]]) { const b = brick(w, d, COL.lgray, { h: PLATE * 2 }); b.position.set(x, 0, z); tray.add(b); }
  { const b = plate(3, 2, COL.dgray, { tile: true }); tray.add(b); }

  scene.traverse(o => { if (o.isMesh && o.castShadow === false && o.material && o.material.type === 'MeshPhysicalMaterial') { o.castShadow = o.receiveShadow = true; } });
  return { key, fill, bulb, softKey, softRim, softTop, winMat, wallMat, phone, scr, crm, led, monS, hourH, minH, mug, tray, FL, lamp };
}
export const groundY = (x, z) => (Math.abs(x) < 14 && z > -11 && z < 10) ? TOP + PLATE : (Math.abs(x) < 16 && Math.abs(z) < 12) ? TOP : 0;
