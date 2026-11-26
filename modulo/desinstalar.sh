#!/bin/sh
# Para a página. Nunca apaga projetos/ nem gostos/.
kill $(lsof -tiTCP:8865 -sTCP:LISTEN) 2>/dev/null || true
echo "estudio=parado"
