# Contrato da cena de colagem

A cena é um arquivo `cena.py` na pasta da cena. Ao lado dele já estão `timing.json` (o tempo de cada palavra da
narração; não mexa), `roteiro.json` (o roteiro aprovado) e `foto.mjs` (para olhar). Você só escreve a `cena.py`.

```python
from palco import *          # deixa, INICIO, DUR, E, C, cartao, peca, fg, W, H, FPS, INK, YEL, CREAM, text_w ...

MAPA = dict(
    janela=(lon0, lon1, lat0, lat1),      # graus; lon1 pode passar de 180 (antimeridiano); largura até 360
    lat_ref=55,                           # opcional: latitude em que a escala leste-oeste fica certa
    k=58,                                 # opcional: px por grau de latitude (sem ele, o maior que cabe, até 58)
    regioes={"alasca": [dict(pais="United States of America", caixa=(170, 50, -129.6, 72))]},
    fronteiras=[dict(caixa=(-170, 24, -60, 86))],   # ou dict(linha=[(lon, lat), ...]) ou "todas"; vazio = nenhuma
    cidades={"sitka": (-135.34, 57.05)},            # um ponto no mapa para cada uma
    rotulos=[("OCEANO  PACÍFICO", -165, 38, "italic", 130, 24)],   # texto, lon, lat, fonte, tamanho, espaço
    rosa=(168, 24, 170),                  # rosa dos ventos: lon, lat, raio em px; ou None
)

def pecas():       # os recortes, feitos uma vez: nome → peca(figura, escala, reticula=True, tom=None, semente=1)
    return {"czar": peca(fg.rei("satisfeito"), 0.34)}

def camera():      # [(quadro, C(lon, lat, zoom))] em ordem; entre dois pontos a câmera desliza
    return [(0, C(-157, 61.5, 0.62)), (INICIO[1] + 40, C(128, 48, 0.25)), (DUR, C(128, 48, 0.26))]

def pintura():     # opcional: a região pinta de amarelo na palavra que a nomeia
    return [dict(regiao="alasca", em=deixa(0, "alasca", -4), dur=16, sentido="sul-norte")]

def elementos():   # tudo o que aparece, batida por batida
    return [E("etiqueta", deixa(1, "russia", 10), ll=(30.32, 59.94), dx=40, dy=48, texto="SÃO PETERSBURGO", ate=INICIO[3])]
```

## Tempo
- `FPS` = 30. `DUR` = quadros do vídeo. `INICIO[b]` = quadro em que a batida `b` começa (a contar de 0; 6 quadros
  antes da primeira palavra dela). `BATIDAS[b]["texto"]` = a frase.
- `deixa(b, "palavra", desloc=0, n=0)` = o quadro em que a palavra é dita na batida `b`, mais `desloc` quadros.
  Acento e maiúscula não contam e basta o começo da palavra (`"russia"` acha "Rússia,"). Palavra repetida na batida:
  `n=1` é a segunda. Palavra que não está na batida é erro: veja `node foto.mjs --palavras`.
- Uma coisa costuma entrar 2 a 6 quadros ANTES da palavra (`desloc=-4`), para estar na tela quando ela soa.

## Câmera
- `C(lon, lat, z)`: centro e zoom (1 = o mapa em tamanho natural). Ou `C(lon, lat, graus=40)`: quantos graus de
  longitude cabem na largura do quadro.
- O mapa nunca pode acabar dentro do quadro: a conferência reprova.

## Elementos: `E(tipo, em, ...)`
Todo elemento aparece no quadro `em` e some no quadro `ate` (sem `ate`, fica até o fim: só na última batida).
O lugar é `ll=(lon, lat)` com `dx`, `dy` em px de tela (preso ao mapa, anda com a câmera) ou `x`, `y` em px de tela
(preso ao quadro). `ang` gira em graus. O quadro tem `W` × `H` px.

| tipo | o que é | campos |
|---|---|---|
| `peca` | um recorte de `pecas()` | `nome`; `escala`, `tapa=False` para entrar sem o tapa |
| `movel` | um recorte que viaja no mapa | `nome`, `caminho=[(lon, lat), ...]`, `fim` (quadro em que chega) |
| `etiqueta` | tira amarela em tipo de máquina | `texto` (MAIÚSCULAS), `tam=24` |
| `titulo` | linha datilografada | `texto`, `tam`; `fonte="serif"｜"serifb"｜"italic"｜"elite"｜"anton"`, `cps` (letras por quadro), `alinha="mt"` centra em x |
| `nota` | letra de marcador (a piada) | `texto` (`\n` quebra a linha), `tam` |
| `resgate` | letras de recorte, uma a cada `cada` quadros | `texto`, `tam`; `cada=3`, `semente`; o lugar é o CENTRO |
| `folha` | folha de papel por baixo de um texto | `w`, `h`; `cor="bege"｜"papel"｜"jornal"`, `semente`; o lugar é o centro |
| `recorte` | recorte de jornal | `titulo`, `linha`, `corpo`; `w=400`, `escala` |
| `bloco` | bloco de tinta amarela | `w`, `h`; `forma="rect"｜"disc"` |
| `tinta` | traço de marcador | um de: `caminho=[(lon, lat), ...]` (com `seta=True`, `tracejado=True`), `circulo=(lon, lat)` com `r=(rx, ry)`, `xis=(lon, lat)` com `r`, `pts=[(x, y), ...]` em px de tela; `w=5` (espessura), `dur=12` (quadros para desenhar), `cor=YEL` e `estilo="marca-texto"` para o marca-texto |

O lugar de `titulo`, `nota` e `etiqueta`: em `titulo` e `nota` é o canto de cima à esquerda do texto; na `etiqueta`,
o centro. `mudo=True` tira o efeito sonoro do elemento.

`cartao(b, [(texto, quadro), ...], ate, nota=(texto, quadro))` devolve os elementos do cartão de título da batida
`b` (folha, etiqueta `FIG.` e as linhas): some com `els += cartao(...)`.

Os efeitos sonoros saem sozinhos dos elementos (tapa, marcador, datilografia, rabisco, deslize).

## Regras
- Só a `cena.py` desta pasta. Sem rede, sem ler arquivo de fora, sem `subprocess`, sem números aleatórios sem
  semente (o mesmo vídeo tem de sair a cada render).
- Só as cores da paleta. Todo texto em português do Brasil.
- Nada de fato, data, número ou lugar que não esteja no roteiro.
- `node foto.mjs --conferir` sem nenhuma linha `PROBLEMA` antes de terminar.
