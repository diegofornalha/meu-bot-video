#!/bin/bash
# usage: sheet.sh out.png t1 t2 ... (uses prev/p_t.png)
out=$1; shift; ins=""; n=0
for t in "$@"; do f=$(printf "prev/p_%.1f.png" $t); ins="$ins -i $f"; n=$((n+1)); done
filt=""; for i in $(seq 0 $((n-1))); do filt="$filt[$i:v]scale=360:640[s$i];"; done
st=""; for i in $(seq 0 $((n-1))); do st="$st[s$i]"; done
ffmpeg -y -loglevel error $ins -filter_complex "${filt}${st}hstack=inputs=$n" $out
