#!/usr/bin/env bash
#
# Push the site (static files, seed migrations, Dockerfile) to the NAS and rebuild the container.
# The database, uploads, config and .env on the NAS (./data, .env) are never touched.
# Usage: ./deploy.sh        (override with NAS_HOST=... NAS_DIR=... ./deploy.sh)
set -euo pipefail
source "$(dirname "$0")/nas.sh"
DOCKER_BIN=${DOCKER_BIN:-/volume1/@appstore/ContainerManager/usr/bin}   # not on PATH in non-interactive DSM shells

echo "==> Uploading to $NAS_HOST:$NAS_DIR"
tar czf - --exclude=./data --exclude=./data.before-pull --exclude=./.env --exclude=./.git --exclude=./PLAN.md . |
  ssh -T "$NAS_HOST" "cd '$NAS_DIR' && rm -rf site seed && tar xzf -"

echo "==> Rebuilding and restarting (about 20 s downtime)"
ssh -T "$NAS_HOST" "cd '$NAS_DIR' && export PATH=\$PATH:$DOCKER_BIN && docker compose up -d --build 2>&1 | tail -4"

echo "==> Waiting for health"
ssh -T "$NAS_HOST" "export PATH=\$PATH:$DOCKER_BIN; for i in \$(seq 1 40); do
  [ \"\$(docker inspect -f '{{.State.Health.Status}}' crookedsink)\" = healthy ] && { echo healthy; exit 0; }; sleep 3; done
  echo 'NOT healthy: docker logs crookedsink'; exit 1"
