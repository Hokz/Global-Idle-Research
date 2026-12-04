#!/bin/bash
# EXP-04-1 ruído entre processos (resposta ao M2 da Review HIGH): cost2.mjs em 5 processos separados por configuração,
# com a ordem das políticas alternada a cada rodada. Rodar sozinho na máquina: bash cost3.sh
O=/home/user/research-local/exp041; D=$(dirname "$0"); OUT=$O/out/cost3.jsonl; : > $OUT
C='"p1":true,"p1d":4,"p2":true,"p3":false,"ranged":[],"range":1'
declare -A P=( [P0]='' [C]="{$C}" [C-lim64]="{$C,\"p1lim\":64}" [C-lim128]="{$C,\"p1lim\":128}" )
for rep in 1 2 3 4 5; do
  if [ $((rep % 2)) -eq 1 ]; then ORDER="P0 C C-lim64 C-lim128"; else ORDER="C-lim128 C-lim64 C P0"; fi
  for prof in authored worst ct1000 ct1000c100; do for eng in lab labheap; do for pol in $ORDER; do
    r=$(POL="${P[$pol]}" node $D/cost2.mjs $O/d13-$eng.bundle.mjs $prof exp-02-2,s1,s2 2>/dev/null)
    echo "{\"rep\":$rep,\"engine\":\"$eng\",\"policy\":\"$pol\",\"run\":$r}" >> $OUT
  done; done; done
done
touch $O/out/COST3_DONE
