# Contrato da cena (motor Fachada que se abre)

Algo grande visto de fora (um prédio, um navio, um hospital, uma estação) abre a fachada em duas metades, como a maquete
de um arquiteto. A câmera passeia pelos andares numa tomada só e a fachada se fecha.

A cena é **um arquivo, `cena.js`**, com o mesmo formato, as mesmas medidas e o mesmo `kit` do motor Corte 3D. **Leia antes o
`CONTRATO-CORTE.md`** (está na pasta do motor, ao lado deste): as "Regras que não dobram" e a tabela do kit valem aqui por
inteiro. Este arquivo só diz o que é próprio deste motor.

```js
export async function criar({ kit, THREE, duracao }) {
  kit.ceu(); kit.cidade();
  const predio = kit.torre({ largura: 16, fundo: 9, andares: [{ altura: 5 }, { altura: 3.6, parede: '#cfe0e4' }] });
  const [saguao, quarto] = predio.andares;
  kit.movel('sofa', { x: -4, y: saguao.y, z: -4 });
  kit.camera([/* … */]);
  return { atualizar(t) { predio.abre(kit.passo(t, 3, 7) * (1 - kit.passo(t, 20, 23))); } };
}
```

## A ordem do filme (em fração da duração)
1. **0 a 0,14:** vista aérea de três quartos, com a câmera **já andando** no primeiro quadro e o assunto enchendo a tela. Sem
   cartela de título: a pergunta entra por cima da imagem.
2. **0,14 a 0,40:** a câmera vem para a frente enquanto a fachada se abre. Aberta, **segure o corte inteiro por 1 a 2 s**: é
   a hora em que a pessoa vê que há um mundo lá dentro.
3. **0,40 a 0,85:** a câmera entra em cada andar, de cima para baixo ou de baixo para cima, sem corte seco, parando um
   pouco em cada um. Algo novo a cada 2 s. Deixe para o fim o andar mais diferente: o quente e bonito em cima, o de
   máquinas e canos embaixo.
4. **0,85 a 1:** a câmera recua, a fachada fecha e o último quadro é quase igual ao primeiro: o vídeo emenda em laço.

## As peças deste motor (além das do Corte 3D)

| Chamada | O que faz |
|---|---|
| `kit.torre({ x, base: 0, largura: 14, fundo: 9, andares: [{ altura, parede, piso, luz }], fachada: 'varandas'\|'vidro', cor, vidro })` | o prédio, com a frente em z = 0. Andares de baixo para cima; `base` negativa faz subsolo. Devolve `{ andares, topo, metades, abre(k), grupo }` |
| `torre.andares[i]` | `{ y, altura, x: [a, b], z: [a, b], centro }`: `y` é o piso, onde os móveis se apoiam |
| `torre.abre(k)` | 0 fechada, 1 aberta. Chame em `atualizar` |
| `kit.movel(tipo, { x, y, z, vira, cor, escala })` | mesa, cadeira, sofa, cama, escrivaninha, balcao, estante, espreguicadeira, planta, mesaRedonda, maquina. `vira: 0` olha para a câmera |
| `kit.ceu({ alto, baixo, nevoa })` | céu com nuvens e distância |
| `kit.mar({ y, ondas, cor })` | mar com ondas e espuma |
| `kit.cidade({ x, z, livre: [-14, 14], quantos, altura })` | prédios ao longe; `livre` é a faixa vazia em volta do assunto |

- **Subsolo:** use `kit.solo` com um vazio do tamanho dele (`fundura` um pouco maior que a do prédio) e uma praça na frente
  (`kit.bloco`) que recua com `kit.corte(praca, { eixo: 'z', de, ate: 0, t, volta })`. A cena de exemplo faz isso.
- **Navio, avião, submarino:** faça o casco com `THREE` e ponha a torre dentro do vão. O casco também precisa se dividir em
  duas metades: some às `metades` da torre (`torre.metades[0].add(…)` é a da esquerda, `[1]` a da direita).
- **Capriche em poucos ambientes:** três ou quatro andares bem mobiliados, com gente fazendo algo, valem mais que dez vazios.
  Cada andar tem a cor e a luz dele.

## O que olhar nas fotos
- O assunto se reconhece no primeiro quadro? A frase cobre o que importa? (Chão vazio na frente: `onde: 'baixo'`.)
- Em cada andar, o que a etiqueta nomeia está no quadro, e perto do meio? Em pé, só uns 8 m de largura cabem de cada vez.
- A câmera atravessa laje ou parede? Entre um andar e outro, ela fica em z maior que 9.
- Móvel flutuando ou enterrado: o `y` é o do andar. Peça que some ou aparece de repente.
- No fim, tudo voltou: fachada fechada, praça no lugar.
- O arranjo é inventado: não copie um prédio ou navio real que se reconheça, nem ponha marca.
