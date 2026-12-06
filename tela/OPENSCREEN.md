# OpenScreen: o que usamos

[OpenScreen](https://github.com/getopenscreen/openscreen) (MIT) grava a tela e transforma a gravação em vídeo de
demonstração. Aqui ele é só o **motor de edição e exportação**: a gravação é nossa (`captura.mjs`, pelo controle
remoto do app meu-bot). Conferido com a **2.4.0**; o próprio projeto avisa que o CLI e o formato do projeto ainda podem
mudar entre versões, então o instalador fixa a versão (`modulo-tela/instalar.sh`, `OPENSCREEN_VERSAO`) e o
`testar.sh` confere a instalada.

## Instalação

- Release oficial: `Openscreen-macOS-Apple-Silicon-<versão>.dmg` (ou `-Intel-`), em `getopenscreen/openscreen`.
- O instalador do módulo baixa com `curl`, monta o dmg, copia `Openscreen.app` para `~/Applications` e tira a quarentena.
- Executável: `~/Applications/Openscreen.app/Contents/MacOS/Openscreen` (ou `/Applications/...`, ou `OPENSCREEN_EXE`).
- macOS 13 ou mais novo. Exportar não pede permissão nenhuma. Gravar com o `record` dele pediria Gravação de Tela e
  Acessibilidade para o processo que o chama; não usamos.

## Como falamos com ele: o servidor MCP em stdio (`openscreen.mjs`)

`Openscreen mcp`: uma linha JSON-RPC por mensagem, `initialize` → `notifications/initialized` → `tools/call`. Sobe em
~0,2 s, sem janela, e escreve direto nos arquivos do projeto quando o app não está aberto. As ferramentas que usamos:

| Ferramenta | Para quê | Argumentos que passamos |
|---|---|---|
| `createProject` | projeto a partir da captura | `title`, `videoPath` (absoluto) → `projectId` |
| `setAspectRatio` | formato do quadro | `auto`, `16:9`, `9:16`, `1:1`, `4:5`… |
| `setEditorSettings` | janela inteira no formato fixo | `formatFollowCursor: false` |
| `addZooms` | zooms planejados por nós | `regions: [{ startSec, endSec, depth 1–6, focus { cx, cy } }]` (profundidade 1 = 1,25×, 2 = 1,5×, 3 = 1,8×, 4 = 2,2×) |
| `setPointerTrack` | cursor desenhado e zooms nos cliques sem zoom | `recordingStartedAt: 0`, `events: [{ at ms do vídeo, x, y frações, click? }]` |
| `addAnnotation` | título, textos e desfoque | `type: text` (`text`, `x`/`y` em %, `fontSize`, `bold`, `color`, `background`, `animation: pop`) ou `type: blur` (`x`, `y`, `width`, `height` em % da imagem gravada; `blurData`: `type` blur ou mosaic, `intensity`; usamos o borrão, `DESFOQUE` em `edicao.mjs`) |
| `exportVideo` | o MP4 | `path` absoluto, `quality: medium (720) / good (1080) / source`, `fps: 24/30/60` |
| `getContactSheet` | folha para revisar | `path` ou `projectId`, `count` até 36 → uma imagem |

Outras que existem e podem servir depois: `addAudio`/`importMedia` (trilha e narração), `getAudioReport` (LUFS, pico,
silêncios), `getFrames` com `region` (texto pequeno em resolução cheia), `addTrims`/`addSpeed` (cortes e acelerar
esperas), `transcribe`/`setCaptionSettings` (legendas com Whisper local), `addEffect` (shaders WGSL).

## O CLI (alternativa)

```
Openscreen export <projeto.openscreen> -o final.mp4 --quality good --fps 30 [--audio voz.m4a --audio-mode mix] --json
Openscreen record --window <parte do título> --duration 20 --project take.openscreen --json
Openscreen info <projeto> --json · sources --json · captions <projeto> · pack <projeto> --out <pasta> · mcp · help
```

`--json` escreve uma linha por evento (`started`, `progress` com `percentage`, `warning`, `error`, `done` com
`outputPath`, `width`, `height`). Saída 0 ok, 1 falha, 2 argumento errado.

## O formato `.openscreen` (versão 2, o que o `export` aceita escrito à mão)

```json
{ "version": 2, "media": { "screenVideoPath": "/abs/captura.mp4" },
  "editor": { "aspectRatio": "9:16",
    "zoomRegions": [{ "id": "z1", "startMs": 2000, "endMs": 6000, "depth": 2, "focus": { "cx": 0.5, "cy": 0.4 }, "focusMode": "manual" }],
    "annotationRegions": [{ "id": "a1", "startMs": 500, "endMs": 4000, "type": "text", "content": "Abra os Módulos",
      "textContent": "Abra os Módulos", "position": { "x": 8, "y": 6 }, "size": { "width": 40, "height": 12 }, "style": { "fontSize": 24, "color": "#fff" }, "zIndex": 1 }],
    "trimRegions": [], "speedRegions": [] } }
```

O menor projeto que exporta: `{"version":2,"media":{"screenVideoPath":"/abs/clip.mp4"},"editor":{}}`. A mídia precisa
estar na pasta do projeto (ou na de gravações do app). As edições pelo MCP regravam o arquivo no formato interno do
editor (versão 6); por isso falamos pelo MCP e não editamos o arquivo.
