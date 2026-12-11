#!/bin/sh
# Teste do módulo (contrato do meu-bot): linhas de ferramenta e uma linha "teste=ok" ou "teste=erro <motivo>".
export PATH="$HOME/.local/bin:/opt/homebrew/bin:/usr/local/bin:$PATH"
printf 'ferramenta\testudio-de-colagem\tPágina do Estúdio de colagem em 127.0.0.1:8881\n'
printf 'ferramenta\tpython\tPython com NumPy, OpenCV e Pillow (ambiente do módulo) para desenhar e renderizar as cenas\n'
RAIZ=$(cd "$(dirname "$0")/.." && pwd)
command -v node >/dev/null 2>&1 || { echo "teste=erro falta o Node (22 ou mais novo)"; exit 0; }
[ "$(node -p 'Number(process.versions.node.split(".")[0]) >= 22')" = "true" ] || { echo "teste=erro o Node deste computador é antigo: o Estúdio precisa do 22 ou mais novo"; exit 0; }
command -v ffmpeg >/dev/null 2>&1 || { echo "teste=erro falta o ffmpeg (brew install ffmpeg)"; exit 0; }
command -v claude >/dev/null 2>&1 || { echo "teste=erro falta o Claude Code (comando claude)"; exit 0; }
P=$(node --input-type=module -e "import { acharPython } from '$RAIZ/colagem/fontes.mjs'; console.log(acharPython() ? 'ok' : 'falta')" 2>/dev/null)
[ "$P" = "ok" ] || { echo "teste=erro falta o Python 3.9 ou mais novo (no Mac: xcode-select --install, ou brew install python)"; exit 0; }
TOKEN=""
for f in "${MODULO_PAGINA_TOKEN:-}" "${MODULO_DIR:-$RAIZ/modulo-colagem}/pagina.token"; do [ -n "$f" ] && [ -f "$f" ] && { TOKEN=$(cat "$f"); break; }; done
if curl -fsS "http://127.0.0.1:8881/api/saude${TOKEN:+?token=$TOKEN}" >/dev/null 2>&1; then echo "teste=ok"; else echo "teste=erro a página não respondeu em 127.0.0.1:8881"; fi
