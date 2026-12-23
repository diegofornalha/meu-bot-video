// Cena de partida do motor Cidade de blocos: numa cidade onde meia perdida vira pinguim, a vovó perdeu a gaveta inteira.
// Troque por inteiro pela história do pedido. Contrato: generativo/CONTRATO-BLOCOS.md.
export async function criar({ kit, duracao }) {
  const k = q => q * duracao; kit.clima('dia');
  // a rua: aparece no primeiro plano e no do pinguim
  const rua = kit.lugar(); kit.bairro({ em: rua });
  const leo = kit.boneco({ camisa: '#2f8fe8', cabelo: 'topete', x: 0, z: 0, em: rua }), voando = kit.coisa('meia', { em: rua, escala: 1.5 }), voa = kit.voa(voando, { de: [0.9, 1.3, 0.4], para: [2.1, 0.2, 1.6], altura: 1.6 });
  const pinguim = kit.bicho('pinguim', { x: 1.4, z: 0.9, em: rua, escala: 1.3 }), fumaca = kit.puf({ x: 1.4, z: 0.9, em: rua });
  // o quintal da vovó
  const quintal = kit.lugar(); kit.gramado({ em: quintal }); kit.casinha({ cor: '#ff9f8a', corTelhado: '#3f6fb5', z: -6, em: quintal }); for (const [x, z, tipo] of [[-7, -5, 'redonda'], [7.5, -6, 'pinheiro'], [-11, -9, 'quadrada'], [12, -11, 'redonda']]) kit.arvorezinha({ x, z, tipo, em: quintal }); for (let i = 0; i < 5; i++) kit.nuvem({ x: -22 + i * 11, y: 11 + i % 2 * 4, z: -34, tamanho: 1.4, em: quintal });
  const vovo = kit.boneco({ camisa: '#b569d6', calca: '#6d4a8f', cabelo: 'coque', corCabelo: '#e6e3e8', oculos: true, saia: true, altura: 1.6, z: 0, em: quintal });
  const bando = Array.from({ length: 34 }, (_, i) => { const a = i * 2.4, r = 1.15 + Math.sqrt(i) * 0.62; return { p: kit.bicho('pinguim', { x: Math.cos(a) * r, z: Math.sin(a) * r * 0.75 + 0.3, vira: Math.sin(i * 5) * 0.5, em: quintal }), i }; });
  kit.legenda([
    { t: [0.1, k(0.22)], texto: 'Nesta cidade, meia perdida vira pinguim.' }, { t: [k(0.24), k(0.4)], texto: 'O Léo perdeu uma meia.' },
    { t: [k(0.42), k(0.57)], texto: 'Ganhou um pinguim.' }, { t: [k(0.6), k(0.72)], texto: 'Já a vovó…' }, { t: [k(0.75), k(0.97)], texto: 'perdeu a gaveta inteira!' },
  ]);
  kit.planos([
    { t: 0, mostra: [rua], camera: [{ de: [5, 6, 17], para: [0, 1.6, -4], lente: 42 }, { de: [2.6, 3, 9], para: [0, 1.3, -1], lente: 42 }], faz: (u, s) => { voando.visible = false; kit.surge(pinguim, 0); fumaca(0); leo.pose('acena', 1, s * 5); leo.cara('feliz'); } },
    { t: k(0.23), mostra: [rua], camera: [{ de: [-1.2, 1.7, 5.6], para: [0.7, 1.15, 0], lente: 40 }, { de: [-0.8, 1.6, 5], para: [0.8, 1.05, 0], lente: 40 }], faz: u => { const q = kit.passo(u, 0.2, 0.8); voando.visible = true; voa(q); leo.pose('ombros', kit.passo(u, 0.3, 0.6)); leo.cara(u > 0.3 ? 'surpreso' : 'feliz'); leo.cabeca.rotation.y = 0.6 * q; } },
    { t: k(0.41), mostra: [rua], camera: [{ de: [1.5, 1.6, 8.4], para: [0.72, 0.85, 0.4], lente: 38 }, { de: [1.3, 1.5, 7.6], para: [0.72, 0.85, 0.4], lente: 38 }], faz: (u, s) => { voando.visible = false; fumaca(u * 2.4); kit.surge(pinguim, (u - 0.1) * 3, 1.3); pinguim.anda(s * 7, 0.7); leo.pose('comemora', kit.passo(u, 0.35, 0.5), s * 7); leo.cara('sorrisao'); leo.cabeca.rotation.y = 0.5; } },
    { t: k(0.585), mostra: [quintal], camera: [{ de: [0.3, 1.5, 3.3], para: [0, 1.25, 0], lente: 36 }, { de: [0.1, 1.45, 2.8], para: [0, 1.25, 0], lente: 36 }], faz: (u, s) => { for (const b of bando) kit.surge(b.p, 0); vovo.pose('parado', 1, s); vovo.cara('desconfiado'); vovo.cabeca.rotation.y = Math.sin(u * 5) * 0.4; } },
    { t: k(0.735), mostra: [quintal], camera: [{ de: [0.5, 2.4, 5], para: [0, 1, 0], lente: 42 }, { de: [2, 7.4, 13.5], para: [0, 0.9, -0.5], lente: 42 }], faz: (u, s) => { for (const { p, i } of bando) { kit.surge(p, (u * 2.6 - i / 34) * 2.5); p.anda(s * 8 + i, 0.8); p.pula((s * 1.3 + i * 0.37) % 1, i % 3 ? 0 : 0.45); } vovo.pose('ombros', kit.passo(u, 0.1, 0.3)); vovo.cara('sorrisao'); } },
  ]);
  return { atualizar() {} };
}
