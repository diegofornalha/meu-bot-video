# Contrato da cena (motor Cidade de blocos)

Um desenho 3D com bonecos e bichos de blocos, no jeito dos vídeos "nesta cidade…": uma regra impossível dita como se fosse
normal, planos rápidos com corte seco, uma palavra por vez na tela e um final que ninguém espera.

A cena é **um arquivo, `cena.js`**, que exporta `criar(ctx)` e devolve `{ atualizar(t) }`:

```js
export async function criar({ kit, THREE, scene, duracao }) {
  kit.clima('dia');
  const rua = kit.lugar(); kit.bairro({ em: rua });
  const ana = kit.boneco({ camisa: '#e5485d', cabelo: 'longo', em: rua }), leao = kit.bicho('leao', { x: 2, em: rua });
  kit.legenda([{ t: [0, 2.6], texto: 'Nesta cidade, o ônibus é um leão.' }]);
  kit.planos([
    { t: 0, mostra: [rua], camera: [{ de: [0, 2, 9], para: [0, 1.2, 0] }, { de: [0, 1.6, 6], para: [0, 1.2, 0] }],
      faz: (u, s) => { ana.pose('acena', 1, s * 5); leao.anda(s * 6); } },
  ]);
  return { atualizar(t) {} };
}
```

## Regras que não dobram
- **Tudo sai do tempo.** Cada `faz` calcula a posição a partir de `u` (0 a 1 no plano) ou `s` (segundos desde o corte); nada de
  somar quadro a quadro, `Math.random`, `Date`, relógio ou rede. O instante 3,2 s sai igual sozinho ou no filme.
- **Cada plano arruma tudo o que mostra.** Quem anda, some ou muda de cara num plano precisa ser posto no lugar em todo plano
  que o mostra.
- Tudo é criado em `criar`; em `faz` só se move. Medidas em metros, chão em y = 0, bonecos e bichos nascem olhando para **+z**
  (`vira` em radianos). Um boneco tem 1,8 m.
- Personagens e lugares são inventados. Sem pessoa real, sem personagem, marca ou jogo que se reconheça.

## A história, antes do código
1. **A regra** (até 3 s): "Nesta cidade, …". Uma só, impossível e fácil de ver.
2. **A regra acontecendo**, num caso pequeno: alguém faz, algo muda. A mudança é vista, não contada.
3. **Cresce**: um caso maior, um lado inesperado (dá dinheiro, dá trabalho, o vizinho exagerou).
4. **A virada**: a última imagem é a mais exagerada e fecha a regra. Sem moral e sem explicação.

- De 2 a 2,5 palavras por segundo: o vídeo não tem som, e a pessoa lê. Frases de até 9 palavras.
- **O substantivo e a imagem chegam juntos**: o bicho aparece quando a palavra dele aparece.
- Um plano a cada 1,2 a 3 s; plano com muita coisa pede 2 s ou mais. Troque o tamanho a cada corte (rua inteira, corpo, rosto).

## Planos e textos

| Chamada | O que faz |
|---|---|
| `kit.lugar()` | um cenário: só aparece nos planos que o citam em `mostra`. Ponha tudo com `em: lugar` |
| `kit.planos([{ t, mostra: [lugares], camera: [{ de, para, lente }, …], faz(u, s, t) }])` | os planos, em ordem; cada um vai até o seguinte. Dois pontos de câmera dão um movimento leve; um ponto, câmera parada. `lente` é o ângulo vertical (padrão 35) |
| `kit.legenda([{ t: [de, ate], texto, cor }], { cor, tamanho })` | a história, uma palavra por vez. Fica a 72% da altura no vídeo em pé (84% nos outros): deixe essa faixa sem rosto |
| `kit.contador({ t: [entra, sai], de, para, antes: 'R$ ', depois: ' dias' })` | número que corre no alto da tela |

## Peças (todas aceitam `x, y, z, vira, escala, em`)

