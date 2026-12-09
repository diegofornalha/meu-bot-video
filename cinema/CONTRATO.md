# Contrato da cena (Estúdio de cinema)

A cena de um plano é **um arquivo**, `cena.py`, na pasta da cena. O Estúdio o roda dentro do Blender, sem janela,
num arquivo vazio, com o tamanho, os quadros e o Cycles já preparados. Você só monta o plano.

```python
import mbv

def montar(ctx):
    ...   # objetos, materiais, luz, câmera, animação, acabamento, nesta ordem
```

`ctx` é um dicionário: `largura`, `altura` (pixels), `fps`, `quadros` (total), `duracao` (segundos), `semente`, `pasta`.

## Regras fixas
1. **Só `montar(ctx)`.** Nada roda ao importar o arquivo. Pode ter outras funções e constantes suas.
2. **O quadro é função do quadro.** Todo movimento é quadro-chave (ou gravado por `mbv.por_quadro`). Nada de física
   simulada, nada de `frame_change`, nada que dependa do relógio. O mesmo quadro sai sempre igual, em qualquer ordem:
   o render pode ser retomado do meio.
3. **Acaso só com semente:** `random.Random(ctx['semente'])`. Nunca `random.random()` solto.
4. **Duração exata.** O plano tem `ctx['quadros']` quadros, do 1 ao último. Não mexa em `frame_start`, `frame_end`,
   `fps` nem no tamanho do render. `mbv.q(ctx, segundos)` dá o quadro de um instante.
5. **Uma câmera, sempre:** `mbv.camera(...)`. Sem câmera o plano é recusado.
6. **Sem rede e sem arquivo de fora.** Nada de baixar modelo, textura ou fonte. Só o que está na pasta da cena.
   Não leia nem grave fora dela.
7. **Não mexa no render.** Motor, amostras, formato de saída e pasta são do Estúdio. Você não renderiza: quem
   fotografa é o `node foto.mjs`, e quem renderiza o clipe é o Estúdio, depois do OK da pessoa.
   A cor é sua: pode trocar `scene.view_settings.view_transform` (o Estúdio começa em AgX; `'Standard'` deixa a cor
   chapada igual ao hex) e usar `mbv.brilho`. O Estúdio não desfaz o que a cena decidir sobre cor.
8. **Texto é opcional e tem de caber.** Texto criado com `mbv.texto` entra na conferência "cabe inteiro no quadro,
   com folga". Se o pedido ou os gostos da pessoa dizem "sem texto", o plano não tem texto nenhum.
9. **Nada de marca nem pessoa real.** Sem logotipo, sem nome de produto de terceiros, sem rosto real.

## O que a biblioteca `mbv` dá (leia `base/mbv.py`)
`cor`, `material`, `caixa`, `esfera`, `cilindro`, `vazio`, `chao`, `fundo`, `luz`, `tres_luzes`, `camera`, `q`,
`chave`, `suavizar`, `linear`, `fase`, `por_quadro`, `texto`, `brilho`. O resto é o `bpy` do Blender, à vontade.

## Olhar antes de terminar
`node foto.mjs --folha 6` tira seis quadros rápidos e junta em `fotos/folha.jpg`; `node foto.mjs --t 1.5,3` tira
quadros em tamanho maior. As fotos são rascunho (metade do tamanho, poucas amostras): servem para ver
enquadramento, luz e movimento, não o acabamento. Linha `ERRO` ou `PROBLEMA` tem de sumir antes de terminar.
