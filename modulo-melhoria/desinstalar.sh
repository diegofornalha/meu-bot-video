#!/bin/sh
# Para a página. Nunca apaga os trabalhos nem as cenas (MEU_BOT_VIDEO_DADOS/melhoria) nem as bibliotecas baixadas.
DADOS=${MEU_BOT_VIDEO_DADOS:-$HOME/.local/share/meu-bot-video}
PIDF="$DADOS/melhoria/server.pid"
[ -f "$PIDF" ] && kill "$(cat "$PIDF")" 2>/dev/null || true
rm -f "$PIDF"
kill $(lsof -tiTCP:8883 -sTCP:LISTEN) 2>/dev/null || true
echo "estudio-melhoria=parado"
