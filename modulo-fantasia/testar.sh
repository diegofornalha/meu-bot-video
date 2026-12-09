#!/bin/sh
# Teste do módulo (contrato do meu-bot): linhas de ferramenta e uma linha "teste=ok" ou "teste=erro <motivo>".
export PATH="$HOME/.local/bin:/opt/homebrew/bin:/usr/local/bin:$PATH"
printf 'ferramenta\testudio-de-fantasia\tPágina do Estúdio de fantasia em 127.0.0.1:8875\n'
printf 'ferramenta\tblender\tBlender sem janela (EEVEE) para construir e renderizar as cenas\n'
RAIZ=$(cd "$(dirname "$0")/.." && pwd)
command -v node >/dev/null 2>&1 || { echo "teste=erro falta o Node (22 ou mais novo)"; exit 0; }
[ "$(node -p 'Number(process.versions.node.split(".")[0]) >= 22')" = "true" ] || { echo "teste=erro o Node deste computador é antigo: o Estúdio precisa do 22 ou mais novo"; exit 0; }
command -v ffmpeg >/dev/null 2>&1 || { echo "teste=erro falta o ffmpeg (brew install ffmpeg)"; exit 0; }
command -v claude >/dev/null 2>&1 || { echo "teste=erro falta o Claude Code (comando claude)"; exit 0; }
B=$(node --input-type=module -e "import { blenderDaqui } from '$RAIZ/cinema/blender.mjs'; const b = blenderDaqui(); console.log(!b.caminho ? 'falta' : b.serve ? 'ok' : 'antigo ' + (b.versao || []).join('.'))" 2>/dev/null)
case "$B" in
  ok) ;;
  antigo*) echo "teste=erro o Blender deste computador é o ${B#antigo }: o Estúdio de fantasia precisa do 4.2 ou mais novo"; exit 0 ;;
  *) echo "teste=erro falta o Blender (4.2 ou mais novo; se ele está fora do lugar de costume, ponha o caminho em \"blender\" no config.json)"; exit 0 ;;
esac
TOKEN=""
for f in "${MODULO_PAGINA_TOKEN:-}" "${MODULO_DIR:-$RAIZ/modulo-fantasia}/pagina.token"; do [ -n "$f" ] && [ -f "$f" ] && { TOKEN=$(cat "$f"); break; }; done
if curl -fsS "http://127.0.0.1:8875/api/saude${TOKEN:+?token=$TOKEN}" >/dev/null 2>&1; then echo "teste=ok"; else echo "teste=erro a página não respondeu em 127.0.0.1:8875"; fi
