#!/bin/bash
# EXP-04-1 custo da forma decidida pelo PO (C = P1d4+P2) e de limites de busca (p1lim) no cenário do D-4
# (EXP-02-2), nos 4 perfis e 5 offsets, motor do laboratório e motor com o heap-module (RIP-0003).
# Rodar com: bash cost.sh   (saída em /home/user/research-local/exp041/out/cost.jsonl)
O=/home/user/research-local/exp041; D=$(dirname "$0"); mkdir -p $O/out; OUT=$O/out/cost.jsonl; : > $OUT
C='"p1":true,"p1d":4,"p2":true,"p3":false,"ranged":[],"range":1'
declare -A P=( [P0]='' [C]="{$C}" [C-lim32]="{$C,\"p1lim\":32}" [C-lim64]="{$C,\"p1lim\":64}" [C-lim128]="{$C,\"p1lim\":128}" [C-lim256]="{$C,\"p1lim\":256}" )
for prof in authored worst ct1000 ct1000c100; do for eng in lab labheap; do for pol in P0 C C-lim32 C-lim64 C-lim128 C-lim256; do
  r=$(POL="${P[$pol]}" node $D/cost.mjs $O/d13-$eng.bundle.mjs $prof 0,90,180,270,360 3 15 2>/dev/null)
  echo "{\"engine\":\"$eng\",\"policy\":\"$pol\",\"run\":$r}" >> $OUT
done; done; done
touch $O/out/COST_DONE
