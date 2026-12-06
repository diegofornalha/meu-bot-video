// Cena de partida do motor 3dgs: um planeta de gaussian splats com um anel, tudo criado por código.
// Troque por inteiro pela cena do pedido; o contrato está em generativo/CONTRATO.md.
export async function criar({ THREE, SPARK, largura, altura, duracao, aleatorio }) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#05060d');
  const camera = new THREE.PerspectiveCamera(42, largura / altura, 0.05, 200);
  const acaso = aleatorio(7);
  const c = new THREE.Vector3(), e = new THREE.Vector3(), q = new THREE.Quaternion(), cor = new THREE.Color();
  const frio = new THREE.Color('#2a6cff'), quente = new THREE.Color('#ff9a3c'), z = new THREE.Vector3(0, 0, 1);

  // o planeta: splats achatados deitados na superfície de uma esfera (cada um é uma "pincelada")
  const planeta = new SPARK.SplatMesh({
    constructSplats: splats => {
      for (let i = 0; i < 40000; i++) {
        const u = acaso() * 2 - 1, a = acaso() * Math.PI * 2, r = Math.sqrt(1 - u * u);
        c.set(r * Math.cos(a), u, r * Math.sin(a));
        q.setFromUnitVectors(z, c);                        // o eixo fino do splat aponta para fora
        const faixa = 0.5 + 0.5 * Math.sin(u * 9 + Math.sin(a * 3) * 0.8);
        cor.copy(frio).lerp(quente, faixa * faixa).multiplyScalar(0.55 + acaso() * 0.6);
        e.set(0.022 + acaso() * 0.016, 0.014 + acaso() * 0.012, 0.004);
        splats.pushSplat(c, e, q, 0.85, cor);
      }
    },
  });
  scene.add(planeta);

  // o anel: poeira de splats pequenos e redondos
  const anel = new SPARK.SplatMesh({
    constructSplats: splats => {
      q.identity();
      for (let i = 0; i < 14000; i++) {
        const a = acaso() * Math.PI * 2, raio = 1.5 + Math.pow(acaso(), 0.7) * 0.9;
        c.set(Math.cos(a) * raio, (acaso() - 0.5) * 0.03, Math.sin(a) * raio);
        cor.setHSL(0.08 + acaso() * 0.06, 0.5, 0.45 + acaso() * 0.35);
        const s = 0.004 + acaso() * 0.006; e.set(s, s, s);
        splats.pushSplat(c, e, q, 0.7, cor);
      }
    },
  });
  anel.rotation.set(0.42, 0, 0.18);
  scene.add(anel);

  return {
    scene, camera,
    // tudo é função de t (segundos): nada de Date.now, Math.random ou estado que depende do quadro anterior
    atualizar(t) {
      const k = t / duracao, volta = k * Math.PI * 0.9;
      planeta.rotation.y = t * 0.25;
      anel.rotation.y = -t * 0.12;
      const dist = 11 - 2.5 * (0.5 - 0.5 * Math.cos(k * Math.PI));   // aproxima devagar
      camera.position.set(Math.sin(volta) * dist, 0.9 + 0.5 * Math.sin(k * Math.PI), Math.cos(volta) * dist);
      camera.lookAt(0, 0, 0);
    },
  };
}
