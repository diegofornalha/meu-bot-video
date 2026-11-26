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

## Avaliado nas v13–v15 (26/11/2026)
| ferramenta | como foi usada | conclusão |
|---|---|---|
| **Remotion** (v13 "A sombra", v14 "Jornada do advogado") | projeto em `filmes/v13-sombra-remotion` e `filmes/v14-jornada-advogado`; pacotes `@remotion/transitions`, `motion-blur`, `noise`, `light-leaks` | funciona bem e o Studio ajuda a revisar, mas é **pago acima de 3 pessoas** (BRIEF). Não é o motor padrão; usar só com licença confirmada. `@remotion/sfx` é de sons de meme: **não usar** em anúncio |
| **Blender com âncoras** (v14) | `filmes/v14-jornada-advogado/blender/` (material cel + contorno de tinta, 4 cenários, `render.py` exporta onde cada personagem 2D fica em cada quadro) | o melhor "mundo 3D" até agora; fundos de 70 s em ~10 min neste Mac. Candidato a capacidade dos motores (`mundo3d: blender`) |
| **ViralStick** (v15) | `filmes/v15-viralstick` (kit sem arquivo de licença; usado localmente) | ótimo para cartões de dados, closes de rosto e "E se…?". O download do navegador dele trava: rodar com o Chrome do sistema (`VS_CHROME`). O gerador de trilha (`audio/music.py`) é a reserva de música do Estúdio (`gerada:<clima>`) |
| **qa_motion** do ricksclips-style | todas as versões | mede movimento por pixel: estilos **escuros e lisos** medem pouca área em movimento e estilos de **corte seco** reprovam em cortes, sem estarem errados → metas por estilo em `estilo.json → qa` (`pagina/qa.py`). Medir o arquivo final, com acabamento |
| acabamento (ffmpeg) | v11–v14 | brilho com `blend=screen` em YUV deixa a imagem **roxa**: fazer em RGB (`format=gbrp`). Vazamentos de luz a 100% cobrem a cena: ≤ 30%. Tudo em `pagina/acabamento.sh` |
| Kokoro (`pf_dora`) + faster-whisper | v6, v11, v15 | voz grátis e local boa; "Gmail" sai "geméis" → escrever "os e-mails do Gmail". Útil como **narração-guia** para cronometrar mesmo quando o vídeo final não tem voz |
| biblioteca do huashu-motion | v4–v14 | **as 11 faixas já foram usadas** (`gostos/musicas-usadas.jsonl`); daqui em diante, trilha gerada ou faixas novas com licença |
