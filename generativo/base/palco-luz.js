// O palco do motor Luz no escuro: canvas 2D com as peças de luz.js. Contrato da cena em generativo/CONTRATO-LUZ.md.
import { L, A, D, tela, novaTela, abrir, exige } from './palco2d.js';
import { pecasDeLuz, errosDoRoteiro, avisosDoRoteiro } from './luz.js';

const U = 1000 / Math.min(L, A), avisos = [], { kit, desenha, roteiro } = pecasDeLuz({ g: tela.getContext('2d'), L: L * U, A: A * U, D, novaTela, avisa: a => avisos.includes(a) || avisos.push(a) });
abrir(async () => {
  exige(errosDoRoteiro(roteiro.cenas, roteiro.legendas, roteiro.etiquetas, D)); await document.fonts.load('800 60px Montserrat');
  const fixos = avisosDoRoteiro(roteiro.cenas, roteiro.legendas, roteiro.etiquetas, D);
  return t => { avisos.length = 0; desenha(t); return { camadas: 1, avisos: [...fixos.splice(0), ...avisos] }; };   // os do roteiro, uma vez só
}, { kit });
