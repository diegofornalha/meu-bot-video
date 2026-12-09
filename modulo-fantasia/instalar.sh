#!/bin/sh
# Sobe a página do Estúdio de fantasia só em 127.0.0.1:8875 (contrato da "pagina" no modulos.json do meu-bot).
# Não baixa nada: o Blender (4.2 ou mais novo) é requisito, e o testar.sh diz se falta. MODULO_PAGINA_TOKEN = arquivo
# com o token da página. Os dados ficam em MEU_BOT_VIDEO_DADOS/fantasia (padrão ~/.local/share/meu-bot-video/fantasia).
set -e
DIR=$(cd "$(dirname "$0")/.." && pwd)
export PATH="$HOME/.local/bin:/opt/homebrew/bin:/usr/local/bin:$PATH"
DADOS=${MEU_BOT_VIDEO_DADOS:-$HOME/.local/share/meu-bot-video}
mkdir -p "$DADOS/fantasia"
# Vigia da página: um laço em volta do node que o sobe de novo se ele sair (erro, falta de memória). O PID do laço fica em
# $DADOS/fantasia/server.pid: o instalador e o desinstalador param o laço antes da página, senão ele subiria uma
# página velha por cima da nova. Um render que estava no meio continua sozinho quando a página volta.
PIDF="$DADOS/fantasia/server.pid"
[ -f "$PIDF" ] && kill "$(cat "$PIDF")" 2>/dev/null || true
kill $(lsof -tiTCP:8875 -sTCP:LISTEN) 2>/dev/null || true
nohup sh -c 'echo $$ >"$1"; while :; do node "$2"; echo "[vigia] a página saiu (código $?); volta em 3 s"; sleep 3; done' vigia "$PIDF" "$DIR/fantasia/server.mjs" >"$DADOS/fantasia/server.log" 2>&1 &
echo "estudio-de-fantasia=no-ar porta=8875"
