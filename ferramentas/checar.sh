#!/bin/sh
# Checagem rápida e só de leitura: sintaxe do JS, JSONs, motores e o Estúdio no ar. Não muda nada.
RAIZ=$(cd "$(dirname "$0")/.." && pwd); cd "$RAIZ"; export PATH="$HOME/.local/bin:/opt/homebrew/bin:/usr/local/bin:$PATH"; ERROS=0
for f in pagina/server.mjs pagina/ui/app.js estilos/catalogo.mjs estilos/motores/*/main.js estilos/motores/*/scene.js; do
  [ -f "$f" ] || continue; node --check "$f" 2>/dev/null && echo "ok   js    $f" || { echo "ERRO js    $f"; ERROS=$((ERROS+1)); }; done
for f in config.json modulos.json estruturas/estruturas.json estilos/catalogo.json estilos/motores/*/estilo.json projetos/*/projeto.json projetos/*/roteiro.json; do
  [ -f "$f" ] || continue; node -e "JSON.parse(require('fs').readFileSync('$f','utf8'))" 2>/dev/null && echo "ok   json  $f" || { echo "ERRO json  $f"; ERROS=$((ERROS+1)); }; done
for d in estilos/motores/*/; do s=$(basename "$d"); falta=""; for f in index.html main.js mix.py estilo.json; do [ -f "$d$f" ] || falta="$falta $f"; done
  p=$(node -e "try{console.log(require('$RAIZ/${d}estilo.json').pronto===true?'pronto':'não pronto')}catch{console.log('sem estilo.json')}")
  if [ -n "$falta" ]; then echo "aviso motor $s ($p): faltando$falta"; else echo "ok   motor $s ($p)"; fi; done
for f in gostos/*.jsonl; do [ -f "$f" ] || continue
  n=$(node -e "let r=0;for(const l of require('fs').readFileSync('$f','utf8').split('\\n'))if(l.trim())try{JSON.parse(l)}catch{r++}console.log(r)")
  [ "$n" = "0" ] && echo "ok   jsonl $f" || { echo "ERRO jsonl $f: $n linha(s) inválida(s)"; ERROS=$((ERROS+1)); }; done
curl -fsS -m 3 http://127.0.0.1:8865/api/saude >/dev/null 2>&1 && echo "ok   Estúdio no ar em 127.0.0.1:8865" || echo "aviso Estúdio fora do ar (abra abrir-estudio.command)"
DADOS=${MEU_BOT_VIDEO_DADOS:-$HOME/.local/share/meu-bot-video}; PY="$DADOS/.venv/bin/python"; [ -x "$PY" ] || PY=.venv/bin/python
[ -x "$PY" ] && "$PY" -c "import numpy,soundfile" 2>/dev/null && echo "ok   .venv com numpy e soundfile ($PY)" || { echo "ERRO .venv sem numpy/soundfile"; ERROS=$((ERROS+1)); }
[ -d "$DADOS/projetos" ] && echo "ok   dados em $DADOS (projetos, gostos e motores montados ficam lá)" || echo "aviso sem pasta de dados ainda ($DADOS): nasce na primeira subida do Estúdio"
echo "erros: $ERROS"; [ $ERROS -eq 0 ]
