#!/bin/sh
# Confere um motor de estilo do mesmo jeito que o servidor (pagina/server.mjs → conferirMotor), sem marcar nada.
# Uso: sh ferramentas/conferir-motor.sh <slug> [--video]     (--video faz o render de teste de verdade + qa_motion; demora)
#      sh ferramentas/conferir-motor.sh <slug> --qa <video.mp4>   (roda só o qa_motion num vídeo já pronto)
set -e
RAIZ=$(cd "$(dirname "$0")/.." && pwd); SLUG=$1; shift || true
[ -n "$SLUG" ] || { echo "uso: $0 <slug> [--video | --qa arquivo.mp4]"; exit 2; }
DADOS=${MEU_BOT_VIDEO_DADOS:-$HOME/.local/share/meu-bot-video}
DIR="$DADOS/motores/$SLUG"; [ -d "$DIR" ] || DIR="$RAIZ/estilos/motores/$SLUG"; [ -d "$DIR" ] || { echo "não existe $DIR"; exit 2; }
export PATH="$HOME/.local/bin:/opt/homebrew/bin:/usr/local/bin:$PATH"
LEMO=$(node -e "console.log(require('$RAIZ/config.json').lemo.replace(/^~/,process.env.HOME))")
KIT=$(node -e "console.log(require('$RAIZ/config.json').kit.replace(/^~/,process.env.HOME))")
PY="$DADOS/.venv/bin/python"; [ -x "$PY" ] || PY="$RAIZ/.venv/bin/python"
for f in index.html main.js mix.py estilo.json; do [ -f "$DIR/$f" ] || { echo "FALTA $f"; exit 1; }; done
node -e "JSON.parse(require('fs').readFileSync('$DIR/estilo.json','utf8'))" && echo "ok estilo.json é JSON válido"
if [ "$1" = "--qa" ]; then "$PY" -I "$KIT/tools/study/qa_motion.py" "$2"; exit; fi
CONF=$(mktemp -d /tmp/conferencia-$SLUG.XXXX)
(cd "$LEMO" && node core/render/still.mjs "$DIR" 2 12 24 36 --size 1080x1920 --out "$CONF") && echo "ok quadros em $CONF"
mkdir -p "$DIR/out" && (cd "$DIR" && "$PY" mix.py) && [ -f "$DIR/out/mix.wav" ] && echo "ok out/mix.wav"
if [ "$1" = "--video" ]; then
  T="$DIR/out/teste.mp4"
  (cd "$LEMO" && node core/render/video.mjs "$DIR" --fps 30 --workers 2 --size 1080x1920 --out "$T")
  # a mesma verificação do servidor: pagina/qa.py aplica as metas do estilo (campo qa do estilo.json) por cima do kit
  "$PY" -I "$RAIZ/pagina/qa.py" "$T" --kit "$KIT" --estilo "$DIR/estilo.json"
fi
