#!/bin/sh
# Sobe a página do Estúdio só em 127.0.0.1:8865 (contrato da "pagina" no modulos.json do meu-bot).
# MODULO_DIR = pasta do módulo; MODULO_PAGINA_TOKEN = arquivo com o token (o serviço recusa pedido sem ele).
set -e
DIR=$(cd "$(dirname "$0")/.." && pwd)
kill $(lsof -tiTCP:8865 -sTCP:LISTEN) 2>/dev/null || true
nohup node "$DIR/pagina/server.mjs" >"$DIR/pagina/server.log" 2>&1 &
echo "estudio=no-ar porta=8865"
