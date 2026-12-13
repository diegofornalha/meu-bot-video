#!/bin/sh
# A prova do repositório, a mesma que o workflow Entrar roda antes de mesclar uma PR. Só lê: não muda nada.
#   sh ferramentas/checar.sh
# Este repositório é o agregador do meu-bot-video: o modulos.json aponta para o repositório de cada módulo. A prova é do
# manifesto (ferramentas/manifesto.mjs): cada entrada `repo` com URL, id e commit válidos e, pela rede, o que cada
# repositório traz naquele commit (um módulo só, o id declarado, portas sem repetir, commit de uma marca de versão).
# Entrada com `pasta` (módulo que mora aqui) segue valendo: scripts na pasta e versão igual à do CHANGELOG.md dela.
# SEM_REDE=1 pula a parte da rede (repositório fora do alcance já é só aviso).
RAIZ=$(cd "$(dirname "$0")/.." && pwd); cd "$RAIZ"; export PATH="$HOME/.local/bin:/opt/homebrew/bin:/usr/local/bin:$PATH"; ERROS=0
for f in ferramentas/*.mjs tests/*.mjs; do
  [ -f "$f" ] || continue; node --check "$f" 2>/dev/null && echo "ok   js    $f" || { echo "ERRO js    $f"; ERROS=$((ERROS+1)); }; done
for f in ferramentas/*.sh */instalar.sh */desinstalar.sh */testar.sh; do
  [ -f "$f" ] || continue; sh -n "$f" 2>/dev/null && echo "ok   sh    $f" || { echo "ERRO sh    $f"; ERROS=$((ERROS+1)); }; done
# O manifesto: cada linha ERRO conta um erro.
SAIDA=$(node ferramentas/manifesto.mjs ${SEM_REDE:+--local} 2>&1); COD=$?
printf '%s\n' "$SAIDA"
N=$(printf '%s\n' "$SAIDA" | grep -c '^ERRO ')
if [ "$N" -gt 0 ]; then ERROS=$((ERROS+N)); elif [ $COD -ne 0 ]; then echo "ERRO ferramentas/manifesto.mjs saiu com $COD"; ERROS=$((ERROS+1)); fi
# A marca de cada módulo que mora numa pasta daqui (aviso: o workflow Entrar cria ao mesclar).
node -e "for (const m of require('$RAIZ/modulos.json').modulos) if (m.repo === undefined && m.id && m.versao) console.log(m.id + '-v' + m.versao)" 2>/dev/null | while read -r MARCA; do
  git rev-parse -q --verify "refs/tags/$MARCA" >/dev/null 2>&1 && echo "ok   marca $MARCA no git" || echo "aviso falta a marca $MARCA no git (o workflow Entrar cria ao mesclar)"
done
# Os testes: as regras do manifesto (entradas repo e pasta) e as marcas que o Entrar cria.
if T=$(node --test tests/*.test.mjs 2>&1); then echo "ok   testes ($(printf '%s\n' "$T" | sed -n 's/^. pass //p') passaram)"; else printf '%s\n' "$T" | tail -n 40; echo "ERRO testes"; ERROS=$((ERROS+1)); fi
echo "erros: $ERROS"; [ $ERROS -eq 0 ]
