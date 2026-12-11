# Manual da colagem: história no mapa

O vídeo inteiro vive em UM mapa gravado em papel. Uma câmera voa entre lugares reais, e recortes de papel, tinta de
marcador, tinta amarela e letras de recorte caem nas palavras que a narração diz. Tudo é desenhado por código: sem
modelo de imagem, sem banco de imagens, sem fotos.

A cena é o arquivo `cena.py` (contrato em `CONTRATO.md`). O exemplo que funciona está em `exemplos/alasca/cena.py`
(16:9) e `exemplos/acre/cena.py` (9:16). Copie a estrutura, não a história.

## 1. O visual (não muda)

- **Paleta:** fundo `#EFEBE3`, tinta `#1D1C20`, folhas bege `#F1EDE4` e UM destaque, o amarelo `#EDBD2E`. Mais nada.
  Nunca fundo escuro. As cores já estão em `lib.py` (`BOARD`, `INK`, `BEIGE`, `YEL`, `CREAM`).
- **Mapa:** o mar tem linhas paralelas ao litoral e linhas onduladas; a terra, hachura; a região da história, hachura
  cruzada. Litoral grosso, fronteiras tracejadas, quadrícula pontilhada a cada 10 graus, rosa dos ventos, rótulos
  gravados em maiúsculas espaçadas (itálico para os mares). O `atlas.py` desenha tudo a partir do `MAPA`.
- **Fronteiras e nomes são os da época da história.** Só desenhe as fronteiras que já existiam (IMPÉRIO RUSSO,
  AMÉRICA DO NORTE BRITÂNICA). Na dúvida, sem fronteira: um mapa sem linha é melhor que um mapa com a linha errada.
- **O mapa é centrado na história**, não em Greenwich.
- **A região da história pinta de amarelo**, varrendo num sentido, na palavra que a nomeia (`pintura()`).
- **Animação de dois em dois quadros.** Toda peça treme de leve e chega com um tapa (cresce e assenta), nunca com
  fusão. O palco já faz isso.
- **Cartão de título** no canto de cima à esquerda em toda batida (`cartao()`): folha bege, etiqueta `FIG. 01`, uma
  ou duas linhas datilografadas e, quando cabe a piada, uma nota em letra de marcador.
- **Etiquetas amarelas** (tipo de máquina de escrever) para nomes de lugar e datas. **Notas em marcador** para as
  piadas. **Letras de recorte** (`resgate`) para o número da revelação e para a frase final. **Marca-texto amarelo**
  por baixo das palavras-chave.
- **Tinta:** setas, círculos em volta de cidades, xis nos lugares, arcos tracejados para distâncias. Traço de
  marcador, revelado ao longo do caminho.
- **Recortes:** figuras em tons de cinza viram recorte com retícula, borda branca de tesoura e sombra. Ficam presos a
  um lugar do mapa (`ll=`) com um deslocamento em px de tela, em tamanho constante. Peças que viajam seguem um
  caminho (`movel`).
- **Pessoas reais são figuras genéricas com uma etiqueta de nome**, nunca um retrato.
- **Proibido:** outras cores, fotos, retratos, marcas, personagens com direito autoral, legenda queimada com a fala
  inteira, fundo vazio além da borda do mapa, fato inventado, trecho em que nada se mexe.

## 2. A forma da história

1. **Gancho** na região da história (aproximado): ela pinta de amarelo e o ano cai em letras de recorte.
2. **Abre** o mapa até o outro lado da história, com um arco tracejado de distância e uma etiqueta.
3. **Causas**: setas com etiquetas datadas e um objeto para cada uma.
4. **O acontecimento**: a câmera chega perto da cidade, as peças caem e o número verdadeiro aparece em letras de
   recorte.
5. **A reação**: a batida da piada (recortes de jornal, uma nota em marcador).
6. **O próximo lugar**: um documento atravessa o mapa no verbo da frase.
7. **Consequências**: xis de tinta com etiquetas "LUGAR ANO".
8. **Desfecho**: abre de novo, a frase final em letras de recorte, a figura de quem perdeu e uma folha embaixo com a
   palavra do golpe. Os elementos das últimas batidas ficam até o fim.

Nem toda história tem as oito partes: use as que ela tem, nessa ordem. O vídeo termina 1,3 s depois da última palavra.

## 3. Como trabalhar

1. `node foto.mjs --palavras`: o quadro de cada palavra, por batida. Toda entrada é uma `deixa(batida, "palavra")`.
2. Escreva o `MAPA`. A janela vai **pelo menos 25 graus além** de qualquer enquadramento; confira o enquadramento
   mais aberto primeiro (ele precisa também da altura inteira do mapa).
3. Escreva `camera()`: um ponto por batida, parado enquanto as coisas caem; os movimentos acontecem nas viradas de
   batida. Um trajeto longo entre lugares distantes passa por um ponto do meio, mais afastado.
