#!/bin/sh
# Para a página. Nunca apaga as folhas nem as cenas (MEU_BOT_VIDEO_DADOS/folhas) nem as bibliotecas baixadas.
DADOS=${MEU_BOT_VIDEO_DADOS:-$HOME/.local/share/meu-bot-video}
PIDF="$DADOS/folhas/server.pid"
[ -f "$PIDF" ] && kill "$(cat "$PIDF")" 2>/dev/null || true
rm -f "$PIDF"
kill $(lsof -tiTCP:8871 -sTCP:LISTEN) 2>/dev/null || true
echo "estudio-folhas=parado"