| Chamada | O que faz |
|---|---|
| `kit.clima('dia')` | céu e luz: dia, tarde ou noite, um para o vídeo todo. Chame primeiro |
| `kit.bairro({ comprimento, semente })` | rua pronta ao longo de z, com casas, árvores, postes, morros. A rua tem x de -3 a 3, calçada até 4,6. Só aceita `em` |
| `kit.gramado({ rio: [z0, z1] })` | chão de grama, com rio se pedir. Só aceita `em` |
| `kit.casinha({ cor, corTelhado, andares, garagem })` | porta em +z, a frente a 2,5 m do centro. `c.abreGaragem(k)`; o portão fica em x = 4,4 |
| `kit.arvorezinha({ tipo, altura })`, `kit.nuvem({ tamanho })` | tipo: redonda, pinheiro, quadrada |
| `kit.boneco({ camisa, calca, pele, cabelo, corCabelo, oculos, saia, altura })` | cabelo: curto, longo, coque, topete, crespo, careca, bone. Criança: `altura: 1.2` |
| `b.pose(nome, k, fase)` | parado, anda, corre, acena, aponta, comemora, arremessa, ombros, senta, barra. `k` é a força (0 a 1; em arremessa, o andamento, e o objeto sai em 0,7); `fase` cresce com o tempo (`s * 8`). `{ soma: true }` no fim junta com a pose anterior |
| `b.cara(nome)`, `b.fala(true)`, `b.segura(objeto)` | caras: feliz, sorrisao, fala, surpreso, bravo, triste, desconfiado, dormindo. `b.cabeca.rotation.y` vira o rosto |
| `kit.bicho(tipo, { cor })` | raposa, cachorro, gato, leao, vaca, porco, coelho, urso, elefante, girafa, pinguim, galinha, sapo, gorila. `b.anda(fase, forca)`, `b.pula(k, altura)`, `b.olha(lado, cima)` |
| `kit.coisa(tipo)` | maca, banana, cenoura, bife, hamburguer, moeda, presente, meia, bola. São pequenas: use `escala` 1,5 a 3 quando for o assunto |
| `kit.placa({ texto, cor, largura })` | placa de rua com texto curto |
| `kit.caixa({ tamanho: [w, h, d], cor, canto, brilho })` | o tijolo de tudo, com o centro em `x, y, z`. É com ela que se faz o que falta aqui |

## Ações

| Chamada | O que faz |
|---|---|
| `kit.voa(obj, { de, para, altura, voltas })` | devolve `f(k)`: o arremesso em arco |
| `kit.surge(obj, k, escala)` | aparece com um salto; em 0, some |
| `kit.puf({ x, y, z, tamanho })` | devolve `f(k)`: fumaça que esconde a troca. Chame-a com 0 nos outros planos |
| `kit.jorro({ x, y, z, quantas, tipo: 'moeda', alcance })` | devolve `f(s)`: moedas saltando de um ponto |
| `kit.passo(t, a, b)` | 0 antes de `a`, 1 depois de `b`, suave |

`b.grupo.position` move o boneco ou o bicho: ande na direção em que ele olha, com as pernas no ritmo (fase ≈ metros × 3).
**O objeto da história que não está na tabela você faz** com `kit.caixa` num `THREE.Group`, no mesmo jeito de brinquedo. Uma
multidão vai até uns 45 bichos.

## O que olhar nas fotos
- Dá para entender o plano em um segundo? Quem é o assunto está grande e inteiro, sem a beira do quadro cortando.
- O rosto aparece virado para a câmera? A legenda cobre rosto ou o que importa?
- No vídeo em pé cabe pouco na largura: dois personagens lado a lado pedem a câmera a uns 8 m, com lente 38.
- A comida ou o objeto se reconhece no tamanho em que aparece?
- Alguém afunda no chão, flutua, atravessa parede ou anda de lado?
- Ficou no quadro algo de um plano anterior (fumaça, moeda, bicho)?
- A última imagem é a mais forte do vídeo?
