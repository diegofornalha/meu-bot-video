#!/bin/sh
# Checagem rápida e só de leitura: sintaxe do JS, JSONs, motores e o Estúdio no ar. Não muda nada.
RAIZ=$(cd "$(dirname "$0")/.." && pwd); cd "$RAIZ"; export PATH="$HOME/.local/bin:/opt/homebrew/bin:/usr/local/bin:$PATH"; ERROS=0
for f in pagina/server.mjs pagina/minutagem.mjs pagina/voz.mjs pagina/vagas.mjs pagina/vagas.test.mjs ferramentas/*.mjs pagina/ui/app.js tela/*.mjs tela/ui/app.js generativo/*.mjs generativo/ui/app.js generativo/base/*.js generativo/exemplos/*.js cinema/*.mjs cinema/ui/app.js fantasia/*.mjs fantasia/ui/app.js colagem/*.mjs colagem/ui/app.js folhas/*.mjs folhas/ui/app.js melhoria/*.mjs melhoria/ui/app.js melhoria/base/*.js melhoria/exemplos/*.js estilos/catalogo.mjs estilos/motores/*/main.js estilos/motores/*/scene.js; do
  [ -f "$f" ] || continue; node --check "$f" 2>/dev/null && echo "ok   js    $f" || { echo "ERRO js    $f"; ERROS=$((ERROS+1)); }; done
for f in config.json modulos.json estruturas/estruturas.json estilos/catalogo.json estilos/motores/*/estilo.json projetos/*/projeto.json projetos/*/roteiro.json; do
  [ -f "$f" ] || continue; node -e "JSON.parse(require('fs').readFileSync('$f','utf8'))" 2>/dev/null && echo "ok   json  $f" || { echo "ERRO json  $f"; ERROS=$((ERROS+1)); }; done
for d in estilos/motores/*/; do s=$(basename "$d"); falta=""; for f in index.html main.js mix.py estilo.json; do [ -f "$d$f" ] || falta="$falta $f"; done
  p=$(node -e "try{console.log(require('$RAIZ/${d}estilo.json').pronto===true?'pronto':'não pronto')}catch{console.log('sem estilo.json')}")
  if [ -n "$falta" ]; then echo "aviso motor $s ($p): faltando$falta"; else echo "ok   motor $s ($p)"; fi; done
# minutagem: motor que declara tem de dar a mesma duração no servidor, no desenho e no som (pule com SEM_MINUTAGEM=1: leva ~1 min por motor)
if [ -z "$SEM_MINUTAGEM" ]; then for d in estilos/motores/*/; do s=$(basename "$d"); grep -q '"minutagem"' "${d}estilo.json" 2>/dev/null || continue
  node ferramentas/conferir-minutagem.mjs "$s" || ERROS=$((ERROS+1)); done; fi
