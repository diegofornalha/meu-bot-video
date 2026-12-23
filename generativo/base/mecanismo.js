// As peças do motor Mecanismo desmontado: engrenagens que engrenam de verdade, molas, parafusos, rolamentos, metais de
// estúdio e a vista explodida. Entram no kit do Corte 3D (corte.js). O eixo de tudo é o y: a máquina se desmonta para cima.
const PI2 = Math.PI * 2;
/** O perfil de uma engrenagem: pontos [x, y] da volta inteira, com um dente centrado no ângulo 0. */
export function perfilDeEngrenagem(dentes, modulo) {
  const r = dentes * modulo / 2, topo = r + modulo * 0.9, fundo = r - modulo * 1.15, p = [], passo = PI2 / dentes;
  // meia largura do dente em cada raio: folga pequena no raio primitivo, e o flanco afina para a ponta
  for (let i = 0; i < dentes; i++) for (const [raio, meia] of [[fundo, -0.34], [r - modulo * 0.5, -0.28], [r, -0.225], [r + modulo * 0.5, -0.15], [topo, -0.08], [topo, 0.08], [r + modulo * 0.5, 0.15], [r, 0.225], [r - modulo * 0.5, 0.28], [fundo, 0.34]]) { const a = (i + meia) * passo; p.push([Math.cos(a) * raio, Math.sin(a) * raio]); }
  return p;
}
/** O ângulo da engrenagem b (radianos) quando a está em `ta` e b fica na direção `fi` de a: sentidos opostos, dente no vão. */
export const anguloEngatado = (za, zb, fi, ta) => fi + Math.PI - (za / zb) * (ta - fi) - Math.PI / zb;
/** Quanto cada peça já andou quando a desmontagem está em k (0 a 1): saem em fila, cada uma no seu tempo. */
export function naFila(k, i, n, sobreposicao = 0.55) { const w = n < 2 ? 1 : 1 / (1 + (n - 1) * (1 - sobreposicao)), a = i * w * (1 - sobreposicao), u = Math.min(1, Math.max(0, (k - a) / w)); return u * u * u * (u * (u * 6 - 15) + 10); }

