#!/bin/bash
while [ ! -f /home/user/research-local/rd7/out2/DONE ]; do sleep 20; done
cd /mnt/project-files/Global-Idle-Research/experiments/EXP-07-1
B=/home/user/research-local/rd7/lab71.bundle.mjs; O=/home/user/research-local/rd7/out2
ONLY_PROFILES=R100c0 ONLY_LEVELS=20 node run.mjs $B $O/prof-r0-ml0-20.jsonl profiles 20 600 > $O/prof-r0-ml0.log 2>&1 &
ONLY_PROFILES=R100c0 ONLY_LEVELS=20 ML=real node run.mjs $B $O/prof-r0-real-20.jsonl profiles 20 600 > $O/prof-r0-real.log 2>&1 &
wait; echo done > $O/DONE2
