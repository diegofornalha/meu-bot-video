// As peças do motor Cidade de blocos: bonecos e bichos de blocos com cara e pose, bairro de brinquedo, comida, moedas, os
// planos com corte seco e a legenda de uma palavra por vez. Entram no kit do Corte 3D (corte.js). Medidas em metros;
// y = 0 é o chão; tudo nasce olhando para +z, o lado da câmera.
const prende = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
/** Surge passando um pouco do tamanho e assenta: 0 em k = 0, 1 em k = 1. */
export const mola = k => { const q = prende(k); return q === 0 || q === 1 ? q : 1 - Math.pow(2, -9 * q) * Math.cos(q * Math.PI * 3.2); };
/** Reparte a frase no tempo, uma palavra por vez; as miúdas (o, de, um) vão junto com a seguinte. Devolve [{ de, ate, texto }]. */
export function palavrasNoTempo(texto, de, ate) {
  const grupos = []; let preso = '';
  for (const p of String(texto).trim().split(/\s+/)) { const junto = preso ? `${preso} ${p}` : p; if (p.length <= 2 && !/[\d.,!?…:]/.test(p) && junto.length < 9) { preso = junto; continue; } grupos.push(junto); preso = ''; }
  if (preso) { if (grupos.length) grupos[grupos.length - 1] += ` ${preso}`; else grupos.push(preso); }
  // palavra longa fica mais na tela; ponto e vírgula dão um respiro
  const peso = g => 3 + g.length + (/[.!?…]$/.test(g) ? 4 : /[,:]$/.test(g) ? 2 : 0), soma = grupos.reduce((s, g) => s + peso(g), 0); let t = de;
  return grupos.map(g => { const a = t; t += (ate - de) * peso(g) / soma; return { de: a, ate: t, texto: g }; });
}
/** Onde está o que foi arremessado, com k de 0 a 1: reta no chão, arco na altura. */
export const noArco = (a, b, altura, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k + 4 * altura * k * (1 - k), a[2] + (b[2] - a[2]) * k];
/** Qual plano está no ar no instante t. */
export const planoEm = (planos, t) => { let i = 0; while (i + 1 < planos.length && t >= planos[i + 1].t - 1e-6) i++; return i; };

