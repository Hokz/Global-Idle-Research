#!/bin/bash
# Reexecução pós-Review: nível 18 sem taunt (NO_TAUNT=1), nível 20 com taunt; métrica hitsPreK. 4 por vez.
cd /mnt/project-files/Global-Idle-Research/experiments/EXP-07-1
B=/home/user/research-local/rd7/lab71.bundle.mjs; O=/home/user/research-local/rd7/out2
job() { NO_TAUNT=$1 ML=$2 ONLY_LEVELS=$3 ONLY_RNG=$4 node run.mjs $B $5 $6 20 600 > $5.log 2>&1; }
for lv in 18 20; do nt=$([ $lv = 18 ] && echo 1 || echo 0)
  for rng in shared role; do job $nt "" $lv $rng $O/order-ml0-$lv-$rng.jsonl order & job $nt real $lv $rng $O/order-real-$lv-$rng.jsonl order & done; wait
done
job 1 "" 18 "" $O/heal-ml0-18.jsonl heal & job 1 real 18 "" $O/heal-real-18.jsonl heal & wait
echo done > $O/DONE
