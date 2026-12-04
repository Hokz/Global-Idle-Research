#!/usr/bin/env bash
# Gera, SÓ NO DISCO LOCAL, o bundle do motor puro do GI a partir do snapshot somente leitura.
# O bundle contém código privado do GI: nunca copiar para fora da máquina nem para a pasta compartilhada.
set -euo pipefail
L=/home/user/research-local/lab-tools
mkdir -p "$L"; cd "$L"
[ -x node_modules/.bin/esbuild ] || { npm init -y >/dev/null; npm install --no-audit --no-fund esbuild@0.24.0; }
cp "$(dirname "$0")/gi-entry.ts" "$(dirname "$0")/shared-shim.ts" "$L/"
./node_modules/.bin/esbuild gi-entry.ts --bundle --format=esm --platform=node \
  --outfile=gi-engine.bundle.mjs --alias:@global-idle/shared=./shared-shim.ts
echo "$L/gi-engine.bundle.mjs"
