#!/bin/sh
set -e

cd /app

export PDFCRAFT_DEV_PID=$$
export IN_DOCKER=true
export NEXT_PUBLIC_DEV_QUIT=true

node scripts/app-shutdown-server.mjs &
SHUTDOWN_PID=$!

cleanup() {
  kill "$SHUTDOWN_PID" 2>/dev/null || true
  kill $(jobs -p) 2>/dev/null || true
  exit 0
}

trap cleanup TERM INT

npm ci
npm run dev:next -- --hostname 0.0.0.0 --port 3000
