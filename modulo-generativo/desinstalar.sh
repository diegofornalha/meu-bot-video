#!/bin/sh
# Para a página. Nunca apaga os vídeos nem as cenas (MEU_BOT_VIDEO_DADOS/generativo) nem as bibliotecas baixadas.
DADOS=${MEU_BOT_VIDEO_DADOS:-$HOME/.local/share/meu-bot-video}
PIDF="$DADOS/generativo/server.pid"
[ -f "$PIDF" ] && kill "$(cat "$PIDF")" 2>/dev/null || true
rm -f "$PIDF"
kill $(lsof -tiTCP:8869 -sTCP:LISTEN) 2>/dev/null || true
echo "estudio-generativo=parado"