export function pecasDeBlocos({ THREE, kit, scene, renderer, ceu, sol, largura, altura, duracao, aleatorio, avisa }) {
  const U = Math.min(largura, altura) / 1080, geos = new Map(), caras = new Map(), vivos = [], falas = [], contas = [];
  const FONTE = '"Arial Rounded MT Bold", "Helvetica Neue", Arial, sans-serif';
  /** Caixa de cantos arredondados, centrada. */
  function geoCaixa(w, h, d, r = 0.05) {
    const c = [w, h, d, r].map(v => v.toFixed(3)).join(); if (geos.has(c)) return geos.get(c);
    const q = Math.min(r, w / 2.2, h / 2.2, d / 2.2), a = w / 2 - q, b = h / 2 - q, s = new THREE.Shape(), e = q * 0.6; s.moveTo(-a, -b - q + e);
    s.lineTo(a, -b - q + e); s.quadraticCurveTo(a + q - e, -b - q + e, a + q - e, -b); s.lineTo(a + q - e, b); s.quadraticCurveTo(a + q - e, b + q - e, a, b + q - e); s.lineTo(-a, b + q - e); s.quadraticCurveTo(-a - q + e, b + q - e, -a - q + e, b); s.lineTo(-a - q + e, -b); s.quadraticCurveTo(-a - q + e, -b - q + e, -a, -b - q + e);
    const g = new THREE.ExtrudeGeometry(s, { depth: d - 2 * e, bevelEnabled: true, bevelSize: e, bevelThickness: e, bevelSegments: 3, curveSegments: 4 }); g.translate(0, 0, -d / 2 + e); geos.set(c, g); return g;
  }
  const geo = (c, faz) => { if (!geos.has(c)) geos.set(c, faz()); return geos.get(c); };
  /** Uma caixa macia: tamanho [w, h, d] com o centro em [x, y, z]. É com ela que se monta o que falta no kit. */
  function caixa({ tamanho: [w, h, d], x = 0, y = 0, z = 0, cor = '#ffffff', canto = 0.05, brilho = 0, em = scene }) { const m = kit.malha(geoCaixa(w, h, d, canto), kit.material(cor, { brilho }), em); m.position.set(x, y, z); return m; }
  const bola = (r, cor, em, x, y, z) => { const m = kit.malha(geo('bola', () => new THREE.SphereGeometry(1, 28, 20)), kit.material(cor), em); m.scale.setScalar(r); m.position.set(x, y, z); return m; };
  const disco = (r, h, cor, em, x, y, z) => { const m = kit.malha(geo('disco', () => new THREE.CylinderGeometry(1, 1, 1, 28)), kit.material(cor), em); m.scale.set(r, h, r); m.position.set(x, y, z); return m; };
  const grupo = ({ x = 0, y = 0, z = 0, vira = 0, escala = 1, em = scene }) => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = vira; g.scale.setScalar(escala); em.add(g); return g; };

  /** O clima: hora 'dia', 'tarde' ou 'noite'. Chame primeiro. Cores vivas, sem o tom de filme do Corte 3D. */
  function clima(hora = 'dia') {
    const c = { dia: ['#4aa8f0', '#d3f0ff', '#fff6e2', 2.7, '#eaf6ff', '#b9d09a', 1.5, 1], tarde: ['#e8744f', '#ffd9a0', '#ffc27a', 2.6, '#ffe0c0', '#b98a70', 1.3, 1], noite: ['#101b46', '#34508f', '#a9c2ff', 1.1, '#6f8ad8', '#2c3358', 1.5, 0.95] }[hora]; if (!c) throw new Error(`clima desconhecido: "${hora}" (há dia, tarde, noite)`);
    const q = document.createElement('canvas'); q.width = 4; q.height = 256; const g = q.getContext('2d'), d = g.createLinearGradient(0, 0, 0, 256); d.addColorStop(0, c[0]); d.addColorStop(0.75, c[1]); g.fillStyle = d; g.fillRect(0, 0, 4, 256); const tx = new THREE.CanvasTexture(q); tx.colorSpace = THREE.SRGBColorSpace;
    scene.background = tx; scene.fog = new THREE.Fog(c[1], 45, 150); scene.environmentIntensity = 0.25; sol.color.set(c[2]); sol.intensity = c[3]; ceu.color.set(c[4]); ceu.groundColor.set(c[5]); ceu.intensity = c[6]; renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = c[7];
  }

  // ---- caras: desenhadas uma vez por expressão ----
  const CARAS = { feliz: ['aberto', 'sorriso'], sorrisao: ['aberto', 'dentes'], fala: ['aberto', 'fala'], surpreso: ['grande', 'o'], bravo: ['bravo', 'reta'], triste: ['triste', 'triste'], desconfiado: ['meio', 'reta'], dormindo: ['fechado', 'reta'], pisca: ['fechado', 'sorriso'] };
  function cara(nome, oculos) {
    if (!CARAS[nome]) throw new Error(`cara desconhecida: "${nome}" (há ${Object.keys(CARAS).join(', ')})`); const ch = `${nome}${oculos ? '+o' : ''}`; if (caras.has(ch)) return caras.get(ch);
    const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), [olho, boca] = CARAS[nome]; g.lineCap = 'round'; g.strokeStyle = g.fillStyle = '#231a18'; g.lineWidth = 9;
    for (const s of [-1, 1]) {
      const x = 128 + s * 52, y = 108; if (olho === 'fechado') { g.beginPath(); g.arc(x, y - 4, 18, 0.35, Math.PI - 0.35); g.stroke(); continue; }
      const r = olho === 'grande' ? 25 : 18; g.fillStyle = '#231a18'; g.beginPath(); g.ellipse(x, y, r * 0.8, olho === 'meio' ? r * 0.55 : r, 0, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(x - 5, y - (olho === 'meio' ? 3 : 7), olho === 'grande' ? 8 : 5.5, 0, 7); g.fill();
      const inc = { bravo: 13, triste: -11, meio: s > 0 ? -9 : 4 }[olho] || 0, alto = olho === 'grande' ? 58 : 72; g.beginPath(); g.moveTo(x - s * 20, alto + inc); g.lineTo(x + s * 20, alto - inc); g.stroke();
    }
    g.fillStyle = '#5a1a1e'; g.beginPath();
    if (boca === 'sorriso') { g.arc(128, 150, 34, 0.35, Math.PI - 0.35); g.stroke(); } else if (boca === 'triste') { g.arc(128, 206, 30, Math.PI + 0.45, -0.45); g.stroke(); } else if (boca === 'reta') { g.moveTo(104, 180); g.lineTo(152, 180); g.stroke(); }
    else if (boca === 'o') { g.ellipse(128, 184, 17, 24, 0, 0, 7); g.fill(); } else { g.arc(128, 160, boca === 'fala' ? 28 : 38, 0, Math.PI); g.closePath(); g.fill(); if (boca === 'dentes') { g.fillStyle = '#fff'; g.fillRect(94, 160, 68, 13); } }
    if (oculos) { g.strokeStyle = '#2b2b33'; g.lineWidth = 8; for (const s of [-1, 1]) { g.beginPath(); g.arc(128 + s * 52, 108, 36, 0, 7); g.stroke(); } g.beginPath(); g.moveTo(112, 104); g.lineTo(144, 104); g.stroke(); }
    const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8; const m = new THREE.MeshStandardMaterial({ map: tx, transparent: true, alphaTest: 0.02, roughness: 0.7, polygonOffset: true, polygonOffsetFactor: -2 }); caras.set(ch, m); return m;
  }

  // ---- bonecos ----
  const CABELOS = {
    curto: (c, e) => { caixa({ tamanho: [0.6, 0.17, 0.58], y: 0.52, z: -0.02, cor: c, em: e }); caixa({ tamanho: [0.6, 0.38, 0.16], y: 0.34, z: -0.24, cor: c, em: e }); caixa({ tamanho: [0.32, 0.1, 0.1], x: 0.1, y: 0.47, z: 0.27, cor: c, em: e }); },
    longo: (c, e) => { CABELOS.curto(c, e); for (const s of [-1, 1]) caixa({ tamanho: [0.12, 0.66, 0.42], x: s * 0.3, y: 0.18, z: -0.1, cor: c, em: e }); caixa({ tamanho: [0.66, 0.74, 0.14], y: 0.14, z: -0.27, cor: c, em: e }); },
    coque: (c, e) => { CABELOS.curto(c, e); bola(0.17, c, e, 0, 0.7, -0.12); }, topete: (c, e) => { CABELOS.curto(c, e); for (let i = 0; i < 4; i++) caixa({ tamanho: [0.13, 0.24, 0.14], x: -0.2 + i * 0.135, y: 0.62 + (i % 2) * 0.03, z: 0.12, cor: c, em: e }).rotation.x = 0.35; },
    crespo: (c, e) => { for (let i = 0; i < 11; i++) bola(0.17, c, e, Math.cos(i * 2.4) * 0.23 * (i ? 1 : 0), 0.53 + (i % 3) * 0.05, Math.sin(i * 2.4) * 0.2 - 0.06); }, careca: () => {},
    bone: (c, e, camisa) => { caixa({ tamanho: [0.6, 0.2, 0.6], y: 0.53, cor: camisa, em: e }); caixa({ tamanho: [0.5, 0.06, 0.28], y: 0.46, z: 0.4, cor: camisa, em: e }); caixa({ tamanho: [0.59, 0.25, 0.12], y: 0.34, z: -0.25, cor: c, em: e }); },
  };
  /** Um boneco de blocos. b.pose(nome, k, fase), b.cara(nome), b.fala(true), b.segura(objeto). */
  function boneco({ camisa = '#2f8fe8', calca = '#33415f', pele = '#c98f64', cabelo = 'curto', corCabelo = '#3a2a22', sapato = '#f4f1ea', oculos = false, saia = false, altura: h = 1.8, expressao = 'feliz', ...onde } = {}) {
    if (!CABELOS[cabelo]) throw new Error(`cabelo desconhecido: "${cabelo}" (há ${Object.keys(CABELOS).join(', ')})`);
    const g = grupo(onde), tudo = new THREE.Group(); g.add(tudo); tudo.scale.setScalar(h / 1.8); const quadril = new THREE.Group(); quadril.position.y = 0.62; tudo.add(quadril);
    const tronco = new THREE.Group(); quadril.add(tronco); caixa({ tamanho: [0.64, 0.64, 0.36], y: 0.32, cor: camisa, canto: 0.07, em: tronco }); caixa({ tamanho: [0.645, 0.1, 0.365], y: 0.03, cor: calca, em: tronco }); if (saia) caixa({ tamanho: [0.76, 0.32, 0.5], y: -0.08, cor: calca, canto: 0.08, em: tronco });
    const cabeca = new THREE.Group(); cabeca.position.y = 0.66; tronco.add(cabeca); caixa({ tamanho: [0.56, 0.54, 0.54], y: 0.27, cor: pele, canto: 0.09, em: cabeca }); CABELOS[cabelo](corCabelo, cabeca, camisa);
    const rosto = new THREE.Mesh(geo('rosto', () => new THREE.PlaneGeometry(0.48, 0.48)), cara(expressao, oculos)); rosto.position.set(0, 0.25, 0.274); rosto.receiveShadow = true; cabeca.add(rosto);
    const membro = (x, y, w, l, cor, ponta, corPonta, pai) => { const m = new THREE.Group(); m.position.set(x, y, 0); pai.add(m); caixa({ tamanho: [w, l, w * 1.05], y: -l / 2 + 0.04, cor, em: m }); caixa({ ...ponta, cor: corPonta, em: m }); return m; };
    const bracos = [-1, 1].map(s => membro(s * 0.43, 0.56, 0.21, 0.46, camisa, { tamanho: [0.2, 0.2, 0.21], y: -0.5 }, pele, tronco)), pernas = [-1, 1].map(s => membro(s * 0.165, 0, 0.27, 0.52, saia ? pele : calca, { tamanho: [0.29, 0.14, 0.4], y: -0.55, z: 0.05 }, sapato, quadril));
    const e = { expressao, fala: false };
    const POSES = {
      parado: (k, f) => { tronco.scale.y = 1 + 0.012 * Math.sin(f * 2.2); bracos.forEach((b, i) => { b.rotation.z = (i ? 1 : -1) * 0.07; }); }, anda: (k, f) => { const a = Math.sin(f) * 0.7 * k; pernas[0].rotation.x = a; pernas[1].rotation.x = -a; bracos[0].rotation.x = -a; bracos[1].rotation.x = a; quadril.position.y = 0.62 + Math.abs(Math.cos(f)) * 0.05 * k; },
      corre: (k, f) => { const a = Math.sin(f) * 1.1 * k; pernas[0].rotation.x = a; pernas[1].rotation.x = -a; bracos[0].rotation.x = -a * 1.2 - 0.3; bracos[1].rotation.x = a * 1.2 - 0.3; tronco.rotation.x = 0.22 * k; quadril.position.y = 0.62 + Math.abs(Math.cos(f)) * 0.12 * k; },
      acena: (k, f) => { bracos[1].rotation.z = (2.6 + Math.sin(f * 2) * 0.3) * k; cabeca.rotation.z = -0.08 * k; }, aponta: k => { bracos[1].rotation.x = -1.5 * k; cabeca.rotation.x = -0.05 * k; }, comemora: (k, f) => { bracos.forEach((b, i) => { b.rotation.z = (i ? 1 : -1) * (2.7 + Math.sin(f * 2) * 0.2) * k; }); quadril.position.y = 0.62 + Math.abs(Math.sin(f)) * 0.3 * k; },
      // k de 0 a 0,55 é a mão indo para trás; em 0,7 o que ela segura sai voando
      arremessa: k => { const p = kit.passo(k, 0, 0.5), s = kit.passo(k, 0.55, 0.78); bracos[1].rotation.x = 1.1 * p * (1 - s) - 2.3 * s * (1 - kit.passo(k, 0.85, 1)); bracos[0].rotation.x = -1.2 * p * (1 - s); tronco.rotation.y = -0.6 * p * (1 - s) + 0.45 * s * (1 - kit.passo(k, 0.85, 1)); tronco.rotation.x = -0.2 * p * (1 - s) + 0.3 * s * (1 - kit.passo(k, 0.85, 1)); pernas[0].rotation.x = -0.5 * p; pernas[1].rotation.x = 0.35 * p; },
      ombros: k => { bracos.forEach((b, i) => { b.rotation.z = (i ? 1 : -1) * 0.75 * k; b.rotation.x = -0.7 * k; }); cabeca.rotation.z = 0.16 * k; }, senta: k => { pernas.forEach(p => { p.rotation.x = -1.5 * k; }); quadril.position.y = 0.62 - 0.45 * k; bracos.forEach(b => { b.rotation.x = -0.6 * k; }); }, barra: k => { bracos.forEach((b, i) => { b.rotation.z = (i ? 1 : -1) * 0.12; b.rotation.x = -3.1; }); quadril.position.y = 0.62 + 0.42 * k; pernas.forEach(p => { p.rotation.x = 0.35 * k; }); },
    };
    /** Volta à posição de pé e aplica a pose; várias seguidas se somam com `soma: true`. */
    function pose(nome, k = 1, fase = 0, { soma = false } = {}) { if (!POSES[nome]) throw new Error(`pose desconhecida: "${nome}" (há ${Object.keys(POSES).join(', ')})`); if (!soma) { for (const o of [...bracos, ...pernas, tronco, cabeca]) o.rotation.set(0, 0, 0); tronco.scale.set(1, 1, 1); quadril.position.y = 0.62; } POSES[nome](prende(k), fase); }
    const semente = vivos.length * 1.7; vivos.push(t => { const boca = e.fala && Math.sin(t * 22 + semente) > -0.1 ? 'fala' : e.expressao, pisca = (t + semente) % 3.1 < 0.11 && ['feliz', 'fala'].includes(boca); rosto.material = cara(pisca ? 'pisca' : boca, oculos); });
    return { grupo: g, cabeca, tronco, bracos, pernas, altura: h, pose, cara: n => { cara(n, oculos); e.expressao = n; }, fala: v => { e.fala = !!v; }, segura: (o, lado = 1) => { const p = o.grupo || o; bracos[lado > 0 ? 1 : 0].add(p); p.position.set(0, -0.6, 0.14); return o; } };
  }

  // ---- bichos ----
  const olhinhos = (e, x, y, z, r = 0.05) => { for (const s of [-1, 1]) { const o = bola(r, '#1b1515', e, s * x, y, z); o.scale.z = r * 0.5; bola(r * 0.35, '#ffffff', e, s * x - r * 0.25, y + r * 0.35, z + r * 0.42).castShadow = false; } };
  // quatro patas: corpo [w, h, d], perna, cabeça [w, h, d] e o que faz cada um ser ele
  const QUATRO = {
    raposa: { cor: '#f0752b', claro: '#fff4e4', corpo: [0.42, 0.4, 0.8], perna: 0.3, cabeca: [0.46, 0.4, 0.4], focinho: [0.2, 0.16, 0.24], orelha: 'ponta', rabo: 'peludo', pata: '#4a2c22' }, cachorro: { cor: '#c98d52', claro: '#fff0d9', corpo: [0.44, 0.42, 0.78], perna: 0.32, cabeca: [0.46, 0.44, 0.42], focinho: [0.24, 0.18, 0.22], orelha: 'caida', rabo: 'fino', pata: '#fff0d9' },
    gato: { cor: '#8b8f99', claro: '#f3f1ee', corpo: [0.36, 0.36, 0.68], perna: 0.26, cabeca: [0.44, 0.38, 0.36], focinho: [0.16, 0.1, 0.08], orelha: 'ponta', rabo: 'fino', pata: '#f3f1ee' }, leao: { cor: '#eab04a', claro: '#fbe3b0', corpo: [0.66, 0.62, 1.2], perna: 0.5, cabeca: [0.62, 0.58, 0.52], focinho: [0.34, 0.24, 0.2], orelha: 'redonda', rabo: 'pompom', juba: '#a4541f', pata: '#d99a35' },
    vaca: { cor: '#fbfaf6', claro: '#f2b8b0', corpo: [0.72, 0.68, 1.25], perna: 0.5, cabeca: [0.5, 0.5, 0.5], focinho: [0.44, 0.26, 0.2], orelha: 'lado', rabo: 'fino', pata: '#3c3432', manchas: '#322c2c', chifre: true }, porco: { cor: '#f5a3ad', claro: '#ee8492', corpo: [0.62, 0.54, 0.9], perna: 0.22, cabeca: [0.5, 0.46, 0.4], focinho: [0.24, 0.18, 0.12], orelha: 'ponta', rabo: 'toco', pata: '#d97884' },
    coelho: { cor: '#f4efe8', claro: '#ffffff', corpo: [0.36, 0.36, 0.5], perna: 0.16, cabeca: [0.38, 0.36, 0.34], focinho: [0.14, 0.1, 0.06], orelha: 'longa', rabo: 'bola', pata: '#f4efe8' }, urso: { cor: '#7a4c30', claro: '#c99a6c', corpo: [0.8, 0.74, 1.2], perna: 0.42, cabeca: [0.62, 0.56, 0.52], focinho: [0.3, 0.22, 0.2], orelha: 'redonda', rabo: 'bola', pata: '#5f3a25' },
    elefante: { cor: '#94a3b5', claro: '#d8b6bd', corpo: [1.1, 1.05, 1.6], perna: 0.65, cabeca: [0.86, 0.84, 0.7], focinho: [0.26, 0.24, 0.2], orelha: 'abano', rabo: 'fino', pata: '#7d8b9c', tromba: true }, girafa: { cor: '#f3c14f', claro: '#fff1cf', corpo: [0.6, 0.6, 1.05], perna: 1.05, cabeca: [0.4, 0.36, 0.5], focinho: [0.3, 0.22, 0.24], orelha: 'lado', rabo: 'pompom', pata: '#7a4a26', manchas: '#b06a2c', pescoco: 1.35, chifre: true },
  };
  function quatroPatas(q, e) {
    const [w, h, d] = q.corpo, y = q.perna + h / 2; caixa({ tamanho: q.corpo, y, cor: q.cor, canto: 0.1, em: e }); caixa({ tamanho: [w * 0.7, h * 0.3, d * 0.86], y: q.perna + h * 0.12, cor: q.claro, em: e });
    if (q.manchas) for (let i = 0; i < 7; i++) { const s = i % 2 ? 1 : -1, l = 0.16 + (i * 7 % 4) * 0.05; caixa({ tamanho: [0.03, l, l * 1.2], x: s * w / 2, y: y + ((i * 5) % 3 - 1) * h * 0.24, z: (i / 6 - 0.5) * d * 0.76, cor: q.manchas, canto: 0.02, em: e }); }
    const pernas = [[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([a, b]) => { const p = new THREE.Group(); p.position.set(a * w * 0.32, q.perna + 0.06, b * d * 0.36); e.add(p); const l = w * 0.3; caixa({ tamanho: [l, q.perna * 0.7, l], y: -q.perna * 0.3, cor: q.cor, em: p }); caixa({ tamanho: [l * 1.08, q.perna * 0.36, l * 1.15], y: -q.perna * 0.88 + 0.01, z: 0.01, cor: q.pata, em: p }); return p; });
    const c = new THREE.Group(), [cw, ch, cd] = q.cabeca, alto = q.pescoco || 0; c.position.set(0, y + h * 0.28 + alto, d / 2 + (alto ? 0.12 : 0.04)); e.add(c); if (alto) { caixa({ tamanho: [w * 0.5, alto + 0.3, 0.34], y: y + alto / 2 + 0.12, z: d / 2 - 0.12, cor: q.cor, em: e }); for (let i = 0; i < 6; i++) caixa({ tamanho: [0.13, 0.15, 0.03], x: (i % 2 ? 1 : -1) * 0.07, y: y + 0.25 + i * 0.2, z: d / 2 + 0.05, cor: q.manchas, canto: 0.02, em: e }); }
    caixa({ tamanho: q.cabeca, y: ch * 0.2, z: cd * 0.3, cor: q.cor, canto: 0.09, em: c }); const [fw, fh, fd] = q.focinho, fz = cd * 0.8 + fd / 2 - 0.02; caixa({ tamanho: q.focinho, y: ch * 0.02, z: fz, cor: q.claro, em: c }); olhinhos(c, cw * 0.27, ch * 0.32, cd * 0.8 + 0.005, Math.max(0.04, cw * 0.09));
    if (q.tromba) { for (let i = 0; i < 5; i++) caixa({ tamanho: [0.26 - i * 0.025, 0.26, 0.24 - i * 0.02], y: -i * 0.2, z: fz + 0.06 + i * i * 0.022, cor: q.cor, em: c }); for (const s of [-1, 1]) caixa({ tamanho: [0.07, 0.07, 0.4], x: s * 0.24, y: -0.12, z: fz + 0.12, cor: '#fff8ea', em: c }); } else if (q.cor === '#f5a3ad') for (const s of [-1, 1]) caixa({ tamanho: [0.04, 0.06, 0.02], x: s * 0.05, y: ch * 0.02, z: fz + fd / 2, cor: '#a8495a', canto: 0.01, em: c }); else caixa({ tamanho: [fw * 0.42, fh * 0.34, 0.06], y: ch * 0.02 + fh * 0.36, z: fz + fd / 2, cor: '#2a1d1c', canto: 0.02, em: c });
    if (q.juba) for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; const j = caixa({ tamanho: [0.3, 0.32, 0.26], x: Math.cos(a) * 0.4, y: ch * 0.2 + Math.sin(a) * 0.4, z: 0.02, cor: q.juba, canto: 0.08, em: c }); j.rotation.z = a; }
    for (const s of [-1, 1]) {
      if (q.orelha === 'ponta') { const o = kit.malha(geo('orelha', () => new THREE.ConeGeometry(0.11, 0.24, 4)), kit.material(q.cor), c); o.position.set(s * cw * 0.32, ch * 0.7 + 0.08, cd * 0.2); o.rotation.y = Math.PI / 4; } else if (q.orelha === 'redonda') bola(0.12, q.cor, c, s * cw * 0.42, ch * 0.74, cd * 0.25); else if (q.orelha === 'caida') caixa({ tamanho: [0.09, 0.32, 0.2], x: s * (cw / 2 + 0.03), y: ch * 0.28, z: cd * 0.2, cor: '#8a5a30', em: c }).rotation.z = s * 0.16;
      else if (q.orelha === 'longa') { caixa({ tamanho: [0.11, 0.46, 0.07], x: s * 0.1, y: ch * 0.7 + 0.2, z: cd * 0.2, cor: q.cor, em: c }).rotation.z = -s * 0.12; caixa({ tamanho: [0.05, 0.34, 0.02], x: s * 0.1, y: ch * 0.7 + 0.2, z: cd * 0.2 + 0.036, cor: '#f3b1b8', canto: 0.01, em: c }).rotation.z = -s * 0.12; } else if (q.orelha === 'abano') caixa({ tamanho: [0.6, 0.72, 0.09], x: s * (cw / 2 + 0.24), y: ch * 0.24, z: 0.02, cor: q.cor, canto: 0.04, em: c }).rotation.y = -s * 0.4; else caixa({ tamanho: [0.24, 0.11, 0.08], x: s * (cw / 2 + 0.08), y: ch * 0.46, z: cd * 0.14, cor: q.cor, em: c });
      if (q.chifre) caixa({ tamanho: [0.07, 0.2, 0.07], x: s * cw * 0.26, y: ch * 0.7 + 0.08, z: cd * 0.15, cor: '#8d7355', em: c });
    }
    const rabo = new THREE.Group(); rabo.position.set(0, y + h * 0.22, -d / 2); e.add(rabo); if (q.rabo === 'peludo') { caixa({ tamanho: [0.24, 0.26, 0.52], y: 0.12, z: -0.24, cor: q.cor, canto: 0.1, em: rabo }); caixa({ tamanho: [0.18, 0.2, 0.2], y: 0.14, z: -0.55, cor: q.claro, canto: 0.08, em: rabo }); rabo.rotation.x = 0.35; } else if (q.rabo === 'bola' || q.rabo === 'toco') bola(q.rabo === 'bola' ? 0.13 : 0.07, q.rabo === 'bola' ? q.claro : q.cor, rabo, 0, 0, -0.04); else { caixa({ tamanho: [0.08, 0.08, 0.5], z: -0.24, cor: q.cor, canto: 0.03, em: rabo }); if (q.rabo === 'pompom') bola(0.11, q.juba || q.manchas, rabo, 0, 0, -0.5); rabo.rotation.x = q.orelha === 'ponta' || q.orelha === 'caida' ? 0.8 : -0.9; }
    return { pernas, cabeca: c, rabo };
  }
  const OUTROS = {
    pinguim: e => { caixa({ tamanho: [0.46, 0.62, 0.4], y: 0.42, cor: '#27303f', canto: 0.13, em: e }); caixa({ tamanho: [0.34, 0.5, 0.1], y: 0.37, z: 0.17, cor: '#ffffff', canto: 0.06, em: e }); const c = new THREE.Group(); c.position.y = 0.72; e.add(c); caixa({ tamanho: [0.42, 0.34, 0.38], y: 0.12, cor: '#27303f', canto: 0.12, em: c }); for (const s of [-1, 1]) caixa({ tamanho: [0.15, 0.18, 0.04], x: s * 0.09, y: 0.12, z: 0.18, cor: '#ffffff', canto: 0.05, em: c }); olhinhos(c, 0.09, 0.14, 0.202, 0.035); caixa({ tamanho: [0.13, 0.07, 0.15], y: 0.04, z: 0.24, cor: '#ffa31f', canto: 0.02, em: c });
      const pernas = [-1, 1].map(s => { const p = new THREE.Group(); p.position.set(s * 0.11, 0.12, 0); e.add(p); caixa({ tamanho: [0.17, 0.07, 0.26], y: -0.08, z: 0.06, cor: '#ffa31f', em: p }); return p; }), asas = [-1, 1].map(s => { const a = new THREE.Group(); a.position.set(s * 0.24, 0.62, 0); e.add(a); caixa({ tamanho: [0.08, 0.38, 0.22], x: s * 0.02, y: -0.17, cor: '#27303f', em: a }); a.rotation.z = s * 0.2; return a; }); return { pernas, cabeca: c, asas, ginga: 0.16 }; },
    galinha: e => { caixa({ tamanho: [0.36, 0.34, 0.46], y: 0.36, cor: '#ffffff', canto: 0.1, em: e }); caixa({ tamanho: [0.22, 0.24, 0.12], y: 0.5, z: -0.24, cor: '#ffffff', em: e }).rotation.x = -0.4; const c = new THREE.Group(); c.position.set(0, 0.56, 0.18); e.add(c); caixa({ tamanho: [0.24, 0.3, 0.22], y: 0.1, cor: '#ffffff', canto: 0.07, em: c }); caixa({ tamanho: [0.06, 0.12, 0.2], y: 0.29, cor: '#e23b3b', em: c }); caixa({ tamanho: [0.09, 0.07, 0.12], y: 0.09, z: 0.15, cor: '#ffa31f', canto: 0.02, em: c }); caixa({ tamanho: [0.07, 0.09, 0.05], y: 0.0, z: 0.12, cor: '#e23b3b', canto: 0.02, em: c }); olhinhos(c, 0.075, 0.15, 0.112, 0.026);
      const pernas = [-1, 1].map(s => { const p = new THREE.Group(); p.position.set(s * 0.09, 0.2, 0); e.add(p); caixa({ tamanho: [0.04, 0.2, 0.04], y: -0.08, cor: '#ffa31f', canto: 0.01, em: p }); caixa({ tamanho: [0.12, 0.03, 0.17], y: -0.18, z: 0.04, cor: '#ffa31f', canto: 0.01, em: p }); return p; }), asas = [-1, 1].map(s => { const a = new THREE.Group(); a.position.set(s * 0.19, 0.46, 0); e.add(a); caixa({ tamanho: [0.05, 0.2, 0.3], y: -0.08, cor: '#eeeae2', em: a }); return a; }); return { pernas, cabeca: c, asas, ginga: 0.06 }; },
    sapo: e => { caixa({ tamanho: [0.56, 0.32, 0.5], y: 0.24, cor: '#4fb84a', canto: 0.12, em: e }); caixa({ tamanho: [0.46, 0.16, 0.06], y: 0.16, z: 0.24, cor: '#dff2b2', em: e }); const c = new THREE.Group(); c.position.y = 0.42; e.add(c); for (const s of [-1, 1]) { bola(0.12, '#4fb84a', c, s * 0.16, 0.06, 0.1); bola(0.085, '#ffffff', c, s * 0.16, 0.07, 0.16); bola(0.045, '#1b1515', c, s * 0.16, 0.07, 0.225); } caixa({ tamanho: [0.34, 0.025, 0.02], y: -0.12, z: 0.255, cor: '#2c6e2a', canto: 0.008, em: c });
      const pernas = [-1, 1].map(s => { const p = new THREE.Group(); p.position.set(s * 0.28, 0.18, -0.1); e.add(p); caixa({ tamanho: [0.18, 0.24, 0.34], cor: '#43a03f', canto: 0.07, em: p }); caixa({ tamanho: [0.2, 0.07, 0.3], y: -0.14, z: 0.14, cor: '#4fb84a', em: p }); return p; }); return { pernas, cabeca: c, ginga: 0 }; },
    gorila: e => { caixa({ tamanho: [1.05, 0.95, 0.66], y: 0.98, cor: '#3b3d47', canto: 0.16, em: e }); caixa({ tamanho: [0.72, 0.56, 0.08], y: 1.02, z: 0.32, cor: '#6b6d78', canto: 0.04, em: e }); const c = new THREE.Group(); c.position.set(0, 1.46, 0.14); e.add(c); caixa({ tamanho: [0.62, 0.6, 0.54], y: 0.24, cor: '#3b3d47', canto: 0.14, em: c }); caixa({ tamanho: [0.48, 0.4, 0.08], y: 0.16, z: 0.27, cor: '#8b8791', em: c }); caixa({ tamanho: [0.52, 0.1, 0.12], y: 0.38, z: 0.27, cor: '#2b2c34', em: c }); olhinhos(c, 0.12, 0.27, 0.315, 0.042); caixa({ tamanho: [0.16, 0.07, 0.04], y: 0.15, z: 0.32, cor: '#2b2c34', canto: 0.015, em: c }); caixa({ tamanho: [0.26, 0.03, 0.02], y: 0.04, z: 0.315, cor: '#2b2c34', canto: 0.008, em: c });
      const pernas = [-1, 1].map(s => { const p = new THREE.Group(); p.position.set(s * 0.28, 0.55, -0.04); e.add(p); caixa({ tamanho: [0.36, 0.5, 0.4], y: -0.22, cor: '#33353e', canto: 0.08, em: p }); caixa({ tamanho: [0.38, 0.12, 0.5], y: -0.49, z: 0.06, cor: '#8b8791', em: p }); return p; }), asas = [-1, 1].map(s => { const a = new THREE.Group(); a.position.set(s * 0.62, 1.34, 0.04); e.add(a); caixa({ tamanho: [0.34, 0.92, 0.38], y: -0.42, cor: '#3b3d47', canto: 0.1, em: a }); caixa({ tamanho: [0.36, 0.24, 0.4], y: -0.94, cor: '#8b8791', canto: 0.08, em: a }); a.rotation.z = s * 0.1; return a; }); return { pernas, cabeca: c, asas, ginga: 0.08 }; },
  };
  const nomesDeBicho = [...Object.keys(QUATRO), ...Object.keys(OUTROS)];
  /** Um bicho de blocos. b.anda(fase, força), b.pula(k, altura), b.olha(lado, cima). */
  function bicho(tipo, { cor, ...onde } = {}) {
    if (!nomesDeBicho.includes(tipo)) throw new Error(`bicho desconhecido: "${tipo}" (há ${nomesDeBicho.join(', ')})`);
    const g = grupo(onde), e = new THREE.Group(); g.add(e); const p = QUATRO[tipo] ? quatroPatas({ ...QUATRO[tipo], ...(cor ? { cor } : {}) }, e) : OUTROS[tipo](e), asa0 = (p.asas || []).map(a => a.rotation.z);
    return { grupo: g, cabeca: p.cabeca, corpo: e, olha: (lado = 0, cima = 0) => p.cabeca.rotation.set(-cima, lado, 0),
      anda: (fase, k = 1) => { const a = Math.sin(fase) * 0.6 * k; p.pernas.forEach((q, i) => { q.rotation.x = (p.pernas.length === 4 ? (i === 0 || i === 3) : i === 0) ? a : -a; }); e.position.y = Math.abs(Math.cos(fase)) * 0.045 * k; e.rotation.z = Math.sin(fase) * (p.ginga || 0) * k; if (p.rabo) p.rabo.rotation.y = Math.sin(fase * 1.3) * 0.5; (p.asas || []).forEach((q, i) => { q.rotation.x = tipo === 'gorila' ? (i ? a : -a) * 0.8 : 0; if (tipo !== 'gorila') q.rotation.z = asa0[i] + (i ? 1 : -1) * Math.abs(Math.sin(fase)) * 0.4 * k; }); },
      pula: (k, h = 0.8) => { const q = prende(k), ar = 4 * q * (1 - q), aperta = q <= 0 || q >= 1 ? 0 : Math.max(0, 1 - Math.min(q, 1 - q) * 9) * 0.22; e.position.y = ar * h; e.scale.set(1 + aperta * 0.5, 1 - aperta + ar * 0.06, 1 + aperta * 0.5); } };
  }

  // ---- lugares ----
  function telhado(w, d, h, cor, em, y) { const m = kit.malha(geo(`telhado${w},${d},${h}`, () => { const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(w * 0.12, h); s.lineTo(-w * 0.12, h); s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.06, bevelSegments: 2 }); g.translate(0, 0, -d / 2); return g; }), kit.material(cor), em); m.position.y = y; return m; }
  /** Uma casinha com a porta para +z. garagem: portão ao lado, que abre com c.abreGaragem(k). */
  function casinha({ cor = '#ffd166', corTelhado = '#d8503f', andares = 1, garagem = false, porta = '#7a4a2b', ...onde } = {}) {
    const g = grupo(onde), H = 2.7 * andares, janela = (x, y) => { caixa({ tamanho: [1.1, 1.1, 0.12], x, y, z: 2.52, cor: '#ffffff', em: g }); caixa({ tamanho: [0.86, 0.86, 0.12], x, y, z: 2.55, cor: '#7fd0f5', canto: 0.02, em: g }); caixa({ tamanho: [0.07, 0.86, 0.13], x, y, z: 2.56, cor: '#ffffff', canto: 0.01, em: g }); caixa({ tamanho: [1.2, 0.12, 0.3], x, y: y - 0.6, z: 2.6, cor: '#ffffff', em: g }); };
    caixa({ tamanho: [5.2, H, 5], y: H / 2, cor, canto: 0.08, em: g }); caixa({ tamanho: [5.4, 0.3, 5.2], y: 0.15, cor: '#b9b4aa', em: g }); telhado(6, 5.6, 1.5, corTelhado, g, H); caixa({ tamanho: [0.6, 1.2, 0.6], x: 1.5, y: H + 1.3, z: -0.9, cor: '#a5523a', em: g });
    caixa({ tamanho: [1.25, 2.15, 0.14], x: -0.2, y: 1.22, z: 2.5, cor: '#ffffff', em: g }); caixa({ tamanho: [1, 2, 0.14], x: -0.2, y: 1.15, z: 2.54, cor: porta, em: g }); bola(0.06, '#ffd447', g, 0.14, 1.12, 2.65); caixa({ tamanho: [1.6, 0.16, 0.8], x: -0.2, y: 0.08, z: 2.95, cor: '#d5d0c6', em: g });
    for (const x of [-1.75, 1.6]) janela(x, 1.55); for (let a = 1; a < andares; a++) for (const x of [-1.6, 0, 1.6]) janela(x, 1.55 + 2.7 * a);
    let portao = null; if (garagem) { const q = new THREE.Group(); q.position.x = 4.4; g.add(q); for (const s of [-1, 1]) caixa({ tamanho: [0.3, 2.7, 4.6], x: s * 1.75, y: 1.35, z: 0.1, cor, em: q }); caixa({ tamanho: [3.8, 2.7, 0.3], y: 1.35, z: -2.1, cor: '#6d5b52', em: q }); caixa({ tamanho: [4, 0.3, 4.9], y: 2.8, z: 0.1, cor: corTelhado, em: q }); portao = new THREE.Group(); portao.position.set(0, 2.62, 2.2); q.add(portao); for (let i = 0; i < 4; i++) caixa({ tamanho: [3.2, 0.62, 0.12], y: -0.33 - i * 0.65, cor: '#f3f1ec', em: portao }); }
    return { grupo: g, topo: H + 1.5, abreGaragem: k => { if (!portao) throw new Error('esta casinha não tem garagem: use garagem: true'); portao.rotation.x = 1.48 * kit.passo(k, 0, 1); } };
  }
  /** Árvore de brinquedo: 'redonda', 'pinheiro' ou 'quadrada'. */
  function arvorezinha({ tipo = 'redonda', cor = '#54b04a', altura: h = 3.2, ...onde } = {}) {
    const g = grupo(onde), e = h / 3.2; caixa({ tamanho: [0.34 * e, 1.4 * e, 0.34 * e], y: 0.7 * e, cor: '#8a5a38', em: g });
    if (tipo === 'pinheiro') for (let i = 0; i < 3; i++) { const c = kit.malha(geo('pinheiro', () => new THREE.ConeGeometry(1, 1, 8)), kit.material(cor), g); c.scale.set((1.15 - i * 0.25) * e, 1.2 * e, (1.15 - i * 0.25) * e); c.position.y = (1.5 + i * 0.65) * e; } else if (tipo === 'quadrada') { caixa({ tamanho: [1.7 * e, 1.4 * e, 1.7 * e], y: 2 * e, cor, canto: 0.18, em: g }); caixa({ tamanho: [1.1 * e, 0.7 * e, 1.1 * e], y: 2.85 * e, cor, canto: 0.14, em: g }); } else for (const [x, y, z, r] of [[0, 2.2, 0, 0.95], [0.55, 1.9, 0.25, 0.65], [-0.55, 1.95, 0.1, 0.68], [0.05, 2.75, -0.1, 0.6]]) bola(r * e, cor, g, x * e, y * e, z * e);
    return g;
  }
  function nuvem({ tamanho = 1, ...onde } = {}) { const g = grupo({ y: 14, z: -30, ...onde, escala: tamanho }); for (const [x, y, w, h] of [[0, 0, 4.4, 1.1], [-0.7, 0.7, 2.1, 1.2], [0.9, 0.55, 1.7, 1]]) { const m = caixa({ tamanho: [w, h, 1.6], x, y, cor: '#ffffff', canto: 0.3, em: g }); m.castShadow = false; } return g; }
  /** Chão de grama, com rio se `rio: [z0, z1]`. */
  function gramado({ tamanho = 160, cor = '#7ccb5a', rio = null, em = scene } = {}) {
    const g = new THREE.Group(); em.add(g); const T = tamanho / 2, faixa = (z0, z1) => kit.bloco({ x: [-T, T], y: [-0.6, 0], z: [z0, z1], mat: cor, em: g }); if (!rio) { faixa(-T, T); return g; } faixa(-T, rio[0]); faixa(rio[1], T); kit.bloco({ x: [-T, T], y: [-0.6, -0.28], z: rio, mat: 'agua', em: g }); return g;
  }
  /** Uma rua inteira, ao longo de z: asfalto, calçadas, casinhas dos dois lados, árvores, postes, morros e nuvens. */
  function bairro({ comprimento: L = 70, semente = 3, em = scene } = {}) {
    const g = new THREE.Group(); em.add(g); const acaso = aleatorio(semente), cores = ['#ffd166', '#7cc8f2', '#ff9f8a', '#b8e08a', '#d5b5f0', '#fff0cf'], telhas = ['#d8503f', '#3f6fb5', '#8a4fb0', '#e8843a', '#2f9a82']; gramado({ em: g, tamanho: 200 });
    kit.bloco({ x: [-3, 3], y: [0, 0.03], z: [-L, 14], mat: '#5b606b', em: g }); for (const s of [-1, 1]) kit.bloco({ x: s < 0 ? [-4.6, -3] : [3, 4.6], y: [0, 0.14], z: [-L, 14], mat: '#dcd8cf', em: g }); for (let z = 11; z > -L; z -= 3) kit.bloco({ x: [-0.09, 0.09], y: [0.03, 0.045], z: [z - 1.4, z], mat: '#ffffff', em: g });
    let n = Math.floor(acaso() * 5); for (const s of [-1, 1]) for (let z = 4; z > -L; z -= 9.5) { casinha({ cor: cores[n % 6], corTelhado: telhas[(n * 2 + 1) % 5], andares: 1 + (n % 3 === 0 ? 1 : 0), x: s * 10, z: z + acaso(), vira: -s * Math.PI / 2, em: g }); arvorezinha({ tipo: ['redonda', 'quadrada', 'pinheiro'][n % 3], x: s * 6, z: z - 4.7, altura: 2.8 + acaso(), em: g }); if (n % 2) { caixa({ tamanho: [0.14, 3.4, 0.14], x: s * 4.3, y: 1.8, z: z - 2, cor: '#474d59', em: g }); caixa({ tamanho: [0.9, 0.12, 0.2], x: s * 3.95, y: 3.5, z: z - 2, cor: '#474d59', em: g }); caixa({ tamanho: [0.4, 0.09, 0.18], x: s * 3.6, y: 3.42, z: z - 2, cor: '#fff3c0', brilho: 0.8, em: g }); } n++; }
    for (let i = 0; i < 7; i++) { const m = bola(1, ['#69b94d', '#5aa945', '#83cf62'][i % 3], g, -72 + i * 24, -4, -L - 24 - (i % 2) * 12); m.scale.set(20 + acaso() * 8, 12 + acaso() * 9, 14); } for (let i = 0; i < 7; i++) nuvem({ x: -48 + i * 16 + acaso() * 6, y: 17 + acaso() * 9, z: -L * 0.7 - acaso() * 22, tamanho: 1.3 + acaso(), em: g });
    return g;
  }

  // ---- coisas ----
  const COISAS = {
    maca: e => { bola(0.15, '#e5352f', e, 0, 0, 0); caixa({ tamanho: [0.025, 0.1, 0.025], y: 0.17, cor: '#6b4428', canto: 0.008, em: e }); caixa({ tamanho: [0.11, 0.02, 0.06], x: 0.06, y: 0.18, cor: '#54b04a', canto: 0.008, em: e }); }, banana: e => { for (let i = 0; i < 7; i++) { const a = -0.9 + i * 0.3, m = caixa({ tamanho: i % 6 ? [0.1, 0.12, 0.1] : [0.07, 0.06, 0.06], x: Math.sin(a) * 0.24, y: 0.22 - Math.cos(a) * 0.24, cor: i % 6 ? '#ffd93b' : '#6b4b22', canto: 0.03, em: e }); m.rotation.z = a + Math.PI / 2; } },
    cenoura: e => { const c = kit.malha(geo('cenoura', () => new THREE.ConeGeometry(0.1, 0.46, 12)), kit.material('#ff8a26'), e); c.rotation.x = Math.PI; for (let i = 0; i < 3; i++) caixa({ tamanho: [0.04, 0.2, 0.04], x: (i - 1) * 0.05, y: 0.3, cor: '#54b04a', canto: 0.012, em: e }).rotation.z = (1 - i) * 0.35; }, bife: e => { caixa({ tamanho: [0.46, 0.12, 0.34], cor: '#b5382f', em: e }); caixa({ tamanho: [0.5, 0.09, 0.38], y: -0.01, cor: '#f6e2cf', em: e }); caixa({ tamanho: [0.12, 0.13, 0.1], x: 0.08, cor: '#fffaf0', canto: 0.03, em: e }); },
    hamburguer: e => { disco(0.22, 0.08, '#e2a052', e, 0, -0.1, 0); disco(0.23, 0.07, '#6b3a22', e, 0, -0.03, 0); caixa({ tamanho: [0.42, 0.025, 0.42], y: 0.02, cor: '#ffc928', canto: 0.01, em: e }).rotation.y = 0.5; disco(0.24, 0.03, '#6cc04a', e, 0, 0.045, 0); const p = bola(0.22, '#e2a052', e, 0, 0.06, 0); p.scale.y = 0.14; for (let i = 0; i < 7; i++) bola(0.014, '#fff3d6', e, Math.cos(i * 2.4) * 0.11, 0.18, Math.sin(i * 2.4) * 0.11); },
    moeda: e => { const d = disco(0.2, 0.05, '#ffc21f', e, 0, 0, 0); d.rotation.x = Math.PI / 2; const q = disco(0.14, 0.062, '#ffe07a', e, 0, 0, 0); q.rotation.x = Math.PI / 2; }, presente: e => { caixa({ tamanho: [0.46, 0.4, 0.46], cor: '#e5485d', em: e }); caixa({ tamanho: [0.1, 0.42, 0.48], cor: '#ffe07a', canto: 0.01, em: e }); caixa({ tamanho: [0.48, 0.42, 0.1], cor: '#ffe07a', canto: 0.01, em: e }); for (const s of [-1, 1]) bola(0.08, '#ffe07a', e, s * 0.08, 0.25, 0); },
    meia: e => { caixa({ tamanho: [0.15, 0.34, 0.15], y: 0.1, cor: '#ff5f7a', em: e }); caixa({ tamanho: [0.155, 0.15, 0.32], y: -0.09, z: 0.08, cor: '#ff5f7a', em: e }); for (const y of [0.07, 0.17]) caixa({ tamanho: [0.158, 0.045, 0.158], y, cor: '#ffffff', canto: 0.02, em: e }); caixa({ tamanho: [0.17, 0.07, 0.17], y: 0.28, cor: '#ffffff', em: e }); }, bola: e => { bola(0.2, '#ffffff', e, 0, 0, 0); for (let i = 0; i < 8; i++) { const y = 1 - (i + 0.5) / 4, r = Math.sqrt(1 - y * y); bola(0.06, '#26262c', e, Math.cos(i * 2.4) * r * 0.15, y * 0.15, Math.sin(i * 2.4) * r * 0.15); } },
  };
  const nomesDeCoisa = Object.keys(COISAS);
  /** Comida e objetos de mão, com o centro na origem. */
  function coisa(tipo, onde = {}) { if (!COISAS[tipo]) throw new Error(`coisa desconhecida: "${tipo}" (há ${nomesDeCoisa.join(', ')})`); const g = grupo(onde); COISAS[tipo](g); return g; }
  /** Uma placa de rua com o texto escrito. */
  function placa({ texto, cor = '#2f7d4f', largura: w = 2.4, ...onde }) {
    if (!texto) throw new Error('placa precisa de texto'); const g = grupo(onde), h = w * 0.42, c = document.createElement('canvas'); c.width = 1024; c.height = 430; const q = c.getContext('2d'); let px = 200; do { px -= 8; q.font = `900 ${px}px ${FONTE}`; } while (q.measureText(texto).width > 920 && px > 40); q.fillStyle = '#fff'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText(texto, 512, 220);
    if (px < 70) avisa(`a placa "${texto}" tem texto demais: encurte`); for (const s of [-1, 1]) caixa({ tamanho: [0.1, 1.5, 0.1], x: s * w * 0.36, y: 0.75, z: -0.06, cor: '#7a5636', em: g }); caixa({ tamanho: [w + 0.12, h + 0.12, 0.08], y: 1.5 + h / 2, z: -0.02, cor: '#ffffff', em: g }); caixa({ tamanho: [w, h, 0.1], y: 1.5 + h / 2, cor, em: g });
    const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8; const m = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.96, h * 0.96), new THREE.MeshStandardMaterial({ map: tx, transparent: true, roughness: 0.6 })); m.position.set(0, 1.5 + h / 2, 0.054); g.add(m); return g;
  }

  // ---- ações: cada uma devolve uma função do tempo ----
  /** Arremesso: f(k) põe o objeto no arco de `de` a `para`, girando. */
  function voa(obj, { de, para, altura: h = 3, voltas = 2 }) { const o = obj.grupo || obj; return k => { const q = prende(k); o.position.set(...noArco(de, para, h, q)); o.rotation.set(q * voltas * Math.PI * 2, q * 1.7, 0); }; }
  /** Faz um objeto aparecer com um salto: surge(obj, k). Em 0 ele some. */
  function surge(obj, k, escala = 1) { const o = obj.grupo || obj, q = mola(k); o.visible = q > 0.001; o.scale.setScalar(Math.max(0.001, q * escala)); }
  /** Um jorro de moedas (ou de outra coisa) a partir de um ponto: f(s), segundos desde o começo. */
  function jorro({ x = 0, y = 1, z = 0, quantas = 24, tipo = 'moeda', alcance = 1.6, semente = 5, em = scene } = {}) {
    const acaso = aleatorio(semente), lista = Array.from({ length: quantas }, (_, i) => ({ g: coisa(tipo, { em }), a: acaso() * Math.PI * 2, r: alcance * (0.35 + acaso() * 0.65), v: 4 + acaso() * 2.4, d: i / quantas * 0.5, w: 4 + acaso() * 7 }));
    return s => { for (const p of lista) { const q = s - p.d; p.g.visible = q > 0; if (q <= 0) continue; const chao = 0.2, queda = (p.v + Math.sqrt(p.v * p.v + 19.6 * Math.max(0, y - chao))) / 9.8, no = Math.min(q, queda), u = no / queda; let alt = y + p.v * no - 4.9 * no * no; if (q > queda) { const b = q - queda, v2 = 2; alt = chao + Math.max(0, v2 * b - 4.9 * b * b); } p.g.position.set(x + Math.cos(p.a) * p.r * u, alt, z + Math.sin(p.a) * p.r * u); p.g.rotation.y = p.w * Math.min(q, queda + 0.4); } };
  }
  /** Uma nuvem de fumaça que esconde a troca: f(k), 0 a 1. */
  function puf({ x = 0, y = 0.6, z = 0, tamanho = 1, em = scene } = {}) { const g = new THREE.Group(); g.position.set(x, y, z); em.add(g); const bs = Array.from({ length: 12 }, (_, i) => bola(1, i % 3 ? '#ffffff' : '#e8f2fa', g, 0, 0, 0)); return k => { const q = prende(k); g.visible = q > 0 && q < 1; bs.forEach((b, i) => { const a = i * 2.4, r = tamanho * (0.25 + 0.95 * Math.sqrt(q)), l = (i % 5) / 4 - 0.4; b.position.set(Math.cos(a) * r, l * r + q * 0.3, Math.sin(a) * r); b.scale.setScalar(Math.max(0.001, tamanho * 0.42 * Math.sin(Math.PI * Math.pow(q, 0.5)))); }); }; }

  // ---- planos com corte seco ----
  /** Um grupo que só aparece nos planos que o citam em `mostra`. */
  const lugar = () => { const g = new THREE.Group(); scene.add(g); return g; };
  /**
   * A lista de planos: { t, camera: [{ de, para, lente }, …], mostra: [lugares], faz(u, s, t) }. Cada plano vai até o seguinte;
   * os pontos da câmera se repartem por ele. u vai de 0 a 1 no plano e s são os segundos desde o corte.
   */
  function planos(lista) {
    if (!Array.isArray(lista) || !lista.length || lista[0].t !== 0) throw new Error('kit.planos leva uma lista de planos, e o primeiro começa em t: 0');
    lista.forEach((p, i) => { if (i && !(p.t > lista[i - 1].t)) throw new Error(`planos: o plano ${i + 1} precisa começar depois do anterior`); if (!(p.t < duracao)) throw new Error(`planos: o plano ${i + 1} começa depois do fim do vídeo`); if (!p.camera?.length) throw new Error(`planos: o plano ${i + 1} está sem camera`); });
    const todos = new Set(lista.flatMap(p => p.mostra || [])), base = kit.noInstante; let atual = -1; kit.temCamera = true;
    kit.noInstante = t => {
      const i = planoEm(lista, t), p = lista[i], fim = lista[i + 1]?.t ?? duracao, d = fim - p.t;
      if (i !== atual) {
        atual = i; const c = p.camera, n = c.length;
        if (n === 1) kit.camera([{ ...c[0], t: p.t }]);
        else { const q = c.map((k, j) => ({ lente: 35, ...k, t: p.t + d * j / (n - 1) })), alem = (a, b, s) => ({ t: a.t + s * d, lente: a.lente, de: a.de.map((v, j) => v + (v - b.de[j]) * (n - 1)), para: a.para.map((v, j) => v + (v - b.para[j]) * (n - 1)) }); kit.camera([alem(q[0], q[1], -1), ...q, alem(q[n - 1], q[n - 2], 1)]); }   // os pontos de fora mantêm a câmera andando no corte
      }
      for (const g of todos) g.visible = (p.mostra || []).includes(g);
      base(t); p.faz?.((t - p.t) / d, t - p.t, t); for (const v of vivos) v(t);
    };
  }

  // ---- textos ----
  /** A história em frases, uma palavra por vez na tela: [{ t: [de, ate], texto, cor }]. */
  function legenda(lista, { cor = '#ffe63b', tamanho = 128 } = {}) {
    lista.forEach((f, i) => { if (!f.texto || f.t?.length !== 2 || !(f.t[1] > f.t[0])) throw new Error(`legenda: a frase ${i + 1} precisa de texto e t: [de, ate]`); const n = f.texto.trim().split(/\s+/).length; if (n / (f.t[1] - f.t[0]) > 3.6) avisosDeLegenda.push(`a frase "${f.texto}" passa rápido demais para ler: dê mais tempo ou encurte`); if (i && f.t[0] < lista[i - 1].t[1] - 1e-6) avisosDeLegenda.push(`a frase "${f.texto}" começa antes de a anterior acabar`); for (const p of palavrasNoTempo(f.texto, ...f.t)) falas.push({ ...p, cor: f.cor || cor, tamanho }); });
  }
  const avisosDeLegenda = [];
  /** Um número que corre no alto da tela: { t: [entra, sai], de, para, antes: '', depois: '', cor }. */
  function contador(c) { if (c.t?.length !== 2 || !Number.isFinite(c.para)) throw new Error('contador precisa de t: [entra, sai] e para: número'); contas.push({ de: 0, antes: '', depois: '', cor: '#ffffff', ...c }); }
  function escreve(g, texto, y, px, cor, k) {
    g.save(); let p = px * U; g.font = `900 ${p}px ${FONTE}`; const w = g.measureText(texto).width, cabe = largura * 0.88; if (w > cabe) { p *= cabe / w; g.font = `900 ${p}px ${FONTE}`; }
    g.translate(largura / 2, y); g.scale(k, k); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.strokeStyle = '#16130f'; g.lineWidth = p * 0.24; g.strokeText(texto, 0, p * 0.05); g.strokeText(texto, 0, 0); g.fillStyle = cor; g.fillText(texto, 0, 0); g.restore();
  }
  const textosDoKit = kit.desenhaTextos;
  function desenhaTextos(g, t) {
    textosDoKit(g, t); avisosDeLegenda.forEach(a => avisa(a)); const f = falas.find(q => t >= q.de && t < q.ate); if (f) escreve(g, f.texto.replace(/[.,;:]+$/, ''), altura * (altura > largura ? 0.72 : 0.84), f.tamanho, f.cor, 0.72 + 0.28 * mola((t - f.de) / 0.22));
    for (const c of contas) if (t >= c.t[0] && t < c.t[1]) { const u = kit.passo(t, c.t[0], c.t[0] + (c.t[1] - c.t[0]) * 0.75); escreve(g, `${c.antes}${Math.round(c.de + (c.para - c.de) * u).toLocaleString('pt-BR')}${c.depois}`, altura * 0.17, 150, c.cor, mola((t - c.t[0]) / 0.3)); }
  }
  return { clima, caixa, boneco, bicho, nomesDeBicho, casinha, arvorezinha, nuvem, gramado, bairro, coisa, nomesDeCoisa, placa, voa, surge, jorro, puf, lugar, planos, legenda, contador, desenhaTextos };
}
