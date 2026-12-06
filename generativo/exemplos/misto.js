// Cena de partida do motor combinado: um planeta de gaussian splats que começa em caracteres, vira splats numa
// cortina que atravessa a tela e termina em pixels. Troque por inteiro pela cena do pedido; contrato em
// generativo/CONTRATO.md (seção "Motor combinado").

export const ascii = { colunas: 72, rampa: ' .:-=+*#%@', cor: 'cena', fundo: '#000000', contraste: 1.3 };
export const pixel = { largura: 108, niveis: 6 };

const suave = (a, b, x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };

// Que visual aparece em cada instante (função só de t). Pesos de 0 a 1; área em frações do quadro [x0, y0, x1, y1].
export function visual(t) {
  // 0–2,5 s: tudo em caracteres · 2,5–4,5 s: uma cortina desce revelando os splats · 6–8 s: os pixels sobem de baixo
  const cortina = suave(2.5, 4.5, t), pixels = suave(6, 8, t);
  return { ascii: 1, areaAscii: [0, cortina, 1, 1], pixel: 1, areaPixel: [0, 1 - pixels, 1, 1] };
}

export async function criar({ THREE, SPARK, largura, altura, duracao, aleatorio }) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#000000');
  const camera = new THREE.PerspectiveCamera(42, largura / altura, 0.05, 200);
  const acaso = aleatorio(11);
  const c = new THREE.Vector3(), e = new THREE.Vector3(), q = new THREE.Quaternion(), cor = new THREE.Color();
  const frio = new THREE.Color('#3fd0ff'), quente = new THREE.Color('#ff7ab8'), z = new THREE.Vector3(0, 0, 1), luz = new THREE.Vector3(0.6, 0.5, 0.6).normalize();

  const planeta = new SPARK.SplatMesh({
    constructSplats: splats => {
      for (let i = 0; i < 40000; i++) {
        const u = acaso() * 2 - 1, a = acaso() * Math.PI * 2, r = Math.sqrt(1 - u * u);
        c.set(r * Math.cos(a), u, r * Math.sin(a));
        q.setFromUnitVectors(z, c);
        // luz falsa (splat não recebe luz do three): claro do lado da luz, escuro do outro; o ASCII e os pixels leem isso
        const sombra = 0.3 + 0.9 * Math.max(0, c.dot(luz));
        cor.copy(frio).lerp(quente, 0.5 + 0.5 * Math.sin(u * 7 + Math.sin(a * 2))).multiplyScalar(sombra * (0.8 + acaso() * 0.4));
        e.set(0.022 + acaso() * 0.016, 0.014 + acaso() * 0.012, 0.004);
        splats.pushSplat(c, e, q, 0.9, cor);
      }
    },
  });
  scene.add(planeta);

  return {
    scene, camera,
    atualizar(t) {
      const k = t / duracao;
      planeta.rotation.y = t * 0.3;
      const dist = 7.5 - 1.5 * (0.5 - 0.5 * Math.cos(k * Math.PI));
      camera.position.set(Math.sin(k * 1.2) * dist, 0.6, Math.cos(k * 1.2) * dist);
      camera.lookAt(0, 0, 0);
    },
  };
}
