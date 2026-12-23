# Contrato da cena (motor Mecanismo desmontado)

Uma máquina (um cadeado, um motor, uma caixa de câmbio, uma cafeteira) aparece inteira sobre fundo escuro, se desmonta no
ar peça por peça, a câmera passa entre as peças em movimento e tudo se encaixa de volta.

A cena é **um arquivo, `cena.js`**, com o mesmo formato e o mesmo `kit` do motor Corte 3D. **Leia antes o
`CONTRATO-CORTE.md`** (na pasta do motor): as "Regras que não dobram", a câmera, a `etiqueta`, a `frase`, o `passo` e o
`kit.malha` valem aqui. O que muda: não há chão nem face cortada; **o eixo da máquina é o y** e ela se abre para cima e para
baixo. Trabalhe com a máquina medindo de 8 a 16 unidades (as medidas são de maquete, não metros).

```js
export async function criar({ kit, duracao }) {
  kit.estudio();
  const a = kit.engrenagem({ dentes: 14, mat: 'aco', x: -4 }), b = kit.engrenagem({ dentes: 42, raios: 5, mat: 'ouro' });
  kit.engata(a, b, 0);
  const abre = kit.explode([{ obj: b, para: [0, 5, 0] }, { obj: a, para: [0, 2, 0] }]);
  kit.camera([/* … */]);
  return { atualizar(t) { abre(kit.passo(t, 1, 4) * (1 - kit.passo(t, 8, 11))); kit.gira(a, t * 2); } };
}
```

## Faça funcionar antes de desmontar
- Monte a máquina inteira e acerte o movimento: quem move quem, em que sentido, em que relação. Roda solta girando sozinha
  derruba o vídeo para quem entende do assunto. Pesquise como a máquina funciona de verdade.
- `engata` já põe a distância, o sentido e a relação certos. Gire **só a primeira** do trem com `kit.gira`.
- **Com as peças separadas, o trem para**; volta a girar depois que elas se encaixam, antes do close.
- Cada peça sai pelo **eixo por onde foi montada**, na ordem em que uma pessoa desmontaria: parafuso, tampa, miolo. Nada
  atravessa nada: o que não passa pelo furo da tampa sai antes dela.

## A ordem do filme (em fração da duração)
1. **0 a 0,1:** a máquina inteira em três quartos, câmera já andando, e algo começando a se soltar. A pergunta na tela.
2. **0,1 a 0,45:** as peças saem em fila; segure a vista explodida inteira por cerca de 1 s, com 2 a 4 etiquetas.
3. **0,45 a 0,8:** o miolo se encaixa e trabalha, sem a tampa; a câmera chega perto e passa por cima, com peça em primeiro plano.
4. **0,8 a 1:** a câmera recua, a caixa se fecha e o último quadro é igual ao primeiro. Para emendar em laço, cada roda dá um
   número inteiro de voltas (ou para num ponto em que o desenho dela se repete).

## As peças deste motor

| Chamada | O que faz |
|---|---|
| `kit.estudio({ fundo: '#141923', luz: 1, desfoque: 0.6 })` | fundo escuro e luz de estúdio. Chame primeiro. `desfoque` borra o que está longe do ponto olhado; 0 desliga |
| `kit.engrenagem({ dentes, modulo: 0.2, altura, furo, raios, mat, x, y, z })` | diâmetro = dentes × módulo. `raios: 5` abre a roda; 0 é cheia. Devolve `{ grupo, raio, angulo }` |
| `kit.engata(a, b, lado)` | põe `b` engrenada em `a`, na direção `lado` (radianos; 0 = +x, π/2 = para o fundo). Mesmo módulo nas duas |
| `kit.noEixo(a, b)` | as duas no mesmo eixo, girando juntas |
| `kit.gira(a, angulo)` | gira `a` e tudo o que ela move |
| `kit.anel({ raio, furo, altura, mat })` | disco (sem `furo`), arruela, bucha, tubo |
| `kit.placa({ largura, fundo, altura, canto, furos: [[x, z, raio]], parede, mat })` | tampa ou base; com `parede`, moldura oca (o corpo da caixa) |
| `kit.eixo({ raio, altura, mat })`, `kit.parafuso({ raio, altura, mat })` | pino de `y` para cima; parafuso com a cabeça em `y` e a rosca para baixo |
| `kit.rolamento({ raio, furo, altura })` | esferas de verdade; `r.gira(angulo)` |
| `kit.mola({ raio, altura, voltas, fio })` | `m.comprime(0.5)` encurta à metade |
| `kit.espiral({ raio, voltas })` | mola chata; `e.respira(0.05)` |
| `kit.explode([{ obj, para: [dx, dy, dz], voltas }])` | a desmontagem, na ordem da lista. Devolve `f(k)`: 0 montada, 1 aberta. `obj` pode ser uma lista; `voltas` faz o parafuso girar ao sair |
| `kit.metal(nome)` | ouro, latao, aco, grafite, cobre, preto, rubi, ou uma cor para pintura. Vale em `mat` e em `kit.malha` |

Todas aceitam `x, y, z` e `em: grupo`. Peça que anda junto de outra vai `em` o grupo dela. Uma peça entra em um `explode` só. O
`explode` guarda o lugar de cada peça quando é criado: chame-o depois de posicionar tudo. **O que dá cara à máquina do
pedido você modela** com `THREE` (extrusão com furo e chanfro, torno, tubo); caixa lisa não serve.

## O que olhar nas fotos
- Montada: alguma peça atravessa outra ou flutua? Os dentes se encaixam no close?
- Aberta: cabe inteira no quadro em pé, com espaço entre as peças para contar uma a uma?
- A câmera passa por dentro de metal? Metal todo preto ou estourado de branco: mude o ângulo ou a `luz`.
- A etiqueta aponta a peça certa? Peça que se move pede `em: () => [x, peca.position.y, z]`.
- O último quadro é igual ao primeiro?
- Sem marca nem logotipo, e sem copiar um produto real que se reconheça.
