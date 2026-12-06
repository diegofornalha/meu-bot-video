// Cena de partida do motor ascii: um nó torcido de malha comum do three, iluminado, que o palco redesenha em caracteres.
// Troque por inteiro pela cena do pedido; o contrato está em generativo/CONTRATO.md.

// opções do filtro ASCII (todas opcionais; padrões em generativo/base/ascii.js)
export const ascii = { colunas: 84, rampa: ' .,:;i1tfLCG08@', cor: 'cena', fundo: '#020403', contraste: 1.25 };

export async function criar({ THREE, largura, altura, duracao }) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#000000');
  const camera = new THREE.PerspectiveCamera(40, largura / altura, 0.1, 100);
  camera.position.set(0, 0, 13);

  // o ASCII lê claro e escuro: formas grandes, luz forte de um lado e sombra do outro rendem mais que detalhe fino
  const no = new THREE.Mesh(new THREE.TorusKnotGeometry(1.25, 0.42, 220, 32, 2, 3), new THREE.MeshStandardMaterial({ color: '#35ff8a', roughness: 0.35, metalness: 0.1 }));
  scene.add(no);
  const chao = new THREE.Mesh(new THREE.TorusGeometry(2.9, 0.05, 12, 120), new THREE.MeshStandardMaterial({ color: '#1f9d5a', roughness: 0.6 }));
  chao.rotation.x = Math.PI / 2; scene.add(chao);
  const chave = new THREE.DirectionalLight('#ffffff', 3.2); chave.position.set(3, 4, 5); scene.add(chave);
  const contra = new THREE.DirectionalLight('#38b6ff', 1.6); contra.position.set(-4, -1, -3); scene.add(contra);
  scene.add(new THREE.AmbientLight('#113322', 0.6));

  return {
    scene, camera,
    atualizar(t) {
      const k = t / duracao;
      no.rotation.set(t * 0.5, t * 0.8, 0);
      chao.rotation.z = t * 0.3;
      chao.scale.setScalar(1 + 0.06 * Math.sin(t * 2.2));
      camera.position.z = 13 - 2 * Math.sin(k * Math.PI);
    },
    // por cima do quadro (canvas 2D na resolução do vídeo): título, legenda, marca
    sobrepor(ctx, t, { largura, altura }) {
      const a = Math.min(1, Math.max(0, (t - 0.4) / 0.6));
      ctx.globalAlpha = a; ctx.fillStyle = '#eafff2'; ctx.textAlign = 'center';
      ctx.font = `700 ${Math.round(largura * 0.06)}px ui-monospace, Menlo, monospace`;
      ctx.fillText('> feito de letras_', largura / 2, altura * 0.9);
    },
  };
}
