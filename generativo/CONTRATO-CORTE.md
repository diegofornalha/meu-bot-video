# Contrato da cena (motor Corte 3D)

Um corte 3D abre uma coisa comum (uma rua, uma casa, uma máquina, um bicho) e mostra o que há dentro, camada por camada.
A cena é **um arquivo, `cena.js`**. O palco cuida da luz, da sombra, do render e do texto; o `kit` traz as peças.

```js
export async function criar({ kit, THREE, scene, duracao, aleatorio, largura, altura, sol, ceu }) {
  // monta tudo uma vez, com o kit e com three.js puro
  kit.camera([{ t: 0, de: [4, 3, 12], para: [0, 1, 0] }, { t: duracao, de: [6, -4, 40], para: [0, -7, 0] }]);
  return { atualizar(t) { /* põe a cena no instante t (segundos) */ } };
}
```

**Medidas em metros. y = 0 é o chão; a face cortada fica em z = 0 e olha para a câmera (z positivo).** O que está dentro
do solo ou da casa tem z negativo; cano e raiz que correm na face do corte ficam em z perto de 0,1.

## Regras que não dobram
1. `atualizar(t)` é função só de `t`: o palco pede instantes fora de ordem. Nada de `Date.now()`, `Math.random()`, nem de
   somar a cada chamada. Acaso só com `aleatorio(semente)`.
2. Não há rede, imagem de fora nem outra biblioteca. Complemento do three: `import … from 'three/addons/…'`.
3. Não chame `renderer.render`, não crie câmera nem outro renderer: a câmera é a do `kit.camera`.

## Como contar a história
- **Comece por uma pergunta** que se responde sem som ("O que há embaixo da rua?"), escrita na tela no primeiro segundo.
- **Abra em algo conhecido**, que dá a escala, e volte a ele no fim.
- **Cada parte nova faz alguma coisa:** água corre, bomba gira, gente anda. Fileira de peças paradas não conta nada.
- **Um detalhe pequeno viaja** de um plano ao outro, e o olho vai atrás dele.
- **Termine aberto**, com todas as camadas no mesmo quadro.
- Movimento contínuo (chega perto, desliza para a próxima camada, recua) lê melhor que corte seco. Escreva os pontos da
  câmera antes de detalhar as peças.
- Pouco texto: uma frase no começo, uma no fim e etiquetas de 1 a 4 palavras. O arranjo é ilustrativo: não afirme medida
  nem número sem fonte.

## O kit
Todas as peças aceitam `em: grupo` (padrão: a cena). `mat` é um nome de material ou uma cor (`'#c33'`).

| Chamada | O que faz |
|---|---|
| `kit.solo({ x: [-15, 15], fundo: -20, profundidade: 8, camadas: [{ ate: -2, mat: 'terra' }, …], vazios: [], topo: 'grama' })` | o chão cortado; camadas de cima para baixo (a última vai até `fundo`); `topo: null` tira a faixa de cima |
| vazio: `{ forma: 'retangulo'\|'arco', x, y, largura, altura, parede }` ou `{ forma: 'circulo', x, y, raio, parede }` | sala, túnel ou poço aberto na face. No retângulo e no arco, `x` é o meio e `y` é o piso; `fundura` diz quanto entra. Não deixe dois vazios se cruzarem |
| `kit.cano({ pontos: [[x, y, z], …], raio, mat, aberto: true, liquido: 'agua', cheio: 1, velocidade: 1 })` | cano ou túnel; `aberto` tira a fatia da frente e mostra o líquido correndo. Devolve `{ grupo, em(k) }`: `em(0 a 1)` é o ponto do caminho, para algo viajar por ele |
| `kit.casa({ x, z, largura, fundo, andares, comodos, fora, telhado, piso })` | casa ou prédio sem a parede da frente; `telhado: null` deixa laje. Devolve `{ salas, topo }`: `salas` tem o meio do piso de cada cômodo |
| `kit.bloco({ x: [a, b], y: [a, b], z: [a, b], mat })` | um bloco pelos limites (rua, calçada, móvel, laje) |
| `kit.pessoa({ x, y, z, camisa, calca, vira })` | `{ grupo, anda(fase), bracos }` |
| `kit.carro({ x, z, cor })` | virado para +x: `{ grupo, roda(metros) }` |
| `kit.arvore({ x, z, altura, raiz, semente })` | `raiz: 2` põe raízes de 2 m na face do corte |
| `kit.lampada({ x, y, z, forca, alcance })` | luz de sala ou túnel; no máximo 8 |
| `kit.corte(objeto, { eixo: 'z', de, ate, t: [a, b] })` | abre a peça com o tempo: some o que passa do valor, que anda de `de` a `ate` (`inverte: true` some com o outro lado; `volta: [c, d]` desfaz) |
| `kit.etiqueta({ t: [entra, sai], em: [x, y, z], texto, lado: 1 })` | nome com fio até o lugar; `em` pode ser função de t; `lado: -1` põe à esquerda |
| `kit.frase({ t: [entra, sai], texto, onde: 'alto' })` | frase grande, no alto ou `'baixo'` |
| `kit.passo(t, a, b)` | 0 antes de a, 1 depois de b, suave |
| `kit.material(nome, { cor, brilho, dupla })`, `kit.malha(geometria, material, grupo)` | para peça sua em three.js, com sombra |

Materiais: terra, argila, areia, areia-molhada, rocha, asfalto, concreto, grama, tijolo, azulejo, madeira, telha, metal,
cobre, vidro, agua. `cor` tinge qualquer um.

O kit é o começo, não o limite: **o objeto principal do pedido merece peças próprias**, modeladas com `THREE` (torno, extrusão,
tubo, cápsula) e com detalhe que se veja de perto. Caixa lisa fingindo ser máquina não serve. Corpo ou máquina cortada ao
meio: faça a casca como meia peça (torno ou esfera com `phiLength`), de espessura visível, e ponha os órgãos dentro.

## O que olhar nas fotos
- **O assunto está pequeno ou na sombra:** chegue a câmera e ponha uma `lampada`.
- **O buraco parece um desenho chapado:** desça a câmera até olhar para dentro dele e repita um detalhe (tijolos, lâmpadas).
- **A câmera entrou no objeto cortado** e apareceu o vazio da parede que falta: fique do lado de fora do corte.
- **Texto espelhado** em objeto visto por trás. Prefira `etiqueta`, que nunca espelha.
- **Terra vazia demais** num plano demorado: raízes, pedras, canos, bichos, mas só o que ajuda a história.
- **Quadro em pé:** o vão visível é estreito. No plano aberto, afaste a câmera até caber tudo, e ponha o assunto no meio.