for f in gostos/*.jsonl; do [ -f "$f" ] || continue
  n=$(node -e "let r=0;for(const l of require('fs').readFileSync('$f','utf8').split('\\n'))if(l.trim())try{JSON.parse(l)}catch{r++}console.log(r)")
  [ "$n" = "0" ] && echo "ok   jsonl $f" || { echo "ERRO jsonl $f: $n linha(s) inválida(s)"; ERROS=$((ERROS+1)); }; done
curl -fsS -m 3 http://127.0.0.1:8865/api/saude >/dev/null 2>&1 && echo "ok   Estúdio no ar em 127.0.0.1:8865" || echo "aviso Estúdio fora do ar (abra abrir-estudio.command)"
DADOS=${MEU_BOT_VIDEO_DADOS:-$HOME/.local/share/meu-bot-video}; PY="$DADOS/.venv/bin/python"; [ -x "$PY" ] || PY=.venv/bin/python
[ -x "$PY" ] && "$PY" -c "import numpy,soundfile" 2>/dev/null && echo "ok   .venv com numpy e soundfile ($PY)" || { echo "ERRO .venv sem numpy/soundfile"; ERROS=$((ERROS+1)); }
[ -d "$DADOS/projetos" ] && echo "ok   dados em $DADOS (projetos, gostos e motores montados ficam lá)" || echo "aviso sem pasta de dados ainda ($DADOS): nasce na primeira subida do Estúdio"
# testes do Estúdio de tela (controle de mentira: não toca em app nenhum)
T=$(node --test tela/*.test.mjs 2>&1); if [ $? -eq 0 ]; then echo "ok   testes do Estúdio de tela ($(printf '%s\n' "$T" | sed -n 's/^. pass //p') passaram)"; else printf '%s\n' "$T" | tail -30; echo "ERRO testes do Estúdio de tela"; ERROS=$((ERROS+1)); fi
# Estúdio de tela sobe de verdade numa cópia em pasta com espaço (o app guarda os módulos em "Application Support")
T=$(mktemp -d)/"com espaco"; mkdir -p "$T" && cp -R tela config.json "$T/"
( cd "$T" && PORTA=8879 MEU_BOT_VIDEO_DADOS="$T/dados" MODULO_OPCOES=/nada node tela/server.mjs >"$T/log" 2>&1 & )
OK=""; for i in 1 2 3 4 5 6 7 8 9 10; do curl -fsS -m 1 http://127.0.0.1:8879/api/saude >/dev/null 2>&1 && { OK=1; break; }; sleep 0.5; done
kill $(lsof -tiTCP:8879 -sTCP:LISTEN) 2>/dev/null
[ -n "$OK" ] && echo "ok   Estúdio de tela sobe (cópia em pasta com espaço)" || { echo "ERRO Estúdio de tela não subiu: $(tail -3 "$T/log" | tr '\n' ' ')"; ERROS=$((ERROS+1)); }
rm -rf "$(dirname "$T")"
# Estúdio de vídeo: a fila de montagens (parte pura, sem agente nem render)
T=$(node --test pagina/*.test.mjs 2>&1); if [ $? -eq 0 ]; then echo "ok   testes do Estúdio de vídeo ($(printf '%s\n' "$T" | sed -n 's/^. pass //p') passaram)"; else printf '%s\n' "$T" | tail -30; echo "ERRO testes do Estúdio de vídeo"; ERROS=$((ERROS+1)); fi
# Estúdio generativo: testes sem Chrome, rede nem bibliotecas baixadas, e a página sobe numa cópia em pasta com espaço
T=$(node --test generativo/*.test.mjs 2>&1); if [ $? -eq 0 ]; then echo "ok   testes do Estúdio generativo ($(printf '%s\n' "$T" | sed -n 's/^. pass //p') passaram)"; else printf '%s\n' "$T" | tail -30; echo "ERRO testes do Estúdio generativo"; ERROS=$((ERROS+1)); fi
T=$(mktemp -d)/"com espaco"; mkdir -p "$T" && cp -R generativo config.json "$T/"
( cd "$T" && PORTA=8878 MEU_BOT_VIDEO_DADOS="$T/dados" MODULO_OPCOES=/nada node generativo/server.mjs >"$T/log" 2>&1 & )
OK=""; for i in 1 2 3 4 5 6 7 8 9 10; do curl -fsS -m 1 http://127.0.0.1:8878/api/estado 2>/dev/null | grep -q '"3dgs"' && { OK=1; break; }; sleep 0.5; done
kill $(lsof -tiTCP:8878 -sTCP:LISTEN) 2>/dev/null
[ -n "$OK" ] && echo "ok   Estúdio generativo sobe (cópia em pasta com espaço)" || { echo "ERRO Estúdio generativo não subiu: $(tail -3 "$T/log" | tr '\n' ' ')"; ERROS=$((ERROS+1)); }
rm -rf "$(dirname "$T")"
# Estúdio de folhas: os testes dele e a página numa cópia em pasta com espaço (ele usa a cena e as fotos do generativo: a cópia leva os dois)
T=$(node --test folhas/*.test.mjs 2>&1); if [ $? -eq 0 ]; then echo "ok   testes do Estúdio de folhas ($(printf '%s\n' "$T" | sed -n 's/^. pass //p') passaram)"; else printf '%s\n' "$T" | tail -30; echo "ERRO testes do Estúdio de folhas"; ERROS=$((ERROS+1)); fi
T=$(mktemp -d)/"com espaco"; mkdir -p "$T" && cp -R folhas generativo config.json "$T/"
( cd "$T" && PORTA=8877 MEU_BOT_VIDEO_DADOS="$T/dados" MODULO_OPCOES=/nada node folhas/server.mjs >"$T/log" 2>&1 & )
OK=""; for i in 1 2 3 4 5 6 7 8 9 10; do curl -fsS -m 1 http://127.0.0.1:8877/api/estado 2>/dev/null | grep -q '"quadros"' && { OK=1; break; }; sleep 0.5; done
kill $(lsof -tiTCP:8877 -sTCP:LISTEN) 2>/dev/null
[ -n "$OK" ] && echo "ok   Estúdio de folhas sobe (cópia em pasta com espaço)" || { echo "ERRO Estúdio de folhas não subiu: $(tail -3 "$T/log" | tr '\n' ' ')"; ERROS=$((ERROS+1)); }
rm -rf "$(dirname "$T")"
# Estúdio de cinema: Python das cenas de exemplo e da base (só sintaxe), testes sem Blender nem agente, e a página sobe numa cópia em pasta com espaço
if command -v python3 >/dev/null 2>&1; then for f in cinema/base/*.py cinema/exemplos/*.py; do python3 -c "import ast,sys; ast.parse(open(sys.argv[1], encoding='utf-8').read())" "$f" 2>/dev/null && echo "ok   py    $f" || { echo "ERRO py    $f"; ERROS=$((ERROS+1)); }; done; fi
T=$(node --test cinema/*.test.mjs 2>&1); if [ $? -eq 0 ]; then echo "ok   testes do Estúdio de cinema ($(printf '%s\n' "$T" | sed -n 's/^. pass //p') passaram)"; else printf '%s\n' "$T" | tail -30; echo "ERRO testes do Estúdio de cinema"; ERROS=$((ERROS+1)); fi
T=$(mktemp -d)/"com espaco"; mkdir -p "$T" && cp -R cinema config.json "$T/"
( cd "$T" && PORTA=8876 MEU_BOT_VIDEO_DADOS="$T/dados" MODULO_OPCOES=/nada node cinema/server.mjs >"$T/log" 2>&1 & )
OK=""; for i in 1 2 3 4 5 6 7 8 9 10; do curl -fsS -m 1 http://127.0.0.1:8876/api/estado 2>/dev/null | grep -q '"domino"' && { OK=1; break; }; sleep 0.5; done
kill $(lsof -tiTCP:8876 -sTCP:LISTEN) 2>/dev/null
[ -n "$OK" ] && echo "ok   Estúdio de cinema sobe (cópia em pasta com espaço)" || { echo "ERRO Estúdio de cinema não subiu: $(tail -3 "$T/log" | tr '\n' ' ')"; ERROS=$((ERROS+1)); }
rm -rf "$(dirname "$T")"
# Estúdio de fantasia: Python da base e dos exemplos (só sintaxe), testes sem Blender nem agente, e a página sobe numa cópia em pasta com espaço
if command -v python3 >/dev/null 2>&1; then for f in fantasia/base/*.py fantasia/exemplos/*.py; do python3 -c "import ast,sys; ast.parse(open(sys.argv[1], encoding='utf-8').read())" "$f" 2>/dev/null && echo "ok   py    $f" || { echo "ERRO py    $f"; ERROS=$((ERROS+1)); }; done; fi
T=$(node --test fantasia/*.test.mjs 2>&1); if [ $? -eq 0 ]; then echo "ok   testes do Estúdio de fantasia ($(printf '%s\n' "$T" | sed -n 's/^. pass //p') passaram)"; else printf '%s\n' "$T" | tail -30; echo "ERRO testes do Estúdio de fantasia"; ERROS=$((ERROS+1)); fi
T=$(mktemp -d)/"com espaco"; mkdir -p "$T" && cp -R fantasia cinema config.json "$T/"
( cd "$T" && PORTA=8874 MEU_BOT_VIDEO_DADOS="$T/dados" MODULO_OPCOES=/nada node fantasia/server.mjs >"$T/log" 2>&1 & )
OK=""; for i in 1 2 3 4 5 6 7 8 9 10; do curl -fsS -m 1 http://127.0.0.1:8874/api/estado 2>/dev/null | grep -q '"castelo"' && { OK=1; break; }; sleep 0.5; done
kill $(lsof -tiTCP:8874 -sTCP:LISTEN) 2>/dev/null
[ -n "$OK" ] && echo "ok   Estúdio de fantasia sobe (cópia em pasta com espaço)" || { echo "ERRO Estúdio de fantasia não subiu: $(tail -3 "$T/log" | tr '\n' ' ')"; ERROS=$((ERROS+1)); }
rm -rf "$(dirname "$T")"
# Estúdio de colagem: Python da base, dos exemplos e da voz (só sintaxe), testes sem Python de cena, voz nem agente, e a página sobe numa cópia em pasta com espaço
if command -v python3 >/dev/null 2>&1; then for f in colagem/*.py colagem/base/*.py colagem/exemplos/*/*.py; do python3 -c "import ast,sys; ast.parse(open(sys.argv[1], encoding='utf-8').read())" "$f" 2>/dev/null && echo "ok   py    $f" || { echo "ERRO py    $f"; ERROS=$((ERROS+1)); }; done; fi
T=$(node --test colagem/*.test.mjs 2>&1); if [ $? -eq 0 ]; then echo "ok   testes do Estúdio de colagem ($(printf '%s\n' "$T" | sed -n 's/^. pass //p') passaram)"; else printf '%s\n' "$T" | tail -30; echo "ERRO testes do Estúdio de colagem"; ERROS=$((ERROS+1)); fi
T=$(mktemp -d)/"com espaco"; mkdir -p "$T" && cp -R colagem config.json "$T/"
( cd "$T" && PORTA=8882 MEU_BOT_VIDEO_DADOS="$T/dados" MODULO_OPCOES=/nada node colagem/server.mjs >"$T/log" 2>&1 & )
OK=""; for i in 1 2 3 4 5 6 7 8 9 10; do curl -fsS -m 1 http://127.0.0.1:8882/api/estado 2>/dev/null | grep -q '"vertical"' && { OK=1; break; }; sleep 0.5; done
kill $(lsof -tiTCP:8882 -sTCP:LISTEN) 2>/dev/null
[ -n "$OK" ] && echo "ok   Estúdio de colagem sobe (cópia em pasta com espaço)" || { echo "ERRO Estúdio de colagem não subiu: $(tail -3 "$T/log" | tr '\n' ' ')"; ERROS=$((ERROS+1)); }
rm -rf "$(dirname "$T")"
# Estúdio de melhoria: os testes dele e a página numa cópia em pasta com espaço (ele usa o navegador e as bibliotecas do generativo: a cópia leva os dois)
T=$(node --test melhoria/*.test.mjs 2>&1); if [ $? -eq 0 ]; then echo "ok   testes do Estúdio de melhoria ($(printf '%s\n' "$T" | sed -n 's/^. pass //p') passaram)"; else printf '%s\n' "$T" | tail -30; echo "ERRO testes do Estúdio de melhoria"; ERROS=$((ERROS+1)); fi
T=$(mktemp -d)/"com espaco"; mkdir -p "$T" && cp -R melhoria generativo config.json "$T/"
( cd "$T" && PORTA=8884 MEU_BOT_VIDEO_DADOS="$T/dados" MODULO_OPCOES=/nada node melhoria/server.mjs >"$T/log" 2>&1 & )
OK=""; for i in 1 2 3 4 5 6 7 8 9 10; do curl -fsS -m 1 http://127.0.0.1:8884/api/estado 2>/dev/null | grep -q '"cenas"' && { OK=1; break; }; sleep 0.5; done
kill $(lsof -tiTCP:8884 -sTCP:LISTEN) 2>/dev/null
[ -n "$OK" ] && echo "ok   Estúdio de melhoria sobe (cópia em pasta com espaço)" || { echo "ERRO Estúdio de melhoria não subiu: $(tail -3 "$T/log" | tr '\n' ' ')"; ERROS=$((ERROS+1)); }
rm -rf "$(dirname "$T")"
# versão de cada módulo: modulos.json, a seção de cima do changelog dele e (aviso) a marca do git andam juntas.
# Vídeo cartoon: CHANGELOG.md e marca v<x>; Vídeo de tela: tela/CHANGELOG.md e marca tela-v<x>; Vídeo generativo:
# generativo/CHANGELOG.md e marca video-generativo-v<x>; Folha de quadros: folhas/CHANGELOG.md e marca folha-de-quadros-v<x>; Vídeo de cinema:
# cinema/CHANGELOG.md e marca video-cinema-v<x>; Vídeo de fantasia: fantasia/CHANGELOG.md e marca video-fantasia-v<x>; Vídeo de colagem:
# colagem/CHANGELOG.md e marca video-colagem-v<x>; Melhorar cenas: melhoria/CHANGELOG.md e marca melhorar-cenas-v<x>.
for par in "video-cartoon CHANGELOG.md v" "video-tela tela/CHANGELOG.md tela-v" "video-generativo generativo/CHANGELOG.md video-generativo-v" "folha-de-quadros folhas/CHANGELOG.md folha-de-quadros-v" "video-cinema cinema/CHANGELOG.md video-cinema-v" "video-fantasia fantasia/CHANGELOG.md video-fantasia-v" "video-colagem colagem/CHANGELOG.md video-colagem-v" "melhorar-cenas melhoria/CHANGELOG.md melhorar-cenas-v"; do set -- $par
  V=$(node -e "const m=require('$RAIZ/modulos.json').modulos.find(x=>x.id==='$1');console.log(m?m.versao:'')"); [ -n "$V" ] || continue
  C=$(sed -n 's/^## \([0-9][0-9.]*\).*/\1/p' "$2" 2>/dev/null | head -1)
  [ "$V" = "$C" ] && echo "ok   versão $1 $V no modulos.json e no $2" || { echo "ERRO versão $1: modulos.json diz $V e o $2 diz ${C:-nada}"; ERROS=$((ERROS+1)); }
  git -C "$RAIZ" rev-parse -q --verify "refs/tags/$3$V" >/dev/null 2>&1 && echo "ok   marca $3$V no git" || echo "aviso falta a marca $3$V no git (o workflow Entrar cria ao mesclar)"
done
echo "erros: $ERROS"; [ $ERROS -eq 0 ]
