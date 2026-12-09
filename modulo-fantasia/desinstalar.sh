#!/bin/sh
# Para a página. Nunca apaga as cenas (MEU_BOT_VIDEO_DADOS/fantasia) nem mexe no Blender.
DADOS=${MEU_BOT_VIDEO_DADOS:-$HOME/.local/share/meu-bot-video}
PIDF="$DADOS/fantasia/server.pid"
[ -f "$PIDF" ] && kill "$(cat "$PIDF")" 2>/dev/null || true
rm -f "$PIDF"
kill $(lsof -tiTCP:8875 -sTCP:LISTEN) 2>/dev/null || true
echo "estudio-de-fantasia=parado"
