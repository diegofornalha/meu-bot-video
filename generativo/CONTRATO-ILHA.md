# Contrato da cena do motor Mapa em quadrinhos

Uma história curta e engraçada sobre um lugar, em desenho: o lugar no meio do mar, uma pergunta, números que rolam, bonecos que
conversam numa sala e uma virada no fim. O palco (`base/palco-ilha.js`) desenha tudo; a cena só **descreve**. Não escreva HTML
nem outro renderizador.

```js
export async function criar({ largura, altura, duracao, fps }) {
  return { lugar, pais, costa, alfinetes, bandeira, mastro, terra, elenco, cenas, legendas };
}
```

## O lugar
- `lugar`: o nome escrito embaixo do desenho.
- O contorno: `pais: 'Paraguai'` usa o contorno de verdade (nomes em `base/mapa/paises.txt`); `costa: [[x, y], …]` (6 pontos ou
  mais, em qualquer escala, y para baixo) desenha outro; sem os dois, sai uma ilha inventada.
- `alfinetes: [[x, y], …]`, `mastro: [x, y]`: em volta de 0,0, com x de -175 a 175 e y de -125 a 125, dentro da terra.
- `bandeira(g, l, a)`: pinta a bandeira (opcional). `terra`: a cor do chão, em `#rrggbb`.

## O elenco
De 1 a 5 bonecos: `{ roupa, pele, cabelo, gravata, chapeu, corChapeu, bigode }`. `chapeu`: `quepe`, `capacete`, `palha`,
`coroa`, `cartola` ou `nenhum`. As cenas chamam cada um pelo número (o primeiro é 0). Faça-os diferentes à primeira vista.

## As cenas
Cada uma tem `de` (segundos; a primeira é 0) e vai até a próxima começar.

| tipo | o que mostra | campos |
|---|---|---|
| `mapa` | o lugar no mar | `mar: 'claro'` ou `'escuro'`, `zoom: [de, ate]` (perto de 1), `enxame: { emoji, quantos }` (barcos em volta), `pergunta` (`'?'` ou até 3 palavras), `estouros: [[x, y]]`, `passa: '✈️'` (cruza o quadro), `alvo: true`, `seta: true`, `titulo` (uma data) |
| `numeros` | um painel com números que sobem | `linhas: [{ valor, texto, emoji, em }]`, de 1 a 4; `em` = segundos depois do começo da cena |
| `sala` | os bonecos à mesa; um fala | `quem`, `fala`, `presentes: [0, 2]` (o padrão são todos) |
| `quadro` | um boneco sozinho no fundo claro, com um objeto | `quem`, `objeto: '📕'`, `joga: true` (joga o objeto fora), `fala`, `cor` |
| `fora` | o boneco sai pela janela | `quem`, `fala` |

## Legendas
`[de, ate, 'frase']`: sai uma palavra por vez, em amarelo. Até 3 palavras por segundo. Nas cenas com `fala` quem fala é o balão,
então a legenda não aparece: não repita.

## O que faz este estilo funcionar
- Comece com o lugar e a pergunta estranha nos primeiros 3 segundos.
- Troque de cena a cada 1,2 a 3 segundos. Uma fala por cena, com até 8 palavras; 1,5 s no mínimo.
- Os números contam a piada sozinhos: 40 barcos, 12 mapas, 0 moradores.
- A sala é pergunta e resposta: o chefe pergunta, alguém responde a verdade incômoda. Tire de `presentes` quem já saiu.
- Termine na virada, sem explicar a piada. O alvo da piada é a situação ou quem manda, nunca um povo.

## Fatos
Em história real, número e acontecimento têm fonte, dita na resposta (`resumo`); a conversa é encenada e não atribui a uma
pessoa real frase que ela não disse. Em guerra e tragédia, nada de rir das vítimas.
