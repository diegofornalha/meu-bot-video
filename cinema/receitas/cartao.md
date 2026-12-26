# Cartão de oferta

**O plano:** um cartão preto acetinado, de cantos redondos, chega girando num fundo escuro com um clarão, assenta
quase de frente e uma faixa de luz passa por ele, acendendo as letras prateadas em relevo. A oferta é o ponto do plano.

**Estrutura:** 0 a 35% o cartão gira quase uma volta e assenta, rápido no começo e devagar no fim · 15 a 100% a faixa
de luz atravessa o cartão da esquerda para a direita · dos 35% em diante ele só deriva poucos graus, para dar tempo de ler.

**Como construir**
- A placa é um contorno de cantos redondos com espessura fina e a quina chanfrada: é a quina que desenha a borda na luz.
  Proporção de cartão de banco (8,56 × 5,40).
- Pele preta com rugosidade perto de 0,36, meio metálica, verniz fraco e um grão muito fino. Lisa demais vira espelho;
  fosca demais perde a faixa de luz.
- Letras em relevo de verdade (`mbv.texto` com `espessura` e `de_frente=False`), filhas do cartão, em dois tons de
  prata. Até três textos: quem oferece (pequeno, em cima), a oferta (grande) e a condição (pequena, embaixo).
- Um símbolo só, pequeno, em relevo e de cor viva, no canto de cima à direita. É a única cor do plano. Desenhe uma
  forma simples (os pixels do exemplo servem); nunca o logotipo de alguém.
- Luz: uma macia e fraca do alto, um contraluz frio e forte, um azul fraco de lado e a faixa, uma luz de área estreita
  e comprida que anda de um lado para o outro sempre apontada para perto do centro.
- Fundo: uma parede bem atrás, quase preta, com um clarão largo e fraco no meio. Sem chão.
- Câmera com lente de 70 mm, chegando devagar. A distância sai de quantos metros cabem na largura do quadro, e o cartão
  tem de caber inteiro também no meio do giro, quando fica em diagonal.
- Grave o giro em quatérnios, quadro a quadro, com `mbv.por_quadro`.

**Os textos vêm do pedido.** Preço, prazo e condição não se inventam: o que o pedido não diz fica fora do cartão. Se os
gostos da pessoa pedem zero texto, o cartão leva só o símbolo, maior e no centro.

**Armadilhas:** luz do alto forte, que deixa o cartão cinza; faixa parada, que vira mancha; letra que encosta na borda ou
no símbolo (diminua o tamanho, não aperte); canto do cartão cortado no meio do giro; texto comprido, que fica pequeno
demais no celular; giro que ainda corre quando a pessoa precisa ler.
