#!/usr/bin/env bash
# Recompõe os clones somente leitura do laboratório nos SHAs registrados em SOURCE_REGISTRY.md.
# Não executa nada das referências: só git clone/fetch/checkout.
# Uso: bash recompose.sh [DESTINO]   (padrão: /home/user/research-local)
set -euo pipefail
DEST="${1:-/home/user/research-local}"
mkdir -p "$DEST/sources"
cd "$DEST/sources"

pin() { # nome url sha
  local name="$1" url="$2" sha="$3"
  if [ ! -d "$name/.git" ]; then git init -q "$name"; git -C "$name" remote add origin "$url"; fi
  git -C "$name" fetch -q --depth 1 origin "$sha"
  git -C "$name" checkout -q --detach "$sha"
  echo "$name $(git -C "$name" rev-parse HEAD)"
}

pin nExBot          https://github.com/mCodex/nExBot.git           19632d414405e0e9087a11492e39274b14bdfa2d
pin otclientv8      https://github.com/OTCv8/otclientv8.git        aacfe3f1fe4bcadb5a34ff1f36263e1c96b3dd32
pin otcv8-dev       https://github.com/OTCv8/otcv8-dev.git         3d32139512cc4576b105682c3579f18fe0d534e4
pin otclient-otcr   https://github.com/opentibiabr/otclient.git    734046038328d05683b56cb090e82f220355aaa6
pin canary          https://github.com/opentibiabr/canary.git      666a60f6fef803b043cbaf1c7b5fab219da9bfa9
pin forgottenserver https://github.com/otland/forgottenserver.git  1561fa91d0a0a879dd90792a87f82ea31083de03
# Baseline do Global Idle (fork Hokz/canary), alcançável pela rede de forks do upstream:
git -C canary fetch -q --depth 1 origin f6b81a855aa8e7e34cb98821ceb39ff97e3afa4e
echo "canary baseline f6b81a855aa8e7e34cb98821ceb39ff97e3afa4e disponível como objeto"

# Snapshot somente leitura do Global Idle (precisa do clone autenticado em /home/user/Global-Idle):
if [ -d /home/user/Global-Idle/.git ] && [ ! -d "$DEST/gi-snapshot" ]; then
  git clone -q --no-hardlinks /home/user/Global-Idle "$DEST/gi-snapshot"
  git -C "$DEST/gi-snapshot" checkout -q --detach 112a753fc32d7ededecfd3a4f82595e1bddad172
  chmod -R a-w "$DEST/gi-snapshot"
  echo "gi-snapshot $(git -C "$DEST/gi-snapshot" rev-parse HEAD)"
fi
