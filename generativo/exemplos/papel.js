// Cena de exemplo do motor Teatro de papel: uma carta vira avião e atravessa a rua (18 s). Troque tudo pela história do pedido.
// O contrato está em CONTRATO-PAPEL.md.
export async function criar() {
  const DOBRA = 4, JOGA = 5.4, CHEGA = 10.6, VOLTA = 11.8, PULA = 15.3;
  return {
    saidas: [[5.9, 13.2]],
    textos: [[0.5, 3.7, 'Uma carta escrita à mão'], [8, 10.4, 'atravessa a rua inteira'], [10.8, 13, 'e acende uma janela.'], [15.4, 17.9, 'A resposta sempre volta.']],
    sala: {
      claro: t => (t < 14 ? 0.3 : 0.3 + 0.6 * Math.min(1, (t - 14) / 1.5)),
      perto: [[0, 1.06, 0, 30], [3.6, 1.06, 0, 30], [4.6, 1, 0, 0]],
      desenho(p, t) {
        const P = p.pose, escreve = t < DOBRA - 0.3, dobra = p.vai(DOBRA - 0.3, DOBRA), sobe = p.vai(DOBRA + 0.1, JOGA - 0.5), joga = p.vai(JOGA - 0.25, JOGA), solta = Math.max(0, P - JOGA), alegre = t > PULA;
        // a mão direita escreve, dobra, levanta o avião, puxa para trás e joga
        let dir = escreve ? [118 + 34 * Math.sin(P * 5), 6 + 10 * Math.sin(P * 13)] : [p.mistura(118, 330, sobe) - 60 * joga, p.mistura(6, -430, sobe) - 40 * joga], esq = escreve ? [-150, 20] : [-245, 8];
        if (t > JOGA) dir = [p.mistura(270, 245, p.vai(JOGA + 0.2, JOGA + 0.8)), p.mistura(-470, 8, p.vai(JOGA + 0.2, JOGA + 0.8))];
        if (alegre) { const k = Math.sin(p.vai(PULA, PULA + 1.5) * Math.PI); dir = [245 + 130 * k, 8 - 420 * k]; esq = [-245 - 130 * k, 8 - 420 * k]; }
        const olha = escreve ? [0.2, 0.9] : t < JOGA ? [0.7, -0.4] : alegre ? [0, -0.9] : [0.6, -0.6], quem = { cabelo: 'cachos', corCabelo: '#3a2230', pele: '#b5764c', roupa: '#3e9c8f', olha, humor: alegre ? 0.9 : escreve ? 0.15 : 0.7, abre: alegre ? 1.15 : 1, dir, esq };
        p.boneco(quem); p.mesa(); p.abajur({ x: -390, luz: 0.95 }); p.livros({ x: 405 });
        if (escreve || dobra < 1) p.carta({ x: 20, y: -4, linhas: 1 + t * 1.2, escala: 1.25 * (1 - dobra), sy: 0.6 * (1 - dobra), giro: -4 });
        p.bracos(quem);
        if (escreve) p.em({ x: dir[0] + 6, y: dir[1] - 26, giro: 28 }, () => p.folha('lapis', () => p.caixa(-7, -92, 14, 110, 5), '#ffc94a', { alto: 6 }));
        if (t > DOBRA && solta < 0.9) p.aviao({ x: t < JOGA ? dir[0] + 14 : 290 + solta * 620, y: t < JOGA ? dir[1] - 34 : -500 - solta * 760 + solta * solta * 260, giro: -26 - solta * 10, escala: 1.15 * p.mola(DOBRA) });
        if (alegre) { const l = p.lugar(1); p.confete({ desde: PULA, y: -560 }); p.coracao({ x: l.x, y: l.y + 10 * Math.sin(P * 2), giro: 8, escala: 1.6 * l.escala * p.mola(PULA) }); p.foco(l.x, l.y, 520, '#ff9ab0', 0.5 * p.vai(PULA, PULA + 0.5)); }
      },
    },
    rua: {
      claro: t => (t > CHEGA ? 0.75 : 0.5),
      fundo(p, t) { const feliz = t > CHEGA; p.casa({ x: p.lado(-0.68), y: -70, luz: feliz ? 1 : 0.06, gente: { cabelo: 'coque', corCabelo: '#e9e4f4', pele: '#c98558', roupa: '#7e63d8', humor: feliz ? 1 : -0.3 } }); p.casa({ x: p.lado(0.7), y: -50, cor: '#54b6b0', telhado: '#23687a', gente: { cabelo: 'longo', corCabelo: '#b4502c', pele: '#f2c49c' } }); p.varal({ de: [p.lado(-1), -560], ate: [p.lado(1), -560], cai: 50, luz: 0.8, quantas: 8 }); },
      frente(p, t) {
        p.arvore({ x: p.lado(-0.42), y: 96 }); p.arvore({ x: p.lado(0.46), y: 110, escala: 1.15 }); p.bicho({ x: p.lado(-0.75) + 60 * Math.max(0, Math.min(8, p.pose - 7)), y: 44, escala: 0.8, corre: t < 15 });
        // o avião sai da janela, dá uma volta no céu e pousa na casa do vizinho; o coração faz o caminho de volta
        const casa = [p.lado(-0.68), -260], janela = [0, -170], alto = p.vista.topo * 0.62, ida = p.arco(janela, [p.lado(0.75), alto * 0.7], [p.lado(0.2), alto * 1.35], [p.lado(-0.1), alto], 60).concat(p.arco([p.lado(-0.1), alto], [p.lado(-0.4), alto * 0.65], [p.lado(-0.9), alto * 0.8], casa, 60).slice(1)), em = (v, u) => v[Math.round(p.limita(u) * (v.length - 1))], u = p.vai(7, CHEGA);
        if (t > 7 && t < CHEGA) { const a = em(ida, u), b = em(ida, u + 0.02); p.acende(() => { for (let k = 1; k < 16; k++) { const q = em(ida, u - k * 0.018); p.c.fillStyle = `rgba(255,244,204,${0.7 * (1 - k / 16)})`; p.c.beginPath(); p.c.arc(q[0], q[1], 4, 0, 7); p.c.fill(); } }); p.aviao({ x: a[0], y: a[1], giro: u > 0.97 ? 120 : Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI, escala: 0.8 - 0.35 * u }); p.foco(a[0], a[1], 240, '#fff0c0', 0.8); }
        p.confete({ x: casa[0], y: casa[1] - 60, desde: CHEGA, quantos: 40, escala: 0.5 });
        if (t > VOLTA) { const v = p.vai(VOLTA, VOLTA + 1.8), q = em(p.arco(casa, [p.lado(-0.6), alto], [p.lado(-0.1), alto], janela), v); p.coracao({ x: q[0], y: q[1], escala: 0.6 * p.mola(VOLTA) * (1 - 0.6 * v) }); p.brilho(q[0], q[1], 130, '#ff8fb0', 0.7); }
      },
    },
  };
}
