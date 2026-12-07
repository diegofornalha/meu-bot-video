#!/bin/sh
# Sobe a página do Estúdio generativo só em 127.0.0.1:8869 (contrato da "pagina" no modulos.json do meu-bot) e baixa as
# bibliotecas dos motores em versão fixa (three, Spark e as skills pixelcore e sprite-stacking), se faltarem. O Python do
# motor de sprite stacking (Pillow e NumPy) só é criado no primeiro vídeo desse motor. MODULO_PAGINA_TOKEN = arquivo
# com o token da página. Os dados ficam em MEU_BOT_VIDEO_DADOS/generativo (padrão ~/.local/share/meu-bot-video/generativo).
set -e
DIR=$(cd "$(dirname "$0")/.." && pwd)
export PATH="$HOME/.local/bin:/opt/homebrew/bin:/usr/local/bin:$PATH"
DADOS=${MEU_BOT_VIDEO_DADOS:-$HOME/.local/share/meu-bot-video}
mkdir -p "$DADOS/generativo"
# o que não baixar agora baixa no primeiro vídeo do motor: a página sobe do mesmo jeito
node "$DIR/generativo/fontes.mjs" || echo "aviso: não consegui baixar as bibliotecas agora; o Estúdio tenta de novo no primeiro vídeo"
# Vigia da página: um laço em volta do node que o sobe de novo se ele sair (erro, falta de memória). O PID do laço fica em
# $DADOS/generativo/server.pid: o instalador e o desinstalador param o laço antes da página, senão ele subiria uma
# página velha por cima da nova.
PIDF="$DADOS/generativo/server.pid"
[ -f "$PIDF" ] && kill "$(cat "$PIDF")" 2>/dev/null || true
kill $(lsof -tiTCP:8869 -sTCP:LISTEN) 2>/dev/null || true
nohup sh -c 'echo $$ >"$1"; while :; do node "$2"; echo "[vigia] a página saiu (código $?); volta em 3 s"; sleep 3; done' vigia "$PIDF" "$DIR/generativo/server.mjs" >"$DADOS/generativo/server.log" 2>&1 &
echo "estudio-generativo=no-ar porta=8869"
