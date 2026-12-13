#!/usr/bin/env bash
# Build the app image on a connected build host and package it, with PostgreSQL,
# for transfer into an air-gapped / CUI enclave.
#
#   scripts/build-offline-bundle.sh [version]
#
# Overrides (environment):
#   NODE_IMAGE       base image for the app       (default node:22-bookworm-slim)
#   POSTGRES_IMAGE   database image to include    (default postgres:16-alpine)
#   NPM_REGISTRY     internal npm mirror          (default public registry)
#   DOCKER           container CLI                (default docker; podman works too)
set -euo pipefail
cd "$(dirname "$0")/.."

VERSION="${1:-$(node -p "require('./package.json').version")}"
DOCKER="${DOCKER:-docker}"
NODE_IMAGE="${NODE_IMAGE:-node:22-bookworm-slim}"
POSTGRES_IMAGE="${POSTGRES_IMAGE:-postgres:16-alpine}"
APP_IMAGE="app-inventory:${VERSION}"
OUT="dist/app-inventory-${VERSION}"

mkdir -p "$OUT"
echo "Building ${APP_IMAGE} from ${NODE_IMAGE}…"
"$DOCKER" build --build-arg NODE_IMAGE="$NODE_IMAGE" --build-arg NPM_REGISTRY="${NPM_REGISTRY:-}" -t "$APP_IMAGE" -t app-inventory:latest .
"$DOCKER" image inspect "$POSTGRES_IMAGE" >/dev/null 2>&1 || "$DOCKER" pull "$POSTGRES_IMAGE"

echo "Saving images…"
"$DOCKER" save "$APP_IMAGE" app-inventory:latest "$POSTGRES_IMAGE" | gzip > "$OUT/images.tar.gz"
cp docker-compose.yml .env.example "$OUT/"
cp -r docs "$OUT/docs"
cat > "$OUT/README.txt" <<TXT
Application Inventory ${VERSION} - offline bundle

1. docker load -i images.tar.gz        (or: podman load -i images.tar.gz)
2. cp .env.example .env and fill it in  (POSTGRES_IMAGE=${POSTGRES_IMAGE}, APP_IMAGE=${APP_IMAGE})
3. docker compose up -d
4. Verify checksums first: sha256sum -c SHA256SUMS

See docs/DEPLOYMENT.md.
TXT
( cd "$OUT" && sha256sum images.tar.gz docker-compose.yml .env.example > SHA256SUMS )
tar -C dist -czf "dist/app-inventory-${VERSION}-bundle.tar.gz" "app-inventory-${VERSION}"
echo "Done: dist/app-inventory-${VERSION}-bundle.tar.gz"
