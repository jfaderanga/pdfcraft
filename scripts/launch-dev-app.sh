#!/bin/bash
set -uo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
LOG="$HOME/Library/Logs/pdfcraft-dev.log"
PORT="${PDFCRAFT_PORT:-3000}"
URL="http://127.0.0.1:${PORT}"

export PATH="/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin:$PATH"
export PORT

NPM="$(command -v npm || true)"
if [[ -z "$NPM" ]]; then
  echo "npm not found in PATH" >&2
  exit 1
fi

mkdir -p "$(dirname "$LOG")"
cd "$ROOT"

is_server_up() {
  local code
  code="$(curl -s -o /dev/null -w "%{http_code}" --connect-timeout 1 --max-time 2 "$URL" 2>/dev/null || true)"
  [[ "$code" =~ ^[0-9]+$ ]] && (( code >= 200 && code < 500 ))
}

if is_server_up; then
  /usr/bin/open "$URL"
  exit 0
fi

if pgrep -f "dev-with-quit.mjs" >/dev/null 2>&1; then
  for _ in $(seq 1 60); do
    if is_server_up; then
      /usr/bin/open "$URL"
      exit 0
    fi
    sleep 2
  done
  /usr/bin/open "$URL"
  exit 0
fi

{
  echo "===== $(date) ====="
  echo "Starting PDFCraft dev server in $ROOT..."
} >>"$LOG"

nohup "$NPM" run dev >>"$LOG" 2>&1 &
echo $! >>"$LOG"

for _ in $(seq 1 90); do
  if is_server_up; then
    /usr/bin/open "$URL"
    exit 0
  fi
  sleep 2
done

/usr/bin/open "$URL"
exit 0
