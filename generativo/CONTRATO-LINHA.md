# Contrato da cena do motor Linha do tempo

O filme tem uma forma só, e o palco (`base/palco-linha.js`) faz tudo: chega-se ao país pelo mapa de satélite, entre nuvens; a
bandeira se abre dentro do contorno dele; recortes de papel saltam do mapa; a cena vira uma foto em preto e branco colada num
papel, com uma frase escrita à mão; o papel desce até a linha dos anos. A cena só diz **com o quê**. Não escreva HTML nem outro
renderizador.

```js
export async function criar({ largura, altura, duracao, fps }) {
  return { pais, chegada, bandeira, recortes, foto, anos, fonte, cor, papel, tempos };
}
```

| campo | o que é |
|---|---|
| `pais` | o nome em português, igual a `base/mapa/paises.txt` |
| `chegada` | `{ de: [lon, lat], emoji }`: de onde se chega. Sem `emoji`, é um avião desenhado (`'🚢'` para quem vem pelo mar). Oeste e sul são negativos |
| `bandeira(g, l, a)` | pinta a bandeira inteira num canvas de `l` × `a` (3:2), com `fillRect`, `arc`, `Path2D`. O palco ondula, recorta no país e usa a mesma no papel. Bandeira com brasão: um brasão simples, no lugar e no tamanho certos |
| `recortes` | de 1 a 5, na ordem em que saltam: `{ emoji }`, ou `{ imagem: 'arquivo.png' }` da pasta da cena, ou `{ desenho(g) }` (desenhe em torno de 0,0, dentro de -220 a 220). Mais `x`, `y` (0 a 1, o meio do recorte), `tamanho` (padrão 420; use de 300 a 520), `giro` em graus, `de` (o segundo em que salta; o palco escolhe se faltar) |
| `foto` | `{ legenda, nota }`: a frase à mão embaixo da foto (até uns 24 caracteres: a pergunta do vídeo) e o nome ao lado da bandeirinha (até 14) |
| `anos` | de 2 a 8, na ordem da história: `{ ano, texto }`. O texto tem até umas 5 palavras |
| `fonte` | de onde vieram as datas, com nome |
| `cor`, `papel` | a cor da linha e a do papel, em `#rrggbb` (opcionais) |
| `tempos` | `{ bandeira, recortes, foto, linha }` em segundos, para mudar o ritmo (opcional; o padrão divide a duração: 11%, 25%, 46% e 62%) |

## O que faz este estilo funcionar
- Uma pergunta só. A `foto.legenda` pergunta, os `anos` respondem.
- Os recortes são coisas concretas daquele país e daquela pergunta (um navio, um produto, um prédio, um bicho), não símbolos
  vagos. Prefira `desenho` quando o emoji não disser a coisa certa. Ícone com bandeira de outro país confunde.
- Espalhe os recortes em volta do meio, sem um tapar o outro nem cobrir a bandeira toda. No vertical, entre `y` 0.25 e 0.75.
- Conte uns 0,8 s por ano na linha, no mínimo. Com 12 s cabem 4 anos; com 25 s, 8.
- País comprido ou muito pequeno: a bandeira aparece menor. Deixe os recortes do lado, sobre o mapa.

## Fatos
Nenhuma data inventada. Cada ano é conferido em mais de um lugar; se as fontes discordam, escolha outro acontecimento. Imagem de
pessoa real não entra.
