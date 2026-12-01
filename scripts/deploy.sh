#!/usr/bin/env bash
#
# Push what the image is built from (site/, seed/, scripts/, Docker files) to the NAS and rebuild the container.
# The database, uploads, config and .env on the NAS (./data, .env) are never touched.
# Usage: ./scripts/deploy.sh        (override with NAS_HOST=... NAS_DIR=... DOCKER_BIN=...)
set -euo pipefail
source "$(dirname "$0")/nas.sh"

echo "==> Uploading to $NAS_HOST:$NAS_DIR"
tar czf - site seed scripts Dockerfile docker-compose.yml .dockerignore |
  on_nas "rm -rf site seed scripts && tar xzf -"

echo "==> Rebuilding, restarting and waiting for health (about 20 s downtime)"
on_nas 'out=$(docker compose up -d --build --wait 2>&1) || { echo "$out"; docker compose logs --tail 20; exit 1; }
  echo "$out" | tail -4'
