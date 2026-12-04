#!/usr/bin/env bash
# EXP-10-1: paralelismo entre PROCESSOS (o motor é síncrono; num processo Node uma simulação bloqueia o laço de eventos inteiro).
# W cópias de "unit" ao mesmo tempo, mesma carga cada; mede a parede total. Máquina do laboratório: 4 vCPU. Uso: par.sh <bundle> <saída> <comp>
set -euo pipefail
B=$1; OUT=$2; COMP=$3
echo -e "comp\tW\twall_ms\tper_process_ms_mean\tspeedup_vs_serial" > "$OUT/parallel-$COMP.tsv"
node bench10.mjs "$B" "$OUT" unit "$COMP" 2 300 >/dev/null  # aquecimento de disco/cache
base=""
for W in 1 2 4 8; do
  t0=$(date +%s%N); pids=(); tmp=$(mktemp -d)
  for i in $(seq 1 $W); do node bench10.mjs "$B" "$OUT" unit "$COMP" 16 600 > "$tmp/$i" & pids+=($!); done
  wait "${pids[@]}"; t1=$(date +%s%N)
  wall=$(( (t1 - t0) / 1000000 )); mean=$(cat "$tmp"/* | awk '{s+=$1} END {printf "%.0f", s/NR}')
  [ -z "$base" ] && base=$wall
  sp=$(awk -v w=$W -v b=$base -v x=$wall 'BEGIN {printf "%.2f", (w*b)/x}')
  echo -e "$COMP\t$W\t$wall\t$mean\t$sp" >> "$OUT/parallel-$COMP.tsv"; rm -rf "$tmp"
done
