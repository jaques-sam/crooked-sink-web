#!/bin/sh
#
# Installs our schema/seed/config into the (possibly empty) mounted depot, starts TrailBase and, on the very first
# start, turns the generated admin@localhost account into ADMIN_EMAIL / ADMIN_PASSWORD.
# Later starts only add migrations that are new in this image; config and data are never overwritten.
set -eu
DEPOT=${DEPOT:-/app/traildepot}

mkdir -p "$DEPOT/migrations" "$DEPOT/wasm"
cp -n /app/seed/migrations/* "$DEPOT/migrations/"
cp -n /app/seed/config.textproto "$DEPOT/config.textproto"
cp -n /app/traildepot-wasm/* "$DEPOT/wasm/"

/app/trail run &
PID=$!
trap 'kill -TERM $PID 2>/dev/null; wait $PID' TERM INT

if [ ! -f "$DEPOT/.admin-created" ]; then
  until wget -q --spider "$HEALTH_URL"; do sleep 1; done
  EMAIL=${ADMIN_EMAIL:-admin@crookedsink.be}
  /app/trail user change-email admin@localhost "$EMAIL"
  /app/trail user change-password "$EMAIL" "${ADMIN_PASSWORD:?set ADMIN_PASSWORD}"
  touch "$DEPOT/.admin-created"
fi
wait $PID
