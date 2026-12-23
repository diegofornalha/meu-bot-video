// O kit do Corte 3D: materiais desenhados por código, solo em camadas com vazios, canos e túneis abertos, casa sem a
// parede da frente, gente, carro, árvore, câmera por pontos e etiquetas presas a um lugar da cena.
// Medidas em metros. y = 0 é o chão; a face cortada fica em z = 0, virada para a câmera (z positivo).
/** Números ao acaso que se repetem: a mesma semente dá sempre a mesma sequência. */
export function aleatorio(semente = 1) {
  let a = (semente >>> 0) || 1;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const prende = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
/** 0 antes de `de`, 1 depois de `ate`, com partida e chegada suaves. */
export const passo = (t, de, ate) => { const k = prende((t - de) / Math.max(1e-6, ate - de)); return k * k * k * (k * (k * 6 - 15) + 10); };
/** Curva de Hermite entre os pontos da câmera: passa por todos sem parar, e para onde dois pontos seguidos são iguais. */
export function naCurva(ts, vs, t) {
  const n = ts.length; if (n === 1 || t <= ts[0]) return vs[0]; if (t >= ts[n - 1]) return vs[n - 1];
  let i = 0; while (t > ts[i + 1]) i++;
  const inclina = j => { if (j <= 0 || j >= n - 1) return 0; const a = (vs[j] - vs[j - 1]) / (ts[j] - ts[j - 1]), b = (vs[j + 1] - vs[j]) / (ts[j + 1] - ts[j]); return a * b <= 0 ? 0 : 2 * a * b / (a + b); };
  const h = ts[i + 1] - ts[i], u = (t - ts[i]) / h, u2 = u * u, u3 = u2 * u;
  return (2 * u3 - 3 * u2 + 1) * vs[i] + (u3 - 2 * u2 + u) * h * inclina(i) + (-2 * u3 + 3 * u2) * vs[i + 1] + (u3 - u2) * h * inclina(i + 1);
}

export function criarKit({ THREE, scene, camera, largura, altura, duracao, avisa = () => {} }) {
  const U = Math.min(largura, altura) / 1080, guardados = new Map(), textos = [], fluxos = [], cortes = [];
  const olhar = { alvo: new THREE.Vector3(), distancia: 10 };
  const direcaoDoSol = new THREE.Vector3(-0.45, 0.75, 0.6).normalize();
  let chaves = null;

  // ---- materiais: cada um é um desenho em canvas que se repete, com relevo tirado do próprio desenho ----
  const RECEITAS = {
    terra: { cor: '#6b4a30', lado: 3, aspero: 1, relevo: 3, graos: 1500, pedras: 26 }, argila: { cor: '#a4623c', lado: 4, aspero: 0.95, relevo: 2, graos: 900, pedras: 6, faixas: 7 },
    areia: { cor: '#cfb27c', lado: 2.5, aspero: 1, relevo: 1, graos: 2600, pedras: 4 }, 'areia-molhada': { cor: '#4f7f92', lado: 2.5, aspero: 0.35, relevo: 1, graos: 2200, pedras: 30 },
    rocha: { cor: '#77736e', lado: 5, aspero: 0.9, relevo: 5, graos: 700, pedras: 0, trincas: 16 }, asfalto: { cor: '#3a3b3e', lado: 2, aspero: 0.95, relevo: 1, graos: 3000, pedras: 0 },
    concreto: { cor: '#a9a69f', lado: 3, aspero: 0.85, relevo: 1, graos: 900, pedras: 0 }, grama: { cor: '#5f8f3c', lado: 2, aspero: 1, relevo: 3, graos: 0, fios: 2600 },
    tijolo: { cor: '#a5523a', lado: 1.2, aspero: 0.9, relevo: 4, graos: 500, tijolos: [5, 10] }, azulejo: { cor: '#dfe9ea', lado: 1.2, aspero: 0.25, relevo: 2, graos: 0, tijolos: [6, 6] },
    madeira: { cor: '#a87445', lado: 1.6, aspero: 0.7, relevo: 2, graos: 0, veios: 70 }, telha: { cor: '#b2553a', lado: 1.2, aspero: 0.8, relevo: 5, graos: 300, tijolos: [5, 5] },
  };
  function desenhaTextura(r, semente) {
    const N = 512, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'), acaso = aleatorio(semente), base = new THREE.Color(r.cor);
    const tom = (k, a = 1) => { const x = base.clone().offsetHSL(0, 0, k); return `rgba(${(x.r ** (1 / 2.2)) * 255 | 0},${(x.g ** (1 / 2.2)) * 255 | 0},${(x.b ** (1 / 2.2)) * 255 | 0},${a})`; };
    g.fillStyle = tom(0); g.fillRect(0, 0, N, N);
    // tudo o que cruza a borda é repetido do outro lado: o desenho emenda sem risco
    const emenda = (x, y, m, f) => { for (const dx of [0, x < m ? N : x > N - m ? -N : null]) for (const dy of [0, y < m ? N : y > N - m ? -N : null]) if (dx !== null && dy !== null) { g.save(); g.translate(x + dx, y + dy); f(); g.restore(); } };
    for (let i = 0; i < 34; i++) { const m = 40 + acaso() * 90, k = (acaso() - 0.5) * 0.07; emenda(acaso() * N, acaso() * N, m, () => { const d = g.createRadialGradient(0, 0, 0, 0, 0, m); d.addColorStop(0, tom(k, 0.6)); d.addColorStop(1, tom(k, 0)); g.fillStyle = d; g.fillRect(-m, -m, 2 * m, 2 * m); }); }
    for (let i = 0; i < (r.faixas || 0); i++) { const y = (i + 0.5) * N / r.faixas, a = 3 + acaso() * 7, f = acaso() * 6; g.strokeStyle = tom(acaso() < 0.5 ? -0.06 : 0.05, 0.6); g.lineWidth = 4 + acaso() * 12; g.beginPath(); for (let x = -8; x <= N + 8; x += 8) g.lineTo(x, y + a * Math.sin(x / N * Math.PI * 4 + f)); g.stroke(); }
    if (r.tijolos) {
      const [cx, cy] = r.tijolos, w = N / cx, h = N / cy, liso = cx === cy; g.fillStyle = liso ? tom(-0.12) : '#b5aca0'; g.fillRect(0, 0, N, N);
      for (let j = 0; j < cy; j++) for (let i = -1; i <= cx; i++) { const x = i * w + (!liso && j % 2 ? w / 2 : 0), k = (((((i + cx) % cx) * 7 + j * 13) % 11) / 11 - 0.5) * 0.09; g.fillStyle = tom(k); g.fillRect(x + 3, j * h + 3, w - 6, h - 6); }
    }
    for (let i = 0; i < (r.veios || 0); i++) { const y = acaso() * N, a = acaso() * 5; g.strokeStyle = tom((acaso() - 0.6) * 0.14, 0.5); g.lineWidth = 1 + acaso() * 3; g.beginPath(); for (let x = -8; x <= N + 8; x += 8) g.lineTo(x, y + a * Math.sin(x / N * Math.PI * 2)); g.stroke(); }
    for (let i = 0; i < (r.graos || 0); i++) { const x = acaso() * N, y = acaso() * N, s = 0.6 + acaso() * 2.2; g.fillStyle = tom((acaso() - 0.5) * 0.26, 0.55); g.beginPath(); g.arc(x, y, s, 0, 7); g.fill(); }
    for (let i = 0; i < (r.pedras || 0); i++) { const m = 5 + acaso() * 17, k = 0.06 + acaso() * 0.16, giro = acaso() * 3, ponta = Array.from({ length: 8 }, () => 0.75 + acaso() * 0.3); emenda(acaso() * N, acaso() * N, m * 1.3, () => { g.rotate(giro); for (const [d, kk] of [[2.5, -0.13], [0, k]]) { g.fillStyle = tom(kk); g.beginPath(); ponta.forEach((p, j) => g.lineTo(Math.cos(j * Math.PI / 4) * m * p + d, Math.sin(j * Math.PI / 4) * m * 0.72 * p + d)); g.closePath(); g.fill(); } }); }
    for (let i = 0; i < (r.trincas || 0); i++) { const x0 = acaso() * N, y0 = acaso() * N, pontos = []; let x = 0, y = 0, d = acaso() * 7; for (let j = 0; j < 7; j++) { x += Math.cos(d) * 22; y += Math.sin(d) * 14; d += (acaso() - 0.5) * 1.3; pontos.push([x, y]); } emenda(x0, y0, 160, () => { g.strokeStyle = tom(-0.16, 0.8); g.lineWidth = 2; g.beginPath(); g.moveTo(0, 0); for (const p of pontos) g.lineTo(...p); g.stroke(); }); }
    for (let i = 0; i < (r.fios || 0); i++) { const x = acaso() * N, y = acaso() * N; g.strokeStyle = tom((acaso() - 0.45) * 0.24, 0.8); g.lineWidth = 1.5; emenda(x, y, 12, () => { g.beginPath(); g.moveTo(0, 0); g.lineTo((x % 7) - 3, -9); g.stroke(); }); }
    const tx = new THREE.CanvasTexture(c); tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8; return tx;
  }
  const nomesDeMaterial = [...Object.keys(RECEITAS), 'metal', 'cobre', 'vidro', 'agua'];
  /** Um material pelo nome, ou uma cor ('#c33') para tinta lisa. `cor` tinge; `dupla` mostra os dois lados. */
  function material(nome, { cor, dupla = false, brilho = 0 } = {}) {
    if (nome?.isMaterial) return nome;
    const chave = JSON.stringify([nome, cor, dupla, brilho]); if (guardados.has(chave)) return guardados.get(chave);
    let m; const side = dupla ? THREE.DoubleSide : THREE.FrontSide;
    if (nome === 'metal' || nome === 'cobre') m = new THREE.MeshStandardMaterial({ color: cor || (nome === 'cobre' ? '#c6764a' : '#a3abb2'), metalness: 0.85, roughness: 0.36, side });
    else if (nome === 'vidro') m = new THREE.MeshStandardMaterial({ color: cor || '#a9d8ea', metalness: 0.1, roughness: 0.05, transparent: true, opacity: 0.35, depthWrite: false, side });
    else if (nome === 'agua') m = new THREE.MeshStandardMaterial({ color: cor || '#2f9fd8', metalness: 0.05, roughness: 0.12, emissive: '#0b5c8c', emissiveIntensity: 0.35, side });
    else if (RECEITAS[nome]) { const r = RECEITAS[nome], tx = desenhaTextura({ ...r, cor: cor || r.cor }, 11 + nome.length * 7); m = new THREE.MeshStandardMaterial({ map: tx, bumpMap: tx, bumpScale: r.relevo, roughness: r.aspero, side }); m.userData.lado = r.lado; }
    else if (/^(#|rgb|hsl)/.test(String(nome))) m = new THREE.MeshStandardMaterial({ color: nome, roughness: 0.6, side });
    else throw new Error(`material desconhecido: "${nome}" (há ${nomesDeMaterial.join(', ')}, ou uma cor como '#cc3333')`);
    if (brilho) { m.emissive = new THREE.Color(cor || (/^#/.test(nome) ? nome : '#ffffff')); m.emissiveIntensity = brilho; }
    guardados.set(chave, m); return m;
  }
  // a textura anda em metros, não no tamanho da peça: um muro longo não estica o tijolo
  function emMetros(geo, mat) {
    const L = mat.userData?.lado; if (!L) return geo; const g = geo.index ? geo.toNonIndexed() : geo; g.computeVertexNormals?.();
    const p = g.attributes.position, n = g.attributes.normal, uv = new Float32Array(p.count * 2);
    for (let i = 0; i < p.count; i++) { const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i)); const [a, b] = ay >= ax && ay >= az ? [p.getX(i), p.getZ(i)] : ax > az ? [p.getZ(i), p.getY(i)] : [p.getX(i), p.getY(i)]; uv[i * 2] = a / L; uv[i * 2 + 1] = b / L; }
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return g;
  }
  function malha(geo, mat, onde = scene) { const m = new THREE.Mesh(geo, mat); m.castShadow = !mat.transparent; m.receiveShadow = true; onde?.add(m); return m; }

  // ---- peças ----
  /** Um bloco pelos limites: { x: [a, b], y: [a, b], z: [a, b], mat }. */
  function bloco({ x, y, z, mat = 'concreto', cor, em = scene }) {
    const m = material(mat, { cor }), g = new THREE.BoxGeometry(Math.abs(x[1] - x[0]), Math.abs(y[1] - y[0]), Math.abs(z[1] - z[0])); g.translate((x[0] + x[1]) / 2, (y[0] + y[1]) / 2, (z[0] + z[1]) / 2);
    return malha(emMetros(g, m), m, em);
  }
  function contorno(v, folga = 0) {
    const s = v.forma === 'circulo' ? new THREE.Path().absarc(v.x, v.y, v.raio + folga, 0, Math.PI * 2, true) : new THREE.Path();
    if (v.forma === 'circulo') return s;
    const l = v.largura / 2 + folga, b = v.y - folga, a = v.y + v.altura + folga;
    if (v.forma === 'arco') { const r = l, reto = Math.max(b + 0.01, a - r); s.moveTo(v.x - l, b); s.lineTo(v.x + l, b); s.lineTo(v.x + l, reto); s.absellipse(v.x, reto, r, a - reto, 0, Math.PI, false); s.lineTo(v.x - l, b); }
    else { s.moveTo(v.x - l, b); s.lineTo(v.x + l, b); s.lineTo(v.x + l, a); s.lineTo(v.x - l, a); s.lineTo(v.x - l, b); }
    return s;
  }
  /**
   * O solo cortado: camadas de cima para baixo e vazios (salas, túneis, poços) abertos na face da frente.
   * vazios: { forma: 'retangulo' | 'arco' | 'circulo', x, y, largura, altura | raio, parede: material }. Em retângulo e
   * arco, x é o meio e y é o piso; em círculo, x e y são o centro.
   */
  function solo({ x = [-15, 15], fundo = -20, profundidade = 8, camadas, vazios = [], topo = 'grama', ondas = 0.25, em = scene }) {
    if (!camadas?.length) throw new Error('solo: faltam as camadas, de cima para baixo: [{ ate: -2, mat: "terra" }, …]');
    const grupo = new THREE.Group(); em.add(grupo); const buracos = vazios.map(v => contorno(v)); let cima = 0;
    const onda = (y, i) => q => y === 0 || y <= fundo ? y : y + ondas * (Math.sin(q * 0.55 + i * 2.1) + 0.5 * Math.sin(q * 1.37 + i));
    camadas.forEach((c, i) => {
      const ate = i === camadas.length - 1 ? fundo : c.ate; if (!(ate < cima)) throw new Error(`solo: a camada ${i + 1} precisa descer (ate ${ate} não fica abaixo de ${cima})`);
      const fc = onda(cima, i), fb = onda(ate, i + 1), m = material(c.mat, { cor: c.cor }), N = 80;
      // cada camada é uma faixa fina de colunas; a coluna pula o que cai dentro de um vazio
      const s = new THREE.Shape(); for (let k = 0; k <= N; k++) { const q = x[0] + (x[1] - x[0]) * k / N; k ? s.lineTo(q, fc(q)) : s.moveTo(q, fc(q)); } for (let k = N; k >= 0; k--) { const q = x[0] + (x[1] - x[0]) * k / N; s.lineTo(q, fb(q)); } s.closePath();
      const mm = m.clone(); mm.userData = { ...m.userData }; furar(mm, vazios); const g = new THREE.ExtrudeGeometry(s, { depth: profundidade, bevelEnabled: false }); g.translate(0, 0, -profundidade); malha(emMetros(g, mm), mm, grupo); cima = ate;
    });
    if (topo) bloco({ x, y: [0, 0.12], z: [-profundidade, 0.02], mat: topo, em: grupo });
    // o revestimento de cada vazio: um tubo com a forma dele, e a parede do fundo
    vazios.forEach((v, i) => {
      const m = material(v.parede || 'concreto', { dupla: true }), fora = contorno(v, v.espessura ?? 0.18).getPoints(48), s = new THREE.Shape(fora); s.holes.push(new THREE.Path(buracos[i].getPoints(48)));
      const f = v.fundura ?? profundidade - 0.4, g = new THREE.ExtrudeGeometry(s, { depth: f, bevelEnabled: false }); g.translate(0, 0, -f + 0.03); malha(emMetros(g, m), m, grupo);
      const p = new THREE.ShapeGeometry(new THREE.Shape(buracos[i].getPoints(48))); p.translate(0, 0, -f + 0.02); malha(emMetros(p, m), m, grupo);
    });
    return grupo;
  }
  // tira do material o que está dentro dos vazios (a conta é na posição do solo, por pixel: vazio pode cruzar camadas)
  function furar(m, vazios) {
    if (!vazios.length) return; const f = x => Number(x).toFixed(4);
    const conta = vazios.map(v => { const z = `p.z > ${f(-(v.fundura ?? 1e3))}`; if (v.forma === 'circulo') return `(${z} && distance(p.xy, vec2(${f(v.x)}, ${f(v.y)})) < ${f(v.raio)})`; const l = v.largura / 2, a = v.y + v.altura, r = v.forma === 'arco' ? Math.min(l, v.altura) : 0, caixa = `abs(p.x - ${f(v.x)}) < ${f(l)} && p.y > ${f(v.y)} && p.y < ${f(a)}`;
      return r ? `(${z} && ${caixa} && (p.y < ${f(a - r)} || length(vec2((p.x - ${f(v.x)}) / ${f(l)}, (p.y - ${f(a - r)}) / ${f(r)})) < 1.0))` : `(${z} && ${caixa})`; }).join(' || ');
    const poe = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vSolo;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvSolo = position;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vSolo;').replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>\n{ vec3 p = vSolo; if (${conta}) discard; }`); };
    m.onBeforeCompile = poe; m.customProgramCacheKey = () => conta; m.userData.furos = conta;
  }
  /**
   * Um cano (ou túnel) por pontos [x, y, z]. aberto: tira a fatia virada para a câmera e mostra o que corre dentro.
   * liquido: 'agua' ou uma cor; anda com `velocidade` (m/s, negativa volta). cheio: 0 a 1.
   */
  function cano({ pontos, raio = 0.2, parede, mat = 'metal', cor, aberto = true, liquido = null, cheio = 1, velocidade = 1, em = scene }) {
    const curva = new THREE.CatmullRomCurve3(pontos.map(p => new THREE.Vector3(...p)), false, 'catmullrom', 0.05), L = curva.getLength(), grupo = new THREE.Group(); em.add(grupo);
    const esp = parede ?? raio * 0.16, passos = Math.min(400, Math.max(8, Math.ceil(L / Math.max(0.08, raio * 0.5)))), frente = new THREE.Vector3(0, 0, 1), cima = new THREE.Vector3(0, 1, 0);
    // varre um perfil pelo cano; o ângulo 0 aponta para a câmera, então a fatia que se tira é sempre a da frente
    const varre = perfil => {
      const pos = [], uv = [], idx = [], n = perfil.length, P = new THREE.Vector3(), T = new THREE.Vector3(), A = new THREE.Vector3(), B = new THREE.Vector3(); let soma = 0, ant = null;
      for (let i = 0; i <= passos; i++) {
        curva.getPointAt(i / passos, P); curva.getTangentAt(i / passos, T); A.copy(Math.abs(T.z) > 0.9 ? cima : frente).addScaledVector(T, -T.dot(Math.abs(T.z) > 0.9 ? cima : frente)).normalize(); B.crossVectors(T, A).normalize(); if (ant) soma += P.distanceTo(ant); ant = P.clone();
        perfil.forEach(([r, a], j) => { const c = Math.cos(a) * r, s = Math.sin(a) * r; pos.push(P.x + A.x * c + B.x * s, P.y + A.y * c + B.y * s, P.z + A.z * c + B.z * s); uv.push(soma, j / (n - 1)); });
      }
      for (let i = 0; i < passos; i++) for (let j = 0; j < n - 1; j++) { const a = i * n + j, b = a + n; idx.push(a, b, a + 1, b, b + 1, a + 1); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
    };
    const boca = aberto ? 1.15 : 0, arco = (r, de, ate, n = 28) => Array.from({ length: n + 1 }, (_, i) => [r, de + (ate - de) * i / n]), PI2 = Math.PI * 2;
    const casca = aberto ? [...arco(raio, boca, PI2 - boca), ...arco(raio - esp, PI2 - boca, boca), [raio, boca]] : arco(raio, 0, PI2), m = material(mat, { cor, dupla: true });
    const gc = varre(casca), corpo = malha(m.userData.lado ? emMetros(gc, m) : gc, m, grupo);
    let agua = null;
    if (liquido) {
      const c = document.createElement('canvas'); c.width = 256; c.height = 64; const g = c.getContext('2d'), acaso = aleatorio(3), corL = liquido === 'agua' ? '#2f9fd8' : liquido; g.fillStyle = corL; g.fillRect(0, 0, 256, 64);
      for (let i = 0; i < 46; i++) { const x = acaso() * 256, y = acaso() * 64, w = 18 + acaso() * 50; g.fillStyle = `rgba(255,255,255,${0.08 + acaso() * 0.3})`; for (const d of [0, -256]) { g.beginPath(); g.ellipse(x + d, y, w / 2, 1 + acaso() * 2, 0, 0, 7); g.fill(); } }
      const tx = new THREE.CanvasTexture(c); tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.colorSpace = THREE.SRGBColorSpace; const lado = Math.max(1, raio * 5); tx.repeat.set(1 / lado, 1);
      const ml = new THREE.MeshStandardMaterial({ map: tx, roughness: 0.15, emissive: '#ffffff', emissiveMap: tx, emissiveIntensity: 0.28, side: THREE.DoubleSide });
      const rl = (raio - esp) * (aberto ? 0.93 : 1.0); let ga = varre(arco(rl, 0, PI2)); 
      if (cheio < 1) { // rio dentro do túnel: a superfície é plana; o que passa dela desce até ela
        const p = ga.attributes.position, n = 29, C = new THREE.Vector3(); for (let i = 0; i <= passos; i++) { curva.getPointAt(i / passos, C); const nivel = C.y - rl + 2 * rl * prende(cheio, 0.02, 1); for (let j = 0; j < n; j++) { const k = i * n + j; if (p.getY(k) > nivel) p.setY(k, nivel); } } ga.computeVertexNormals(); }
      agua = malha(ga, ml, grupo); agua.castShadow = false; fluxos.push({ tx, velocidade: velocidade / lado, m: ml });
    }
    return { grupo, corpo, agua, comprimento: L, /** O ponto a k (0 a 1) do cano: para algo viajar por dentro dele. */ em: k => curva.getPointAt(prende(k)) };
  }
  /** Uma casa (ou prédio) sem a parede da frente. andares: quantos; comodos: por andar. Devolve o grupo e o meio de cada cômodo. */
  function casa({ x = 0, z = -3, largura: w = 8, fundo: d = 5, andares = 1, comodos = 2, pe = 2.8, parede = '#f1e6d2', fora = 'tijolo', telhado = 'telha', piso = 'madeira', em = scene }) {
    const g = new THREE.Group(); g.position.set(x, 0.12, z); em.add(g); const e = 0.2, h = andares * (pe + e), salas = [];
    bloco({ x: [-w / 2 - 0.25, w / 2 + 0.25], y: [-0.12, 0.12], z: [-d / 2 - 0.2, d / 2 + 0.2], mat: 'concreto', em: g });
    for (const s of [-1, 1]) { bloco({ x: [s * w / 2, s * (w / 2 - e)], y: [0.1, h], z: [-d / 2, d / 2], mat: fora, em: g }); bloco({ x: [s * (w / 2 - e), s * (w / 2 - e - 0.03)], y: [0.12, h], z: [-d / 2, d / 2 - 0.01], mat: parede, em: g }); }
    bloco({ x: [-w / 2, w / 2], y: [0.1, h], z: [-d / 2 - 0.02, -d / 2 + e], mat: parede, em: g });
    const paredes = ['#f1e6d2', '#cfe3e6', '#f3d9c4', '#d9e4c8', '#e6d5e8', '#f4e3a9'];
    for (let a = 0; a < andares; a++) {
      const y = 0.12 + a * (pe + e); if (a) bloco({ x: [-w / 2, w / 2], y: [y - e, y - 0.03], z: [-d / 2, d / 2], mat: 'concreto', em: g }); bloco({ x: [-w / 2 + e, w / 2 - e], y: [y - 0.03, y + 0.02], z: [-d / 2 + e, d / 2 - 0.02], mat: piso, em: g });
      const cw = (w - 2 * e) / comodos;
      for (let c = 0; c < comodos; c++) {
        const cx = -w / 2 + e + cw * (c + 0.5); if (c) bloco({ x: [cx - cw / 2 - 0.06, cx - cw / 2 + 0.06], y: [y, y + pe - 0.02], z: [-d / 2 + e, d / 2 - 0.03], mat: parede, em: g });
        bloco({ x: [cx - cw / 2 + 0.07, cx + cw / 2 - 0.07], y: [y + 0.02, y + pe - 0.02], z: [-d / 2 + e, -d / 2 + e + 0.04], mat: paredes[(a * comodos + c) % paredes.length], em: g });
        const jan = bloco({ x: [cx - 0.55, cx + 0.55], y: [y + 1.15, y + 2.15], z: [-d / 2 + e + 0.03, -d / 2 + e + 0.07], mat: '#d5eefa', em: g }); jan.castShadow = false; for (const [xx, yy] of [[[cx - 0.62, cx + 0.62], [y + 1.08, y + 1.15]], [[cx - 0.62, cx + 0.62], [y + 2.15, y + 2.22]], [[cx - 0.62, cx - 0.55], [y + 1.1, y + 2.2]], [[cx + 0.55, cx + 0.62], [y + 1.1, y + 2.2]], [[cx - 0.025, cx + 0.025], [y + 1.15, y + 2.15]]]) bloco({ x: xx, y: yy, z: [-d / 2 + e + 0.03, -d / 2 + e + 0.12], mat: '#ffffff', em: g });
        salas.push(new THREE.Vector3(x + cx, y + 0.14, z));
      }
    }
    bloco({ x: [-w / 2, w / 2], y: [h - 0.02, h + e], z: [-d / 2, d / 2], mat: 'concreto', em: g });
    if (telhado) { const s = new THREE.Shape(); s.moveTo(-w / 2 - 0.45, 0); s.lineTo(w / 2 + 0.45, 0); s.lineTo(0, w * 0.24); s.closePath(); const r = new THREE.ExtrudeGeometry(s, { depth: d + 0.6, bevelEnabled: false }); r.translate(0, h + e, -d / 2 - 0.3); const m = material(telhado); malha(emMetros(r, m), m, g); }
    return { grupo: g, salas, topo: h + e + 0.12 };
  }
  /** Uma pessoa estilizada, com braços e pernas que andam: p.anda(fase) em atualizar. */
  function pessoa({ x = 0, y = 0.12, z = -2, camisa = '#d8573f', calca = '#38465c', pele = '#b98460', cabelo = '#2c211c', altura: h = 1.7, vira = 0, em = scene } = {}) {
    const g = new THREE.Group(); g.position.set(x, y, z); g.scale.setScalar(h / 1.7); g.rotation.y = vira; em.add(g);
    const peca = (geo, mat, px, py, onde = g) => { const m = malha(geo, material(mat), onde); m.position.set(px, py, 0); return m; }, membros = [];
    peca(new THREE.CapsuleGeometry(0.2, 0.36, 6, 16), camisa, 0, 1.1).scale.z = 0.72; peca(new THREE.SphereGeometry(0.17, 24, 18), pele, 0, 1.56); const k = peca(new THREE.SphereGeometry(0.18, 24, 12, 0, 7, 0, 1.5), cabelo, 0, 1.59); k.rotation.x = -0.25;
    for (const s of [-1, 1]) { const p = new THREE.Group(); p.position.set(s * 0.1, 0.84, 0); g.add(p); peca(new THREE.CapsuleGeometry(0.085, 0.58, 4, 12), calca, 0, -0.36, p); const pe = peca(new THREE.SphereGeometry(0.1, 14, 10), '#2a2523', 0, -0.76, p); pe.scale.set(0.8, 0.55, 1.5); pe.position.z = 0.05; const b = new THREE.Group(); b.position.set(s * 0.25, 1.34, 0); b.rotation.z = s * 0.12; g.add(b); peca(new THREE.CapsuleGeometry(0.06, 0.42, 4, 12), camisa, 0, -0.22, b); peca(new THREE.SphereGeometry(0.07, 12, 10), pele, 0, -0.5, b); membros.push([p, s], [b, -s]); }
    return { grupo: g, anda: fase => { for (const [m, s] of membros) m.rotation.x = Math.sin(fase) * 0.55 * s; }, bracos: [membros[1][0], membros[3][0]] };
  }
  /** Um carro virado para +x; rodas giram com c.roda(metrosAndados). */
  function carro({ x = 0, y = 0.12, z = -3, cor = '#d43d33', em = scene } = {}) {
    const g = new THREE.Group(); g.position.set(x, y, z); em.add(g); const perfil = (pts, prof, mat, bis) => { const s = new THREE.Shape(); pts.forEach((p, i) => i ? s.lineTo(...p) : s.moveTo(...p)); s.closePath(); const q = new THREE.ExtrudeGeometry(s, { depth: prof, bevelEnabled: true, bevelSize: bis, bevelThickness: bis, bevelSegments: 4 }); q.translate(0, 0, -prof / 2); return malha(q, mat, g); };
    const tinta = new THREE.MeshPhysicalMaterial({ color: cor, roughness: 0.35, metalness: 0.2, clearcoat: 1, clearcoatRoughness: 0.1 }), vidro = material('#26333c');
    perfil([[-2, 0.35], [2, 0.35], [2.05, 0.75], [1.1, 0.92], [-1.95, 0.95]], 1.5, tinta, 0.09); perfil([[-1.6, 0.95], [1, 0.95], [0.35, 1.42], [-1.15, 1.45]], 1.25, tinta, 0.07); perfil([[-1.42, 1.0], [0.8, 1.0], [0.28, 1.36], [-1.08, 1.38]], 1.42, vidro, 0.02);
    for (const s of [-0.55, 0.55]) { const f = malha(new THREE.SphereGeometry(0.12, 14, 10), material('#fff3c4', { brilho: 0.8 }), g); f.position.set(2.08, 0.68, s); f.scale.x = 0.5; const l = malha(new THREE.BoxGeometry(0.06, 0.14, 0.3), material('#c22222', { brilho: 0.5 }), g); l.position.set(-2.1, 0.76, s); }
    const rodas = []; for (const rx of [-1.25, 1.25]) for (const s of [-0.78, 0.78]) { const r = new THREE.Group(); r.position.set(rx, 0.34, s); g.add(r); const p = malha(new THREE.CylinderGeometry(0.34, 0.34, 0.24, 28), material('#1d1e20'), r); p.rotation.x = Math.PI / 2; const c = malha(new THREE.CylinderGeometry(0.2, 0.2, 0.26, 6), material('metal'), r); c.rotation.x = Math.PI / 2; rodas.push(r); }
    return { grupo: g, roda: m => rodas.forEach(r => { r.rotation.z = -m / 0.34; }) };
  }
  /** Uma árvore, com raízes para dentro do solo se `raiz` > 0 (metros; ficam na face do corte quando z é perto de 0). */
  function arvore({ x = 0, z = -4, altura: h = 5, cor = '#4f8a3a', raiz = 0, semente = 1, em = scene } = {}) {
    const g = new THREE.Group(); g.position.set(x, 0.1, z); em.add(g); const acaso = aleatorio(semente + 40), tr = malha(new THREE.CylinderGeometry(0.1 * h / 5, 0.22 * h / 5, h * 0.55, 12), material('madeira', { cor: '#6d4c33' }), g); tr.position.y = h * 0.27;
    for (let i = 0; i < 9; i++) { const geo = new THREE.SphereGeometry(h * (0.13 + acaso() * 0.07), 28, 20), p = geo.attributes.position, V = new THREE.Vector3(); for (let j = 0; j < p.count; j++) { V.fromBufferAttribute(p, j); V.multiplyScalar(1 + 0.09 * Math.sin(V.x * 9 + i) * Math.sin(V.y * 8) * Math.sin(V.z * 9 + 2)); p.setXYZ(j, V.x, V.y, V.z); } geo.computeVertexNormals(); const f = malha(geo, material(`#${new THREE.Color(cor).offsetHSL(0, 0, (i % 3 - 1) * 0.035).getHexString()}`), g), a = i * 2.4, r = i ? h * 0.17 : 0; f.position.set(Math.cos(a) * r, h * (0.6 + 0.2 * acaso() + (i ? 0 : 0.14)), Math.sin(a) * r); }
    if (raiz) for (let i = 0; i < 7; i++) { const a = (i - 3) / 3, zr = -z + 0.06; cano({ pontos: [[a * 0.12, -0.05, zr - 0.12], [a * raiz * 0.25, -raiz * 0.25, zr], [a * raiz * 0.6, -raiz * (0.55 + acaso() * 0.15), zr], [a * raiz * 0.85 + acaso() * 0.3, -raiz * (0.75 + acaso() * 0.25), zr]], raio: 0.05 + 0.03 * acaso(), mat: 'madeira', cor: '#7a5638', aberto: false, em: g }); }
    return g;
  }
  /** Uma luz dentro de uma sala ou túnel (sem sombra). No máximo umas oito na cena. */
  function lampada({ x, y, z = -1.5, cor = '#ffd9a0', forca = 12, alcance = 9, em = scene }) { const l = new THREE.PointLight(cor, forca, alcance, 1.6); l.position.set(x, y, z); em.add(l); const b = malha(new THREE.SphereGeometry(0.07, 12, 10), material('#fff2d0', { brilho: 2.5 }), em); b.position.copy(l.position); b.castShadow = false; return l; }

  // ---- o corte que anda: some com o que passou de um plano ----
  /** Abre (ou fecha) uma peça com o tempo: corte(objeto, { eixo: 'x' | 'y' | 'z', de, ate, t: [a, b] }). Fica o que está abaixo do valor. */
  function corte(obj, { eixo = 'z', de, ate, t, inverte = false }) {
    const n = new THREE.Vector3(); n[eixo] = inverte ? 1 : -1; const pl = new THREE.Plane(n, 0), feito = new Map();
    obj.traverse(o => { if (!o.isMesh) return; let m = feito.get(o.material); if (!m) { m = o.material.clone(); m.onBeforeCompile = o.material.onBeforeCompile; m.customProgramCacheKey = o.material.customProgramCacheKey; m.clippingPlanes = [...(m.clippingPlanes || []), pl]; m.clipShadows = true; m.side = THREE.DoubleSide; feito.set(o.material, m); } o.material = m; });
    cortes.push(q => { const v = de + (ate - de) * passo(q, ...t); pl.constant = inverte ? -v : v; });
  }

  // ---- câmera e textos ----
  /** Os pontos por onde a câmera passa: { t, de: [x, y, z], para: [x, y, z], lente } (lente = ângulo vertical, padrão 35). */
  function definirCamera(lista) {
    if (!Array.isArray(lista) || !lista.length) throw new Error('kit.camera leva uma lista de pontos { t, de, para }');
    lista.forEach((k, i) => { if (![k.t, ...(k.de || []), ...(k.para || [])].every(Number.isFinite) || k.de?.length !== 3 || k.para?.length !== 3) throw new Error(`câmera: o ponto ${i + 1} precisa de t, de: [x, y, z] e para: [x, y, z]`); if (i && !(k.t > lista[i - 1].t)) throw new Error(`câmera: o ponto ${i + 1} precisa vir depois do anterior`); });
    chaves = lista; kit.temCamera = true;
  }
  /** Um texto preso a um lugar da cena, com um fio até ele: { t: [entra, sai], em: [x, y, z] ou função(t), texto, lado: 1 | -1 }. */
  function etiqueta(e) { if (!e.texto || e.t?.length !== 2 || !e.em) throw new Error('etiqueta precisa de texto, t: [entra, sai] e em: [x, y, z]'); textos.push({ lado: 1, ...e, tipo: 'etiqueta' }); }
  /** Uma frase grande na tela: { t: [entra, sai], texto, onde: 'alto' | 'baixo' }. */
  function frase(f) { if (!f.texto || f.t?.length !== 2) throw new Error('frase precisa de texto e t: [entra, sai]'); textos.push({ onde: 'alto', ...f, tipo: 'frase' }); }
  function quebra(g, texto, larg) { const ls = ['']; for (const p of String(texto).split(' ')) { const c = ls.at(-1) ? `${ls.at(-1)} ${p}` : p; if (g.measureText(c).width > larg && ls.at(-1)) ls.push(p); else ls[ls.length - 1] = c; } return ls; }
  const FONTE = '"Helvetica Neue", Arial, sans-serif';
  function desenhaTextos(g, t) {
    const caixas = [];
    for (const e of textos) {
      const k = Math.min(passo(t, e.t[0], e.t[0] + 0.4), 1 - passo(t, e.t[1] - 0.3, e.t[1])); if (k <= 0.001) continue; g.globalAlpha = k; g.textBaseline = 'middle';
      if (e.tipo === 'frase') {
        const px = (e.tamanho || 74) * U; g.font = `800 ${px}px ${FONTE}`; g.textAlign = 'center'; const ls = quebra(g, e.texto, largura * 0.84), y0 = altura * (e.onde === 'baixo' ? 0.82 : 0.14) - (ls.length - 1) * px * 0.56 + (1 - k) * 24 * U;
        if (ls.length > 3) avisa(`a frase "${e.texto}" ocupa ${ls.length} linhas: encurte`);
        g.lineJoin = 'round'; g.lineWidth = px * 0.2; g.strokeStyle = 'rgba(20,18,16,.82)'; g.fillStyle = e.cor || '#fff'; ls.forEach((l, i) => { g.strokeText(l, largura / 2, y0 + i * px * 1.12); g.fillText(l, largura / 2, y0 + i * px * 1.12); });
        caixas.push({ e, x0: largura * 0.08, x1: largura * 0.92, y0: y0 - px * 0.6, y1: y0 + (ls.length - 0.4) * px * 1.12 }); continue;
      }
      const v = new THREE.Vector3(...(typeof e.em === 'function' ? [].concat(e.em(t)?.toArray?.() || e.em(t)) : e.em)).project(camera), x = (v.x + 1) / 2 * largura, y = (1 - v.y) / 2 * altura;
      if (v.z > 1 || x < 0 || x > largura || y < 0 || y > altura) { if (k > 0.9) avisa(`a etiqueta "${e.texto}" aponta para fora do quadro`); continue; }
      const px = 40 * U; g.font = `700 ${px}px ${FONTE}`; const ls = quebra(g, e.texto, largura * 0.36), w = Math.max(...ls.map(l => g.measureText(l).width)) + 44 * U, h = ls.length * px * 1.15 + 28 * U;
      let bx = e.lado > 0 ? x + 80 * U : x - 80 * U - w; bx = prende(bx, 36 * U, largura - w - 36 * U); const by = prende(y - 70 * U - h / 2, 40 * U, altura - h - 40 * U);
      if (x > bx - 8 * U && x < bx + w + 8 * U && y > by && y < by + h) avisa(`a etiqueta "${e.texto}" cobre o que aponta: troque o lado ou afaste a câmera`);
      g.strokeStyle = '#fff'; g.lineWidth = 4 * U; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (prende(x, bx, bx + w) - x) * k, y + (by + h / 2 - y) * k); g.stroke(); g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, 9 * U, 0, 7); g.fill();
      g.fillStyle = 'rgba(24,22,20,.88)'; g.beginPath(); g.roundRect(bx, by, w, h, 14 * U); g.fill(); g.fillStyle = '#fff'; g.textAlign = 'center'; ls.forEach((l, i) => g.fillText(l, bx + w / 2, by + 14 * U + px * 1.15 * (i + 0.5)));
      caixas.push({ e, x0: bx, x1: bx + w, y0: by, y1: by + h });
    }
    g.globalAlpha = 1;
    caixas.forEach((a, i) => caixas.slice(i + 1).forEach(b => { if (a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1) avisa(`"${a.e.texto}" e "${b.e.texto}" se cobrem`); }));
  }
  function noInstante(t) {
    const ts = chaves.map(k => k.t), v = (campo, i) => naCurva(ts, chaves.map(k => k[campo][i]), t);
    camera.position.set(v('de', 0), v('de', 1), v('de', 2)); olhar.alvo.set(v('para', 0), v('para', 1), v('para', 2)); camera.fov = naCurva(ts, chaves.map(k => k.lente || 35), t); camera.updateProjectionMatrix(); camera.lookAt(olhar.alvo); olhar.distancia = camera.position.distanceTo(olhar.alvo); camera.updateMatrixWorld(true);
    for (const f of fluxos) f.tx.offset.x = -((t * f.velocidade) % 1); for (const c of cortes) c(t);
  }
  const kit = { material, nomesDeMaterial, malha, bloco, solo, cano, casa, pessoa, carro, arvore, lampada, corte, camera: definirCamera, etiqueta, frase, passo, temCamera: false, olhar, direcaoDoSol, noInstante, desenhaTextos };
  return kit;
}
