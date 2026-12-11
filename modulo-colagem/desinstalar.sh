#!/bin/sh
# Para a página. Nunca apaga os vídeos (MEU_BOT_VIDEO_DADOS/colagem) nem os tipos, os mapas e o ambiente Python baixados.
DADOS=${MEU_BOT_VIDEO_DADOS:-$HOME/.local/share/meu-bot-video}
PIDF="$DADOS/colagem/server.pid"
[ -f "$PIDF" ] && kill "$(cat "$PIDF")" 2>/dev/null || true
rm -f "$PIDF"
kill $(lsof -tiTCP:8881 -sTCP:LISTEN) 2>/dev/null || true
echo "estudio-de-colagem=parado"
