#!/bin/sh
# Duplo clique: sobe o Estúdio (se ainda não estiver no ar) e abre como app (janela sem barra do navegador).
# Enquanto o app derivado meu-bot-video-staging não existe, é assim que se abre o Estúdio neste Mac.
DIR=$(cd "$(dirname "$0")" && pwd)
export PATH="$HOME/.local/bin:/opt/homebrew/bin:/usr/local/bin:$PATH"
curl -fsS http://127.0.0.1:8865/api/saude >/dev/null 2>&1 || { nohup node "$DIR/pagina/server.mjs" >"${MEU_BOT_VIDEO_DADOS:-$HOME/.local/share/meu-bot-video}/server.log" 2>&1 & sleep 1; }
open -na "Google Chrome" --args --app=http://127.0.0.1:8865 --window-size=1280,860 2>/dev/null || open http://127.0.0.1:8865
