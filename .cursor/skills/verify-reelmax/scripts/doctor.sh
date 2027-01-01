#!/usr/bin/env bash
# Read-only health check for a ReelMax instance started by verify.sh.
set -euo pipefail

PORT="${PORT:-3000}"
BASE_URL="http://127.0.0.1:${PORT}"

ok=1
if ! curl -fsS -o /dev/null "$BASE_URL/"; then
  echo "FAIL: $BASE_URL does not respond"
  ok=0
else
  echo "OK: $BASE_URL responds"
fi

if lsof -iTCP:"$PORT" -sTCP:LISTEN -t >/dev/null 2>&1; then
  echo "OK: port $PORT is listening (pid $(lsof -iTCP:"$PORT" -sTCP:LISTEN -t | head -1))"
else
  echo "FAIL: nothing listening on port $PORT"
  ok=0
fi

exit "$((ok == 1 ? 0 : 1))"