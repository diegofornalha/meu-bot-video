// Bonecos construídos só com peças (nada de silhueta de minifigura): pernas de colunas 1×1, tronco de tijolos 2×2,
// braços de redondos 1×1, cabeça redonda 2×2 com rosto impresso. Os membros giram nas juntas; nada dobra.
// Rig adaptado de lemo-opuscar/styles/brick-toy/demo/actors.js (LemoLab, MIT).
import * as THREE from 'three';
import { COL, BRICK, PLATE, brick, plate, round, mesh, roundGeo, plastic } from './bricks.js';

export const HIP = PLATE + 2 * BRICK, SHOULDER = HIP + PLATE + 2 * BRICK, ARM_L = 3 * BRICK;   // 2,8 · 5,6 · 3,6

// rosto impresso num painel curvo (cilindro aberto, como a viseira da demo) — muda de expressão
function faceDrawer(g, w, h, e, blink, pele) {
  g.clearRect(0, 0, w, h);
  const ink = '#1b1b1b', cx = w / 2, ey = h * .44, dx = w * .13;
  g.fillStyle = ink; g.strokeStyle = ink; g.lineCap = 'round'; g.lineWidth = 9;
  const eye = (x, open) => { g.beginPath(); if (open) g.ellipse(x, ey, 11, e === 'surprised' || e === 'alarm' ? 17 : 14, 0, 0, 7), g.fill(); else { g.moveTo(x - 13, ey + 2); g.quadraticCurveTo(x, ey + 10, x + 13, ey + 2); g.stroke(); } };
  const open = !blink && e !== 'sleep' && e !== 'proud';
  eye(cx - dx, open); eye(cx + dx, open);
  g.lineWidth = 7;
  const brow = (s, a) => { g.beginPath(); g.moveTo(cx + s * dx - 16, ey - 32 + a * s); g.lineTo(cx + s * dx + 16, ey - 32 - a * s); g.stroke(); };
  if (e === 'worried' || e === 'tired') { brow(-1, 7); brow(1, 7); }
  if (e === 'mad') { brow(-1, -8); brow(1, -8); }
  if (e === 'surprised' || e === 'alarm') { brow(-1, 0); brow(1, 0); g.save(); g.translate(0, -8); g.restore(); }
  g.lineWidth = 8; g.beginPath(); const my = h * .7;
  if (e === 'happy' || e === 'proud') { g.arc(cx, my - 22, 30, .15 * Math.PI, .85 * Math.PI); g.stroke(); }
  else if (e === 'surprised' || e === 'alarm') { g.ellipse(cx, my - 4, 13, 18, 0, 0, 7); g.fill(); }
  else if (e === 'worried' || e === 'mad' || e === 'tired') { g.arc(cx, my + 16, 24, 1.2 * Math.PI, 1.8 * Math.PI); g.stroke(); }
  else if (e === 'sleep') { g.moveTo(cx - 10, my - 4); g.lineTo(cx + 10, my - 4); g.stroke(); }
  else { g.moveTo(cx - 20, my - 6); g.quadraticCurveTo(cx, my + 4, cx + 20, my - 6); g.stroke(); }
  if (e === 'happy' || e === 'proud') { g.fillStyle = 'rgba(220,90,80,.28)'; g.beginPath(); g.ellipse(cx - dx * 1.7, my - 18, 16, 10, 0, 0, 7); g.ellipse(cx + dx * 1.7, my - 18, 16, 10, 0, 0, 7); g.fill(); }
  if (e === 'tired' || e === 'worried') { g.fillStyle = 'rgba(80,140,230,.8)'; g.beginPath(); const sx = cx + dx * 2.3, sy = ey - 26; g.moveTo(sx, sy - 16); g.quadraticCurveTo(sx + 13, sy + 6, sx, sy + 10); g.quadraticCurveTo(sx - 13, sy + 6, sx, sy - 16); g.fill(); }
}

function limbs(body, legCol, footCol, armCol, handCol) {
  const legs = [-.5, .5].map(x => {
    const g = new THREE.Group(); g.position.set(x, HIP, 0); body.add(g);
    for (let i = 0; i < 2; i++) { const b = brick(1, 1, legCol); b.position.y = -HIP + PLATE + i * BRICK; g.add(b); }
    const f = plate(1, 2, footCol); f.position.set(0, -HIP, .3); g.add(f);
    return g;
  });
  const arms = [-1.5, 1.5].map(x => {
    const g = new THREE.Group(); g.position.set(x, SHOULDER - .3, 0); body.add(g);
    for (let i = 0; i < 2; i++) { const b = mesh(roundGeo(.5), armCol); b.position.y = -ARM_L + .4 + i * BRICK + BRICK * .35; g.add(b); }
    const hand = mesh(roundGeo(.5, PLATE * 1.5), handCol); hand.position.y = -ARM_L + .3; g.add(hand);
    const tip = new THREE.Group(); tip.position.y = -ARM_L; g.add(tip);
    return { g, hand: tip };
  });
  return { legs, arms };
}

