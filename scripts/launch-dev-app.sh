#!/bin/bash
set -uo pipefail

ROOT="/Users/jaysonf/Projects/git/personal/pdfcraft"
LOG="$HOME/Library/Logs/pdfcraft-dev.log"
PORT="${PDFCRAFT_PORT:-3000}"
URL="http://127.0.0.1:${PORT}"

export PATH="/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin:$PATH"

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
fi

{
  echo "===== $(date) ====="
  echo "Starting PDFCraft dev server..."
} >>"$LOG"

nohup /opt/homebrew/bin/npm run dev >>"$LOG" 2>&1 &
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
