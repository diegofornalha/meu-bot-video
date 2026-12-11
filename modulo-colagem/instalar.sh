#!/bin/sh
# Sobe a página do Estúdio de colagem só em 127.0.0.1:8881 (contrato da "pagina" no modulos.json do meu-bot).
# Em segundo plano, baixa os tipos e os mapas (uns 8 MB, conferidos por sha256) e cria o ambiente Python do módulo
# (NumPy, OpenCV, Pillow): se a rede faltar agora, o Estúdio tenta de novo no primeiro vídeo. MODULO_PAGINA_TOKEN =
# arquivo com o token da página. Os dados ficam em MEU_BOT_VIDEO_DADOS/colagem (padrão ~/.local/share/meu-bot-video/colagem).
set -e
DIR=$(cd "$(dirname "$0")/.." && pwd)
export PATH="$HOME/.local/bin:/opt/homebrew/bin:/usr/local/bin:$PATH"
DADOS=${MEU_BOT_VIDEO_DADOS:-$HOME/.local/share/meu-bot-video}
mkdir -p "$DADOS/colagem"
nohup node "$DIR/colagem/fontes.mjs" >"$DADOS/colagem/fontes.log" 2>&1 &
# Vigia da página: um laço em volta do node que o sobe de novo se ele sair (erro, falta de memória). O PID do laço fica em
# $DADOS/colagem/server.pid: o instalador e o desinstalador param o laço antes da página, senão ele subiria uma
# página velha por cima da nova.
PIDF="$DADOS/colagem/server.pid"
[ -f "$PIDF" ] && kill "$(cat "$PIDF")" 2>/dev/null || true
kill $(lsof -tiTCP:8881 -sTCP:LISTEN) 2>/dev/null || true
nohup sh -c 'echo $$ >"$1"; while :; do node "$2"; echo "[vigia] a página saiu (código $?); volta em 3 s"; sleep 3; done' vigia "$PIDF" "$DIR/colagem/server.mjs" >"$DADOS/colagem/server.log" 2>&1 &
echo "estudio-de-colagem=no-ar porta=8881"
