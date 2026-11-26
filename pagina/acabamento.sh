#!/bin/sh
# acabamento.sh — brilho suave + grão leve + junção com o som, do jeito que já foi validado nas v11/v14.
#   sh pagina/acabamento.sh <video.mp4> <mix.wav> <final.mp4> <lemo-opuscar> [grao=3]
# - O brilho é feito em RGB (format=gbrp). Em YUV o "screen" soma também os canais de cor e a imagem fica roxa (bug visto na v14).
# - A junção usa o mux.sh do lemo-opuscar com LEMO_COLOR=bt709: −14 LUFS, pico verdadeiro ≤ −1 dB, cores bt709.
set -e
V="$1"; A="$2"; O="$3"; LEMO="$4"; GRAO="${5:-3}"
[ -f "$V" ] && [ -f "$A" ] && [ -n "$O" ] && [ -d "$LEMO" ] || { echo "uso: acabamento.sh video.mp4 mix.wav final.mp4 lemo-opuscar [grao]" >&2; exit 2; }
TMP="$(dirname "$O")/.acabamento-$$.mp4"
trap 'rm -f "$TMP"' EXIT
if [ "$GRAO" = "0" ]; then G=""; else G=",noise=c0s=${GRAO}:allf=t"; fi
ffmpeg -loglevel error -y -i "$V" -filter_complex \
  "[0:v]format=gbrp,split[a][b];[b]gblur=sigma=20[g];[a][g]blend=all_mode=screen:all_opacity=0.18,format=yuv420p${G}[v]" \
  -map "[v]" -c:v libx264 -crf 15 -preset medium "$TMP"
LEMO_COLOR=bt709 sh "$LEMO/core/render/mux.sh" "$TMP" "$A" "$O" 30 0
