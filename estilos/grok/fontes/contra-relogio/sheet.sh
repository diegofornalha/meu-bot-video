#!/bin/bash
# usage: sheet.sh out.png cols w h files...
out=$1; cols=$2; w=$3; h=$4; shift 4
n=$#; inputs=""; filt=""; i=0; lay=""
for f in "$@"; do inputs="$inputs -i $f"; lbl=$(basename $f .png); filt="$filt[$i:v]scale=$w:$h,drawtext=text='$lbl':fontcolor=red:fontsize=20:x=5:y=5[v$i];"; c=$((i%cols)); r=$((i/cols)); lay="$lay$((c*w))_$((r*h))|"; i=$((i+1)); done
for j in $(seq 0 $((n-1))); do filt="$filt[v$j]"; done
ffmpeg -loglevel error -y $inputs -filter_complex "${filt}xstack=inputs=$n:layout=${lay%|}:fill=black" $out
