#!/bin/sh
set -e
cd "$(dirname "$0")/.."
npx prisma migrate deploy
exec sh -c "${SERVER_CMD:-npx tsx watch src/index.ts}"
