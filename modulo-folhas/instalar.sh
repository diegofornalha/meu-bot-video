#!/bin/sh
# Sobe a página do Estúdio de folhas só em 127.0.0.1:8871 (contrato da "pagina" no modulos.json do meu-bot). As
# bibliotecas dos motores são as do Estúdio generativo (three, Spark e a skill sprite-stacking, em versão fixa, em
# MEU_BOT_VIDEO_DADOS/generativo/fontes): baixa as que faltarem. MODULO_PAGINA_TOKEN = arquivo com o token da página.
# Os dados ficam em MEU_BOT_VIDEO_DADOS/folhas (padrão ~/.local/share/meu-bot-video/folhas).
set -e
DIR=$(cd "$(dirname "$0")/.." && pwd)
export PATH="$HOME/.local/bin:/opt/homebrew/bin:/usr/local/bin:$PATH"
DADOS=${MEU_BOT_VIDEO_DADOS:-$HOME/.local/share/meu-bot-video}
mkdir -p "$DADOS/folhas"
# o que não baixar agora baixa na primeira folha do motor: a página sobe do mesmo jeito
node "$DIR/generativo/fontes.mjs" || echo "aviso: não consegui baixar as bibliotecas agora; o Estúdio tenta de novo na primeira folha"
# Vigia da página: um laço em volta do node que o sobe de novo se ele sair (erro, falta de memória). O PID do laço fica em
# $DADOS/folhas/server.pid: o instalador e o desinstalador param o laço antes da página, senão ele subiria uma
# página velha por cima da nova.
PIDF="$DADOS/folhas/server.pid"
[ -f "$PIDF" ] && kill "$(cat "$PIDF")" 2>/dev/null || true
kill $(lsof -tiTCP:8871 -sTCP:LISTEN) 2>/dev/null || true
nohup sh -c 'echo $$ >"$1"; while :; do node "$2"; echo "[vigia] a página saiu (código $?); volta em 3 s"; sleep 3; done' vigia "$PIDF" "$DIR/folhas/server.mjs" >"$DADOS/folhas/server.log" 2>&1 &
echo "estudio-folhas=no-ar porta=8871"
