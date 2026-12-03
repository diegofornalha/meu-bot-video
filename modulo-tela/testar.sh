#!/bin/sh
# Teste do módulo (contrato do meu-bot): linhas de ferramenta e uma linha "teste=ok" ou "teste=erro <motivo>".
export PATH="$HOME/.local/bin:/opt/homebrew/bin:/usr/local/bin:$PATH"
printf 'ferramenta\testudio-de-tela\tPágina do Estúdio de tela em 127.0.0.1:8867\n'
printf 'ferramenta\topenscreen\tEdição e exportação dos vídeos (OpenScreen, MIT)\n'
RAIZ=$(cd "$(dirname "$0")/.." && pwd)
EXE="$HOME/Applications/Openscreen.app/Contents/MacOS/Openscreen"; [ -x "$EXE" ] || EXE=/Applications/Openscreen.app/Contents/MacOS/Openscreen
[ -x "$EXE" ] || { echo "teste=erro o OpenScreen não está instalado (desligue e ligue o módulo para ele ser instalado)"; exit 0; }
command -v ffmpeg >/dev/null 2>&1 || { echo "teste=erro falta o ffmpeg (brew install ffmpeg)"; exit 0; }
command -v claude >/dev/null 2>&1 || { echo "teste=erro falta o Claude Code (comando claude)"; exit 0; }
command -v gh >/dev/null 2>&1 || echo "aviso: sem o gh, o vigia de lançamentos não funciona" >&2
TOKEN=""
for f in "${MODULO_PAGINA_TOKEN:-}" "${MODULO_DIR:-$RAIZ/modulo-tela}/pagina.token"; do [ -n "$f" ] && [ -f "$f" ] && { TOKEN=$(cat "$f"); break; }; done
if curl -fsS "http://127.0.0.1:8867/api/saude${TOKEN:+?token=$TOKEN}" >/dev/null 2>&1; then echo "teste=ok"; else echo "teste=erro a página não respondeu em 127.0.0.1:8867"; fi
