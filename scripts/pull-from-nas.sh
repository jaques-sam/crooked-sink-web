#!/usr/bin/env bash
#
# Make the local site show what the NAS shows: replace the local data (database, uploads, config) with a copy of the
# live NAS data and restart the local container. The NAS is only read.
# The previous local data is kept in ./data.before-pull (one generation, overwritten on the next pull).
# Note: the NAS users come along, so the local admin login becomes the NAS admin login.
# Usage: ./scripts/pull-from-nas.sh        (override with NAS_HOST=... NAS_DIR=...)
set -euo pipefail
source "$(dirname "$0")/nas.sh"

stage=$(mktemp -d)
trap 'rm -rf "$stage"' EXIT

# The live database is in WAL mode, so copying main.db alone would miss recent writes: take a consistent SQLite
# snapshot on the NAS first. It is taken before the uploads are copied, so every file the snapshot refers to exists.
echo "==> Reading $NAS_HOST:$NAS_DIR/data"
ssh -T "$NAS_HOST" "set -e; t=\$(mktemp -d); trap 'rm -rf \$t' EXIT
  sqlite3 -readonly '$NAS_DIR/data/data/main.db' \".backup \$t/main.db\"
  tar cf - -C \$t main.db -C '$NAS_DIR/data' uploads config.textproto" | tar xf - -C "$stage"

echo "==> Replacing ./data (backup in ./data.before-pull)"
docker compose stop
rm -rf data.before-pull
cp -a data data.before-pull
rm -rf data/uploads data/data/main.db-wal data/data/main.db-shm   # a leftover WAL would be replayed onto the new database
mv "$stage/uploads" data/uploads
mv "$stage/config.textproto" data/config.textproto
mv "$stage/main.db" data/data/main.db

echo "==> Restarting the local site"
docker compose up -d --wait
