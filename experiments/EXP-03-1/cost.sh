#!/bin/bash
# EXP-03-1 custo: P0/P1/P1g/P1+P2/P1g+P2/P3 (padrão) e P1d4/P1d4+P2 (POLS) no cenário D13, motor base e motor com heap-module.
O=/home/user/research-local/exp031; D=$(dirname "$0"); OUT=$O/out/cost.jsonl; [ -z "$POLS" ] && : > $OUT; POLS=${POLS:-P0 P1 P1g P1+P2 P1g+P2 P3}
declare -A P=( [P0]='' [P1]='{"p1":true,"p2":false,"p3":false,"ranged":[],"range":1}' [P1g]='{"p1":true,"p1g":true,"p2":false,"p3":false,"ranged":[],"range":1}'
 [P1+P2]='{"p1":true,"p2":true,"p3":false,"ranged":[],"range":1}' [P1g+P2]='{"p1":true,"p1g":true,"p2":true,"p3":false,"ranged":[],"range":1}'
 [P3]='{"p1":false,"p2":false,"p3":true,"ranged":[2,3],"range":4}'
 [P1d4]='{"p1":true,"p1d":4,"p2":false,"p3":false,"ranged":[],"range":1}' [P1d4+P2]='{"p1":true,"p1d":4,"p2":true,"p3":false,"ranged":[],"range":1}' )
# POLS restringe as políticas e anexa ao arquivo. As linhas P1d4 e P1d4+P2 do cost-d13.jsonl vieram de chamadas avulsas do cost.mjs com os mesmos argumentos (perfis authored e ct1000, motores lab e labheap, offsets 0,90,180, 3 aquecimentos, 10 repetições); POLS='P1d4 P1d4+P2' bash cost.sh repete essas chamadas.
for prof in authored ct1000; do for eng in lab labheap; do for pol in $POLS; do
  r=$(POL="${P[$pol]}" node $D/cost.mjs $O/d13-$eng.bundle.mjs $prof 0,90,180 3 10 2>/dev/null)
  echo "{\"engine\":\"$eng\",\"policy\":\"$pol\",\"run\":$r}" >> $OUT
done; done; done
touch $O/out/COST_DONE
