#!/bin/sh
# Teste do módulo (contrato do meu-bot): linhas de ferramenta e uma linha "teste=ok" ou "teste=erro <motivo>".
export PATH="$HOME/.local/bin:/opt/homebrew/bin:/usr/local/bin:$PATH"
printf 'ferramenta\testudio-melhoria\tPágina do Estúdio de melhoria em 127.0.0.1:8883\n'
printf 'ferramenta\tthree\tCenas 3D e efeitos no navegador (three.js, MIT)\n'
RAIZ=$(cd "$(dirname "$0")/.." && pwd)
command -v node >/dev/null 2>&1 || { echo "teste=erro falta o Node (22 ou mais novo)"; exit 0; }
[ "$(node -p 'Number(process.versions.node.split(".")[0]) >= 22')" = "true" ] || { echo "teste=erro o Node deste computador é antigo: as fotos da cena precisam do 22 ou mais novo"; exit 0; }
command -v ffmpeg >/dev/null 2>&1 || { echo "teste=erro falta o ffmpeg (brew install ffmpeg)"; exit 0; }
command -v claude >/dev/null 2>&1 || { echo "teste=erro falta o Claude Code (comando claude)"; exit 0; }
[ "$(node --input-type=module -e "import { acharChrome } from '$RAIZ/generativo/navegador.mjs'; console.log(acharChrome() ? 'sim' : 'nao')" 2>/dev/null)" = "sim" ] || { echo "teste=erro falta o Google Chrome (as fotos da cena usam o Chrome sem janela)"; exit 0; }
FALTA=$(node "$RAIZ/generativo/fontes.mjs" --estado 2>/dev/null | grep '=falta' | grep -E '^(three|spark)=' | cut -d= -f1 | tr '\n' ' ')
[ -z "$FALTA" ] || echo "aviso: ainda sem baixar: $FALTA(baixa no primeiro uso)" >&2
TOKEN=""
for f in "${MODULO_PAGINA_TOKEN:-}" "${MODULO_DIR:-$RAIZ/modulo-melhoria}/pagina.token"; do [ -n "$f" ] && [ -f "$f" ] && { TOKEN=$(cat "$f"); break; }; done
if curl -fsS "http://127.0.0.1:8883/api/saude${TOKEN:+?token=$TOKEN}" >/dev/null 2>&1; then echo "teste=ok"; else echo "teste=erro a página não respondeu em 127.0.0.1:8883"; fi
