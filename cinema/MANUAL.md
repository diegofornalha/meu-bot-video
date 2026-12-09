# Manual do plano (Estúdio de cinema)

Como fazer um plano de poucos segundos no Blender que pareça filmado, e não uma demonstração de 3D. Vale para todas
as receitas. O contrato (o que é obrigatório) está em `CONTRATO.md`; aqui está o ofício.

## A ordem do trabalho
1. **Objetos**: as formas, no tamanho certo, em metros. Um assunto por plano.
2. **Materiais**: poucos, distintos entre si (um fosco, um brilhante, um que emite luz, no máximo).
3. **Luz**: antes da câmera. Sem luz boa, nenhum enquadramento salva.
4. **Câmera**: lente, posição, alvo. Depois o movimento dela.
5. **Animação**: o que se mexe, quando, e como chega (devagar, com um leve passar do ponto, seco).
6. **Acabamento**: brilho leve, profundidade de campo. Por último, e pouco.

Olhe uma folha de fotos depois de cada etapa que muda a imagem. Corrigir a luz com a animação pronta custa o dobro.

## Composição
- Um assunto, com respiro em volta. O que é o ponto do plano fica no terço do quadro para onde o olho vai, é o mais
  contrastado, e é o último a se mexer.
- Vertical (9:16) não é o horizontal cortado: empilhe em altura, aproxime a câmera, use lente mais aberta.
- Nada importante colado na borda: deixe 8% de folga em cada lado.

## Câmera
- Lente longa (50 a 85 mm) de longe para objetos e gráficos: achata, não distorce. Lente aberta (24 a 35 mm) de perto
  só para dar escala a um lugar.
- A câmera sempre se mexe um pouco: chegar devagar, derivar poucos graus, subir. Um movimento só, suave, do começo
  ao fim (`mbv.suavizar`). Câmera parada só em fundo em laço.
- Nunca dois movimentos fortes ao mesmo tempo (girar e chegar rápido): escolha um.

## Luz
- Três fontes: uma chave macia e grande do alto e de lado, um preenchimento fraco do outro lado, um contraluz por
  trás para desenhar a borda (`mbv.tres_luzes` dá esse começo). Depois ajuste a força.
- O fundo nunca é preto puro nem branco estourado: use `mbv.fundo` com uma cor e deixe o chão pegar sombra.
- Fundo claro pede objetos mais escuros ou mais saturados que ele; fundo escuro pede contraluz forte.
- Objeto que emite luz (`material(..., emissao=…)`) ilumina de verdade: use para o ponto do plano, não para tudo.

## Movimento
- Tudo chega e para com suavidade. O que "aterrissa" (barra, peça, cartão) pode passar um pouco do ponto e voltar
  (`suavizar(o, 'BACK')`); o que cai no chão quica (`'BOUNCE'`).
- Escalone: coisas iguais entram uma depois da outra, com o mesmo intervalo (0,1 a 0,5 s), nunca todas juntas.
- Reserve o último segundo para o plano ficar legível e quase parado.
- Contagem e altura andam juntas: se um número sobe, a forma que ele mede sobe no mesmo quadro.

## Texto (quando houver)
- Pouco: um título e os valores. Tamanho que se leia num celular.
- Sempre de frente para a câmera e inteiro dentro do quadro durante todo o movimento da câmera (a conferência cobra).
- Nunca atravessa um objeto, nunca fica na frente do assunto.
- Sem texto pedido? O plano tem de contar a mesma coisa por tamanho, cor e ordem.

## Números e proporção
- Altura, comprimento e quantidade são **exatos**: a barra de 82 tem 82/47 da altura da de 47, medida do chão.
  Confira a conta no código, não no olho.
- Conte os objetos quando o plano diz um número ("1 em 10": cem figuras, dez acesas).

## Laço perfeito
- Todo movimento dá um número inteiro de voltas em exatamente `ctx['quadros']` quadros (`mbv.fase`). O quadro depois
  do último seria igual ao primeiro, e esse quadro repetido não é renderizado.
- Câmera parada, sem nada que só acontece uma vez.

## Orçamento de render
O Estúdio mede o quadro de teste e estima o clipe; se passar do teto, ele baixa as amostras. O que deixa um quadro
caro, do mais caro para o mais barato: vidro e líquido com refração, névoa volumétrica, muitos objetos que emitem
luz, profundidade de campo muito rasa, milhares de objetos sem instância. Um plano de fundo claro com materiais
foscos renderiza em poucos segundos por quadro; guarde o caro para o que é o ponto do plano.

## O que nunca fazer
- Fundo preto com um objeto flutuando (parece demonstração).
- Brilho forte em tudo, vinheta pesada, granulado visível.
- Texto pequeno, texto inclinado, texto que sai do quadro quando a câmera chega.
- Movimento que começa e para de uma vez (interpolação linear em coisa que deveria pesar).
- Personagem ou objeto orgânico modelado na mão: sai infantil. Prefira formas geométricas limpas.
