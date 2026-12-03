#!/bin/sh
# Para a página. Nunca apaga os projetos (MEU_BOT_VIDEO_DADOS/tela) nem o OpenScreen.
kill $(lsof -tiTCP:8867 -sTCP:LISTEN) 2>/dev/null || true
echo "estudio-de-tela=parado"