// o dono (e qualquer pessoa: cliente) — c = { pele, camisa, calca, cabelo, gravata, estilo: curto|longo|careca, sapato }
export function makePerson(c) {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const { legs, arms } = limbs(body, c.calca, c.sapato || COL.black, c.camisa, c.pele);
  const hip = plate(2, 2, c.calca); hip.position.y = HIP; body.add(hip);
  const torso = new THREE.Group(); body.add(torso);
  for (let i = 0; i < 2; i++) { const b = brick(2, 2, c.camisa, { tile: i === 1 }); b.position.y = HIP + PLATE + i * BRICK; torso.add(b); }
  if (c.gravata) {
    const t = new THREE.Mesh(new THREE.BoxGeometry(.42, 1.6, .12), plastic(c.gravata)); t.position.set(0, HIP + PLATE + 1.35, 1.0); torso.add(t);
    const k = new THREE.Mesh(new THREE.BoxGeometry(.5, .34, .14), plastic(c.gravata)); k.position.set(0, SHOULDER - .32, 1.0); torso.add(k);
    for (const s of [-1, 1]) { const col = new THREE.Mesh(new THREE.BoxGeometry(.55, .3, .1), plastic(COL.white)); col.position.set(s * .38, SHOULDER - .18, 1.0); col.rotation.z = s * .5; torso.add(col); }
  }
  const neck = mesh(roundGeo(.5, PLATE, { tile: true }), c.pele); neck.position.y = SHOULDER; body.add(neck);
  const head = new THREE.Group(); head.position.set(0, SHOULDER + PLATE, 0); body.add(head);
  const HH = BRICK * 1.5;
  const skull = mesh(roundGeo(1, HH, { tile: true }), c.pele); head.add(skull);
  // rosto
  const fc = document.createElement('canvas'); fc.width = 256; fc.height = 192;
  const ft = new THREE.CanvasTexture(fc); ft.colorSpace = THREE.SRGBColorSpace;
  const face = new THREE.Mesh(new THREE.CylinderGeometry(1.004, 1.004, HH * .9, 32, 1, true, -1.0, 2.0), new THREE.MeshStandardMaterial({ map: ft, transparent: true, roughness: .35, depthWrite: false }));
  face.position.y = HH / 2; head.add(face);
  // cabelo: uma "capa" redonda de peça (com pinos) que desce como franja; longo cobre a nuca
  if (c.estilo !== 'careca') {
    const top = mesh(roundGeo(1.08, .55), c.cabelo); top.position.y = HH - .42; head.add(top);
    if (c.estilo === 'longo') { const bk = new THREE.Mesh(new THREE.CylinderGeometry(1.08, 1.08, HH + .3, 32, 1, false, Math.PI * .58, Math.PI * .84), plastic(c.cabelo)); bk.position.y = HH / 2 - .3; head.add(bk); }
  }
  root.traverse(o => { if (o.isMesh && o !== face) o.castShadow = o.receiveShadow = true; });
  let lastFace = '';
  function pose(p) {
    root.position.set(p.x ?? 0, p.y ?? 0, p.z ?? 0); root.rotation.y = p.ry ?? 0;
    const sit = p.sit ?? 0;
    body.position.y = (p.bob ?? 0) - sit * (HIP - 1.0);
    body.rotation.x = p.lean ?? 0; body.rotation.z = p.roll ?? 0;
    legs[0].rotation.x = (p.legs?.[0] ?? 0) - sit * 1.5; legs[1].rotation.x = (p.legs?.[1] ?? 0) - sit * 1.5;
    const aL = p.armL ?? [0, .05], aR = p.armR ?? [0, .05];
    arms[0].g.rotation.set(aL[0], 0, -aL[1]); arms[1].g.rotation.set(aR[0], 0, aR[1]);
    head.rotation.set(p.nod ?? 0, p.look ?? 0, p.tilt ?? 0);
    const key = (p.e || 'neutral') + (p.blink ? 'b' : '');
    if (key !== lastFace) { faceDrawer(fc.getContext('2d'), 256, 192, p.e || 'neutral', p.blink, c.pele); ft.needsUpdate = true; lastFace = key; }
  }
  return { root, body, arms, legs, head, torso, pose, parts: [legs[0], legs[1], hip, torso, arms[0].g, arms[1].g, neck, head] };
}

