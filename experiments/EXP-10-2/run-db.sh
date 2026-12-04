#!/usr/bin/env bash
# EXP-10-2 (R&D-10). BENCHMARK DE LABORATÓRIO num PostgreSQL 16 LOCAL e descartável (cluster em diretório temporário, socket unix, um disco
# de contêiner). O esquema e as transações são um MODELO escrito pelo laboratório a partir da leitura do GI (ordem das travas de
# `lockCharactersInOrder` → `lockHuntRun` → atores; reivindicação idempotente do checkpoint; escrita por queda como em `placeInPouch`).
# Não é o esquema do GI, não usa Prisma e não mede o GI. Mede a FORMA do custo: travas seguradas durante a simulação, contenção no mesmo
# run, e escrita por queda × em lote.
# Uso: run-db.sh <dir-de-trabalho> <saída>
set -euo pipefail
WORK=$1; OUT=$2; PGBIN=/usr/lib/postgresql/16/bin
HERE=$(cd "$(dirname "$0")" && pwd)
# Guarda do rm -rf: WORK tem de ser um filho direto de /var/tmp chamado rd10-<algo>, sem "..", resolvido por realpath.
WORK=$(realpath -m -- "$WORK")
case "$WORK" in */..*|*/.) echo "WORK inválido" >&2; exit 2;; esac
[[ "$(dirname -- "$WORK")" == /var/tmp && "$(basename -- "$WORK")" == rd10-* ]] || { echo "WORK precisa ser /var/tmp/rd10-*" >&2; exit 2; }
mkdir -p "$OUT"; rm -rf -- "$WORK"; mkdir -p "$WORK"
chown -R postgres "$WORK" 2>/dev/null || true
# A evidência ($OUT) não muda de dono: o pgbench escreve os logs em $WORK/logs, e o analisador grava $OUT como o usuário atual.
PG="sudo -u postgres"
$PG $PGBIN/initdb -D "$WORK/data" -A trust -U postgres >/dev/null
$PG $PGBIN/pg_ctl -D "$WORK/data" -o "-k $WORK -c listen_addresses='' -c max_connections=200 -c shared_buffers=256MB" -l "$WORK/pg.log" start >/dev/null
trap '$PG $PGBIN/pg_ctl -D "$WORK/data" stop -m fast >/dev/null || true' EXIT
export PGHOST=$WORK PGUSER=postgres
$PG $PGBIN/psql -h "$WORK" -q -c "SELECT version();" | head -3 > "$OUT/version.txt"
$PG $PGBIN/psql -h "$WORK" -q -f "$HERE/schema.sql"
node "$HERE/gen-scripts.mjs" "$WORK/scripts"
chown -R postgres "$WORK/scripts"
# Cenários (cada linha: nome, script, clientes, segundos)
run() { # nome script clientes segundos
  local name=$1 script=$2 c=$3 secs=$4; local logdir="$WORK/logs/$name"; mkdir -p "$logdir"; chown postgres "$logdir"
  (cd "$logdir" && $PG $PGBIN/pgbench -h "$WORK" -n -c "$c" -j "$(( c < 4 ? c : 4 ))" -T "$secs" -l -f "$WORK/scripts/$script" lab > "$logdir/summary.txt" 2>&1) || true
  node "$HERE/analyze-db.mjs" "$name" "$script" "$c" "$logdir" >> "$OUT/db.tsv"
}
echo -e "scenario\tscript\tclients\ttx\ttps\tlat_ms_p50\tlat_ms_p95\tlat_ms_p99\tlat_ms_max\tfailed" > "$OUT/db.tsv"
for H in 0 20 100 400; do
  for C in 1 8 32; do run "indep-solo-H${H}-c${C}" "solo_D5_H${H}_indep.sql" $C 10; done
  for C in 1 8 32; do run "indep-party4-H${H}-c${C}" "party4_D5_H${H}_indep.sql" $C 10; done
  for C in 2 8; do run "same-run-party4-H${H}-c${C}" "party4_D5_H${H}_same.sql" $C 10; done
done
for D in 0 5 20 60; do
  for C in 1 8; do run "perdrop-D${D}-c${C}" "solo_D${D}_H0_indep.sql" $C 10; run "batched-D${D}-c${C}" "solo_D${D}_H0_indep_batched.sql" $C 10; done
done
echo DONE >> "$OUT/db.tsv.done"
