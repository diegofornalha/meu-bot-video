# Dominó

**O plano:** uma fila curva de peças que cai em cadeia, vista de baixo e de lado, até uma última peça maior e de
outra cor, que é o ponto do plano (a consequência, o que estava em jogo).

**Estrutura:** primeiros quadros com a fila parada · a queda percorre a fila em ritmo constante · a última peça
pequena bate na grande a cerca de 1,2 s do fim · a grande balança e tomba no último segundo.

**Como construir**
- A queda é por conta, não por física: cada peça gira em volta do próprio pé (um `mbv.vazio` no chão, virado para o
  rumo da fila), começando no instante dela. Peça `i` de `n` começa em `inicio + (fim - inicio) * i / n`.
- As pequenas param apoiadas na seguinte (cerca de 68°); a grande deita no chão (88°) e quica.
- De 25 a 45 peças numa curva suave em S. Espaço entre elas perto de metade da altura.
- Câmera baixa, acompanhando a frente da queda, e termina de frente para a peça grande, com ela inteira no quadro
  depois de deitada.
- Texto (uma palavra na peça grande) só se a pessoa pediu; sem texto, a cor e o tamanho dizem que ela é a que importa.

**Armadilhas:** peça atravessando a seguinte (ângulo final grande demais para o espaço); a grande saindo do quadro
ao deitar; ritmo que acelera ou trava no meio; câmera que chega antes da queda.
