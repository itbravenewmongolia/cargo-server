#!/bin/sh
set -e
cd "$(dirname "$0")/.."
mkdir -p .data
export DATABASE_URL="${DATABASE_URL:-postgresql://postgres:postgres@127.0.0.1:5433/postgres?connection_limit=1&pgbouncer=true}"
export SERVER_CMD="${1:-npx tsx watch src/index.ts}"

port_open() {
  node -e "const n=require('net');const s=n.connect(5433,'127.0.0.1');s.on('connect',()=>process.exit(0));s.on('error',()=>process.exit(1));setTimeout(()=>process.exit(1),400)"
}

if port_open; then
  exec sh scripts/run-api.sh
else
  exec npx pglite-server --db .data/pglite --port 5433 --host 127.0.0.1 --max-connections 20 --run "sh scripts/run-api.sh"
fi
