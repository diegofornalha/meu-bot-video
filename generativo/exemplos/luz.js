// Cena de partida do motor Luz no escuro: a chama que tinha medo do escuro. Troque por inteiro pela história do pedido.
// Contrato: generativo/CONTRATO-LUZ.md.
export async function criar({ kit, duracao }) {
  const k = q => q * duracao, { L, A, passo, mola, pisca } = kit, lado = L > A ? 520 : 300; // em pé e quadrado, a família cabe mais perto do centro
  kit.legenda([
    { t: [k(0.02), k(0.2)], texto: 'No escuro, a casa toda tem medo.' }, { t: [k(0.24), k(0.45)], texto: 'A última chama também tinha.' },
    { t: [k(0.62), k(0.74)], texto: 'Então alguém chegou perto.' }, { t: [k(0.8), k(0.97)], texto: 'Medo dividido dá menos medo.' },
  ]);
  kit.etiqueta([{ t: [k(0.25), k(0.39)], texto: 'SEM LUZ' }]);
  // a família e o gato, iguais na primeira e na última cena
  const familia = (t, o) => {
    kit.pessoa({ x: -lado, y: -150, tamanho: 0.78, lado: 1, cabelo: 'coque', roupa: 'turquesa', olhar: [0.8, 0.5], ...o, pisca: pisca(t, k(0.1), k(0.9)) });
    kit.pessoa({ x: lado, y: -40, tamanho: 0.62, lado: -1, cabelo: 'marias', roupa: 'rosa', olhar: [-0.8, 0.5], ...o, pisca: pisca(t, k(0.14), k(0.88)) });
  };
  const mesa = () => kit.chao({ y: 190, curva: 6, cores: ['#A03C80', '#7A2A74', '#3A1460'] });
  kit.cenas([
    { t: 0, pancadas: [k(0.1)], camera: [{ zoom: 1 }, { zoom: 1.05 }], desenha: (u, s, t) => {
      kit.fundo('sala'); kit.poeira({ forca: 0.2 }); familia(t, { cara: ['calmo', 'medo', passo(t, k(0.1), k(0.12))] }); mesa(); kit.bicho('gato', { x: 0, y: -40, tamanho: 0.6, olhar: [Math.sin(t * 2), 0.1], pisca: pisca(t, k(0.06)) }); kit.escuro(1);
    } },
    { t: k(0.22), camera: [{ zoom: 1.05 }, { zoom: 1.25 }], desenha: (u, s, t) => {
      const forca = passo(u, 0.42, 0.5) * (1 - passo(u, 0.68, 0.7)), murcha = mola(s - k(0.24) * 0.69, 0.5, 0.5);
      kit.fundo('gruta'); kit.poeira({ forca: 0.3 }); kit.chao({ y: 120 }); kit.sombraNoChao(0, 130, 150);
      kit.heroi({ x: forca * Math.sin(t * 90) * 4, y: 10, r: 120, forma: 'chama', luz: 0.12 + 0.25 * forca, cara: forca > 0.02 ? ['medo', 'forca', forca] : ['medo', 'triste', murcha], olhar: [Math.sin(s * 3) * 0.8 * (1 - passo(u, 0.3, 0.4)), 0.1], estica: -0.1 * forca - 0.07 * murcha + 0.015 * Math.sin(t * 4), pisca: pisca(t, k(0.3)) });
      kit.puf({ x: 0, y: -210, s: s - k(0.24) * 0.69 });
    } },
    { t: k(0.46), pancadas: [0], camera: [{ zoom: 1.06 }, { zoom: 1 }], desenha: (u, s, t) => {
      const e = mola(s, 0.57, 0.6), ri = Math.abs(Math.sin(s * 13.4)) * passo(s, 0.3, 0.5); kit.estouro({ r: 250, s });
      kit.heroi({ x: 0, y: 30 - ri * 18, r: 150 + 90 * e, forma: 'chama', cara: ['espanto', 'ri', passo(s, 0.05, 0.25)], bracos: mola(s - 0.07, 0.45, 0.42), estica: 0.16 * (1 - passo(s, 0, 0.1)) - ri * 0.03 }); kit.clarao(s);
    } },
    { t: k(0.62), troca: 'circulo', centro: [0, 60], camera: [{ zoom: 1.12 }, { zoom: 1.02 }], desenha: (u, s, t) => {
      kit.fundo('sala', { luzEm: [0, 20] }); kit.poeira({ forca: 0.4 }); familia(t, { cara: ['espanto', 'feliz', passo(t, k(0.7), k(0.75))] }); kit.bicho('gato', { x: 0, y: -190, tamanho: 0.55, olhar: [0, 0.8], pisca: pisca(t, k(0.84)) }); mesa(); kit.sombraNoChao(0, 200, 120);
      const pula = Math.max(0, Math.sin(kit.chega(t, k(0.72), k(0.76)) * Math.PI)); kit.heroi({ x: 0, y: 95 - pula * 50, r: 108, forma: 'chama', cara: ['medo', 'feliz', passo(t, k(0.7), k(0.74))], olhar: [t < k(0.68) ? -0.8 : t < k(0.74) ? 0.8 : 0, 0], bracos: 0.2 + 0.8 * mola(t - k(0.73), 0.5, 0.45), piscadela: passo(t, k(0.9), k(0.905)) * (1 - passo(t, k(0.93), k(0.94))) });
    } },
  ]);
}
