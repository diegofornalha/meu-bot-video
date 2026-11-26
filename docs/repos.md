# Qual repositório usar em cada etapa

Avaliação viva: atualize quando um teste mostrar algo novo. Licença comercial é obrigatória (BRIEF.md).

| etapa | em uso | alternativas avaliadas | nota |
|---|---|---|---|
| estilos visuais | **lemo-opuscar `styles/`** (96 estilos sem geração de imagem; cada um vira um motor vertical em `estilos/motores/<slug>/` montado 1x pelo agente) | `remonkevin99-collab/animaciones` (30 estilos do Notion; MIT, mas em **Remotion**, e 9 deles adaptados do próprio lemo-opuscar) | o lemo é a fonte, local, MIT e sem Remotion |
| ideia e história | Claude Code local (`claude -p`) + `gostos/` | fórmulas de gancho do `ricksclips-style` (docs/02, docs/03) | o kit é para YouTube (sem CTA, histórias de golpe); usamos só as regras de gancho e de ação |
| cenas e câmera | motor próprio em three.js (`motor/`, nascido da v12) | `claude-animated-shorts` (Remotion: evitar, licença), `ricksclips-style` (three.js + Blender) | motor guiado por roteiro é o próximo passo |
| mundo 3D | three.js (`motor/office.js`) + **Blender via `mcp-for-blender`** (instalado e testado em 25/11) | `ricksclips-style/blender` (constrói cenários por script Python) | Blender dá cenários mais ricos, render mais lento; o MCP deixa o agente montar a cena conversando |
| personagens | `motor/toon.js` (próprio) | `ricksclips-style/characters/rick.js` | não copiar o visual de um canal específico num anúncio |
| render | `lemo-opuscar/core/render` (playwright + ffmpeg, local) | RENDER.bat do kit (Windows) | ~30 s para 57 s de vídeo neste Mac |
| verificação | `ricksclips-style/tools/study/qa_motion.py` | — | tem que dar PASS antes de entregar |
| música | biblioteca do `huashu-motion` (licença livre) | Pixabay/Mixkit | faixa nova a cada vídeo |
| efeitos | sintetizados no `mix.py` | Mixkit/Pixabay (o kit pede arquivos reais) | testar arquivos reais |
| proibidos | `onetake`, `anything2explainer` | — | licença não comercial |
