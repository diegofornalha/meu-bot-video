# Changelog do Vídeo generativo

Mesmo formato do CHANGELOG.md da raiz (o do Vídeo cartoon). A versão vale aqui, no `modulos.json` (módulo
`video-generativo`) e na marca `video-generativo-v<versão>` do git.

## 0.1.0 — 2026-12-06

### Novo
- Módulo novo: o Estúdio generativo. Você escreve o que o vídeo deve mostrar, escolhe o motor e recebe o MP4.
- Três motores: **Three.js + 3DGS** (cena 3D feita de gaussian splats criados por código), **ASCII** (a cena
  redesenhada em caracteres) e **pixel art** (pela skill pixelcore).
- Formatos vertical (1080 × 1920), horizontal (1920 × 1080) e quadrado (1080 × 1080), de 4 a 60 segundos.
- "Pedir ajuste": diga em uma frase o que mudar e o agente altera a cena que já existe. Cada render fica guardado como
  uma versão.
- O Estúdio confere a cena antes de renderizar (erro, quadro preto, cena parada) e manda o agente corrigir.

### Limites desta versão
- Os vídeos saem sem som.
- As cenas em 3DGS são criadas por código a partir do pedido; ainda não dá para trazer um arquivo de captura
  (.ply, .spz).
