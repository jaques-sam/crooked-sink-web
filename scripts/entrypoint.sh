#!/bin/sh
#
# Installs our schema/seed/config into the (possibly empty) mounted depot, starts TrailBase and, on the very first
# start, turns the generated admin@localhost account into ADMIN_EMAIL / ADMIN_PASSWORD.
# Later starts only add migrations that are new in this image; config and data are never overwritten.
set -eu
D=${DEPOT:-/app/traildepot}

mkdir -p "$D/migrations" "$D/wasm"
cp -n /app/seed/migrations/* "$D/migrations/"
cp -n /app/seed/config.textproto "$D/config.textproto"
cp -n /app/traildepot-wasm/* "$D/wasm/"

/app/trail run &
PID=$!
trap 'kill -TERM $PID 2>/dev/null; wait $PID' TERM INT

if [ ! -f "$D/.admin-created" ]; then
  until wget -q --spider http://127.0.0.1:4000/api/healthcheck; do sleep 1; done
  EMAIL=${ADMIN_EMAIL:-info@crookedsink.be}
  /app/trail user change-email admin@localhost "$EMAIL"
  /app/trail user change-password "$EMAIL" "${ADMIN_PASSWORD:?set ADMIN_PASSWORD}"
  touch "$D/.admin-created"
fi
wait $PID
