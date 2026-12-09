# Manual da cena (Estúdio de fantasia)

Como fazer uma cena curta de animação com bonecos que pareça dirigida, e não uma vitrine de 3D. O contrato (o que é
obrigatório) está em `CONTRATO.md`; aqui está o ofício. Os dois exemplos em `exemplos/` funcionam e mostram o formato.

## O mundo, em metros
- O chão é z = 0. A câmera costuma ficar em y negativo, olhando para y positivo; a parede do fundo fica em +Y.
- Um boneco tem cerca de 1,6 de altura (2,0 com chapéu de bruxa) e 0,7 de largura. O centro da cabeça fica a 0,93.
- `giro = 0`: de frente para a câmera (olha para -Y). `giro = 90`: olha para +X (a direita do quadro). `-90`: para a esquerda.
- Uma sala de 8 × 7 comporta três bonecos com folga. Deixe pelo menos 1,2 entre dois bonecos.

## A ordem do trabalho
1. **Cenário**: o lugar e os objetos. Cheio no fundo e nas laterais, livre no meio, onde os bonecos atuam.
2. **Elenco**: cada boneco com silhueta e cor próprias (chapéu e túnica diferentes entre si).
3. **Luz**: uma chave quente de frente e de lado, um preenchimento frio fraco, um contraluz. Velas e lampiões dão o clima.
4. **Atuação**: o que cada um faz e quando, em segundos.
5. **Efeitos**: no instante da virada da história, não espalhados.
6. **Planos**: por último, olhando as fotos.
7. **Acabamento**: `efeitos.acabamento()` uma vez, no fim.

## O boneco
- Peças: cabelo (`curto`, `longo`, `coques`, `espetado`, `tigela`, `careca`), chapéu (`bruxa`, `feltro`, `capuz`,
  `coroa`, `gorro`, `orelhas`, `None`), túnica (`sino`, `longa`, `capa`, `casaco`), acessório na mão (`cajado`,
  `lanterna`, `lupa`, `frasco`, `livro`, `varinha`, `None`). Cores em hex. `escala` muda o tamanho (0,8 criança; 1,15 adulto).
- Rostos: `neutro`, `feliz`, `susto`, `bravo`, `triste`, `falando`, `piscando`. Ele pisca sozinho.
- Gestos (tempos em segundos; encadeie com ponto): `expressao(t, nome, ate)`, `falar(t0, t1)`, `andar(t0, t1, (x, y))`,
  `virar(t, graus | para=)`, `girar(t)`, `pular(t, altura)`, `levantar_maos(t0, t1)`, `acenar(t0, t1, mao)`,
  `apontar(t0, t1, para, mao)`, `estender(t0, t1, mao)`, `olhar(t0, t1, para)`, `assentir(t)`, `negar(t)`,
  `inclinar(t0, t1, graus)`, `tremer(t0, t1)`, `flutuar(t0, t1, altura)`, `aparecer(t)`, `sumir(t)`.
- `para` aceita um ponto ou outro boneco. Ele respira e balança sozinho: não precisa de gesto para ficar vivo.

## Atuação
- **O rosto é a atuação.** Toda virada da história troca a expressão de alguém. Reação vem 0,2 a 0,4 s depois da causa.
- **De frente ou de três quartos, nunca de costas.** O corpo de quem atua fica quase de frente para a câmera (giro
  entre -25 e 25 no plano em que ele é o assunto); é a cabeça que vira para o outro (`olhar`). Dois bonecos
  conversando ficam lado a lado, abertos para a câmera, não um de frente para o outro.
- Ande de lado pelo quadro (em X), não para o fundo. Andar leva cerca de 1 s a cada 1,5 de distância.
- Um gesto de cada vez por boneco; enquanto um age, o outro olha para ele. Antes do gesto grande, um instante parado.
- Susto: `expressao('susto')` + `inclinar(..., -12)` + `tremer`. Alegria: `expressao('feliz')` + `pular` + `levantar_maos`.
  Pensando: `inclinar(..., 8)` + `olhar` para o objeto. Mostrar algo: `estender` com a mão do acessório.
- Reserve o último segundo para a pose final, quase parada.

## Planos
- De 3 a 6, com corte seco. Abra com um plano aberto que mostre o lugar e quem está nele; feche com um plano que
  mostre o resultado. No meio, chegue perto de quem reage.
- Alterne o tamanho: aberto (lente 30 a 36, câmera a 5 ou 6 do assunto), médio (38 a 46, a 3 ou 4), perto (42 a 52,
  a 2 ou 2,5, com `abertura=2.8` para desfocar o fundo). Dois planos seguidos do mesmo tamanho e do mesmo lado parecem erro.
- Câmera na altura do rosto (z de 1,0 a 1,5); de baixo (z 0,6) para dar tamanho a quem chega ou ao feitiço.
- Toda câmera se mexe um pouco: `ate_pos` a 5 a 15% da distância, chegando. Nunca gire em volta do assunto.
- Plano perto de um boneco: `alvo=boneco` (a câmera acompanha a cabeça) e `acima=-0.1` para caber o chapéu.
- Mantenha a câmera do mesmo lado da ação a cena inteira (y negativo): quem está à esquerda continua à esquerda.
- Vertical (9:16): lente mais aberta (multiplique por 0,62, como nos exemplos), bonecos mais juntos, cenário alto.
- `tremor=(t0, t1, 0.04)` no plano em que algo estoura.

## Luz e cor
- Interior à noite: `mbv.fundo` escuro azulado, chave quente (~500 W), preenchimento frio (~150 W), contraluz roxo
  ou azul (~400 W) e as velas. Exterior: `cenario.ceu`, um sol baixo forte por trás e de lado (~5000 W, longe) e uma
  luz de frente (~900 W) para os rostos.
- O rosto do boneco que é o assunto tem de estar iluminado em todos os planos em que ele aparece.
- Paleta curta: um tom quente dominante no cenário, as túnicas em cores que não existem no fundo.
- O que é aceso (`pecas.aceso`, velas, poções, janelas) ganha halo com `efeitos.acabamento()`.

## Efeitos
- `poeira`: sempre ajuda um interior. `faiscas(t, pos)`: no instante do feitiço, da batida, da surpresa.
- `cone_de_luz(..., t0=)`: acende sobre quem ou o que importa. `cristal(pos, t=)`: o objeto mágico que surge.
- `clarao(t)`: no mesmo quadro do corte ou do estouro. `tingir(t0, t1, cor)`: perigo, frio, sonho. `fumaca(t, pos)`:
  sumiço e transformação. `escurecer(t0, t1)`: só no fim, se a história pede.

## Armadilhas
- Boneco de costas ou de perfil fechado no plano em que ele reage; rosto escuro; chapéu cortado no alto do quadro.
- Câmera dentro de um objeto ou de um boneco (quadro de uma cor só); câmera atrás da parede.
- Dois bonecos no mesmo lugar; boneco andando através da mesa.
- Tudo acontecendo ao mesmo tempo; nada acontecendo por mais de 2 s.
- Efeito demais: uma virada, um estouro.
