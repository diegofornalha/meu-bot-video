// Cena de exemplo do Estúdio de melhoria: um píer ao entardecer, com um carrilhão de vento na frente. Simples de propósito
// (água chapada, tábuas iguais, sem sombra): é o ponto de partida para experimentar os efeitos. Contrato em generativo/CONTRATO.md.
export async function criar({ THREE, largura, altura, duracao, aleatorio }) {
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#f0b98d'); scene.fog = new THREE.Fog('#f0b98d', 25, 120);
  const camera = new THREE.PerspectiveCamera(40, largura / altura, 0.1, 300), acaso = aleatorio(3);
  const malha = (geo, cor, nome, pai = scene, o = {}) => { const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: cor, roughness: 0.85, ...o })); m.name = nome; pai.add(m); return m; };
  const sol = new THREE.DirectionalLight('#ffd9a8', 3); sol.name = 'sol'; sol.position.set(-9, 12, 4); scene.add(sol, sol.target);
  const ceuLuz = new THREE.HemisphereLight('#ffe3c8', '#3a5566', 1.1); ceuLuz.name = 'luz-do-ceu'; scene.add(ceuLuz);
  // céu em degradê
  const ceu = new THREE.Mesh(new THREE.SphereGeometry(200, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, fog: false, depthWrite: false,
    vertexShader: 'varying vec3 d; void main() { d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'varying vec3 d; void main() { float h = clamp(d.y * 2.2, 0.0, 1.0); gl_FragColor = vec4(mix(vec3(0.90, 0.49, 0.27), vec3(0.16, 0.30, 0.52), sqrt(h)), 1.0);\n#include <colorspace_fragment>\n}' })); ceu.name = 'ceu'; scene.add(ceu);
  // água e morros
  const agua = malha(new THREE.PlaneGeometry(300, 300), '#3d7f8c', 'agua', scene, { roughness: 0.6 }); agua.rotation.x = -Math.PI / 2; agua.position.y = -0.7;
  for (let i = 0; i < 9; i++) { const r = 9 + acaso() * 12, m = malha(new THREE.SphereGeometry(r, 24, 12), i % 2 ? '#5a6f63' : '#48605c', `morro-${i}`); m.scale.y = 0.35 + acaso() * 0.25; m.position.set(-80 + i * 20 + acaso() * 8, -1.5, -75 - acaso() * 20); }
  // o píer: 30 tábuas iguais, vigas, postes e uma cabana no fim
  const pier = new THREE.Group(); pier.name = 'pier'; scene.add(pier);
  for (let i = 0; i < 30; i++) { const t = malha(new THREE.BoxGeometry(2.6, 0.09, 0.56), '#a47a55', `tabua-${i}`, pier); t.position.set(0, 0, 3 - i * 0.62); }
  for (const x of [-1.1, 1.1]) { const v = malha(new THREE.BoxGeometry(0.14, 0.2, 19), '#6b4e38', 'viga', pier); v.position.set(x, -0.15, -5.9); }
  for (let i = 0; i < 6; i++) for (const x of [-1.35, 1.35]) { const p = malha(new THREE.CylinderGeometry(0.09, 0.1, 2.1, 12), '#6b4e38', 'poste', pier); p.position.set(x, -0.2, 2 - i * 3.4); }
  const casa = malha(new THREE.BoxGeometry(1.9, 1.5, 1.6), '#8d4b3a', 'cabana'); casa.position.set(0, 0.8, -14.2);
  const teto = malha(new THREE.ConeGeometry(1.75, 0.9, 4), '#4a3a36', 'telhado'); teto.position.set(0, 2, -14.2); teto.rotation.y = Math.PI / 4;
  const porta = malha(new THREE.PlaneGeometry(0.5, 0.95), '#ffcf7d', 'porta', scene, { emissive: '#ffb04a', emissiveIntensity: 0.9 }); porta.position.set(0, 0.53, -13.39);
  // o carrilhão: um disco, seis tubos e o pêndulo, perto da câmera e à direita
  const carrilhao = new THREE.Group(); carrilhao.name = 'carrilhao'; carrilhao.position.set(0.62, 2.35, 3.1); scene.add(carrilhao);
  const metal = { metalness: 0.5, roughness: 0.35 };
  malha(new THREE.CylinderGeometry(0.15, 0.15, 0.025, 32), '#7a5638', 'disco', carrilhao); malha(new THREE.CylinderGeometry(0.003, 0.003, 0.6, 6), '#eee2cc', 'fio', carrilhao).position.y = 0.3;
  const tubos = []; for (let i = 0; i < 6; i++) { const g = new THREE.Group(), a = i / 6 * Math.PI * 2, c = 0.34 + i * 0.035; g.position.set(Math.cos(a) * 0.11, 0, Math.sin(a) * 0.11); carrilhao.add(g); malha(new THREE.CylinderGeometry(0.014, 0.014, c, 14), '#d9dde0', `tubo-${i}`, g, metal).position.y = -0.1 - c / 2; malha(new THREE.CylinderGeometry(0.002, 0.002, 0.1, 5), '#eee2cc', 'fio', g).position.y = -0.05; tubos.push(g); }
  const pendulo = new THREE.Group(); carrilhao.add(pendulo); malha(new THREE.CylinderGeometry(0.002, 0.002, 0.72, 5), '#eee2cc', 'fio', pendulo).position.y = -0.36; malha(new THREE.BoxGeometry(0.1, 0.15, 0.008), '#c98a4b', 'pena', pendulo).position.y = -0.78;
  return {
    scene, camera,
    atualizar(t) {
      const k = 0.5 - 0.5 * Math.cos(Math.PI * t / duracao);
      camera.position.set(-0.25 + 0.3 * k, 2.15 - 0.1 * k, 5.6 - 0.5 * k); camera.lookAt(0.1, 1.15, -6);
      tubos.forEach((g, i) => { g.rotation.z = 0.05 * Math.sin(t * 1.9 + i * 1.3); g.rotation.x = 0.04 * Math.sin(t * 1.5 + i * 2.1); });
      pendulo.rotation.z = 0.12 * Math.sin(t * 1.7); pendulo.rotation.x = 0.08 * Math.sin(t * 1.2 + 1);
    },
  };
}
