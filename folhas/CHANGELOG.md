# Changelog da Folha de quadros

Mesmo formato do CHANGELOG.md da raiz (o do Vídeo cartoon). A versão vale aqui, no `modulos.json` (módulo
`folha-de-quadros`) e na marca `folha-de-quadros-v<versão>` do git.

## 0.2.0 — 2026-12-09

### Novo
- **Barra de andamento e tempo decorrido** em cada folha em produção: a barra corre enquanto o agente e a
  conferência trabalham, e o relógio conta desde que o trabalho da vez começou.

## 0.1.0 — 2026-12-08

### Novo
- Módulo novo, **Folha de quadros**: você escreve uma frase e recebe a história em poucos quadros lado a lado, numa
  imagem só, como um storyboard. Não há vídeo para renderizar, então a folha sai em minutos.
- Você escolhe o motor (Three.js + 3DGS, ASCII, Combinado ou Sprite stacking), o formato de cada quadro (vertical,
  horizontal ou quadrado) e quantos quadros a folha tem, de 2 a 12.
- O agente escreve a cena olhando fotos dela; o Estúdio confere cada quadro (erro, quadro vazio, quadro repetido) e
  pede a correção ao agente antes de montar a imagem.
- A folha pronta vem com o que se vê em cada quadro. O número do quadro abre ele sozinho, em tamanho cheio.
- "Pedir ajuste" muda a folha em uma frase e guarda as versões anteriores. "Baixar a folha" e "Salvar em uma pasta…"
  levam a imagem para onde você quiser; uma cópia fica em `<entregas>/folhas`.

### Saiba antes de usar
- Cada folha usa o Claude deste computador por alguns minutos (no Sprite stacking, de 10 a 25).
- O motor pixel art do Vídeo generativo não faz folha nesta versão.
- As bibliotecas dos motores são as mesmas do Vídeo generativo: quem já o usa não baixa nada de novo.
