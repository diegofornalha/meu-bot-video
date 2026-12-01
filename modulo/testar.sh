#!/bin/sh
# Teste do módulo (contrato do meu-bot): uma linha de ferramenta e uma linha "teste=ok" ou "teste=erro <motivo>".
printf 'ferramenta\testudio\tPágina do Estúdio de vídeo em 127.0.0.1:8865\n'
RAIZ=$(cd "$(dirname "$0")/.." && pwd)
FALTA=$(node -e '
const fs = require("fs"), c = JSON.parse(fs.readFileSync(process.argv[1] + "/config.json", "utf8")), h = p => p.replace(/^~/, process.env.HOME);
const exig = { lemo: "renderizador (lemo-opuscar)", kit: "verificação (ricksclips-style)", musicas: "biblioteca de música" };
const opc = { viralstick: "trilha gerada", blender: "mundo 3D (Blender)", kokoro: "narração-guia (Kokoro)" };
const f = Object.entries(exig).filter(([k]) => !c[k] || !fs.existsSync(h(c[k]))).map(([k, d]) => `${d}: ${c[k] || "sem caminho"}`);
const o = Object.entries(opc).filter(([k]) => c[k] && !fs.existsSync(h(c[k]))).map(([k, d]) => `${d} (opcional): ${c[k]}`);
if (o.length) console.error("aviso: " + o.join("; "));
process.stdout.write(f.join("; "));' "$RAIZ")
if [ -n "$FALTA" ]; then echo "teste=erro faltam caminhos do config.json: $FALTA"; exit 0; fi
DADOS=${MEU_BOT_VIDEO_DADOS:-$HOME/.local/share/meu-bot-video}
if [ ! -x "$DADOS/.venv/bin/python" ] && [ ! -x "$RAIZ/.venv/bin/python" ]; then echo "teste=erro falta o Python do render (desligue e ligue o módulo para ele ser preparado)"; exit 0; fi
# A página recusa pedido sem o token do app (MODULO_PAGINA_TOKEN, ou pagina.token na pasta do módulo); sem token nenhum, ela é aberta.
TOKEN=""
for f in "${MODULO_PAGINA_TOKEN:-}" "${MODULO_DIR:-$RAIZ/modulo}/pagina.token"; do [ -n "$f" ] && [ -f "$f" ] && { TOKEN=$(cat "$f"); break; }; done
if curl -fsS "http://127.0.0.1:8865/api/saude${TOKEN:+?token=$TOKEN}" >/dev/null 2>&1; then echo "teste=ok"; else echo "teste=erro a página não respondeu em 127.0.0.1:8865"; fi
