# Contrato da cena do motor Palavras e cartões

As palavras de quem fala entram grandes, uma a uma, com desfoque; as que importam vêm numa letra de livro, com cor. Embaixo (ou
ao lado, no horizontal), um cartão ilustra cada frase. O fundo é escuro, pontilhado, com um clarão que muda de cor a cada fala.
O palco (`base/palco-palavras.js`) escolhe o tamanho e a quebra das linhas. A cena diz **as falas e os cartões**. Não escreva
HTML nem outro renderizador.

```js
export async function criar({ largura, altura, duracao, fps }) {
  return { falas: [{ de, texto, cor, cartao, ate, tempos }], cores };
}
```

| campo | o que é |
|---|---|
| `falas[].de` | o segundo em que a fala começa. A primeira começa até 0,6 s; cada uma dura pelo menos 0,8 s |
| `falas[].texto` | a frase. `*palavra*` destaca; `\|` troca o título: o que vem depois entra no lugar do que estava. Até 9 palavras por título, e 3 a 6 é o melhor |
| `falas[].cor` | `coral`, `sol`, `azul`, `verde`, `lilas`, `rosa` ou `#rrggbb`: a cor do destaque, do clarão e do cartão. Sem ela, segue essa ordem |
| `falas[].cartao` | `{ tipo, … }` da tabela abaixo, ou uma função `(d, t, dura)`. **Sem o campo**, o cartão anterior continua; `null` deixa sem cartão |
| `falas[].ate` | opcional: o segundo em que a voz termina esta fala; as palavras se repartem até ali |
| `falas[].tempos` | opcional: o segundo de cada palavra, na ordem, para casar com uma gravação |
| `cores` | por cima do padrão, em `#rrggbb`: `fundo`, `ponto`, `cartao`, `linha`, `campo`, `branco`, `cinza` e as seis de cima |

## Os cartões

| `tipo` | o que mostra | campos |
|---|---|---|
| `conversa` | mensagens que chegam; as suas são digitadas | `nome`, `mensagens: [{ texto, eu }]` (1 a 4) |
| `passos` | uma lista que se cumpre | `itens: [{ icone, texto }]` (2 a 4) |
| `colunas` | dois lados: o que é bom e o que não é | `esquerda` e `direita`: `{ titulo, itens }` (1 a 4 cada) |
| `codigo` | um editor em que o texto é digitado | `titulo`, `linhas` (1 a 9) |
| `grade` | quadradinhos que se enchem: dias, lugares, pessoas | `total` (2 a 40), `cheios`, `titulo`, `icone` |
| `progresso` | uma barra que chega ao fim | `titulo`, `icone`, `pronto` (o texto do fim) |
| `numero` | um número grande que conta até o valor | `valor`, `texto`, `antes`, `depois`, `casas` |
| `icones` | figuras riscadas uma a uma: o que fica de fora | `itens: [{ icone, texto }]` (1 a 3), `risca: false` para não riscar |
| `botao` | um botão que alguém aperta | `titulo`, `botao`, `icone`, `texto`, `depois` (o texto do botão apertado) |
| `grafico` | barras que sobem; a última tem cor | `barras: [{ texto, valor, mostra }]` (2 a 6), `titulo` |
| `aviso` | um aviso que chega no celular | `titulo`, `texto`, `icone`, `hora`; ou `avisos: [ … ]` (até 3) |

Ícones: `livro`, `relogio`, `alvo`, `camera`, `celular`, `dinheiro`, `casa`, `pessoa`, `coracao`, `estrela`, `xicara`, `onibus`,
`lua`, `tela`, `planta`, `sino`.

## Um cartão só seu
Quando nenhum serve, escreva uma função: `cartao: (d, t, dura) => { … }`. O espaço é de **900 × 640**, com (0, 0) no canto de cima
à esquerda; `t` são os segundos desde que o cartão entrou e `dura`, quanto ele fica. Tudo é função de `t`.

| ferramenta | o que faz |
|---|---|
| `d.painel(x, y, largura, altura, canto)` | o cartão de fundo; sem nada, ocupa o espaço todo |
| `d.txt(texto, x, y, { px, cor, peso, al, larg })` | texto; `larg` encolhe para caber, `al`: `left`, `center` ou `right` |
| `d.linhas(texto, largura, px)` | reparte um texto em linhas |
| `d.ret(x, y, largura, altura, canto, cor)`, `d.disco(x, y, raio, cor)`, `d.risco(pontos, espessura, cor)` | formas |
| `d.icone(nome, x, y, tamanho, cor)`, `d.visto(x, y, raio, cor, u)`, `d.cursor(x, y, aperta)`, `d.clarao(x, y, raio, cor, forca)` | ícone, visto, seta do mouse e luz |
| `d.em({ x, y, escala, giro, some }, () => { … })` | desenha com a origem em outro lugar |
| `d.sai(u)`, `d.macio(u)`, `d.salta(u)` | jeitos de ir de 0 a 1: chega freando, suave, passa do ponto |
| `d.mistura(a, b, u)`, `d.limita(u)`, `d.sorte(i)`, `d.cor(a, b, u)` | meio-termo, corte entre 0 e 1, número fixo e mistura de cores |
| `d.c` | o canvas, para o resto |

## O que faz este estilo funcionar
- O texto vem primeiro. Frases de quem conversa, com verbo, sem enfeite. Leia em voz alta: se tropeçar, encurte.
- Destaque uma ou duas palavras por frase: as que a pessoa lembraria. Destacar tudo é não destacar nada.
- O cartão **mostra** o que a frase diz; não repete a frase.
- Um cartão por ideia, de 2,5 a 4 segundos. Não repita o mesmo tipo duas vezes seguidas.
- Palavra solta no começo do título ("e", "que") fica feia sozinha na linha: junte com a de antes ou corte.
- A última fala diz o que fazer, e o cartão `botao` ajuda.
- De 12 a 40 segundos.

## Fatos
Número, preço, prazo e nome vêm do pedido. Gráfico, conversa e aviso com dado inventado, só se o pedido for de um exemplo.
