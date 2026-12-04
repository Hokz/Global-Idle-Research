#!/usr/bin/env bash
# Gera, SÓ NO DISCO LOCAL, o bundle do motor puro do GI (EXP-02-1) a partir do snapshot somente leitura.
# Contém código privado do GI: nunca copiar para fora da máquina nem para a pasta compartilhada.
set -euo pipefail
L=/home/user/research-local/lab-tools
H="$(cd "$(dirname "$0")" && pwd)"
mkdir -p "$L"; cd "$L"
[ -x node_modules/.bin/esbuild ] || { npm init -y >/dev/null; npm install --no-audit --no-fund esbuild@0.24.0; }
cp "$H/gi-entry.ts" "$L/gi-entry-02.ts"
cp "$H/../EXP-01-1/shared-shim.ts" "$L/shared-shim.ts"
./node_modules/.bin/esbuild gi-entry-02.ts --bundle --format=esm --platform=node \
  --outfile=gi-engine-02.bundle.mjs --alias:@global-idle/shared=./shared-shim.ts
echo "$L/gi-engine-02.bundle.mjs"
