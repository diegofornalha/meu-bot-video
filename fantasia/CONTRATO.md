# Contrato da cena (Estúdio de fantasia)

A cena é **um arquivo**, `cena.py`, na pasta da cena. O Estúdio o roda dentro do Blender, sem janela, num arquivo
vazio, com o tamanho, os quadros e o EEVEE já preparados. Você só monta a cena.

```python
import mbv, pecas, planos, cenario, efeitos
from boneco import boneco

def montar(ctx):
    ...   # cenário, elenco, luz, atuação, efeitos, planos, acabamento, nesta ordem
```

`ctx` é um dicionário: `largura`, `altura` (pixels), `fps`, `quadros` (total), `duracao` (segundos), `semente`, `pasta`.

## Regras fixas
1. **Só `montar(ctx)`.** Nada roda ao importar o arquivo. Pode ter outras funções e constantes suas.
2. **O quadro é função do instante.** Os bonecos se mexem pelos gestos deles (`b.andar`, `b.pular`…), com os tempos
   em segundos; a câmera, pelos planos; os efeitos, pelas funções de `efeitos`. Para mexer um objeto seu, use
   `@pecas.a_cada_quadro` (uma função de `t`) ou quadro-chave do `mbv`. Nada de física simulada, nada de
   `frame_change`, nada que dependa do relógio: o mesmo quadro sai sempre igual, em qualquer ordem.
3. **Acaso só com semente:** `random.Random(ctx['semente'])`. Nunca `random.random()` solto.
4. **Duração exata.** Não mexa em `frame_start`, `frame_end`, `fps` nem no tamanho do render.
5. **Planos sem buraco.** De 3 a 6 `planos.plano(de, ate, ...)`, em ordem, do segundo 0 até `ctx['duracao']`, cada um
   com pelo menos 1,5 s. Não crie câmera por fora: a câmera de cada trecho é a do plano.
6. **Bonecos só da biblioteca.** Personagem é `boneco(...)`, com as peças do catálogo. No máximo 3 em cena. Objeto de
   cena novo você pode montar com `pecas` (torno, bola, cone, caixa, contorno); personagem novo, não.
7. **Sem texto e sem som.** Nenhuma letra, número ou símbolo de escrita na tela, nem em cartaz ou placa.
8. **Sem rede e sem arquivo de fora.** Nada de baixar modelo, textura ou fonte. Não leia nem grave fora da pasta.
9. **Não mexa no render.** Motor, amostras, formato de saída e pasta são do Estúdio. Você não renderiza: quem
   fotografa é o `node foto.mjs`, e quem renderiza o clipe é o Estúdio, depois do OK da pessoa.
10. **Nada de marca, pessoa real nem personagem que já existe** (de filme, série, jogo, canal). Elenco e história são seus.

## O que a biblioteca dá (leia os arquivos em `base/` para os parâmetros)
- `boneco.py`: `boneco(nome, pos, giro, escala, pele, cabelo, cor_cabelo, chapeu, cor_chapeu, cor_fita, tunica,
  cor_tunica, cor_barra, cor_gola, cor_maos, acessorio, cor_acessorio, mao)` e os gestos do boneco.
- `planos.py`: `plano(de, ate, pos, alvo, lente, ate_pos, ate_alvo, abertura, tremor, acima)`.
- `cenario.py`: interior (`sala`, `janela`, `prateleira`, `mesa`, `banco`, `vela`, `lampiao`, `cartaz`, `vaso`,
  `livros`, `caldeirao`, `bau`, `tapete`, `circulo_magico`, `frasco`) e exterior (`ceu`, `astro`, `piso_de_pedra`,
  `gramado`, `ilha`, `torre`, `arvore`, `pedra`, `nuvem`, `mureta`, `varal_de_luzes`).
- `efeitos.py`: `poeira`, `faiscas`, `fumaca`, `cone_de_luz`, `cristal`, `clarao`, `tingir`, `escurecer`, `acabamento`.
- `pecas.py`: `torno`, `bola`, `cone`, `caixa`, `grupo`, `filho`, `fosco`, `aceso`, `vidro`, `contorno`, `cortar`,
  `luz_ponto`, `foco`, `a_cada_quadro`, `suave`, `entre`.
- `mbv` (do Estúdio de cinema, em `cinema/base/mbv.py`): `cor`, `material`, `fundo`, `luz`, `vazio`, `chave`.
  Não use `mbv.camera` nem `mbv.texto`.

## Olhar antes de terminar
`node foto.mjs --folha 6` tira seis quadros rápidos e junta em `fotos/folha.jpg`; `node foto.mjs --t 1.5,7` tira
quadros maiores nesses instantes. As fotos são rascunho (metade do tamanho): servem para ver enquadramento, luz e
atuação. Linha `ERRO` ou `PROBLEMA` tem de sumir antes de terminar.
