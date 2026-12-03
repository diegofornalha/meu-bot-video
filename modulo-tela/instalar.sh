#!/bin/sh
# Sobe a página do Estúdio de tela só em 127.0.0.1:8867 (contrato da "pagina" no modulos.json do meu-bot) e instala o
# OpenScreen (release oficial, versão fixa) se faltar. MODULO_PAGINA_TOKEN = arquivo com o token da página.
# Os dados (projetos de tela) ficam em MEU_BOT_VIDEO_DADOS/tela (padrão ~/.local/share/meu-bot-video/tela).
set -e
DIR=$(cd "$(dirname "$0")/.." && pwd)
export PATH="$HOME/.local/bin:/opt/homebrew/bin:/usr/local/bin:$PATH"
DADOS=${MEU_BOT_VIDEO_DADOS:-$HOME/.local/share/meu-bot-video}
mkdir -p "$DADOS/tela"
OPENSCREEN_VERSAO=2.4.0
EXE="$HOME/Applications/Openscreen.app/Contents/MacOS/Openscreen"
[ -x "$EXE" ] || EXE=/Applications/Openscreen.app/Contents/MacOS/Openscreen
VERSAO=""
[ -x "$EXE" ] && VERSAO=$(/usr/libexec/PlistBuddy -c 'Print CFBundleShortVersionString' "$(dirname "$EXE")/../Info.plist" 2>/dev/null || true)
if [ "$VERSAO" != "$OPENSCREEN_VERSAO" ] && [ -z "$(printf '%s\n%s\n' "$OPENSCREEN_VERSAO" "$VERSAO" | sort -V | tail -1 | grep -vx "$OPENSCREEN_VERSAO")" ]; then
  CHIP=Apple-Silicon; [ "$(uname -m)" = "arm64" ] || CHIP=Intel
  echo "instalando o OpenScreen $OPENSCREEN_VERSAO (release oficial, uma vez, ~200 MB)…"
  T=$(mktemp -d)
  if curl -fsSL -o "$T/o.dmg" "https://github.com/getopenscreen/openscreen/releases/download/v$OPENSCREEN_VERSAO/Openscreen-macOS-$CHIP-$OPENSCREEN_VERSAO.dmg"; then
    M=$(hdiutil attach -nobrowse -readonly "$T/o.dmg" | tail -1 | awk -F'\t' '{print $NF}')
    mkdir -p "$HOME/Applications" && rm -rf "$HOME/Applications/Openscreen.app" && ditto "$M/Openscreen.app" "$HOME/Applications/Openscreen.app"
    hdiutil detach -quiet "$M" || true
    xattr -dr com.apple.quarantine "$HOME/Applications/Openscreen.app" 2>/dev/null || true
  else
    echo "aviso: não consegui baixar o OpenScreen; a página sobe, a montagem do vídeo vai falhar"
  fi
  rm -rf "$T"
fi
# Vigia da página: um laço em volta do node que o sobe de novo se ele sair (erro, falta de memória), em vez de a
# página ficar fora até alguém desligar e ligar o módulo. O PID do laço fica em $DADOS/tela/server.pid: o instalador e o
# desinstalador param o laço antes da página, senão ele subiria uma página velha por cima da nova.
PIDF="$DADOS/tela/server.pid"
[ -f "$PIDF" ] && kill "$(cat "$PIDF")" 2>/dev/null || true
kill $(lsof -tiTCP:8867 -sTCP:LISTEN) 2>/dev/null || true
nohup sh -c 'echo $$ >"$1"; while :; do node "$2"; echo "[vigia] a página saiu (código $?); volta em 3 s"; sleep 3; done' vigia "$PIDF" "$DIR/tela/server.mjs" >"$DADOS/tela/server.log" 2>&1 &
echo "estudio-de-tela=no-ar porta=8867"