// agente do meu-bot: robozinho de peças azuis #1f6feb, "mb" impresso no peito, olhos acesos
export function makeAgent(mbTex) {
  const MB = COL.mb, LH = PLATE + BRICK, SH = LH + PLATE + BRICK;   // quadril 1,6 · ombro 3,2
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const legs = [-.5, .5].map(x => {
    const g = new THREE.Group(); g.position.set(x, LH, 0); body.add(g);
    const b = mesh(roundGeo(.5), COL.white); b.position.y = -LH + PLATE; g.add(b);
    const f = plate(1, 2, MB); f.position.set(0, -LH, .3); g.add(f); return g;
  });
  const hip = plate(2, 2, COL.white); hip.position.y = LH; body.add(hip);
  const torso = new THREE.Group(); body.add(torso);
  const tb = brick(2, 2, MB, { tile: true }); tb.position.y = LH + PLATE; torso.add(tb);
  const chest = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.0), new THREE.MeshStandardMaterial({ map: mbTex, transparent: true, roughness: .3, emissive: '#ffffff', emissiveMap: mbTex, emissiveIntensity: .25 }));
  chest.position.set(0, LH + PLATE + .6, 1.006); torso.add(chest);
  const arms = [-1.5, 1.5].map(x => {
    const g = new THREE.Group(); g.position.set(x, SH - .3, 0); body.add(g);
    const b = mesh(roundGeo(.5, BRICK * 1.2), MB); b.position.y = -BRICK * 1.2 - .1; g.add(b);
    const h = mesh(roundGeo(.5, PLATE), COL.white); h.position.y = -BRICK * 1.2 - .5; g.add(h);
    const tip = new THREE.Group(); tip.position.y = -BRICK * 1.3 - .3; g.add(tip);
    return { g, hand: tip };
  });
  const head = new THREE.Group(); head.position.set(0, SH, 0); body.add(head);
  const neck = plate(1, 1, COL.white, { tile: true }); neck.position.y = SH - PLATE; body.add(neck);
  const hb = brick(2, 2, MB); head.add(hb);
  const visor = new THREE.Mesh(new THREE.BoxGeometry(1.7, .62, .1), plastic('#10284f')); visor.position.set(0, .62, 1.0); head.add(visor);
  const eyeMat = new THREE.MeshStandardMaterial({ color: '#e8f6ff', emissive: '#9fdcff', emissiveIntensity: 2.2 });
  const eyes = [-.38, .38].map(ex => { const e = new THREE.Mesh(new THREE.BoxGeometry(.34, .34, .06), eyeMat); e.position.set(ex, .62, 1.06); head.add(e); return e; });
  const ant = new THREE.Mesh(new THREE.CylinderGeometry(.06, .06, 1.0, 8), plastic(COL.lgray)); ant.position.set(.5, BRICK + .5, -.3); head.add(ant);
  const tip = new THREE.Mesh(new THREE.SphereGeometry(.2, 16, 12), new THREE.MeshStandardMaterial({ color: '#7fc4ff', emissive: '#4aa8ff', emissiveIntensity: 2.5 })); tip.position.set(.5, BRICK + 1.05, -.3); head.add(tip);
  root.traverse(o => { if (o.isMesh && o !== chest) o.castShadow = o.receiveShadow = true; });
  function pose(p) {
    root.position.set(p.x ?? 0, p.y ?? 0, p.z ?? 0); root.rotation.y = p.ry ?? 0; root.scale.setScalar(p.s ?? 1);
    body.position.y = p.bob ?? 0; body.rotation.x = p.lean ?? 0;
    legs[0].rotation.x = p.legs?.[0] ?? 0; legs[1].rotation.x = p.legs?.[1] ?? 0;
    const aL = p.armL ?? [0, .08], aR = p.armR ?? [0, .08];
    arms[0].g.rotation.set(aL[0], 0, -aL[1]); arms[1].g.rotation.set(aR[0], 0, aR[1]);
    head.rotation.set(p.nod ?? 0, p.look ?? 0, p.tilt ?? 0);
    eyes.forEach(e => e.scale.set(1, p.blink ? .15 : 1, 1)); eyeMat.emissiveIntensity = p.glow ?? 2.2;
  }
  // peças na ordem de montagem (voam do celular e encaixam)
  return { root, body, arms, legs, head, pose, parts: [legs[0], legs[1], hip, torso, arms[0].g, arms[1].g, neck, head] };
}

export function walkPose(phi, amp = .55) {
  const s = Math.sin(phi);
  return { legs: [s * amp, -s * amp], armL: [-s * amp * .6, .06], armR: [s * amp * .6, .06], bob: Math.abs(Math.cos(phi)) * .18 };
}
