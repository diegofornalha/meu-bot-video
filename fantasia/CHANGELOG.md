# Changelog do Vídeo de fantasia

Mesmo formato do CHANGELOG.md da raiz (o do Vídeo cartoon). A versão vale aqui, no `modulos.json` (módulo
`video-fantasia`) e na marca `video-fantasia-v<versão>` do git.

## 0.1.0 — 2026-12-09

### Novo
- **Estúdio de fantasia**: uma cena curta de animação 3D, de 8 a 20 segundos, feita no Blender a partir de uma
  frase. Bonecos de cabeça grande, com rosto desenhado, túnica e mãos soltas, atuam num cenário low-poly com luz de
  vela, brilho e faíscas, em 3 a 6 planos com corte. Sem voz, sem som e sem texto. O Blender roda sem janela.
- **Bonecos montados por peças**: 6 cabelos, 6 chapéus, 4 túnicas e 6 objetos de mão, nas cores que a cena pedir,
  com 7 expressões de rosto. Eles andam, pulam, acenam, apontam, olham um para o outro, tremem, flutuam, aparecem e somem.
- **Cenários de interior e de exterior**: sala com prateleiras, frascos, velas, caldeirão e círculo mágico; pátio com
  torres, ilhas flutuantes, árvores e varal de luzes.
- A cena passa por duas paradas em que você decide. Primeiro o **roteiro**: a história, o elenco, o cenário e os
  planos, que você edita, pede de novo ou confirma. Depois a **folha de teste**: um quadro de cada plano, na
  qualidade do clipe, com o tempo que o render vai levar. Só com o seu OK o Estúdio renderiza.
- O render usa o EEVEE (cerca de 1,5 s por quadro em 1080p) e **continua de onde parou** se for interrompido ou se o
  Estúdio reiniciar.
- Barra de andamento e tempo decorrido em toda etapa, como nos outros Estúdios.
