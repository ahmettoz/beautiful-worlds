#!/bin/bash
# usage: grid.sh out.jpg cols files...
out=$1; cols=$2; shift 2; n=$#; ins=""; f=""; i=0
for x in "$@"; do ins="$ins -i $x"; done
rows=$(( (n+cols-1)/cols )); lay=""
for ((k=0;k<n;k++)); do c=$((k%cols)); r=$((k/cols)); lay="$lay|$((c*480))_$((r*270))"; f="$f[$k]scale=480:270[s$k];"; done
for ((k=0;k<n;k++)); do f="$f[s$k]"; done
ffmpeg -loglevel error -y $ins -filter_complex "${f}xstack=inputs=$n:layout=${lay:1}:fill=black" $out