export function pecasDeMecanismo({ THREE, kit, scene, ceu, sol, ajuste }) {
  const METAIS = { ouro: ['#e0ac4a', 0.24], latao: ['#c99b4e', 0.34], aco: ['#c3c9cf', 0.26], grafite: ['#4a4f57', 0.4], cobre: ['#d07f52', 0.3], preto: ['#17191d', 0.45] }, feitos = new Map();
  let escova = null;
  /** Metal de estúdio: ouro, latao, aco, grafite, cobre, preto, rubi ou uma cor (pintura brilhante). */
  function metal(nome) {
    if (nome?.isMaterial) return nome; if (feitos.has(nome)) return feitos.get(nome);
    if (!escova) { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#808080'; g.fillRect(0, 0, 256, 256); let s = 9; const acaso = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 900; i++) { const v = 90 + acaso() * 90 | 0; g.strokeStyle = `rgba(${v},${v},${v},.35)`; const y = acaso() * 256; g.beginPath(); g.moveTo(0, y); g.lineTo(256, y); g.stroke(); } escova = new THREE.CanvasTexture(c); escova.wrapS = escova.wrapT = THREE.RepeatWrapping; escova.repeat.set(0.35, 0.35); }
    let m; const q = METAIS[nome];
    if (q) m = new THREE.MeshPhysicalMaterial({ color: q[0], metalness: 1, roughness: q[1], bumpMap: escova, bumpScale: 0.25, clearcoat: 0.25, clearcoatRoughness: 0.2 });
    else if (nome === 'rubi') m = new THREE.MeshPhysicalMaterial({ color: '#c0122f', metalness: 0, roughness: 0.08, clearcoat: 1, emissive: '#5a0010', emissiveIntensity: 0.6 });
    else if (/^(#|rgb|hsl)/.test(String(nome))) m = new THREE.MeshPhysicalMaterial({ color: nome, metalness: 0.15, roughness: 0.42, clearcoat: 0.45, clearcoatRoughness: 0.25 });
    else return kit.material(nome);
    feitos.set(nome, m); return m;
  }
  const deitada = g => { g.rotateX(-Math.PI / 2); return g; };
  function extruda(forma, altura, mat, em, chanfro) { const b = Math.min(chanfro, altura * 0.3), g = deitada(new THREE.ExtrudeGeometry(forma, { depth: altura - 2 * b, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelOffset: -b, bevelSegments: 3, curveSegments: 40 })); g.translate(0, b, 0); return kit.malha(g, metal(mat), em); }
  const grupo = (x, y, z, em) => { const g = new THREE.Group(); g.position.set(x, y, z); em.add(g); return g; };
  /** Fundo escuro de estúdio, com luz de recorte. Chame no começo. */
  function estudio({ fundo = '#141923', luz = 1, desfoque = 0.6 } = {}) {
    const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'), d = g.createRadialGradient(256, 230, 20, 256, 256, 380), q = new THREE.Color(fundo), tom = k => `#${q.clone().offsetHSL(0, 0, k).getHexString()}`; d.addColorStop(0, tom(0.13)); d.addColorStop(0.55, tom(0.04)); d.addColorStop(1, tom(-0.02)); g.fillStyle = d; g.fillRect(0, 0, 512, 512); const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; scene.background = tx; scene.environmentIntensity = 0.75 * luz; ceu.intensity = 0.25 * luz; sol.intensity = 2.2 * luz; ajuste.desfoque = desfoque;
    for (const [cor, p, f] of [['#7fb2ff', [-18, 9, -16], 420], ['#ffd2a0', [18, 4, -12], 340]]) { const l = new THREE.PointLight(cor, f * luz, 80, 1.7); l.position.set(...p); scene.add(l); }
  }
  /** Engrenagem: { dentes, modulo, altura, furo, raios (0 = cheia), mat }. Diâmetro = dentes × módulo. A base fica em y. */
  function engrenagem({ dentes, modulo = 0.2, altura = 0.5, furo = 0.3, raios = 0, mat = 'latao', x = 0, y = 0, z = 0, em = scene }) {
    if (!(Number.isInteger(dentes) && dentes >= 8)) throw new Error('engrenagem: dentes é um inteiro a partir de 8'); const r = dentes * modulo / 2, g = grupo(x, y, z, em), s = new THREE.Shape(perfilDeEngrenagem(dentes, modulo).map(p => new THREE.Vector2(...p)));
    if (r - modulo * 1.2 <= furo) throw new Error('engrenagem: o furo passa dos dentes'); s.holes.push(new THREE.Path().absarc(0, 0, furo, 0, PI2, true));
    if (raios) { const a = Math.max(furo * 1.9, r * 0.24), b = r - modulo * 1.2 - r * 0.13, f = 0.09; if (b > a * 1.15) for (let i = 0; i < raios; i++) { const p = i * PI2 / raios + f, q = (i + 1) * PI2 / raios - f, h = new THREE.Path(), fa = Math.min(0.4 * PI2 / raios, f * (b / a - 1) * 0.55); h.absarc(0, 0, b, p, q, false); h.absarc(0, 0, a, q - fa, p + fa, true); h.closePath(); s.holes.push(h); } }
    extruda(s, altura, mat, g, modulo * 0.12); return { grupo: g, dentes, modulo, raio: r, angulo: 0, filhas: [] };
  }
  /** Põe b engrenada em a, na direção `lado` (radianos; 0 = +x). Dali em diante, gira(a, …) leva b junto, na relação certa. */
  function engata(a, b, lado = 0) { if (Math.abs(a.modulo - b.modulo) > 1e-9) throw new Error('engata: as duas engrenagens precisam do mesmo módulo'); const d = a.raio + b.raio; b.grupo.position.x = a.grupo.position.x + Math.cos(lado) * d; b.grupo.position.z = a.grupo.position.z - Math.sin(lado) * d; a.filhas.push({ b, f: t => anguloEngatado(a.dentes, b.dentes, lado, t) }); gira(a, a.angulo); return b; }
  /** Põe b no mesmo eixo de a: as duas giram juntas. */
  function noEixo(a, b) { b.grupo.position.x = a.grupo.position.x; b.grupo.position.z = a.grupo.position.z; a.filhas.push({ b, f: t => t }); gira(a, a.angulo); return b; }
  /** Gira uma engrenagem (radianos) e tudo o que ela move. Uma chamada só, na primeira do trem. */
  function gira(a, angulo) { a.angulo = angulo; a.grupo.rotation.y = angulo; for (const { b, f } of a.filhas) gira(b, f(angulo)); }
  /** Anel ou disco torneado, com quina chanfrada: { raio, furo (0 = disco), altura, mat }. */
  function anel({ raio, furo = 0, altura = 0.4, mat = 'aco', x = 0, y = 0, z = 0, em = scene }) { const s = new THREE.Shape().absarc(0, 0, raio, 0, PI2, false); if (furo) s.holes.push(new THREE.Path().absarc(0, 0, furo, 0, PI2, true)); const g = grupo(x, y, z, em); extruda(s, altura, mat, g, Math.min(raio * 0.05, 0.08)); return g; }
  /** Placa de cantos redondos: { largura, fundo, altura, canto, furos: [[x, z, raio]], parede (oca, com essa espessura), mat }. */
  function placa({ largura: w, fundo: d, altura = 0.4, canto = 1, furos = [], parede = 0, mat = 'grafite', x = 0, y = 0, z = 0, em = scene }) {
    const caminho = (P, a, b, c) => { P.moveTo(-a + c, -b); P.lineTo(a - c, -b); P.absarc(a - c, -b + c, c, -Math.PI / 2, 0, false); P.lineTo(a, b - c); P.absarc(a - c, b - c, c, 0, Math.PI / 2, false); P.lineTo(-a + c, b); P.absarc(-a + c, b - c, c, Math.PI / 2, Math.PI, false); P.lineTo(-a, -b + c); P.absarc(-a + c, -b + c, c, Math.PI, Math.PI * 1.5, false); return P; };
    const s = caminho(new THREE.Shape(), w / 2, d / 2, canto); if (parede) s.holes.push(caminho(new THREE.Path(), w / 2 - parede, d / 2 - parede, Math.max(0.05, canto - parede))); for (const [fx, fz, r] of furos) s.holes.push(new THREE.Path().absarc(fx, -fz, r, 0, PI2, true)); const g = grupo(x, y, z, em); extruda(s, altura, mat, g, 0.07); return g;
  }
  /** Eixo ou pino, de y para cima. */
  function eixo({ raio = 0.25, altura = 3, mat = 'aco', x = 0, y = 0, z = 0, em = scene }) { const c = Math.min(raio * 0.25, altura * 0.2), g = grupo(x, y, z, em); kit.malha(new THREE.LatheGeometry([[0, 0], [raio - c, 0], [raio, c], [raio, altura - c], [raio - c, altura], [0, altura]].map(p => new THREE.Vector2(...p)), 40), metal(mat), g); return g; }
  /** Parafuso de cabeça para cima, com rosca; y é a base da cabeça. */
  function parafuso({ raio = 0.22, altura = 1.4, mat = 'aco', x = 0, y = 0, z = 0, em = scene }) {
    const g = grupo(x, y, z, em), R = raio * 1.9, s = new THREE.Shape().absarc(0, 0, R, 0, PI2, false), h = new THREE.Path(); for (let i = 0; i < 6; i++) h[i ? 'lineTo' : 'moveTo'](Math.cos(i * PI2 / 6) * R * 0.5, Math.sin(i * PI2 / 6) * R * 0.5); h.closePath(); s.holes.push(h); extruda(s, raio * 1.5, mat, g, raio * 0.2); kit.malha(new THREE.CylinderGeometry(R * 0.55, R * 0.55, 0.02, 24), metal('preto'), g).position.y = raio * 0.25;
    const pts = [], n = Math.max(4, Math.round(altura / (raio * 0.45))); for (let i = 0; i <= n * 2; i++) pts.push(new THREE.Vector2(raio * (i % 2 ? 1 : 0.8), -altura + altura * i / (n * 2))); pts.unshift(new THREE.Vector2(0, -altura)); kit.malha(new THREE.LatheGeometry(pts, 28), metal(mat), g); return g;
  }
  /** Rolamento de esferas: { raio, furo, altura }. `r.gira(angulo)` gira o anel de dentro e as esferas. */
  function rolamento({ raio = 1, furo = 0.4, altura = 0.45, x = 0, y = 0, z = 0, em = scene }) {
    const g = grupo(x, y, z, em), v = raio - furo, dentro = new THREE.Group(), bolas = new THREE.Group(); g.add(dentro, bolas); anel({ raio, furo: raio - v * 0.24, altura, em: g }); anel({ raio: furo + v * 0.24, furo, altura, em: dentro }); const rb = v * 0.27, rm = furo + v * 0.5, n = Math.floor(PI2 * rm / (rb * 2.5)); for (let i = 0; i < n; i++) { const b = kit.malha(new THREE.SphereGeometry(rb, 20, 14), metal('aco'), bolas); b.position.set(Math.cos(i * PI2 / n) * rm, altura / 2, Math.sin(i * PI2 / n) * rm); } anel({ raio: furo + v * 0.72, furo: furo + v * 0.28, altura: altura * 0.2, mat: 'latao', y: altura * 0.4, em: bolas });
    return { grupo: g, gira: a => { dentro.rotation.y = a; bolas.rotation.y = a * furo / (furo + raio); } };
  }
  /** Mola de arame. `m.comprime(k)`: 1 = altura livre, 0,5 = metade. */
  function mola({ raio = 0.6, altura = 2.4, voltas = 7, fio = 0.09, mat = 'aco', x = 0, y = 0, z = 0, em = scene }) { const g = grupo(x, y, z, em), c = new THREE.Curve(); c.getPoint = (t, v = new THREE.Vector3()) => { const a = t * voltas * PI2; return v.set(Math.cos(a) * raio, t * altura, Math.sin(a) * raio); }; kit.malha(new THREE.TubeGeometry(c, voltas * 36, fio, 10), metal(mat), g); return { grupo: g, comprime: k => { g.scale.y = k; } }; }
  /** Mola espiral chata (como a de relógio). `e.respira(k)` abre e fecha, com k perto de 0. */
  function espiral({ raio = 1.4, voltas = 8, fio = 0.035, mat = 'aco', x = 0, y = 0, z = 0, em = scene }) { const g = grupo(x, y, z, em), c = new THREE.Curve(); c.getPoint = (t, v = new THREE.Vector3()) => { const a = t * voltas * PI2, r = raio * (0.12 + 0.88 * t); return v.set(Math.cos(a) * r, 0, Math.sin(a) * r); }; kit.malha(new THREE.TubeGeometry(c, voltas * 48, fio, 6), metal(mat), g); return { grupo: g, respira: k => { g.scale.set(1 + k, 1, 1 + k); } }; }
  /**
   * A vista explodida. pecas, na ordem em que saem: { obj: grupo | engrenagem | [vários], para: [dx, dy, dz], voltas }.
   * Devolve f(k): 0 montada, 1 desmontada. Montar de volta é só trazer k para 0. `voltas` é para parafuso.
   */
  function explode(pecas) {
    const l = pecas.map((p, i) => { const os = [p.obj].flat().map(o => o?.isObject3D ? o : o?.grupo); if (os.some(o => !o?.isObject3D) || p.para?.length !== 3) throw new Error(`explode: a peça ${i + 1} precisa de obj e para: [dx, dy, dz]`); return { p, os: os.map(o => ({ o, casa: o.position.clone(), giro: o.rotation.y })) }; });
    return k => l.forEach(({ p, os }, i) => { const u = naFila(k, i, l.length), v = p.voltas ? Math.min(1, u * 2.2) : 0; for (const { o, casa, giro } of os) { o.position.set(casa.x + p.para[0] * u, casa.y + p.para[1] * u, casa.z + p.para[2] * u); if (p.voltas) o.rotation.y = giro + v * p.voltas * PI2; } });
  }
  return { estudio, metal, engrenagem, engata, noEixo, gira, anel, placa, eixo, parafuso, rolamento, mola, espiral, explode };
}