4. Escreva `pecas()` e `elementos()`, uma batida de cada vez, e **olhe**: `node foto.mjs --batida 3`.
5. `node foto.mjs --folha 12` para o vídeo inteiro. Corrija e olhe de novo.
6. `node foto.mjs --conferir` até não sobrar nenhuma linha `PROBLEMA`.

## 4. Enquadramento e ritmo

- O cartão de título é dono do canto de cima à esquerda (600 × ~300 px): enquadre para a ação ficar no centro e à
  direita (16:9) ou no meio e embaixo (9:16).
- Em zoom de cidade, 0,2 grau são só ~16 px: separe as peças com `dx`/`dy` em px, não com graus.
- Uma peça presa ao mapa aparece em dois lugares de tela se a câmera se move enquanto ela está viva: confira nas duas
  pontas. O que é para ler (etiqueta, nota, título) tem de estar inteiro no quadro quando aparece e 1,5 s depois.
- Dê `ate` a todo elemento, senão as etiquetas de uma batida se empilham na seguinte. Só os da última batida ficam.
- A cada 2,5 s algo novo tem de acontecer: uma peça, um traço, uma letra, ou a câmera andando.
- Zooms de referência (com `k=58`): região da história ~0,6; mapa aberto ~0,25 a 0,32; cidade ~1,15 a 1,35. Com
  `C(lon, lat, graus=40)` você diz quantos graus de longitude cabem na largura, o que independe do `k`.
- **9:16:** aproxime mais, empilhe as peças na vertical e deixe as etiquetas a 120 px das bordas laterais. O cartão de
  título já desce 120 px sozinho, e o terço de baixo (y de 1250 a 1700) é o lugar do número e da frase final. O quadro
  tem 1080 px de largura: uma linha do cartão de título cabe até ~14 letras; as letras de recorte, até ~9 por linha
  no tamanho 100.

## 5. Texto na tela

- Português do Brasil, com acentos. Curto: a tela mostra o lugar, a data, o número e a piada, não a fala inteira.
- No cartão de título, cada linha tem até ~16 letras (tamanho 68, folha de 560 px).
- Números na tela em algarismos, no formato brasileiro: `7.200.000`, `2 centavos`, `30 mar. 1867`.
- Cada data, número e lugar na tela é verdadeiro e está no roteiro. Na dúvida, não ponha.

## 6. Armadilhas do mapa

- O Natural Earth parte os polígonos no meridiano 180. O `atlas.py` já não desenha essa costura como litoral.
- Janela que atravessa o antimeridiano: `lon1` passa de 180 (ex.: `janela=(-20, 335, 2, 86)`). Os lugares continuam
  em longitude comum (-135.34): o atlas põe cada um do lado certo.
- O mapa inteiro fica em memória: até ~60 megapixels. Sem `k`, o atlas escolhe o maior que cabe (até 58 px por grau).
  Janela muito grande deixa o mapa menos nítido nos zooms de cidade: prefira a menor janela que serve à história.
- `lat_ref` é a latitude em que a escala leste-oeste fica certa: use a latitude do centro da história.
- Região em destaque: `dict(pais="Brazil")` aceita o nome em inglês do Natural Earth, o nome em português ou a sigla
  ISO de 3 letras; `caixa=(lon0, lat0, lon1, lat1)` fica só com os polígonos cujo centro cai na caixa (o Alasca dentro
  dos Estados Unidos). `dict(estado="Acre", pais="Brazil")` só existe para Brasil, EUA, Canadá, Rússia, Índia, China,
  Indonésia, Austrália e África do Sul. Região histórica ou bíblica (Louisiana de 1803, Canaã): desenhe com
  `dict(poligono=[(lon, lat), ...])`, 8 a 30 pontos, e diga na resposta que o contorno é aproximado.
- Mudou o `MAPA`? O mapa é desenhado de novo sozinho na próxima foto (demora mais).

## 7. Figuras

Prontas em `figuras.py` (use como `fg.<nome>()`): `rei("satisfeito" | "triste")`, `coroa()`, `saco_de_dinheiro(vazio)`,
`moeda(texto)`, `relogio(hora)`, `bandeira(arriada)`, `documento()`, `pena()`, `bateia()`, `torre_de_petroleo()`,
`peixe()`, `bau()`, `xicara()`, `tambor()`, `navio()`, `pessoa(...)`, `tenda()`, `espada()`, `estrela()`,
`montanha()`, `trem()`.

Figura que falta: desenhe na própria `cena.py` com o pintor `fg.Pic(w, h)`: `poly`, `ell` e `line` com um valor de
cinza (0 = preto, 1 = branco) ou um degradê (`fg.lin`, `fg.rad`), do fundo para a frente, e termine com
`g, m = p.done(); return g, m, {}`. Formas grandes e simples, 3 a 5 tons, contraste forte: a retícula come detalhe
fino. Olhe a peça numa foto antes de espalhar pelo vídeo.
