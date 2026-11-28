// Peças: geometria (tijolo/placa/redondo com pinos e bisel) e plástico ABS com verniz e impressões digitais.
// Adaptado de lemo-opuscar/styles/brick-toy/demo/bricks.js (LemoLab, MIT). Unidade = 1 pino (8 mm); tijolo 1,2; placa 0,4.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const BRICK = 1.2, PLATE = 0.4, STUD_R = .24, STUD_H = .18;
export const COL = {
  red: '#c91a09', blue: '#0055bf', yellow: '#f2cd37', green: '#237841', white: '#f4f4f1', black: '#1b2a34',
  orange: '#fe8a18', lgray: '#a0a5a9', dgray: '#6c6e68', tan: '#e4cd9e', azure: '#36aebf', brown: '#7c4f2c', dtan: '#958a73',
  mb: '#1f6feb', lime: '#bbe90b', sand: '#a0bcac', pink: '#e4adc8',
};

function smudgeTex(seed = 1) {   // rugosidade: riscos finos + digitais (canal g)
  const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d');
  let s = seed * 9301; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
  x.fillStyle = 'rgb(0,44,0)'; x.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 18; i++) {
    const cx = R() * 512, cy = R() * 512, r0 = 20 + R() * 40;
    x.strokeStyle = 'rgba(0,120,0,.08)'; x.lineWidth = 1.2;
    for (let r = 4; r < r0; r += 3) { x.beginPath(); x.ellipse(cx, cy, r, r * .75, R() * 3, 0, Math.PI * 2); x.stroke(); }
  }
  for (let i = 0; i < 70; i++) {
    x.strokeStyle = `rgba(0,${90 + R() * 80 | 0},0,${.1 + R() * .2})`; x.lineWidth = .5 + R() * .8;
    const px = R() * 512, py = R() * 512, a = R() * Math.PI, l = 10 + R() * 60;
    x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(a) * l, py + Math.sin(a) * l); x.stroke();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
const SMUDGE = [1, 2, 3].map(smudgeTex);
const matCache = new Map();
export function plastic(color, o = {}) {
  const key = color + JSON.stringify(o);
  if (matCache.has(key)) return matCache.get(key);
  let m;
  if (o.trans) m = new THREE.MeshPhysicalMaterial({ color, transmission: .9, thickness: .8, roughness: .08, ior: 1.52, clearcoat: 1, transparent: true, opacity: .85 });
  else if (o.matte) m = new THREE.MeshPhysicalMaterial({ color, roughness: .6, clearcoat: .12, clearcoatRoughness: .5 });
  else { m = new THREE.MeshPhysicalMaterial({ color, roughness: 1, roughnessMap: SMUDGE[matCache.size % 3], clearcoat: .85, clearcoatRoughness: .07, specularIntensity: .9, envMapIntensity: 1.15 }); }
  if (o.glow) { m.emissive = new THREE.Color(o.glow); m.emissiveIntensity = o.glowI ?? 1; }
  matCache.set(key, m); return m;
}

function studs(w, d, y) {
  const gs = [];
  for (let i = 0; i < w; i++) for (let j = 0; j < d; j++) {
    const g = new THREE.CylinderGeometry(STUD_R, STUD_R, STUD_H, 24, 1); g.translate(i - w / 2 + .5, y + STUD_H / 2, j - d / 2 + .5); gs.push(g);
    const lip = new THREE.TorusGeometry(STUD_R - .02, .02, 6, 24); lip.rotateX(Math.PI / 2); lip.translate(i - w / 2 + .5, y + STUD_H - .01, j - d / 2 + .5); gs.push(lip);
  }
  return gs;
}
const clean = g => { const n = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(n.attributes)) if (!['position', 'normal', 'uv'].includes(k)) n.deleteAttribute(k); return n; };
const geoCache = new Map();
const cached = (key, fn) => { if (!geoCache.has(key)) geoCache.set(key, fn()); return geoCache.get(key); };

// tijolo/placa w×d, altura h; base em y=0
export function brickGeo(w, d, h = BRICK, o = {}) {
  return cached(`b${w}x${d}x${h}${o.tile ? 't' : ''}`, () => {
    const body = new RoundedBoxGeometry(w - .02, h - .01, d - .02, 3, Math.min(.06, h * .2)); body.translate(0, h / 2, 0);
    return mergeGeometries([body, ...(o.tile ? [] : studs(w, d, h))].map(clean));
  });
}
export function roundGeo(r, h = BRICK, o = {}) {   // redondo (1×1 r=.5, 2×2 r=1)
  return cached(`r${r}x${h}${o.tile ? 't' : ''}`, () => {
    const body = new THREE.CylinderGeometry(r - .01, r - .01, h - .01, 36, 1); body.translate(0, h / 2, 0);
    const n = Math.max(1, Math.round(r * 2));
    return mergeGeometries([body, ...(o.tile ? [] : studs(n, n, h))].map(clean));
  });
}
export function mesh(geo, color, o = {}) { const m = new THREE.Mesh(geo, plastic(color, o)); m.castShadow = true; m.receiveShadow = true; return m; }
export const brick = (w, d, color, o = {}) => mesh(brickGeo(w, d, o.h ?? BRICK, o), color, o);
export const plate = (w, d, color, o = {}) => mesh(brickGeo(w, d, PLATE, o), color, o);
export const round = (r, color, o = {}) => mesh(roundGeo(r, o.h ?? BRICK, o), color, o);

// peça impressa: um ladrilho/placa com uma face de tela (canvas) — telas, placas e cartões do cenário
export function printed(wm, hm, cw, ch) {
  const c = document.createElement('canvas'); c.width = cw; c.height = ch;
  const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8;
  const mat = new THREE.MeshStandardMaterial({ map: tx, roughness: .32, metalness: 0, emissive: '#ffffff', emissiveMap: tx, emissiveIntensity: 0 });
  mat.userData.screen = false;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(wm, hm), mat); m.receiveShadow = true;
  return { m, mat, tx, g: c.getContext('2d'), cw, ch, draw(fn) { fn(this.g, cw, ch); tx.needsUpdate = true; } };
}
